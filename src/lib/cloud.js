// Compte et sauvegarde en ligne (Supabase), facultatifs : l'appli marche sans.
// Les données restent sur l'appareil ; avec un compte, elles sont copiées en ligne
// à chaque changement et récupérables sur un autre appareil.
import * as store from './store.js';

const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const TABLE = 'monsport_data';

export const cloudEnabled = Boolean(URL_ && KEY);
let clientPromise = null;
export function client() {
  if (!cloudEnabled) return null;
  if (!clientPromise) clientPromise = import('@supabase/supabase-js').then(({ createClient }) => createClient(URL_, KEY, { auth: { persistSession: true, detectSessionInUrl: true } }));
  return clientPromise;
}

export async function currentUser() {
  const c = await client();
  if (!c) return null;
  const { data } = await c.auth.getSession();
  return data.session?.user || null;
}

export async function onAuthChange(cb) {
  const c = await client();
  if (!c) return () => {};
  const { data } = c.auth.onAuthStateChange((_e, session) => cb(session?.user || null));
  return () => data.subscription.unsubscribe();
}

// Lien de connexion par e-mail (pas de mot de passe).
export async function sendLoginLink(email) {
  const c = await client();
  const redirect = window.location.href.split('#')[0].split('?')[0];
  let error;
  try {
    ({ error } = await c.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirect } }));
  } catch (e) { error = e; }
  if (error) throw new Error(authErrorText(error));
}

// Code à 6 chiffres reçu par e-mail : marche aussi dans l'appli installée sur l'écran d'accueil
// (sur iPhone, le lien s'ouvre dans Safari, qui ne partage pas la connexion avec l'appli installée).
export async function verifyCode(email, code) {
  const c = await client();
  let error;
  try {
    ({ error } = await c.auth.verifyOtp({ email: email.trim(), token: code.replace(/\D/g, ''), type: 'email' }));
  } catch (e) { error = e; }
  if (error) throw new Error(/expired|invalid/i.test(error.message || '') ? 'Code faux ou expiré : redemande un e-mail.' : authErrorText(error));
}

// Message clair selon l'erreur Supabase (le détail technique reste entre parenthèses pour le diagnostic).
export function authErrorText(e) {
  const m = String(e?.message || e || '');
  const code = e?.code || e?.status || '';
  let txt = 'Envoi impossible, réessaie.';
  const wait = m.match(/after (\d+) seconds?/i);
  if (wait) return `Attends ${wait[1]} secondes avant de redemander.`;
  if (/rate limit|too many|429/i.test(m) || code === 429 || code === 'over_email_send_rate_limit') txt = 'Trop d\'envois d\'e-mails pour le moment : réessaie dans une heure.';
  else if (/not authorized|not allowed|address.*not/i.test(m) || code === 'email_address_not_authorized') txt = 'Supabase refuse d\'envoyer à cette adresse (envoi d\'e-mails limité sans serveur mail perso).';
  else if (/invalid api key|apikey|jwt|401/i.test(m) || code === 401) txt = 'Clé Supabase refusée : vérifie la variable VITE_SUPABASE_ANON_KEY.';
  else if (/fetch|network|load failed/i.test(m)) txt = 'Supabase injoignable : vérifie la variable VITE_SUPABASE_URL et ta connexion.';
  else if (/invalid.*email|email.*invalid/i.test(m)) txt = 'Adresse e-mail invalide.';
  else if (/signups? not allowed|signup.*disabled/i.test(m)) txt = 'Les inscriptions sont désactivées dans Supabase (Authentication → Sign In / Providers).';
  return m ? `${txt} (${m.slice(0, 120)})` : txt;
}

export async function signOut() {
  const c = await client();
  await c?.auth.signOut();
}

async function snapshot() {
  const data = {};
  for (const col of store.COLLECTIONS) data[col] = await store.list(col);
  return data;
}

export async function push() {
  const c = await client();
  const user = await currentUser();
  if (!c || !user) return null;
  const now = new Date().toISOString();
  const { error } = await c.from(TABLE).upsert({ user_id: user.id, data: await snapshot(), updated_at: now });
  if (error) throw error;
  localStorage.setItem('monsport_cloud_push', now);
  return now;
}

export async function remoteInfo() {
  const c = await client();
  const user = await currentUser();
  if (!c || !user) return null;
  const { data, error } = await c.from(TABLE).select('updated_at').eq('user_id', user.id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function pull() {
  const c = await client();
  const user = await currentUser();
  if (!c || !user) return false;
  const { data, error } = await c.from(TABLE).select('data, updated_at').eq('user_id', user.id).maybeSingle();
  if (error) throw error;
  if (!data) return false;
  for (const col of store.COLLECTIONS) await store.replaceAll(col, data.data[col] || []);
  localStorage.setItem('monsport_cloud_push', data.updated_at);
  return true;
}

export function lastPush() {
  return localStorage.getItem('monsport_cloud_push');
}

// Sauvegarde automatique : quelques secondes après chaque changement.
let timer = null;
let unsubs = [];
export function startAutoSync(onDone) {
  stopAutoSync();
  const kick = () => {
    clearTimeout(timer);
    timer = setTimeout(() => push().then(onDone).catch((e) => console.warn('Sauvegarde en ligne :', e.message)), 4000);
  };
  unsubs = store.COLLECTIONS.map((col) => store.subscribe(col, kick));
}
export function stopAutoSync() {
  clearTimeout(timer);
  unsubs.forEach((u) => u());
  unsubs = [];
}

