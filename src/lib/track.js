// Import de fichiers d'activité de montre : GPX, TCX (texte) et FIT (binaire Garmin).
// Une trace est une liste de points [lat, lon, altitude, secondes depuis le départ, mètres depuis le départ].
import { toISODate } from './dates.js';
import { simplify } from './gear.js';

const R = 6371000;
export function haversine(a, b) {
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLon = toRad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

// Complète les temps relatifs et la distance cumulée.
function finish(raw) {
  const pts = raw.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon));
  if (!pts.length) return null;
  const t0 = pts.find((p) => p.time)?.time ?? null;
  let dist = 0;
  const out = pts.map((p, i) => {
    if (p.dist != null) dist = p.dist;
    else if (i > 0) dist += haversine([pts[i - 1].lat, pts[i - 1].lon], [p.lat, p.lon]);
    return [p.lat, p.lon, p.ele ?? null, p.time != null && t0 != null ? Math.round((p.time - t0) / 1000) : null, Math.round(dist)];
  });
  // Flux complet (non simplifié) pour l'analyse : temps, distance, cœur, altitude.
  const stream = out[0][3] != null ? { t: out.map((p) => p[3]), d: out.map((p) => p[4]), hr: pts.map((p) => p.hr ?? null), alt: out.map((p) => p[2]) } : null;
  return { points: out, start: t0, stream };
}

function elevationGain(points) {
  let gain = 0;
  let last = null;
  for (const p of points) {
    if (p[2] == null) continue;
    // Petit lissage : on ignore les variations de moins de 2 m (bruit du GPS).
    if (last == null) last = p[2];
    else if (p[2] - last >= 2) { gain += p[2] - last; last = p[2]; } else if (last - p[2] >= 2) last = p[2];
  }
  return Math.round(gain);
}

function summarize({ points, start, stream }, extra = {}) {
  extra = { stream, ...extra };
  const last = points[points.length - 1];
  const seconds = extra.seconds ?? last[3] ?? null;
  const meters = extra.meters ?? last[4];
  const date = start ? toISODate(new Date(start)) : null;
  const hrs = (extra.hr || []).filter((h) => h > 0);
  return {
    date,
    start_iso: start ? new Date(start).toISOString() : null,
    duration_min: seconds ? Math.round(seconds / 6) / 10 : null,
    distance_km: Math.round(meters / 100) / 10,
    elevation_m: extra.ascent ?? elevationGain(points),
    avg_hr: extra.avgHr ?? (hrs.length ? Math.round(hrs.reduce((a, b) => a + b, 0) / hrs.length) : null),
    sport: extra.sport || 'course',
    points: simplify(points, 400),
    raw_stream: extra.stream ?? null,
  };
}

const tag = (block, name) => {
  const m = block.match(new RegExp(`<(?:\\w+:)?${name}>([^<]*)</(?:\\w+:)?${name}>`));
  return m ? m[1].trim() : null;
};

export function parseGPX(text) {
  const raw = [];
  const hr = [];
  const re = /<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>|<trkpt\b([^>]*)\/>/g;
  let m;
  while ((m = re.exec(text))) {
    const attrs = m[1] || m[3] || '';
    const lat = Number(attrs.match(/lat="([^"]+)"/)?.[1]);
    const lon = Number(attrs.match(/lon="([^"]+)"/)?.[1]);
    const body = m[2] || '';
    const ele = tag(body, 'ele');
    const time = tag(body, 'time');
    const h = tag(body, 'hr');
    if (h) hr.push(Number(h));
    raw.push({ lat, lon, ele: ele != null ? Number(ele) : null, time: time ? Date.parse(time) : null, hr: h ? Number(h) : null });
  }
  const f = finish(raw);
  if (!f) throw new Error('Aucun point GPS trouvé dans ce fichier GPX.');
  const type = (tag(text, 'type') || '').toLowerCase();
  return summarize(f, { hr, sport: /bik|cycl|vélo|velo/.test(type) ? 'autre' : 'course' });
}

export function parseTCX(text) {
  const raw = [];
  const hr = [];
  const re = /<Trackpoint>([\s\S]*?)<\/Trackpoint>/g;
  let m;
  while ((m = re.exec(text))) {
    const b = m[1];
    const lat = Number(tag(b, 'LatitudeDegrees'));
    const lon = Number(tag(b, 'LongitudeDegrees'));
    const ele = tag(b, 'AltitudeMeters');
    const d = tag(b, 'DistanceMeters');
    const t = tag(b, 'Time');
    const h = b.match(/<HeartRateBpm>[\s\S]*?<Value>(\d+)<\/Value>/);
    if (h) hr.push(Number(h[1]));
    raw.push({ lat, lon, ele: ele != null ? Number(ele) : null, dist: d != null ? Number(d) : null, time: t ? Date.parse(t) : null, hr: h ? Number(h[1]) : null });
  }
  const f = finish(raw);
  if (!f) throw new Error('Aucun point GPS trouvé dans ce fichier TCX.');
  const sport = (text.match(/<Activity Sport="([^"]+)"/)?.[1] || '').toLowerCase();
  return summarize(f, { hr, sport: sport.includes('bik') ? 'autre' : 'course' });
}

// ---------- FIT ----------

const FIT_EPOCH = 631065600; // 31/12/1989 en secondes Unix
const INVALID = { 1: 0xff, 2: 0xffff, 4: 0xffffffff };

