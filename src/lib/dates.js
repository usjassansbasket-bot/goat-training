// Dates au format AAAA-MM-JJ, en heure locale.
const pad = (n) => String(n).padStart(2, '0');

export function toISODate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISODate(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function today() {
  return toISODate(new Date());
}

export function addDays(s, n) {
  const d = parseISODate(s);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

export function diffDays(a, b) {
  // b - a en jours
  return Math.round((parseISODate(b) - parseISODate(a)) / 86400000);
}

export function startOfWeek(s) {
  const d = parseISODate(s);
  const dow = (d.getDay() + 6) % 7; // lundi = 0
  d.setDate(d.getDate() - dow);
  return toISODate(d);
}

export function startOfMonth(s) {
  return s.slice(0, 8) + '01';
}

export function addMonths(s, n) {
  const d = parseISODate(startOfMonth(s));
  d.setMonth(d.getMonth() + n);
  return toISODate(d);
}

const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];

export function formatDay(s) {
  const d = parseISODate(s);
  return `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`;
}

export function formatShort(s) {
  const d = parseISODate(s);
  return `${d.getDate()} ${MOIS[d.getMonth()]}`;
}

export function formatMonth(s) {
  const d = parseISODate(s);
  return `${MOIS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
}

export function formatDuration(min) {
  const m = Math.round(min || 0);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${pad(r)}` : `${h} h`;
}
