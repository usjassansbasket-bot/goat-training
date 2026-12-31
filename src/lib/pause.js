// Le programme suit la vraie vie : pause (blessure, maladie, vacances) avec reprise progressive,
// semaine chargée en un geste, et bilan de fin de cycle avec enchaînement vers le prochain objectif.
import { addDays, diffDays, startOfWeek } from './dates.js';
import { programStatus, WORKOUT_TYPES, PHASES } from './program.js';
import { upcomingGoals } from './goals.js';

export const PAUSE_REASONS = {
  blessure: { label: 'Blessure', text: 'Reprise plus douce, sans intensité au début.' },
  maladie: { label: 'Maladie', text: 'On repart quand la fièvre est passée depuis 48 h.' },
  vacances: { label: 'Vacances', text: 'Profite : on repart en douceur au retour.' },
  autre: { label: 'Autre', text: 'Le programme t\'attend.' },
};

const QUALITY = new Set(['fractionne', 'seuil', 'cotes']);
const round5 = (n) => Math.max(10, Math.round(n / 5) * 5);

export function pauseProgram(program, from, reason = 'autre') {
  return {
    ...program,
    pause: { from, reason },
    workouts: program.workouts.map((w) => (w.date >= from && w.subtype !== 'competition' && !w.skipped ? { ...w, skipped: true, paused: true } : w)),
  };
}

// Semaines de reprise et volume de chacune, selon la durée de la pause.
export function repriseSteps(days, reason) {
  const d = reason === 'blessure' ? days * 1.6 + 5 : reason === 'maladie' ? days * 1.3 : days;
  if (d <= 4) return [];
  if (d <= 10) return [0.75];
  if (d <= 21) return [0.6, 0.8];
  if (d <= 42) return [0.5, 0.7, 0.85];
  return [0.4, 0.55, 0.7, 0.85];
}

export function resumeProgram(program, resume) {
  if (!program?.pause) return program;
  const { from, reason } = program.pause;
  const days = Math.max(0, diffDays(from, resume));
  const steps = repriseSteps(days, reason);
  const workouts = program.workouts.map((w) => {
    if (!w.paused) return w;
    if (w.date < resume) return w; // reste sautée
    const { skipped, paused, ...rest } = w;
    const week = Math.floor(diffDays(resume, w.date) / 7);
    if (week >= steps.length) return rest;
    const f = steps[week];
    const why = `Reprise après ${days} jour${days > 1 ? 's' : ''} de pause : semaine ${week + 1} sur ${steps.length}, volume à ${Math.round(f * 100)} %.`;
    if (rest.subtype === 'renfo') return { ...rest, duration_min: round5(Math.min(rest.duration_min, 20)), reprise: { step: week + 1, of: steps.length, factor: f }, why };
    if (QUALITY.has(rest.subtype)) {
      const soft = week === 0 || f < 0.7;
      return {
        ...rest, subtype: 'footing', from_subtype: rest.subtype,
        duration_min: round5((rest.duration_min || 40) * f),
        details: soft ? 'Reprise : footing très facile, en aisance totale.' : 'Reprise : footing facile avec 6 × 20 s d\'accélérations relâchées.',
        reprise: { step: week + 1, of: steps.length, factor: f }, why: `${why} Pas d'intensité tant que le corps se réhabitue.`,
      };
    }
    return {
      ...rest, duration_min: round5((rest.duration_min || 30) * f),
      details: `Reprise : ${(rest.details || WORKOUT_TYPES[rest.subtype] || '').replace(/^Reprise : /, '')}`,
      reprise: { step: week + 1, of: steps.length, factor: f }, why,
    };
  });
  const { pause, ...prog } = program;
  return {
    ...prog,
    workouts,
    reprise: steps.length ? { from: resume, until: addDays(resume, steps.length * 7 - 1), days, reason, steps } : null,
  };
}

// La course tombe-t-elle pendant la reprise ?
export function raceDuringReprise(program) {
  const r = program?.reprise;
  const race = program?.target?.date;
  return Boolean(r && race && race >= r.from && race <= r.until);
}

/**
 * Semaine chargée : on garde l'essentiel des séances restantes (une séance de qualité et la sortie longue, raccourcies,
 * un renfo court) et on laisse de côté les footings. Annulable.
 */
