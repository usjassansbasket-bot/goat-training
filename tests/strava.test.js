import { describe, it, expect } from 'vitest';
import { classifyStrava, decodePolyline, fromStrava, mergeImported } from '../src/lib/strava.js';

const HR = { max: 190, rest: 50 };
// Sortie de 6 km à 5:00/km, un point toutes les 10 s.
const n = 181;
const streams = {
  time: { data: Array.from({ length: n }, (_, i) => i * 10) },
  distance: { data: Array.from({ length: n }, (_, i) => (i * 10 * 1000) / 300) },
  heartrate: { data: Array.from({ length: n }, () => 150) },
  altitude: { data: Array.from({ length: n }, (_, i) => 100 + (i % 20)) },
  latlng: { data: Array.from({ length: n }, (_, i) => [45 + i * 0.0003, 5]) },
};
const act = {
  id: 123456789, name: 'Footing du soir', sport_type: 'Run', type: 'Run', workout_type: 0,
  start_date: '2026-12-20T17:30:00Z', start_date_local: '2026-12-20T18:30:00Z',
  distance: 6000, moving_time: 1800, elapsed_time: 1850, total_elevation_gain: 42.4,
  average_heartrate: 150.4, max_heartrate: 171, average_cadence: 86, device_name: 'Garmin Forerunner 265',
  best_efforts: [{ name: '1k', elapsed_time: 296, pr_rank: null }, { name: '5k', elapsed_time: 1495, pr_rank: 1 }],
  map: { summary_polyline: '_p~iF~ps|U_ulLnnqC_mqNvxq`@' },
};

describe('Strava', () => {
  it('classe les sports', () => {
    expect(classifyStrava({ sport_type: 'TrailRun', distance: 20000 })).toMatchObject({ sport: 'course', subtype: 'sortie_longue', trail: true });
    expect(classifyStrava({ sport_type: 'Run', workout_type: 1, distance: 10000 }).subtype).toBe('competition');
    expect(classifyStrava({ sport_type: 'Run', workout_type: 3 }).subtype).toBe('fractionne');
    expect(classifyStrava({ sport_type: 'Basketball', name: 'Match U18' })).toMatchObject({ sport: 'basket', subtype: 'match' });
    expect(classifyStrava({ sport_type: 'WeightTraining' }).sport).toBe('muscu');
    expect(classifyStrava({ sport_type: 'Ride' })).toMatchObject({ sport: 'autre', other: 'Ride' });
  });
  it('décode une polyline', () => {
    const p = decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@');
    expect(p).toEqual([[38.5, -120.2], [40.7, -120.95], [43.252, -126.453]]);
  });
  it('transforme une activité en séance complète', () => {
    const s = fromStrava(act, streams, HR);
    expect(s).toMatchObject({ sport: 'course', subtype: 'footing', date: '2026-12-20', time: '18:30', duration_min: 30, distance_km: 6, elevation_m: 42, avg_hr: 150, max_hr: 171, cadence: 172, source: 'strava', strava_id: 123456789, effort_source: 'fc' });
    expect(s.effort).toBe(s.effort_hr);
    expect(s.analysis.splits.length).toBe(6);
    expect(s.analysis.best.find((b) => b.key === '5k')).toMatchObject({ sec: 1495, pr: true, hr: 150 });
    expect(s.points.length).toBeGreaterThan(1);
    expect(s.stream.t.length).toBe(n);
  });
  it('sans flux : passages Strava et trace résumée', () => {
    const s = fromStrava({ ...act, splits_metric: [{ distance: 1000, moving_time: 300, average_heartrate: 148, elevation_difference: 3 }, { distance: 500, moving_time: 160 }] }, null, HR);
    expect(s.analysis.splits).toEqual([{ km: 1, sec: 300, hr: 148, elev: 3, partial: undefined }, { km: 2, sec: 320, hr: null, elev: 0, partial: 500 }]);
    expect(s.points.length).toBe(3);
  });
  it('effort noté dans Strava prioritaire', () => {
    expect(fromStrava({ ...act, perceived_exertion: 7 }, null, HR)).toMatchObject({ effort: 7, effort_source: 'strava' });
  });
  it('fusionne avec la séance notée à la main le même jour', () => {
    const inc = fromStrava(act, streams, HR);
    const manual = { id: 'a', sport: 'course', subtype: 'seuil', date: '2026-12-20', duration_min: 35, effort: 6, note: 'jambes lourdes', source: 'manuel', plan_id: 'p1' };
    const r = mergeImported([manual], inc);
    expect(r.kind).toBe('fusion');
    expect(r.session).toMatchObject({ id: 'a', subtype: 'seuil', effort: 6, note: 'jambes lourdes', plan_id: 'p1', strava_id: 123456789, avg_hr: 150 });
  });
  it('ne fusionne pas une séance trop différente, met à jour une déjà importée', () => {
    const inc = fromStrava(act, streams, HR);
    expect(mergeImported([{ id: 'b', sport: 'course', date: '2026-12-20', duration_min: 90 }], inc).kind).toBe('nouvelle');
    expect(mergeImported([{ id: 'b', sport: 'basket', date: '2026-12-20', duration_min: 30 }], inc).kind).toBe('nouvelle');
    const r = mergeImported([{ id: 'c', strava_id: 123456789, effort: 4, effort_source: 'manuel', note: 'ok' }], inc);
    expect(r).toMatchObject({ kind: 'maj', session: { id: 'c', effort: 4, note: 'ok' } });
  });
});
