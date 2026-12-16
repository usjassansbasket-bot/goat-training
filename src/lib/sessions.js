import { startOfWeek, addDays } from './dates.js';

export const SPORTS = {
  course: { label: 'Course', subtypes: { footing: 'Footing', fractionne: 'Fractionné', seuil: 'Seuil', sortie_longue: 'Sortie longue', cotes: 'Côtes', competition: 'Course' } },
  basket: { label: 'Basket', subtypes: { entrainement: 'Entraînement', match: 'Match' } },
  muscu: { label: 'Renfo', subtypes: { seance: 'Renforcement' } },
  autre: { label: 'Autre sport', subtypes: { seance: 'Séance' } },
};

export function sportLabel(s) {
  return SPORTS[s.sport]?.label || s.sport;
}

export function subtypeLabel(s) {
  return SPORTS[s.sport]?.subtypes[s.subtype] || '';
}

export function emptySession(sport, date) {
  const subtype = Object.keys(SPORTS[sport].subtypes)[0];
  return {
    sport,
    subtype,
    date,
    duration_min: '',
    distance_km: '',
    elevation_m: '',
    effort: 5,
    note: '',
    exercises: sport === 'muscu' ? [] : undefined,
    source: 'manuel',
  };
}

const num = (v) => (v === '' || v === null || v === undefined ? NaN : Number(v));

// Renvoie un objet { champ: message } ; vide si tout est bon.
export function validateSession(s) {
  const errors = {};
  if (!SPORTS[s.sport]) errors.sport = 'Choisissez un sport.';
  else if (!SPORTS[s.sport].subtypes[s.subtype]) errors.subtype = 'Choisissez un type de séance.';
  if (!s.date || !/^\d{4}-\d{2}-\d{2}$/.test(s.date)) errors.date = 'Indiquez la date.';
  const d = num(s.duration_min);
  if (!(d > 0)) errors.duration_min = 'Indiquez une durée supérieure à 0.';
  else if (d > 24 * 60) errors.duration_min = 'Durée trop longue.';
  const e = num(s.effort);
  if (!(e >= 1 && e <= 10)) errors.effort = "L'effort va de 1 à 10.";
  if (s.sport === 'course') {
    const km = num(s.distance_km);
    if (!(km > 0)) errors.distance_km = 'Indiquez la distance.';
  }
  if (s.sport === 'muscu') {
    const ex = s.exercises || [];
    if (ex.length === 0) errors.exercises = 'Ajoutez au moins un exercice.';
    else if (ex.some((x) => !x.name || !x.sets?.length)) errors.exercises = 'Chaque exercice a un nom et au moins une série.';
    else if (ex.some((x) => x.sets.some((st) => !(num(st.reps) > 0)))) errors.exercises = 'Chaque série a un nombre de répétitions.';
  }
  return errors;
}

// Nettoie les champs numériques avant enregistrement.
export function normalizeSession(s) {
  const out = { ...s, duration_min: Number(s.duration_min), effort: Number(s.effort) };
  out.distance_km = s.distance_km === '' || s.distance_km == null ? null : Number(s.distance_km);
  out.elevation_m = s.elevation_m === '' || s.elevation_m == null ? null : Number(s.elevation_m);
  if (s.sport === 'muscu') {
    out.exercises = (s.exercises || []).map((x) => ({
      ...x,
      sets: x.sets.map((st) => ({ reps: Number(st.reps), kg: st.kg === '' || st.kg == null ? 0 : Number(st.kg) })),
    }));
  } else {
    delete out.exercises;
  }
  return out;
}

// Nouvelle série : recopie la précédente.
export function addSet(exercise) {
  const last = exercise.sets[exercise.sets.length - 1];
  return { ...exercise, sets: [...exercise.sets, last ? { ...last } : { reps: 10, kg: 0 }] };
}

export function weekSummary(sessions, day) {
  const from = startOfWeek(day);
  const to = addDays(from, 6);
  const week = sessions.filter((s) => s.date >= from && s.date <= to);
  return {
    from,
    to,
    count: week.length,
    duration_min: week.reduce((a, s) => a + (Number(s.duration_min) || 0), 0),
    distance_km: Math.round(week.reduce((a, s) => a + (Number(s.distance_km) || 0), 0) * 10) / 10,
  };
}

export function sortByDateDesc(sessions) {
  return [...sessions].sort((a, b) => (a.date === b.date ? (b.created_at || '').localeCompare(a.created_at || '') : b.date.localeCompare(a.date)));
}

// Séance déjà notée le même jour pour le même sport (hors celle-ci).
export function findSameDay(sessions, candidate) {
  return sessions.filter((s) => s.id !== candidate.id && s.date === candidate.date && s.sport === candidate.sport);
}
