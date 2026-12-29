// Connexion intervals.icu (gratuit) : il reçoit les sorties Garmin directement, on les récupère ici
// avec tout le détail (trace, cœur, allure, dénivelé) pour les analyser comme les autres.
// La clé de l'utilisateur reste sur son téléphone ; les appels passent par le relais Supabase « intervals ».
import { fromStrava, mergeImported } from './strava.js';
import { addDays, toISODate } from './dates.js';

const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const FN = URL_ ? `${URL_.replace(/\/$/, '')}/functions/v1/intervals` : null;
const LS = 'goat_intervals';

export const intervalsReady = Boolean(FN && KEY);
export const intervalsUrl = (id) => `https://intervals.icu/activities/${id}`;

// ---------- Conversion (pure, testée) ----------

// Flux intervals.icu ([{ type, data, data2 }]) → flux façon Strava ({ time: { data } … }).
export function streamsFromIntervals(list) {
  if (!Array.isArray(list)) return null;
  const by = Object.fromEntries(list.filter((x) => x?.type && Array.isArray(x.data)).map((x) => [x.type, x]));
  const out = {};
  for (const k of ['time', 'distance', 'heartrate', 'altitude', 'cadence']) if (by[k]) out[k] = { data: by[k].data };
  if (by.latlng?.data2) out.latlng = { data: by.latlng.data.map((lat, i) => [lat, by.latlng.data2[i]]).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b)) };
  return out.time && out.distance ? out : null;
}

// Une activité intervals.icu + ses flux → une séance GOAT.
export function fromIntervals(a, streams, hr, opts) {
  const s = fromStrava({
    ...a,
    id: undefined,
    sport_type: a.type,
    perceived_exertion: Number(a.icu_rpe) || Number(a.perceived_exertion) || null,
    workout_type: a.race ? 1 : undefined,
  }, streamsFromIntervals(streams), hr, opts);
  delete s.strava_id;
  return {
    ...s,
    source: 'intervals',
    intervals_id: a.id,
    effort_source: s.effort_source === 'strava' ? 'montre' : s.effort_source,
    device: a.device_name || (a.source === 'GARMIN_CONNECT' ? 'Garmin' : s.device),
    load_icu: Number(a.icu_training_load) || undefined,
  };
}

// Une sortie venue de Strava dans intervals.icu n'a pas de données (Strava le bloque) : on l'ignore.
export const usable = (a) => a && a.id && (a.moving_time || a.elapsed_time) && !(a.source === 'STRAVA' && !a.distance && !a.average_heartrate);

// ---------- Connexion ----------

export function intervalsState() {
  try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch { return null; }
}
function saveState(patch) {
  const next = { ...(intervalsState() || {}), ...patch };
  localStorage.setItem(LS, JSON.stringify(next));
  return next;
}
export const intervalsConnected = () => Boolean(intervalsState()?.key);

async function call(action, body = {}) {
  const st = intervalsState();
  const r = await fetch(FN, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({ action, key: body.key ?? st?.key, athlete: body.athlete ?? st?.athlete ?? '0', ...body }),
  }).catch(() => { throw new Error('Relais intervals.icu injoignable : vérifie ta connexion (ou le relais n\'est pas encore installé).'); });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(data.error || (r.status === 404 ? 'Relais intervals.icu pas encore installé.' : `intervals.icu ne répond pas (${r.status}).`));
    e.status = r.status;
    throw e;
  }
  return data.data;
}

