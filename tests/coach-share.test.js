import { describe, it, expect } from 'vitest';
import { shareData, athleteView } from '../src/lib/coach.js';

const today = '2027-01-10';
const s = (id, x) => ({ id, sport: 'course', subtype: 'footing', date: '2027-01-05', duration_min: 40, distance_km: 8, ...x });

describe('partage avec un coach', () => {
  const d = shareData({
    today, applied: 'x', profile: { id: 'profile', answers: { prenom: 'Léo' }, level: 'debutant', paces: null, autre: 1 }, program: null, goals: [],
    sessions: [s('a', { avg_hr: 150, points: [[45.1, 4.2]], stream: [1], route_id: 'maison' }), s('b', { source: 'strava', strava_id: 3 }), s('c', { date: '2024-01-01' }), s('d', { source: 'demo' })],
    planning: { events: [{ title: 'Médecin' }], days: { '2027-01-06': { status: 'indispo', note: 'perso' }, '2027-01-07': { note: 'secret' } }, fixed: {}, plans: [] },
    prefs: { cycle: { enabled: true, start: '2027-01-01' }, pain_log: { '2027-01-04': { genou: 'gene' }, '2025-01-04': { genou: 'gene' } }, weather_place: { name: 'Lyon' } },
  });
  it('garde les données utiles, jamais le GPS, Strava, le cycle ni la vie perso', () => {
    expect(d.sessions).toEqual([s('a', { avg_hr: 150 })]);
    const txt = JSON.stringify(d);
    for (const x of ['45.1', 'strava', 'cycle', 'Médecin', 'secret', 'perso', 'Lyon', 'maison']) expect(txt, x).not.toContain(x);
    expect(d.planning.days).toEqual({ '2027-01-06': { status: 'indispo' } });
    expect(Object.keys(d.pain_log)).toEqual(['2027-01-04']);
  });
  it('le coach voit son envoi tant qu\'il n\'est pas reçu, puis la version de l\'athlète', () => {
    const row = { id: '1', name: 'Léo', data: { program: { name: 'A' }, applied: null }, program: { name: 'B' }, program_at: 't1' };
    expect(athleteView(row)).toMatchObject({ isPending: true, program: { name: 'B' } });
    row.data = { program: { name: 'B2', id: 'program', created_at: 'a', updated_at: 'b' }, applied: 't1' };
    expect(athleteView(row).program).toEqual({ name: 'B2' });
    expect(athleteView({ ...row, program: null, program_at: 't2' })).toMatchObject({ isPending: true, program: null });
  });
});
