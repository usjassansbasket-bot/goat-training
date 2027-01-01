// Renfo : séances construites selon le sport, le matériel, les douleurs et la semaine.
// Mobilité : routines courtes guidées (échauffement, retour au calme, réveil, soir).
import { EXERCISE_BY_ID, PAIN_AREAS, isTimed } from './exercises.js';
import { FIGURES } from './figures.js';
import { SPOTS, spotNames } from './muscles.js';
import { EQUIP, equipSet } from './equip.js';
import { INJURIES, stageExercises, injurySession } from './injuries.js';

export { EQUIP, equipSet };

// Chaque séance est une suite de « postes » ; pour chaque poste, les exercices possibles du plus chargé au plus simple.
export const FOCUS = {
  force: {
    label: 'Force des jambes', short: 'Force', why: 'Des jambes plus fortes : foulée plus économique et moins de blessures.',
    slots: [
      ['squat', 'goblet_squat', 'split_squat', 'squat_pdc'],
      ['souleve_roumain', 'hip_thrust', 'nordic', 'pont_une_jambe'],
      ['fentes', 'step_up', 'fentes_arriere'],
      ['mollets', 'mollets_excentriques', 'pointes_une_jambe'],
      ['leg_curl', 'nordic', 'pont_fessier'],
      ['pallof', 'dead_bug', 'gainage'],
    ],
  },
  // Sans faiblesse particulière : hanches et tronc d'abord (essai Run RCT, BJSM 2024), puis une jambe à la fois, du genou au mollet.
  prevention: {
    label: 'Prévention coureur', short: 'Prévention',
    why: 'Rien ne te fait mal ? Le tour complet des zones qui lâchent chez le coureur : hanches, gainage, genoux, mollets, ischios. 2 fois par semaine, toute l\'année.',
    source: ['Hanches et gainage chez les coureurs débutants (essai 2024)', 'https://www.pubmed.gov/38261240/'],
    slots: [
      ['marche_laterale', 'abduction', 'abduction_allongee'],
      ['descente_marche', 'fentes_arriere'],
      ['gainage_lateral', 'gainage'],
      ['mollets_flechis', 'pointes_une_jambe'],
      ['pont_une_jambe', 'pont_long'],
      ['dead_bug', 'bird_dog'],
    ],
  },
  // Descente (freinage des cuisses), montée, appuis instables, mollets, tronc.
  trail: {
    label: 'Spécial trail', short: 'Trail',
    why: 'Freiner en descente, pousser en montée, tenir sur un sol qui bouge. Descends lentement, en 3 à 4 secondes. Les premières fois, attends-toi à des courbatures : garde 2 jours avant une grosse sortie.',
    source: ['Descentes et fatigue des cuisses (revue 2020)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7674385/'],
    slots: [
      ['descente_marche', 'fentes_arriere'],
      ['step_up', 'split_squat', 'fentes', 'squat_pdc'],
      ['sauts_lateraux', 'equilibre'],
      ['mollets_excentriques', 'pointes_une_jambe', 'mollets_maintien'],
      ['gainage_lateral', 'gainage'],
      ['souleve_roumain', 'deadlift_une_jambe', 'pont_une_jambe'],
    ],
  },
  // Reste de périostite : mollets et tibia progressifs, hanches, sans aucun saut. Si le tibia tire, les versions douces prennent le relais.
  periostite: {
    label: 'Spécial périostite', short: 'Périostite',
    why: 'Tibia fragile : mollets, avant de jambe, voûte du pied et hanches, sans saut. La douleur reste à 3 sur 10 maximum, et rien de plus le lendemain matin.',
    source: ['Renfo des hanches et périostite (essai 2024)', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11520670/'],
    slots: [
      ['mollets_flechis', 'mollets_maintien'],
      ['pointes_mur'],
      ['bassin_marche', 'abduction_allongee'],
      ['pied_court'],
      ['equilibre'],
      ['pont_une_jambe', 'gainage_lateral'],
    ],
  },
  pieds: {
    label: 'Pieds, chevilles et mollets', short: 'Pieds', why: 'Tendons et chevilles solides : la base du coureur, contre tendinites et entorses.',
    slots: [
      ['mollets_excentriques', 'mollets'],
      ['pointes_une_jambe'],
      ['equilibre'],
      ['sautillements', 'marche_talons'],
      ['marche_talons', 'equilibre'],
      ['gainage', 'dead_bug'],
    ],
  },
  hanches: {
    label: 'Hanches et gainage', short: 'Hanches', why: 'Un bassin stable : les genoux restent dans l\'axe à chaque foulée.',
    slots: [
      ['hip_thrust', 'pont_une_jambe'],
      ['marche_laterale', 'abduction', 'clamshell'],
      ['copenhague', 'clamshell'],
      ['gainage'],
      ['gainage_lateral'],
      ['pallof', 'bird_dog', 'dead_bug'],
    ],
  },
  explosif: {
    label: 'Explosivité', short: 'Sauts', why: 'Des sauts courts pour le rebond : appuis plus vifs en course, détente au basket.',
    slots: [
      ['squat_saute'],
      ['kettlebell_swing', 'fentes_sautees'],
      ['sauts_lateraux', 'sautillements'],
      ['split_squat', 'fentes_arriere'],
      ['mollets_excentriques', 'pointes_une_jambe'],
      ['gainage_lateral', 'gainage'],
    ],
  },
  haut: {
    label: 'Haut du corps et gainage', short: 'Haut', isUpper: true, why: 'Bras et dos tiennent la posture en fin de course et dans les contacts.',
    slots: [
      ['tractions', 'rowing_haltere', 'rowing_elastique', 'rowing_inverse'],
      ['developpe_halteres', 'developpe_couche', 'pompes', 'pompes_genoux'],
      ['face_pull', 'superman'],
      ['developpe_militaire', 'pompes_genoux'],
      ['gainage', 'dead_bug'],
      ['russian_twist', 'bird_dog'],
    ],
  },
  // Deux blessures à la fois : la séance vient de leur fiche (étape, matériel, durée).
  tibia_genou: {
    label: 'Périostite + essuie-glace', short: 'Tibia + genou', injury: 'periostite+essuie_glace', slots: [],
    why: 'Mollets et pieds pour le tibia, hanches pour le genou. L\'étape (« J\'ai mal », « Ça va mieux »…) se règle dans Blessures.',
  },
  // Kettlebell : needs = matériel supposé présent quand on choisit la séance, même s'il n'est pas coché.
  kb_complet: {
    label: 'Kettlebell haut du corps', short: 'Kettlebell complet', isUpper: true, needs: 'halteres',
    why: 'Dos, pecs, épaules et gainage avec une seule kettlebell. Trop légère ? Ralentis la descente ou ajoute des répétitions. Trop lourde pour un bras ? Prends-la à deux mains.',
    slots: [
      ['kb_rowing'],
      ['kb_press_sol', 'pompes', 'pompes_genoux'],
      ['kb_press', 'kb_halo'],
      ['kb_valise'],
      ['kb_pullover', 'kb_curl'],
      ['kb_curl', 'kb_triceps'],
    ],
  },
  kb_pousser: {
    label: 'Kettlebell : pecs, épaules, triceps', short: 'Kettlebell pousser', isUpper: true, needs: 'halteres',
    why: 'Tout ce qui pousse. À alterner avec « Kettlebell tirer », avec au moins un jour entre les deux.',
    slots: [
      ['kb_press_sol', 'pompes', 'pompes_genoux'],
      ['kb_press', 'pompes_genoux'],
      ['kb_halo', 'dead_bug'],
      ['kb_triceps', 'pompes_genoux'],
      ['pompes', 'pompes_genoux'],
      ['kb_valise', 'gainage'],
    ],
  },
  kb_tirer: {
    label: 'Kettlebell : dos et biceps', short: 'Kettlebell tirer', isUpper: true, needs: 'halteres',
    why: 'Dos et bras, pour rester droit quand la fatigue arrive en fin de course.',
    slots: [
      ['kb_rowing', 'superman'],
      ['kb_pullover', 'superman'],
      ['kb_curl'],
      ['kb_valise', 'gainage'],
      ['superman', 'bird_dog'],
      ['russian_twist', 'dead_bug'],
    ],
  },
};

// Les jambes en premier pour le coureur ; sauts et haut du corps en plus pour le basket.
export function focusRotation(sports = []) {
  const run = sports.includes('course');
  const basket = sports.includes('basket');
  if (run && basket) return ['force', 'explosif', 'hanches', 'pieds'];
  if (basket) return ['explosif', 'force', 'haut'];
  if (run) return ['force', 'pieds', 'hanches'];
  return ['force', 'hanches', 'haut'];
}

const painfulJoints = (pains = {}) => Object.keys(pains).filter((k) => pains[k]);

function prescription(ex, level) {
  const n = level === 'debutant' ? 2 : 3;
  if (isTimed(ex.id)) return Array.from({ length: n }, () => ({ reps: level === 'debutant' ? 30 : 40, kg: 0 }));
  const reps = ['squat_saute', 'fentes_sautees', 'sauts_lateraux'].includes(ex.id) ? 6
    : ex.id === 'nordic' ? 5 : ex.loaded ? 8 : ['sautillements'].includes(ex.id) ? 20 : 12;
  return Array.from({ length: n }, () => ({ reps, kg: 0 }));
}

/**
 * Une séance de renfo prête à faire.
 * { focus, equip: ['halteres'…], pains: { genou: 'legere'|'forte' }, level, minutes, swaps: { [slot]: n }, injuries: { periostite: 'prevention' } }
 * spots : muscles douloureux du jour ({ soleaire: 'legere' }) ; les exercices qui les visent sont évités.
 * injuries : blessures suivies. Leurs 2 exercices clés ouvrent la séance, et une zone encore douloureuse est ménagée.
 */
export function buildRenfo({ focus = 'force', equip = [], pains = {}, level = 'intermediaire', minutes = 25, swaps = {}, injuries = {}, spots = {}, injuryStages = {} }) {
  const f = FOCUS[focus] || FOCUS.force;
  if (f.injury) {
    const s = injurySession(f.injury, { ...injuryStages, ...injuries }, equip, { minutes, level, pains, swaps });
    return { focus, name: f.label, why: f.why, minutes, exercises: s.exercises, notes: s.notes };
  }
  const have = equipSet(f.needs ? [...equip, f.needs] : equip);
  const followed = Object.entries(injuries || {}).filter(([id, stage]) => INJURIES[id]?.stages?.[stage]);
  pains = { ...Object.fromEntries(followed.filter(([, stage]) => stage === 'calme').map(([id]) => [INJURIES[id].zone, 'legere'])), ...Object.fromEntries(Object.entries(pains).filter(([, v]) => v)) };
  const hurt = painfulJoints(pains);
  const strong = hurt.filter((k) => pains[k] === 'forte');
  const sore = Object.keys(spots).filter((id) => spots[id] && SPOTS[id]?.fig);
  const works = (ex, level) => (FIGURES[ex.id]?.m || []).some((m) => sore.some((id) => SPOTS[id].fig === m && (!level || spots[id] === level)));
  const tooMuch = (ex) => ex.joints.some((j) => strong.includes(j)) || works(ex, 'forte');
  const strongNames = [...new Set([...spotNames(Object.keys(spots).filter((id) => spots[id] === 'forte')), ...(Object.values(spots).includes('forte') ? [] : strong.map((j) => PAIN_AREAS[j]))])].join(', ').toLowerCase();
  const notes = [];
  const nSlots = minutes <= 15 ? 4 : minutes >= 35 ? 6 : 5;
  const used = new Set();
  const exercises = [];
  const key = followed.slice(0, 2).flatMap(([id, stage]) => stageExercises(id, stage, equip).slice(0, followed.length > 1 ? 1 : 2));
  key.forEach((x, i) => {
    if (used.has(x.exercise_id) || tooMuch(EXERCISE_BY_ID[x.exercise_id])) return;
    used.add(x.exercise_id);
    exercises.push({ ...x, slot: `b${i}`, isKey: true });
  });
  if (exercises.length) notes.push(`Avec les exercices clés pour : ${followed.slice(0, 2).map(([id]) => INJURIES[id].name.toLowerCase()).join(', ')}.`);
  f.slots.slice(0, Math.max(3, nSlots - Math.max(0, exercises.length - 1))).forEach((slot, i) => {
    const doable = slot.map((id) => EXERCISE_BY_ID[id]).filter((ex) => ex && ex.equip.some((e) => have.has(e)) && !used.has(ex.id));
    const safe = doable.filter((ex) => !tooMuch(ex));
    const gentle = safe.filter((ex) => !ex.joints.some((j) => hurt.includes(j)) && !works(ex));
    const options = gentle.length ? gentle : safe;
    if (doable.length && !options.length) {
      notes.push(`${doable[0].name} retiré : douleur forte (${strongNames}).`);
      return;
    }
    if (!options.length) return;
    if (options !== doable && options[0] !== doable[0]) notes.push(`${options[0].name} à la place de ${doable[0].name} (douleur).`);
    const pick = options[(swaps[i] || 0) % options.length];
    used.add(pick.id);
    exercises.push({ slot: i, alternatives: options.length, exercise_id: pick.id, name: pick.name, group: pick.group, sets: prescription(pick, level) });
  });
  if (hurt.length && !notes.some((n) => n.includes('douleur'))) notes.push(`Rien qui force sur : ${(spotNames(Object.keys(spots)).length ? spotNames(Object.keys(spots)) : hurt.map((j) => PAIN_AREAS[j])).join(', ').toLowerCase()}.`);
  return { focus, name: f.label, why: f.why, minutes, exercises, notes };
}

const keyAhead = (d) => d?.items.some((x) => x.state !== 'faite' && (x.isQuality || x.isLong || x.isMatch || x.isRace));
const hardToday = (d) => d.items.some((x) => x.state !== 'faite' && (x.isQuality || x.isLong || x.isMatch || x.isRace));

/**
 * Les jours de renfo de la semaine. Garde ceux déjà prévus (programme ou faits), puis propose les meilleurs jours :
 * pas la veille d'une séance clé ou d'un match, pas un jour pas dispo, pas deux jours de suite.
 * days : sortie de weekDays().
 */
export function planRenfoWeek({ days = [], sports = [], perWeek = 2, today }) {
  const rot = focusRotation(sports);
  const planned = [];
  days.forEach((d) => d.items.filter((x) => x.kind === 'muscu').forEach((it) => {
    planned.push({ date: d.date, item: it, source: it.source === 'libre' ? 'faite' : it.source, done: it.state === 'faite' });
  }));
  const taken = new Set(planned.map((p) => p.date));
  const near = (date) => [...taken].some((t) => Math.abs((new Date(t) - new Date(date)) / 864e5) <= 1);
  const scored = days.map((d, i) => {
    const why = [];
    let score = 0;
    if (d.status === 'indispo') return { d, score: -99 };
    if (keyAhead(days[i + 1])) { score -= 5; } else if (i < 6) { score += 1; why.push('rien de dur le lendemain'); }
    if (!d.items.length) { score += 2; why.push('jour sans entraînement'); } else if (hardToday(d)) score -= 2;
    else if (d.items.some((x) => x.subtype === 'footing')) { score += 1; why.push('après un footing facile'); }
    if (d.status === 'charge') score -= 1;
    return { d, score, why };
  });
  const out = [...planned];
  const candidates = scored.filter((s) => s.score >= 0 && s.d.date >= today && !taken.has(s.d.date)).sort((a, b) => b.score - a.score);
  for (const c of candidates) {
    if (out.length >= perWeek) break;
    if (near(c.d.date)) continue;
    taken.add(c.d.date);
    out.push({ date: c.d.date, source: 'suggestion', why: c.why.slice(0, 2), status: c.d.status });
  }
  out.sort((a, b) => a.date.localeCompare(b.date));
  return out.map((p, i) => {
    const day = days.find((d) => d.date === p.date);
    const fromTpl = p.item?.workout?.template;
    const focus = FOCUS[fromTpl] ? fromTpl : rot[i % rot.length];
    const minutes = day?.status === 'charge' ? 15 : p.item?.duration || 25;
    return { ...p, focus, minutes };
  });
}

// ---------- Mobilité et étirements ----------
// sec : durée de l'étape ; side : à faire de chaque côté (la durée est doublée, l'appli annonce le changement).
export const ROUTINES = {
  // Échauffement en 3 temps (méthode RAMP, Jeffreys 2007 ; même logique que le FIFA 11+) :
  // monter en température → activer et mobiliser → « réveiller » la vitesse (gammes, pliométrie légère, lignes droites).
  echauffement: {
    name: 'Échauffement boosté', when: 'Avant de courir ou de jouer · 8 min', moment: 'avant',
    steps: [
      { fig: 'm_genoux', name: 'Montées de genoux sur place', sec: 30, cue: '1. Chauffer : bras actifs, sur l\'avant du pied, le cœur monte.' },
      { fig: 'm_talons_fesses', name: 'Talons-fesses', sec: 30, cue: 'Petits pas rapides, buste droit.' },
      { fig: 'sautillements', name: 'Corde à sauter imaginaire', sec: 30, cue: 'Sauts bas et rapides, souffle régulier.' },
      { fig: 'm_balance_av', name: 'Balancés de jambe avant-arrière', sec: 15, side: true, cue: '2. Mobiliser : main au mur, amplitude qui grandit à chaque balancé.' },
      { fig: 'm_balance_lat', name: 'Balancés de jambe latéraux', sec: 15, side: true, cue: 'Le bassin reste face au mur.' },
      { fig: 'm_fente_rotation', name: 'Fentes avant avec rotation du buste', sec: 40, cue: 'Genou avant au-dessus de la cheville, tourne vers la jambe avant.' },
      { fig: 'pont_fessier', name: 'Pont fessier dynamique', sec: 30, cue: 'Serre les fesses en haut 1 s : elles porteront ta foulée.' },
      { fig: 'mollets', name: 'Montées sur pointes rapides', sec: 30, cue: 'Monte vite, redescends en contrôle. Réveille mollets et tendons d\'Achille.' },
      { fig: 'm_squat_lent', name: 'Squats', sec: 30, cue: 'Descends en 2 s, remonte en poussant fort.' },
      { fig: 'm_genoux', name: 'Skipping (genoux hauts en avançant)', sec: 20, cue: '3. Activer : genoux à hauteur de hanche, pose sous le bassin, bras qui rythment.' },
      { fig: 'sautillements', name: 'Pogo : rebonds chevilles raides', sec: 20, cue: 'Jambes presque tendues, contact au sol le plus bref possible.' },
      { fig: 'm_pas_chasses', name: 'Pas chassés rapides', sec: 20, side: true, cue: 'Léger et vif, change de sens.' },
      { fig: 'm_genoux', name: '3 lignes droites progressives', sec: 75, cue: 'Après 5-10 min de footing : 3 × 15 s en accélérant jusqu\'à 85-90 % de ta vitesse, retour en marchant. Relâché, pas en sprint.' },
    ],
  },
  retour: {
    name: 'Retour au calme', when: 'Juste après la séance', moment: 'apres',
    steps: [
      { fig: 'm_marche', name: 'Marche et respiration', sec: 60, cue: 'Inspire 4 s, expire 6 s.' },
      { fig: 'm_mollet_mur', name: 'Mollet contre un mur', sec: 30, side: true, cue: 'Talon au sol, jambe arrière tendue.' },
      { fig: 'm_quadri', name: 'Quadriceps debout', sec: 30, side: true, cue: 'Genoux serrés, bassin rentré.' },
      { fig: 'm_ischios_appui', name: 'Ischios, jambe sur un appui bas', sec: 30, side: true, cue: 'Dos droit, penche-toi depuis la hanche.' },
      { fig: 'm_psoas', name: 'Fléchisseur de hanche en fente basse', sec: 30, side: true, cue: 'Serre la fesse de la jambe arrière.' },
      { fig: 'm_figure4', name: 'Fessier allongé (figure 4)', sec: 30, side: true, cue: 'Cheville sur le genou opposé, tire vers toi.' },
      { fig: 'm_enfant', name: 'Posture de l\'enfant', sec: 45, cue: 'Laisse le dos s\'arrondir, respire dans le bas du dos.' },
    ],
  },
  reveil: {
    name: 'Réveil musculaire', when: 'Le matin', moment: 'matin',
    steps: [
      { fig: 'm_chat_vache', name: 'Chat-vache', sec: 40, cue: 'À quatre pattes, arrondis puis creuse le dos lentement.' },
      { fig: 'm_rot_thor', name: 'Rotations thoraciques à quatre pattes', sec: 30, side: true, cue: 'Main derrière la tête, ouvre le coude vers le plafond.' },
      { fig: 'm_chien', name: 'Chien tête en bas, pédalage', sec: 40, cue: 'Plie un genou puis l\'autre, talons vers le sol.' },
      { fig: 'm_squat_profond', name: 'Squat profond tenu', sec: 40, cue: 'Coudes contre les genoux, poitrine haute.' },
      { fig: 'm_9090', name: 'Ouverture de hanches 90/90', sec: 40, cue: 'Assis, bascule les genoux d\'un côté puis de l\'autre.' },
    ],
  },
  soir: {
    name: 'Mobilité du soir', when: 'Le soir ou un jour de repos', moment: 'soir',
    steps: [
      { fig: 'm_pigeon', name: 'Pigeon au sol', sec: 45, side: true, cue: 'Bassin droit, descends sur les avant-bras si possible.' },
      { fig: 'm_grenouille', name: 'Grenouille (adducteurs)', sec: 45, cue: 'Genoux écartés, recule doucement les fesses.' },
      { fig: 'm_torsion', name: 'Torsion allongée', sec: 40, side: true, cue: 'Épaules au sol, genou vers le côté opposé.' },
      { fig: 'm_ischios_sangle', name: 'Ischios avec sangle ou serviette', sec: 40, side: true, cue: 'Jambe tendue, tire sans forcer.' },
      { fig: 'm_pecs_mur', name: 'Ouverture des pectoraux au mur', sec: 30, side: true, cue: 'Avant-bras au mur, tourne le buste.' },
      { fig: 'm_respiration', name: 'Respiration ventrale allongé', sec: 60, cue: 'Une main sur le ventre : il monte à l\'inspiration.' },
    ],
  },
};

export const routineSeconds = (r) => r.steps.reduce((a, s) => a + s.sec * (s.side ? 2 : 1), 0);

// Étapes à jouer : une étape « de chaque côté » devient deux étapes.
export function routineSteps(r) {
  return r.steps.flatMap((s) => (s.side
    ? [{ ...s, name: `${s.name} · côté gauche` }, { ...s, name: `${s.name} · côté droit` }]
    : [s]));
}

// Routines conseillées autour d'une séance (avant / après).
export const aroundSession = (kind) => (kind === 'course' || kind === 'basket' || kind === 'autre' ? ['echauffement', 'retour'] : []);

