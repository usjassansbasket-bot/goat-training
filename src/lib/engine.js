// Moteur de proposition de séance muscu : adapte un modèle aux douleurs du jour,
// à la semaine (séances dures, objectifs proches) et aux habitudes (rotation, charges).
import { EXERCISE_BY_ID, EXERCISES, PAIN_AREAS } from './exercises.js';
import { addDays, diffDays, startOfWeek } from './dates.js';
import { goalStatus } from './goals.js';

const round25 = (kg) => Math.round(kg / 2.5) * 2.5;

// Rotation : le modèle le moins pratiqué récemment (jamais fait d'abord, puis le plus ancien).
export function pickTemplate(templates, sessions) {
  if (!templates.length) return null;
  const last = new Map();
  for (const s of sessions) {
    if (s.sport === 'muscu' && s.template_id) {
      if (!last.has(s.template_id) || last.get(s.template_id) < s.date) last.set(s.template_id, s.date);
    }
  }
  return [...templates].sort((a, b) => {
    const la = last.get(a.id) || '';
    const lb = last.get(b.id) || '';
    if (la !== lb) return la.localeCompare(lb);
    return (a.created_at || '').localeCompare(b.created_at || '');
  })[0];
}

// Dernière performance connue pour un exercice (par id ou par nom).
export function lastPerformance(sessions, exercise_id, name) {
  const list = sessions
    .filter((s) => s.sport === 'muscu')
    .sort((a, b) => b.date.localeCompare(a.date));
  for (const s of list) {
    const ex = (s.exercises || []).find((x) => (exercise_id && x.exercise_id === exercise_id) || (name && x.name === name));
    if (ex && ex.sets?.length) return { date: s.date, effort: s.effort, sets: ex.sets };
  }
  return null;
}

function substitute(ex, painful, used) {
  return EXERCISES.find(
    (e) => e.group === ex.group && e.id !== ex.id && !used.has(e.id) && !e.joints.some((j) => painful.includes(j)),
  );
}

// pains : { genou: 'legere' | 'forte', ... }
export function suggestSession({ template, templates = [], sessions = [], goals = [], pains = {}, today }) {
  const tpl = template || pickTemplate(templates, sessions);
  if (!tpl) return null;
  const reasons = [];
  const painful = Object.keys(pains).filter((k) => pains[k]);
  const strong = painful.filter((k) => pains[k] === 'forte');
  const used = new Set(tpl.exercises.map((x) => x.exercise_id));

  if (!template && templates.length > 1) reasons.push(`Rotation : c'est le tour de « ${tpl.name} ».`);

  let exercises = [];
  for (const item of tpl.exercises) {
    let ex = EXERCISE_BY_ID[item.exercise_id];
    let sets = item.sets.map((s) => ({ ...s }));
    if (!ex) continue;
    const hit = ex.joints.filter((j) => painful.includes(j));
    if (hit.length) {
      const isStrong = hit.some((j) => strong.includes(j));
      const area = hit.map((j) => PAIN_AREAS[j].toLowerCase()).join(', ');
      if (isStrong) {
        const alt = substitute(ex, painful, used);
        if (alt) {
          reasons.push(`${ex.name} remplacé par ${alt.name} (douleur : ${area}).`);
          used.add(alt.id);
          ex = alt;
          if (!alt.loaded) sets = sets.map((s) => ({ ...s, kg: 0 }));
        } else {
          reasons.push(`${ex.name} retiré (douleur forte : ${area}, pas d'alternative).`);
          continue;
        }
      } else {
        sets = sets.map((s) => ({ ...s, kg: round25(s.kg * 0.7) }));
        reasons.push(`${ex.name} : charge réduite de 30 % (gêne : ${area}).`);
      }
    } else {
      // Habitudes : reprend la dernière charge, +2,5 kg si la séance était facile et complète.
      const perf = lastPerformance(sessions, ex.id, ex.name);
      if (perf && ex.loaded) {
        const best = Math.max(...perf.sets.map((s) => Number(s.kg) || 0));
        const targetReps = Math.max(...sets.map((s) => s.reps));
        const allDone = perf.sets.every((s) => s.reps >= targetReps);
        if (best > 0) {
          const kg = allDone && perf.effort <= 7 ? best + 2.5 : best;
          if (kg !== sets[0]?.kg) {
            reasons.push(kg > best ? `${ex.name} : +2,5 kg (dernière séance réussie).` : `${ex.name} : reprise à ${kg} kg.`);
          }
          sets = sets.map((s) => ({ ...s, kg }));
        }
      }
    }
    exercises.push({ exercise_id: ex.id, name: ex.name, group: ex.group, sets });
  }

  // Semaine : séance dure (effort ≥ 8) hier ou aujourd'hui -> une série de moins.
  const yesterday = addDays(today, -1);
  const hard = sessions.find((s) => (s.date === today || s.date === yesterday) && s.sport !== 'muscu' && Number(s.effort) >= 8);
  if (hard) {
    exercises = exercises.map((x) => ({ ...x, sets: x.sets.length > 1 ? x.sets.slice(0, -1) : x.sets }));
    reasons.push(`Une série de moins par exercice : séance dure ${hard.date === today ? "aujourd'hui" : 'hier'}.`);
  }

  // Objectif A ou B dans les 10 jours -> volume réduit (environ 40 % de séries en moins), pas de hausse de charge.
  const near = goals
    .filter((g) => g.priority !== 'C' && goalStatus(g, today).code === 'a_venir' && diffDays(today, g.date) <= 10)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  if (near) {
    exercises = exercises.map((x) => {
      const keep = Math.max(1, Math.round(x.sets.length * 0.6));
      return { ...x, sets: x.sets.slice(0, keep) };
    });
    reasons.push(`Volume réduit : ${near.name} dans ${diffDays(today, near.date)} jours.`);
  }

  // Fréquence : déjà 3 séances muscu cette semaine -> séance courte (3 exercices max).
  const weekStart = startOfWeek(today);
  const muscuThisWeek = sessions.filter((s) => s.sport === 'muscu' && s.date >= weekStart && s.date <= today).length;
  if (muscuThisWeek >= 3) {
    exercises = exercises.slice(0, 3);
    reasons.push(`Déjà ${muscuThisWeek} séances muscu cette semaine : séance courte.`);
  }

  if (!reasons.length) reasons.push('Rien à adapter : séance du modèle telle quelle.');
  return { template: tpl, exercises, reasons };
}
