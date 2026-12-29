// Programmes de course : proposés d'après le profil, ou construits par l'athlète.
import { addDays, diffDays, startOfWeek } from './dates.js';
import { formatPace, levelRank } from './profile.js';
import { fixedConstraints, programRules } from './hybrid.js';

export const TARGETS = {
  forme: { label: 'Forme', weeks: 8, peak: 1.25, longMax: 60 },
  '5k': { label: '5 km', weeks: 8, peak: 1.4, longMax: 75 },
  '10k': { label: '10 km', weeks: 10, peak: 1.5, longMax: 90 },
  semi: { label: 'Semi-marathon', weeks: 12, peak: 1.7, longMax: 120 },
  marathon: { label: 'Marathon', weeks: 16, peak: 2, longMax: 180 },
  trail: { label: 'Trail', weeks: 12, peak: 1.8, longMax: 210 },
};

export const PHASES = {
  base: 'Fondation',
  developpement: 'Développement',
  affutage: 'Affûtage',
  course: 'Semaine de course',
  recup: 'Semaine allégée',
};

export const WORKOUT_TYPES = {
  footing: 'Footing',
  fractionne: 'Fractionné',
  seuil: 'Seuil',
  cotes: 'Côtes',
  sortie_longue: 'Sortie longue',
  competition: 'Course',
  renfo: 'Renforcement',
  rando: 'Randonnée',
};

// Séances de renfo proposées dans le programme : modèles de départ de l'onglet Renfo, en rotation.
export const RENFO_ROTATION = [
  { starter: 'hanches', name: 'Hanches et gainage' },
  { starter: 'pieds', name: 'Pieds, chevilles et mollets' },
  { starter: 'force', name: 'Force du coureur' },
];

// Jours de renfo : jours sans course, pas la veille de la sortie longue ni d'une séance de qualité.
export function renfoDays(runDays, long, hard, count, blocked = new Set()) {
  if (count <= 0) return [];
  const free = [0, 1, 2, 3, 4, 5, 6].filter((d) => !runDays.includes(d) && !blocked.has(d));
  const avoid = new Set([long, ...hard].map((d) => (d + 6) % 7));
  let pool = free.filter((d) => !avoid.has(d));
  if (pool.length < count) pool = [...pool, ...free.filter((d) => avoid.has(d) && d !== (long + 6) % 7)];
  if (pool.length < count) pool = [...pool, ...runDays.filter((d) => d !== long && !hard.includes(d) && !blocked.has(d))];
  if (!pool.length) return [];
  // Espacer : premier jour possible, puis le plus éloigné.
  const picked = [pool[0]];
  while (picked.length < count && picked.length < pool.length) {
    const dist = (d) => Math.min(...picked.map((p) => Math.min(Math.abs(d - p), 7 - Math.abs(d - p))));
    const next = pool.filter((d) => !picked.includes(d)).sort((x, y) => dist(y) - dist(x))[0];
    picked.push(next);
  }
  return picked.filter((d) => d != null).sort((x, y) => x - y);
}

const BASE_MIN = { '0-10': 70, '10-25': 130, '25-50': 220, '50+': 330 };
const LEVEL_CAP = [200, 320, 460, 620];
const EFFORT = { footing: 3, sortie_longue: 5, fractionne: 8, seuil: 7, cotes: 8, competition: 9, renfo: 4, rando: 3 };

const round5 = (n) => Math.max(10, Math.round(n / 5) * 5);
const pace = (paces, key) => (paces && paces[key] ? formatPace(paces[key]) : '');
const at = (paces, key, words) => (pace(paces, key) ? `${words} (${pace(paces, key)})` : words);
const easyRange = (p) => (p ? ` (${formatPace(p.facile[0]).replace('/km', '')}–${formatPace(p.facile[1])})` : '');

// Jours de course : n jours parmi ceux disponibles, bien répartis, sortie longue le week-end si possible.
export function pickDays(available, n) {
  const days = [...new Set(available)].filter((d) => d >= 0 && d <= 6).sort((a, b) => a - b);
  if (days.length <= n) return { days, long: longDay(days) };
  const long = longDay(days);
  const chosen = [long];
  while (chosen.length < n) {
    // Ajoute le jour le plus éloigné des jours déjà choisis (semaine circulaire).
    let best = null, bestGap = -1;
    for (const d of days) {
      if (chosen.includes(d)) continue;
      const gap = Math.min(...chosen.map((c) => Math.min(Math.abs(c - d), 7 - Math.abs(c - d))));
      if (gap > bestGap) { best = d; bestGap = gap; }
    }
    chosen.push(best);
  }
  return { days: chosen.sort((a, b) => a - b), long };
}

