import { describe, it, expect } from 'vitest';
import { fuelPlan, fuelShopping, upcomingFuel } from '../src/lib/fuel.js';
import { shoppingList } from '../src/lib/kitchen.js';

const today = '2027-01-10';
const it_ = (key, x) => ({ key, kind: 'course', state: 'a_venir', title: key, duration: 90, ...x });

describe('ravitos dans la cuisine', () => {
  it('liste les sorties longues à venir et la prochaine course, sans doublon', () => {
    const days = [
      { date: '2027-01-09', items: [it_('passee')] },
      { date: '2027-01-12', items: [it_('courte', { duration: 40 }), it_('faite', { state: 'faite' }), it_('longue'), it_('basket', { kind: 'basket' })] },
      { date: '2027-01-17', items: [it_('programme', { isRace: true, duration: 0 })] },
    ];
    const goals = [{ id: 'b', name: 'Plus tard', date: '2027-05-01', distance_km: 21 }, { id: 'a', name: 'Trail', date: '2027-01-17', distance_km: 20, elevation_m: 500 }];
    const r = upcomingFuel({ days, goals, today });
    expect(r.map((x) => x.title)).toEqual(['longue', 'Trail']);
    expect(r[1]).toMatchObject({ isRace: true, intensity: 'course', minutes: 150 });
  });
  it('transforme un plan en courses, dans les deux gammes', () => {
    for (const gamme of ['commerce', 'maison']) {
      const p = fuelPlan({ minutes: 180, intensity: 'course', gamme });
      const buy = fuelShopping(p);
      expect(buy.length).toBeGreaterThan(1);
      expect(shoppingList({ extra: buy }).map((x) => x.name).sort()).toEqual(buy.map((x) => x.name).sort());
    }
    expect(fuelShopping(fuelPlan({ minutes: 40 }))).toEqual([]);
  });
});
