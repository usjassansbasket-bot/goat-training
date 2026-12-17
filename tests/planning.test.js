import { describe, it, expect } from 'vitest';
import { eventsBetween, setDayInfo, removeEvent, setFixedOverride, applyFixed, clashWith, buildICS, EMPTY_PLANNING, upsertEvent } from '../src/lib/planning.js';
import { weekDays, weekWarnings } from '../src/lib/hybrid.js';

const boulot = { id: 'e1', title: 'Boulot', start: '09:00', end: '18:00', repeat: { days: [0, 1, 2, 3, 4] } };

describe('créneaux perso', () => {
  it('déroule une répétition et ses exceptions', () => {
    const p = removeEvent(upsertEvent(EMPTY_PLANNING, boulot), 'e1', '2026-12-16');
    const ev = eventsBetween(p, '2026-12-14', '2026-12-20');
    expect(ev.map((e) => e.date)).toEqual(['2026-12-14', '2026-12-15', '2026-12-17', '2026-12-18']);
  });
  it('note et statut du jour, effacés quand vides', () => {
    let p = setDayInfo(EMPTY_PLANNING, '2026-12-16', { status: 'charge', note: 'course avec Paul' });
    expect(p.days['2026-12-16']).toEqual({ status: 'charge', note: 'course avec Paul' });
    p = setDayInfo(p, '2026-12-16', { status: null, note: '' });
    expect(p.days['2026-12-16']).toBeUndefined();
  });
  it('repère un chevauchement', () => {
    const ev = eventsBetween({ events: [boulot] }, '2026-12-16', '2026-12-16');
    expect(clashWith({ date: '2026-12-16', time: '12:30', duration: 50 }, ev)?.title).toBe('Boulot');
    expect(clashWith({ date: '2026-12-16', time: '18:15', duration: 50 }, ev)).toBeNull();
  });
});

describe('créneaux fixes', () => {
  it('déplace ou saute une occurrence', () => {
    const list = [{ id: 'f-a', date: '2026-12-15' }, { id: 'f-b', date: '2026-12-19' }];
    let p = setFixedOverride(EMPTY_PLANNING, 'f-a', { date: '2026-12-16', time: '19:00' });
    p = setFixedOverride(p, 'f-b', { skipped: true });
    const out = applyFixed(list, p);
    expect(out).toEqual([{ id: 'f-a', date: '2026-12-16', time: '19:00', skipped: false, moved: true }]);
  });
  it('un basket déplacé dans la semaine suivante y apparaît', () => {
    const profile = { answers: { sports: ['course', 'basket'], fixes: { basket: { train: [6] } } } };
    const base = weekDays({ program: null, profile, sessions: [], monday: '2026-12-14', today: '2026-12-14' });
    const sun = base[6].items.find((x) => x.source === 'fixe');
    expect(sun).toBeTruthy();
    const p = setFixedOverride(EMPTY_PLANNING, sun.key, { date: '2026-12-21' });
    const next = weekDays({ program: null, profile, sessions: [], monday: '2026-12-21', today: '2026-12-14', planning: p });
    expect(next[0].items.some((x) => x.key === sun.key)).toBe(true);
  });
});

describe('semaine avec planning', () => {
  it('heures, créneaux perso et alertes', () => {
    const program = { workouts: [{ id: 'w1', date: '2026-12-16', subtype: 'fractionne', duration_min: 50, time: '12:30' }] };
    let p = upsertEvent(EMPTY_PLANNING, boulot);
    p = setDayInfo(p, '2026-12-16', { status: 'charge' });
    const days = weekDays({ program, profile: null, sessions: [], monday: '2026-12-14', today: '2026-12-14', planning: p });
    expect(days[2].items[0].time).toBe('12:30');
    expect(days[2].events[0].title).toBe('Boulot');
    expect(days[2].status).toBe('charge');
    const w = weekWarnings(days).map((x) => x.text).join(' | ');
    expect(w).toContain('journée chargée');
    expect(w).toContain('pendant « Boulot »');
  });
});

describe('export calendrier', () => {
  it('produit un .ics valide', () => {
    const ics = buildICS([
      { key: 'w1', date: '2026-12-16', time: '18:00', duration: 50, title: 'Footing', details: 'Allure facile, 5:30/km' },
      { key: 'w2', date: '2026-12-17', title: 'Renfo' },
    ], { now: new Date('2026-12-15T10:00:00Z') });
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('DTSTART:20261216T180000');
    expect(ics).toContain('DTEND:20261216T185000');
    expect(ics).toContain('DTSTART;VALUE=DATE:20261217');
    expect(ics).toContain('DESCRIPTION:Allure facile\\, 5:30/km');
    expect(ics.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
  });
});

import { upsertPlan, removePlan } from '../src/lib/planning.js';
describe('séances à prévoir', () => {
  it('apparaissent dans la semaine, se déplacent, sont validées par plan_id', async () => {
    const { weekDays: wd } = await import('../src/lib/hybrid.js');
    let pl = upsertPlan(null, { id: 'p1', date: '2026-12-16', sport: 'course', subtype: 'fractionne', duration: 50 });
    let days = wd({ program: null, profile: null, sessions: [], monday: '2026-12-14', today: '2026-12-15', planning: pl });
    const it = days[2].items[0];
    expect(it).toMatchObject({ source: 'prevu', title: 'Fractionné', state: 'a_venir', isQuality: true });
    pl = upsertPlan(pl, { ...it.plan, date: '2026-12-18' });
    days = wd({ program: null, profile: null, sessions: [{ id: 's', sport: 'course', subtype: 'fractionne', date: '2026-12-18', plan_id: 'p1' }], monday: '2026-12-14', today: '2026-12-19', planning: pl });
    expect(days[2].items).toHaveLength(0);
    expect(days[4].items).toHaveLength(1);
    expect(days[4].items[0]).toMatchObject({ source: 'prevu', state: 'faite' });
    expect(removePlan(pl, 'p1').plans).toHaveLength(0);
  });
});
