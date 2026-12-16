import { describe, it, expect } from 'vitest';
import { buildAutoProgram, buildCustomProgram, pickDays, phasesFor, programStatus, updateWorkout, removeWorkout, addWorkout } from '../src/lib/program.js';
import { buildProfile, EMPTY_ANSWERS } from '../src/lib/profile.js';
import { diffDays, startOfWeek } from '../src/lib/dates.js';

const START = '2026-12-16'; // mercredi
const inter = buildProfile({ ...EMPTY_ANSWERS, experience: 'regulier', volume: '25-50', longue: '60-90', connaissances: 'bases', frequence: '4', jours: [0, 1, 3, 5, 6], objectif: 'chrono', mode: 'auto', reference: { kind: 'chrono', distance: '10k', time: '45:00' } });
const debut = buildProfile({ ...EMPTY_ANSWERS, experience: 'debut', volume: '0-10', longue: '<30', connaissances: 'novice', frequence: '5', jours: [1, 3, 6], objectif: 'premiere', mode: 'auto' });

const dow = (d) => diffDays(startOfWeek(d), d);

describe('programme proposé', () => {
  it('répartit les jours et met la sortie longue le dimanche', () => {
    expect(pickDays([0, 1, 2, 3, 4, 5, 6], 3)).toEqual({ days: [2, 4, 6], long: 6 });
    expect(pickDays([1, 3], 4)).toEqual({ days: [1, 3], long: 3 });
  });

  it('termine par l\'affûtage puis la course', () => {
    const p = phasesFor(10, '10k', true);
    expect(p.at(-1)).toBe('course');
    expect(p.at(-2)).toBe('affutage');
    expect(p[0]).toBe('base');
    expect(p[3]).toBe('recup');
  });

  it('prépare un 10 km jusqu\'au jour J', () => {
    const prog = buildAutoProgram(inter, { type: '10k', date: '2027-02-28', name: '10 km de Lyon' }, START);
    expect(prog.start).toBe('2026-12-14');
    const w = prog.workouts;
    expect(w[0].date >= START).toBe(true);
    expect(w.at(-1)).toMatchObject({ date: '2027-02-28', subtype: 'competition', details: '10 km de Lyon' });
    expect(w.every((x) => x.date <= '2027-02-28')).toBe(true);
    // 4 séances par semaine hors première semaine entamée et semaine de course.
    const week2 = w.filter((x) => x.week === 1);
    expect(week2).toHaveLength(4);
    expect(week2.filter((x) => x.subtype === 'sortie_longue').map((x) => dow(x.date))).toEqual([6]);
    // Allures dans les consignes.
    expect(w.some((x) => /\d:\d\d\/km/.test(x.details))).toBe(true);
    // Ids uniques.
    expect(new Set(w.map((x) => x.id)).size).toBe(w.length);
  });

  it('la semaine allégée et l\'affûtage réduisent le volume', () => {
    const prog = buildAutoProgram(inter, { type: '10k', date: '2027-02-28' }, '2026-12-14');
    const vol = (k) => prog.workouts.filter((x) => x.week === k && x.subtype !== 'competition').reduce((s, x) => s + x.duration_min, 0);
    expect(vol(3)).toBeLessThan(vol(2));
    expect(vol(prog.weeks - 2)).toBeLessThan(vol(prog.weeks - 3));
  });

  it('fait alterner course et marche pour un débutant, 3 séances max', () => {
    const prog = buildAutoProgram(debut, { type: '5k' }, '2026-12-14');
    expect(prog.weeks).toBe(8);
    expect(prog.workouts.filter((x) => x.week === 0)).toHaveLength(3);
    expect(prog.workouts[0].details).toMatch(/marche/);
    expect(prog.workouts.some((x) => ['fractionne', 'seuil'].includes(x.subtype))).toBe(false);
    expect(prog.workouts.at(-1).details).toMatch(/continue/);
  });
});

describe('programme perso', () => {
  const pattern = [{ day: 1, subtype: 'footing', duration_min: 40 }, { day: 3, subtype: 'fractionne', duration_min: 50, details: '6 × 800 m' }, { day: 6, subtype: 'sortie_longue', duration_min: 60 }];
  it('répète la semaine type avec progression et semaine allégée', () => {
    const p = buildCustomProgram({ pattern, weeks: 5, progression: 10, start: '2026-12-14' });
    expect(p.workouts).toHaveLength(15);
    const long = p.workouts.filter((x) => x.subtype === 'sortie_longue').map((x) => x.duration_min);
    expect(long).toEqual([60, 65, 75, 60, 80]);
    expect(p.workouts[1].details).toBe('6 × 800 m');
  });
  it('se modifie séance par séance', () => {
    let p = buildCustomProgram({ pattern, weeks: 2, progression: 0, start: '2026-12-14' });
    const id = p.workouts[0].id;
    p = updateWorkout(p, id, { duration_min: 45, date: '2026-12-16' });
    expect(p.workouts.find((x) => x.id === id)).toMatchObject({ duration_min: 45, date: '2026-12-16' });
    p = removeWorkout(p, id);
    expect(p.workouts).toHaveLength(5);
    p = addWorkout(p, { date: '2026-12-19', subtype: 'cotes', duration_min: 40, details: 'Côtes' });
    expect(p.workouts).toHaveLength(6);
    expect(p.workouts.find((x) => x.subtype === 'cotes').week).toBe(0);
  });
});

describe('suivi', () => {
  it('coche les séances faites et calcule l\'assiduité', () => {
    const p = buildCustomProgram({ pattern: [{ day: 0, subtype: 'footing', duration_min: 30 }, { day: 2, subtype: 'footing', duration_min: 30 }], weeks: 2, progression: 0, start: '2026-12-14' });
    const st = programStatus(p, [{ sport: 'course', date: '2026-12-14' }, { sport: 'basket', date: '2026-12-16' }], '2026-12-16');
    expect(st.items.map((x) => x.state)).toEqual(['faite', 'aujourdhui', 'a_venir', 'a_venir']);
    expect(st.today.date).toBe('2026-12-16');
    expect(st.adherence).toBe(0.5);
  });
});

describe('jours de qualité', () => {
  it('évite le lendemain de la sortie longue et deux jours de suite', async () => {
    const { qualityDays } = await import('../src/lib/program.js');
    expect(qualityDays([0, 1, 3], 6, 2)).toEqual([3, 1]);
    expect(qualityDays([0, 1, 2, 3, 4], 6, 2)).toEqual([2, 4]);
    expect(qualityDays([0, 2, 4], 5, 2)).toEqual([2, 0]);
  });
});

describe('programme perso avec course', () => {
  it('s\'arrête au jour J et ajoute la course', () => {
    const p = buildCustomProgram({ pattern: [{ day: 2, subtype: 'footing', duration_min: 40 }, { day: 6, subtype: 'sortie_longue', duration_min: 60 }], start: '2026-12-14', target: { type: '10k', date: '2027-01-10', name: 'Corrida' } });
    expect(p.weeks).toBe(4);
    expect(p.workouts.at(-1)).toMatchObject({ date: '2027-01-10', subtype: 'competition', details: 'Corrida' });
    expect(p.workouts.filter((x) => x.date === '2027-01-10')).toHaveLength(1);
  });
});
