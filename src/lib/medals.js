// Médailles et récap du mois.
import { startOfWeek, addDays, startOfMonth, addMonths, formatDay } from './dates.js';
import { SPORTS } from './sessions.js';
import { sessionLoad } from './load.js';
import { shoeKm } from './gear.js';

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

export const MEDALS = [
  { id: '5k', short: '5K', name: 'Premier 5 km', desc: 'Une sortie de 5 km ou plus.', test: (ss) => byDate(ss).find((s) => runs(s) && s.distance_km >= 5)?.date },
  { id: '10k', short: '10K', name: 'Premier 10 km', desc: 'Une sortie de 10 km ou plus.', test: (ss) => byDate(ss).find((s) => runs(s) && s.distance_km >= 10)?.date },
  { id: 'semi', short: '21K', name: 'Semi-marathon', desc: '21,1 km d\'un coup.', test: (ss) => byDate(ss).find((s) => runs(s) && s.distance_km >= 21.1)?.date },
  { id: 'marathon', short: '42K', name: 'Marathonien', desc: '42,2 km d\'un coup.', test: (ss) => byDate(ss).find((s) => runs(s) && s.distance_km >= 42.2)?.date },
  { id: 'd1000', short: 'D+', name: 'Grimpeur', desc: '1 000 m de dénivelé dans une sortie.', test: (ss) => byDate(ss).find((s) => runs(s) && s.elevation_m >= 1000)?.date },
  { id: 'serie4', short: '4 sem', name: 'Régulier', desc: '4 semaines d\'affilée avec au moins une séance.', test: (ss) => streakDate(ss, 4) },
  { id: 'serie12', short: '12 sem', name: 'Inarrêtable', desc: '12 semaines d\'affilée.', test: (ss) => streakDate(ss, 12) },
  { id: 'km100', short: '100', name: '100 km', desc: '100 km de course au total.', test: (ss) => firstWhen(ss, (a, s) => runs(s) && (a.k = (a.k || 0) + (s.distance_km || 0)) >= 100) },
  { id: 'km500', short: '500', name: '500 km', desc: '500 km de course au total.', test: (ss) => firstWhen(ss, (a, s) => runs(s) && (a.k = (a.k || 0) + (s.distance_km || 0)) >= 500) },
  { id: 'km1000', short: '1000', name: '1 000 km', desc: '1 000 km de course au total.', test: (ss) => firstWhen(ss, (a, s) => runs(s) && (a.k = (a.k || 0) + (s.distance_km || 0)) >= 1000) },
  { id: 'renfo10', short: 'R10', name: 'Gainé', desc: '10 séances de renfo.', test: (ss) => firstWhen(ss, (a, s) => s.sport === 'muscu' && (a.n = (a.n || 0) + 1) >= 10) },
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
  { id: 'seances50', short: '50', name: '50 séances', desc: '50 séances notées, tous sports.', test: (ss) => (ss.length >= 50 ? byDate(ss)[49].date : null) },
  { id: 'shoe100', short: '👟', name: 'Chaussure rodée', desc: '100 km avec la même paire.', test: (ss, gear) => {
    const shoes = gear?.shoes || [];
    return shoes.some((sh) => shoeKm(sh, ss) >= 100) ? byDate(ss).filter((s) => s.shoe_id).pop()?.date || null : null;
  } },
];

export function earnedMedals(sessions, gear) {
  return MEDALS.map((m) => ({ ...m, date: m.test(sessions, gear) || null }));
}

// ---------- Récap du mois ----------

const MOIS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const monthName = (iso) => MOIS_LONG[Number(iso.slice(5, 7)) - 1];
const JOURS_LONG = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

function inMonth(sessions, m) {
  const end = addMonths(m, 1);
  return sessions.filter((s) => s.date >= m && s.date < end);
}

export function monthRecap(sessions, anyDay, gear) {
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
  };
}
