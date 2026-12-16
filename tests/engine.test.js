import { describe, it, expect } from 'vitest';
import { suggestSession, pickTemplate, lastPerformance } from '../src/lib/engine.js';
import { STARTER_TEMPLATES, EXERCISES, EXERCISE_BY_ID, GROUPS, repsLabel } from '../src/lib/exercises.js';

const TODAY = '2026-12-16'; // mercredi
// Modèles de test (avec charges) pour vérifier la logique d'adaptation.
const sets = (n, reps, kg = 0) => Array.from({ length: n }, () => ({ reps, kg }));
const FIXTURES = [
  { starter: 'haut', name: 'Haut du corps', exercises: [
    { exercise_id: 'developpe_couche', sets: sets(4, 8, 40) }, { exercise_id: 'tractions', sets: sets(4, 6) },
    { exercise_id: 'developpe_militaire', sets: sets(3, 10, 20) }, { exercise_id: 'rowing_haltere', sets: sets(3, 10, 16) },
    { exercise_id: 'face_pull', sets: sets(3, 15, 10) }, { exercise_id: 'gainage', sets: sets(3, 45) }] },
  { starter: 'bas', name: 'Bas du corps', exercises: [
    { exercise_id: 'squat', sets: sets(4, 6, 60) }, { exercise_id: 'souleve_roumain', sets: sets(3, 8, 50) },
    { exercise_id: 'fentes', sets: sets(3, 10, 12) }, { exercise_id: 'leg_curl', sets: sets(3, 12, 25) },
    { exercise_id: 'mollets', sets: sets(3, 15, 20) }, { exercise_id: 'dead_bug', sets: sets(3, 10) }] },
  { starter: 'coureur', name: 'Full body coureur', exercises: [
    { exercise_id: 'split_squat', sets: sets(3, 8, 10) }, { exercise_id: 'hip_thrust', sets: sets(3, 10, 40) },
    { exercise_id: 'mollets', sets: sets(3, 15, 20) }, { exercise_id: 'pompes', sets: sets(3, 12) },
    { exercise_id: 'rowing_inverse', sets: sets(3, 10) }, { exercise_id: 'abduction', sets: sets(2, 15) },
    { exercise_id: 'gainage_lateral', sets: sets(2, 30) }] },
];
const tpls = FIXTURES.map((t, i) => ({ ...t, id: t.starter, created_at: `2026-01-0${i + 1}` }));
const [HAUT, BAS, COUREUR] = tpls;
const ids = (r) => r.exercises.map((x) => x.exercise_id);
const sug = (o) => suggestSession({ today: TODAY, templates: tpls, ...o });

describe('catalogue', () => {
  it('41 exercices, 6 groupes, ids uniques', () => {
    expect(EXERCISES).toHaveLength(41);
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(41);
    expect(new Set(EXERCISES.map((e) => e.group))).toEqual(new Set(Object.keys(GROUPS)));
  });
  it('les modèles de départ n’utilisent que des exercices connus', () => {
    for (const t of STARTER_TEMPLATES) for (const x of t.exercises) expect(EXERCISE_BY_ID[x.exercise_id]).toBeTruthy();
    expect(STARTER_TEMPLATES.map((t) => t.name)).toEqual(['Pieds, chevilles et mollets', 'Hanches et gainage', 'Force du coureur']);
  });
  it('les modèles de départ sont du renfo de coureur : sans charge', () => {
    for (const t of STARTER_TEMPLATES) for (const x of t.exercises) expect(x.sets.every((s) => s.kg === 0)).toBe(true);
  });
  it('les exercices en durée s’affichent en secondes', () => {
    expect(repsLabel('gainage', 40)).toBe('40 s');
    expect(repsLabel('squat_pdc', 12)).toBe('12');
  });
});

