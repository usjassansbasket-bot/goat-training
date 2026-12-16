// Données de démonstration : ~4 mois de séances réalistes et deux objectifs, pour tester l'appli.
import { addDays } from './dates.js';
import { EXERCISE_BY_ID } from './exercises.js';

// Générateur pseudo-aléatoire déterministe (mêmes données à chaque fois).
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

export function demoData(today, templates = []) {
  const r = rng(42);
  const sessions = [];
  for (let i = 120; i >= 0; i--) {
    const date = addDays(today, -i);
    const dow = new Date(date + 'T12:00').getDay();
    const build = 1 + (120 - i) / 240; // la charge monte doucement
    if ([1, 3, 6].includes(dow) && r() < 0.9) {
      const kind = dow === 6 ? 'sortie_longue' : dow === 3 ? (r() < 0.5 ? 'fractionne' : 'cotes') : 'footing';
      const min = Math.round((kind === 'sortie_longue' ? 95 : kind === 'footing' ? 45 : 55) * build * (0.9 + r() * 0.2));
      const pace = kind === 'sortie_longue' ? 6.2 : kind === 'footing' ? 5.6 : 5.0;
      sessions.push({
        sport: 'course', subtype: kind, date, duration_min: min,
        distance_km: Math.round((min / pace) * 10) / 10,
        elevation_m: kind === 'cotes' ? 350 + Math.round(r() * 200) : kind === 'sortie_longue' ? 600 + Math.round(r() * 700) : Math.round(r() * 150),
        effort: kind === 'footing' ? 4 + Math.round(r()) : kind === 'sortie_longue' ? 6 + Math.round(r()) : 7 + Math.round(r() * 2),
        note: '', source: 'demo',
      });
    }
    if ([2, 5].includes(dow) && r() < 0.85) {
      const match = dow === 5 && r() < 0.6;
      sessions.push({ sport: 'basket', subtype: match ? 'match' : 'entrainement', date, duration_min: match ? 80 : 90, effort: match ? 8 + Math.round(r()) : 6, note: '', source: 'demo' });
    }
    if (dow === 4 && templates.length && r() < 0.8) {
      const t = templates[Math.floor((120 - i) / 7) % templates.length];
      sessions.push({
        sport: 'muscu', subtype: 'seance', date, duration_min: 50, effort: 6, note: t.name, source: 'demo', template_id: t.id,
        exercises: t.exercises.map((x) => ({ exercise_id: x.exercise_id, name: EXERCISE_BY_ID[x.exercise_id]?.name || '', sets: x.sets })),
      });
    }
  }
  const goals = [
    { name: 'Trail des Monts du Lyonnais', date: addDays(today, 59), end_date: null, priority: 'A', distance_km: 42, elevation_m: 2100, note: '', source: 'demo' },
    { name: '10 km de Lyon', date: addDays(today, 24), end_date: null, priority: 'C', distance_km: 10, elevation_m: 40, note: '', source: 'demo' },
  ];
  return { sessions, goals };
}
