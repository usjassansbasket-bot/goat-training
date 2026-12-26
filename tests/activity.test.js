import { describe, it, expect } from 'vitest';
import { kmSplits, bestEfforts, hrZones, decoupling, effortFromHr, analyzeStream, cleanStream, downsample, hrSettings, insights, trimp } from '../src/lib/activity.js';

// 10 km : 5 premiers km à 5:00/km, 5 derniers à 4:40/km. Un point toutes les 5 s. FC 140 puis 160.
function run() {
  const t = [], d = [], hr = [], alt = [];
  let time = 0, dist = 0;
  while (dist < 10000) {
    t.push(time); d.push(dist); hr.push(dist < 5000 ? 140 : 160); alt.push(100 + Math.sin(dist / 500) * 10);
    const v = dist < 5000 ? 1000 / 300 : 1000 / 280;
    time += 5; dist += v * 5;
  }
  t.push(time); d.push(dist); hr.push(160); alt.push(100);
  return { t, d, hr, alt };
}
const HR = { max: 190, rest: 50 };

describe('analyse de sortie', () => {
  const s = run();
  it('passages au km', () => {
    const sp = kmSplits(s);
    expect(sp.length).toBe(10);
    expect(Math.abs(sp[0].sec - 300)).toBeLessThanOrEqual(1);
    expect(Math.abs(sp[9].sec - 280)).toBeLessThanOrEqual(1);
    expect(sp[0].hr).toBe(140);
  });
  it('meilleurs efforts', () => {
    const b = bestEfforts(s);
    expect(b.map((x) => x.key)).toEqual(['1k', '5k', '10k']);
    expect(Math.abs(b[0].sec - 280)).toBeLessThanOrEqual(1);
    expect(Math.abs(b[1].sec - 1400)).toBeLessThanOrEqual(2);
    expect(Math.abs(b[2].sec - 2900)).toBeLessThanOrEqual(3);
  });
  it('zones cardio', () => {
    const z = hrZones(s, HR); // 140 → 64 % réserve (Z2), 160 → 79 % (Z3)
    expect(z[1]).toBeGreaterThan(1400);
    expect(z[2]).toBeGreaterThan(1300);
    expect(z[0] + z[3] + z[4]).toBe(0);
  });
  it('dérive cardiaque : plus vite mais cœur bien plus haut = dérive positive', () => {
    expect(decoupling(s)).toBeGreaterThan(5);
  });
  it('effort estimé depuis le cœur', () => {
    expect(effortFromHr(120, HR)).toBe(2);
    expect(effortFromHr(135, HR)).toBe(3);
    expect(effortFromHr(175, HR)).toBe(8);
    expect(effortFromHr(null, HR)).toBeNull();
  });
  it('TRIMP croît avec l\'intensité', () => {
    const easy = { t: s.t, hr: s.t.map(() => 130) };
    const hard = { t: s.t, hr: s.t.map(() => 170) };
    expect(trimp(hard, HR)).toBeGreaterThan(trimp(easy, HR) * 1.5);
  });
  it('analyse complète et flux allégé', () => {
    const a = analyzeStream(s, HR);
    expect(a.avg_hr).toBeGreaterThan(140);
    expect(a.max_hr).toBe(160);
    expect(a.stream.t.length).toBeLessThanOrEqual(400);
    expect(a.analysis.splits.length).toBe(10);
  });
  it('nettoie un flux abîmé', () => {
    const c = cleanStream({ t: [0, 5, 5, 3, 10], d: [0, 10, 12, NaN, 30], hr: [0, 0, 0, 0, 0] });
    expect(c.t).toEqual([0, 5, 10]);
    expect(c.hr).toBeNull();
    expect(cleanStream({ t: [0], d: [0] })).toBeNull();
  });
  it('allège en gardant début et fin', () => {
    const x = downsample(s, 50);
    expect(x.t.length).toBe(50);
    expect(x.t[49]).toBe(s.t[s.t.length - 1]);
  });
  it('FC max : réglage, sinon la plus haute vue, sinon 190', () => {
    expect(hrSettings({}, []).max).toBe(190);
    expect(hrSettings({}, [{ max_hr: 186 }, { max_hr: 240 }]).max).toBe(186);
    expect(hrSettings({ hr: { max: 200 } }, [{ max_hr: 186 }]).max).toBe(200);
  });
  it('conseils : footing trop appuyé', () => {
    const z = [0, 600, 600, 900, 300];
    const out = insights({ subtype: 'footing', analysis: { zones: z, splits: [], decoupling: null } }, HR);
    expect(out[0].tone).toBe('warn');
  });
});

import { sessionLoad } from '../src/lib/load.js';
import { bestEffortEstimates, estimateLevel } from '../src/lib/level.js';

describe('branchement charge et niveau', () => {
  it('charge : effort estimé au cœur si rien de noté', () => {
    expect(sessionLoad({ duration_min: 50, effort: '', effort_hr: 4 })).toBe(200);
    expect(sessionLoad({ duration_min: 50, effort: 6, effort_hr: 4 })).toBe(300);
  });
  it('un 5 km couru fort compte comme une course', () => {
    const s = { sport: 'course', subtype: 'fractionne', analysis: { best: [{ key: '5k', m: 5000, sec: 1200, hr: 178 }, { key: '1k', m: 1000, sec: 220, hr: 180 }] } };
    const est = bestEffortEstimates(s, 190);
    expect(est.length).toBe(1);
    expect(est[0].isRace).toBe(true);
    expect(bestEffortEstimates({ ...s, analysis: { best: [{ key: '5k', m: 5000, sec: 1500, hr: 150 }] } }, 190)).toEqual([]);
  });
  it('le niveau devient fiable grâce à un meilleur effort mesuré', () => {
    const today = '2026-12-20';
    const lvl = estimateLevel([
      { sport: 'course', subtype: 'footing', date: '2026-12-10', duration_min: 50, distance_km: 9, effort: 3, max_hr: 190,
        analysis: { best: [{ key: '5k', m: 5000, sec: 1260, hr: 176 }] } },
    ], today);
    expect(lvl.confidence).toBe('fiable');
    expect(lvl.predictions['5k']).toBeLessThan(1300);
  });
});
