// Garde-fou blessure, suivi des douleurs dans le temps, cycle menstruel et « pourquoi cette séance ».
import { addDays, diffDays, startOfWeek, formatDuration } from './dates.js';
import { formRatio } from './load.js';
import { weekTarget, SOURCE_LABEL } from './target.js';
import { zonesOf, spotNames } from './muscles.js';
import { PAIN_AREAS } from './exercises.js';
import { PHASES, WORKOUT_TYPES } from './program.js';
import { PHASE_TEXT } from './pause.js';

export const GUARD_ORDER = ['ok', 'orange', 'rouge'];
const worst = (list) => list.reduce((a, c) => (GUARD_ORDER.indexOf(c.level) > GUARD_ORDER.indexOf(a) ? c.level : a), 'ok');
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const isPlan = (t) => t.source === 'plan' || t.source === 'plan_a_venir';

// Ressenti donné par l'athlète : il vaut une semaine.
export const FEELS = { bien: 'Je me sens bien', moyen: 'Normal', fatigue: 'Fatigue' };
export const activeFeel = (feel, today) => (feel?.date && feel.date <= today && diffDays(feel.date, today) < 7 && FEELS[feel.v] ? feel.v : null);

/**
 * Contrôles anti-blessure. Chaque contrôle : { id, level: 'ok' | 'orange' | 'rouge', title, text }.
 * On compare au plan visé (ou à la semaine normale) : le risque monte quand on le dépasse, pas quand on le suit.
 * settings : { base_km, feel: { v, date } } ; ctx : { program, profile, planning }.
 */
