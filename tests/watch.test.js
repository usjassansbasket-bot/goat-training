import { describe, it, expect } from 'vitest';
import { intervalToIcu, workoutToIcu } from '../src/lib/watch.js';
import { PRESETS } from '../src/lib/intervals.js';

describe('envoi montre', () => {
  it('traduit un fractionné en séance structurée intervals.icu', () => {
    const t = intervalToIcu(PRESETS[1], { vma: 240, facile: [330, 360] });
    expect(t).toContain('- 20m 5:30-6:00/km Pace');
    expect(t).toContain('10x\n- 0.4km 3:55-4:05/km Pace\n- Récup trot 90s Z1 Pace');
    expect(t).toContain('Retour au calme\n- 10m');
  });
  it('30/30 en 2 séries, sans allures connues : zones', () => {
    const t = intervalToIcu(PRESETS[0]);
    expect(t.match(/10x/g).length).toBe(2);
    expect(t).toContain('- 30s Z5 Pace');
    expect(t).toContain('Entre les séries\n- 3m Z1 Pace');
  });
  it('séance du programme', () => {
    expect(workoutToIcu({ subtype: 'footing', duration_min: 45 })).toBe('Footing\n- 45m Z2 Pace');
    expect(workoutToIcu({ subtype: 'seuil', duration_min: 55 })).toContain('- 30m Z4 Pace');
  });
});
