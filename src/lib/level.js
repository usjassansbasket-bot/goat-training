// Niveau estimé à partir des vraies sorties : VDOT, VMA et chronos possibles, mis à jour à chaque séance notée.
import { addDays } from './dates.js';
import { vdotFromRace, computePaces, formatPace } from './profile.js';
import { hrSettings } from './activity.js';

// Part de son maximum qu'on court selon l'effort ressenti (1-10) : une sortie facile ne dit pas tout ton niveau.
const EFFORT_FRAC = { 1: 0.7, 2: 0.72, 3: 0.75, 4: 0.78, 5: 0.81, 6: 0.85, 7: 0.89, 8: 0.93, 9: 0.97, 10: 1 };
// Allure moyenne inutilisable pour le fractionné et les côtes (échauffement et récup comprises).
const USABLE = new Set(['footing', 'sortie_longue', 'seuil', 'competition']);

export function runEstimate(s) {
  if (s.sport !== 'course' || !USABLE.has(s.subtype)) return null;
  const km = Number(s.distance_km);
  const min = Number(s.duration_min);
  if (!(km >= 2) || !(min >= 8)) return null;
  const pace = (min * 60) / km;
  if (pace < 150 || pace > 720) return null; // 2:30 à 12:00 /km
  const raw = vdotFromRace(km * 1000, min * 60);
  const effort = Math.round(Number(s.effort) || Number(s.effort_hr) || 5);
  const frac = s.subtype === 'competition' && effort >= 7 ? 1 : EFFORT_FRAC[Math.min(10, Math.max(1, effort))];
  const vdot = raw / frac;
  if (!(vdot >= 20 && vdot <= 85)) return null;
  return { vdot, isRace: s.subtype === 'competition' && effort >= 7, session: s };
}

// Meilleurs efforts mesurés (Strava, montre) : un 5 ou 10 km couru fort (cœur ≥ 90 % du max) vaut une course.
export function bestEffortEstimates(s, hrMax) {
  const best = s.sport === 'course' ? s.analysis?.best : null;
  if (!best?.length) return [];
  return best
    .filter((b) => b.m >= 3000 && b.hr && b.hr >= 0.9 * hrMax)
    .map((b) => ({ vdot: vdotFromRace(b.m, b.sec), isRace: true, session: s, effort: b }))
    .filter((x) => x.vdot >= 20 && x.vdot <= 85);
}

function estimateIn(sessions, from, to) {
  const hrMax = hrSettings({}, sessions).max;
  const list = sessions.filter((s) => s.date >= from && s.date <= to).flatMap((s) => [runEstimate(s), ...bestEffortEstimates(s, hrMax)]).filter(Boolean);
  if (list.length < 2 && !list.some((x) => x.isRace)) return null;
  const races = list.filter((x) => x.isRace).sort((a, b) => b.vdot - a.vdot);
  const training = list.filter((x) => !x.isRace).sort((a, b) => b.vdot - a.vdot);
  const top = training.slice(0, 3);
  const trainAvg = top.length ? top.reduce((a, x) => a + x.vdot, 0) / top.length : null;
  // Une course récente pèse plus lourd que les séances.
  let vdot = races.length ? (trainAvg ? races[0].vdot * 0.7 + Math.max(trainAvg, races[0].vdot * 0.9) * 0.3 : races[0].vdot) : trainAvg;
  vdot = Math.max(25, Math.min(85, vdot));
  const confidence = races.length ? 'fiable' : list.length >= 4 ? 'correcte' : 'a_confirmer';
  return { vdot, confidence, count: list.length, best: (races[0] || top[0]).session };
}

export const CONFIDENCE = {
  fiable: 'Fiable : basée sur une course récente.',
  correcte: 'Correcte : basée sur tes sorties des 3 derniers mois.',
  a_confirmer: 'À confirmer : note une course ou une sortie à fond pour l\'affiner.',
};

/**
 * Niveau du moment. Fenêtre : 90 jours. Tendance : comparée à la même estimation 60 jours plus tôt.
 */
export function estimateLevel(sessions, today, profile = null) {
  const now = estimateIn(sessions, addDays(today, -90), today);
  if (!now) return null;
  const before = estimateIn(sessions, addDays(today, -150), addDays(today, -60));
  const paces = computePaces(now.vdot);
  const profileKmh = profile?.paces?.vma_kmh ?? null;
  return {
    ...now,
    vdot: Math.round(now.vdot * 10) / 10,
    vma_kmh: paces.vma_kmh,
    paces,
    predictions: paces.predictions,
    trendKmh: before ? Math.round((paces.vma_kmh - computePaces(before.vdot).vma_kmh) * 10) / 10 : null,
    profileKmh,
    // Proposer de mettre à jour les allures dès 0,5 km/h d'écart.
    shouldUpdate: profileKmh == null || Math.abs(paces.vma_kmh - profileKmh) >= 0.5,
  };
}

// Allures écrites dans les consignes des séances à venir : remplacées par les nouvelles, en un seul passage.
export function refreshPaces(program, oldPaces, newPaces, today) {
  if (!program || !oldPaces || !newPaces) return program;
  const pairs = [];
  const range = (p) => `${formatPace(p.facile[0]).replace('/km', '')}–${formatPace(p.facile[1])}`;
  pairs.push([range(oldPaces), range(newPaces)]);
  for (const k of ['vma', '5k', '10k', 'seuil', 'semi', 'marathon']) {
    if (oldPaces[k] && newPaces[k]) pairs.push([formatPace(oldPaces[k]), formatPace(newPaces[k])]);
  }
  const map = new Map(pairs.filter(([a]) => a));
  if (!map.size) return program;
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp([...map.keys()].sort((a, b) => b.length - a.length).map(esc).join('|'), 'g');
  return {
    ...program,
    workouts: program.workouts.map((w) => (w.date >= today && w.details ? { ...w, details: w.details.replace(re, (m) => map.get(m)) } : w)),
  };
}
