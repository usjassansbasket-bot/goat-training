// Seul point d'accès aux données de l'appli (IndexedDB).
// Aucun autre module ne doit toucher IndexedDB directement.
import { openDB } from 'idb';

export const COLLECTIONS = ['sessions', 'goals', 'templates', 'settings'];
const DB_NAME = 'monsport';
const DB_VERSION = 1;

let dbPromise = null;
const listeners = new Map(); // collection -> Set<callback>

// Stockage de secours en mémoire, quand IndexedDB est absent ou refuse d'écrire
// (certains navigateurs intégrés). Les données vivent alors le temps de la page.
function memoryDB() {
  const data = new Map(COLLECTIONS.map((c) => [c, new Map()]));
  const storeOf = (c) => ({
    put: async (r) => void data.get(c).set(r.id, structuredClone(r)),
  });
  return {
    kind: 'memoire',
    getAll: async (c) => [...data.get(c).values()].map((r) => structuredClone(r)),
    get: async (c, id) => (data.get(c).has(id) ? structuredClone(data.get(c).get(id)) : undefined),
    put: async (c, r) => void data.get(c).set(r.id, structuredClone(r)),
    delete: async (c, id) => void data.get(c).delete(id),
    transaction: (c) => ({ store: storeOf(c), done: Promise.resolve() }),
  };
}

async function openIndexedDB() {
  const database = await openDB(DB_NAME, DB_VERSION, {
    upgrade(d) {
      for (const name of COLLECTIONS) {
        if (!d.objectStoreNames.contains(name)) d.createObjectStore(name, { keyPath: 'id' });
      }
    },
  });
  // Vérifie qu'on peut vraiment écrire (certains cadres intégrés acceptent d'ouvrir mais refusent d'écrire).
  await database.put('settings', { id: '__test__' });
  await database.delete('settings', '__test__');
  database.kind = 'indexeddb';
  return database;
}

function db() {
  if (!dbPromise) {
    dbPromise = (async () => {
      try {
        if (!globalThis.indexedDB) throw new Error('IndexedDB absent');
        return await Promise.race([
          openIndexedDB(),
          new Promise((_, rej) => setTimeout(() => rej(new Error('IndexedDB ne répond pas')), 4000)),
        ]);
      } catch (e) {
        console.warn('Stockage en mémoire :', e.message);
        return memoryDB();
      }
    })();
  }
  return dbPromise;
}

// 'indexeddb' (données gardées sur l'appareil) ou 'memoire' (perdues en fermant la page).
export async function storageKind() {
  return (await db()).kind;
}

function check(collection) {
  if (!COLLECTIONS.includes(collection)) {
    throw new Error(`Collection inconnue : ${collection}`);
  }
}

export function newId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function stamp(obj, existing) {
  const now = new Date().toISOString();
  return {
    ...obj,
    id: obj.id || newId(),
    created_at: existing?.created_at || obj.created_at || now,
    updated_at: now,
  };
}

function notify(collection) {
  for (const cb of listeners.get(collection) || []) {
    try {
      cb();
    } catch (e) {
      console.error(e);
    }
  }
}

export async function list(collection) {
  check(collection);
  return (await db()).getAll(collection);
}

export async function get(collection, id) {
  check(collection);
  return (await db()).get(collection, id);
}

export async function save(collection, obj) {
  check(collection);
  const database = await db();
  const existing = obj.id ? await database.get(collection, obj.id) : undefined;
  const record = stamp(obj, existing);
  await database.put(collection, record);
  notify(collection);
  return record;
}

// Enregistre beaucoup d'objets dans une seule transaction (import Garmin).
export async function saveMany(collection, objs) {
  check(collection);
  const database = await db();
  const tx = database.transaction(collection, 'readwrite');
  const records = objs.map((o) => stamp(o));
  await Promise.all([...records.map((r) => tx.store.put(r)), tx.done]);
  notify(collection);
  return records;
}

export async function remove(collection, id) {
  check(collection);
  await (await db()).delete(collection, id);
  notify(collection);
}

// Remplace tout le contenu d'une collection, tel quel (restauration depuis le cloud).
export async function replaceAll(collection, objs) {
  check(collection);
  const database = await db();
  for (const r of await database.getAll(collection)) await database.delete(collection, r.id);
  for (const r of objs) if (r?.id) await database.put(collection, r);
  notify(collection);
}

export function subscribe(collection, cb) {
  check(collection);
  if (!listeners.has(collection)) listeners.set(collection, new Set());
  listeners.get(collection).add(cb);
  return () => listeners.get(collection).delete(cb);
}

// Pour les tests uniquement.
export async function _reset() {
  if (dbPromise) (await dbPromise).close?.();
  dbPromise = null;
  if (!globalThis.indexedDB) return;
  await new Promise((res) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = req.onerror = req.onblocked = () => res();
  });
}
