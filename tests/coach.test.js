import { describe, it, expect } from 'vitest';
import { estimateLevel, refreshPaces } from '../src/lib/level.js';
import { pauseProgram, resumeProgram, repriseSteps, compressWeek, undoCompress, cycleReview, nextCycle, targetTypeFor } from '../src/lib/pause.js';
import { injuryGuard, logPains, painTrends, cyclePhase, explainWorkout } from '../src/lib/guard.js';
import { fuelPlan, needsFuel } from '../src/lib/fuel.js';
import { describeInterval, estimateInterval, PRESETS, upsertInterval, removeInterval, intervalErrors, emptyInterval } from '../src/lib/intervals.js';
import { buildAutoProgram, programStatus } from '../src/lib/program.js';
import { buildProfile, EMPTY_ANSWERS, computePaces, vdotFromVma, formatPace } from '../src/lib/profile.js';
import { addDays, startOfWeek } from '../src/lib/dates.js';
import { adaptItem } from '../src/lib/adapt.js';

const T = '2026-12-17';
const run = (date, km, min, effort = 4, subtype = 'footing') => ({ id: `${date}-${km}-${subtype}`, sport: 'course', subtype, date, distance_km: km, duration_min: min, effort });

const profile = buildProfile({ ...EMPTY_ANSWERS, experience: 'regulier', volume: '25-50', longue: '60-90', connaissances: 'bases', frequence: '4', jours: [1, 3, 5, 6], reference: { kind: 'vma', vma: '15' }, objectif: 'chrono', renfo: 'oui', mode: 'auto' });

describe('niveau estimé', () => {
  it('rien sans données', () => {
    expect(estimateLevel([], T)).toBeNull();
  });
  it('une course récente donne une estimation fiable et cohérente', () => {
    const sessions = [run('2026-12-01', 10, 45, 9, 'competition'), run('2026-12-05', 8, 46, 4), run('2026-12-10', 12, 70, 4)];
    const e = estimateLevel(sessions, T, profile);
    expect(e.confidence).toBe('fiable');
    expect(e.predictions['10k']).toBeGreaterThan(41 * 60);
    expect(e.predictions['10k']).toBeLessThan(47 * 60);
    expect(e.vma_kmh).toBeGreaterThan(13);
    expect(e.vma_kmh).toBeLessThan(17.5);
  });
  it('le fractionné (allure moyenne trompeuse) est ignoré', () => {
    const e = estimateLevel([run('2026-12-01', 8, 50, 8, 'fractionne'), run('2026-12-02', 8, 50, 8, 'fractionne')], T);
    expect(e).toBeNull();
  });
  it('les allures écrites dans les séances à venir sont mises à jour', () => {
    const prog = buildAutoProgram(profile, { type: '10k' }, T);
    const neu = computePaces(vdotFromVma(16));
    const out = refreshPaces(prog, profile.paces, neu, T);
    const txt = out.workouts.map((w) => w.details).join(' ');
    expect(txt).toContain(formatPace(neu.facile[1]));
    expect(txt).not.toContain(formatPace(profile.paces.facile[1]));
  });
});

describe('pause et reprise', () => {
  const prog = buildAutoProgram(profile, { type: '10k' }, '2026-11-30');
  it('la pause met de côté les séances à venir, la course reste', () => {
    const p = pauseProgram(prog, T, 'blessure');
    expect(p.pause.reason).toBe('blessure');
    expect(p.workouts.filter((w) => w.date >= T).every((w) => w.skipped || w.subtype === 'competition')).toBe(true);
  });
  it('plus la pause est longue, plus la reprise dure', () => {
    expect(repriseSteps(3, 'vacances')).toEqual([]);
    expect(repriseSteps(8, 'vacances').length).toBe(1);
    expect(repriseSteps(30, 'vacances').length).toBe(3);
    expect(repriseSteps(14, 'blessure').length).toBeGreaterThan(repriseSteps(14, 'vacances').length);
  });
  it('la reprise baisse le volume et retire l\'intensité la première semaine', () => {
    const p = pauseProgram(prog, T, 'blessure');
    const resume = addDays(T, 14);
    const r = resumeProgram(p, resume);
    expect(r.pause).toBeUndefined();
    expect(r.reprise.steps.length).toBeGreaterThan(1);
    const firstWeek = r.workouts.filter((w) => w.date >= resume && w.date < addDays(resume, 7));
    expect(firstWeek.length).toBeGreaterThan(0);
    expect(firstWeek.some((w) => ['fractionne', 'seuil', 'cotes'].includes(w.subtype))).toBe(false);
    for (const w of firstWeek) {
      const orig = prog.workouts.find((x) => x.id === w.id);
      if (w.subtype !== 'renfo') expect(w.duration_min).toBeLessThanOrEqual(orig.duration_min);
    }
    // Les séances pendant la pause restent sautées.
    expect(r.workouts.filter((w) => w.date >= T && w.date < resume && w.subtype !== 'competition').every((w) => w.skipped)).toBe(true);
  });
});