export function injuryGuard(sessions, today, { painLog = {}, program = null, profile = null, planning = null, settings = {} } = {}) {
  const checks = [];
  const from = addDays(today, -6);
  const target = weekTarget({ sessions, today, program, profile, planning, baseKm: settings?.base_km });
  const ref = SOURCE_LABEL[target.source];
  const week = sessions.filter((s) => s.date >= from && s.date <= today);
  const runs = week.filter((s) => s.sport === 'course');
  const trends = painTrends(painLog, today).filter((p) => p.days14 >= 3);
  const hurts = trends.length > 0 || Object.entries(painLog || {}).some(([d, z]) => d >= from && d <= today && Object.values(z).includes('forte'));
  const feel = activeFeel(settings?.feel, today);
  // « Je me sens bien » baisse d'un cran les alertes de charge, jamais celles de douleur.
  const ease = (level, risk) => (feel !== 'bien' || hurts ? { level, risk } : level === 'rouge' ? { level: 'orange', risk: Math.min(risk, 0.6) } : { level: 'ok', risk: Math.min(risk, 0.4) });

  // 1. Temps de course : 7 derniers jours contre le plan ou la semaine normale.
  const min7 = Math.round(runs.reduce((a, s) => a + (Number(s.duration_min) || 0), 0));
  if (target.run >= 20) {
    const r = min7 / target.run;
    const over = min7 - target.run;
    const lv = r > 1.5 && over > 45 ? 'rouge' : r > 1.25 && over > 25 ? 'orange' : 'ok';
    const what = `${formatDuration(min7) || '0 min'} de course en 7 jours, pour ${formatDuration(Math.round(target.run))} ${isPlan(target) ? 'prévues par' : 'dans'} ${ref}`;
    checks.push({ id: 'volume', ...ease(lv, clamp01((r - 0.9) / 0.7)), title: isPlan(target) ? 'Course par rapport au plan' : 'Course de la semaine',
      text: lv === 'ok' ? `${what} : ${r < 0.8 ? 'il te reste de la marge' : 'tu es dans les clous'}.` : `${what} : tu dépasses de ${Math.round((r - 1) * 100)} %. Garde les prochains jours faciles.` });
  } else if (week.length || target.isShort) {
    if (min7 > 0) checks.push({ id: 'volume', level: 'ok', risk: 0.2, title: 'Je fais connaissance', text: 'Pas encore assez de recul pour juger ta charge. Règle ta semaine normale, ou suis un programme : la comparaison devient juste tout de suite.' });
  }

  // 2. Charge globale, tous sports (durée × effort).
  const f = formRatio(sessions, today, target);
  if (f.ratio != null && week.length) {
    const over = f.acute - target.load;
    const lv = f.ratio > 1.6 && over > 250 ? 'rouge' : f.ratio > 1.3 && over > 120 ? 'orange' : 'ok';
    checks.push({ id: 'charge', ...ease(lv, clamp01((f.ratio - 0.9) / 0.8)), title: 'Charge tous sports',
      text: `${Math.round(f.ratio * 100)} % ${f.of} (durée × effort ressenti)${lv === 'ok' ? '.' : ' : prévois un jour de repos ou très facile.'}` });
  }

  // 3. Sortie la plus longue contre la plus longue des 30 jours d'avant (étude sur 5 205 coureurs, BJSM 2025).
  const jump = longRunJump(sessions, runs, target);
  if (jump) {
    const { r, isPlanned } = jump;
    const lv = r <= 1.1 || jump.over < 10 || isPlanned ? 'ok' : r > 2 && jump.over > 30 ? 'rouge' : 'orange';
    checks.push({ id: 'longue', level: lv, risk: lv === 'ok' ? clamp01(r > 1.1 ? 0.3 : (r - 0.7) / 2) : clamp01(0.45 + (r - 1.1) / 2.5), title: 'Sortie la plus longue',
      text: r <= 1.1 || jump.over < 10 ? `${jump.min} min, dans la continuité de tes sorties (${jump.before} min au plus sur 30 jours).`
        : isPlanned ? `${jump.min} min contre ${jump.before} avant : c'est un cap, mais il est prévu par ton plan. Récupère bien.`
          : `${jump.min} min contre ${jump.before} au plus sur les 30 jours d'avant. C'est ce saut sur une seule sortie qui est le plus lié aux blessures : reste sous +10 %.` });
  }

  // 4. Deux jours durs d'affilée (effort 8 ou plus, ou match).
  const hard = new Set(week.filter((s) => Number(s.effort) >= 8 || s.subtype === 'match').map((s) => s.date));
  const back2back = [...hard].some((d) => hard.has(addDays(d, 1)));
  if (week.length) {
    checks.push({ id: 'enchainement', level: back2back ? 'orange' : 'ok', risk: back2back ? 0.55 : 0.1, title: 'Séances dures',
      text: back2back ? 'Deux jours durs d\'affilée cette semaine : laisse au moins 48 h entre deux grosses séances.' : 'Tes séances dures sont bien espacées.' });
  }

  // 5. Jours sans repos.
  const active = new Set(sessions.map((s) => s.date));
  let streak = 0;
  for (let d = today; active.has(d) && streak < 30; d = addDays(d, -1)) streak++;
  if (streak >= 3 || sessions.some((s) => s.date >= addDays(today, -13))) {
    checks.push({ id: 'repos', level: streak >= 10 ? 'orange' : 'ok', risk: clamp01(streak / 16), title: 'Jours de repos',
      text: streak >= 10 ? `${streak} jours d'affilée sans repos : programme une vraie journée off.` : streak >= 3 ? `${streak} jours d'affilée d'activité : pense au repos dans les jours qui viennent.` : 'Tu prends des jours de repos : parfait.' });
  }

  // 6. Ressenti.
  if (feel === 'fatigue') checks.push({ id: 'ressenti', level: 'orange', risk: 0.55, title: 'Fatigue ressentie', text: 'Ton ressenti compte autant que les chiffres : garde du facile et dors, même si tu es dans le plan.' });

  // 7. Douleurs qui reviennent.
  for (const p of trends) {
    checks.push({ id: `douleur-${p.zone}`, zone: p.zone, level: p.forte14 ? 'rouge' : 'orange', risk: p.forte14 ? 0.85 : 0.55, title: `${p.label} : douleur qui revient`,
      text: `Signalée ${p.days14} jours sur les 14 derniers. ${p.forte14 ? 'Douleur forte : stop course sur cette zone et avis médical si ça dure.' : 'Allège et suis le plan de reprise proposé.'}` });
  }

  const level = worst(checks);
  // Repère global 0–100 : surtout le pire contrôle, un peu la moyenne ; jamais en dessous du palier de couleur.
  let score = 0;
  if (checks.length) {
    const rs = checks.map((c) => c.risk ?? 0);
    score = 0.7 * Math.max(...rs) + 0.3 * (rs.reduce((a, b) => a + b, 0) / rs.length);
    score = Math.max(score, level === 'rouge' ? 0.78 : level === 'orange' ? 0.5 : 0);
    if (level === 'ok') score = Math.min(score, 0.45);
    if (level === 'orange') score = Math.min(score, 0.74);
  }
  return { checks, level, score: Math.round(score * 100), alerts: checks.filter((c) => c.level !== 'ok'), target, feel, isFeelIgnored: feel === 'bien' && hurts };
}