function longDay(days) {
  if (days.includes(6)) return 6;
  if (days.includes(5)) return 5;
  return days[days.length - 1];
}

const circ = (a, b) => Math.min(Math.abs(a - b), 7 - Math.abs(a - b));

// Jours de qualité : loin de la sortie longue (semaine circulaire) et jamais deux jours de suite.
export function qualityDays(others, long, count, blocked = new Set()) {
  const out = [];
  const byDistance = [...others].sort((x, y) => circ(y, long) - circ(x, long) || x - y);
  for (const d of byDistance) {
    if (blocked.has(d)) continue;
    if (out.length >= count) break;
    if (circ(d, long) < 2 && others.length > count) continue;
    if (out.some((q) => circ(q, d) < 2)) continue;
    out.push(d);
  }
  return out;
}

// Phase de chaque semaine.
export function phasesFor(weeks, target, hasRace) {
  const taper = target === 'marathon' && weeks >= 12 ? 2 : weeks >= 6 ? 1 : 0;
  const out = [];
  for (let w = 0; w < weeks; w++) {
    const fromEnd = weeks - 1 - w;
    if (hasRace && fromEnd === 0) out.push('course');
    else if (fromEnd < taper + (hasRace ? 1 : 0)) out.push('affutage');
    else if ((w + 1) % 4 === 0) out.push('recup');
    else if (w < Math.ceil(weeks * 0.35)) out.push('base');
    else out.push('developpement');
  }
  return out;
}

// Courir/marcher pour débuter : progression semaine par semaine.
const RUN_WALK = [
  [8, 1, 2], [8, 2, 2], [6, 3, 2], [5, 4, 1], [4, 6, 1], [3, 8, 1], [2, 12, 1],
];
function runWalk(step) {
  if (step < RUN_WALK.length) {
    const [reps, run, walk] = RUN_WALK[step];
    return { details: `${reps} × (${run} min de course + ${walk} min de marche)`, duration: reps * (run + walk) + 10 };
  }
  const cont = Math.min(40, 20 + (step - RUN_WALK.length) * 5);
  return { details: `${cont} min de course continue, très tranquille`, duration: cont + 10 };
}

// Séances de qualité selon la phase et la distance visée.
function quality(slot, phase, target, paces, week) {
  if (phase === 'base' || target === 'forme') {
    return slot % 2 === 0
      ? { subtype: 'cotes', details: '15 min de footing, puis 8 à 10 × 30 s en côte, retour en trottinant', why: 'Les côtes renforcent les jambes et préparent au travail plus rapide, sans choc.' }
      : { subtype: 'fractionne', details: '15 min de footing, puis fartlek : 8 × 1 min vite / 1 min lent', why: 'Un premier contact avec la vitesse, au ressenti.' };
  }
  if (phase === 'affutage' || phase === 'course') {
    const k = target === 'trail' ? 'seuil' : target;
    return { subtype: 'fractionne', details: `20 min de footing, puis ${at(paces, k === 'forme' ? '10k' : k, '5 × 2 min à allure course')}, 1 min de récup`, why: 'Garder du rythme en réduisant la fatigue avant la course.' };
  }
  const alt = (slot + week) % 2 === 0;
  const lib = {
    '5k': alt
      ? { subtype: 'fractionne', details: `20 min de footing, puis ${at(paces, 'vma', '10 × 400 m allure VMA')}, récup 1 min 30` }
      : { subtype: 'fractionne', details: `20 min de footing, puis ${at(paces, '5k', '5 × 1000 m allure 5 km')}, récup 2 min` },
    '10k': alt
      ? { subtype: 'fractionne', details: `20 min de footing, puis ${at(paces, '10k', '6 × 1000 m allure 10 km')}, récup 1 min 30` }
      : { subtype: 'seuil', details: `20 min de footing, puis ${at(paces, 'seuil', '3 × 8 min au seuil')}, récup 2 min` },
    semi: alt
      ? { subtype: 'seuil', details: `20 min de footing, puis ${at(paces, 'seuil', '3 × 10 min au seuil')}, récup 2 min` }
      : { subtype: 'seuil', details: `20 min de footing, puis ${at(paces, 'semi', '2 × 20 min allure semi')}, récup 3 min` },
    marathon: alt
      ? { subtype: 'seuil', details: `20 min de footing, puis ${at(paces, 'seuil', '2 × 15 min au seuil')}, récup 3 min` }
      : { subtype: 'seuil', details: `20 min de footing, puis ${at(paces, 'marathon', '3 × 3 km allure marathon')}, récup 2 min` },
    trail: alt
      ? { subtype: 'cotes', details: '20 min de footing, puis 8 × 2 min en côte à bonne allure, retour en marchant' }
      : { subtype: 'seuil', details: `20 min de footing, puis ${at(paces, 'seuil', '4 × 6 min au seuil')}, en montée si possible` },
  };
  const w = lib[target] || lib['10k'];
  return { ...w, why: w.subtype === 'seuil' ? 'Le seuil apprend au corps à tenir longtemps un rythme soutenu.' : 'Le fractionné fait progresser la vitesse et la VMA.' };
}

