// Passerelle Strava pour GOAT Training (fonction Supabase, Deno).
// Elle garde le secret de l'appli Strava côté serveur : le site n'en voit jamais la valeur.
// Elle ne stocke rien : chaque appel transmet le jeton de l'utilisateur, gardé sur son téléphone.
//
// Secrets à définir (Supabase → Edge Functions → Secrets) : STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET.
// Optionnel : ALLOWED_ORIGINS (adresses autorisées, séparées par des virgules).
// Déploiement : supabase functions deploy strava --no-verify-jwt

const CLIENT_ID = Deno.env.get('STRAVA_CLIENT_ID') ?? '';
const CLIENT_SECRET = Deno.env.get('STRAVA_CLIENT_SECRET') ?? '';
const ALLOWED = (Deno.env.get('ALLOWED_ORIGINS') ?? 'https://usjassansbasket-bot.github.io,http://localhost:5173,http://localhost:4173')
  .split(',').map((s) => s.trim()).filter(Boolean);
const API = 'https://www.strava.com/api/v3';

function cors(origin: string | null) {
  const ok = origin && ALLOWED.includes(origin) ? origin : ALLOWED[0];
  return {
    'Access-Control-Allow-Origin': ok,
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

const json = (body: unknown, status: number, headers: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });

async function oauth(params: Record<string, string>) {
  const r = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, ...params }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) return { status: r.status, body: { error: data?.message || 'Strava a refusé la connexion.' } };
  // On ne renvoie que l'utile (pas d'e-mail ni de données de profil en plus).
  const a = data.athlete ? { id: data.athlete.id, firstname: data.athlete.firstname, lastname: data.athlete.lastname } : undefined;
  return { status: 200, body: { access_token: data.access_token, refresh_token: data.refresh_token, expires_at: data.expires_at, athlete: a } };
}

async function get(path: string, token: string) {
  const r = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` } });
  const data = await r.json().catch(() => ({}));
  const usage = r.headers.get('x-ratelimit-usage');
  if (!r.ok) {
    const msg = r.status === 429 ? 'Trop de demandes à Strava pour le moment : réessaie dans 15 minutes.'
      : r.status === 401 ? 'Connexion Strava expirée : reconnecte-toi.' : data?.message || 'Erreur Strava.';
    return { status: r.status, body: { error: msg } };
  }
  return { status: 200, body: { data, usage } };
}

Deno.serve(async (req) => {
  const headers = cors(req.headers.get('origin'));
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST') return json({ error: 'Méthode non permise.' }, 405, headers);
  if (!CLIENT_ID || !CLIENT_SECRET) return json({ error: 'Passerelle Strava pas encore configurée (secrets manquants).' }, 500, headers);

  let p: Record<string, unknown>;
  try { p = await req.json(); } catch { return json({ error: 'Requête illisible.' }, 400, headers); }
  const token = typeof p.token === 'string' ? p.token : '';
  const id = String(p.id ?? '');
  if (['activity', 'streams'].includes(String(p.action)) && !/^\d{1,20}$/.test(id)) return json({ error: 'Activité inconnue.' }, 400, headers);

  let out: { status: number; body: unknown };
  switch (p.action) {
    case 'exchange':
      out = await oauth({ code: String(p.code ?? ''), grant_type: 'authorization_code' });
      break;
    case 'refresh':
      out = await oauth({ refresh_token: String(p.refresh_token ?? ''), grant_type: 'refresh_token' });
      break;
    case 'activities': {
      const after = Math.max(0, Math.floor(Number(p.after) || 0));
      const page = Math.min(10, Math.max(1, Math.floor(Number(p.page) || 1)));
      out = await get(`/athlete/activities?after=${after}&page=${page}&per_page=50`, token);
      break;
    }
    case 'activity':
      out = await get(`/activities/${id}`, token);
      break;
    case 'streams':
      out = await get(`/activities/${id}/streams?keys=time,distance,heartrate,altitude,latlng,cadence&key_by_type=true`, token);
      break;
    case 'deauthorize': {
      const r = await fetch('https://www.strava.com/oauth/deauthorize', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      out = { status: r.ok ? 200 : r.status, body: { ok: r.ok } };
      break;
    }
    default:
      out = { status: 400, body: { error: 'Action inconnue.' } };
  }
  return json(out.body, out.status, headers);
});
