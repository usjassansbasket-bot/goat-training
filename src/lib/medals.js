// Médailles et récap du mois.
import { startOfWeek, addDays, startOfMonth, addMonths, formatDay } from './dates.js';
import { SPORTS } from './sessions.js';
import { sessionLoad } from './load.js';
import { predictTime } from './profile.js';
import { programStatus } from './program.js';

const byDate = (sessions) => [...sessions].sort((a, b) => a.date.localeCompare(b.date));
const runs = (s) => s.sport === 'course';

// Date à laquelle une condition cumulative devient vraie, en parcourant les séances dans l'ordre.
function firstWhen(sessions, step) {
  const acc = {};
  for (const s of byDate(sessions)) if (step(acc, s)) return s.date;
  return null;
}

// Plus longue série de semaines consécutives avec au moins une séance ; date où elle atteint n.
function streakDate(sessions, n) {
  const weeks = [...new Set(sessions.map((s) => startOfWeek(s.date)))].sort();
  let run = 0;
  let prev = null;
  for (const w of weeks) {
    run = prev && addDays(prev, 7) === w ? run + 1 : 1;
    prev = w;
    if (run >= n) return byDate(sessions).find((s) => startOfWeek(s.date) === w)?.date || w;
  }
  return null;
}

const kmTotal = (n) => (ss) => firstWhen(ss, (a, s) => runs(s) && (a.k = (a.k || 0) + (Number(s.distance_km) || 0)) >= n);
const longest = (n) => (ss) => byDate(ss).find((s) => runs(s) && s.distance_km >= n)?.date || null;
const pace = (s) => (s.duration_min > 0 && s.distance_km > 0 ? (s.duration_min * 60) / s.distance_km : null);

// Semaines d'affilée où une condition est vraie au moins une fois.
function weeksInRow(sessions, n, keep = () => true) {
  return streakDate(sessions.filter(keep), n);
}

/**
 * 8 médailles. Trois ont des paliers (5 → 10 → 21 → 42 km…) : chaque palier
 * franchi fait tomber la médaille de nouveau.
 * test(sessions, ctx) renvoie la date d'obtention ; ctx = { gear, profile, program }.
 */