const WHY = {
  footing: 'Le footing construit l\'endurance. Allure où tu peux parler en phrases complètes.',
  sortie_longue: 'La sortie longue habitue le corps à durer. Reste tranquille, c\'est la durée qui compte.',
  competition: 'Le jour J ! Pars prudemment et accélère si tout va bien.',
  renfo: 'Le renforcement rend la foulée plus solide et protège des blessures les plus courantes (tendons, genoux, hanches).',
  rando: 'Marcher longtemps construit de l\'endurance et habitue les jambes au relief, avec bien moins de chocs que la course.',
};

export function makeWorkout({ date, subtype, duration, details, why, week, phase, template }) {
  return {
    ...(template ? { template } : {}),
    id: `w-${date}-${subtype}`,
    date,
    subtype,
    duration_min: subtype === 'competition' && !duration ? null : round5(duration),
    details,
    why: why || WHY[subtype] || '',
    effort: EFFORT[subtype] || 5,
    week,
    phase,
  };
}

const weekStartFor = (start) => startOfWeek(start);
export const withIds = (list) => list.sort((x, y) => x.date.localeCompare(y.date)).map((w, i) => ({ ...w, id: `w-${w.date}-${i}` }));

/**
 * Programme proposé d'après le profil.
 * profile : { answers, level, paces } ; target : { type, date?, name?, goal_id? } ; start : date ISO.
 */