describe('semaine chargée', () => {
  it('garde l\'essentiel et peut être annulée', () => {
    const prog = buildAutoProgram(profile, { type: '10k' }, startOfWeek(T));
    const monday = startOfWeek(T);
    const res = compressWeek(prog, [], monday);
    expect(res).not.toBeNull();
    expect(res.dropped).toBeGreaterThan(0);
    const week = res.program.workouts.filter((w) => w.date >= monday && w.date <= addDays(monday, 6) && !w.skipped);
    expect(week.some((w) => w.subtype === 'sortie_longue')).toBe(true);
    const back = undoCompress(res.program);
    expect(back.compressed).toBeUndefined();
    expect(back.workouts).toEqual(prog.workouts);
  });
});

describe('fin de cycle', () => {
  it('bilan et prochain objectif', () => {
    const prog = buildAutoProgram(profile, { type: 'forme' }, '2026-09-01');
    const sessions = [run('2026-09-01', 8, 45), run('2026-09-08', 10, 55)];
    const rev = cycleReview(prog, sessions, T);
    expect(rev.km).toBe(18);
    expect(rev.done).toBeGreaterThan(0);
    const goals = [{ id: 'g', name: 'Semi de Paris', date: '2027-03-07', distance_km: 21.1, priority: 'A' }];
    const n = nextCycle(prog, goals, T);
    expect(n.target.type).toBe('semi');
    expect(targetTypeFor({ distance_km: 30, elevation_m: 1500 })).toBe('trail');
  });
});

describe('garde-fou blessure', () => {
  it('alerte quand le volume explose', () => {
    const base = [];
    for (let w = 1; w <= 5; w++) base.push(run(addDays(T, -7 * w), 10, 60), run(addDays(T, -7 * w + 2), 10, 60));
    const calm = injuryGuard(base, addDays(T, -7));
    expect(calm.level).toBe('ok');
    const spike = [...base, run(addDays(T, -1), 20, 120), run(T, 18, 100), run(addDays(T, -3), 12, 70)];
    const g = injuryGuard(spike, T);
    expect(g.level).not.toBe('ok');
    expect(g.alerts.some((a) => a.id === 'volume')).toBe(true);
  });
  it('les douleurs qui reviennent comptent, et l\'historique est gardé', () => {
    let prefs = {};
    for (const d of [-1, -3, -5, -8]) prefs = { ...prefs, ...logPains(prefs, addDays(T, d), { genou: 'legere' }) };
    const tr = painTrends(prefs.pain_log, T);
    expect(tr[0].zone).toBe('genou');
    expect(tr[0].days14).toBe(4);
    const g = injuryGuard([], T, { painLog: prefs.pain_log });
    expect(g.alerts.some((a) => a.id === 'douleur-genou')).toBe(true);
    const cleared = logPains(prefs, addDays(T, -1), {});
    expect(cleared.pain_log[addDays(T, -1)]).toBeUndefined();
  });
  it('au rouge, la séance dure est allégée', () => {
    const it0 = { kind: 'course', title: 'Fractionné', duration: 50, details: 'x', isQuality: true };
    expect(adaptItem(it0, { guard: 'rouge' }).changed).toBe(true);
    expect(adaptItem(it0, {}).changed).toBe(false);
  });
});

describe('cycle et explications', () => {
  it('phase du cycle', () => {
    const c = { enabled: true, start: '2026-12-01', length: 28, period: 5 };
    expect(cyclePhase(c, '2026-12-03').key).toBe('regles');
    expect(cyclePhase(c, '2026-12-08').key).toBe('folliculaire');
    expect(cyclePhase(c, '2026-12-14').key).toBe('ovulation');
    expect(cyclePhase(c, '2026-12-22').key).toBe('luteale');
    expect(cyclePhase(c, '2026-12-29').key).toBe('regles');
    expect(cyclePhase({ enabled: false }, T)).toBeNull();
  });
  it('chaque séance du programme a son explication', () => {
    const prog = buildAutoProgram(profile, { type: '10k' }, T);
    for (const w of prog.workouts.slice(0, 8)) {
      const ex = explainWorkout(w, { program: prog });
      expect(ex.length).toBeGreaterThanOrEqual(2);
      expect(ex.every((x) => x.title && x.text)).toBe(true);
    }
  });
});

