import { describe, it, expect } from 'vitest';
import { sessionSteps } from '../src/lib/steps.js';
import { PRESETS, describeInterval } from '../src/lib/intervals.js';

describe('étapes lisibles', () => {
  it('pyramide allégée : nom, version et une ligne par effort', () => {
    const s = sessionSteps('Version allégée : environ deux tiers des répétitions, récupérations plus longues. Pyramide : 20 min de footing, puis 200 m VMA (3:51/km), récup 1 min en trottinant, puis 400 m VMA (3:51/km), récup 1 min 30 en trottinant, 10 min de retour au calme');
    expect(s.name).toBe('Pyramide');
    expect(s.intro).toMatch(/^Version allégée/);
    expect(s.steps).toEqual([
      { label: '20 min de footing', sub: null },
      { label: '200 m VMA (3:51/km)', sub: 'Récup 1 min en trottinant' },
      { label: '400 m VMA (3:51/km)', sub: 'Récup 1 min 30 en trottinant' },
      { label: '10 min de retour au calme', sub: null },
    ]);
  });
  it('rien ne se perd, même avec des séries entre parenthèses', () => {
    const letters = (t) => t.replace(/puis |[^\p{L}\d]/giu, '').toLowerCase();
    for (const p of PRESETS) {
      const d = describeInterval(p);
      const { steps } = sessionSteps(d);
      expect(letters(steps.map((x) => x.label + (x.sub || '')).join('')), p.name).toBe(letters(d));
      expect(steps.length, p.name).toBeGreaterThan(1);
    }
  });
  it('texte libre ou vide', () => {
    expect(sessionSteps('Avec le club').steps).toEqual([{ label: 'Avec le club', sub: null }]);
    expect(sessionSteps(null).steps).toEqual([]);
  });
});
