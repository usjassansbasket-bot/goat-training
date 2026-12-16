// Charge d'entraînement = durée (min) × effort ressenti (1-10).
import { addDays, startOfWeek, addMonths, startOfMonth, diffDays, formatShort, formatMonth, formatDay } from './dates.js';

export function sessionLoad(s) {
  return Math.round((Number(s.duration_min) || 0) * (Number(s.effort) || 0));
}

function bucket(sessions, keyFn, keys) {
  const map = new Map(keys.map((k) => [k, { load: 0, count: 0, bySport: {} }]));
  for (const s of sessions) {
    const k = keyFn(s.date);
    const b = map.get(k);
    if (!b) continue;
    const l = sessionLoad(s);
    b.load += l;
    b.count += 1;
    b.bySport[s.sport] = (b.bySport[s.sport] || 0) + l;
  }
  return keys.map((k) => ({ key: k, ...map.get(k) }));
}

// 14 derniers jours.
export function loadByDay(sessions, today, days = 14) {
  const keys = Array.from({ length: days }, (_, i) => addDays(today, i - days + 1));
  return bucket(sessions, (d) => d, keys).map((b) => ({ ...b, label: formatShort(b.key), title: formatDay(b.key) }));
}

// 12 dernières semaines.
export function loadByWeek(sessions, today, weeks = 12) {
  const cur = startOfWeek(today);
  const keys = Array.from({ length: weeks }, (_, i) => addDays(cur, (i - weeks + 1) * 7));
  return bucket(sessions, startOfWeek, keys).map((b) => ({ ...b, label: formatShort(b.key), title: `Semaine du ${formatShort(b.key)}` }));
}

// 12 derniers mois.
export function loadByMonth(sessions, today, months = 12) {
  const cur = startOfMonth(today);
  const keys = Array.from({ length: months }, (_, i) => addMonths(cur, i - months + 1));
  return bucket(sessions, startOfMonth, keys).map((b) => ({ ...b, label: formatMonth(b.key), title: formatMonth(b.key) }));
}

// Préparation d'une course : de 12 semaines avant aujourd'hui jusqu'à la semaine de la course,
// fenêtre bornée entre 16 et 52 semaines.
export function prepWindow(today, raceDate) {
  const start = addDays(startOfWeek(today), -12 * 7);
  const raceWeek = startOfWeek(raceDate);
  let weeks = Math.floor(diffDays(start, raceWeek) / 7) + 1;
  weeks = Math.max(16, Math.min(52, weeks));
  return { start, weeks };
}

export function loadForRace(sessions, today, raceDate) {
  const { start, weeks } = prepWindow(today, raceDate);
  const keys = Array.from({ length: weeks }, (_, i) => addDays(start, i * 7));
  const raceWeek = startOfWeek(raceDate);
  const curWeek = startOfWeek(today);
  return bucket(sessions, startOfWeek, keys).map((b) => ({
    ...b,
    label: formatShort(b.key),
    title: `Semaine du ${formatShort(b.key)}`,
    isRace: b.key === raceWeek,
    isFuture: b.key > curWeek,
    isCurrent: b.key === curWeek,
  }));
}
