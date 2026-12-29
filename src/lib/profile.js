// Profil de l'athlète : questionnaire, niveau, allures et options recommandées.
import { PAIN_AREAS } from './exercises.js';

export const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
export const DAYS_LONG = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

const pains = Object.entries(PAIN_AREAS).map(([value, label]) => ({ value, label }));

// Le questionnaire, décrit une fois : l'écran le parcourt question par question.
export const QUESTIONS = [
  { phase: 1, id: 'prenom', type: 'text', title: 'Faisons connaissance. Comment tu t\'appelles ?', help: 'Facultatif : juste pour personnaliser l\'accueil.', isOptional: true },
  { phase: 1, id: 'sexe', type: 'single', title: 'Tu es…', help: 'Sert à te proposer des ressources adaptées. Les allures, elles, se calculent sur tes chronos.', options: [
    { value: 'femme', label: 'Une femme' },
    { value: 'homme', label: 'Un homme' },
    { value: 'non_dit', label: 'Je préfère ne pas le dire' },
  ] },
  { phase: 1, id: 'objectif', type: 'single', title: 'Quel est ton objectif ?', options: [
    { value: 'forme', label: 'Courir régulièrement, être en forme' },
    { value: 'premiere', label: 'Finir ma première course', hint: '5 ou 10 km' },
    { value: 'chrono', label: 'Améliorer mon chrono', hint: '5 km, 10 km' },
    { value: 'longue', label: 'Préparer un semi ou un marathon' },
    { value: 'trail', label: 'Préparer un trail' },
    { value: 'reprise', label: 'Reprendre après une pause ou une blessure', hint: 'On sécurise ta reprise' },
    { value: 'autre', label: 'Autre', isOther: true },
  ] },
  { phase: 1, id: 'hero', type: 'hero', title: '', isOptional: true, when: (a) => Boolean(a.objectif) },
  { phase: 1, id: 'sports', type: 'multi', title: 'Quels sports pratiques-tu ?', help: 'La course à pied est au centre de l\'appli pour l\'instant.', options: [
    { value: 'course', label: 'Course à pied' },
    { value: 'basket', label: 'Basket' },
    { value: 'autre', label: 'Autre', isOther: true },
  ] },
  { phase: 1, id: 'fixes', type: 'fixes', title: 'Tes créneaux fixes', help: 'Les jours où tu pratiques tes autres sports. Ton programme de course se construit autour.', isOptional: true,
    when: (a) => (a.sports || []).some((s) => s === 'basket' || s === 'autre') },
  { phase: 2, id: 'experience', type: 'single', title: 'Depuis quand cours-tu ?', options: [
    { value: 'debut', label: 'Je commence ou je reprends', hint: 'Moins de 6 mois de pratique régulière' },
    { value: 'un_an', label: 'Entre 6 mois et 2 ans' },
    { value: 'regulier', label: 'Plus de 2 ans, régulièrement' },
    { value: 'competiteur', label: 'Depuis longtemps, avec des compétitions' },
  ] },
  { phase: 2, id: 'pause', type: 'single', title: 'As-tu fait une pause ces dernières semaines ?', help: 'Ça arrive à tout le monde ! On ajustera tes premières séances.', options: [
    { value: 'non', label: 'Non, je cours régulièrement' },
    { value: '2-3', label: 'Oui, 2 à 3 semaines' },
    { value: '3-4', label: 'Oui, 3 à 4 semaines' },
    { value: 'plus', label: 'Oui, plus d\'un mois' },
  ] },
  { phase: 2, id: 'volume', type: 'single', title: 'Combien de kilomètres par semaine en ce moment ?', help: 'Une moyenne sur le dernier mois.', options: [
    { value: '0-10', label: 'Moins de 10 km' },
    { value: '10-25', label: '10 à 25 km' },
    { value: '25-50', label: '25 à 50 km' },
    { value: '50+', label: 'Plus de 50 km' },
  ] },
  { phase: 2, id: 'longue', type: 'single', title: 'Ta sortie la plus longue ces dernières semaines ?', options: [
    { value: '<30', label: 'Moins de 30 min' },
    { value: '30-60', label: '30 min à 1 h' },
    { value: '60-90', label: '1 h à 1 h 30' },
    { value: '90+', label: 'Plus de 1 h 30' },
  ] },
  { phase: 2, id: 'reference', type: 'reference', title: 'As-tu un chrono ou une VMA de référence ?', help: 'Sert à calculer tes allures. Tu peux passer si tu n\'en as pas.', isOptional: true },
  { phase: 2, id: 'blessures', type: 'multi', title: 'Une gêne ou une blessure récente ?', help: 'On en tient compte dans les séances proposées.', isOptional: true, options: [...pains, { value: 'autre', label: 'Autre', isOther: true }] },
  { phase: 3, id: 'frequence', type: 'single', title: 'Combien de séances de course par semaine peux-tu faire ?', options: [
    { value: '2', label: '2 séances' },
    { value: '3', label: '3 séances' },
    { value: '4', label: '4 séances' },
    { value: '5', label: '5 séances' },
    { value: '6', label: '6 séances' },
  ] },
  { phase: 3, id: 'jours', type: 'days', title: 'Quels jours es-tu disponible ?', help: 'La sortie longue tombe de préférence le week-end.' },
  { phase: 3, id: 'esprit', type: 'single', title: 'Dans quel état d\'esprit es-tu ?', help: 'En ce moment, tu es plutôt…', options: [
    { value: 'plaisir', label: 'En mode plaisir', hint: 'Courir sans pression et profiter' },
    { value: 'equilibre', label: 'Plutôt équilibré', hint: 'Un bon mix entre plaisir et performance' },
    { value: 'perf', label: 'En mode performance', hint: 'Me challenger et donner le max' },
  ] },
  { phase: 3, id: 'connaissances', type: 'single', title: 'Tu te sens à l\'aise avec le vocabulaire de l\'entraînement ?', options: [
    { value: 'novice', label: 'Je découvre', hint: 'Footing, fractionné… explique-moi' },
    { value: 'bases', label: 'Je connais les bases', hint: 'Footing, fractionné, sortie longue' },
    { value: 'avance', label: 'Je maîtrise', hint: 'VMA, seuil, allures spécifiques, zones cardio' },
  ] },
  { phase: 3, id: 'materiel', type: 'multi', title: 'Avec quoi cours-tu ?', options: [
    { value: 'garmin', label: 'Une montre Garmin' },
    { value: 'montre', label: 'Une autre montre GPS' },
    { value: 'cardio', label: 'Une ceinture cardio' },
    { value: 'telephone', label: 'Mon téléphone ou rien' },
    { value: 'autre', label: 'Autre', isOther: true },
  ] },
  { phase: 3, id: 'renfo', type: 'single', title: 'Veux-tu du renforcement pour accompagner ta course ?', help: 'Pas de la musculation : des exercices courts pour courir mieux et te blesser moins.', options: [
    { value: 'oui', label: 'Oui, propose-moi des séances', hint: 'Pieds, hanches, gainage : 20 à 30 min, 1 à 2 fois par semaine' },
    { value: 'non', label: 'Pas pour l\'instant' },
  ] },
  { phase: 3, id: 'mode', type: 'single', title: 'Comment veux-tu t\'entraîner ?', options: [
    { value: 'auto', label: 'Propose-moi un programme', hint: 'Construit d\'après tes réponses' },
    { value: 'perso', label: 'Je construis mon programme', hint: 'Tu choisis tes séances et ta progression' },
    { value: 'libre', label: 'Pas de programme', hint: 'Je note simplement mes séances' },
  ] },
  { phase: 3, id: 'affichage', type: 'single', title: 'Comment veux-tu ton appli ?', help: 'Tu pourras changer à tout moment dans Moi.', options: [
    { value: 'simple', label: 'Simple', hint: 'La séance du jour, je la fais, je la note. L\'appli s\'occupe du reste.' },
    { value: 'complet', label: 'Complet', hint: 'Allures, statistiques, forme, matos, import montre : tout est visible.' },
  ] },
];