export const MEDALS = [
  { id: 'distance', name: 'Plus longue sortie', icon: 'KM', tiers: [
    { v: 5, short: '5K', label: '5 km' }, { v: 10, short: '10K', label: '10 km' }, { v: 21.1, short: '21K', label: 'semi' }, { v: 42.2, short: '42K', label: 'marathon' },
  ], tierTest: (t) => longest(t.v), desc: (t) => `Une sortie de ${t.label} ou plus.` },
  { id: 'cumul', name: 'Kilomètres cumulés', tiers: [
    { v: 100, short: '100', label: '100 km' }, { v: 500, short: '500', label: '500 km' }, { v: 1000, short: '1000', label: '1 000 km' }, { v: 2000, short: '2000', label: '2 000 km' },
  ], tierTest: (t) => kmTotal(t.v), desc: (t) => `${t.label} de course au total.` },
  { id: 'regulier', name: 'Régularité', tiers: [
    { v: 4, short: '4 sem', label: '4 semaines' }, { v: 12, short: '12 sem', label: '12 semaines' }, { v: 26, short: '6 mois', label: '6 mois' }, { v: 52, short: '1 an', label: '1 an' },
  ], tierTest: (t) => (ss) => weeksInRow(ss, t.v), desc: (t) => `${t.label} d'affilée avec au moins une séance.` },
  { id: 'record_parcours', short: 'PR', name: 'Record sur ton parcours', desc: 'Battre ton meilleur temps sur une boucle que tu as déjà courue.', test: (ss) => {
    const best = new Map();
    for (const s of byDate(ss)) {
      const p = runs(s) && s.route_id ? pace(s) : null;
      if (!p) continue;
      if (best.has(s.route_id) && p < best.get(s.route_id)) return s.date;
      best.set(s.route_id, Math.min(p, best.get(s.route_id) ?? Infinity));
    }
    return null;
  } },
  { id: 'mieux_que_prevu', short: 'CHRONO', name: 'Mieux que prévu', desc: 'Une course plus rapide que le temps prédit pour ton niveau.', test: (ss, ctx) => {
    const vdot = ctx?.profile?.paces?.vdot;
    if (!vdot) return null;
    return byDate(ss).find((s) => runs(s) && s.subtype === 'competition' && s.distance_km >= 3 && s.duration_min > 0
      && s.duration_min * 60 < predictTime(vdot, s.distance_km * 1000))?.date || null;
  } },
  { id: 'renfo4', short: 'R4', name: 'Renfo tenu', desc: '4 semaines d\'affilée avec au moins un renfo.', test: (ss) => weeksInRow(ss, 4, (s) => s.sport === 'muscu') },
  { id: 'semaine_parfaite', short: '100%', name: 'Semaine parfaite', desc: 'Toutes les séances d\'une semaine du programme, faites.', test: (ss, ctx) => {
    const program = ctx?.program;
    if (!program?.workouts?.length) return null;
    const today = ctx.today || new Date().toISOString().slice(0, 10);
    const weeks = new Map();
    for (const w of programStatus(program, ss, today).items) {
      if (w.subtype === 'competition' || w.state === 'sautee') continue;
      const k = startOfWeek(w.date);
      const e = weeks.get(k) || { all: 0, done: 0, last: null, end: addDays(k, 6) };
      e.all += 1;
      if (w.state === 'faite') { e.done += 1; e.last = !e.last || w.session.date > e.last ? w.session.date : e.last; }
      weeks.set(k, e);
    }
    const ok = [...weeks.values()].filter((e) => e.all >= 2 && e.done === e.all && e.end < today).map((e) => e.last).sort();
    return ok[0] || null;
  } },
  { id: 'hybride', short: 'MIX', name: 'Hybride', desc: 'Course, renfo et un autre sport dans la même semaine.', test: (ss) => {
    const weeks = new Map();
    for (const s of byDate(ss)) {
      const w = startOfWeek(s.date);
      const set = weeks.get(w) || new Set();
      set.add(s.sport === 'basket' || s.sport === 'autre' ? 'autre' : s.sport);
      weeks.set(w, set);
      if (set.has('course') && set.has('muscu') && set.has('autre')) return s.date;
    }
    return null;
  } },
];

/**
 * Une entrée par médaille, au palier atteint.
 * { id (avec palier : une nouvelle valeur = une nouvelle médaille à fêter), base, short, name, desc, date, level, levels, next }
 */
export function earnedMedals(sessions, ctx = {}) {
  return MEDALS.map((m) => {
    if (!m.tiers) {
      const date = m.test(sessions, ctx) || null;
      return { id: m.id, base: m.id, short: m.short, name: m.name, desc: m.desc, date, level: date ? 1 : 0, levels: 1, next: null };
    }
    const dates = m.tiers.map((t) => m.tierTest(t)(sessions, ctx) || null);
    let level = 0;
    while (level < m.tiers.length && dates[level]) level += 1;
    const cur = m.tiers[Math.max(0, level - 1)];
    const nxt = m.tiers[level] || null;
    return {
      id: level ? `${m.id}-${cur.short}` : m.id, base: m.id, short: cur.short,
      name: level ? `${m.name} : ${cur.label}` : m.name, desc: m.desc(level ? cur : m.tiers[0]),
      date: level ? dates[level - 1] : null, level, levels: m.tiers.length,
      next: nxt ? `Prochain palier : ${nxt.label}` : null,
    };
  });
}

// ---------- Récap du mois ----------

const MOIS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const monthName = (iso) => MOIS_LONG[Number(iso.slice(5, 7)) - 1];
const JOURS_LONG = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

function inMonth(sessions, m) {
  const end = addMonths(m, 1);
  return sessions.filter((s) => s.date >= m && s.date < end);
}

