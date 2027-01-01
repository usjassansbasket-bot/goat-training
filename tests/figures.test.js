import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FIGURES, MUSCLES } from '../src/lib/figures.js';
import { EXERCISES } from '../src/lib/exercises.js';
import { ROUTINES } from '../src/lib/renfo.js';
import { ExerciseFigure, motionPath } from '../src/ui/ExerciseFigure.jsx';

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

describe('aides à la lecture du mouvement', () => {
  it('flèche et loupe se dessinent proprement, et un mouvement visible a sa flèche', () => {
    globalThis.window ||= {};
    for (const e of EXERCISES) for (const phase of [0, 0.5, 0.8]) {
      const svg = renderToStaticMarkup(createElement(ExerciseFigure, { id: e.id, phase, aids: true }));
      expect(svg, e.id).not.toMatch(/NaN|Infinity|undefined/);
    }
    for (const id of ['squat_pdc', 'pont_fessier', 'pointes_mur', 'clamshell', 'abduction_allongee', 'fessier_mur', 'mollets_flechis']) expect(motionPath(id), id).toBeTruthy();
    for (const id of ['gainage', 'bird_dog', 'dead_bug']) expect(motionPath(id), id).toBeNull();
    expect(renderToStaticMarkup(createElement(ExerciseFigure, { id: 'pied_court', phase: 0, aids: true }))).toContain('data-loupe');
    expect(renderToStaticMarkup(createElement(ExerciseFigure, { id: 'pied_court', phase: 0 }))).not.toContain('data-loupe');
  });
});
