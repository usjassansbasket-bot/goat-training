import { describe, it, expect } from 'vitest';
import { forecast } from '../src/ui/ChronoForecast.jsx';
import { vdotFromRace } from '../src/lib/profile.js';

describe('prévision de chrono', () => {
  const vdot = vdotFromRace(10000, 45 * 60);
  it('retrouve à peu près le temps de référence', () => {
    const f = forecast({ distance_km: 10 }, vdot);
    expect(Math.abs(f.sec - 2700)).toBeLessThan(30);
    expect(f.low).toBeLessThan(f.sec);
  });
  it('le dénivelé rallonge le chrono', () => {
    expect(forecast({ distance_km: 30, elevation_m: 1500 }, vdot).sec).toBeGreaterThan(forecast({ distance_km: 30 }, vdot).sec * 1.4);
  });
  it('sans niveau ni distance : rien', () => {
    expect(forecast({ distance_km: 10 }, null)).toBeNull();
    expect(forecast({}, vdot)).toBeNull();
  });
});