describe('nutrition', () => {
  it('rien à manger pour une heure facile, un plan pour un semi', () => {
    expect(fuelPlan({ minutes: 50 }).needed).toBe(false);
    const p = fuelPlan({ minutes: 110, intensity: 'course', temp: 15 });
    expect(p.needed).toBe(true);
    expect(p.schedule.length).toBeGreaterThanOrEqual(3);
    expect(p.schedule.every((s) => s.min < 110)).toBe(true);
    const sum = p.schedule.reduce((a, s) => a + s.food.carbs, 0);
    expect(sum).toBeGreaterThanOrEqual(p.totalCarbs);
  });
  it('la version maison coûte moins cher', () => {
    const a = fuelPlan({ minutes: 180, intensity: 'soutenu', gamme: 'commerce' });
    const b = fuelPlan({ minutes: 180, intensity: 'soutenu', gamme: 'maison' });
    expect(b.cost).toBeLessThan(a.cost);
    expect(b.schedule.every((s) => s.food.gamme === 'maison')).toBe(true);
  });
  it('quand proposer le ravito', () => {
    expect(needsFuel({ duration: 90 })).toBe(true);
    expect(needsFuel({ duration: 40 })).toBe(false);
    expect(needsFuel({ isRace: true, duration: 0 })).toBe(true);
  });
});

describe('séances perso', () => {
  it('description et durée estimée', () => {
    const p = PRESETS[1];
    expect(describeInterval(p)).toContain('10 × 400 m VMA');
    const e = estimateInterval(p, profile.paces);
    expect(e.minutes).toBeGreaterThan(40);
    expect(e.minutes).toBeLessThan(65);
    expect(describeInterval(p, profile.paces)).toMatch(/\d:\d\d\/km/);
  });
  it('enregistrer, modifier, supprimer', () => {
    expect(intervalErrors(emptyInterval()).name).toBeTruthy();
    let s = upsertInterval(null, { ...PRESETS[0], name: 'Mon 30/30' });
    const id = s.items[0].id;
    s = upsertInterval(s, { ...s.items[0], name: 'Mon 30/30 bis' });
    expect(s.items).toHaveLength(1);
    expect(s.items[0].name).toBe('Mon 30/30 bis');
    expect(removeInterval(s, id).items).toHaveLength(0);
  });
});

describe('suivi programme', () => {
  it('une séance mise en pause apparaît comme sautée', () => {
    const prog = pauseProgram(buildAutoProgram(profile, { type: '10k' }, T), T, 'vacances');
    const st = programStatus(prog, [], T);
    expect(st.items.filter((w) => w.date >= T && w.subtype !== 'competition').every((w) => w.state === 'sautee')).toBe(true);
  });
});

describe('visuels coach', () => {
  it('le garde-fou donne un score 0–100 cohérent avec sa couleur', async () => {
    const { injuryGuard } = await import('../src/lib/guard.js');
    const today = '2026-12-17';
    const calm = [];
    for (let i = 1; i <= 34; i += 2) calm.push({ date: addDaysT(today, -i), sport: 'course', distance_km: 6, duration_min: 35, effort: 4 });
    const g = injuryGuard(calm, today);
    expect(g.score).toBeGreaterThanOrEqual(0);
    expect(g.score).toBeLessThan(50);
    const heavy = [...calm.filter((s) => s.date < addDaysT(today, -6))];
    for (let i = 0; i < 6; i++) heavy.push({ date: addDaysT(today, -i), sport: 'course', distance_km: 14, duration_min: 80, effort: 8 });
    const h = injuryGuard(heavy, today);
    expect(h.level).toBe('rouge');
    expect(h.score).toBeGreaterThanOrEqual(75);
  });
  it('chaque aliment a son illustration', async () => {
    const { FOODS, RECIPES } = await import('../src/lib/fuel.js');
    for (const f of Object.values(FOODS)) expect(f.art).toBeTruthy();
    for (const r of RECIPES) expect(r.ingredients.length).toBeGreaterThan(2);
  });
});

function addDaysT(d, n) { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
