import { diffDays } from './dates.js';

export const PRIORITIES = {
  A: { label: 'Priorité A', hint: 'Objectif principal' },
  B: { label: 'Priorité B', hint: 'Objectif secondaire' },
  C: { label: 'Priorité C', hint: 'Course de préparation' },
};

export const TERRAINS = { route: 'Route', trail: 'Trail' };

export function emptyGoal(date) {
  return { name: '', date, end_date: '', priority: 'A', terrain: '', distance_km: '', elevation_m: '', note: '' };
}

export function validateGoal(g) {
  const errors = {};
  if (!g.name?.trim()) errors.name = 'Donnez un nom à la course.';
  if (!g.date) errors.date = 'Indiquez la date.';
  if (g.end_date && g.date && g.end_date < g.date) errors.end_date = 'La fin doit être après le début.';
  if (!PRIORITIES[g.priority]) errors.priority = 'Choisissez une priorité.';
  if (g.distance_km !== '' && g.distance_km != null && !(Number(g.distance_km) > 0)) errors.distance_km = 'Distance invalide.';
  if (g.elevation_m !== '' && g.elevation_m != null && !(Number(g.elevation_m) >= 0)) errors.elevation_m = 'Dénivelé invalide.';
  return errors;
}

export function normalizeGoal(g) {
  return {
    ...g,
    name: g.name.trim(),
    end_date: g.end_date || null,
    terrain: TERRAINS[g.terrain] ? g.terrain : null,
    distance_km: g.distance_km === '' || g.distance_km == null ? null : Number(g.distance_km),
    elevation_m: g.elevation_m === '' || g.elevation_m == null ? null : Number(g.elevation_m),
  };
}

// 'a_venir' | 'en_cours' | 'terminee'
export function goalStatus(g, today) {
  const end = g.end_date || g.date;
  if (today < g.date) return { code: 'a_venir', label: `Dans ${diffDays(today, g.date)} j`, days: diffDays(today, g.date) };
  if (today <= end) return { code: 'en_cours', label: 'En cours', days: 0 };
  return { code: 'terminee', label: 'Terminée', days: -diffDays(end, today) };
}

export function upcomingGoals(goals, today) {
  return goals
    .filter((g) => goalStatus(g, today).code !== 'terminee')
    .sort((a, b) => a.date.localeCompare(b.date) || a.priority.localeCompare(b.priority));
}

// « Trail de 20 à 25 km » → 25 : on prépare la plus longue des deux.
function distanceIn(name) {
  if (/semi/i.test(name)) return 21.1;
  if (/marathon/i.test(name)) return 42.2;
  const m = name.match(/(\d+(?:[.,]\d+)?)\s*km/i);
  return m ? Number(m[1].replace(',', '.')) : null;
}

/** Courses d'étape du programme pas encore dans les objectifs. La course finale n'en fait pas partie. */
export function programSteps(program, goals, today) {
  return (program?.workouts || [])
    .filter((w) => w.subtype === 'competition' && !w.skipped && w.date >= today && w.date !== program.target?.date)
    .map((w) => {
      const [name, ...rest] = String(w.details || 'Course').split('. ');
      return { name: name.replace(/\.$/, ''), date: w.date, end_date: null, priority: 'B', terrain: /trail/i.test(name) ? 'trail' : 'route',
        distance_km: distanceIn(name), elevation_m: null, note: rest.join('. '), plan_step: name.replace(/\.$/, '') };
    })
    .filter((x) => !goals.some((g) => g.plan_step === x.plan_step || g.date === x.date))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Course mise en avant : l'objectif principal, avec sa prochaine étape. Dans les 2 semaines avant une étape, c'est elle qui passe devant.
 * Renvoie { race, step } (step : prochaine étape à rappeler sous l'objectif).
 */
export function headlineGoal(goals, today) {
  const list = upcomingGoals(goals, today);
  const next = list[0] || null;
  const main = list.find((g) => g.priority === 'A') || next;
  if (!next || next === main || diffDays(today, next.date) <= 14) return { race: next, step: null };
  return { race: main, step: next };
}
export const stepLine = (step, today) => (step ? `Prochaine étape : ${step.name}, J-${diffDays(today, step.date)}` : '');
