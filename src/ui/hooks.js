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

export const DEFAULT_PREFS = { id: 'prefs', accent: 'accent-orange', mode: 'system', seeded_templates: false };

export function usePrefs() {
  const all = useCollection('settings');
  const prefs = { ...DEFAULT_PREFS, ...(all?.find((s) => s.id === 'prefs') || {}) };
  const setPrefs = (patch) => store.save('settings', { ...prefs, ...patch });
  return [prefs, setPrefs, all !== null];
}
