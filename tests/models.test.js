import { describe, it, expect } from 'vitest';
import { modelsFor, isModel } from '../src/lib/models.js';
import { PRESETS } from '../src/lib/intervals.js';
import { watchPayload } from '../src/lib/watch.js';

const today = '2027-01-01';
const w = (id, date, subtype, duration_min, details) => ({ id, date, subtype, duration_min, details });
const program = { workouts: [
  w('a', '2027-01-05', 'fractionne', 60, '20 min de footing, puis 10 × 400 m allure VMA (4:11/km), récup 1 min 30'),
  w('b', '2027-01-12', 'fractionne', 65, '20 min de footing, puis 10 × 400 m allure VMA (4:11/km), récup 1 min 30'),
  w('c', '2027-01-06', 'footing', 45, 'Footing en aisance (5:19–5:54/km)'),
] };
const mine = [{ ...PRESETS[1], id: 'int-1', name: 'Mardi club' }];

describe('modèles de séance', () => {
  it('propose mes séances, mon programme (sans doublon) et le reste', () => {
    const g = modelsFor({ subtype: 'fractionne', program, mine, today });
    expect(g.map((x) => x.id)).toEqual(['mes', 'programme', 'autres']);
    expect(g[1].items.map((x) => x.title)).toEqual(['10 × 400 m allure VMA']);
    expect(g[2].items.every((x) => x.subtype === 'fractionne')).toBe(true);
  });
  it('chaque type a des modèles, même sans programme', () => {
    for (const subtype of ['footing', 'fractionne', 'seuil', 'sortie_longue', 'cotes']) {
      expect(modelsFor({ subtype, today })[0].items.length, subtype).toBeGreaterThan(1);
    }
    expect(modelsFor({ subtype: 'competition', today })).toEqual([]);
  });
  it('un modèle choisi est reconnu et part avec ses répétitions sur la montre', () => {
    for (const g of modelsFor({ subtype: 'fractionne', program, mine, today })) for (const m of g.items) {
      const plan = { id: 'x', sport: 'course', date: '2027-01-02', subtype: m.subtype, duration: m.duration, details: m.details, interval: m.interval };
      expect(isModel(m, plan)).toBe(true);
      expect(watchPayload(plan).description, m.title).toMatch(/\n- (?:0\.\d+km|\d+km|\d+[ms]) /);
    }
  });
});
