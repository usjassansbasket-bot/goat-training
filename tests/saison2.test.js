import { describe, it, expect } from 'vitest';
import { shoeWear, suggestShoe, outfitFor, genericOutfit, suggestRoute, routeRecord, project, simplify } from '../src/lib/gear.js';
import { parseGPX, parseTCX, parseFIT, splits, haversine } from '../src/lib/track.js';
import { checkinLevel, adaptItem, replanMissed, comparePast, duelText, racePlan, bibNumber, hardYesterday } from '../src/lib/adapt.js';
import { earnedMedals, monthRecap } from '../src/lib/medals.js';

const run = (date, km, min, extra = {}) => ({ id: `${date}-${km}`, sport: 'course', subtype: 'footing', date, distance_km: km, duration_min: min, effort: 5, ...extra });

describe('chaussures', () => {
  const shoes = [
    { id: 'a', name: 'Route', limit_km: 600, start_km: 450, uses: ['quotidien', 'long'] },
    { id: 'b', name: 'Plaque', limit_km: 400, start_km: 0, uses: ['rapide'] },
  ];
  const sessions = [run('2026-12-01', 40, 200, { shoe_id: 'a' }), run('2026-12-02', 10, 45, { shoe_id: 'b' })];
  it('calcule l\'usure', () => {
    const w = shoeWear(shoes[0], sessions);
    expect(w.km).toBe(490);
    expect(w.status).toBe('bientot');
    expect(shoeWear(shoes[1], sessions).status).toBe('ok');
  });
  it('propose la bonne paire', () => {
    expect(suggestShoe(shoes, sessions, 'fractionne').id).toBe('b');
    expect(suggestShoe(shoes, sessions, 'sortie_longue').id).toBe('a');
    expect(suggestShoe([], sessions, 'footing')).toBeNull();
  });
});

describe('tenues', () => {
  const clothes = [
    { id: 1, name: 'T-shirt', layer: 'haut', min: 12, max: 40 },
    { id: 2, name: 'Manches longues', layer: 'haut', min: -10, max: 14 },
    { id: 3, name: 'Coupe-vent', layer: 'vent', min: -20, max: 25 },
    { id: 4, name: 'Gants', layer: 'mains', min: -20, max: 6 },
  ];
  it('compose la tenue selon le ressenti', () => {
    expect(outfitFor(clothes, 2, {}).map((c) => c.name)).toEqual(['Manches longues']);
    expect(outfitFor(clothes, -6, { wind: true }).map((c) => c.name)).toEqual(['Manches longues', 'Coupe-vent', 'Gants']);
    expect(outfitFor(clothes, 18, {}).map((c) => c.name)).toEqual(['T-shirt']);
  });
  it('donne un conseil sans armoire', () => {
    expect(genericOutfit(-2)).toContain('Gants');
    expect(genericOutfit(20)).toContain('Short');
  });
});

describe('parcours', () => {
  const routes = [{ id: 'p', name: 'Parc', distance_km: 3.2 }, { id: 'q', name: 'Canal', distance_km: 12 }];
  it('propose un nombre de tours', () => {
    const s = suggestRoute(routes, 9.5);
    expect(s.route.id).toBe('p');
    expect(s.laps).toBe(3);
    expect(suggestRoute(routes, 12).route.id).toBe('q');
  });
  it('donne le record du parcours', () => {
    const r = routeRecord(routes[0], [run('2026-12-01', 6.4, 32, { route_id: 'p' }), run('2026-12-05', 6.4, 30, { route_id: 'p' })]);
    expect(r.count).toBe(2);
    expect(Math.round(r.pace)).toBe(281);
  });
  it('projette et simplifie', () => {
    const t = [[45.75, 4.85], [45.76, 4.86], [45.77, 4.85]];
    const [p] = project([t], 100, 100);
    expect(p).toHaveLength(3);
    p.forEach(([x, y]) => { expect(x).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(100); });
    expect(simplify(Array.from({ length: 1000 }, (_, i) => i), 10)).toHaveLength(10);
  });
});

// Trace de test : 3 km vers le nord, 1 point toutes les 10 s à 3,6 m/s.
const pts = Array.from({ length: 85 }, (_, i) => ({ lat: 45 + (i * 36) / 111195, lon: 4.8, ele: 200 + (i % 10 < 5 ? i % 10 : 10 - (i % 10)) * 3, t: Date.UTC(2026, 11, 14, 7, 0, i * 10) }));

