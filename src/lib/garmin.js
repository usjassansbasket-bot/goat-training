// Import du fichier CSV « Activités » exporté depuis Garmin Connect (en français ou en anglais).
import { findSameDay } from './sessions.js';

export function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const src = text.replace(/^﻿/, '');
  // Séparateur : celui qui apparaît le plus dans la première ligne (« , » en anglais, souvent « ; » en français).
  const first = src.split(/\r?\n/, 1)[0];
  const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f.trim() !== ''));
}

const COLUMNS = {
  type: ["type d'activité", 'activity type'],
  date: ['date'],
  title: ['titre', 'title'],
  distance: ['distance'],
  time: ['durée', 'time', 'temps'],
  ascent: ['ascension totale', 'total ascent', 'gain d\'altitude'],
  avgHr: ['fréquence cardiaque moyenne', 'avg hr', 'fc moyenne'],
  maxHr: ['fréquence cardiaque maximale', 'max hr', 'fc maximale'],
  te: ['te aérobie', 'aerobic te', 'training effect aérobie'],
  rpe: ['effort perçu', 'perceived exertion'],
};

export function detectLanguage(headers) {
  const h = headers.map((x) => x.trim().toLowerCase());
  return h.includes("type d'activité") || h.includes('titre') || h.includes('durée') ? 'fr' : 'en';
}

function mapHeaders(headers) {
  const h = headers.map((x) => x.trim().toLowerCase());
  const idx = {};
  for (const [key, names] of Object.entries(COLUMNS)) {
    idx[key] = h.findIndex((x) => names.includes(x));
  }
  return idx;
}

