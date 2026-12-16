// Contenu des stories : séance, semaine, record, avant la course, mois.
import { formatShort, formatDuration, diffDays, addDays } from './dates.js';
import { formatPace, predictTime, formatTime } from './profile.js';
import { SPORTS, weekSummary } from './sessions.js';
import { balance } from './hybrid.js';
import { bibNumber } from './adapt.js';

const km = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export function storySeance(s, name) {
  if (!s) return null;
  const title = s.sport === 'muscu' ? 'Renfo' : s.sport === 'course' ? SPORTS.course.subtypes[s.subtype] : SPORTS[s.sport]?.label;
  const pace = s.distance_km > 0 ? formatPace((s.duration_min * 60) / s.distance_km).replace('/km', '') : null;
  return {
    kicker: `${formatShort(s.date)} · ${title}`,
    big: s.distance_km ? `${km(s.distance_km)} km` : formatDuration(s.duration_min),
    stats: [[formatDuration(s.duration_min), 'durée'], pace ? [pace, '/km'] : [`${s.effort}/10`, 'effort'], s.elevation_m ? [`${s.elevation_m} m`, 'D+'] : [`${s.effort}/10`, 'effort']].filter((x, i, a) => a.findIndex((y) => y[1] === x[1]) === i),
    trace: s.points || null,
    name,
  };
}

export function storySemaine(days, sessions, monday, name, programName) {
  const wk = weekSummary(sessions, monday);
  const planned = days.flatMap((d) => d.items).filter((x) => x.source !== 'libre' && !x.isRace);
  return {
    kicker: `Semaine du ${formatShort(monday)}${programName ? ` · ${programName}` : ''}`,
    big: wk.distance_km ? `${km(wk.distance_km)} km` : wk.count ? `${wk.count} séance${wk.count > 1 ? 's' : ''}` : `${planned.length} au menu`,
    stats: [[String(wk.count), wk.count > 1 ? 'séances' : 'séance'], [formatDuration(wk.duration_min), 'au total'], planned.length ? [`${planned.filter((x) => x.state === 'faite').length}/${planned.length}`, 'prévues faites'] : null].filter(Boolean),
    bars: days.map((d) => {
      const parts = d.items.filter((x) => x.state === 'faite' || x.source === 'libre').map((x) => ({ kind: x.kind, v: x.duration || 30 }));
      return { label: DAYS[d.dow], parts, total: parts.reduce((a, p) => a + p.v, 0) };
    }),
    balance: balance(days),
    name,
  };
}

// Record : la meilleure allure sur une distance, ou une médaille.
export function storyRecord(sessions, medal, name) {
  const runs = sessions.filter((s) => s.sport === 'course' && s.distance_km >= 5 && s.duration_min > 0);
  if (medal) {
    return { kicker: 'Nouvelle médaille', big: medal.name, medal: medal.short, stats: [[formatShort(medal.date), 'gagnée le']], name };
  }
  if (!runs.length) return null;
  const pace = (s) => (s.duration_min * 60) / s.distance_km;
  const best = runs.reduce((a, b) => (pace(b) < pace(a) ? b : a));
  return {
    kicker: 'Ma sortie la plus rapide',
    big: formatPace(pace(best)),
    stats: [[`${km(best.distance_km)} km`, 'distance'], [formatDuration(best.duration_min), 'durée'], [formatShort(best.date), 'le']],
    medal: 'PR',
    name,
  };
}

export function storyCourse(goal, profile, today, name, stamps) {
  if (!goal) return null;
  const vdot = profile?.paces?.vdot;
  const pred = vdot && goal.distance_km && !(goal.elevation_m > 300) ? predictTime(vdot, goal.distance_km * 1000) : null;
  const n = diffDays(today, goal.date);
  return {
    kicker: `${goal.name} · ${formatShort(goal.date)}`,
    race: goal.name,
    big: n <= 0 ? 'Jour J' : `J-${n}`,
    bibNumber: bibNumber(goal),
    stats: [goal.distance_km ? [`${km(goal.distance_km)} km`, 'distance'] : null, pred ? [formatTime(pred), 'objectif'] : null, stamps?.length ? [`${stamps.filter((s) => s.done).length}/${stamps.length}`, 'séances clés'] : null].filter(Boolean),
    name,
  };
}

export function storyMois(r, name) {
  if (!r || !r.count) return null;
  const cap = r.name.charAt(0).toUpperCase() + r.name.slice(1);
  return {
    kicker: `Mon mois de ${r.name}`,
    big: r.km ? `${km(r.km)} km` : `${r.count} séances`,
    stats: [[String(r.count), 'séances'], [formatDuration(r.minutes), 'au total'], [String(r.activeDays), 'jours actifs']],
    medal: cap.slice(0, 4),
    name,
  };
}

export { addDays };