describe('import GPX / TCX / FIT', () => {
  it('lit un GPX', () => {
    const gpx = `<?xml version="1.0"?><gpx><trk><type>running</type><trkseg>${pts.map((p) => `<trkpt lat="${p.lat}" lon="${p.lon}"><ele>${p.ele}</ele><time>${new Date(p.t).toISOString()}</time><extensions><gpxtpx:hr>150</gpxtpx:hr></extensions></trkpt>`).join('')}</trkseg></trk></gpx>`;
    const a = parseGPX(gpx);
    expect(a.distance_km).toBeCloseTo(3.0, 1);
    expect(a.duration_min).toBeCloseTo(14, 0);
    expect(a.avg_hr).toBe(150);
    expect(a.elevation_m).toBeGreaterThan(50);
    expect(a.date).toBe('2026-12-14');
    expect(splits(a.points).length).toBe(3);
  });
  it('lit un TCX', () => {
    const tcx = `<TrainingCenterDatabase><Activities><Activity Sport="Running">${pts.map((p, i) => `<Trackpoint><Time>${new Date(p.t).toISOString()}</Time><Position><LatitudeDegrees>${p.lat}</LatitudeDegrees><LongitudeDegrees>${p.lon}</LongitudeDegrees></Position><AltitudeMeters>${p.ele}</AltitudeMeters><DistanceMeters>${i * 36}</DistanceMeters><HeartRateBpm><Value>140</Value></HeartRateBpm></Trackpoint>`).join('')}</Activity></Activities></TrainingCenterDatabase>`;
    const a = parseTCX(tcx);
    expect(a.distance_km).toBeCloseTo(3.0, 1);
    expect(a.avg_hr).toBe(140);
    expect(a.sport).toBe('course');
  });
  it('lit un FIT', () => {
    // Petit encodeur FIT : définition « record » (20) puis « session » (18).
    const bytes = [];
    const u8 = (v) => bytes.push(v & 0xff);
    const u16 = (v) => { u8(v); u8(v >> 8); };
    const u32 = (v) => { u16(v & 0xffff); u16(v >>> 16); };
    const EPOCH = 631065600;
    const ts0 = Date.UTC(2026, 11, 14, 7, 0, 0) / 1000 - EPOCH;
    u8(0x40); u8(0); u8(0); u16(20); u8(5);
    [[253, 4, 0x86], [0, 4, 0x85], [1, 4, 0x85], [2, 2, 0x84], [5, 4, 0x86]].forEach(([n, s, b]) => { u8(n); u8(s); u8(b); });
    pts.forEach((p, i) => {
      u8(0x00); u32(ts0 + i * 10);
      u32(Math.round((p.lat * 2 ** 31) / 180)); u32(Math.round((p.lon * 2 ** 31) / 180));
      u16((p.ele + 500) * 5); u32(i * 3600);
    });
    u8(0x41); u8(0); u8(0); u16(18); u8(4);
    [[2, 4, 0x86], [8, 4, 0x86], [9, 4, 0x86], [5, 1, 0x00]].forEach(([n, s, b]) => { u8(n); u8(s); u8(b); });
    u8(0x01); u32(ts0); u32(840000); u32(302400); u8(1);
    const header = [14, 0x10, 0, 0, ...[0, 0, 0, 0], 46, 70, 73, 84, 0, 0];
    const size = bytes.length;
    header[4] = size & 0xff; header[5] = (size >> 8) & 0xff; header[6] = (size >> 16) & 0xff;
    const buf = new Uint8Array([...header, ...bytes, 0, 0]).buffer;
    const a = parseFIT(buf);
    expect(a.distance_km).toBeCloseTo(3.0, 1);
    expect(a.duration_min).toBe(14);
    expect(a.date).toBe('2026-12-14');
    expect(a.points.length).toBe(85);
    expect(haversine(a.points[0], a.points[84])).toBeCloseTo(3024, -1);
  });
  it('refuse un fichier qui n\'est pas un FIT', () => {
    expect(() => parseFIT(new Uint8Array(20).buffer)).toThrow();
  });
});

