// Catalogue d'exercices de renforcement pour coureurs.
// joints = articulations sollicitées (pour adapter en cas de douleur) ; timed = durée en secondes plutôt que répétitions.
export const GROUPS = {
  pieds: 'Pieds et chevilles',
  hanches: 'Hanches et fessiers',
  jambes: 'Jambes',
  tronc: 'Gainage',
  poussee: 'Haut du corps : poussée',
  tirage: 'Haut du corps : tirage',
};

export const PAIN_AREAS = {
  genou: 'Genou',
  cheville: 'Cheville',
  hanche: 'Hanche',
  cuisse: 'Cuisse',
  jambe: 'Tibia / mollet',
  pied: 'Pied',
  bas_du_dos: 'Bas du dos',
  tronc: 'Ventre / haut du dos',
  epaule: 'Épaule',
  coude_poignet: 'Coude / poignet',
};

export const EXERCISES = [
  // Pieds et chevilles
  { id: 'mollets_excentriques', name: 'Mollets excentriques sur marche', group: 'pieds', joints: ['cheville', 'jambe'], loaded: false },
  { id: 'pointes_une_jambe', name: 'Montées sur pointe, une jambe', group: 'pieds', joints: ['cheville', 'jambe'], loaded: false, side: true },
  { id: 'equilibre', name: 'Équilibre sur une jambe', group: 'pieds', joints: [], loaded: false, timed: true, side: true },
  { id: 'sautillements', name: 'Sautillements pieds joints', group: 'pieds', joints: ['cheville', 'genou', 'jambe', 'pied'], loaded: false },
  { id: 'marche_talons', name: 'Marche sur les talons', group: 'pieds', joints: [], loaded: false, timed: true },
  // Hanches et fessiers
  { id: 'pont_une_jambe', name: 'Pont fessier une jambe', group: 'hanches', joints: [], loaded: false, side: true },
  { id: 'clamshell', name: 'Coquillage (clamshell)', group: 'hanches', joints: [], loaded: false, side: true },
  { id: 'marche_laterale', name: 'Marche latérale avec élastique', group: 'hanches', joints: [], loaded: false },
  // Jambes
  { id: 'squat_pdc', name: 'Squat poids du corps', group: 'jambes', joints: ['genou', 'hanche'], loaded: false },
  { id: 'fentes_arriere', name: 'Fentes arrière', group: 'jambes', joints: ['genou', 'hanche'], loaded: false, side: true },
  { id: 'squat', name: 'Squat barre', group: 'jambes', joints: ['genou', 'hanche', 'bas_du_dos'], loaded: true },
  { id: 'goblet_squat', name: 'Goblet squat', group: 'jambes', joints: ['genou', 'hanche'], loaded: true },
  { id: 'fentes', name: 'Fentes marchées', group: 'jambes', joints: ['genou', 'hanche', 'cheville'], loaded: true },
  { id: 'split_squat', name: 'Split squat bulgare', group: 'jambes', joints: ['genou', 'hanche'], loaded: true, side: true },
  { id: 'souleve_roumain', name: 'Soulevé de terre roumain', group: 'jambes', joints: ['hanche', 'bas_du_dos', 'cuisse'], loaded: true },
  { id: 'hip_thrust', name: 'Hip thrust', group: 'jambes', joints: ['hanche'], loaded: true },
  { id: 'pont_fessier', name: 'Pont fessier', group: 'hanches', joints: [], loaded: false },
  { id: 'leg_curl', name: 'Leg curl', group: 'jambes', joints: ['genou', 'cuisse'], loaded: true },
  { id: 'mollets', name: 'Mollets debout', group: 'jambes', joints: ['cheville', 'jambe'], loaded: true },
  { id: 'step_up', name: 'Montées sur banc', group: 'jambes', joints: ['genou', 'cheville'], loaded: true, side: true },
  { id: 'chaise', name: 'Chaise isométrique', group: 'jambes', joints: ['genou'], loaded: false, timed: true },
  { id: 'abduction', name: 'Abduction hanche élastique', group: 'hanches', joints: [], loaded: false, side: true },
  // Poussée
  { id: 'developpe_couche', name: 'Développé couché', group: 'poussee', joints: ['epaule', 'coude_poignet'], loaded: true },
  { id: 'pompes', name: 'Pompes', group: 'poussee', joints: ['epaule', 'coude_poignet'], loaded: false },
  { id: 'developpe_militaire', name: 'Développé militaire', group: 'poussee', joints: ['epaule', 'coude_poignet', 'bas_du_dos'], loaded: true },
  { id: 'developpe_halteres', name: 'Développé haltères sol', group: 'poussee', joints: ['coude_poignet'], loaded: true },
  { id: 'dips', name: 'Dips', group: 'poussee', joints: ['epaule', 'coude_poignet'], loaded: false },
  { id: 'landmine_press', name: 'Landmine press', group: 'poussee', joints: ['coude_poignet'], loaded: true },
  // Tirage
  { id: 'tractions', name: 'Tractions', group: 'tirage', joints: ['epaule', 'coude_poignet'], loaded: false },
  { id: 'rowing_barre', name: 'Rowing barre', group: 'tirage', joints: ['bas_du_dos', 'coude_poignet'], loaded: true },
  { id: 'rowing_haltere', name: 'Rowing haltère un bras', group: 'tirage', joints: ['coude_poignet'], loaded: true },
  { id: 'tirage_vertical', name: 'Tirage vertical', group: 'tirage', joints: ['epaule'], loaded: true },
  { id: 'face_pull', name: 'Face pull', group: 'tirage', joints: [], loaded: true },
  { id: 'rowing_inverse', name: 'Rowing inversé', group: 'tirage', joints: ['coude_poignet'], loaded: false },
  // Tronc
  { id: 'gainage', name: 'Gainage planche', group: 'tronc', joints: [], loaded: false, timed: true },
  { id: 'gainage_lateral', name: 'Gainage latéral', group: 'tronc', joints: ['epaule'], loaded: false, timed: true, side: true },
  { id: 'dead_bug', name: 'Dead bug', group: 'tronc', joints: [], loaded: false },
  { id: 'bird_dog', name: 'Bird dog', group: 'tronc', joints: [], loaded: false },
  { id: 'superman', name: 'Superman (lombaires)', group: 'tronc', joints: ['bas_du_dos'], loaded: false },
  { id: 'pallof', name: 'Pallof press', group: 'tronc', joints: [], loaded: true },
  { id: 'russian_twist', name: 'Russian twist', group: 'tronc', joints: ['bas_du_dos'], loaded: true },
  // Explosivité (sauts) : utile en course et au basket
  { id: 'squat_saute', name: 'Squat sauté', group: 'jambes', joints: ['genou', 'cheville', 'jambe', 'pied'], loaded: false },
  { id: 'sauts_lateraux', name: 'Sauts latéraux une jambe', group: 'pieds', joints: ['cheville', 'genou', 'jambe', 'pied'], loaded: false, side: true },
  { id: 'fentes_sautees', name: 'Fentes sautées', group: 'jambes', joints: ['genou', 'hanche'], loaded: false },
  { id: 'kettlebell_swing', name: 'Kettlebell swing', group: 'jambes', joints: ['bas_du_dos', 'hanche', 'cuisse'], loaded: true },
  // Ischios et adducteurs
  { id: 'nordic', name: 'Nordic hamstring (ischios)', group: 'jambes', joints: ['genou', 'cuisse'], loaded: false },
  { id: 'copenhague', name: 'Planche de Copenhague (adducteurs)', group: 'hanches', joints: ['hanche'], loaded: false, timed: true, side: true },
  // Ciblés blessures du coureur (voir injuries.js)
  { id: 'mollets_maintien', name: 'Maintien sur la pointe des pieds', group: 'pieds', joints: [], loaded: false, timed: true },
  { id: 'mollets_flechis', name: 'Mollets genou fléchi (soléaire)', group: 'pieds', joints: ['cheville', 'jambe'], loaded: false, side: true },
  { id: 'mollets_serviette', name: 'Mollets, serviette sous les orteils', group: 'pieds', joints: ['cheville', 'jambe'], loaded: false, side: true },
  { id: 'pointes_mur', name: 'Relevés de pointes, dos au mur', group: 'pieds', joints: [], loaded: false },
  { id: 'pied_court', name: 'Pied court (voûte plantaire)', group: 'pieds', joints: [], loaded: false },
  { id: 'abduction_allongee', name: 'Levée de jambe sur le côté', group: 'hanches', joints: [], loaded: false, side: true },
  { id: 'fessier_mur', name: 'Poussée de jambe contre un mur', group: 'hanches', joints: [], loaded: false, timed: true, side: true },
  { id: 'bassin_marche', name: 'Bassin monté-descendu sur une marche', group: 'hanches', joints: [], loaded: false, side: true },
  { id: 'descente_marche', name: 'Descente lente d\'une marche', group: 'jambes', joints: ['genou'], loaded: false, side: true },
  { id: 'pont_long', name: 'Pont talons éloignés (ischios)', group: 'jambes', joints: [], loaded: false, timed: true },
  { id: 'deadlift_une_jambe', name: 'Bascule avant sur une jambe', group: 'jambes', joints: ['hanche', 'cuisse'], loaded: false, side: true },
  // Élastiques
  { id: 'rowing_elastique', name: 'Rowing élastique', group: 'tirage', joints: [], loaded: false },
  { id: 'pompes_genoux', name: 'Pompes sur les genoux', group: 'poussee', joints: ['coude_poignet'], loaded: false },
  // Kettlebell, haut du corps : une seule charge suffit
  { id: 'kb_rowing', name: 'Rowing kettlebell un bras', group: 'tirage', joints: ['coude_poignet'], loaded: true, side: true },
  { id: 'kb_press_sol', name: 'Développé au sol, une kettlebell', group: 'poussee', joints: ['coude_poignet'], loaded: true, side: true },
  { id: 'kb_press', name: 'Développé debout, une kettlebell', group: 'poussee', joints: ['epaule', 'coude_poignet'], loaded: true, side: true },
  { id: 'kb_halo', name: 'Halo autour de la tête', group: 'poussee', joints: ['epaule'], loaded: true },
  { id: 'kb_triceps', name: 'Extension triceps, kettlebell', group: 'poussee', joints: ['epaule', 'coude_poignet'], loaded: true },
  { id: 'kb_pullover', name: 'Pull-over au sol, kettlebell', group: 'tirage', joints: ['epaule'], loaded: true },
  { id: 'kb_curl', name: 'Curl à deux mains, kettlebell', group: 'tirage', joints: ['coude_poignet'], loaded: true },
  { id: 'kb_valise', name: 'Marche valise, une kettlebell', group: 'tronc', joints: [], loaded: true, timed: true, side: true },
];


