// v8
// Relais intervals.icu pour GOAT Training (fonction Supabase, Deno).
// intervals.icu reçoit tes sorties Garmin directement (gratuit). Ce relais évite les blocages du navigateur (CORS).
// Il ne stocke rien : la clé de l'utilisateur, gardée sur son téléphone, est transmise à chaque appel.
// Déploiement : supabase functions deploy intervals --no-verify-jwt

const ALLOWED = (Deno.env.get('ALLOWED_ORIGINS') ?? 'https://usjassansbasket-bot.github.io,http://localhost:5173,http://localhost:4173')
  .split(',').map((s) => s.trim()).filter(Boolean);
const API = 'https://intervals.icu/api/v1';
const STREAMS = 'time,distance,heartrate,altitude,latlng,cadence';

function cors(origin: string | null) {
  return {
    'Access-Control-Allow-Origin': origin && ALLOWED.includes(origin) ? origin : ALLOWED[0],
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}
const json = (body: unknown, status: number, headers: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  const headers = cors(req.headers.get('origin'));
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST') return json({ error: 'Méthode non permise.' }, 405, headers);

  let p: Record<string, unknown>;
  try { p = await req.json(); } catch { return json({ error: 'Requête illisible.' }, 400, headers); }
  const key = typeof p.key === 'string' ? p.key.trim() : '';
  if (!/^[\w-]{8,128}$/.test(key)) return json({ error: 'Clé intervals.icu manquante ou mal copiée.' }, 400, headers);
  const athlete = /^i?\d{1,12}$/.test(String(p.athlete ?? '')) ? String(p.athlete) : '0';
  const day = (v: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) : null);

  const auth = { Authorization: `Basic ${btoa(`API_KEY:${key}`)}`, Accept: 'application/json', 'Content-Type': 'application/json' };

  if (p.action === 'pace_setup') {
    // Sans allure seuil (course), intervals.icu envoie à la montre des étapes sans allure cible. On la renseigne si elle est
    // vide ; une valeur déjà réglée n'est jamais changée.
    const url = `${API}/athlete/${athlete}/sport-settings/Run`;
    const cur = await fetch(url, { headers: auth });
    const settings = await cur.json().catch(() => null);
    if (!cur.ok || !settings) return json({ error: `Réglages de course illisibles (${cur.status}).` }, cur.ok ? 502 : cur.status, headers);
    const hasZones = Array.isArray(settings.pace_zones) && settings.pace_zones.length > 0;
    if (settings.threshold_pace && hasZones) return json({ data: { status: 'ok' } }, 200, headers);
    const secs = Number(p.threshold);
    if (!settings.threshold_pace && !(secs >= 150 && secs <= 900)) return json({ data: { status: 'missing' } }, 200, headers);
    const next = {
      ...settings,
      threshold_pace: settings.threshold_pace || 1000 / secs, // m/s
      pace_zones: hasZones ? settings.pace_zones : [77.5, 87.7, 94.3, 100, 103.4, 111.5, 999], // % de l'allure seuil
    };
    const put = await fetch(`${url}?recalcHrZones=false`, { method: 'PUT', headers: auth, body: JSON.stringify(next) });
    if (!put.ok) return json({ error: `Allure seuil refusée par intervals.icu (${put.status}).` }, put.status, headers);
    return json({ data: { status: 'set' } }, 200, headers);
  }

  let path: string;
  let init: RequestInit = {};
  if (p.action === 'event') {
    // Séance construite dans l'appli → calendrier intervals.icu (puis la montre, si l'envoi des séances prévues est activé).
    const date = day(p.date);
    const name = typeof p.name === 'string' ? p.name.slice(0, 80) : '';
    const description = typeof p.description === 'string' ? p.description.slice(0, 4000) : '';
    const type = ['Run', 'WeightTraining', 'Workout'].includes(String(p.type)) ? String(p.type) : 'Run';
    if (!date || !name || !description) return json({ error: 'Séance incomplète.' }, 400, headers);
    // uid : renvoyer la même séance la remplace au lieu d'en créer une deuxième.
    const uid = /^goat-[\w-]{1,100}$/.test(String(p.uid ?? '')) ? String(p.uid) : undefined;
    if (uid) {
      // Une séance seulement modifiée n'est pas toujours retransmise à Garmin : on retire l'ancienne avant de recréer.
      const around = (n: number) => new Date(Date.parse(date) + n * 864e5).toISOString().slice(0, 10);
      const list = await fetch(`${API}/athlete/${athlete}/events?oldest=${around(-60)}&newest=${around(60)}&category=WORKOUT&fields=id,uid`, { headers: auth })
        .then((x) => (x.ok ? x.json() : [])).catch(() => []);
      for (const e of Array.isArray(list) ? list : []) {
        if (e?.uid === uid && e.id) await fetch(`${API}/athlete/${athlete}/events/${e.id}`, { method: 'DELETE', headers: auth }).catch(() => null);
      }
    }
    const target = / Pace\b/.test(description) ? 'PACE' : undefined;
    path = `/athlete/${athlete}/events?upsertOnUid=${Boolean(uid)}`;
    init = { method: 'POST', body: JSON.stringify({ category: 'WORKOUT', start_date_local: `${date}T00:00:00`, name, description, type, uid, target }) };
  } else if (p.action === 'athlete') path = `/athlete/${athlete}`;
  else if (p.action === 'activities') {
    const oldest = day(p.oldest);
    if (!oldest) return json({ error: 'Date de départ invalide.' }, 400, headers);
    path = `/athlete/${athlete}/activities?oldest=${oldest}${day(p.newest) ? `&newest=${day(p.newest)}` : ''}`;
  } else if (p.action === 'streams') {
    if (!/^i?\d{1,20}$/.test(String(p.id ?? ''))) return json({ error: 'Activité inconnue.' }, 400, headers);
    path = `/activity/${p.id}/streams?types=${STREAMS}`;
  } else return json({ error: 'Action inconnue.' }, 400, headers);

  const r = await fetch(API + path, { ...init, headers: auth });
  const data = await r.json().catch(() => null);
  if (!r.ok) {
    const msg = r.status === 401 || r.status === 403 ? 'Clé intervals.icu refusée : recopie-la depuis Settings → Developer Settings.'
      : r.status === 429 ? 'Trop de demandes à intervals.icu : réessaie dans quelques minutes.' : `intervals.icu ne répond pas (${r.status}).`;
    return json({ error: msg }, r.status, headers);
  }
  return json({ data }, 200, headers);
});
