// Mode coach : un athlète partage son suivi grâce à un code, son coach le lit et pose son programme.
// Pas de compte : chaque téléphone garde une clé secrète. Côté serveur, voir supabase/coach.sql.
import { client, cloudEnabled } from './cloud.js';
import { addDays } from './dates.js';

const SHARE = 'goat_share'; // athlète : { secret, code, code_at, linked, applied, pushed_at }
const COACH = 'goat_coach'; // coach : { secret }
export const coachReady = cloudEnabled;

const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const write = (k, v) => { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); return v; };
const newSecret = () => [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');

async function rpc(name, args) {
  let res;
  try { res = await (await client()).rpc(name, args); } catch (e) { res = { error: e }; }
  if (!res.error) return res.data;
  const m = String(res.error.message || '');
  if (/trop de donnees/.test(m)) throw new Error('Trop de données à partager d\'un coup.');
  if (/partage complet/.test(m)) throw new Error('Il n\'y a plus de place pour un nouveau partage.');
  throw new Error('Partage injoignable : vérifie ta connexion et réessaie.');
}

// ---------- Ce qui est partagé ----------

/**
 * Seulement ce qu'il faut pour suivre un entraînement. Jamais : trace GPS, cycle, créneaux perso, notes de journée, clés de connexion.
 * Les sorties venues de Strava restent sur le téléphone (Strava interdit de les montrer à quelqu'un d'autre).
 */
export function shareData({ sessions = [], goals = [], profile = null, program = null, planning = null, prefs = {}, applied = null, today }) {
  const from = addDays(today, -400);
  const since = addDays(today, -60);
  return {
    v: 1,
    applied,
    profile: profile && { id: 'profile', answers: profile.answers, level: profile.level, paces: profile.paces },
    program,
    goals,
    planning: planning && {
      id: 'planning', events: [], fixed: planning.fixed || {}, plans: planning.plans || [],
      days: Object.fromEntries(Object.entries(planning.days || {}).filter(([, d]) => d.status).map(([k, d]) => [k, { status: d.status }])),
    },
    pain_log: Object.fromEntries(Object.entries(prefs.pain_log || {}).filter(([d]) => d >= since)),
    hr: prefs.hr || null,
    guard: prefs.guard || null,
    sessions: sessions.filter((s) => s.date >= from && s.source !== 'demo' && s.source !== 'strava' && !s.strava_id).map((s) => {
      const { points: _p, stream: _s, route_id: _r, ...rest } = s;
      return rest;
    }),
  };
}

// ---------- Athlète ----------

export const shareState = () => read(SHARE);

export async function openShare(name, data) {
  const secret = shareState()?.secret || newSecret();
  const code = await rpc('share_open', { p_secret: secret, p_name: name, p_data: data });
  return write(SHARE, { secret, code, code_at: Date.now(), linked: false, applied: null, pushed_at: Date.now() });
}

/** Envoie le suivi. Renvoie { state, program? } ; program est présent (même null) si le coach vient d'en poser un. */
export async function pushShare(name, data) {
  const st = shareState();
  if (!st) return null;
  const r = await rpc('share_push', { p_secret: st.secret, p_name: name, p_data: data });
  if (!shareState()) return null; // coupé pendant l'envoi
  if (!r.open) { write(SHARE, null); return { state: null, ended: true }; }
  const fresh = r.program_at && r.program_at !== st.applied;
  const state = write(SHARE, { ...st, linked: r.linked, ...(r.linked ? { code: null } : {}), pushed_at: Date.now() });
  return { state, ...(fresh ? { program: r.program, program_at: r.program_at } : {}) };
}
export const markApplied = (at) => shareState() && write(SHARE, { ...shareState(), applied: at });

export async function stopShare() {
  const st = shareState();
  if (st) await rpc('share_stop', { p_secret: st.secret });
  write(SHARE, null);
}

export const codeText = (c = '') => `${c.slice(0, 5)}-${c.slice(5)}`;

// ---------- Coach ----------

export const isCoach = () => Boolean(read(COACH)?.secret);

// Même programme, sans ce que le téléphone ajoute en l'enregistrant : sinon la comparaison avant envoi verrait un faux changement.
const bare = (p) => { if (!p) return null; const { id: _i, created_at: _c, updated_at: _u, ...rest } = p; return rest; };

/** Programme à montrer au coach : celui qu'il vient de poser tant que l'athlète ne l'a pas reçu, sinon celui de l'athlète. */
export function athleteView(row) {
  const d = row.data || {};
  const isPending = Boolean(row.program_at) && d.applied !== row.program_at;
  return {
    id: row.id, name: row.name || 'Mon athlète', dataAt: row.data_at, isPending,
    sessions: d.sessions || [], goals: d.goals || [], profile: d.profile || null, planning: d.planning || null, painLog: d.pain_log || {}, guard: d.guard || {}, hr: d.hr || null,
    program: bare(isPending ? row.program : d.program),
  };
}

export async function joinAthlete(code) {
  const secret = read(COACH)?.secret || newSecret();
  const id = await rpc('coach_join', { p_code: code, p_secret: secret });
  if (!id) throw new Error('Code faux, expiré ou déjà utilisé. Demande-lui un nouveau code.');
  write(COACH, { secret });
  return id;
}
export async function listAthletes() {
  const st = read(COACH);
  return st ? (await rpc('coach_list', { p_secret: st.secret })).map(athleteView) : [];
}
export async function setAthleteProgram(id, program) {
  const at = await rpc('coach_set_program', { p_secret: read(COACH)?.secret, p_id: id, p_program: program });
  if (!at) throw new Error('Cet athlète ne partage plus son suivi avec toi.');
}
export const leaveAthlete = (id) => rpc('coach_leave', { p_secret: read(COACH)?.secret, p_id: id });
