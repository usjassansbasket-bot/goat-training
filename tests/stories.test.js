import { describe, it, expect } from 'vitest';
import { storySeance, storyRecord, storyMois, storyCourse } from '../src/lib/stories.js';

const run = { sport: 'course', subtype: 'fractionne', date: '2026-12-29', time: '15:44', duration_min: 45, distance_km: 8.81, avg_hr: 153, calories: 627, effort: 7, source: 'intervals', note: 'Lyon - Pyramide' };
describe('stories', () => {
  it('séance : nom de la montre et chiffres comme sur la montre', () => {
    const s = storySeance(run);
    expect(s).toMatchObject({ title: 'Lyon - Pyramide', sub: '29 déc. à 15:44' });
    expect(s.facts.map((f) => f.slice(0, 2).join(' ').trim())).toEqual(['8,81 km', '153 bpm', '5:06 /km', '45:00', '627 kcal']);
  });
  it('n\'affiche jamais une note écrite à la main', () => {
    expect(storySeance({ ...run, source: undefined, note: 'Mal au genou' }).title).toBe('Fractionné');
  });
  it('toujours au moins un chiffre, même sans distance ni cœur', () => {
    expect(storySeance({ sport: 'muscu', date: '2026-12-29', duration_min: 30, effort: 5 }).facts[0]).toEqual(['30:00', '', 'Temps total']);
    expect(storyRecord([], { name: 'Régulier', short: '10', date: '2026-12-29' }).facts.length).toBe(2);
    expect(storyMois({ name: 'octobre', count: 3, km: 0, minutes: 90, activeDays: 3 }).title).toBe('Mon mois d\'octobre');
    expect(storyCourse({ id: 'g', name: 'Trail', date: '2027-01-10' }, null, '2026-12-29').facts[0][0]).toBe('J-12');
  });
});