// Nombre selon la langue du fichier : en anglais « 1,050 » = 1050 ; en français « 1 050 » = 1050 et « 10,5 » = 10.5.
export function parseNumber(raw, lang) {
  if (raw == null) return null;
  let s = String(raw).trim().replace(/[\s  ]/g, '');
  if (s === '' || s === '--') return null;
  if (lang === 'en') s = s.replace(/,/g, '');
  else s = s.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

// « 01:02:03 », « 45:10 » ou « 00:45:10.3 » -> minutes
export function parseDuration(raw) {
  if (!raw) return null;
  const parts = String(raw).trim().split(':').map((p) => Number(p.replace(',', '.')));
  if (parts.some((p) => !Number.isFinite(p))) return null;
  let sec = 0;
  for (const p of parts) sec = sec * 60 + p;
  if (parts.length === 1) sec *= 60;
  return Math.round((sec / 60) * 10) / 10;
}

// Classe l'activité Garmin. Les exclusions passent en premier :
// « Track Cycling » / « Vélo sur piste » contient « piste » mais c'est du vélo.
const EXCLUDE = ['cycling', 'vélo', 'velo', 'bike', 'biking', 'swim', 'natation', 'nage', 'vtt'];
const RUN = ['running', 'course', 'trail', 'treadmill', 'tapis', 'piste', 'track', 'run'];
const BASKET = ['basketball', 'basket'];
const MUSCU = ['strength', 'musculation', 'renforcement', 'fitness'];

export function classifyType(type) {
  const t = (type || '').toLowerCase();
  if (EXCLUDE.some((w) => t.includes(w))) return null;
  if (BASKET.some((w) => t.includes(w))) return 'basket';
  if (MUSCU.some((w) => t.includes(w))) return 'muscu';
  if (RUN.some((w) => t.includes(w))) return 'course';
  return null;
}

function guessSubtype(sport, title, minutes) {
  const t = (title || '').toLowerCase();
  if (sport === 'course') {
    if (/(fraction|interval|vma|seuil|split|piste|track)/.test(t)) return 'fractionne';
    if (/(côte|cote|hill)/.test(t)) return 'cotes';
    if (minutes >= 90) return 'sortie_longue';
    return 'footing';
  }
  if (sport === 'basket') return /match|game/.test(t) ? 'match' : 'entrainement';
  return 'seance';
}

// Effort 1-10 : effort perçu Garmin s'il existe, sinon Training Effect aérobie, sinon FC.
export function estimateEffort({ rpe, te, avgHr, maxHr }, sport, subtype) {
  if (rpe > 0) return Math.max(1, Math.min(10, Math.round(rpe > 10 ? rpe / 10 : rpe)));
  if (te > 0) return Math.max(1, Math.min(10, Math.round(te * 2)));
  if (avgHr > 0) {
    const ref = maxHr > avgHr ? Math.max(maxHr, 185) : 190;
    const pct = avgHr / ref;
    return Math.max(1, Math.min(10, Math.round((pct - 0.5) * 20)));
  }
  if (subtype === 'fractionne' || subtype === 'match' || subtype === 'cotes') return 7;
  if (subtype === 'sortie_longue') return 6;
  return 5;
}

export function garminKey(s) {
  return `${s.date_time}|${s.sport}|${Math.round(s.duration_min)}`;
}

// Transforme le texte CSV en séances. Renvoie { sessions, ignored, errors }.
export function parseGarmin(text) {
  const rows = parseCSV(text);
  if (rows.length < 2) return { sessions: [], ignored: [], errors: ['Fichier vide ou illisible.'] };
  const [headers, ...data] = rows;
  const lang = detectLanguage(headers);
  const idx = mapHeaders(headers);
  if (idx.type < 0 || idx.date < 0 || idx.time < 0) {
    return { sessions: [], ignored: [], errors: ["Ce n'est pas un export d'activités Garmin (colonnes Type, Date ou Durée introuvables)."] };
  }
  const col = (r, k) => (idx[k] >= 0 ? r[idx[k]] : undefined);
  const sessions = [];
  const ignored = [];
  const errors = [];
  data.forEach((r, i) => {
    const type = col(r, 'type');
    const sport = classifyType(type);
    if (!sport) {
      ignored.push({ line: i + 2, type });
      return;
    }
    const dateTime = (col(r, 'date') || '').trim();
    const date = dateTime.slice(0, 10);
    const duration = parseDuration(col(r, 'time'));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !duration) {
      errors.push(`Ligne ${i + 2} : date ou durée illisible.`);
      return;
    }
    const title = col(r, 'title') || '';
    const subtype = guessSubtype(sport, title, duration);
    const distance = sport === 'course' ? parseNumber(col(r, 'distance'), lang) : null;
    const s = {
      sport,
      subtype,
      date,
      date_time: dateTime,
      duration_min: duration,
      distance_km: distance,
      elevation_m: sport === 'course' ? parseNumber(col(r, 'ascent'), lang) : null,
      effort: estimateEffort(
        {
          rpe: parseNumber(col(r, 'rpe'), lang),
          te: parseNumber(col(r, 'te'), lang),
          avgHr: parseNumber(col(r, 'avgHr'), lang),
          maxHr: parseNumber(col(r, 'maxHr'), lang),
        },
        sport,
        subtype,
      ),
      note: title,
      source: 'garmin',
      exercises: sport === 'muscu' ? [] : undefined,
    };
    s.garmin_key = garminKey(s);
    sessions.push(s);
  });
  return { sessions, ignored, errors };
}

// Prépare l'aperçu : marque les doublons exacts (déjà importés) et les doublons possibles
// (séance notée à la main le même jour pour le même sport).
export function previewImport(parsed, existing) {
  const keys = new Set(existing.filter((s) => s.garmin_key).map((s) => s.garmin_key));
  const manual = existing.filter((s) => s.source !== 'garmin');
  const seen = new Set();
  return parsed.map((s) => {
    if (keys.has(s.garmin_key) || seen.has(s.garmin_key)) return { session: s, status: 'deja_importee', include: false };
    seen.add(s.garmin_key);
    const same = findSameDay(manual, s);
    if (same.length) return { session: s, status: 'doublon_possible', include: false, conflicts: same };
    return { session: s, status: 'nouvelle', include: true };
  });
}