export function buildAutoProgram(profile, target, start) {
  const a = profile.answers || {};
  const level = profile.level || 'intermediaire';
  const rank = levelRank(level);
  const type = TARGETS[target.type] ? target.type : 'forme';
  const T = TARGETS[type];
  const paces = profile.paces || null;

  // Nombre de semaines : jusqu'à la course, ou la durée type.
  let first = weekStartFor(start);
  let weeks = T.weeks;
  const hasRace = Boolean(target.date) && target.date >= start;
  if (hasRace) {
    const raceWeek = startOfWeek(target.date);
    weeks = Math.floor(diffDays(first, raceWeek) / 7) + 1;
    if (weeks > 24) { weeks = 24; first = addDays(raceWeek, -23 * 7); }
    weeks = Math.max(1, weeks);
  }

  let n = Math.min(6, Math.max(2, Number(a.frequence) || 3));
  if (rank === 0) n = Math.min(n, 3);
  // Hybride : les créneaux fixes des autres sports passent d'abord.
  const fx = fixedConstraints(a);
  const wanted = a.jours?.length ? a.jours : [1, 3, 6];
  let avail = wanted.filter((d) => !fx.fixedDays.includes(d));
  if (avail.length < 2) avail = wanted.filter((d) => !fx.matchDays.includes(d));
  if (!avail.length) avail = wanted;
  const { days, long } = pickDays(avail, n);
  n = days.length;
  const beginner = rank === 0 && (a.longue === '<30' || a.volume === '0-10');
  const baseSlots = beginner ? 0 : n <= 3 ? 1 : 2;
  const qualitySlots = fx.hardDays.length >= 2 ? Math.min(1, baseSlots) : baseSlots;

  const base = Math.max(BASE_MIN[a.volume] || 100, n * 25);
  const peak = Math.min(LEVEL_CAP[rank], base * T.peak);
  const phases = phasesFor(weeks, type, hasRace);
  const wantsRenfo = a.renfo === 'oui';
  let renfoSlot = 0;
  const buildWeeks = phases.filter((p) => p === 'base' || p === 'developpement').length || 1;
  const workouts = [];
  let built = 0;

  for (let w = 0; w < weeks; w++) {
    const phase = phases[w];
    let vol;
    if (phase === 'base' || phase === 'developpement') {
      vol = base + (peak - base) * (buildWeeks > 1 ? built / (buildWeeks - 1) : 1);
      built++;
    } else {
      const last = base + (peak - base) * (buildWeeks > 1 ? Math.max(0, built - 1) / (buildWeeks - 1) : 1);
      vol = last * (phase === 'recup' ? 0.75 : phase === 'affutage' ? 0.7 : 0.5);
    }
    const monday = addDays(first, w * 7);
    const longMin = Math.min(T.longMax, Math.max(30, vol * (n <= 2 ? 0.45 : 0.32)));
    const qMin = Math.max(35, vol * 0.2);
    const others = days.filter((d) => d !== long);
    // Les séances de qualité vont sur les jours les plus éloignés de la sortie longue.
    const qDays = qualityDays(others, long, phase === 'affutage' || phase === 'course' ? Math.min(1, qualitySlots) : qualitySlots, fx.noQuality);
    const easyCount = others.length - qDays.length;
    const easyMin = Math.max(25, (vol - longMin - qMin * qDays.length) / Math.max(1, easyCount));

    // Renfo : 1 séance (2 si 3 séances de course ou plus, hors débutant), aucune la semaine de course.
    if (wantsRenfo && phase !== 'course') {
      const count = phase === 'affutage' || phase === 'recup' || beginner || n <= 2 ? 1 : 2;
      for (const d of renfoDays(days, long, qDays, count, fx.noRenfo)) {
        const date = addDays(monday, d);
        if (date < start || (hasRace && date >= target.date)) continue;
        const tpl = RENFO_ROTATION[renfoSlot++ % RENFO_ROTATION.length];
        workouts.push(makeWorkout({ date, subtype: 'renfo', duration: phase === 'affutage' ? 15 : beginner ? 20 : 25, template: tpl.starter,
          details: `${tpl.name}${phase === 'affutage' ? ', version courte' : ''} (démarre-la en direct)`, week: w, phase }));
      }
    }

    let slot = 0;
    for (const d of days) {
      const date = addDays(monday, d);
      if (date < start) continue;
      if (hasRace && date > target.date) continue;
      if (hasRace && phase === 'course' && d === long) continue; // place laissée à la course
      if (beginner) {
        const step = Math.round((w / Math.max(1, weeks - 1)) * (RUN_WALK.length + 3));
        const rw = runWalk(phase === 'recup' ? Math.max(0, step - 1) : step);
        const isLong = d === long;
        workouts.push(makeWorkout({ date, subtype: isLong ? 'sortie_longue' : 'footing', duration: rw.duration + (isLong ? 5 : 0), details: `5 min de marche, puis ${rw.details}`, why: 'Alterner course et marche permet de progresser sans se blesser.', week: w, phase }));
      } else if (d === long) {
        let details = `Sortie longue tranquille${easyRange(paces)}`;
        if (type === 'marathon' && phase === 'developpement' && w % 2 === 1) details += `, dont ${at(paces, 'marathon', '3 × 15 min allure marathon')}`;
        if (type === 'trail') details += ', sur terrain vallonné si possible';
        workouts.push(makeWorkout({ date, subtype: 'sortie_longue', duration: longMin, details, week: w, phase }));
      } else if (qDays.includes(d)) {
        const q = quality(slot++, phase, type, paces, w);
        workouts.push(makeWorkout({ date, subtype: q.subtype, duration: qMin, details: q.details, why: q.why, week: w, phase }));
      } else {
        workouts.push(makeWorkout({ date, subtype: 'footing', duration: easyMin, details: `Footing en aisance${easyRange(paces)}`, week: w, phase }));
      }
    }
  }
  if (hasRace) {
    workouts.push(makeWorkout({ date: target.date, subtype: 'competition', duration: 0, details: target.name || T.label, week: weeks - 1, phase: 'course' }));
  }

  return {
    id: 'program',
    kind: 'auto',
    name: `${T.label}${target.name ? ` · ${target.name}` : ''}`,
    target: { ...target, type },
    level,
    start: first,
    weeks,
    phases,
    workouts: withIds(workouts),
    rules: programRules(a, { long, qualityDropped: qualitySlots < baseSlots, longAfterMatch: fx.matchDays.includes((long + 6) % 7) }),
    created_at: new Date().toISOString(),
  };
}

/**
 * Programme construit par l'athlète : une semaine type répétée, avec progression.
 * pattern : [{ day: 0-6, subtype, duration_min, details? }]
 */
