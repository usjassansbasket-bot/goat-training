import { useEffect, useState, useCallback } from 'react';
import * as store from '../lib/store.js';

// Liste d'une collection, mise à jour à chaque changement.
export function useCollection(name) {
  const [items, setItems] = useState(null);
  const reload = useCallback(() => store.list(name).then(setItems), [name]);
  useEffect(() => {
    reload();
    return store.subscribe(name, reload);
  }, [name, reload]);
  return items;
}

export const DEFAULT_PREFS = { id: 'prefs', accent: 'accent-bleu', mode: 'dark', seeded_templates: false };

const LS_KEY = 'monsport-prefs';
function readLocal() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || '{}');
  } catch {
    return {};
  }
}

// Réglages : appliqués tout de suite (état React), puis enregistrés au mieux
// (IndexedDB via le store, et une copie dans localStorage si disponible).
export function usePrefs() {
  const all = useCollection('settings');
  const [local, setLocal] = useState(readLocal);
  const stored = all?.find((s) => s.id === 'prefs') || {};
  const prefs = { ...DEFAULT_PREFS, ...stored, ...local };
  const setPrefs = async (patch) => {
    const next = { ...local, ...patch };
    setLocal(next);
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(next));
    } catch {
      /* indisponible dans certains cadres intégrés */
    }
    try {
      await store.save('settings', { ...prefs, ...patch, id: 'prefs' });
    } catch (e) {
      console.warn('Réglages non enregistrés :', e);
    }
  };
  return [prefs, setPrefs, all !== null];
}

// Photo de fond : gardée à part des réglages (elle pèse quelques centaines de Ko).
const WALL_KEY = 'monsport-wallpaper';
function readWallLocal() {
  try {
    return localStorage.getItem(WALL_KEY);
  } catch {
    return null;
  }
}

export function useWallpaperImage() {
  const all = useCollection('settings');
  const [local, setLocal] = useState(readWallLocal);
  const stored = all?.find((s) => s.id === 'wallpaper');
  // local : photo choisie ici ; '' = retirée ; null = rien en local, on lit le stockage.
  const image = local || (local === '' ? null : stored?.image || null);
  const setImage = async (dataUrl) => {
    setLocal(dataUrl || '');
    try {
      localStorage.setItem(WALL_KEY, dataUrl || '');
    } catch {
      // Trop gros ou indisponible : on efface l'ancienne copie, IndexedDB prend le relais.
      try { localStorage.removeItem(WALL_KEY); } catch { /* rien */ }
    }
    try {
      await store.save('settings', { id: 'wallpaper', image: dataUrl || null });
    } catch (e) {
      console.warn('Photo non enregistrée :', e);
    }
  };
  return [image, setImage];
}

// Un enregistrement de la collection « settings » (profil, programme…).
export function useSetting(id) {
  const all = useCollection('settings');
  const value = all ? all.find((s) => s.id === id) || null : undefined;
  const save = (v) => (v ? store.save('settings', { ...v, id }) : store.remove('settings', id));
  return [value, save, all !== null];
}
