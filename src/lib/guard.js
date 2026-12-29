// Garde-fou blessure, suivi des douleurs dans le temps, cycle menstruel et « pourquoi cette séance ».
import { addDays, diffDays, startOfWeek } from './dates.js';
import { formRatio } from './load.js';
import { PAIN_AREAS } from './exercises.js';
import { PHASES, WORKOUT_TYPES } from './program.js';
import { PHASE_TEXT } from './pause.js';

export const GUARD_ORDER = ['ok', 'orange', 'rouge'];
const worst = (list) => list.reduce((a, c) => (GUARD_ORDER.indexOf(c.level) > GUARD_ORDER.indexOf(a) ? c.level : a), 'ok');
const sumKm = (sessions, from, to) => sessions.filter((s) => s.sport === 'course' && s.date >= from && s.date <= to).reduce((a, s) => a + (Number(s.distance_km) || 0), 0);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const pct = (r) => `${r >= 1 ? '+' : ''}${Math.round((r - 1) * 100)} %`;

/**
 * Contrôles anti-blessure. Chaque contrôle : { id, level: 'ok' | 'orange' | 'rouge', title, text }.
 * Seuls les contrôles qui ont assez de données sont renvoyés.
 */
export function injuryGuard(sessions, today, { painLog = {} } = {}) {
  const checks = [];

  // 1. Volume de course : 7 derniers jours contre la moyenne des 4 semaines d'avant.
  const km7 = sumKm(sessions, addDays(today, -6), today);
  const avg4 = sumKm(sessions, addDays(today, -34), addDays(today, -7)) / 4;
  if (avg4 >= 5) {
    const r = km7 / avg4;
    const lv = r > 1.5 && km7 - avg4 > 5 ? 'rouge' : r > 1.25 && km7 - avg4 > 4 ? 'orange' : 'ok';
    checks.push({ id: 'volume', level: lv, risk: clamp01((r - 0.9) / 0.7), title: 'Kilomètres de la semaine',
      text: lv === 'ok' ? `${Math.round(km7)} km, ${pct(r)} par rapport à ton habitude : ${r < 0.8 ? 'semaine plus calme, parfait pour récupérer' : 'progression saine'}.`
        : `${Math.round(km7)} km, ${pct(r)} par rapport à ton habitude (${Math.round(avg4)} km). Au-delà de +25 %, le risque de blessure grimpe : garde les prochains jours faciles.` });
  } else if (km7 > 15) {
    checks.push({ id: 'volume', level: 'orange', risk: 0.55, title: 'Reprise rapide', text: `${Math.round(km7)} km en 7 jours après une période calme : augmente par petites marches.` });
  }

  // 2. Charge globale (tous sports) : ratio 7 jours / 4 semaines.
  const f = formRatio(sessions, today);
  if (f.ratio != null) {
    const lv = f.ratio > 1.5 ? 'rouge' : f.ratio > 1.3 ? 'orange' : 'ok';
    checks.push({ id: 'charge', level: lv, risk: clamp01((f.ratio - 0.85) / 0.75), title: 'Charge tous sports',
      text: lv === 'ok' ? `${Math.round(f.ratio * 100)} % de ton habitude : équilibré.` : `${Math.round(f.ratio * 100)} % de ton habitude : forte hausse, prévois un jour de repos ou très facile.` });
  }

  // 3. Deux jours durs d'affilée (effort 8 ou plus, ou match).
  const hard = new Set(sessions.filter((s) => s.date >= addDays(today, -6) && s.date <= today && (Number(s.effort) >= 8 || s.subtype === 'match')).map((s) => s.date));
  const back2back = [...hard].some((d) => hard.has(addDays(d, 1)));
  if (sessions.some((s) => s.date >= addDays(today, -6))) {
    checks.push({ id: 'enchainement', level: back2back ? 'orange' : 'ok', risk: back2back ? 0.55 : 0.1, title: 'Séances dures',
      text: back2back ? 'Deux jours durs d\'affilée cette semaine : laisse au moins 48 h entre deux grosses séances.' : 'Tes séances dures sont bien espacées.' });
  }

  // 4. Jours sans repos.
  const active = new Set(sessions.map((s) => s.date));
  let streak = 0;
  for (let d = today; active.has(d) && streak < 30; d = addDays(d, -1)) streak++;
  if (streak >= 3 || sessions.some((s) => s.date >= addDays(today, -13))) {
    checks.push({ id: 'repos', level: streak >= 10 ? 'orange' : 'ok', risk: clamp01(streak / 16), title: 'Jours de repos',
      text: streak >= 10 ? `${streak} jours d'affilée sans repos : programme une vraie journée off.` : streak >= 3 ? `${streak} jours d'affilée d'activité : pense au repos dans les jours qui viennent.` : 'Tu prends des jours de repos : parfait.' });
  }

  // 5. Sortie longue qui s'allonge trop vite.
  const longest = (from, to) => Math.max(0, ...sessions.filter((s) => s.sport === 'course' && s.date >= from && s.date <= to).map((s) => Number(s.duration_min) || 0));
  const l7 = longest(addDays(today, -6), today);
  const l28 = longest(addDays(today, -34), addDays(today, -7));
  if (l28 >= 30 && l7 > 0) {
    const lv = l7 > l28 * 1.3 && l7 - l28 > 15 ? 'orange' : 'ok';
    checks.push({ id: 'longue', level: lv, risk: clamp01((l7 / l28 - 0.9) / 0.6), title: 'Sortie la plus longue',
      text: lv === 'ok' ? `${l7} min cette semaine, dans la continuité de tes sorties (${l28} min).` : `${l7} min contre ${l28} min avant : allonge la sortie longue de 10 à 15 min par semaine maximum.` });
  }

  // 6. Douleurs qui reviennent.
  const trends = painTrends(painLog, today).filter((p) => p.days14 >= 3);
  for (const p of trends) {
    checks.push({ id: `douleur-${p.zone}`, zone: p.zone, level: p.forte14 ? 'rouge' : 'orange', risk: p.forte14 ? 0.85 : 0.55, title: `${p.label} : douleur qui revient`,
      text: `Signalée ${p.days14} jours sur les 14 derniers. ${p.forte14 ? 'Douleur forte : stop course sur cette zone et avis médical si ça dure.' : 'Allège et suis le plan de reprise proposé.'}` });
  }

  const level = worst(checks);
  // Score global 0–100 : surtout le pire contrôle, un peu la moyenne ; jamais en dessous du palier de couleur.
  let score = 0;
  if (checks.length) {
    const rs = checks.map((c) => c.risk ?? 0);
    score = 0.7 * Math.max(...rs) + 0.3 * (rs.reduce((a, b) => a + b, 0) / rs.length);
    score = Math.max(score, level === 'rouge' ? 0.78 : level === 'orange' ? 0.5 : 0);
    if (level === 'ok') score = Math.min(score, 0.45);
    if (level === 'orange') score = Math.min(score, 0.74);
  }
  return { checks, level, score: Math.round(score * 100), alerts: checks.filter((c) => c.level !== 'ok') };
}