describe('rotation et habitudes', () => {
  it('sans historique : premier modèle créé', () => {
    expect(pickTemplate(tpls, []).id).toBe('haut');
  });
  it('choisit un modèle jamais fait avant les autres', () => {
    const s = [{ sport: 'muscu', template_id: 'haut', date: '2026-12-10' }, { sport: 'muscu', template_id: 'bas', date: '2026-12-12' }];
    expect(pickTemplate(tpls, s).id).toBe('coureur');
  });
  it('sinon le modèle fait le plus anciennement', () => {
    const s = [
      { sport: 'muscu', template_id: 'haut', date: '2026-12-14' },
      { sport: 'muscu', template_id: 'bas', date: '2026-12-08' },
      { sport: 'muscu', template_id: 'coureur', date: '2026-12-11' },
    ];
    expect(pickTemplate(tpls, s).id).toBe('bas');
  });
  it('explique la rotation', () => {
    expect(sug({}).reasons[0]).toMatch(/Rotation/);
  });
  it('pas de rotation si le modèle est imposé', () => {
    const r = sug({ template: BAS });
    expect(r.template.id).toBe('bas');
    expect(r.reasons.join()).not.toMatch(/Rotation/);
  });
  it('aucun modèle : rien à proposer', () => {
    expect(suggestSession({ today: TODAY, templates: [] })).toBeNull();
  });
  it('dernière performance retrouvée par exercice', () => {
    const s = [
      { sport: 'muscu', date: '2026-12-01', effort: 6, exercises: [{ exercise_id: 'squat', sets: [{ reps: 6, kg: 60 }] }] },
      { sport: 'muscu', date: '2026-12-08', effort: 6, exercises: [{ exercise_id: 'squat', sets: [{ reps: 6, kg: 65 }] }] },
    ];
    expect(lastPerformance(s, 'squat').sets[0].kg).toBe(65);
    expect(lastPerformance(s, 'fentes')).toBeNull();
  });
  it('+2,5 kg si la dernière séance était complète et facile', () => {
    const s = [{ sport: 'muscu', date: '2026-12-08', effort: 6, exercises: [{ exercise_id: 'squat', sets: [{ reps: 6, kg: 70 }, { reps: 6, kg: 70 }] }] }];
    const r = sug({ template: BAS, sessions: s });
    expect(r.exercises[0].sets[0].kg).toBe(72.5);
    expect(r.reasons.join()).toMatch(/\+2,5 kg/);
  });
  it('même charge si des répétitions ont manqué', () => {
    const s = [{ sport: 'muscu', date: '2026-12-08', effort: 6, exercises: [{ exercise_id: 'squat', sets: [{ reps: 6, kg: 70 }, { reps: 4, kg: 70 }] }] }];
    expect(sug({ template: BAS, sessions: s }).exercises[0].sets[0].kg).toBe(70);
  });
  it('même charge si la séance était dure (effort 8+)', () => {
    const s = [{ sport: 'muscu', date: '2026-12-08', effort: 9, exercises: [{ exercise_id: 'squat', sets: [{ reps: 6, kg: 70 }] }] }];
    expect(sug({ template: BAS, sessions: s }).exercises[0].sets[0].kg).toBe(70);
  });
  it('rien à adapter : modèle tel quel', () => {
    const r = sug({ template: HAUT });
    expect(ids(r)).toEqual(HAUT.exercises.map((x) => x.exercise_id));
    expect(r.reasons).toEqual(['Rien à adapter : séance du modèle telle quelle.']);
  });
  it('ne modifie pas le modèle d’origine', () => {
    const before = JSON.stringify(BAS);
    sug({ template: BAS, pains: { genou: 'legere' } });
    expect(JSON.stringify(BAS)).toBe(before);
  });
});

