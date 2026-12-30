import { describe, it, expect } from 'vitest';
import { weekTarget, habit } from '../src/lib/target.js';
import { injuryGuard } from '../src/lib/guard.js';
import { formRatio } from '../src/lib/load.js';
import { makeWorkout } from '../src/lib/program.js';
import { addDays } from '../src/lib/dates.js';

const T = '2027-02-07'; // dimanche
const run = (date, min, effort = 4) => ({ id: `${date}-${min}`, sport: 'course', subtype: 'footing', date, distance_km: min / 6, duration_min: min, effort });
const program = (start, weeks = 8, min = 60) => ({
  start, weeks, workouts: Array.from({ length: weeks }, (_, w) => [1, 3, 6].map((d) => makeWorkout({ date: addDays(start, w * 7 + d), subtype: d === 6 ? 'sortie_longue' : 'footing', duration: min, week: w, phase: 'base' }))).flat(),
});
// Petit historique avant le plan : 20 min par semaine.
const before = [-27, -20, -13].map((d) => run(addDays(T, d), 20));
const onPlan = [1, 3, 6].map((d) => run(addDays('2027-02-01', d), 60));

describe('charge calée sur le plan', () => {
  it('suivre son plan reste au vert, même avec un historique plus calme', () => {
    const p = program('2027-02-01');
    const g = injuryGuard([...before, ...onPlan], T, { program: p });
    expect(g.target.source).toBe('plan');
    expect(g.level).toBe('ok');
    expect(g.score).toBeLessThan(50);
  });
  it('dépasser son plan fait monter le repère', () => {
    const p = program('2027-02-01');
    const more = [...before, ...onPlan, run(addDays(T, -1), 70), run(addDays(T, -4), 70)];
    const g = injuryGuard(more, T, { program: p });
    expect(g.level).toBe('rouge');
    expect(g.alerts.some((a) => a.id === 'volume')).toBe(true);
  });
  it('« je me sens bien » baisse d\'un cran, sauf si une douleur est notée', () => {
    const p = program('2027-02-01');
    const more = [...before, ...onPlan, run(addDays(T, -1), 70), run(addDays(T, -4), 70)];
    const settings = { feel: { v: 'bien', date: T } };
    expect(injuryGuard(more, T, { program: p, settings }).level).toBe('orange');
    expect(injuryGuard(more, addDays(T, 0), { program: p, settings: { feel: { v: 'bien', date: addDays(T, -7) } } }).level).toBe('rouge');
    const painLog = Object.fromEntries([0, 1, 2].map((d) => [addDays(T, -d), { jambe: 'legere' }]));
    const g = injuryGuard(more, T, { program: p, settings, painLog });
    expect(g.level).toBe('rouge');
    expect(g.isFeelIgnored).toBe(true);
  });
  it('la semaine normale réglée à la main sert de référence', () => {
    const wk = [...before, run(T, 60), run(addDays(T, -3), 60)];
    expect(injuryGuard(wk, T, {}).level).not.toBe('ok');
    const g = injuryGuard(wk, T, { settings: { base_km: 25 } });
    expect(g.target.source).toBe('base');
    expect(g.checks.find((c) => c.id === 'volume').level).toBe('ok');
  });
  it('historique court : moyenne sur les vraies semaines, et profil en secours', () => {
    const s = [run(addDays(T, -20), 60), run(addDays(T, -13), 60), run(T, 60)];
    expect(Math.round(habit(s, T).run)).toBe(60);
    const only = [run(T, 60), run(addDays(T, -2), 60)];
    expect(weekTarget({ sessions: only, today: T }).source).toBeNull();
    expect(injuryGuard(only, T).level).toBe('ok');
    expect(weekTarget({ sessions: only, today: T, profile: { answers: { volume: '25-50' } } }).source).toBe('base');
  });
  it('un plan jamais suivi ne sert pas d\'excuse', () => {
    const p = program('2026-12-07', 12, 80);
    const calm = [-34, -27, -20, -13].map((d) => run(addDays(T, d), 40));
    const back = [1, 3, 6].map((d) => run(addDays('2027-02-01', d), 80));
    const g = injuryGuard([...calm, ...back], T, { program: p });
    expect(g.target.source).toBe('reprise');
    expect(g.level).toBe('rouge');
  });
  it('plan qui démarre bientôt : sa première semaine sert déjà de repère', () => {
    const p = program(addDays(T, 1));
    expect(weekTarget({ sessions: before, today: T, program: p }).source).toBe('plan_a_venir');
    expect(weekTarget({ sessions: before, today: T, program: p, baseKm: 20 }).source).toBe('plan_a_venir');
  });
  it('sortie longue bien plus longue que d\'habitude et hors plan : alerte', () => {
    const s = [-40, -33, -26, -19, -12].map((d) => run(addDays(T, d), 60));
    const g = injuryGuard([...s, run(T, 90)], T);
    expect(g.checks.find((c) => c.id === 'longue').level).toBe('orange');
    expect(injuryGuard([...s, run(T, 65)], T).checks.find((c) => c.id === 'longue').level).toBe('ok');
  });
  it('la forme se compare au plan', () => {
    const p = program('2027-02-01');
    const s = [...before, ...onPlan];
    const f = formRatio(s, T, weekTarget({ sessions: s, today: T, program: p }));
    expect(f.of).toBe('de ton plan');
    expect(f.zone).toBe('equilibree');
  });
});