// ---------- Douleurs dans le temps ----------

// Enregistre les douleurs du jour, et garde 4 mois d'historique.
export function logPains(prefs, date, zones) {
  const log = { ...(prefs?.pain_log || {}) };
  const clean = Object.fromEntries(Object.entries(zones || {}).filter(([, v]) => v));
  if (Object.keys(clean).length) log[date] = clean;
  else delete log[date];
  const limit = addDays(date, -120);
  for (const d of Object.keys(log)) if (d < limit) delete log[d];
  return { pains: { date, zones }, pain_log: log };
}

/**
 * Tendance par zone sur 28 jours : jours signalés, dont douleurs fortes, et sens (en hausse, stable, en baisse, disparue).
 */
export function painTrends(log, today) {
  const dates = Object.keys(log || {}).filter((d) => d <= today && d >= addDays(today, -60));
  const out = [];
  for (const zone of Object.keys(PAIN_AREAS)) {
    const days = dates.filter((d) => log[d][zone]).sort();
    if (!days.length) continue;
    const in28 = days.filter((d) => d >= addDays(today, -27));
    const last = days[days.length - 1];
    const recent = days.filter((d) => d >= addDays(today, -6)).length;
    const prev = days.filter((d) => d < addDays(today, -6) && d >= addDays(today, -27)).length;
    const trend = diffDays(last, today) > 10 ? 'disparue' : recent / 7 > (prev / 21) * 1.3 ? 'en_hausse' : recent / 7 < (prev / 21) * 0.7 ? 'en_baisse' : 'stable';
    out.push({
      zone, label: PAIN_AREAS[zone], last, trend,
      days28: in28.length,
      days14: days.filter((d) => d >= addDays(today, -13)).length,
      forte14: days.filter((d) => d >= addDays(today, -13) && log[d][zone] === 'forte').length,
      series: Array.from({ length: 28 }, (_, i) => { const d = addDays(today, i - 27); const v = log[d]?.[zone]; return v === 'forte' ? 2 : v ? 1 : 0; }),
    });
  }
  return out.sort((a, b) => b.days14 - a.days14 || b.last.localeCompare(a.last));
}

