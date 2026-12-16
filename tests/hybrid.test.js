import { describe, it, expect } from 'vitest';
import { fixedWeekly, fixedBetween, weekDays, balance, weekWarnings } from '../src/lib/hybrid.js';
import { buildAutoProgram } from '../src/lib/program.js';
import { buildProfile, EMPTY_ANSWERS, visibleQuestions } from '../src/lib/profile.js';
import { diffDays, startOfWeek } from '../src/lib/dates.js';

const dow = (d) => diffDays(startOfWeek(d), d);
const hybrid = {
  ...EMPTY_ANSWERS, sports: ['course', 'basket'], experience: 'regulier', volume: '25-50', longue: '60-90', connaissances: 'bases',
  frequence: '4', jours: [0, 1, 2, 3, 5, 6], objectif: 'chrono', mode: 'auto', renfo: 'oui',
  fixes: { basket: { train: [1], match: 5 } },
};
const prof = buildProfile(hybrid);

describe('créneaux fixes', () => {
  it('basket : entraînement mardi + match samedi', () => {
    const f = fixedWeekly(hybrid);
    expect(f.map((x) => [x.day, x.subtype])).toEqual([[1, 'entrainement'], [5, 'match']]);
  });
  it('ignorés si le sport n’est pas coché', () => {
    expect(fixedWeekly({ ...hybrid, sports: ['course'] })).toEqual([]);
  });
  it('datés sur une période', () => {
    const occ = fixedBetween(hybrid, '2026-12-14', '2026-12-27');
    expect(occ).toHaveLength(4);
    expect(occ[0]).toMatchObject({ date: '2026-12-15', subtype: 'entrainement' });
  });
  it('la question n’apparaît qu’avec un autre sport', () => {
    expect(visibleQuestions({ ...EMPTY_ANSWERS }).some((q) => q.id === 'fixes')).toBe(false);
    expect(visibleQuestions(hybrid).some((q) => q.id === 'fixes')).toBe(true);
  });
});

describe('programme construit autour du basket', () => {
  const prog = buildAutoProgram(prof, { type: '10k' }, '2026-12-14');
  const runs = prog.workouts.filter((w) => w.subtype !== 'renfo');
  it('aucune course les jours de basket', () => {
    for (const w of runs) expect([1, 5]).not.toContain(dow(w.date));
  });
  it('pas de qualité le lendemain du basket ni la veille du match', () => {
    for (const w of runs.filter((x) => ['fractionne', 'seuil', 'cotes'].includes(x.subtype))) expect([2, 6, 4, 1, 5]).not.toContain(dow(w.date));
  });
  it('pas de renfo le jour ni la veille du match', () => {
    for (const w of prog.workouts.filter((x) => x.subtype === 'renfo')) expect([4, 5]).not.toContain(dow(w.date));
  });
  it('explique ses règles', () => {
    expect(prog.rules.map((r) => r.text).join(' ')).toMatch(/pas de course ces jours-là/);
    expect(prog.rules.map((r) => r.text).join(' ')).toMatch(/lendemain du match/);
  });
});

describe('semaine unifiée', () => {
  const prog = buildAutoProgram(prof, { type: '10k' }, '2026-12-14');
  const sessions = [
    { id: 'a', sport: 'basket', subtype: 'match', date: '2026-12-19', duration_min: 80, effort: 8 },
    { id: 'b', sport: 'autre', subtype: 'seance', date: '2026-12-17', duration_min: 60, effort: 4 },
  ];
  const days = weekDays({ program: prog, profile: prof, sessions, monday: '2026-12-14', today: '2026-12-20' });
  it('7 jours, créneaux fixes et séances libres', () => {
    expect(days).toHaveLength(7);
    const sat = days[5].items.find((x) => x.source === 'fixe');
    expect(sat).toMatchObject({ kind: 'basket', state: 'faite' });
    expect(days[3].items.some((x) => x.source === 'libre' && x.kind === 'autre')).toBe(true);
    expect(days[1].items.find((x) => x.source === 'fixe').state).toBe('manquee');
  });
  it('équilibre par sport', () => {
    const b = balance(days);
    expect(b.basket).toBe(80 * 8 + 90 * 6);
    expect(b.autre).toBe(240);
    expect(b.total).toBe(b.course + b.muscu + b.basket + b.autre);
  });
  it('alerte si une séance dure est déplacée au lendemain du basket', () => {
    const moved = days.map((d) => ({ ...d, items: [...d.items] }));
    moved[2].items.push({ kind: 'course', title: 'Fractionné', isQuality: true, state: 'a_venir', items: [] });
    expect(weekWarnings(moved).map((w) => w.text).join(' ')).toMatch(/lendemain de basket/);
  });
});
