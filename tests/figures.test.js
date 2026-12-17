import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FIGURES, MUSCLES } from '../src/lib/figures.js';
import { EXERCISES } from '../src/lib/exercises.js';
import { ROUTINES } from '../src/lib/renfo.js';
import { ExerciseFigure } from '../src/ui/ExerciseFigure.jsx';

describe('visuels des exercices', () => {
  it('chaque exercice et chaque étape de mobilité a son visuel', () => {
    for (const e of EXERCISES) expect(FIGURES[e.id], e.id).toBeTruthy();
    for (const r of Object.values(ROUTINES)) for (const s of r.steps) expect(FIGURES[s.fig], s.name).toBeTruthy();
  });
  it('les exercices ont consignes, erreur à éviter et muscles connus', () => {
    for (const e of EXERCISES) {
      const f = FIGURES[e.id];
      expect(f.how?.length, e.id).toBeGreaterThan(0);
      expect(f.avoid, e.id).toBeTruthy();
      for (const m of [...(f.m || []), ...(f.m2 || [])]) expect(MUSCLES[m], `${e.id} ${m}`).toBeTruthy();
    }
  });
  it('chaque figure se dessine sans valeur invalide', () => {
    globalThis.window ||= {};
    for (const id of Object.keys(FIGURES)) {
      for (const phase of [0, 0.3, 0.5, 0.8]) {
        const svg = renderToStaticMarkup(createElement(ExerciseFigure, { id, phase }));
        expect(svg, id).not.toMatch(/NaN|Infinity/);
      }
    }
  });
});
