// Connexion Strava : on récupère les sorties (et donc celles des montres Garmin, Coros… synchronisées
// avec Strava) avec tout le détail : trace, allure, cœur, dénivelé, meilleurs efforts.
// Le secret de l'appli Strava reste sur le serveur (fonction Supabase « strava ») ;
// le jeton de l'utilisateur reste sur son téléphone.
import { analyzeStream, effortFromHr } from './activity.js';
import { simplify } from './gear.js';

const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const CLIENT_ID = import.meta.env.VITE_STRAVA_CLIENT_ID;
const FN = URL_ ? `${URL_.replace(/\/$/, '')}/functions/v1/strava` : null;
const LS = 'goat_strava';

export const stravaReady = Boolean(FN && KEY && CLIENT_ID);
export const stravaUrl = (id) => `https://www.strava.com/activities/${id}`;

// ---------- Conversion (pure, testée) ----------

const MUSCU = new Set(['WeightTraining', 'Workout', 'Crossfit', 'HighIntensityIntervalTraining']);

export function classifyStrava(a) {
  const type = a.sport_type || a.type || '';
  if (['Run', 'TrailRun', 'VirtualRun'].includes(type)) {
    const km = (a.distance || 0) / 1000;
    const n = (a.name || '').toLowerCase();
    // le nom donné à la sortie (« Fractionné 10×400 », « Seuil », « Côtes »…) aide à deviner le type
    const byName = /seuil|tempo|allure sp/.test(n) ? 'seuil' : /fraction|interval|vma|30.?30|piste|\d+\s*[x×]\s*\d+/.test(n) ? 'fractionne'
      : /côte|cote|hill/.test(n) ? 'cotes' : null;
    const subtype = a.workout_type === 1 ? 'competition' : a.workout_type === 3 ? 'fractionne' : byName
      || (a.workout_type === 2 || km >= 16 ? 'sortie_longue' : 'footing');
    return { sport: 'course', subtype, trail: type === 'TrailRun' };
  }
  if (type === 'Basketball') return { sport: 'basket', subtype: /match/i.test(a.name || '') ? 'match' : 'entrainement' };
  if (MUSCU.has(type)) return { sport: 'muscu', subtype: 'seance' };
  return { sport: 'autre', subtype: 'seance', other: type };
}