// Matériel nécessaire : pdc = poids du corps (rien), elastique, halteres (haltères / kettlebell), salle (machines, barre).
// Un exercice peut se faire avec n'importe lequel des matériels listés.
const EQUIP_OF = {
  marche_laterale: ['elastique', 'salle'], abduction: ['elastique', 'salle'], squat: ['salle'], goblet_squat: ['halteres', 'salle'],
  fentes: ['halteres', 'salle'], split_squat: ['pdc'], souleve_roumain: ['halteres', 'salle'], hip_thrust: ['halteres', 'salle'],
  leg_curl: ['salle'], mollets: ['halteres', 'salle'], step_up: ['pdc'], developpe_couche: ['salle'], developpe_militaire: ['halteres', 'salle'],
  developpe_halteres: ['halteres'], landmine_press: ['salle'], tractions: ['salle'], rowing_barre: ['salle'], rowing_haltere: ['halteres', 'salle'],
  tirage_vertical: ['salle'], face_pull: ['elastique', 'salle'], pallof: ['elastique', 'salle'], russian_twist: ['pdc'], dips: ['salle'],
  kettlebell_swing: ['halteres', 'salle'], rowing_elastique: ['elastique'],
  ...Object.fromEntries(['kb_rowing', 'kb_press_sol', 'kb_press', 'kb_halo', 'kb_triceps', 'kb_pullover', 'kb_curl', 'kb_valise'].map((id) => [id, ['halteres', 'salle']])),
};
for (const e of EXERCISES) e.equip = EQUIP_OF[e.id] || ['pdc'];

