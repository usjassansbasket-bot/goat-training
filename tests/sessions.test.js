import { describe, it, expect } from 'vitest';
import { validateSession, normalizeSession, addSet, weekSummary, emptySession, findSameDay } from '../src/lib/sessions.js';

describe('séances', () => {
  it('signale les champs obligatoires', () => {
    const e = validateSession(emptySession('course', '2026-12-16'));
    expect(e.duration_min).toBeTruthy();
    expect(e.distance_km).toBeTruthy();
    expect(e.date).toBeUndefined();
  });

  it('accepte une course complète', () => {
    const s = { ...emptySession('course', '2026-12-16'), duration_min: '45', distance_km: '9.5', effort: 6 };
    expect(validateSession(s)).toEqual({});
    const n = normalizeSession(s);
    expect(n.duration_min).toBe(45);
    expect(n.distance_km).toBe(9.5);
    expect(n.exercises).toBeUndefined();
  });

  it('basket : pas de distance demandée', () => {
    const s = { ...emptySession('basket', '2026-12-16'), subtype: 'match', duration_min: 40, effort: 8 };
    expect(validateSession(s)).toEqual({});
  });

  it('muscu : exige des exercices et des répétitions ; une nouvelle série recopie la précédente', () => {
    const s = { ...emptySession('muscu', '2026-12-16'), duration_min: 50 };
    expect(validateSession(s).exercises).toBeTruthy();
    const ex = addSet({ name: 'Squat', sets: [{ reps: 8, kg: 60 }] });
    expect(ex.sets).toEqual([{ reps: 8, kg: 60 }, { reps: 8, kg: 60 }]);
    expect(validateSession({ ...s, exercises: [ex] })).toEqual({});
    expect(validateSession({ ...s, exercises: [{ name: 'Squat', sets: [{ reps: '', kg: 60 }] }] }).exercises).toBeTruthy();
  });

  it('résumé de la semaine (lundi à dimanche)', () => {
    const list = [
      { date: '2026-12-14', duration_min: 40, distance_km: 8 },
      { date: '2026-12-16', duration_min: 60, distance_km: 2.25 },
      { date: '2026-12-13', duration_min: 90, distance_km: 20 }, // dimanche précédent
    ];
    expect(weekSummary(list, '2026-12-16')).toMatchObject({ from: '2026-12-14', to: '2026-12-20', count: 2, duration_min: 100, distance_km: 10.3 });
  });

  it('trouve une séance du même jour et du même sport', () => {
    const list = [{ id: 'a', date: '2026-12-16', sport: 'course' }, { id: 'b', date: '2026-12-16', sport: 'basket' }];
    expect(findSameDay(list, { date: '2026-12-16', sport: 'course' }).map((s) => s.id)).toEqual(['a']);
    expect(findSameDay(list, { id: 'a', date: '2026-12-16', sport: 'course' })).toEqual([]);
  });
});