function readValue(view, off, size, base, little) {
  const t = base & 0x1f;
  if (size === 1) {
    const v = t === 1 ? view.getInt8(off) : view.getUint8(off);
    return (t === 1 ? v === 0x7f : v === 0xff) ? null : v;
  }
  if (size === 2) {
    const v = t === 3 ? view.getInt16(off, little) : view.getUint16(off, little);
    return (t === 3 ? v === 0x7fff : v === INVALID[2]) ? null : v;
  }
  if (size === 4) {
    if (t === 8) return view.getFloat32(off, little);
    const v = t === 5 ? view.getInt32(off, little) : view.getUint32(off, little);
    return (t === 5 ? v === 0x7fffffff : v === INVALID[4]) ? null : v;
  }
  return null;
}

export function parseFIT(buffer) {
  const view = new DataView(buffer);
  if (buffer.byteLength < 14) throw new Error('Fichier FIT trop court.');
  const headerSize = view.getUint8(0);
  const dataSize = view.getUint32(4, true);
  const sig = String.fromCharCode(view.getUint8(8), view.getUint8(9), view.getUint8(10), view.getUint8(11));
  if (sig !== '.FIT') throw new Error("Ce n'est pas un fichier FIT.");
  const end = Math.min(buffer.byteLength, headerSize + dataSize);
  const defs = {};
  const raw = [];
  const hr = [];
  let session = {};
  let lastTs = 0;
  let off = headerSize;

  while (off < end) {
    const h = view.getUint8(off++);
    if (h & 0x80) {
      // En-tête de temps compressé.
      const local = (h >> 5) & 0x3;
      const offset = h & 0x1f;
      let ts = (lastTs & ~0x1f) + offset;
      if (offset < (lastTs & 0x1f)) ts += 0x20;
      lastTs = ts;
      off = readData(local, { 253: ts });
      continue;
    }
    if (h & 0x40) {
      const local = h & 0x0f;
      const hasDev = h & 0x20;
      const little = view.getUint8(off + 1) === 0;
      const global = view.getUint16(off + 2, little);
      const n = view.getUint8(off + 4);
      off += 5;
      const fields = [];
      for (let i = 0; i < n; i++) {
        fields.push({ num: view.getUint8(off), size: view.getUint8(off + 1), base: view.getUint8(off + 2) });
        off += 3;
      }
      let devSize = 0;
      if (hasDev) {
        const nd = view.getUint8(off++);
        for (let i = 0; i < nd; i++) { devSize += view.getUint8(off + 1); off += 3; }
      }
      defs[local] = { global, little, fields, devSize };
      continue;
    }
    off = readData(h & 0x0f, {});
  }

  function readData(local, preset) {
    const d = defs[local];
    if (!d) throw new Error('Fichier FIT illisible (définition manquante).');
    const v = { ...preset };
    for (const f of d.fields) {
      v[f.num] = readValue(view, off, f.size, f.base, d.little);
      off += f.size;
    }
    off += d.devSize;
    if (v[253] != null) lastTs = v[253];
    if (d.global === 20) {
      const lat = v[0] != null ? (v[0] * 180) / 2 ** 31 : NaN;
      const lon = v[1] != null ? (v[1] * 180) / 2 ** 31 : NaN;
      const alt = v[78] != null ? v[78] / 5 - 500 : v[2] != null ? v[2] / 5 - 500 : null;
      if (v[3] != null) hr.push(v[3]);
      raw.push({ lat, lon, ele: alt, dist: v[5] != null ? v[5] / 100 : null, time: v[253] != null ? (v[253] + FIT_EPOCH) * 1000 : null, hr: v[3] ?? null });
    } else if (d.global === 18) {
      session = v;
    }
    return off;
  }

  const f = finish(raw);
  if (!f) throw new Error('Pas de trace GPS dans ce fichier FIT (activité en salle ?).');
  if (session[2] != null) f.start = (session[2] + FIT_EPOCH) * 1000;
  const sport = session[5];
  return summarize(f, {
    seconds: session[8] != null ? session[8] / 1000 : session[7] != null ? session[7] / 1000 : undefined,
    meters: session[9] != null ? session[9] / 100 : undefined,
    avgHr: session[16] ?? undefined,
    ascent: session[22] ?? undefined,
    hr,
    sport: sport == null || sport === 1 || sport === 0 ? 'course' : 'autre',
  });
}

// Lit un fichier choisi par l'utilisateur.
export async function parseActivityFile(file) {
  const name = (file.name || '').toLowerCase();
  if (name.endsWith('.fit')) return parseFIT(await file.arrayBuffer());
  const text = await file.text();
  if (name.endsWith('.tcx') || text.includes('<TrainingCenterDatabase')) return parseTCX(text);
  if (name.endsWith('.gpx') || text.includes('<gpx')) return parseGPX(text);
  throw new Error('Format non reconnu : choisis un fichier .gpx, .tcx ou .fit.');
}

// Temps de passage à chaque kilomètre (en secondes, cumulés).
export function splits(points) {
  const out = [];
  let next = 1000;
  for (let i = 1; i < (points || []).length; i++) {
    const [, , , t, d] = points[i];
    const [, , , t0, d0] = points[i - 1];
    if (t == null || t0 == null) return [];
    while (d >= next) {
      const k = d === d0 ? 0 : (next - d0) / (d - d0);
      out.push(Math.round(t0 + (t - t0) * k));
      next += 1000;
    }
  }
  return out;
}
