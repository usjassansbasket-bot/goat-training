// Données de démonstration : ~4 mois de séances réalistes et deux objectifs, pour tester l'appli.
import { addDays } from './dates.js';
import { EXERCISE_BY_ID } from './exercises.js';
import { fromStrava } from './strava.js';

// Flux de démo façon montre : boucle autour d'un point, allure qui varie, cœur qui monte doucement.
function demoStreams(km, pace, kind, r) {
  const t = [], d = [], hr = [], alt = [], latlng = [];
  const total = km * 1000;
  let time = 0, dist = 0, i = 0;
  const R = total / (2 * Math.PI) / 111000;
  while (dist < total) {
    const f = dist / total;
    const hard = kind === 'fractionne' && f > 0.2 && f < 0.8 && Math.floor(f * 20) % 2 === 0;
    const v = 1000 / (pace * (hard ? 0.82 : 1) * (1 + 0.04 * Math.sin(i / 17)) * (kind === 'sortie_longue' ? 1 + 0.05 * f : 1));
    t.push(time); d.push(Math.round(dist)); latlng.push([45.76 + R * Math.sin(2 * Math.PI * f), 4.83 + 1.4 * R * (1 - Math.cos(2 * Math.PI * f))]);
    alt.push(Math.round(180 + 40 * Math.sin(2 * Math.PI * f * 2) + r() * 2));
    hr.push(Math.round((kind === 'footing' ? 138 : kind === 'sortie_longue' ? 142 : 150) + 18 * f + (hard ? 22 : 0) + r() * 4));
    time += 5; dist += v * 5; i++;
  }
  return { time: { data: t }, distance: { data: d }, heartrate: { data: hr }, altitude: { data: alt }, latlng: { data: latlng } };
}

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
        sport: 'muscu', subtype: 'seance', date, duration_min: 25, effort: 5, note: t.name, source: 'demo', template_id: t.id,
        exercises: t.exercises.map((x) => ({ exercise_id: x.exercise_id, name: EXERCISE_BY_ID[x.exercise_id]?.name || '', sets: x.sets })),
      });
    }
  }
  // Les 4 dernières sorties « viennent de la montre » : détail complet pour tester l'analyse.
  const runs = sessions.filter((x) => x.sport === 'course').slice(-4);
  for (const x of runs) {
    const pace = (x.duration_min * 60) / x.distance_km;
    const st = demoStreams(x.distance_km, pace, x.subtype, r);
    const sp = x.subtype === 'sortie_longue' ? 'TrailRun' : 'Run';
    const det = fromStrava({ id: 0, sport_type: sp, start_date_local: `${x.date}T18:15:00`, distance: x.distance_km * 1000, moving_time: x.duration_min * 60, total_elevation_gain: x.elevation_m, average_cadence: 84, device_name: 'Montre (démo)' }, st, { max: 192, rest: 52 });
    Object.assign(x, { points: det.points, stream: det.stream, analysis: det.analysis, avg_hr: det.avg_hr, max_hr: det.max_hr, cadence: det.cadence, effort_hr: det.effort_hr, device: det.device, time: '18:15' });
  }
  const goals = [
    { name: 'Trail des Monts du Lyonnais', date: addDays(today, 59), end_date: null, priority: 'A', distance_km: 42, elevation_m: 2100, note: '', source: 'demo' },
    { name: '10 km de Lyon', date: addDays(today, 24), end_date: null, priority: 'C', distance_km: 10, elevation_m: 40, note: '', source: 'demo' },
  ];
  return { sessions, goals };
}
