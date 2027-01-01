import { describe, it, expect } from 'vitest';
import { INJURIES, STAGES, injurySession, injuriesFor, injuryIds, injuryName, DUOS } from '../src/lib/injuries.js';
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

describe('séance de blessure adaptée', () => {
  const keys = [...Object.keys(INJURIES).filter((id) => !INJURIES[id].isMedical), ...DUOS];
  const gears = [[], ['elastique'], ['halteres'], ['salle']];
  const jumps = ['sautillements', 'squat_saute', 'sauts_lateraux', 'fentes_sautees'];
  it('tient dans la durée demandée, avec le matériel coché, sans doublon', () => {
    for (const key of keys) for (const st of Object.keys(STAGES)) for (const gear of gears) for (const level of ['debutant', 'intermediaire']) for (const minutes of [10, 20, 30]) {
      const s = injurySession(key, st, gear, { minutes, level });
      const id = `${key} ${st} ${gear} ${level} ${minutes} → ${s.minutes}`;
      expect(s.minutes, id).toBeLessThanOrEqual(minutes + 2);
      expect(s.minutes, id).toBeGreaterThanOrEqual(minutes - 5);
      expect(s.exercises.length, id).toBeGreaterThan(1);
      expect(new Set(s.exercises.map((e) => e.exercise_id)).size, id).toBe(s.exercises.length);
      const have = new Set(['pdc', ...gear, ...(gear.includes('salle') ? ['halteres', 'elastique'] : [])]);
      for (const e of s.exercises) {
        const d = EXERCISE_BY_ID[e.exercise_id];
        expect(d.equip.some((q) => have.has(q)), `${id} ${d.id}`).toBe(true);
        if (d.timed && d.side) expect(e.sets.length % 2, `${id} ${d.id}`).toBe(0);
        if (st !== 'prevention') expect(jumps).not.toContain(d.id);
      }
    }
  });
  it('le matériel change les exercices, et on peut en changer un', () => {
    const ids = (gear, opts) => injurySession('essuie_glace', 'reprise', gear, { minutes: 20, ...opts }).exercises.map((e) => e.exercise_id);
    expect(ids([])).toContain('abduction_allongee');
    expect(ids(['elastique'])).toContain('marche_laterale');
    expect(ids([], { swaps: { 0: 1 } })[0]).not.toBe(ids([])[0]);
    expect(injurySession('periostite', 'prevention', ['halteres'], { minutes: 20 }).exercises[0].tip).toMatch(/haltère/);
    expect(injurySession('periostite', 'calme', ['halteres'], { minutes: 20 }).exercises.some((e) => e.tip)).toBe(false);
  });
  it('deux blessures : les deux sont travaillées, même en 10 min, et chacune a son étape', () => {
    expect(injuryIds('periostite+essuie_glace')).toEqual(['periostite', 'essuie_glace']);
    expect(injuryIds('periostite+inconnue')).toEqual(['periostite']);
    expect(injuryName(DUOS[0])).toBe('Périostite + essuie-glace');
    const s = injurySession(DUOS[0], 'calme', [], { minutes: 10 });
    expect(s.exercises.slice(0, 2).map((e) => e.exercise_id)).toEqual(['mollets_maintien', 'abduction_allongee']);
    // Tibia en prévention mais genou encore douloureux : ni saut ni flexion du genou.
    const m = injurySession(DUOS[0], { periostite: 'prevention', essuie_glace: 'calme' }, [], { minutes: 30 });
    expect(m.exercises.some((e) => EXERCISE_BY_ID[e.exercise_id].joints.includes('genou'))).toBe(false);
    expect(m.exercises.map((e) => e.exercise_id)).toContain('mollets_flechis');
  });
  it('une douleur forte notée ramène à la version douce', () => {
    const s = injurySession('periostite', 'prevention', [], { minutes: 20, pains: { jambe: 'forte' } });
    expect(s.notes.length).toBe(1);
    expect(s.exercises[0].exercise_id).toBe('mollets_maintien');
  });
});