// Polyline encodée (format Google) → [[lat, lon], …]
export function decodePolyline(str) {
  const out = [];
  let i = 0, lat = 0, lon = 0;
  while (str && i < str.length) {
    for (const k of [0, 1]) {
      let shift = 0, result = 0, b;
      do { b = str.charCodeAt(i++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20 && i < str.length);
      const v = result & 1 ? ~(result >> 1) : result >> 1;
      if (k === 0) lat += v; else lon += v;
    }
    out.push([lat / 1e5, lon / 1e5]);
  }
  return out;
}

const STRAVA_BEST = { '1k': ['1k', 1000, '1 km'], '5k': ['5k', 5000, '5 km'], '10k': ['10k', 10000, '10 km'], 'Half-Marathon': ['semi', 21097, 'Semi'], 'Marathon': ['marathon', 42195, 'Marathon'] };

/**
 * Une activité Strava (détaillée) + ses flux → une séance GOAT.
 * hr = réglages de fréquence cardiaque ({ max, rest }).
 */
export function fromStrava(a, streams, hr, { sex } = {}) {
  const c = classifyStrava(a);
  const isRun = c.sport === 'course';
  const S = streams || {};
  const raw = S.time?.data && S.distance?.data
    ? { t: S.time.data, d: S.distance.data, hr: S.heartrate?.data || null, alt: S.altitude?.data || null }
    : null;
  const r = raw ? analyzeStream(raw, hr, { sex, isRun }) : null;

  // Meilleurs efforts : ceux de Strava (calculés sur la trace complète), avec le cœur qu'on a mesuré.
  let best = r?.analysis.best || [];
  if (isRun && a.best_efforts?.length) {
    const ours = Object.fromEntries(best.map((b) => [b.key, b]));
    best = a.best_efforts.filter((b) => STRAVA_BEST[b.name]).map((b) => {
      const [key, m, label] = STRAVA_BEST[b.name];
      return { key, m, label, sec: b.elapsed_time, hr: ours[key]?.hr ?? null, pr: b.pr_rank === 1 };
    });
  }
  // Passages au km : les nôtres (avec le cœur), sinon ceux de Strava.
  let splits = r?.analysis.splits || [];
  if (isRun && !splits.length && a.splits_metric?.length) {
    splits = a.splits_metric.map((x, i) => ({ km: i + 1, sec: Math.round(x.moving_time * (x.distance >= 990 ? 1 : 1000 / Math.max(1, x.distance))), hr: x.average_heartrate ? Math.round(x.average_heartrate) : null, elev: Math.round(x.elevation_difference ?? 0), partial: x.distance < 990 ? Math.round(x.distance) : undefined }));
  }

  // Trace pour la carte : [lat, lon, altitude, s, m]
  let points;
  if (S.latlng?.data?.length) {
    points = simplify(S.latlng.data.map((ll, i) => [ll[0], ll[1], S.altitude?.data?.[i] ?? null, S.time?.data?.[i] ?? null, S.distance?.data?.[i] ?? null]), 400);
  } else if (a.map?.summary_polyline) {
    points = decodePolyline(a.map.summary_polyline).map(([la, lo]) => [la, lo, null, null, null]);
  }

  const avgHr = a.average_heartrate ? Math.round(a.average_heartrate) : r?.avg_hr ?? null;
  const effortHr = effortFromHr(avgHr, hr);
  const noted = Number(a.perceived_exertion) || null; // effort noté dans Strava (1-10)
  const local = a.start_date_local || a.start_date || '';
  const out = {
    sport: c.sport,
    subtype: c.subtype,
    date: local.slice(0, 10),
    time: local.slice(11, 16) || undefined,
    start_iso: a.start_date || undefined,
    duration_min: Math.round(((a.moving_time || a.elapsed_time || 0) / 60) * 10) / 10,
    distance_km: a.distance ? Math.round(a.distance / 10) / 100 : '',
    elevation_m: a.total_elevation_gain != null ? Math.round(a.total_elevation_gain) : '',
    effort: noted || effortHr || 5,
    effort_source: noted ? 'strava' : effortHr ? 'fc' : 'defaut',
    effort_hr: effortHr,
    note: a.name || '',
    source: 'strava',
    strava_id: a.id,
    avg_hr: avgHr,
    max_hr: a.max_heartrate ? Math.round(a.max_heartrate) : r?.max_hr ?? null,
    cadence: a.average_cadence ? Math.round(isRun ? a.average_cadence * 2 : a.average_cadence) : undefined,
    calories: a.calories ? Math.round(a.calories) : undefined,
    device: a.device_name || undefined,
    trail: c.trail || undefined,
    other_sport: c.other || undefined,
    points,
    stream: r?.stream,
    analysis: r || splits.length || best.length ? { ...(r?.analysis || {}), splits, best } : undefined,
  };
  if (c.sport === 'muscu') out.exercises = [];
  return out;
}

// Où ranger une séance qui arrive de Strava : mise à jour, fusion avec une séance notée à la main, ou nouvelle.
export function mergeImported(existing, incoming) {
  // ce que l'utilisateur a choisi lui-même gagne toujours sur ce qui vient de Strava
  const mine = (s, extra = {}) => ({
    ...incoming,
    id: s.id,
    note: s.note || incoming.note,
    shoe_id: s.shoe_id, route_id: s.route_id, plan_id: s.plan_id,
    exercises: s.exercises?.length ? s.exercises : incoming.exercises,
    ...extra,
  });
  const same = existing.find((s) => (incoming.strava_id && s.strava_id && String(s.strava_id) === String(incoming.strava_id))
    || (incoming.intervals_id && s.intervals_id && String(s.intervals_id) === String(incoming.intervals_id)));
  if (same) {
    return { kind: 'maj', session: mine(same, {
      ...(same.effort_source === 'manuel' ? { effort: same.effort, effort_source: 'manuel' } : {}),
      ...(same.subtype_set ? { subtype: same.subtype, subtype_set: true } : {}),
    }) };
  }
  const manual = existing.find((s) => !s.strava_id && !s.intervals_id && s.date === incoming.date && s.sport === incoming.sport
    && (!Number(s.duration_min) || Math.abs(Number(s.duration_min) - incoming.duration_min) <= Math.max(10, incoming.duration_min * 0.3)));
  if (manual) {
    return { kind: 'fusion', session: mine(manual, { effort: manual.effort || incoming.effort, effort_source: 'manuel', subtype: manual.subtype, subtype_set: true, rpe_by_user: true }) };
  }
  return { kind: 'nouvelle', session: incoming };
}

// ---------- Connexion ----------

export function stravaState() {
  try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch { return null; }
}
function saveState(patch) {
  const next = { ...(stravaState() || {}), ...patch };
  localStorage.setItem(LS, JSON.stringify(next));
  return next;
}
export const stravaConnected = () => Boolean(stravaState()?.refresh_token);

const redirectUri = () => `${window.location.origin}${window.location.pathname}`;

export function stravaAuthorizeUrl() {
  const state = Math.random().toString(36).slice(2) + Date.now().toString(36);
  sessionStorage.setItem('goat_strava_state', state);
  const q = new URLSearchParams({ client_id: CLIENT_ID, redirect_uri: redirectUri(), response_type: 'code', approval_prompt: 'auto', scope: 'read,activity:read_all', state });
  return `https://www.strava.com/oauth/authorize?${q}`;
}

async function call(action, body = {}) {
  const r = await fetch(FN, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({ action, ...body }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(data.error || `Strava ne répond pas (${r.status}).`);
    e.status = r.status;
    throw e;
  }
  return data;
}

// Au retour de la page Strava : l'adresse contient ?code=…&state=… (ou ?error=access_denied).
export async function finishStravaAuth() {
  const q = new URLSearchParams(window.location.search);
  if (!q.has('code') && !q.has('error')) return null;
  const clean = () => window.history.replaceState(null, '', `${window.location.pathname}${window.location.hash}`);
  const expected = sessionStorage.getItem('goat_strava_state');
  sessionStorage.removeItem('goat_strava_state');
  if (q.get('error')) { clean(); return { ok: false, error: 'Connexion Strava annulée.' }; }
  if (!expected || q.get('state') !== expected) { clean(); return { ok: false, error: 'Connexion Strava refusée (lien expiré) : réessaie.' }; }
  if (!(q.get('scope') || '').includes('activity:read')) { clean(); return { ok: false, error: 'Coche « Voir les données de tes activités » sur Strava pour que l\'appli les lise.' }; }
  try {
    const t = await call('exchange', { code: q.get('code') });
    saveState({ ...t, connected_at: Date.now() });
    clean();
    return { ok: true, athlete: t.athlete };
  } catch (e) { clean(); return { ok: false, error: e.message }; }
}

async function accessToken() {
  const st = stravaState();
  if (!st?.refresh_token) throw new Error('Strava n\'est pas connecté.');
  if (st.expires_at && st.expires_at - 120 > Date.now() / 1000) return st.access_token;
  const t = await call('refresh', { refresh_token: st.refresh_token });
  saveState({ access_token: t.access_token, refresh_token: t.refresh_token || st.refresh_token, expires_at: t.expires_at });
  return t.access_token;
}

export async function disconnectStrava() {
  try { await call('deauthorize', { token: await accessToken() }); } catch { /* on oublie quand même */ }
  localStorage.removeItem(LS);
}

/**
 * Récupère les nouvelles sorties depuis la dernière synchro (30 derniers jours la 1re fois).
 * Au plus `max` sorties détaillées par passage (limite Strava : 100 appels / 15 min).
 * Renvoie { sessions: [séances GOAT], remaining }.
 */
export async function fetchNewActivities({ known = new Set(), hr, sex, max = 15, days = 30, onProgress } = {}) {
  const token = await accessToken();
  const st = stravaState();
  const after = st.last_sync ? st.last_sync - 2 * 86400 : Math.floor(Date.now() / 1000) - days * 86400;
  let list = [];
  for (let page = 1; page <= 4; page++) {
    const { data } = await call('activities', { token, after, page });
    list = list.concat(data || []);
    if (!data || data.length < 50) break;
  }
  const todo = list.filter((a) => !known.has(String(a.id))).sort((x, y) => (x.start_date < y.start_date ? -1 : 1));
  const out = [];
  for (const a of todo.slice(0, max)) {
    onProgress?.(out.length + 1, Math.min(max, todo.length));
    const { data: detail } = await call('activity', { token, id: a.id });
    let streams = null;
    try { streams = (await call('streams', { token, id: a.id })).data; } catch (e) { if (e.status === 429) throw e; } // pas de flux pour une saisie manuelle
    out.push(fromStrava(detail, streams, hr, { sex }));
  }
  const done = todo.slice(0, max);
  const lastDone = done.length ? Math.floor(Date.parse(done[done.length - 1].start_date) / 1000) : null;
  const newest = list.length ? Math.max(...list.map((a) => Math.floor(Date.parse(a.start_date) / 1000))) : null;
  // Tout traité : on avance jusqu'à la plus récente ; sinon on reprendra après la dernière traitée.
  saveState({ last_sync: todo.length > max ? lastDone : newest ?? st.last_sync ?? Math.floor(Date.now() / 1000), synced_at: Date.now() });
  return { sessions: out, remaining: Math.max(0, todo.length - max) };
}

/**
 * Synchro complète : récupère, fusionne avec les séances existantes, enregistre.
 * save(session) enregistre une séance. Renvoie { added, merged, updated, remaining }.
 */
export async function syncStrava({ sessions, hr, sex, save, onProgress, max }) {
  const known = new Set(sessions.filter((s) => s.strava_id && s.analysis).map((s) => String(s.strava_id)));
  const { sessions: incoming, remaining } = await fetchNewActivities({ known, hr, sex, onProgress, max });
  const count = { added: 0, merged: 0, updated: 0, remaining };
  let current = [...sessions];
  for (const inc of incoming) {
    if (!inc.date || !(inc.duration_min > 0)) continue;
    const r = mergeImported(current, inc);
    const saved = await save(r.session);
    current = [...current.filter((s) => s.id !== saved.id), saved];
    count[r.kind === 'nouvelle' ? 'added' : r.kind === 'fusion' ? 'merged' : 'updated'] += 1;
  }
  return count;
}
