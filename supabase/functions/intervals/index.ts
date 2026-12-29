// v7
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

  let path: string;
  let init: RequestInit = {};
  if (p.action === 'event') {
    // Séance construite dans l'appli → calendrier intervals.icu (puis la montre, si l'envoi des séances prévues est activé).
    const date = day(p.date);
    const name = typeof p.name === 'string' ? p.name.slice(0, 80) : '';
    const description = typeof p.description === 'string' ? p.description.slice(0, 4000) : '';
    const type = ['Run', 'WeightTraining', 'Workout'].includes(String(p.type)) ? String(p.type) : 'Run';
    if (!date || !name || !description) return json({ error: 'Séance incomplète.' }, 400, headers);
    // uid : renvoyer la même séance la met à jour au lieu d'en créer une deuxième.
    const uid = /^[\w-]{1,100}$/.test(String(p.uid ?? '')) ? String(p.uid) : undefined;
    path = `/athlete/${athlete}/events?upsertOnUid=${Boolean(uid)}`;
    init = { method: 'POST', body: JSON.stringify({ category: 'WORKOUT', start_date_local: `${date}T00:00:00`, name, description, type, uid }) };
  } else if (p.action === 'athlete') path = `/athlete/${athlete}`;
  else if (p.action === 'activities') {
    const oldest = day(p.oldest);
    if (!oldest) return json({ error: 'Date de départ invalide.' }, 400, headers);
    path = `/athlete/${athlete}/activities?oldest=${oldest}${day(p.newest) ? `&newest=${day(p.newest)}` : ''}`;
  } else if (p.action === 'streams') {
    if (!/^i?\d{1,20}$/.test(String(p.id ?? ''))) return json({ error: 'Activité inconnue.' }, 400, headers);
    path = `/activity/${p.id}/streams?types=${STREAMS}`;
  } else return json({ error: 'Action inconnue.' }, 400, headers);

  const r = await fetch(API + path, { ...init, headers: { Authorization: `Basic ${btoa(`API_KEY:${key}`)}`, Accept: 'application/json', 'Content-Type': 'application/json' } });
  const data = await r.json().catch(() => null);
  if (!r.ok) {
    const msg = r.status === 401 || r.status === 403 ? 'Clé intervals.icu refusée : recopie-la depuis Settings → Developer Settings.'
      : r.status === 429 ? 'Trop de demandes à intervals.icu : réessaie dans quelques minutes.' : `intervals.icu ne répond pas (${r.status}).`;
    return json({ error: msg }, r.status, headers);
  }
  return json({ data }, 200, headers);
});
