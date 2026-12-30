// Charge d'entraînement = durée (min) × effort ressenti (1-10).
import { addDays, startOfWeek, addMonths, startOfMonth, diffDays, formatShort, formatMonth, formatDay } from './dates.js';

// Sans effort noté, on prend celui estimé depuis la fréquence cardiaque (Strava, montre).
export function sessionLoad(s) {
  return Math.round((Number(s.duration_min) || 0) * (Number(s.effort) || Number(s.effort_hr) || 0));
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

// Forme : charge des 7 derniers jours comparée à la référence (plan visé, sinon habitude : voir target.js).
// < 80 % : semaine allégée ; 80–130 % : équilibrée ; > 130 % : forte hausse.
const FORM_LABEL = {
  plan: { allegee: 'En dessous du plan', equilibree: 'Dans ton plan', hausse: 'Au-dessus du plan' },
  autre: { allegee: 'Semaine allégée', equilibree: 'Charge équilibrée', hausse: 'Forte hausse' },
};
export function formRatio(sessions, today, target = null) {
  const sum = (from, to) =>
    sessions.filter((s) => s.date >= from && s.date <= to).reduce((a, s) => a + sessionLoad(s), 0);
  const acute = sum(addDays(today, -6), today);
  const ref = target ? target.load || 0 : sum(addDays(today, -34), addDays(today, -7)) / 4;
  if (ref <= 0) return { acute, chronic: 0, ratio: null, zone: 'inconnue', label: 'Pas assez de recul', of: '' };
  const ratio = acute / ref;
  const zone = ratio < 0.8 ? 'allegee' : ratio <= 1.3 ? 'equilibree' : 'hausse';
  const isPlan = target?.source === 'plan' || target?.source === 'plan_a_venir';
  return { acute, chronic: Math.round(ref), ratio, zone, label: FORM_LABEL[isPlan ? 'plan' : 'autre'][zone], of: isPlan ? 'de ton plan' : 'de ta semaine normale' };
}
