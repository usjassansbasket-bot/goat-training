// Catalogue d'exercices. joints = articulations sollicitées (pour adapter en cas de douleur).
export const GROUPS = { jambes: 'Jambes', poussee: 'Poussée', tirage: 'Tirage', tronc: 'Tronc' };

export const PAIN_AREAS = {
  genou: 'Genou',
  cheville: 'Cheville',
  hanche: 'Hanche',
  bas_du_dos: 'Bas du dos',
  epaule: 'Épaule',
  coude_poignet: 'Coude / poignet',
};

export const EXERCISES = [
  // Jambes
  { id: 'squat', name: 'Squat barre', group: 'jambes', joints: ['genou', 'hanche', 'bas_du_dos'], loaded: true },
  { id: 'goblet_squat', name: 'Goblet squat', group: 'jambes', joints: ['genou', 'hanche'], loaded: true },
  { id: 'fentes', name: 'Fentes marchées', group: 'jambes', joints: ['genou', 'hanche', 'cheville'], loaded: true },
  { id: 'split_squat', name: 'Split squat bulgare', group: 'jambes', joints: ['genou', 'hanche'], loaded: true },
  { id: 'souleve_roumain', name: 'Soulevé de terre roumain', group: 'jambes', joints: ['hanche', 'bas_du_dos'], loaded: true },
  { id: 'hip_thrust', name: 'Hip thrust', group: 'jambes', joints: ['hanche'], loaded: true },
  { id: 'pont_fessier', name: 'Pont fessier', group: 'jambes', joints: [], loaded: false },
  { id: 'leg_curl', name: 'Leg curl', group: 'jambes', joints: ['genou'], loaded: true },
  { id: 'mollets', name: 'Mollets debout', group: 'jambes', joints: ['cheville'], loaded: true },
  { id: 'step_up', name: 'Montées sur banc', group: 'jambes', joints: ['genou', 'cheville'], loaded: true },
  { id: 'chaise', name: 'Chaise isométrique', group: 'jambes', joints: ['genou'], loaded: false },
  { id: 'abduction', name: 'Abduction hanche élastique', group: 'jambes', joints: [], loaded: false },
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
  { id: 'gainage', name: 'Gainage planche', group: 'tronc', joints: [], loaded: false },
  { id: 'gainage_lateral', name: 'Gainage latéral', group: 'tronc', joints: ['epaule'], loaded: false },
  { id: 'dead_bug', name: 'Dead bug', group: 'tronc', joints: [], loaded: false },
  { id: 'pallof', name: 'Pallof press', group: 'tronc', joints: [], loaded: true },
  { id: 'russian_twist', name: 'Russian twist', group: 'tronc', joints: ['bas_du_dos'], loaded: true },
];

export const EXERCISE_BY_ID = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

const sets = (n, reps, kg = 0) => Array.from({ length: n }, () => ({ reps, kg }));

export const STARTER_TEMPLATES = [
  {
    starter: 'haut',
    name: 'Haut du corps',
    exercises: [
      { exercise_id: 'developpe_couche', sets: sets(4, 8, 40) },
      { exercise_id: 'tractions', sets: sets(4, 6) },
      { exercise_id: 'developpe_militaire', sets: sets(3, 10, 20) },
      { exercise_id: 'rowing_haltere', sets: sets(3, 10, 16) },
      { exercise_id: 'face_pull', sets: sets(3, 15, 10) },
      { exercise_id: 'gainage', sets: sets(3, 45) },
    ],
  },
  {
    starter: 'bas',
    name: 'Bas du corps',
    exercises: [
      { exercise_id: 'squat', sets: sets(4, 6, 60) },
      { exercise_id: 'souleve_roumain', sets: sets(3, 8, 50) },
      { exercise_id: 'fentes', sets: sets(3, 10, 12) },
      { exercise_id: 'leg_curl', sets: sets(3, 12, 25) },
      { exercise_id: 'mollets', sets: sets(3, 15, 20) },
      { exercise_id: 'dead_bug', sets: sets(3, 10) },
    ],
  },
  {
    starter: 'coureur',
    name: 'Full body coureur',
    exercises: [
      { exercise_id: 'split_squat', sets: sets(3, 8, 10) },
      { exercise_id: 'hip_thrust', sets: sets(3, 10, 40) },
      { exercise_id: 'mollets', sets: sets(3, 15, 20) },
      { exercise_id: 'pompes', sets: sets(3, 12) },
      { exercise_id: 'rowing_inverse', sets: sets(3, 10) },
      { exercise_id: 'abduction', sets: sets(2, 15) },
      { exercise_id: 'gainage_lateral', sets: sets(2, 30) },
    ],
  },
];
