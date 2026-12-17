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
  const { error } = await c.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect } });
  if (error) throw error;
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

// Coach IA (onglet Questions) : passe par la fonction Supabase « coach »,
// qui garde la clé Anthropic côté serveur. Il faut être connecté.
export async function askCoach(messages, context) {
  const c = await client();
  if (!c) throw new Error('nocloud');
  const { data, error } = await c.functions.invoke('coach', { body: { messages, context } });
  if (error) {
    let msg = 'Le coach ne répond pas pour le moment.';
    try { const b = await error.context?.json?.(); if (b?.error) msg = b.error; } catch { /* corps illisible */ }
    throw new Error(msg);
  }
  return data.text;
}