export function monthRecap(sessions, anyDay, gear, ctx = {}) {
  const m = startOfMonth(anyDay);
  const list = inMonth(sessions, m);
  const prev = inMonth(sessions, addMonths(m, -1));
  const km = (l) => Math.round(l.filter(runs).reduce((a, s) => a + (Number(s.distance_km) || 0), 0) * 10) / 10;
  const minutes = list.reduce((a, s) => a + (Number(s.duration_min) || 0), 0);
  const kinds = new Map();
  for (const s of list) {
    const label = s.sport === 'muscu' ? 'Renfo' : s.sport === 'course' ? SPORTS.course.subtypes[s.subtype] : SPORTS[s.sport]?.label;
    kinds.set(label, (kinds.get(label) || 0) + 1);
  }
  const fav = [...kinds.entries()].sort((a, b) => b[1] - a[1])[0] || null;
  const bravest = list.length ? list.reduce((a, b) => (sessionLoad(b) > sessionLoad(a) ? b : a)) : null;
  const longest = list.filter(runs).reduce((a, b) => (!a || b.distance_km > a.distance_km ? b : a), null);
  const shoeCount = new Map();
  for (const s of list) if (s.shoe_id) shoeCount.set(s.shoe_id, (shoeCount.get(s.shoe_id) || 0) + (Number(s.distance_km) || 0));
  const topShoe = [...shoeCount.entries()].sort((a, b) => b[1] - a[1])[0];
  const shoe = topShoe ? gear?.shoes?.find((x) => x.id === topShoe[0]) : null;
  const dows = new Map();
  for (const s of list) { const d = new Date(`${s.date}T12:00`).getDay(); dows.set(d, (dows.get(d) || 0) + 1); }
  const favDow = [...dows.entries()].sort((a, b) => b[1] - a[1])[0];
  const kmPrev = km(prev);
  // Meilleure semaine du mois (km de course, à défaut nombre de séances).
  const weeks = new Map();
  for (const s of list) {
    const w = startOfWeek(s.date);
    const e = weeks.get(w) || { start: w, km: 0, count: 0 };
    e.km += runs(s) ? Number(s.distance_km) || 0 : 0;
    e.count += 1;
    weeks.set(w, e);
  }
  const bestWeek = [...weeks.values()].sort((a, b) => b.km - a.km || b.count - a.count)[0] || null;
  if (bestWeek) bestWeek.km = Math.round(bestWeek.km * 10) / 10;
  const medals = (ctx.medals || []).filter((x) => x.date && x.date >= m && x.date < addMonths(m, 1));
  // Objectif du mois suivant : la course qui arrive, sinon un volume raisonnable (+10 % au plus, stable après un gros mois).
  const nextM = addMonths(m, 1);
  const race = (ctx.goals || []).filter((g) => g.date >= nextM && g.date < addMonths(nextM, 2)).sort((a, b) => a.date.localeCompare(b.date))[0];
  const kmNow = km(list);
  const change = kmPrev > 0 ? (kmNow - kmPrev) / kmPrev : 0;
  const kmTarget = kmNow > 0 ? Math.round((change > 0.2 ? kmNow : kmNow * 1.1) / 5) * 5 || 5 : null;
  const perWeek = Math.max(1, Math.round(list.length / 4.3));
  const nextGoal = {
    month: monthName(nextM),
    title: race ? `Préparer ${race.name}` : kmTarget ? `${kmTarget} km de course` : `${perWeek + 1} séances par semaine`,
    text: race
      ? `Rendez-vous le ${formatDay(race.date)} : les séances clés comptent plus que le volume.`
      : kmTarget
        ? `${change > 0.2 ? 'Tu as beaucoup augmenté : on stabilise avant de remonter.' : 'Environ 10 % de plus, pas davantage.'} Et ${perWeek} séance${perWeek > 1 ? 's' : ''} par semaine au moins.`
        : 'La régularité d\'abord : le reste suivra.',
  };
  return {
    month: m,
    name: monthName(m),
    count: list.length,
    km: km(list),
    kmPrev,
    kmChange: kmPrev > 0 ? Math.round(((km(list) - kmPrev) / kmPrev) * 100) : null,
    minutes,
    elevation: list.filter(runs).reduce((a, s) => a + (Number(s.elevation_m) || 0), 0),
    activeDays: new Set(list.map((s) => s.date)).size,
    favorite: fav ? { label: fav[0], count: fav[1] } : null,
    favoriteDay: favDow ? JOURS_LONG[favDow[0]] : null,
    bravest: bravest ? { session: bravest, load: sessionLoad(bravest), when: formatDay(bravest.date) } : null,
    longest,
    shoe: shoe ? { name: shoe.name, km: Math.round(topShoe[1] * 10) / 10 } : null,
    prevName: monthName(addMonths(m, -1)),
    bestWeek,
    medals,
    nextGoal,
  };
}