export const EXERCISE_BY_ID = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

const sets = (n, reps, kg = 0) => Array.from({ length: n }, () => ({ reps, kg }));

// Modèles de départ : 20 à 30 min, sans matériel ou presque, pour accompagner la course.
export const STARTER_TEMPLATES = [
  {
    starter: 'pieds',
    name: 'Pieds, chevilles et mollets',
    exercises: [
      { exercise_id: 'mollets_excentriques', sets: sets(3, 12) },
      { exercise_id: 'pointes_une_jambe', sets: sets(2, 15) },
      { exercise_id: 'equilibre', sets: sets(3, 30) },
      { exercise_id: 'marche_talons', sets: sets(2, 30) },
      { exercise_id: 'sautillements', sets: sets(3, 20) },
      { exercise_id: 'gainage', sets: sets(2, 40) },
    ],
  },
  {
    starter: 'hanches',
    name: 'Hanches et gainage',
    exercises: [
      { exercise_id: 'pont_une_jambe', sets: sets(3, 10) },
      { exercise_id: 'marche_laterale', sets: sets(3, 15) },
      { exercise_id: 'clamshell', sets: sets(2, 15) },
      { exercise_id: 'gainage', sets: sets(3, 40) },
      { exercise_id: 'gainage_lateral', sets: sets(2, 30) },
      { exercise_id: 'bird_dog', sets: sets(2, 10) },
    ],
  },
  {
    starter: 'force',
    name: 'Force du coureur',
    exercises: [
      { exercise_id: 'split_squat', sets: sets(3, 8) },
      { exercise_id: 'step_up', sets: sets(3, 10) },
      { exercise_id: 'souleve_roumain', sets: sets(3, 10) },
      { exercise_id: 'mollets', sets: sets(3, 15) },
      { exercise_id: 'chaise', sets: sets(2, 45) },
      { exercise_id: 'dead_bug', sets: sets(2, 10) },
    ],
  },
];

// Anciens modèles de départ (orientés salle) : retirés s'ils n'ont pas été renommés.
export const LEGACY_STARTERS = { haut: 'Haut du corps', bas: 'Bas du corps', coureur: 'Full body coureur' };

export const isTimed = (id) => Boolean(EXERCISE_BY_ID[id]?.timed);
// À faire de chaque côté : répétitions doublées, ou un côté par série pour les exercices tenus.
export const sideLabel = (id) => (!EXERCISE_BY_ID[id]?.side ? '' : isTimed(id) ? 'change de côté à chaque série' : 'par côté');
export const repsLabel = (id, reps) => (isTimed(id) ? `${reps} s` : `${reps}`);