// Questions à poser selon les réponses déjà données.
export const visibleQuestions = (a) => QUESTIONS.filter((q) => !q.when || q.when(a));

export const EMPTY_ANSWERS = {
  prenom: '', sexe: null, sports: ['course'], experience: null, volume: null, longue: null, frequence: '3',
  jours: [1, 3, 6], connaissances: null, pause: null, esprit: null, reference: { kind: 'aucune', distance: '10k', time: '', vma: '' },
  materiel: [], objectif: null, blessures: [], renfo: null, mode: null, affichage: null, autres: {}, fixes: {},
};

// La question propose-t-elle « Autre » et est-il choisi ?
export function hasOther(q, a) {
  const v = a[q.id];
  return Boolean(q.options?.some((o) => o.isOther)) && (Array.isArray(v) ? v.includes('autre') : v === 'autre');
}

// Une question est-elle répondue (ou facultative) ?
export function isAnswered(q, a) {
  if (hasOther(q, a) && !String(a.autres?.[q.id] || '').trim()) return false;
  if (q.isOptional) return true;
  const v = a[q.id];
  if (q.type === 'multi' || q.type === 'days') return Array.isArray(v) && v.length > 0;
  return v != null && v !== '';
}

// ---------- Niveau ----------

export const LEVELS = {
  debutant: { label: 'Débutant', text: 'On construit l\'habitude de courir, sans se blesser.' },
  intermediaire: { label: 'Intermédiaire', text: 'Tu cours régulièrement : on structure avec un peu d\'intensité.' },
  confirme: { label: 'Confirmé', text: 'Bonne base : séances spécifiques et allures précises.' },
  expert: { label: 'Expert', text: 'Gros volume et compétition : programme exigeant.' },
};
const LEVEL_ORDER = ['debutant', 'intermediaire', 'confirme', 'expert'];
export const levelRank = (l) => Math.max(0, LEVEL_ORDER.indexOf(l));