describe('adaptations', () => {
  const quality = { kind: 'course', title: 'Fractionné', duration: 50, details: '8 × 400 m', isQuality: true };
  it('check-in', () => {
    expect(checkinLevel({ sleep: 2, legs: 2 })).toBe('vert');
    expect(checkinLevel({ sleep: 1, legs: 1 })).toBe('orange');
    expect(checkinLevel({ sleep: 2, legs: 0 })).toBe('rouge');
    expect(checkinLevel(null)).toBeNull();
  });
  it('allège ou remplace la séance', () => {
    expect(adaptItem(quality, { checkin: { sleep: 2, legs: 2 } }).changed).toBe(false);
    const o = adaptItem(quality, { checkin: { sleep: 1, legs: 1 } });
    expect(o.level).toBe('orange');
    expect(o.duration).toBe(40);
    expect(adaptItem(quality, { pains: { genou: 'forte' } }).title).toBe('Repos actif');
    expect(adaptItem(quality, { yesterdayHard: true }).level).toBe('orange');
  });
  it('donne des conseils météo', () => {
    const o = adaptItem(quality, { weather: { temp: 29, rain: true } });
    expect(o.notes.join(' ')).toMatch(/18 s\/km/);
    expect(o.notes.join(' ')).toMatch(/Pluie/);
  });
  it('renfo adapté à la douleur', () => {
    expect(adaptItem({ kind: 'muscu', title: 'Renforcement', duration: 25 }, { pains: { genou: 'legere' } }).template).toBe('hanches');
  });
  it('repère un match la veille', () => {
    expect(hardYesterday([{ date: '2026-12-15', sport: 'basket', subtype: 'match', effort: 8 }], '2026-12-16', null)).toBe(true);
    expect(hardYesterday([], '2026-12-16', null)).toBe(false);
  });
});

describe('semaine ratée', () => {
  const program = { workouts: [
    { id: 'w1', date: '2026-12-14', subtype: 'fractionne', duration_min: 50, effort: 8 },
    { id: 'w2', date: '2026-12-15', subtype: 'footing', duration_min: 40, effort: 4 },
    { id: 'w3', date: '2026-12-18', subtype: 'footing', duration_min: 40, effort: 4 },
    { id: 'w4', date: '2026-12-20', subtype: 'sortie_longue', duration_min: 80, effort: 5 },
  ] };
  it('recale la séance importante et laisse le reste', () => {
    const r = replanMissed(program, [], '2026-12-16', null);
    expect(r.count).toBe(2);
    expect(r.moved[0].title).toBe('Fractionné');
    const moved = r.program.workouts.find((w) => w.id === 'w1');
    expect(moved.date).toBe('2026-12-16');
    expect(r.program.workouts.find((w) => w.id === 'w2').skipped).toBe(true);
  });
  it('ne fait rien si tout est fait', () => {
    const done = [{ sport: 'course', date: '2026-12-14' }, { sport: 'course', date: '2026-12-15' }];
    expect(replanMissed(program, done, '2026-12-16', null)).toBeNull();
  });
});

describe('duel, dossard, plan de course', () => {
  it('compare à une séance passée', () => {
    const past = run('2026-11-16', 10, 55, { subtype: 'footing' });
    const now = run('2026-12-14', 10, 52, { subtype: 'footing' });
    const d = comparePast(now, [past, now]);
    expect(d.paceDiff).toBe(-18);
    expect(d.lead).toBe(180);
    expect(duelText(d)).toMatch(/3 min 0 s d'avance/);
  });
  it('plan de course qui tombe juste', () => {
    const p = racePlan(10, 45 * 60);
    expect(p).toHaveLength(10);
    expect(Math.abs(p[9].at - 2700)).toBeLessThanOrEqual(2);
    expect(p[0].pace).toBeGreaterThan(p[9].pace);
    const semi = racePlan(21.1, 100 * 60);
    expect(semi).toHaveLength(22);
    expect(semi[21].km).toBe(21.1);
    expect(semi.some((r) => r.note.startsWith('Ravito'))).toBe(true);
  });
  it('numéro de dossard stable', () => {
    const g = { name: '10 km de Lyon', date: '2027-01-09' };
    expect(bibNumber(g)).toBe(bibNumber({ ...g }));
    expect(bibNumber(g)).toBeGreaterThanOrEqual(100);
  });
});

describe('médailles et récap', () => {
  const ss = [];
  for (let w = 0; w < 6; w++) ss.push(run(`2026-${w < 2 ? '11' : '12'}-${String(w < 2 ? 16 + w * 7 : 1 + (w - 2) * 7).padStart(2, '0')}`, 6 + w, 35 + w * 5));
  it('médailles gagnées', () => {
    const m = Object.fromEntries(earnedMedals(ss, null).map((x) => [x.id, x.date]));
    expect(m['5k']).toBe('2026-11-16');
    expect(m['10k']).toBe('2026-12-15');
    expect(m.serie4).toBeTruthy();
    expect(m.semi).toBeNull();
  });
  it('récap du mois', () => {
    const r = monthRecap(ss, '2026-12-16', null);
    expect(r.name).toBe('décembre');
    expect(r.count).toBe(4);
    expect(r.km).toBe(8 + 9 + 10 + 11);
    expect(r.kmChange).toBe(Math.round(((38 - 13) / 13) * 100));
    expect(r.longest.distance_km).toBe(11);
  });
});
