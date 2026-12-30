import { describe, it, expect } from 'vitest';
import { SPOTS, MGROUPS, REGIONS, MOVES, FLAGS, zonesOf, spotNames, groupMembers, movesFor, findSpots, injuriesOfSpots } from '../src/lib/muscles.js';
import { MUSCLES, FIGURES } from '../src/lib/figures.js';
import { PAIN_AREAS } from '../src/lib/exercises.js';
import { INJURIES } from '../src/lib/injuries.js';
import { logSpots, painsOf, painTrends, injuryGuard } from '../src/lib/guard.js';
import { buildRenfo } from '../src/lib/renfo.js';

const T = '2027-02-07';
describe('carte des muscles', () => {
  it('chaque muscle est complet et relié à des données connues', () => {
    for (const [id, s] of Object.entries(SPOTS)) {
      for (const k of ['name', 'where', 'test']) expect(s[k], `${id} ${k}`).toBeTruthy();
      expect(MGROUPS[s.group], id).toBeTruthy();
      expect(PAIN_AREAS[s.zone], id).toBeTruthy();
      if (s.fig) expect(MUSCLES[s.fig], id).toBeTruthy();
      s.region.forEach((r) => expect(REGIONS[r], id).toBeTruthy());
      s.moves.forEach((m) => expect(MOVES[m], `${id} ${m}`).toBeTruthy());
      (s.injuries || []).forEach((i) => expect(INJURIES[i], `${id} ${i}`).toBeTruthy());
    }
    // Toute blessure est retrouvable depuis la carte.
    const linked = new Set(Object.values(SPOTS).flatMap((s) => s.injuries || []));
    for (const i of Object.keys(INJURIES)) expect(linked.has(i), i).toBe(true);
  });
  it('zones et noms : le groupe entier porte le nom du groupe', () => {
    expect(zonesOf({ soleaire: 'legere', jumeau_interne: 'forte', rotule: 'legere' })).toEqual({ jambe: 'forte', genou: 'legere' });
    expect(spotNames(groupMembers('quadriceps'))).toEqual(['Quadriceps']);
    expect(spotNames(['soleaire', 'inconnu'])).toEqual(['Soléaire']);
  });
  it('je ne sais pas : les gestes mènent aux bonnes pistes', () => {
    const top = (r, m) => findSpots(r, m).list[0]?.id;
    expect(top('genou', ['descendre', 'assis'])).toBe('rotule');
    expect(top('genou', ['distance'])).toBe('bandelette');
    expect(top('genou', ['sauter'])).toBe('tendon_rotulien');
    expect(top('pied', ['matin', 'debut'])).toBe('achille');
    expect(top('pied', ['matin', 'assis'])).toBe('voute');
    expect(top('mollet', ['pointe_flechie'])).toBe('soleaire');
    expect(top('hanche', ['couche_cote', 'une_jambe'])).toBe('moyen_fessier');
    expect(top('hanche', ['lever_genou', 'assis'])).toBe('psoas');
    expect(findSpots('tibia', ['os']).isFlagged).toBe(true);
    expect(findSpots('tibia', []).list).toEqual([]);
    for (const r of Object.keys(REGIONS)) { expect(movesFor(r).length).toBeGreaterThan(FLAGS.length); for (const m of movesFor(r).filter((x) => !FLAGS.includes(x))) expect(findSpots(r, [m]).list.length, `${r} ${m}`).toBeGreaterThan(0); }
  });
  it('le journal garde le muscle, et le garde-fou continue de lire les zones', () => {
    let prefs = {};
    for (const d of ['2027-02-03', '2027-02-05', T]) prefs = { ...prefs, ...logSpots(prefs, d, { soleaire: 'legere' }) };
    expect(painsOf(prefs, T)).toEqual({ pains: { jambe: 'legere' }, spots: { soleaire: 'legere' } });
    expect(painTrends(prefs.pain_log, T)[0]).toMatchObject({ zone: 'jambe', muscles: ['Soléaire'], days14: 3 });
    expect(injuryGuard([], T, { painLog: prefs.pain_log }).alerts.some((a) => a.id === 'douleur-jambe')).toBe(true);
    expect(logSpots(prefs, T, {}).pain_log[T]).toBeUndefined();
    expect(injuriesOfSpots({ rotule: 'legere' })).toEqual(['genou_coureur']);
  });
  it('le renfo évite le muscle qui fait vraiment mal', () => {
    const spots = { vaste_externe: 'forte' };
    const r = buildRenfo({ focus: 'force', spots, pains: zonesOf(spots) });
    for (const e of r.exercises) expect(FIGURES[e.exercise_id].m, e.exercise_id).not.toContain('quadriceps');
    expect(r.notes.join(' ')).toContain('vaste externe');
  });
});