const SCORE = {
  experience: { debut: 0, un_an: 1, regulier: 2, competiteur: 3 },
  volume: { '0-10': 0, '10-25': 1, '25-50': 2, '50+': 3 },
  longue: { '<30': 0, '30-60': 1, '60-90': 2, '90+': 3 },
  connaissances: { novice: 0, bases: 1, avance: 2 },
};

export function computeLevel(a) {
  let s = 0;
  for (const k of Object.keys(SCORE)) s += SCORE[k][a[k]] ?? 0;
  // Une pause récente ou une reprise : on repart un cran plus bas.
  if (a.pause === '3-4' || a.pause === 'plus' || a.objectif === 'reprise') s -= 2;
  if (s <= 2) return 'debutant';
  if (s <= 5) return 'intermediaire';
  if (s <= 8) return 'confirme';
  return 'expert';
}

// ---------- Allures (modèle de Daniels) ----------

const RACE_M = { '5k': 5000, '10k': 10000, semi: 21097.5, marathon: 42195 };
export const RACE_LABELS = { '5k': '5 km', '10k': '10 km', semi: 'Semi-marathon', marathon: 'Marathon' };

const vo2At = (v) => -4.6 + 0.182258 * v + 0.000104 * v * v; // v en m/min
const fracAt = (t) => 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t); // t en min
const speedFor = (vo2) => (-0.182258 + Math.sqrt(0.182258 ** 2 + 4 * 0.000104 * (vo2 + 4.6))) / (2 * 0.000104);

