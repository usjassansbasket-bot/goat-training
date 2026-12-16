import { describe, it, expect } from 'vitest';
import { SECTIONS, rankSections, cleanUrl } from '../src/lib/resources.js';
import { QUESTIONS, isAnswered, hasOther, EMPTY_ANSWERS, recommendedFeatures } from '../src/lib/profile.js';

const q = (id) => QUESTIONS.find((x) => x.id === id);

describe('ressources', () => {
  it('ne contient que des liens https uniques', () => {
    const urls = SECTIONS.flatMap((s) => s.items.map((r) => r.url));
    expect(urls.every((u) => u.startsWith('https://'))).toBe(true);
    expect(new Set(urls).size).toBe(urls.length);
  });
  it('classe les rubriques selon le profil', () => {
    expect(rankSections({ level: 'debutant', answers: {} })[0].id).toBe('bases');
    expect(rankSections({ level: 'confirme', answers: { mode: 'perso' } })[0].id).toBe('plan');
    expect(rankSections({ level: 'confirme', answers: { sexe: 'femme', objectif: 'forme' } })[0].id).toBe('femmes');
    expect(rankSections({ level: 'intermediaire', answers: { blessures: ['genou'] } })[0].id).toBe('prevention');
    expect(rankSections(null).map((s) => s.id)).toEqual(SECTIONS.map((s) => s.id));
  });
  it('nettoie les liens saisis', () => {
    expect(cleanUrl('youtube.com/watch?v=abc')).toBe('https://youtube.com/watch?v=abc');
    expect(cleanUrl('javascript:alert(1)')).toBeNull();
    expect(cleanUrl('')).toBeNull();
  });
});

describe('réponses « Autre »', () => {
  it('demande de préciser', () => {
    const a = { ...EMPTY_ANSWERS, objectif: 'autre' };
    expect(hasOther(q('objectif'), a)).toBe(true);
    expect(isAnswered(q('objectif'), a)).toBe(false);
    expect(isAnswered(q('objectif'), { ...a, autres: { objectif: 'Courir un Ironman' } })).toBe(true);
    expect(isAnswered(q('sports'), { ...a, sports: ['course', 'autre'], autres: {} })).toBe(false);
    expect(hasOther(q('experience'), { experience: 'autre' })).toBe(false);
  });
  it('active les ressources pour tous', () => {
    expect(recommendedFeatures({ ...EMPTY_ANSWERS, experience: 'debut' }).ressources).toBe(true);
  });
});
