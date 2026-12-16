// Seul point d'accès aux données de l'appli (IndexedDB).
// Aucun autre module ne doit toucher IndexedDB directement.
import { openDB } from 'idb';

export const COLLECTIONS = ['sessions', 'goals', 'templates', 'settings'];
const DB_NAME = 'monsport';
const DB_VERSION = 1;

let dbPromise = null;
const listeners = new Map(); // collection -> Set<callback>

function db() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(database) {
        for (const name of COLLECTIONS) {
          if (!database.objectStoreNames.contains(name)) {
            database.createObjectStore(name, { keyPath: 'id' });
          }
        }
      },
    });
  }
  return dbPromise;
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

export function subscribe(collection, cb) {
  check(collection);
  if (!listeners.has(collection)) listeners.set(collection, new Set());
  listeners.get(collection).add(cb);
  return () => listeners.get(collection).delete(cb);
}

// Pour les tests uniquement.
export async function _reset() {
  if (dbPromise) (await dbPromise).close();
  dbPromise = null;
  await new Promise((res) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = req.onerror = req.onblocked = () => res();
  });
}