// "45:30", "1:52:10", "52" (minutes) → secondes.
export function parseTime(str) {
  const parts = String(str || '').trim().split(/[:h']/).filter(Boolean).map(Number);
  if (!parts.length || parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
  let s;
  if (parts.length === 1) s = parts[0] * 60;
  else if (parts.length === 2) s = parts[0] * 60 + parts[1];
  else s = parts[0] * 3600 + parts[1] * 60 + parts[2];
  return s > 0 ? s : null;
}

export function vdotFromRace(meters, seconds) {
  const t = seconds / 60;
  return vo2At(meters / t) / fracAt(t);
}

export function vdotFromVma(kmh) {
  return vo2At((kmh * 1000) / 60);
}

// Temps prévu sur une distance pour un VDOT donné (recherche par dichotomie).
export function predictTime(vdot, meters) {
  let lo = 60, hi = 60 * 60 * 10;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (vdotFromRace(meters, mid) > vdot) lo = mid;
    else hi = mid;
  }
  return Math.round((lo + hi) / 2);
}

const paceAt = (vdot, pct) => 60000 / speedFor(vdot * pct); // s/km

export function vdotFromAnswers(a) {
  const r = a.reference || {};
  if (r.kind === 'vma') {
    const v = Number(String(r.vma).replace(',', '.'));
    return v >= 8 && v <= 26 ? vdotFromVma(v) : null;
  }
  if (r.kind === 'chrono' && RACE_M[r.distance]) {
    const s = parseTime(r.time);
    if (!s) return null;
    const v = vdotFromRace(RACE_M[r.distance], s);
    return v >= 20 && v <= 90 ? v : null;
  }
  return null;
}

// Allures d'entraînement en secondes par km.
export function computePaces(vdot) {
  if (!vdot) return null;
  const race = (k) => predictTime(vdot, RACE_M[k]) / (RACE_M[k] / 1000);
  return {
    vdot: Math.round(vdot * 10) / 10,
    vma_kmh: Math.round((speedFor(vdot) * 60) / 100) / 10,
    facile: [paceAt(vdot, 0.74), paceAt(vdot, 0.65)],
    marathon: race('marathon'),
    semi: race('semi'),
    seuil: paceAt(vdot, 0.88),
    '10k': race('10k'),
    '5k': race('5k'),
    vma: paceAt(vdot, 1),
    predictions: Object.fromEntries(Object.keys(RACE_M).map((k) => [k, predictTime(vdot, RACE_M[k])])),
  };
}

export function formatPace(sec) {
  if (!sec || !Number.isFinite(sec)) return '';
  const s = Math.round(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}/km`;
}

export function formatTime(sec) {
  const s = Math.round(sec);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h} h ${String(m).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
}

// ---------- Options de l'appli ----------

export const FEATURES = [
  { id: 'programme', label: 'Programme d\'entraînement', text: 'Séances planifiées semaine après semaine, dans l\'espace Semaine.' },
  { id: 'allures', label: 'Allures et VMA', text: 'Allures cibles en min/km dans les séances.' },
  { id: 'conseils', label: 'Explications', text: 'Le pourquoi de chaque séance, en mots simples.' },
  { id: 'forme', label: 'Indicateur de forme', text: 'La jauge charge récente / habitude sur l\'accueil.' },
  { id: 'stats', label: 'Statistiques de charge', text: 'Onglet Stats : charge par jour, semaine, mois et par course.' },
  { id: 'objectifs', label: 'Objectifs de course', text: 'Tes courses à venir et le compte à rebours.' },
  { id: 'muscu', label: 'Renforcement', text: 'Séances courtes de renfo guidées, chrono en main, placées dans ta semaine.' },
  { id: 'basket', label: 'Basket', text: 'Noter des entraînements et matchs de basket.' },
  { id: 'autre', label: 'Autre sport', text: 'Noter un autre sport (vélo, natation, foot…) et ses créneaux fixes.' },
  { id: 'matos', label: 'Mon matos', text: 'Usure des chaussures et parcours favoris.' },
  { id: 'garmin', label: 'Import Garmin', text: 'Importer tes activités depuis un export Garmin Connect.' },
  { id: 'cuisine', label: 'Cuisine', text: 'Menu du jour selon tes séances, assiette à ajuster, recettes, ravitos et liste de courses.' },
  { id: 'ressources', label: 'Apprendre', text: 'Vidéos, PDF et articles choisis, guide de l\'appli et lexique.' },
];

// Sans profil : tout est visible, comme avant.
export const ALL_FEATURES = Object.fromEntries(FEATURES.map((f) => [f.id, true]));

// Options rangées par le mode d'affichage : cachées en Simple, visibles en Complet.
export const DETAIL_FEATURES = ['allures', 'forme', 'stats', 'matos', 'garmin'];

export function applyMode(features, mode) {
  const out = { ...features };
  for (const id of DETAIL_FEATURES) out[id] = mode === 'complet';
  return out;
}

export function recommendedFeatures(a, level = computeLevel(a)) {
  const r = levelRank(level);
  const sports = a.sports || [];
  const base = {
    programme: a.mode !== 'libre',
    allures: r >= 1 || vdotFromAnswers(a) != null,
    conseils: r <= 1 || a.connaissances === 'novice',
    forme: r >= 1,
    stats: r >= 1,
    objectifs: a.objectif !== 'forme' || r >= 2,
    muscu: a.renfo === 'oui' || sports.includes('muscu'),
    basket: sports.includes('basket'),
    autre: sports.includes('autre'),
    garmin: (a.materiel || []).includes('garmin'),
    matos: true,
    cuisine: true,
    ressources: true,
  };
  if (a.affichage === 'simple') return { ...applyMode(base, 'simple'), conseils: true };
  if (a.affichage === 'complet') return { ...base, ...applyMode(base, 'complet'), garmin: base.garmin || (a.materiel || []).some((m) => m !== 'telephone') };
  return base;
}

// Profil complet enregistré.
export function buildProfile(answers) {
  const level = computeLevel(answers);
  const vdot = vdotFromAnswers(answers);
  return { id: 'profile', answers, level, paces: computePaces(vdot), completed_at: new Date().toISOString() };
}

// Distance visée par défaut selon l'objectif.
export function defaultTarget(a) {
  return { forme: 'forme', premiere: '5k', chrono: '10k', longue: 'semi', trail: 'trail' }[a.objectif] || 'forme';
}
