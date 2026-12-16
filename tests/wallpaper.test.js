import { describe, it, expect } from 'vitest';
import { normalizeWall, overlayGradient, fitSize } from '../src/lib/wallpaper.js';

describe('fond d\'écran', () => {
  it('garde les réglages dans les bornes', () => {
    expect(normalizeWall()).toEqual({ style: 'haut', veil: 55, focus: 30 });
    expect(normalizeWall({ style: 'x', veil: 200, focus: -5 })).toEqual({ style: 'haut', veil: 90, focus: 0 });
    expect(normalizeWall({ style: 'plein', veil: 'abc', focus: 62.4 })).toEqual({ style: 'plein', veil: 20, focus: 62 });
  });
  it('réduit sans agrandir ni déformer', () => {
    expect(fitSize(4032, 3024)).toEqual({ width: 1600, height: 1200 });
    expect(fitSize(3024, 4032)).toEqual({ width: 1200, height: 1600 });
    expect(fitSize(800, 600)).toEqual({ width: 800, height: 600 });
  });
  it('fond la photo dans la page en mode « en haut »', () => {
    expect(overlayGradient({ style: 'haut' })).toMatch(/var\(--color-background-body\) 78%\)$/);
    expect(overlayGradient({ style: 'plein', veil: 50 })).toContain('50%, transparent) 0%');
  });
});
