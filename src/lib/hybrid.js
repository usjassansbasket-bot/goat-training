// Athlète hybride : créneaux fixes des autres sports, semaine unifiée (course, renfo, basket, autre),
// équilibre de la charge et règles expliquées en une ligne.
import { eventsBetween, dayInfo, applyFixed, clashWith, toMin, timeLabel, plansBetween } from './planning.js';
import { addDays, startOfWeek, diffDays } from './dates.js';
import { programStatus, WORKOUT_TYPES } from './program.js';
import { sessionLoad } from './load.js';
import { SPORTS } from './sessions.js';
import { DAYS_LONG } from './profile.js';

export const KIND_LABELS = { course: 'Course', muscu: 'Renfo', basket: 'Basket', autre: 'Autre sport' };
export const KIND_ORDER = ['course', 'muscu', 'basket', 'autre'];

// Durée et effort par défaut d'un créneau fixe.
export const FIXED_DEFAULTS = {
  basket: { entrainement: { duration: 90, effort: 6 }, match: { duration: 80, effort: 8 } },
  autre: { seance: { duration: 60, effort: 5 } },
};

const QUALITY = new Set(['fractionne', 'seuil', 'cotes']);
const dayName = (d) => DAYS_LONG[d].toLowerCase();
const listDays = (ds) => {
  const n = [...new Set(ds)].sort((a, b) => a - b).map(dayName);
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} et ${n[n.length - 1]}` : n[0] || '';
};

export const otherSportName = (a) => String(a?.autres?.sports || '').trim() || 'Autre sport';

// Créneaux fixes de la semaine type : [{ day, sport, subtype, duration, effort, hard, label }].
export function fixedWeekly(a = {}) {
  const f = a.fixes || {};
  const sports = a.sports || [];
  const out = [];
  if (sports.includes('basket')) {
    const match = f.basket?.match;
    for (const d of f.basket?.train || []) {
      if (d === match) continue;
      out.push({ day: d, sport: 'basket', subtype: 'entrainement', ...FIXED_DEFAULTS.basket.entrainement, hard: true, label: 'Basket · entraînement' });
    }
    if (match != null && match !== '') out.push({ day: Number(match), sport: 'basket', subtype: 'match', ...FIXED_DEFAULTS.basket.match, hard: true, label: 'Basket · match' });
  }
  if (sports.includes('autre')) {
    const dur = Number(f.autre?.duration) || FIXED_DEFAULTS.autre.seance.duration;
    for (const d of f.autre?.train || []) {
      out.push({ day: d, sport: 'autre', subtype: 'seance', duration: dur, effort: FIXED_DEFAULTS.autre.seance.effort, hard: false, label: otherSportName(a) });
    }
  }
  return out.sort((x, y) => x.day - y.day);
}

// Occurrences datées entre from et to (inclus).
export function fixedBetween(a, from, to) {
  const weekly = fixedWeekly(a);
  if (!weekly.length) return [];
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const dow = diffDays(startOfWeek(d), d);
    for (const f of weekly) if (f.day === dow) out.push({ ...f, date: d, id: `f-${d}-${f.sport}-${f.subtype}` });
  }
  return out;
}

// Contraintes pour le générateur de programme.
export function fixedConstraints(a = {}) {
  const weekly = fixedWeekly(a);
  const fixedDays = [...new Set(weekly.map((f) => f.day))];
  const hardDays = [...new Set(weekly.filter((f) => f.hard).map((f) => f.day))];
  const matchDays = [...new Set(weekly.filter((f) => f.subtype === 'match').map((f) => f.day))];
  // Pas de qualité le lendemain d'un créneau dur, ni la veille d'un match.
  const noQuality = new Set([...hardDays.map((d) => (d + 1) % 7), ...matchDays.map((d) => (d + 6) % 7), ...hardDays]);
  // Pas de renfo le jour ou la veille d'un match.
  const noRenfo = new Set([...matchDays, ...matchDays.map((d) => (d + 6) % 7)]);
  return { weekly, fixedDays, hardDays, matchDays, noQuality, noRenfo };
}

// Règles appliquées par le générateur, en une ligne chacune.
export function programRules(a, { long, qualityDropped, longAfterMatch }) {
  const { weekly, hardDays, matchDays } = fixedConstraints(a);
  if (!weekly.length) return [];
  const rules = [];
  const byLabel = {};
  for (const f of weekly) (byLabel[f.label] ||= []).push(f.day);
  for (const [label, ds] of Object.entries(byLabel)) rules.push({ kind: weekly.find((f) => f.label === label).sport, text: `${label} ${listDays(ds)} : pas de course ces jours-là.` });
  if (hardDays.length) rules.push({ kind: 'course', text: 'Pas de fractionné le lendemain d\'un basket, ni la veille d\'un match.' });
  if (qualityDropped) rules.push({ kind: 'course', text: 'Le basket travaille déjà l\'intensité : une seule séance de qualité en course par semaine.' });
  if (longAfterMatch) rules.push({ kind: 'course', text: `Sortie longue le ${dayName(long)}, lendemain du match : en endurance tranquille.` });
  if (matchDays.length) rules.push({ kind: 'muscu', text: 'Pas de renfo le jour ni la veille d\'un match.' });
  return rules;
}

// Semaine unifiée : 7 jours, chacun avec ses éléments prévus (programme, créneaux fixes) et notés (séances libres).
export function weekDays({ program, profile, sessions, monday, today, planning = null }) {
  const end = addDays(monday, 6);
  const status = program ? programStatus(program, sessions, today) : null;
  const used = new Set();
  const inWeek = sessions.filter((s) => s.date >= monday && s.date <= end);
  const events = eventsBetween(planning, monday, end);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    return { date, dow: i, items: [], events: events.filter((e) => e.date === date), ...dayInfo(planning, date) };
  });
  const at = (date) => days[diffDays(monday, date)];
  const sessionTime = (s) => s?.time || (s?.start_iso && /T\d\d:\d\d/.test(s.start_iso) ? s.start_iso.slice(11, 16) : null);

  for (const w of status?.items || []) {
    if (w.date < monday || w.date > end || w.state === 'sautee') continue;
    if (w.session) used.add(w.session.id);
    const kind = w.subtype === 'renfo' ? 'muscu' : w.subtype === 'rando' ? 'autre' : 'course';
    at(w.date).items.push({
      key: w.id, kind, source: 'programme', date: w.date, workout: w, session: w.session, state: w.state, time: w.time || sessionTime(w.session),
      title: WORKOUT_TYPES[w.subtype] || w.subtype, subtype: w.subtype, duration: w.duration_min || 0, effort: w.effort || 5, details: w.details,
      isQuality: QUALITY.has(w.subtype), isLong: w.subtype === 'sortie_longue', isRace: w.subtype === 'competition',
    });
  }
  // Créneaux fixes : on regarde aussi les semaines voisines, au cas où l'un d'eux a été déplacé dans celle-ci.
  const fixed = applyFixed(fixedBetween(profile?.answers, addDays(monday, -7), addDays(end, 7)), planning).filter((f) => f.date >= monday && f.date <= end);
  for (const f of fixed) {
    const s = inWeek.find((x) => x.sport === f.sport && x.date === f.date && !used.has(x.id));
    if (s) used.add(s.id);
    at(f.date).items.push({
      key: f.id, kind: f.sport, source: 'fixe', date: f.date, fixed: f, session: s || null, time: f.time || sessionTime(s), moved: f.moved,
      state: s ? 'faite' : f.date < today ? 'manquee' : f.date === today ? 'aujourdhui' : 'a_venir',
      title: f.label, subtype: f.subtype, duration: f.duration, effort: f.effort, isHard: f.hard, isMatch: f.subtype === 'match',
    });
  }
  // Séances à prévoir ajoutées à la main.
  for (const pl of plansBetween(planning, monday, end)) {
    const s = inWeek.find((x) => x.plan_id === pl.id && !used.has(x.id));
    if (s) used.add(s.id);
    const sub = SPORTS[pl.sport]?.subtypes[pl.subtype];
    at(pl.date).items.push({
      key: `p-${pl.id}`, kind: pl.sport, source: 'prevu', date: pl.date, plan: pl, session: s || null, time: pl.time || sessionTime(s),
      state: s ? 'faite' : pl.date < today ? 'manquee' : pl.date === today ? 'aujourdhui' : 'a_venir',
      title: pl.sport === 'muscu' ? 'Renfo' : pl.sport === 'course' ? sub || 'Course' : `${SPORTS[pl.sport]?.label || pl.sport}${sub && pl.sport !== 'autre' ? ` · ${sub}` : ''}`,
      subtype: pl.subtype, duration: Number(pl.duration) || 0, effort: pl.effort || 5, details: pl.details,
      isQuality: QUALITY.has(pl.subtype), isLong: pl.subtype === 'sortie_longue', isRace: pl.subtype === 'competition', isMatch: pl.subtype === 'match', isHard: pl.sport === 'basket',
    });
  }
  for (const s of inWeek) {
    if (used.has(s.id)) continue;
    at(s.date).items.push({
      key: `s-${s.id}`, kind: s.sport, source: 'libre', date: s.date, session: s, state: 'faite', time: sessionTime(s),
      title: s.sport === 'muscu' ? 'Renfo' : `${SPORTS[s.sport]?.label || s.sport}${s.sport !== 'autre' ? ` · ${SPORTS[s.sport]?.subtypes[s.subtype] || ''}` : ''}`,
      subtype: s.subtype, duration: Number(s.duration_min) || 0, effort: Number(s.effort) || 5,
      isQuality: QUALITY.has(s.subtype), isMatch: s.subtype === 'match', isHard: s.sport === 'basket',
    });
  }
  // Ordre du jour : heure d'abord, puis créneaux fixes, programme, séances libres.
  const rank = { fixe: 0, programme: 1, prevu: 2, libre: 3 };
  for (const d of days) d.items.sort((x, y) => (toMin(x.time) ?? 9999) - (toMin(y.time) ?? 9999) || rank[x.source] - rank[y.source]);
  return days;
}

// Charge par sport sur la semaine : séance notée si elle existe, sinon prévue.
export function balance(days) {
  const out = { course: 0, muscu: 0, basket: 0, autre: 0 };
  for (const d of days) for (const it of d.items) {
    if (it.isRace && !it.session) continue;
    const l = it.session ? sessionLoad(it.session) : Math.round(it.duration * it.effort);
    out[it.kind] = (out[it.kind] || 0) + l;
  }
  const total = Object.values(out).reduce((a, b) => a + b, 0);
  return { ...out, total };
}

// Alertes de la semaine telle qu'elle est (après déplacements ou séances libres).
export function weekWarnings(days) {
  const warn = [];
  const has = (d, f) => d && d.items.some(f);
  days.forEach((d, i) => {
    const hard = d.items.find((x) => x.state !== 'faite' && (x.isQuality || x.isLong || x.isHard));
    if (d.status === 'indispo' && d.items.some((x) => x.state !== 'faite' && x.source !== 'libre')) warn.push({ kind: 'course', text: `${dayName(d.dow)} : tu n'es pas dispo, déplace ${d.items.length > 1 ? 'les séances' : 'la séance'} de ce jour.` });
    else if (d.status === 'charge' && hard) warn.push({ kind: 'course', text: `${hard.title} le ${dayName(d.dow)}, journée chargée : déplace-la ou fais-la tranquille.` });
    for (const it of d.items) {
      const c = it.state !== 'faite' ? clashWith(it, d.events) : null;
      if (c) warn.push({ kind: it.kind, text: `${it.title} à ${timeLabel(it.time)} tombe pendant « ${c.title} » le ${dayName(d.dow)}.` });
    }
    const next = days[i + 1];
    if (has(d, (x) => x.isHard) && has(next, (x) => x.isQuality && x.state !== 'faite')) {
      warn.push({ kind: 'course', text: `${next.items.find((x) => x.isQuality).title} le ${dayName(next.dow)}, lendemain de basket : vas-y au ressenti, ou décale-le.` });
    }
    if (has(next, (x) => x.isMatch) && has(d, (x) => x.isQuality && x.state !== 'faite')) {
      warn.push({ kind: 'basket', text: `Séance dure la veille du match (${dayName(d.dow)}) : garde des jambes pour le ${dayName(next.dow)}.` });
    }
    if (has(d, (x) => x.isMatch) && has(d, (x) => x.kind === 'muscu' && x.state !== 'faite')) {
      warn.push({ kind: 'muscu', text: `Renfo le jour du match (${dayName(d.dow)}) : fais la version courte, ou décale-le.` });
    }
  });
  if (days.every((d) => d.items.some((x) => !x.isRace))) warn.push({ kind: 'course', text: 'Aucun jour de repos cette semaine : garde-en au moins un.' });
  return warn;
}