export function compressWeek(program, sessions, today) {
  if (!program) return null;
  const monday = startOfWeek(today);
  const sunday = addDays(monday, 6);
  const items = programStatus(program, sessions, today).items
    .filter((w) => w.date >= today && w.date <= sunday && w.state !== 'faite' && w.state !== 'sautee' && w.subtype !== 'competition');
  if (items.length < 2) return null;
  const q = items.find((w) => QUALITY.has(w.subtype));
  const long = items.find((w) => w.subtype === 'sortie_longue');
  const renfo = items.find((w) => w.subtype === 'renfo');
  const keep = new Set([q?.id, long?.id, renfo?.id].filter(Boolean));
  if (!keep.size) keep.add(items[0].id);
  const before = items.map((w) => program.workouts.find((x) => x.id === w.id)).filter(Boolean);
  let dropped = 0;
  const workouts = program.workouts.map((w) => {
    if (!items.some((x) => x.id === w.id)) return w;
    if (!keep.has(w.id)) { dropped++; return { ...w, skipped: true, compressed: true }; }
    const max = w.subtype === 'renfo' ? 15 : w.subtype === 'sortie_longue' ? Math.max(30, w.duration_min * 0.8) : Math.max(30, w.duration_min * 0.8);
    return { ...w, duration_min: round5(Math.min(w.duration_min || max, max)), compressed: true,
      why: `${w.why || ''} Semaine chargée : version raccourcie, on garde l'essentiel.`.trim() };
  });
  if (!dropped && workouts.every((w, i) => w.duration_min === program.workouts[i].duration_min)) return null;
  return { program: { ...program, workouts, compressed: { monday, before } }, dropped, kept: keep.size };
}

export function undoCompress(program) {
  if (!program?.compressed) return program;
  const back = new Map(program.compressed.before.map((w) => [w.id, w]));
  const { compressed, ...rest } = program;
  return { ...rest, workouts: program.workouts.map((w) => back.get(w.id) || w) };
}

// ---------- Fin de cycle ----------

export function programEnd(program) {
  if (!program?.workouts?.length) return null;
  return program.workouts.reduce((a, w) => (w.date > a ? w.date : a), program.workouts[0].date);
}

export function isCycleOver(program, today) {
  const end = programEnd(program);
  return Boolean(end && end < today);
}

export function cycleReview(program, sessions, today) {
  const end = programEnd(program);
  if (!end) return null;
  const st = programStatus(program, sessions, today).items;
  const planned = st.filter((w) => w.subtype !== 'competition' && w.state !== 'sautee' && w.date <= today);
  const done = planned.filter((w) => w.state === 'faite');
  const runs = sessions.filter((s) => s.sport === 'course' && s.date >= program.start && s.date <= end);
  const km = runs.reduce((a, s) => a + (Number(s.distance_km) || 0), 0);
  const minutes = sessions.filter((s) => s.date >= program.start && s.date <= end).reduce((a, s) => a + (Number(s.duration_min) || 0), 0);
  const longest = runs.reduce((a, s) => (Number(s.distance_km) > (Number(a?.distance_km) || 0) ? s : a), null);
  const weeks = {};
  for (const s of runs) { const m = startOfWeek(s.date); weeks[m] = (weeks[m] || 0) + (Number(s.distance_km) || 0); }
  const bestWeek = Object.entries(weeks).sort((a, b) => b[1] - a[1])[0] || null;
  const race = program.target?.date ? sessions.find((s) => s.sport === 'course' && s.date === program.target.date) : null;
  return {
    name: program.name, start: program.start, end,
    planned: planned.length, done: done.length,
    adherence: planned.length ? done.length / planned.length : null,
    km: Math.round(km), hours: Math.round(minutes / 6) / 10,
    longest: longest ? { km: Number(longest.distance_km), date: longest.date } : null,
    bestWeek: bestWeek ? { monday: bestWeek[0], km: Math.round(bestWeek[1] * 10) / 10 } : null,
    race: race ? { duration_min: race.duration_min, distance_km: race.distance_km } : null,
  };
}

// Distance d'une course → type de programme.
export function targetTypeFor(goal) {
  const d = Number(goal?.distance_km) || 0;
  if (Number(goal?.elevation_m) >= 400 || goal?.terrain === 'trail') return 'trail';
  if (!d) return 'forme';
  if (d <= 6) return '5k';
  if (d <= 12) return '10k';
  if (d <= 25) return 'semi';
  if (d <= 45) return 'marathon';
  return 'trail';
}

/**
 * Prochain cycle : la prochaine course de tes objectifs, sinon un cycle forme. Après une course, une semaine de récup d'abord.
 */
export function nextCycle(program, goals, today) {
  const end = programEnd(program) || today;
  const raceDone = program?.target?.date && program.target.date <= today && diffDays(program.target.date, today) <= 10;
  const start = raceDone ? addDays(program.target.date, 8) > today ? addDays(program.target.date, 8) : today : today;
  const g = upcomingGoals(goals || [], start).find((x) => x.date > addDays(start, 21) && x.id !== program?.target?.goal_id);
  const target = g ? { type: targetTypeFor(g), goal_id: g.id, date: g.date, name: g.name } : { type: 'forme' };
  return { start, target, goal: g || null, afterRace: Boolean(raceDone), prevEnd: end };
}

export const PHASE_TEXT = {
  base: 'On construit l\'endurance et l\'habitude, avec peu d\'intensité.',
  developpement: 'Le volume et l\'intensité montent progressivement.',
  recup: 'Semaine allégée : le corps assimile le travail des semaines passées.',
  affutage: 'On réduit le volume pour arriver frais, en gardant un peu de rythme.',
  course: 'Semaine de course : peu de volume, beaucoup de fraîcheur.',
};
export { PHASES };
