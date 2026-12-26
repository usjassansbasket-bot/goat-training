import { describe, it, expect } from 'vitest';
import { streamsFromIntervals, fromIntervals, usable } from '../src/lib/icu.js';
import { mergeImported } from '../src/lib/strava.js';

const HR = { max: 190, rest: 50 };
const n = 121;
const streams = [
  { type: 'time', data: Array.from({ length: n }, (_, i) => i * 10) },
  { type: 'distance', data: Array.from({ length: n }, (_, i) => (i * 10 * 1000) / 270) },
  { type: 'heartrate', data: Array.from({ length: n }, () => 165) },
  { type: 'latlng', data: Array.from({ length: n }, (_, i) => 45 + i * 1e-4), data2: Array.from({ length: n }, () => 4.8) },
];
const act = {
  id: 'i98765', name: 'Seuil 3×10 min', type: 'Run', source: 'GARMIN_CONNECT', start_date_local: '2026-12-21T07:05:00',
  distance: 4444, moving_time: 1200, total_elevation_gain: 12, average_heartrate: 165, max_heartrate: 178, average_cadence: 88,
  icu_rpe: 7, icu_training_load: 52, device_name: 'Forerunner 265',
};

describe('intervals.icu', () => {
  it('convertit les flux (latlng en deux colonnes)', () => {
    const s = streamsFromIntervals(streams);
    expect(s.time.data.length).toBe(n);
    expect(s.latlng.data[0]).toEqual([45, 4.8]);
    expect(streamsFromIntervals([{ type: 'heartrate', data: [1] }])).toBeNull();
  });
  it('transforme une sortie Garmin en séance complète', () => {
    const s = fromIntervals(act, streams, HR);
    expect(s).toMatchObject({ sport: 'course', subtype: 'seuil', date: '2026-12-21', time: '07:05', duration_min: 20, avg_hr: 165, effort: 7, source: 'intervals', intervals_id: 'i98765', device: 'Forerunner 265', load_icu: 52, cadence: 176 });
    expect(s.strava_id).toBeUndefined();
    expect(s.analysis.splits.length).toBeGreaterThanOrEqual(4);
    expect(s.points.length).toBeGreaterThan(1);
  });
  it('ignore les sorties Strava vides', () => {
    expect(usable({ id: 'i1', source: 'STRAVA', moving_time: 100 })).toBe(false);
    expect(usable(act)).toBeTruthy();
  });
  it('met à jour une sortie déjà importée au lieu de la doubler', () => {
    const inc = fromIntervals(act, streams, HR);
    expect(mergeImported([{ id: 'x', intervals_id: 'i98765', note: 'top' }], inc)).toMatchObject({ kind: 'maj', session: { id: 'x', note: 'top' } });
    expect(mergeImported([{ id: 'y', strava_id: 5, date: '2026-12-21', sport: 'course', duration_min: 20 }], inc).kind).toBe('nouvelle');
  });
});
