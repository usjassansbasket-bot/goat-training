import { diffDays } from './dates.js';

export const PRIORITIES = {
  A: { label: 'Priorité A', hint: 'Objectif principal' },
  B: { label: 'Priorité B', hint: 'Objectif secondaire' },
  C: { label: 'Priorité C', hint: 'Course de préparation' },
};

export function emptyGoal(date) {
  return { name: '', date, end_date: '', priority: 'A', distance_km: '', elevation_m: '', note: '' };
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