describe('douleurs', () => {
  it('genou, douleur forte : squat remplacé par un exercice jambes sans genou', () => {
    const r = sug({ template: BAS, pains: { genou: 'forte' } });
    expect(ids(r)).not.toContain('squat');
    for (const id of ids(r)) expect(EXERCISE_BY_ID[id].joints).not.toContain('genou');
    expect(r.reasons.join()).toMatch(/Squat barre remplacé par/);
  });
  it('genou, gêne légère : charge réduite de 30 %', () => {
    const r = sug({ template: BAS, pains: { genou: 'legere' } });
    expect(r.exercises[0]).toMatchObject({ exercise_id: 'squat' });
    expect(r.exercises[0].sets[0].kg).toBe(42.5); // 60 × 0,7 = 42 -> arrondi 2,5
  });
  it('cheville : mollets remplacés', () => {
    const r = sug({ template: COUREUR, pains: { cheville: 'forte' } });
    expect(ids(r)).not.toContain('mollets');
  });
  it('hanche forte : remplacements sans hanche', () => {
    const r = sug({ template: BAS, pains: { hanche: 'forte' } });
    for (const id of ids(r)) expect(EXERCISE_BY_ID[id].joints).not.toContain('hanche');
  });
  it('bas du dos : soulevé de terre roumain remplacé', () => {
    const r = sug({ template: BAS, pains: { bas_du_dos: 'forte' } });
    expect(ids(r)).not.toContain('souleve_roumain');
  });
  it('épaule : développé militaire remplacé, pas de doublon dans la séance', () => {
    const r = sug({ template: HAUT, pains: { epaule: 'forte' } });
    expect(ids(r)).not.toContain('developpe_militaire');
    expect(new Set(ids(r)).size).toBe(ids(r).length);
  });
  it('coude/poignet + épaule forts : exercice retiré s’il n’y a pas d’alternative', () => {
    const r = sug({ template: HAUT, pains: { coude_poignet: 'forte', epaule: 'forte' } });
    expect(r.reasons.join()).toMatch(/retiré/);
    for (const id of ids(r)) {
      expect(EXERCISE_BY_ID[id].joints).not.toContain('coude_poignet');
      expect(EXERCISE_BY_ID[id].joints).not.toContain('epaule');
    }
  });
  it('remplacement par un exercice sans charge : kg remis à 0', () => {
    const r = sug({ template: BAS, pains: { genou: 'forte', hanche: 'forte', bas_du_dos: 'forte', cheville: 'forte' } });
    for (const x of r.exercises) if (!EXERCISE_BY_ID[x.exercise_id].loaded) expect(x.sets.every((s) => s.kg === 0)).toBe(true);
  });
});

describe('semaine', () => {
  it('séance dure hier : une série de moins', () => {
    const r = sug({ template: BAS, sessions: [{ sport: 'course', date: '2026-12-15', effort: 8, duration_min: 60 }] });
    expect(r.exercises[0].sets).toHaveLength(3);
    expect(r.reasons.join()).toMatch(/hier/);
  });
  it('séance dure aujourd’hui aussi', () => {
    const r = sug({ template: BAS, sessions: [{ sport: 'basket', date: TODAY, effort: 9, duration_min: 90 }] });
    expect(r.reasons.join()).toMatch(/aujourd'hui/);
  });
  it('séance facile hier : pas de changement', () => {
    const r = sug({ template: BAS, sessions: [{ sport: 'course', date: '2026-12-15', effort: 5, duration_min: 40 }] });
    expect(r.exercises[0].sets).toHaveLength(4);
  });
  it('objectif A dans 10 jours : volume réduit', () => {
    const r = sug({ template: BAS, goals: [{ name: 'Trail des Monts', date: '2026-12-23', priority: 'A' }] });
    expect(r.exercises[0].sets).toHaveLength(2); // 4 × 0,6 arrondi
    expect(r.reasons.join()).toMatch(/Trail des Monts dans 7 jours/);
  });
  it('objectif C ou lointain : pas de réduction', () => {
    const r = sug({ template: BAS, goals: [{ name: 'x', date: '2026-12-20', priority: 'C' }, { name: 'y', date: '2027-02-01', priority: 'A' }] });
    expect(r.exercises[0].sets).toHaveLength(4);
  });
  it('déjà 3 séances muscu cette semaine : séance courte', () => {
    const s = ['2026-12-14', '2026-12-15', '2026-12-16'].map((date) => ({ sport: 'muscu', date, effort: 5, exercises: [] }));
    const r = sug({ template: BAS, sessions: s });
    expect(r.exercises).toHaveLength(3);
  });
});
