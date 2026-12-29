import { describe, it, expect } from 'vitest';
import { intervalToIcu, workoutToIcu, watchPayload } from '../src/lib/watch.js';
import { watchMessage, watchServices } from '../src/lib/icu.js';
import { PRESETS, plannedInterval } from '../src/lib/intervals.js';

describe('envoi montre', () => {
  it('traduit un fractionné en séance structurée intervals.icu', () => {
    const t = intervalToIcu(PRESETS[1], { vma: 240, facile: [330, 360] });
    expect(t).toContain('- 20m 5:30-6:00/km Pace');
    expect(t).toContain('10x\n- 0.4km 3:55-4:05/km Pace\n- Récup trot 90s 6:00-7:00/km Pace intensity=rest');
    expect(t).toContain('Retour au calme\n- 10m');
  });
  it('30/30 en 2 séries, sans allures connues : zones', () => {
    const t = intervalToIcu(PRESETS[0]);
    expect(t.match(/10x/g).length).toBe(2);
    expect(t).toContain('- 30s Z5 Pace');
    expect(t).toContain('Entre les séries\n- Récup trot 3m Z1 Pace');
  });
  it('séance du programme', () => {
    expect(workoutToIcu({ subtype: 'footing', duration_min: 45 })).toBe('Footing\n- 45m Z2 Pace');
    expect(workoutToIcu({ subtype: 'seuil', duration_min: 55 })).toContain('- 30m Z4 Pace');
  });
  it('une séance créée garde ses répétitions une fois prévue ou déplacée', () => {
    const { minutes, ...planned } = plannedInterval(PRESETS[1]);
    const plan = { sport: 'course', date: '2027-01-02', duration: minutes, ...planned };
    expect(watchPayload(plan)).toMatchObject({ name: '10 × 400 m', date: '2027-01-02' });
    expect(watchPayload(plan).description).toContain('10x\n- 0.4km');
    expect(watchPayload({ date: '2027-01-03', duration_min: minutes, ...planned }).description).toContain('10x\n- 0.4km');
    // Modifiée à la main : les anciens blocs ne partent plus.
    expect(watchPayload({ ...plan, details: 'Footing tranquille', subtype: 'footing' }).description).not.toContain('10x');
  });
  it('consignes libres : jamais lues comme des étapes', () => {
    const d = watchPayload({ sport: 'course', subtype: 'footing', date: '2027-01-02', duration: 40, details: '- 6x400 m avec le club' }).description;
    expect(d).toBe('6x400 m avec le club\n\nFooting\n- 40m Z2 Pace');
  });
  it('côtes : pas d\'allure imposée', () => {
    expect(intervalToIcu(PRESETS[5])).toContain('10x\n- En côte 30s\n- Récup marche 1m intensity=rest');
  });
  it('un bloc de 10 km reste un bloc de 10 km', () => {
    const w = { warmup: 0, cooldown: 0, sets: 1, blocks: [{ reps: 1, kind: 'dist', value: 10000, pace: 'marathon', rest: 0 }] };
    expect(intervalToIcu(w)).toContain('- 10km Z3 Pace');
  });
  it('dit ce qui bloque vraiment après l\'envoi', () => {
    const today = '2027-01-01';
    expect(watchServices({ icu_garmin_upload_workouts: true, coros_upload_workouts: false })).toEqual(['Garmin']);
    expect(watchMessage({ services: ['Garmin'], date: '2027-01-02', today })).toMatchObject({ ok: true });
    expect(watchMessage({ services: ['Garmin'], date: '2027-01-20', today }).text).toContain('7 jours avant');
    expect(watchMessage({ services: [], date: '2027-01-02', today })).toMatchObject({ ok: false });
    expect(watchMessage({ services: null, date: '2027-01-02', today }).ok).toBe(true);
    expect(watchMessage({ services: ['Garmin'], date: '2027-01-02', errors: [{ service: 'GARMIN', message: 'x' }], today }).ok).toBe(false);
  });
  it('seule la course s\'envoie', () => {
    expect(watchPayload({ sport: 'basket', subtype: 'match', date: '2027-01-02', duration: 90 })).toBe(null);
    expect(watchPayload({ subtype: 'renfo', date: '2027-01-02', duration_min: 30 })).toBe(null);
  });
});
