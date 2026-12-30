// Référence de charge : à quoi comparer les 7 derniers jours.
// Priorité au plan visé ; sinon à l'habitude (vraies semaines écoulées, pas 4 semaines à moitié vides) ;
// et toujours au moins la « semaine normale » que l'athlète a réglée.
import { addDays, diffDays, startOfWeek } from './dates.js';
import { weekDays } from './hybrid.js';
import { sessionLoad } from './load.js';

const VOLUME_KM = { '0-10': 8, '10-25': 18, '25-50': 37, '50+': 55 };
const EASY_LOAD = 4.5; // effort moyen d'une minute de course
const minutes = (s) => Number(s.duration_min) || 0;

// Séances prévues entre deux dates, tous sports, hors séances libres.
function plannedBetween({ program, profile, planning }, from, to) {
  const out = [];
  for (let monday = startOfWeek(from); monday <= to; monday = addDays(monday, 7)) {
    for (const d of weekDays({ program, profile, sessions: [], monday, today: to, planning })) {
      if (d.date >= from && d.date <= to) out.push(...d.items);
    }
  }
  return out;
}
const sumRun = (items) => items.filter((x) => x.kind === 'course').reduce((a, x) => a + x.duration, 0);
const sumLoad = (items) => items.reduce((a, x) => a + x.duration * (x.effort || 5), 0);

// Allure moyenne récente (min/km), pour passer des kilomètres aux minutes.
export function usualPace(sessions, today) {
  const runs = sessions.filter((s) => s.sport === 'course' && s.date > addDays(today, -60) && s.date <= today && Number(s.distance_km) > 0 && minutes(s) > 0);
  const km = runs.reduce((a, s) => a + Number(s.distance_km), 0);
  return km > 5 ? Math.min(10, Math.max(3.5, runs.reduce((a, s) => a + minutes(s), 0) / km)) : 6.25;
}

/** Habitude : moyenne par semaine sur les 28 jours d'avant, en ne comptant que les jours depuis la première séance. */
export function habit(sessions, today) {
  const from = addDays(today, -34);
  const to = addDays(today, -7);
  const first = sessions.reduce((a, s) => (!a || s.date < a ? s.date : a), null);
  const span = !first || first > to ? 0 : first <= from ? 28 : diffDays(first, to) + 1;
  const weeks = Math.max(1, span / 7);
  const past = sessions.filter((s) => s.date >= from && s.date <= to);
  const runs = past.filter((s) => s.sport === 'course');
  const has = span >= 7;
  return {
    isShort: span < 28,
    run: has ? runs.reduce((a, s) => a + minutes(s), 0) / weeks : null,
    load: has ? past.reduce((a, s) => a + sessionLoad(s), 0) / weeks : null,
    otherLoad: has ? past.filter((s) => s.sport !== 'course').reduce((a, s) => a + sessionLoad(s), 0) / weeks : 0,
  };
}

/**
 * La référence des 7 derniers jours : { run (min), load, source, longest (min prévues), pace, isShort, baseKm }.
 * source : 'plan' | 'plan_a_venir' | 'reprise' (plan pas suivi) | 'base' | 'habitude' | null.
 * baseKm : « ma semaine normale », réglée par l'athlète.
 */
export function weekTarget({ sessions, today, program = null, profile = null, planning = null, baseKm = null }) {
  const from = addDays(today, -6);
  const h = habit(sessions, today);
  const pace = usualPace(sessions, today);
  const km = Number(baseKm) || (h.isShort ? VOLUME_KM[profile?.answers?.volume] : 0) || 0;
  const baseRun = km * pace;
  const run = Math.max(h.run || 0, baseRun);
  const load = Math.max(h.load || 0, baseRun ? h.otherLoad + baseRun * EASY_LOAD : 0);
  const common = { pace, isShort: h.isShort, baseKm: km, longest: 0 };
  const normal = { ...common, run: run || null, load: load || null, source: !run && !load ? null : baseRun > (h.run || 0) ? 'base' : 'habitude' };

  const start = program?.start || null;
  if (!start || !program.workouts?.length) return normal;
  const end = program.workouts.reduce((a, w) => (w.date > a ? w.date : a), start);
  const ctx = { program, profile, planning };
  // Un plan jamais suivi n'est pas une bonne référence : on ne reprend pas direct à son niveau.
  const isTrusted = (planRun) => h.isShort || Number(baseKm) > 0 || run >= planRun * 0.5;
  const pick = (planRun, planLoad, longest, source) => {
    if (!planRun && !planLoad) return normal;
    if (!isTrusted(planRun)) return { ...normal, run: run * 1.3 || null, load: load * 1.3 || null, source: 'reprise' };
    return { ...common, run: Math.max(planRun, run * 0.8) || null, load: Math.max(planLoad, load * 0.8) || null, longest, source };
  };

  if (start <= today && end >= from) {
    const a = start > from ? start : from;
    const b = end < today ? end : today;
    const items = plannedBetween(ctx, a, b);
    // Jours avant le début ou après la fin du plan : on complète avec la semaine normale.
    const rest = (7 - diffDays(a, b) - 1) / 7;
    const longest = Math.max(0, ...items.filter((x) => x.kind === 'course').map((x) => x.duration));
    return pick(sumRun(items) + run * rest, sumLoad(items) + load * rest, longest, 'plan');
  }
  if (start > today && diffDays(today, start) <= 14) {
    const items = plannedBetween(ctx, start, addDays(start, 6));
    const planRun = sumRun(items);
    if (planRun > run) return pick(planRun, Math.max(load, sumLoad(items)), Math.max(0, ...items.filter((x) => x.kind === 'course').map((x) => x.duration)), 'plan_a_venir');
  }
  return normal;
}

export const SOURCE_LABEL = {
  plan: 'ton plan', plan_a_venir: 'ta première semaine de plan', reprise: 'ce que tu fais vraiment en ce moment', base: 'ta semaine normale', habitude: 'ton habitude',
};