export const TREND_LABEL = { en_hausse: 'En hausse', stable: 'Stable', en_baisse: 'En baisse', disparue: 'Disparue' };

// Plan de reprise par zone : étapes simples, et quand consulter.
export const PAIN_PLAN = {
  genou: {
    steps: [
      { title: 'Calmer', text: '2 à 3 jours sans course. Vélo ou marche si ça ne fait pas mal.' },
      { title: 'Renforcer', text: 'Hanches et fessiers 3 fois par semaine (pont, coquillage, montée sur banc) : un genou qui rentre vient souvent de hanches faibles.' },
      { title: 'Retester', text: 'Footing de 20 min sur le plat quand escaliers et squat léger ne font plus mal.' },
      { title: 'Reprendre', text: 'Volume à 50 % puis +20 % par semaine. Évite les descentes et le fractionné 2 semaines.' },
    ],
    consult: 'Gonflement, blocage, ou douleur qui dure plus de 2 semaines.',
  },
  cheville: {
    steps: [
      { title: 'Calmer', text: 'Pas de course tant que la marche fait mal. Glace 10 min si gonflement.' },
      { title: 'Mobiliser', text: 'Cercles de cheville et montées sur pointe sans douleur, tous les jours.' },
      { title: 'Équilibre', text: 'Tenir sur un pied 30 s, yeux ouverts puis fermés : la proprioception évite la récidive.' },
      { title: 'Reprendre', text: 'Footing court sur terrain plat et régulier, pas de trail ni de pavés au début.' },
    ],
    consult: 'Entorse avec gros gonflement, impossible de poser le pied, ou douleur au tendon d\'Achille le matin.',
  },
  hanche: {
    steps: [
      { title: 'Calmer', text: 'Réduis le volume de moitié, supprime côtes et fractionné quelques jours.' },
      { title: 'Renforcer', text: 'Moyen fessier : coquillage, pont une jambe, planche latérale, 3 fois par semaine.' },
      { title: 'Mobiliser', text: 'Étirements doux des fléchisseurs de hanche et du piriforme après chaque sortie.' },
      { title: 'Reprendre', text: 'Volume normal quand une sortie de 40 min passe sans gêne le lendemain.' },
    ],
    consult: 'Douleur à l\'aine, la nuit, ou qui t\'oblige à boiter.',
  },
  bas_du_dos: {
    steps: [
      { title: 'Bouger', text: 'Le repos complet aide peu : marche et footing très facile si la douleur reste faible.' },
      { title: 'Gainage', text: 'Bird dog, dead bug, planche : 10 min, 3 fois par semaine.' },
      { title: 'Mobiliser', text: 'Chat-vache, posture de l\'enfant et torsions douces chaque jour.' },
      { title: 'Reprendre', text: 'Sorties plus longues quand 30 min passent sans raideur le lendemain.' },
    ],
    consult: 'Douleur qui descend dans la jambe, fourmillements, ou perte de force.',
  },
  epaule: {
    steps: [
      { title: 'Adapter', text: 'Course possible. En renfo, évite les appuis sur les mains et les charges au-dessus de la tête.' },
      { title: 'Renforcer', text: 'Rotations externes à l\'élastique et tirage léger, sans douleur.' },
      { title: 'Reprendre', text: 'Pompes et planches quand les mouvements du quotidien ne font plus mal.' },
    ],
    consult: 'Douleur la nuit ou impossible de lever le bras.',
  },
  coude_poignet: {
    steps: [
      { title: 'Adapter', text: 'Course possible. En renfo, planche sur les avant-bras plutôt que sur les mains.' },
      { title: 'Soulager', text: 'Évite de porter lourd quelques jours, mobilise doucement le poignet.' },
      { title: 'Reprendre', text: 'Appuis sur les mains progressivement, sans douleur.' },
    ],
    consult: 'Gonflement, perte de force de la main ou douleur qui dure plus de 2 semaines.',
  },
};