// Vérifie la clé et l'enregistre.
export async function connectIntervals(key, athlete = '') {
  const k = key.trim();
  const id = athlete.trim().replace(/^.*athlete\//, '') || '0';
  const me = await call('athlete', { key: k, athlete: id });
  saveState({ key: k, athlete: me?.id || id, name: me?.firstname || me?.name || null, connected_at: Date.now() });
  return me;
}

export function disconnectIntervals() {
  localStorage.removeItem(LS);
}

/**
 * Synchro : nouvelles sorties depuis la dernière fois (30 jours la 1re fois), fusionnées puis enregistrées.
 * Renvoie { added, merged, updated, remaining }.
 */
export async function syncIntervals({ sessions, hr, sex, save, onProgress, max = 20, days = 60, today = toISODate(new Date()) }) {
  const st = intervalsState();
  if (!st?.key) throw new Error('intervals.icu n\'est pas connecté.');
  // Fenêtre glissante (la liste est légère) : rattrape aussi les sorties qu'intervals.icu reçoit en retard.
  const oldest = addDays(today, -days);
  const all = (await call('activities', { oldest, newest: today })) || [];
  const list = all.filter(usable);
  const known = new Set(sessions.filter((s) => s.intervals_id && s.analysis).map((s) => String(s.intervals_id)));
  const todo = list.filter((a) => !known.has(String(a.id))).sort((x, y) => (x.start_date_local < y.start_date_local ? -1 : 1));
  const count = { added: 0, merged: 0, updated: 0, remaining: Math.max(0, todo.length - max), found: all.length, fromStrava: all.length - list.length };
  let current = [...sessions];
  for (const [i, a] of todo.slice(0, max).entries()) {
    onProgress?.(i + 1, Math.min(max, todo.length));
    let streams = null;
    try { streams = await call('streams', { id: a.id }); } catch (e) { if (e.status === 429) throw e; }
    const inc = fromIntervals(a, streams, hr, { sex });
    if (!inc.date || !(inc.duration_min > 0)) continue;
    const r = mergeImported(current, inc);
    const saved = await save(r.session);
    current = [...current.filter((s) => s.id !== saved.id), saved];
    count[r.kind === 'nouvelle' ? 'added' : r.kind === 'fusion' ? 'merged' : 'updated'] += 1;
  }
  saveState({ synced_at: Date.now() });
  return count;
}

// Services montre qu'intervals.icu sait alimenter en séances prévues (réglage « Upload planned workouts »).
const WATCH_UPLOADS = {
  icu_garmin_upload_workouts: 'Garmin', suunto_upload_workouts: 'Suunto', coros_upload_workouts: 'Coros',
  zepp_upload_workouts: 'Amazfit', huawei_upload_workouts: 'Huawei', wahoo_upload_workouts: 'Wahoo',
};
export const watchServices = (athlete) => Object.entries(WATCH_UPLOADS).filter(([k]) => athlete?.[k] === true).map(([, label]) => label);

// Ce qui attend vraiment l'utilisateur après l'envoi. services : null si on n'a pas pu lire les réglages.
export function watchMessage({ services, date, errors = [], count = 1, today = toISODate(new Date()) }) {
  const what = count > 1 ? `${count} séances` : 'Séance';
  if (errors.length) return { ok: false, text: `${what} dans intervals.icu, mais ${errors[0].service || 'la montre'} signale un refus : ${errors[0].message || 'erreur inconnue'}` };
  if (services && !services.length) {
    return { ok: false, text: `${what} dans intervals.icu, mais l'envoi vers ta montre n'y est pas activé. Sur intervals.icu : Settings, ta marque de montre, coche « Upload planned workouts ».` };
  }
  const to = services?.length ? services.join(', ') : 'ta montre';
  if (date > addDays(today, 6)) return { ok: true, text: `${what} dans intervals.icu : chaque séance part vers ${to} toute seule, au plus tôt 7 jours avant` };
  return { ok: true, text: `${what} envoyée${count > 1 ? 's' : ''} vers ${to} : synchronise ta montre` };
}

// Envoie des séances au calendrier intervals.icu, puis vérifie qu'il est bien réglé pour les transmettre à la montre.
// Renvoie { sent, failed: [{ payload, message }], ok, text } ; text explique ce qui attend vraiment l'utilisateur.
export async function pushWorkouts(list, onProgress) {
  // Les allures n'arrivent sur la montre que si l'allure seuil est réglée dans intervals.icu : on s'en assure d'abord.
  const paced = list.filter((p) => / Pace\b/.test(p.description || ''));
  let pace = null;
  if (paced.length) {
    pace = await call('pace_setup', { threshold: paced.find((p) => p.threshold)?.threshold }).then((r) => r?.status || null).catch(() => 'erreur');
  }
  const failed = [];
  const errors = [];
  let sent = 0;
  for (const [i, { threshold: _, ...p }] of list.entries()) {
    onProgress?.(i + 1, list.length);
    try {
      const event = await call('event', { type: 'Run', ...p });
      errors.push(...(event?.push_errors || []));
      sent += 1;
    } catch (e) {
      failed.push({ payload: p, message: e.message });
      if ([401, 403, 429].includes(e.status)) { // inutile d'insister
        failed.push(...list.slice(i + 1).map((payload) => ({ payload, message: e.message })));
        break;
      }
    }
  }
  if (!sent) return { sent, failed, ok: false, text: failed[0]?.message || 'Rien à envoyer.' };
  const services = await call('athlete').then(watchServices).catch(() => null);
  const last = list.reduce((a, p) => (p.date > a ? p.date : a), '');
  const m = watchMessage({ services, date: last, errors, count: sent });
  const noPace = m.ok && ['missing', 'erreur'].includes(pace);
  if (noPace) m.text += `, mais sans allure cible. ${PACE_HELP[pace]}`;
  return { sent, failed, ok: m.ok && !noPace && !failed.length, text: failed.length ? `${m.text}. ${failed.length} non envoyée${failed.length > 1 ? 's' : ''} : ${failed[0].message}` : m.text };
}

const PACE_HELP = {
  missing: 'Indique un chrono ou ta VMA dans Moi pour calculer tes allures, puis renvoie la séance.',
  erreur: 'Sur intervals.icu : Settings, Run, renseigne « Threshold pace », puis renvoie la séance.',
};

export async function pushWorkout(payload) {
  const r = await pushWorkouts([payload]);
  if (!r.sent) throw new Error(r.text);
  return r;
}
