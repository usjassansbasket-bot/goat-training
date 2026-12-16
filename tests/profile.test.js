import { describe, it, expect } from 'vitest';
import { computeLevel, parseTime, vdotFromRace, predictTime, computePaces, vdotFromAnswers, recommendedFeatures, formatPace, QUESTIONS, isAnswered, EMPTY_ANSWERS } from '../src/lib/profile.js';

const beginner = { ...EMPTY_ANSWERS, experience: 'debut', volume: '0-10', longue: '<30', connaissances: 'novice', objectif: 'forme', mode: 'auto' };
const expert = { ...EMPTY_ANSWERS, experience: 'competiteur', volume: '50+', longue: '90+', connaissances: 'avance', objectif: 'longue', mode: 'auto' };

describe('profil', () => {
  it('déduit le niveau des réponses', () => {
    expect(computeLevel(beginner)).toBe('debutant');
    expect(computeLevel({ ...beginner, experience: 'un_an', volume: '10-25', longue: '30-60', connaissances: 'bases' })).toBe('intermediaire');
    expect(computeLevel({ ...expert, volume: '25-50', longue: '60-90', connaissances: 'bases' })).toBe('confirme');
    expect(computeLevel(expert)).toBe('expert');
  });

  it('lit les chronos', () => {
    expect(parseTime('20:00')).toBe(1200);
    expect(parseTime('1:45:30')).toBe(6330);
    expect(parseTime('52')).toBe(3120);
    expect(parseTime('abc')).toBeNull();
  });

  it('calcule le VDOT et les prédictions comme les tables de Daniels', () => {
    expect(vdotFromRace(5000, 1200)).toBeCloseTo(49.8, 0);
    const marathon = predictTime(50, 42195);
    expect(Math.abs(marathon - (3 * 3600 + 10 * 60 + 49))).toBeLessThan(120);
    expect(predictTime(vdotFromRace(10000, 2400), 10000)).toBeCloseTo(2400, -1);
  });

  it('donne des allures cohérentes', () => {
    const p = computePaces(vdotFromAnswers({ reference: { kind: 'chrono', distance: '10k', time: '45:00' } }));
    expect(p['10k']).toBeCloseTo(270, 0);
    expect(p.vma).toBeLessThan(p['5k']);
    expect(p['5k']).toBeLessThan(p['10k']);
    expect(p.seuil).toBeLessThan(p.semi);
    expect(p.semi).toBeLessThan(p.marathon);
    expect(p.marathon).toBeLessThan(p.facile[0]);
    expect(p.facile[0]).toBeLessThan(p.facile[1]);
    expect(p.vma_kmh).toBeGreaterThan(14);
    expect(p.vma_kmh).toBeLessThan(16);
    expect(formatPace(270)).toBe('4:30/km');
  });

  it('accepte une VMA à la place d\'un chrono', () => {
    const p = computePaces(vdotFromAnswers({ reference: { kind: 'vma', vma: '16,5' } }));
    expect(p.vma_kmh).toBeCloseTo(16.5, 0);
    expect(vdotFromAnswers({ reference: { kind: 'vma', vma: '3' } })).toBeNull();
    expect(vdotFromAnswers({ reference: { kind: 'aucune' } })).toBeNull();
  });

  it('recommande des options selon le niveau', () => {
    const b = recommendedFeatures(beginner);
    expect(b).toMatchObject({ programme: true, conseils: true, forme: false, stats: false, allures: false, objectifs: false, muscu: false });
    const e = recommendedFeatures({ ...expert, sports: ['course', 'muscu'], materiel: ['garmin'] });
    expect(e).toMatchObject({ allures: true, forme: true, stats: true, conseils: false, objectifs: true, muscu: true, garmin: true, basket: false });
    expect(recommendedFeatures({ ...expert, mode: 'libre' }).programme).toBe(false);
  });

  it('sait quelles questions sont répondues', () => {
    const q = (id) => QUESTIONS.find((x) => x.id === id);
    expect(isAnswered(q('experience'), EMPTY_ANSWERS)).toBe(false);
    expect(isAnswered(q('prenom'), EMPTY_ANSWERS)).toBe(true);
    expect(isAnswered(q('jours'), { jours: [] })).toBe(false);
  });
});

describe('renforcement', () => {
  it('la muscu n’est plus proposée comme sport', () => {
    const sports = QUESTIONS.find((x) => x.id === 'sports').options.map((o) => o.value);
    expect(sports).not.toContain('muscu');
  });
  it('question renfo : active l’option seulement si oui', () => {
    expect(QUESTIONS.some((x) => x.id === 'renfo')).toBe(true);
    expect(recommendedFeatures({ ...EMPTY_ANSWERS, renfo: 'oui' }).muscu).toBe(true);
    expect(recommendedFeatures({ ...EMPTY_ANSWERS, renfo: 'non' }).muscu).toBe(false);
  });
});
