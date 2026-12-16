import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import * as store from '../src/lib/store.js';

beforeEach(() => store._reset());

describe('store', () => {
  it('ajoute id, created_at et updated_at', async () => {
    const r = await store.save('sessions', { sport: 'course' });
    expect(r.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(r.created_at).toBeTruthy();
    expect(r.updated_at).toBe(r.created_at);
  });

  it('garde created_at à la modification', async () => {
    const r = await store.save('sessions', { sport: 'course' });
    await new Promise((res) => setTimeout(res, 5));
    const r2 = await store.save('sessions', { ...r, sport: 'basket' });
    expect(r2.created_at).toBe(r.created_at);
    expect(r2.updated_at > r.updated_at).toBe(true);
    expect((await store.get('sessions', r.id)).sport).toBe('basket');
  });

  it('liste, supprime et prévient les abonnés', async () => {
    let calls = 0;
    const off = store.subscribe('sessions', () => calls++);
    const a = await store.save('sessions', { n: 1 });
    await store.save('sessions', { n: 2 });
    expect(await store.list('sessions')).toHaveLength(2);
    await store.remove('sessions', a.id);
    expect(await store.list('sessions')).toHaveLength(1);
    expect(calls).toBe(3);
    off();
    await store.save('sessions', { n: 3 });
    expect(calls).toBe(3);
  });

  it('saveMany enregistre tout en une fois et ne prévient qu’une fois', async () => {
    let calls = 0;
    store.subscribe('sessions', () => calls++);
    const many = Array.from({ length: 1500 }, (_, i) => ({ n: i }));
    const r = await store.saveMany('sessions', many);
    expect(r).toHaveLength(1500);
    expect(await store.list('sessions')).toHaveLength(1500);
    expect(calls).toBe(1);
  });

  it('refuse une collection inconnue', async () => {
    await expect(store.list('chats')).rejects.toThrow('Collection inconnue');
  });
});

describe('stockage de secours', () => {
  it('sans IndexedDB : tout marche en mémoire', async () => {
    const saved = globalThis.indexedDB;
    await store._reset();
    delete globalThis.indexedDB;
    try {
      expect(await store.storageKind()).toBe('memoire');
      const r = await store.save('settings', { id: 'prefs', accent: 'accent-vert' });
      expect((await store.get('settings', 'prefs')).accent).toBe('accent-vert');
      await store.saveMany('sessions', [{ n: 1 }, { n: 2 }]);
      expect(await store.list('sessions')).toHaveLength(2);
      await store.remove('settings', r.id);
      expect(await store.list('settings')).toHaveLength(0);
    } finally {
      globalThis.indexedDB = saved;
      await store._reset();
    }
  });
  it('avec IndexedDB : stockage durable', async () => {
    expect(await store.storageKind()).toBe('indexeddb');
  });
});