export function buildCustomProgram({ pattern, weeks, progression = 5, hasRecovery = true, start, target = { type: 'forme' }, name }) {
  const first = weekStartFor(start);
  const hasRace = Boolean(target.date) && target.date >= start;
  const n = hasRace
    ? Math.max(1, Math.min(30, Math.floor(diffDays(first, startOfWeek(target.date)) / 7) + 1))
    : Math.max(1, Math.min(30, Number(weeks) || 8));
  const workouts = [];
  const phases = [];
  let factor = 1;
  for (let w = 0; w < n; w++) {
    const isRecup = hasRecovery && (w + 1) % 4 === 0;
    const phase = isRecup ? 'recup' : 'developpement';
    phases.push(phase);
    const f = isRecup ? factor * 0.75 : factor;
    for (const p of pattern) {
      const date = addDays(addDays(first, w * 7), p.day);
      if (date < start || (hasRace && date >= target.date)) continue;
      workouts.push(makeWorkout({
        date,
        subtype: p.subtype,
        duration: (Number(p.duration_min) || 30) * (p.subtype === 'competition' || p.subtype === 'renfo' ? 1 : f),
        details: p.details || WORKOUT_TYPES[p.subtype],
        week: w,
        phase,
      }));
    }
    if (!isRecup) factor *= 1 + (Number(progression) || 0) / 100;
  }
  if (hasRace) workouts.push(makeWorkout({ date: target.date, subtype: 'competition', duration: 0, details: target.name || TARGETS[target.type]?.label || 'Course', week: n - 1, phase: 'course' }));
  return {
    id: 'program',
    kind: 'perso',
    name: name || `Mon programme · ${TARGETS[target.type]?.label || 'Forme'}`,
    target,
    start: first,
    weeks: n,
    phases,
    pattern,
    progression,
    hasRecovery,
    workouts: withIds(workouts),
    created_at: new Date().toISOString(),
  };
}

// ---------- Suivi ----------

// Une séance prévue est faite si une séance du même genre (course, ou renfo) a été notée le même jour.
export function programStatus(program, sessions, today) {
  // Une séance notée depuis le programme porte workout_id : elle valide cette séance-là.
  // Sinon on rapproche par jour et par sport, sans prendre une séance déjà liée à une autre.
  const ids = new Set((program?.workouts || []).map((w) => w.id));
  const byWorkout = new Map();
  const runsByDay = new Map();
  const renfoByDay = new Map();
  const otherByDay = new Map();
  for (const s of sessions) {
    if (s.workout_id && ids.has(s.workout_id)) { byWorkout.set(s.workout_id, s); continue; }
    const map = s.sport === 'course' ? runsByDay : s.sport === 'muscu' ? renfoByDay : s.sport === 'autre' ? otherByDay : null;
    if (map && !map.has(s.date)) map.set(s.date, s);
  }
  const items = (program?.workouts || []).map((w) => {
    const done = byWorkout.get(w.id) || (w.subtype === 'renfo' ? renfoByDay : w.subtype === 'rando' ? otherByDay : runsByDay).get(w.date) || null;
    const state = done ? 'faite' : w.skipped ? 'sautee' : w.date < today ? 'manquee' : w.date === today ? 'aujourdhui' : 'a_venir';
    return { ...w, state, session: done };
  });
  const past = items.filter((w) => w.date <= today && w.subtype !== 'competition' && w.state !== 'sautee');
  const done = past.filter((w) => w.state === 'faite').length;
  return {
    items,
    today: items.find((w) => w.date === today) || null,
    next: items.filter((w) => w.date > today && w.state !== 'sautee').slice(0, 3),
    adherence: past.length ? done / past.length : null,
    doneCount: items.filter((w) => w.state === 'faite').length,
    total: items.length,
  };
}

export function weekIndexOf(program, date) {
  return Math.floor(diffDays(program.start, date) / 7);
}

// Édition d'une séance prévue.
export function updateWorkout(program, id, patch) {
  const workouts = program.workouts.map((w) => (w.id === id ? { ...w, ...patch, id: w.id } : w));
  return { ...program, workouts: workouts.sort((x, y) => x.date.localeCompare(y.date)) };
}

export function removeWorkout(program, id) {
  return { ...program, workouts: program.workouts.filter((w) => w.id !== id) };
}

export function addWorkout(program, w) {
  const item = makeWorkout({ week: weekIndexOf(program, w.date), phase: 'developpement', ...w, duration: w.duration_min });
  item.id = `w-${w.date}-${w.subtype}-${Date.now().toString(36)}`;
  if (w.time) item.time = w.time;
  if (w.interval) Object.assign(item, { interval: w.interval, duration_min: w.duration_min });
  return { ...program, workouts: [...program.workouts, item].sort((x, y) => x.date.localeCompare(y.date)) };
}
