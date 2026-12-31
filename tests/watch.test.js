import { describe, it, expect } from 'vitest';
import { intervalToIcu, workoutToIcu, watchPayload, parseDetails, itemPayload } from '../src/lib/watch.js';
import { watchMessage, watchServices } from '../src/lib/icu.js';
import { buildAutoProgram } from '../src/lib/program.js';
import { buildProfile, EMPTY_ANSWERS } from '../src/lib/profile.js';
import { PRESETS, plannedInterval } from '../src/lib/intervals.js';

describe('envoi montre', () => {
  it('traduit un fractionné en séance structurée intervals.icu', () => {
    const t = intervalToIcu(PRESETS[1], { vma: 240, facile: [330, 360] });
    expect(t).toContain('- Tranquille 20m intensity=warmup');
    expect(t).toContain('10x\n- 0.4km 3:55-4:05/km Pace\n- Récup trot 90s intensity=rest');
    expect(t).toContain('Retour au calme\n- Tranquille 10m intensity=cooldown');
  });
  it('aucune allure visée à l’échauffement, en récup et au retour au calme', () => {
    const paces = { facile: [330, 360], seuil: 270, '10k': 260 };
    const texts = [...PRESETS.map((x) => intervalToIcu(x, paces)), ...PRESETS.map((x) => intervalToIcu(x)),
      ...['seuil', 'fractionne', 'cotes'].map((subtype) => workoutToIcu({ subtype, duration_min: 55 }, paces))];
    for (const t of texts) {
      const soft = t.split('\n').filter((l) => /intensity=(warmup|rest|cooldown)/.test(l));
      expect(soft.length).toBeGreaterThan(1);
      for (const l of soft) expect(l).not.toMatch(/Pace|Z\d|\/km/);
    }
    expect(workoutToIcu({ subtype: 'seuil', duration_min: 55 }, paces)).toContain('- 30m 4:25-4:35/km Pace');
  });

  it('30/30 en 2 séries, sans allures connues : zones', () => {
    const t = intervalToIcu(PRESETS[0]);
    expect(t.match(/10x/g).length).toBe(2);
    expect(t).toContain('- 30s Z5 Pace');
    expect(t).toContain('Entre les séries\n- Récup trot 3m intensity=rest');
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
    const d = watchPayload({ sport: 'course', subtype: 'footing', date: '2027-01-02', duration: 40, details: '- footing avec le club\n1. tranquille' }).description;
    expect(d).toBe('footing avec le club\ntranquille\n\nFooting\n- 40m Z2 Pace');
  });
  it('côtes : pas d\'allure imposée', () => {
    expect(intervalToIcu(PRESETS.find((x) => x.name === '10 côtes de 30 s'))).toContain('10x\n- En côte 30s\n- Récup marche 1m intensity=rest');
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
  it('relit les répétitions du programme', () => {
    const p = (d, st = 'fractionne', min = 60) => parseDetails(d, st, min);
    expect(p('20 min de footing, puis 10 × 400 m allure VMA (4:11/km), récup 1 min 30')).toMatchObject({ warmup: 20, blocks: [{ reps: 10, kind: 'dist', value: 400, pace: 'vma', sec: 251, rest: 90 }] });
    expect(p('20 min de footing, puis 5 × 2 min à allure course (4:30/km), 1 min de récup').blocks).toMatchObject([{ reps: 5, kind: 'time', value: 120, sec: 270, rest: 60 }]);
    expect(p('15 min de footing, puis fartlek : 8 × 1 min vite / 1 min lent').blocks).toMatchObject([{ reps: 8, value: 60, pace: '5k', rest: 60 }]);
    expect(p('15 min de footing, puis 8 à 10 × 30 s en côte, retour en trottinant', 'cotes').blocks).toMatchObject([{ reps: 8, value: 30, pace: 'cotes', rest: 60, restKind: 'trot' }]);
    expect(p('20 min de footing, puis 3 × 3 km allure marathon, récup 2 min', 'seuil').blocks).toMatchObject([{ reps: 3, value: 3000, pace: 'marathon', rest: 120 }]);
    expect(p('6x1000m à 10 km, récup 1 min 30').blocks).toMatchObject([{ reps: 6, value: 1000, pace: '10k', rest: 90 }]);
    expect(p('2 × (10 × 30 s VMA, récup 30 s en trottinant), 3 min entre les séries')).toMatchObject({ sets: 2, setRest: 180, blocks: [{ reps: 10, value: 30, rest: 30 }] });
    expect(p('Footing en aisance (5:19–5:54/km)', 'footing')).toBe(null);
  });
  it('débuter : course et marche en alternance', () => {
    const d = watchPayload({ subtype: 'footing', date: '2027-01-02', duration_min: 34, details: '5 min de marche, puis 8 × (1 min de course + 2 min de marche)' }).description;
    expect(d).toContain('8x\n- Course 1m Z2 Pace\n- Marche 2m intensity=rest');
  });
  it('tous les fractionnés de tous les programmes gardent leurs répétitions', () => {
    const profile = buildProfile({ ...EMPTY_ANSWERS, experience: 'regulier', volume: '25-50', longue: '60-90', connaissances: 'bases', frequence: '5', jours: [0, 1, 3, 5, 6], objectif: 'chrono', mode: 'auto', reference: { kind: 'chrono', distance: '10k', time: '45:00' } });
    let n = 0;
    for (const type of ['forme', '5k', '10k', 'semi', 'marathon', 'trail']) {
      for (const w of buildAutoProgram(profile, { type, date: '2027-05-02' }, '2026-12-30').workouts.filter((x) => ['fractionne', 'seuil', 'cotes'].includes(x.subtype))) {
        n += 1;
        expect(watchPayload(w, profile.paces).description, w.details).toMatch(/\n\d+x\n- .+\n- Récup/);
      }
    }
    expect(n).toBeGreaterThan(50);
  });
  it('semaine : seulement les courses à venir', () => {
    const it = { kind: 'course', source: 'programme', state: 'a_venir', date: '2027-01-02', workout: { id: 'w1', subtype: 'footing', duration_min: 40, date: '2027-01-02' } };
    expect(itemPayload(it, '2027-01-01')).toMatchObject({ uid: 'goat-w1', date: '2027-01-02' });
    expect(itemPayload({ ...it, kind: 'muscu' }, '2027-01-01')).toBe(null);
    expect(itemPayload({ ...it, state: 'faite' }, '2027-01-01')).toBe(null);
    expect(itemPayload(it, '2027-01-03')).toBe(null);
  });
});
