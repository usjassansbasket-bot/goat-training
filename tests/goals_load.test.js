import { describe, it, expect } from 'vitest';
import { goalStatus, validateGoal, upcomingGoals } from '../src/lib/goals.js';
import { sessionLoad, loadByWeek, loadByDay, loadByMonth, prepWindow, loadForRace } from '../src/lib/load.js';
import { diffDays } from '../src/lib/dates.js';

describe('objectifs', () => {
  it('course d’un jour : à venir, en cours le jour J, terminée après', () => {
    const g = { date: '2026-12-20' };
    expect(goalStatus(g, '2026-12-16')).toMatchObject({ code: 'a_venir', days: 4 });
    expect(goalStatus(g, '2026-12-20').code).toBe('en_cours');
    expect(goalStatus(g, '2026-12-21').code).toBe('terminee');
  });

  it('course à étapes : « En cours » pendant les étapes, « Terminée » après la fin', () => {
    const g = { date: '2026-12-10', end_date: '2026-12-18' };
    expect(goalStatus(g, '2026-12-16').label).toBe('En cours');
    expect(goalStatus(g, '2026-12-18').label).toBe('En cours');
    expect(goalStatus(g, '2026-12-19').label).toBe('Terminée');
  });

  it('valide nom, dates et priorité ; trie les objectifs à venir', () => {
    expect(validateGoal({ name: '', date: '2026-12-20', priority: 'A' }).name).toBeTruthy();
    expect(validateGoal({ name: 'X', date: '2026-12-20', end_date: '2026-12-19', priority: 'A' }).end_date).toBeTruthy();
    const goals = [
      { name: 'b', date: '2027-03-01', priority: 'B' },
      { name: 'old', date: '2026-01-01', priority: 'A' },
      { name: 'a', date: '2027-01-10', priority: 'A' },
    ];
    expect(upcomingGoals(goals, '2026-12-16').map((g) => g.name)).toEqual(['a', 'b']);
  });
});

describe('charge', () => {
  const sessions = [
    { date: '2026-12-16', duration_min: 60, effort: 5, sport: 'course' },
    { date: '2026-12-15', duration_min: 30, effort: 8, sport: 'basket' },
    { date: '2026-12-01', duration_min: 45, effort: 4, sport: 'muscu' },
  ];

  it('charge = durée × effort', () => {
    expect(sessionLoad(sessions[0])).toBe(300);
  });

  it('par jour, semaine et mois', () => {
    const d = loadByDay(sessions, '2026-12-16');
    expect(d).toHaveLength(14);
    expect(d.at(-1).load).toBe(300);
    const w = loadByWeek(sessions, '2026-12-16');
    expect(w).toHaveLength(12);
    expect(w.at(-1)).toMatchObject({ key: '2026-12-14', load: 540, count: 2 });
    expect(w.at(-1).bySport).toEqual({ course: 300, basket: 240 });
    const m = loadByMonth(sessions, '2026-12-16');
    expect(m.at(-1)).toMatchObject({ key: '2026-12-01', load: 720 });
  });

  it('préparation : commence 12 semaines avant aujourd’hui et finit à la course', () => {
    const { start, weeks } = prepWindow('2026-12-16', '2027-04-25');
    expect(diffDays(start, '2026-12-14')).toBe(84);
    const bars = loadForRace(sessions, '2026-12-16', '2027-04-25');
    expect(bars).toHaveLength(weeks);
    expect(bars.at(-1).isRace).toBe(true);
    expect(bars.filter((b) => b.isCurrent)).toHaveLength(1);
  });

  it('préparation : au moins 16 semaines, au plus 52', () => {
    expect(prepWindow('2026-12-16', '2026-12-20').weeks).toBe(16);
    expect(prepWindow('2026-12-16', '2028-12-20').weeks).toBe(52);
  });
});

import { formRatio } from '../src/lib/load.js';
describe('forme', () => {
  const week = (start, load) => Array.from({ length: 7 }, (_, i) => ({ date: `2026-11-${String(start + i).padStart(2, '0')}`, duration_min: load / 7, effort: 1 }));
  it('sans historique : pas de ratio', () => {
    expect(formRatio([], '2026-12-16').ratio).toBeNull();
  });
  it('équilibrée, allégée, forte hausse', () => {
    const base = [...week(12, 700), ...week(19, 700)]; // 12 → 25 nov., dans la fenêtre 12 nov. → 9 déc.
    const now = (load) => Array.from({ length: 7 }, (_, i) => ({ date: `2026-12-${String(10 + i).padStart(2, '0')}`, duration_min: load / 7, effort: 1 }));
    // moyenne chronique = 1400 / 4 = 350
    expect(formRatio([...base, ...now(350)], '2026-12-16')).toMatchObject({ chronic: 350, zone: 'equilibree' });
    expect(formRatio([...base, ...now(200)], '2026-12-16').zone).toBe('allegee');
    expect(formRatio([...base, ...now(600)], '2026-12-16').zone).toBe('hausse');
  });
});
