import { describe, it, expect } from 'vitest';
import { kineAdvice, kineSummary, VIDEOS } from '../src/lib/kine.js';
import { INJURIES } from '../src/lib/injuries.js';
import { PAIN_PLAN } from '../src/lib/guard.js';
import { PAIN_AREAS } from '../src/lib/exercises.js';
import { addDays } from '../src/lib/dates.js';

const T = '2027-02-07';
const log = (days, v = 'legere') => Object.fromEntries(days.map((d) => [addDays(T, -d), { jambe: v, _m: { soleaire: v } }]));
describe('conseil kiné', () => {
  it('rien pour une gêne passagère, qui passe, ou ancienne', () => {
    expect(kineAdvice({}, T)).toBeNull();
    expect(kineAdvice(log([0]), T)).toBeNull();
    expect(kineAdvice(log([0, 1, 2]), T)).toBeNull();
    expect(kineAdvice(log([20, 18, 15, 12]), T)).toBeNull();
    expect(kineAdvice(log([5, 9, 10, 11, 12, 13, 14, 15, 16]), T)).toBeNull();
  });
  it('douleur forte : tout de suite ; gêne qui dure : après une semaine', () => {
    expect(kineAdvice(log([0], 'forte'), T)).toMatchObject({ isStrong: true, isBooked: false });
    expect(kineAdvice(log([6], 'forte'), T)).toBeNull();
    const a = kineAdvice(log([0, 3, 8]), T);
    expect(a.zones[0]).toMatchObject({ name: 'Soléaire', days: 3, isStrong: false, since: addDays(T, -8) });
    expect(kineSummary(a)).toContain('Soléaire : 3 jours notés');
  });
  it('rendez-vous pris : on ne relance pas pendant 3 semaines', () => {
    const l = log([0, 3, 8]);
    expect(kineAdvice(l, T, { date: addDays(T, -5) }).isBooked).toBe(true);
    expect(kineAdvice(l, T, { date: addDays(T, -30) }).isBooked).toBe(false);
  });
  it('chaque blessure a ses vidéos, chaque zone son avis médecin', () => {
    const ids = Object.values(VIDEOS).flat().map((v) => v[3]);
    expect(new Set(ids).size).toBe(ids.length);
    ids.forEach((i) => expect(i).toMatch(/^[\w-]{11}$/));
    Object.keys(INJURIES).forEach((i) => expect(VIDEOS[i]?.length, i).toBeGreaterThan(0));
    Object.keys(PAIN_AREAS).forEach((z) => expect(PAIN_PLAN[z]?.consult, z).toBeTruthy());
  });
});