// ---------- Cycle menstruel (option) ----------

export const CYCLE_PHASES = {
  regles: { label: 'Règles', tip: 'Écoute-toi : si fatigue ou douleurs, garde le footing et allège l\'intensité. Le mouvement soulage souvent.' },
  folliculaire: { label: 'Phase folliculaire', tip: 'Bonne fenêtre pour l\'intensité : c\'est souvent là que le fractionné passe le mieux.' },
  ovulation: { label: 'Ovulation', tip: 'Énergie souvent haute. Échauffe-toi bien : les articulations sont un peu plus laxes.' },
  luteale: { label: 'Phase lutéale', tip: 'Effort ressenti plus haut et chaleur moins bien supportée : hydrate-toi et accepte de ralentir un peu.' },
};

export function cyclePhase(cycle, date) {
  if (!cycle?.enabled || !cycle.start) return null;
  const len = Math.min(40, Math.max(21, Number(cycle.length) || 28));
  const period = Math.min(8, Math.max(2, Number(cycle.period) || 5));
  const diff = diffDays(cycle.start, date);
  const day = ((diff % len) + len) % len + 1;
  const ovu = len - 14;
  const key = day <= period ? 'regles' : day < ovu - 1 ? 'folliculaire' : day <= ovu + 1 ? 'ovulation' : 'luteale';
  return { key, day, length: len, ...CYCLE_PHASES[key], next: addDays(date, len - day + 1) };
}

// ---------- Pourquoi cette séance ? ----------

const ROLE = {
  footing: 'Construire l\'endurance de base. À allure où tu peux parler en phrases complètes : c\'est elle qui fait 80 % des progrès.',
  sortie_longue: 'Habituer le corps à durer : cœur, muscles, tendons et réserves d\'énergie. La durée compte, pas la vitesse.',
  fractionne: 'Faire monter la VMA et la vitesse : des efforts courts et intenses, séparés de récupérations.',
  seuil: 'Repousser le moment où ça brûle : tenir longtemps un rythme soutenu mais contrôlé.',
  cotes: 'Renforcer les jambes et la foulée, avec moins de chocs que sur le plat.',
  competition: 'Le jour J : tout le travail des semaines passées sert maintenant.',
  renfo: 'Rendre la foulée plus solide et protéger tendons, genoux et hanches.',
};
const HARD = new Set(['fractionne', 'seuil', 'cotes', 'sortie_longue', 'competition']);

