import { describe, it, expect } from 'vitest';
import { programFromCode, RENFO_CODES } from '../src/lib/plancode.js';
import { watchPayload } from '../src/lib/watch.js';
import { FOCUS, buildRenfo } from '../src/lib/renfo.js';
import { adaptItem } from '../src/lib/adapt.js';
import { weekDays } from '../src/lib/hybrid.js';
import { programStatus } from '../src/lib/program.js';

const encode = (j) => `GOAT1.${btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(j))))}`;
const plan = {
  n: 'Prépa été', t: 'trail', r: { n: 'Trail du coin', d: '2027-01-17' }, s: '2027-01-04', p: 'bc', e: [390, 420],
  d: ['En aisance', '15 min de footing, puis 3 × 5 min à 6:05/km, récup 2 min, 10 min de retour au calme', 'Séance guidée'],
  w: [[1, 0, 35, 0], [3, 2, 45, 1], [2, 5, 20, 2, 0], [13, 4, 0, 0]],
};

describe('Programme collé', () => {
  it('donne un programme daté, trié et lisible par l\'appli', () => {
    const p = programFromCode(` ${encode(plan).replace(/(.{40})/g, '$1\n')} `);
    expect(p).toMatchObject({ name: 'Prépa été', weeks: 2, start: '2027-01-04', phases: ['base', 'course'], target: { type: 'trail', date: '2027-01-17' } });
    expect(p.workouts.map((w) => [w.date, w.subtype])).toEqual([['2027-01-05', 'footing'], ['2027-01-06', 'renfo'], ['2027-01-07', 'seuil'], ['2027-01-17', 'competition']]);
    expect(p.workouts[1].template).toBe('hanches');
    expect(programStatus(p, [], '2027-01-04').total).toBeGreaterThan(0);
  });

  it('envoie à la montre l\'allure facile du plan, pas celle du profil', () => {
    const p = programFromCode(encode(plan));
    const paces = { facile: [290, 320], seuil: 250 };
    expect(watchPayload(p.workouts[0], paces).description).toContain('6:30-7:00/km');
    const blocs = watchPayload(p.workouts[2], paces).description;
    expect(blocs).toContain('3x');
    expect(blocs).toContain('6:00-6:10/km');
    expect(watchPayload({ ...p.workouts[0], easy: undefined }, paces).description).toContain('4:50-5:20/km');
  });

  it('compte la rando comme un autre sport : jamais validée par une course, ni envoyée à la montre', () => {
    const p = programFromCode(encode({ ...plan, w: [[6, 7, 90, 0]] }));
    const [w] = p.workouts;
    expect([w.date, w.subtype, w.easy]).toEqual(['2027-01-10', 'rando', undefined]);
    expect(watchPayload(w)).toBeNull();
    const at = (sport) => programStatus(p, [{ id: 's', sport, date: w.date, duration_min: 90 }], '2027-01-11').items[0].state;
    expect([at('course'), at('autre')]).toEqual(['manquee', 'faite']);
    const [item] = weekDays({ program: p, sessions: [], monday: '2027-01-04', today: '2027-01-04' })[6].items;
    expect([item.kind, item.title]).toEqual(['autre', 'Randonnée']);
  });

  it('renfo prévention, trail et périostite : reconnus, et la séance périostite reste en place si le tibia tire', () => {
    const p = programFromCode(encode({ ...plan, w: RENFO_CODES.map((_, i) => [i, 5, 20, 2, i]) }));
    expect(p.workouts.map((w) => w.template)).toEqual(RENFO_CODES);
    for (const t of RENFO_CODES) expect(FOCUS[t], t).toBeTruthy();
    const at = (template, pains) => adaptItem({ kind: 'muscu', duration: 20, workout: { template } }, { pains }).template;
    expect(at('periostite', { jambe: 'legere' })).toBeUndefined();
    expect(at('periostite', { jambe: 'legere', genou: 'forte' })).toBe('hanches');
    expect(at('trail', { jambe: 'legere' })).toBe('hanches');
    const ids = (pains) => buildRenfo({ focus: 'periostite', minutes: 20, pains }).exercises.map((e) => e.exercise_id);
    expect(ids({})).toEqual(['mollets_flechis', 'pointes_mur', 'bassin_marche', 'pied_court', 'equilibre']);
    expect(ids({ jambe: 'legere' })[0]).toBe('mollets_maintien');
  });

  it('refuse un code coupé ou des valeurs impossibles', () => {
    expect(() => programFromCode('bonjour')).toThrow('GOAT1');
    expect(() => programFromCode(encode(plan).slice(0, 80))).toThrow('abîmé');
    expect(() => programFromCode(encode({ ...plan, s: '2027-01-05' }))).toThrow('abîmé');
    expect(() => programFromCode(encode({ ...plan, w: [[40, 0, 30, 0]] }))).toThrow('abîmé');
    expect(() => programFromCode(encode({ ...plan, w: [[1, 9, 30, 0]] }))).toThrow('abîmé');
  });
});