// Plus longue sortie des 7 derniers jours, comparée à la plus longue des 30 jours qui la précèdent.
function longRunJump(sessions, runs, target) {
  const top = runs.reduce((a, s) => ((Number(s.duration_min) || 0) > (Number(a?.duration_min) || 0) ? s : a), null);
  if (!top || target.isShort) return null;
  const min = Math.round(Number(top.duration_min));
  const before = Math.round(Math.max(0, ...sessions.filter((s) => s !== top && s.sport === 'course' && s.date >= addDays(top.date, -30) && s.date < top.date).map((s) => Number(s.duration_min) || 0)));
  if (before < 20) return null;
  return { min, before, r: min / before, over: min - before, isPlanned: target.longest > 0 && min <= target.longest * 1.1 };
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

// Muscles signalés : les zones en découlent ; le détail est gardé dans le journal (clé _m).
export function logSpots(prefs, date, spots) {
  const clean = Object.fromEntries(Object.entries(spots || {}).filter(([, v]) => v));
  const out = logPains(prefs, date, zonesOf(clean));
  if (out.pain_log[date]) out.pain_log[date] = { ...out.pain_log[date], _m: clean };
  return { ...out, pains: { ...out.pains, spots: clean } };
}
// Douleurs du jour : { pains: zones, spots: muscles }.
export const painsOf = (prefs, date) => (prefs?.pains?.date === date ? { pains: prefs.pains.zones || {}, spots: prefs.pains.spots || {} } : { pains: {}, spots: {} });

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
      muscles: spotNames([...new Set(in28.flatMap((d) => Object.keys(log[d]._m || {})))].filter((m) => zonesOf({ [m]: 'legere' })[zone])),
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
  cuisse: {
    steps: [
      { title: 'Calmer', text: '3 à 5 jours sans vitesse ni côtes. Marche et vélo doux si ça ne fait pas mal. Pas d\'étirement forcé.' },
      { title: 'Renforcer', text: 'Ponts, d\'abord tenus puis sur une jambe, 3 fois par semaine.' },
      { title: 'Retester', text: 'Footing court et plat quand marcher vite et monter les escaliers ne fait plus mal.' },
      { title: 'Reprendre', text: 'Volume d\'abord, vitesse en dernier, sur 2 à 3 semaines.' },
    ],
    consult: 'Claquement, gros bleu, creux dans le muscle, ou fourmillements dans la jambe.',
  },
  jambe: {
    steps: [
      { title: 'Calmer', text: 'Pas de course tant que tu n\'as pas eu 2 jours de marche sans douleur. Vélo ou natation à la place.' },
      { title: 'Renforcer', text: 'Montées sur pointe genou plié et relevés de pointes, 3 fois par semaine.' },
      { title: 'Retester', text: 'Alterne marche et course sur sol souple, un jour sur deux.' },
      { title: 'Reprendre', text: 'Rallonge avant d\'accélérer. Côtes et vitesse en dernier.' },
    ],
    consult: 'Point très précis sur l\'os, douleur la nuit ou au repos (fracture de fatigue possible), ou mollet gonflé, chaud et rouge (urgence).',
  },
  pied: {
    steps: [
      { title: 'Calmer', text: 'Raccourcis les sorties, évite pieds nus sur sol dur et les chaussures usées.' },
      { title: 'Renforcer', text: 'Montées lentes sur pointe avec une serviette sous les orteils, un jour sur deux.' },
      { title: 'Mobiliser', text: 'Étire la voûte et le mollet avant les premiers pas du matin.' },
      { title: 'Reprendre', text: 'Footings courts et plats, puis rallonge si le lendemain matin reste calme.' },
    ],
    consult: 'Point précis sur l\'os, douleur la nuit, fourmillements, ou pas de mieux en 6 semaines.',
  },
  tronc: {
    steps: [
      { title: 'Adapter', text: 'Course facile possible si elle ne réveille rien. Allège le gainage et le haut du corps.' },
      { title: 'Renforcer', text: 'Dead bug et bird dog, lentement, sans douleur.' },
      { title: 'Reprendre', text: 'Charges et rotations quand rire, tousser et se retourner ne font plus mal.' },
    ],
    consult: 'Douleur dans la poitrine à l\'effort ou qui serre : appelle le 15. Aussi si tu as du mal à respirer ou de la fièvre.',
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