/**
 * Explication d'une séance : son rôle, sa place dans le plan, pourquoi ce jour-là, et ce qui a été ajusté.
 * Renvoie une liste de { title, text }.
 */
export function explainWorkout(item, { program = null, adapted = null, guard = null, cycle = null } = {}) {
  const w = item?.workout || item;
  if (!w) return [];
  const out = [];
  out.push({ title: 'Son rôle', text: w.why && !w.reprise && !w.compressed ? w.why : ROLE[w.subtype] || ROLE.footing });

  if (program && w.week != null && w.phase) {
    const weekN = Number(w.week) + 1;
    out.push({ title: 'Sa place dans ton plan', text: `Semaine ${weekN} sur ${program.weeks} · ${PHASES[w.phase] || ''}. ${PHASE_TEXT[w.phase] || ''}`.trim() });
  }

  if (program && w.date) {
    const monday = startOfWeek(w.date);
    const week = program.workouts.filter((x) => x.date >= monday && x.date <= addDays(monday, 6) && !x.skipped && x.id !== w.id);
    const near = (d) => program.workouts.find((x) => x.date === d && !x.skipped && HARD.has(x.subtype));
    let why = null;
    if (['fractionne', 'seuil', 'cotes'].includes(w.subtype)) {
      const long = week.find((x) => x.subtype === 'sortie_longue');
      const gap = long ? Math.abs(diffDays(w.date, long.date)) : null;
      why = gap != null ? `À ${gap} jour${gap > 1 ? 's' : ''} de ta sortie longue, pour arriver frais aux deux séances clés.` : 'Placée sur un jour où tu arrives reposé.';
    } else if (w.subtype === 'sortie_longue') {
      why = ['6', '0'].includes(String(new Date(`${w.date}T12:00:00`).getDay())) ? 'Le week-end, quand tu as le plus de temps et que tu peux récupérer derrière.' : 'Sur ton jour le plus libre de la semaine.';
    } else if (w.subtype === 'footing') {
      why = near(addDays(w.date, -1)) || near(addDays(w.date, 1)) ? 'Entre deux séances plus dures : récupérer en bougeant, sans fatigue en plus.' : 'Un jour calme pour faire du volume sans t\'user.';
    } else if (w.subtype === 'renfo') {
      why = 'Loin de la veille de tes séances clés, pour ne pas les arriver avec des jambes lourdes.';
    } else if (w.subtype === 'rando') {
      why = 'Un jour sans course : tu travailles l\'endurance en marchant, sans choc.';
    }
    if (why) out.push({ title: 'Pourquoi ce jour-là', text: why });
  }

  const adjusted = [];
  if (w.reprise) adjusted.push(`Reprise progressive : semaine ${w.reprise.step} sur ${w.reprise.of}, volume à ${Math.round(w.reprise.factor * 100)} %.`);
  if (w.compressed) adjusted.push('Semaine chargée : version raccourcie, on garde l\'essentiel.');
  if (w.from_subtype) adjusted.push(`Prévu au départ : ${(WORKOUT_TYPES[w.from_subtype] || w.from_subtype).toLowerCase()}, remplacé par un footing le temps de la reprise.`);
  if (adapted?.changed || adapted?.notes?.length) adjusted.push(...(adapted.notes || []), ...(adapted.changed && !adapted.notes?.length ? ['Séance allégée selon ta forme du jour.'] : []));
  if (guard?.level === 'rouge' && HARD.has(w.subtype) && w.subtype !== 'competition') adjusted.push(`Garde-fou : ${guard.alerts[0]?.title.toLowerCase()} à surveiller, la séance est allégée.`);
  if (cycle) adjusted.push(`${cycle.label} (jour ${cycle.day}) : ${cycle.tip}`);
  if (adjusted.length) out.push({ title: 'Ajusté pour toi', text: adjusted.join(' ') });
  return out;
}
