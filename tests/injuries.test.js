import { describe, it, expect } from 'vitest';
import { INJURIES, STAGES, injurySession, injuriesFor } from '../src/lib/injuries.js';
import { EXERCISE_BY_ID, PAIN_AREAS } from '../src/lib/exercises.js';
import { BODY_POINTS } from '../src/ui/Body.jsx';
import { PAIN_PLAN } from '../src/lib/guard.js';
import { buildRenfo } from '../src/lib/renfo.js';

describe('renfo par blessure', () => {
  it('chaque blessure est complète, et ses exercices existent', () => {
    for (const [id, x] of Object.entries(INJURIES)) {
      expect(PAIN_AREAS[x.zone], id).toBeTruthy();
      for (const k of ['name', 'medical', 'where', 'why', 'consult', 'tag']) expect(x[k], `${id} ${k}`).toBeTruthy();
      expect(x.sources.length, id).toBeGreaterThan(0);
      if (x.isMedical) { expect(injurySession(id, 'calme')).toBeNull(); continue; }
      for (const st of Object.keys(STAGES)) {
        for (const [ids] of x.stages[st].ex) for (const e of [].concat(ids)) expect(EXERCISE_BY_ID[e], `${id} ${e}`).toBeTruthy();
        // Faisable sans aucun matériel, sans doublon, en moins de 35 min.
        const s = injurySession(id, st, []);
        expect(s.exercises.length, `${id} ${st}`).toBe(x.stages[st].ex.length);
        expect(new Set(s.exercises.map((e) => e.exercise_id)).size).toBe(s.exercises.length);
        expect(s.minutes, `${id} ${st}`).toBeLessThanOrEqual(35);
        // Exercices tenus d'un côté à la fois : nombre pair de séries.
        for (const e of s.exercises) { const d = EXERCISE_BY_ID[e.exercise_id]; if (d.timed && d.side) expect(e.sets.length % 2, `${id} ${st} ${d.id}`).toBe(0); }
      }
    }
  });
  it('pas de saut tant que ça fait mal ou en reprise', () => {
    const jumps = ['sautillements', 'squat_saute', 'sauts_lateraux', 'fentes_sautees'];
    for (const x of Object.values(INJURIES)) for (const st of ['calme', 'reprise']) for (const [ids] of x.stages?.[st].ex || []) expect(jumps).not.toContain(ids);
  });
  it('chaque zone a son point sur le corps et son plan de reprise', () => {
    for (const z of Object.keys(PAIN_AREAS)) { expect(BODY_POINTS[z], z).toBeTruthy(); expect(PAIN_PLAN[z], z).toBeTruthy(); }
    expect(injuriesFor({ jambe: 'legere' }).map((x) => x.id)).toContain('periostite');
    expect(injuriesFor({})).toEqual([]);
  });
  it('une blessure suivie ouvre les séances habituelles', () => {
    const r = buildRenfo({ focus: 'force', injuries: { periostite: 'prevention' } });
    expect(r.exercises[0].exercise_id).toBe('mollets_flechis');
    expect(r.exercises.length).toBeLessThanOrEqual(6);
    expect(new Set(r.exercises.map((e) => e.exercise_id)).size).toBe(r.exercises.length);
    // Encore douloureux : la zone est ménagée dans le reste de la séance.
    const c = buildRenfo({ focus: 'explosif', injuries: { tendon_rotulien: 'calme' }, pains: { genou: 'forte' } });
    expect(c.exercises.some((e) => EXERCISE_BY_ID[e.exercise_id].joints.includes('genou'))).toBe(false);
    expect(buildRenfo({ focus: 'force', injuries: { inconnue: 'calme' } }).exercises).toEqual(buildRenfo({ focus: 'force' }).exercises);
  });
});
