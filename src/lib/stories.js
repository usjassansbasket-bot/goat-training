// Contenu des stories : séance, semaine, record, avant la course, mois.
// Toutes ont la même forme : { icon, title, sub, facts: [[valeur, unité, libellé], …], trace?, bars? }. Le premier chiffre est le principal.
import { formatShort, formatDuration, diffDays, addDays } from './dates.js';
import { formatPace, predictTime, formatTime } from './profile.js';
import { SPORTS, weekSummary } from './sessions.js';
import { bibNumber } from './adapt.js';

const km = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const km2 = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
const DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const only = (list) => list.filter(Boolean);
const pace = (s) => formatPace((s.duration_min * 60) / s.distance_km).replace('/km', '');
// 45 min → « 45:00 », comme sur la montre.
const clock = (min) => formatTime(Math.round(min * 60));
// Nom donné par la montre (« Lyon - Pyramide »), jamais une note écrite dans l'appli.
const watchName = (s) => (['intervals', 'montre', 'strava'].includes(s.source) && s.note && s.note.length <= 48 && !s.note.includes('\n') ? s.note : null);

export function storySeance(s) {
  if (!s) return null;
  const type = s.sport === 'muscu' ? 'Renfo' : s.sport === 'course' ? SPORTS.course.subtypes[s.subtype] : SPORTS[s.sport]?.label;
  const hasKm = s.distance_km > 0;
  const facts = only([
    hasKm && [km2(s.distance_km), 'km', 'Distance'],
    !hasKm && [clock(s.duration_min), '', 'Temps total'],
    s.avg_hr && [String(s.avg_hr), 'bpm', 'FC moyenne'],
    hasKm && s.sport === 'course' && [pace(s), '/km', 'Allure moyenne'],
    hasKm && [clock(s.duration_min), '', 'Temps total'],
    s.elevation_m >= 100 && [String(s.elevation_m), 'm', 'Dénivelé +'],
    s.calories && [String(s.calories), 'kcal', 'Calories'],
    s.elevation_m > 0 && s.elevation_m < 100 && [String(s.elevation_m), 'm', 'Dénivelé +'],
    s.effort && [String(s.effort), '/10', 'Effort ressenti'],
  ]);
  return {
    icon: s.sport, title: watchName(s) || type || 'Séance', sub: `${formatShort(s.date)}${s.time ? ` à ${s.time}` : ''}`,
    facts: facts.slice(0, 5), trace: s.points?.length > 1 ? s.points : null,
  };
}

export function storySemaine(days, sessions, monday, name, programName) {
  const wk = weekSummary(sessions, monday);
  const planned = days.flatMap((d) => d.items).filter((x) => x.source !== 'libre' && !x.isRace);
  const bars = days.map((d) => {
    const parts = d.items.filter((x) => x.state === 'faite' || x.source === 'libre').map((x) => ({ kind: x.kind, v: x.duration || 30 }));
    return { label: DAYS[d.dow], parts, total: parts.reduce((a, p) => a + p.v, 0) };
  });
  return {
    icon: 'course', title: programName || 'Ma semaine', sub: `Semaine du ${formatShort(monday)} au ${formatShort(addDays(monday, 6))}`,
    facts: only([
      wk.distance_km > 0 && [km(wk.distance_km), 'km', 'Cette semaine'],
      [String(wk.count), '', wk.count > 1 ? 'Séances' : 'Séance'],
      wk.duration_min > 0 && [formatDuration(wk.duration_min), '', 'Temps total'],
      planned.length > 0 && [`${planned.filter((x) => x.state === 'faite').length}/${planned.length}`, '', 'Prévues faites'],
    ]),
    bars: bars.some((b) => b.total) ? bars : null,
  };
}

// Record : la meilleure allure sur une distance, ou une médaille.
export function storyRecord(sessions, medal) {
  if (medal) return { icon: 'medal', title: medal.name, sub: 'Nouvelle médaille', facts: [[medal.short, '', 'Médaille'], [formatShort(medal.date), '', 'Gagnée le']] };
  const runs = sessions.filter((s) => s.sport === 'course' && s.distance_km >= 5 && s.duration_min > 0);
  if (!runs.length) return null;
  const sec = (s) => (s.duration_min * 60) / s.distance_km;
  const best = runs.reduce((a, b) => (sec(b) < sec(a) ? b : a));
  return {
    icon: 'course', title: 'Ma sortie la plus rapide', sub: formatShort(best.date),
    facts: only([[pace(best), '/km', 'Allure moyenne'], [km2(best.distance_km), 'km', 'Distance'], [clock(best.duration_min), '', 'Temps total'], best.avg_hr && [String(best.avg_hr), 'bpm', 'FC moyenne']]),
    trace: best.points?.length > 1 ? best.points : null,
  };
}

export function storyCourse(goal, profile, today, name, stamps) {
  if (!goal) return null;
  const vdot = profile?.paces?.vdot;
  const pred = vdot && goal.distance_km && !(goal.elevation_m > 300) ? predictTime(vdot, goal.distance_km * 1000) : null;
  const n = diffDays(today, goal.date);
  return {
    icon: 'course', title: goal.name, sub: formatShort(goal.date),
    facts: only([
      [n <= 0 ? 'Jour J' : `J-${n}`, '', 'Avant le départ'],
      goal.distance_km && [km(goal.distance_km), 'km', 'Distance'],
      pred && [formatTime(pred), '', 'Objectif'],
      goal.elevation_m > 0 && [String(goal.elevation_m), 'm', 'Dénivelé +'],
      stamps?.length > 0 && [`${stamps.filter((s) => s.done).length}/${stamps.length}`, '', 'Séances clés'],
      [String(bibNumber(goal)), '', 'Dossard'],
    ]).slice(0, 5),
  };
}

export function storyMois(r) {
  if (!r || !r.count) return null;
  return {
    icon: 'course', title: `Mon mois ${/^[aeiouéèêâîôûh]/i.test(r.name) ? 'd\'' : 'de '}${r.name}`, sub: 'Bilan du mois',
    facts: only([r.km > 0 && [km(r.km), 'km', 'Distance'], [String(r.count), '', 'Séances'], [String(r.activeDays), '', 'Jours actifs'], [formatDuration(r.minutes), '', 'Temps total']]),
  };
}

export { addDays };
