import { describe, it, expect } from 'vitest';
import { FOCUS, buildRenfo, planRenfoWeek, equipSet, focusRotation, routineSteps, routineSeconds, ROUTINES } from '../src/lib/renfo.js';
import { EXERCISE_BY_ID } from '../src/lib/exercises.js';

const day = (date, items = [], extra = {}) => ({ date, items, events: [], ...extra });

describe('buildRenfo', () => {
  it('poids du corps seul : aucun exercice qui demande du matériel', () => {
    const r = buildRenfo({ focus: 'force', equip: [] });
    expect(r.exercises.length).toBeGreaterThanOrEqual(4);
    for (const x of r.exercises) expect(EXERCISE_BY_ID[x.exercise_id].equip).toContain('pdc');
  });
  it('en salle : on prend la version chargée', () => {
    const r = buildRenfo({ focus: 'force', equip: ['salle'] });
    expect(r.exercises[0].exercise_id).toBe('squat');
    expect(equipSet(['salle']).has('halteres')).toBe(true);
  });
  it('douleur forte au genou : rien qui charge le genou', () => {
    const r = buildRenfo({ focus: 'force', equip: ['halteres'], pains: { genou: 'forte' } });
    for (const x of r.exercises) expect(EXERCISE_BY_ID[x.exercise_id].joints).not.toContain('genou');
    expect(r.notes.length).toBeGreaterThan(0);
  });
  it('durée : 15 min = 4 exercices, débutant = 2 séries', () => {
    const r = buildRenfo({ focus: 'hanches', minutes: 15, level: 'debutant', equip: ['elastique'] });
    expect(r.exercises).toHaveLength(4);
    expect(r.exercises[0].sets).toHaveLength(2);
  });
  it('changer un exercice prend une autre option du même poste', () => {
    const a = buildRenfo({ focus: 'force', equip: ['salle'] });
    const b = buildRenfo({ focus: 'force', equip: ['salle'], swaps: { 0: 1 } });
    expect(b.exercises[0].exercise_id).not.toBe(a.exercises[0].exercise_id);
  });
});

describe('planRenfoWeek', () => {
  const run = (subtype, extra = {}) => ({ kind: 'course', subtype, state: 'prevue', source: 'programme', ...extra });
  it('évite la veille du fractionné et du match, et deux jours de suite', () => {
    const days = [
      day('2026-12-14'), day('2026-12-15', [run('fractionne', { isQuality: true })]), day('2026-12-16'),
      day('2026-12-17', [run('footing')]), day('2026-12-18'), day('2026-12-19', [{ kind: 'basket', subtype: 'match', isMatch: true, source: 'fixe' }]), day('2026-12-20', [run('sortie_longue', { isLong: true })]),
    ];
    const plan = planRenfoWeek({ days, sports: ['course', 'basket'], perWeek: 2, today: '2026-12-14' });
    const dates = plan.map((p) => p.date);
    // Lundi (veille du fractionné), vendredi (veille du match), samedi et dimanche (match, sortie longue) sont exclus ;
    // jeudi touche mercredi : un seul bon jour cette semaine.
    expect(dates).toEqual(['2026-12-16']);
    expect(plan[0].focus).toBe('force');
  });
  it('garde la séance de renfo du programme et ne propose pas un jour pas dispo', () => {
    const days = [day('2026-12-14', [{ kind: 'muscu', source: 'programme', state: 'prevue', duration: 20, workout: { template: 'pieds' } }]),
      day('2026-12-15'), day('2026-12-16', [], { status: 'indispo' }), day('2026-12-17'), day('2026-12-18'), day('2026-12-19'), day('2026-12-20')];
    const plan = planRenfoWeek({ days, sports: ['course'], perWeek: 2, today: '2026-12-14' });
    expect(plan[0]).toMatchObject({ date: '2026-12-14', source: 'programme', focus: 'pieds', minutes: 20 });
    expect(plan.map((p) => p.date)).not.toContain('2026-12-16');
    expect(plan.map((p) => p.date)).not.toContain('2026-12-15');
  });
  it('rotation selon les sports', () => {
    expect(focusRotation(['basket'])[0]).toBe('explosif');
    expect(focusRotation(['course'])).toEqual(['force', 'pieds', 'hanches']);
  });
});

describe('routines', () => {
  it('chaque côté = deux étapes, durée totale', () => {
    const steps = routineSteps(ROUTINES.retour);
    expect(steps.length).toBeGreaterThan(ROUTINES.retour.steps.length);
    expect(routineSeconds(ROUTINES.echauffement)).toBeGreaterThan(240);
  });
});

describe('prévention et trail', () => {
  it('complètes sans matériel, avec matériel, et selon la durée', () => {
    for (const focus of ['prevention', 'trail']) {
      for (const equip of [[], ['halteres'], ['elastique']]) {
        for (const [minutes, n] of [[15, 4], [25, 5], [35, 6]]) {
          const r = buildRenfo({ focus, equip, minutes });
          expect(r.exercises.length, `${focus} ${equip} ${minutes}`).toBe(n);
          expect(r.name).toBe(FOCUS[focus].label);
        }
      }
    }
  });
  it('douleur forte au genou : rien qui charge le genou', () => {
    for (const focus of ['prevention', 'trail']) {
      const r = buildRenfo({ focus, pains: { genou: 'forte' } });
      expect(r.exercises.length).toBeGreaterThan(2);
      for (const id of ['descente_marche', 'step_up', 'sauts_lateraux', 'squat_pdc']) expect(r.exercises.map((e) => e.exercise_id)).not.toContain(id);
    }
  });
});

describe('kettlebell haut du corps', () => {
  const kb = ['kb_complet', 'kb_pousser', 'kb_tirer'];
  it('la kettlebell est sortie même sans matériel coché, et les jambes se reposent', () => {
    for (const focus of kb) {
      for (const [minutes, n] of [[15, 4], [25, 5], [35, 6]]) {
        const r = buildRenfo({ focus, minutes });
        expect(r.exercises.length, `${focus} ${minutes}`).toBe(n);
        expect(r.exercises.filter((e) => e.exercise_id.startsWith('kb_')).length).toBeGreaterThan(2);
        expect(r.exercises.some((e) => ['jambes', 'pieds', 'hanches'].includes(e.group))).toBe(false);
      }
    }
  });
  it('épaule douloureuse : rien au-dessus de la tête', () => {
    for (const focus of kb) {
      const ids = buildRenfo({ focus, minutes: 35, pains: { epaule: 'forte' } }).exercises.map((e) => e.exercise_id);
      expect(ids.length).toBeGreaterThan(2);
      for (const id of ['kb_press', 'kb_halo', 'kb_triceps', 'kb_pullover']) expect(ids).not.toContain(id);
    }
  });
});

describe('renfo tibia + genou dans un programme', () => {
  const ids = (o) => buildRenfo({ focus: 'tibia_genou', minutes: 20, ...o }).exercises.map((e) => e.exercise_id);
  it('suit l’étape de chaque blessure, doux tant que rien n’est réglé', () => {
    expect(ids({}).slice(0, 2)).toEqual(['mollets_maintien', 'abduction_allongee']);
    expect(ids({ injuryStages: { periostite: 'reprise', essuie_glace: 'reprise' } }).slice(0, 2)).toEqual(['mollets_flechis', 'bassin_marche']);
    expect(ids({ injuryStages: { periostite: 'calme' }, injuries: { periostite: 'reprise' } })[0]).toBe('mollets_flechis');
  });
});
