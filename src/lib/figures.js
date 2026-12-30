// Illustrations des exercices : poses clés (la figure s'anime de l'une à l'autre), muscles travaillés,
// consignes courtes et erreur fréquente. Rendu : src/ui/ExerciseFigure.jsx.
//
// Repères (de profil, la figure regarde vers la droite) :
// - hipAt : position de la hanche, l'origine étant au sol (y négatif = vers le haut) ;
// - nAt / fAt : chevilles (jambe proche / éloignée) ; aAt / bAt : mains ; sinon angles ;
// - t : inclinaison du buste (0 = droit, 90 = penché à l'horizontale vers l'avant, -90 = allongé tête à gauche) ;
// - angles de membres : 0 = vers le bas, 90 = vers l'avant, 180 = vers le haut ; n/f = [cuisse, flexion du genou, pied],
//   a/b = [bras, flexion du coude] ; nFoot / fFoot : angle absolu du pied (90 = à plat vers l'avant).

// Zones musculaires : [segment, début, fin, côté (+ avant / - arrière), épaisseur].
export const MUSCLES = {
  quadriceps: { label: 'Quadriceps', parts: [['thigh', 0.15, 0.85, 0.55]] },
  ischios: { label: 'Ischio-jambiers', parts: [['thigh', 0.15, 0.85, -0.55]] },
  fessiers: { label: 'Fessiers', parts: [['torso', -0.12, 0.16, -0.75, 1.25]] },
  moyen_fessier: { label: 'Moyen fessier', parts: [['torso', 0.0, 0.2, -0.1, 1.1]] },
  adducteurs: { label: 'Adducteurs', parts: [['thigh', 0.1, 0.65, 0, 0.8]] },
  mollets: { label: 'Mollets', parts: [['shin', 0.1, 0.55, -0.6]] },
  tibial: { label: 'Releveurs du pied', parts: [['shin', 0.15, 0.8, 0.5, 0.8]] },
  pieds: { label: 'Pieds et chevilles', parts: [['foot', 0, 1, 0, 1.2], ['shin', 0.75, 1, -0.4, 0.8]] },
  abdos: { label: 'Abdos', parts: [['torso', 0.15, 0.7, 0.62]] },
  obliques: { label: 'Obliques', parts: [['torso', 0.12, 0.55, 0.1, 0.9]] },
  lombaires: { label: 'Lombaires', parts: [['torso', 0.08, 0.5, -0.65]] },
  dorsaux: { label: 'Dorsaux', parts: [['torso', 0.45, 0.9, -0.6]] },
  pectoraux: { label: 'Pectoraux', parts: [['torso', 0.66, 0.92, 0.62]] },
  epaules: { label: 'Épaules', parts: [['upper', 0, 0.35, 0, 1.3]] },
  triceps: { label: 'Triceps', parts: [['upper', 0.2, 0.85, -0.5]] },
  biceps: { label: 'Biceps', parts: [['upper', 0.2, 0.85, 0.5]] },
  psoas: { label: 'Fléchisseurs de hanche', parts: [['thigh', 0, 0.35, 0.55], ['torso', -0.05, 0.12, 0.55, 0.9]] },
  haut_dos: { label: 'Haut du dos', parts: [['torso', 0.78, 1, -0.55]] },
};

// ---------- aides ----------
const ST = (o = {}) => ({ t: 0, hipAt: [0, -88], nAt: [4, -6], fAt: [-4, -6], nFoot: 90, fFoot: 90, a: [8, 15], b: [-8, 15], ...o });
const UP = { pole: { n: [0.3, -1], f: [0.3, -1] } };
const HIPS = { a: [-35, 115], b: [-35, 115] };
const HANG = { a: [0, 0], b: [0, 0] };
const rd = (d) => (d * Math.PI) / 180;
const r1 = (v) => Math.round(v * 10) / 10;

// Corps gainé en ligne droite, pivot aux pieds P (cheville), angle th avec le sol.
// dir = 1 : face au sol, tête à droite ; dir = -1 : sur le dos, tête à gauche.
function line(P, th, dir = 1, o = {}) {
  const u = [dir * Math.cos(rd(th)), -Math.sin(rd(th))];
  const hip = [P[0] + u[0] * 84, P[1] + u[1] * 84];
  const sh = [hip[0] + u[0] * 50, hip[1] + u[1] * 50];
  return { t: dir * (90 - th), hipAt: [r1(hip[0]), r1(hip[1])], nAt: P, fAt: [P[0] - 2 * dir, P[1]], nFoot: dir > 0 ? 12 : 150, fFoot: dir > 0 ? 12 : 150, sh, ...o };
}

// Gainage latéral vu de face, couché sur le côté droit (jambe proche en bas), pieds à gauche.
function sideLine(Pn, th, o = {}) {
  const u = [Math.cos(rd(th)), -Math.sin(rd(th))];
  const tN = [Math.sin(rd(th)), Math.cos(rd(th))];
  const hipN = [Pn[0] + u[0] * 84, Pn[1] + u[1] * 84];
  const hip = [hipN[0] - tN[0] * 9, hipN[1] - tN[1] * 9];
  const sh = [hip[0] + u[0] * 50, hip[1] + u[1] * 50];
  const shN = [sh[0] + tN[0] * 17, sh[1] + tN[1] * 17];
  return { t: 90 - th, hipAt: [r1(hip[0]), r1(hip[1])], nAt: Pn, fAt: [r1(Pn[0] - tN[0] * 18), r1(Pn[1] - tN[1] * 18)], shN, ...o };
}

const push = (P, th, o) => { const l = line(P, th, 1); return { ...l, ...o }; };

// ---------- figures ----------
const pushTop = push([-128, -19], 19.5, { aAt: [4, -5], bAt: [2, -5] });
const pushLow = push([-128, -19], 3, { aAt: [4, -5], bAt: [2, -5] });
const plank = push([-128, -19], 6.6, { aAt: [26, -5], bAt: [24, -5], pole: { a: [0, 1], b: [0, 1] } });
// Pompes sur les genoux : pivot au genou, tibias au sol.
function kneeLine(K, th, o = {}) {
  const u = [Math.cos(rd(th)), -Math.sin(rd(th))];
  const hip = [K[0] + u[0] * 43, K[1] + u[1] * 43];
  const thA = (Math.atan2(-u[0], -u[1]) * 180) / Math.PI;
  return { t: 90 - th, hipAt: [r1(hip[0]), r1(hip[1])], n: [r1(thA), r1(thA + 112), -70], f: [r1(thA), r1(thA + 112), -70], ...o };
}
const kneeTop = kneeLine([-66, -7], 30, { aAt: [6, -5], bAt: [4, -5] });
const side1 = sideLine([-110, -6], 12.2, { b: [180, 0] });

export const FIGURES = {
  // ----- Pieds et chevilles -----
  mollets_excentriques: {
    poses: [
      { t: 0, hipAt: [-4, -125], nAt: [-4.6, -41.6], nFoot: 45, f: [0, 80, -20], a: [60, 20], b: [55, 20] },
      { t: 0, hipAt: [-7, -107], nAt: [-7, -23.5], nFoot: 120, f: [0, 80, -20], a: [60, 20], b: [55, 20] },
    ],
    props: [{ k: 'box', at: 'toeN', dx: -6, dy: 3, w: 60, align: 'left' }, { k: 'wall', at: 'handN', dx: 4 }],
    period: 4, m: ['mollets'], m2: ['pieds'],
    how: ['Monte sur la pointe avec les deux pieds.', 'Retire un pied et descends le talon très lentement (3 à 4 s).', 'Remonte avec les deux pieds.'],
    avoid: 'Descendre vite : c\'est la descente lente qui renforce le tendon.',
  },
  pointes_une_jambe: {
    poses: [
      { ...ST({ hipAt: [-6, -88], nAt: [-6.4, -6] }), f: [5, 85, -20], fAt: undefined, a: [60, 20], b: [55, 20] },
      { ...ST({ hipAt: [-3, -99], nAt: [-2, -17], nFoot: 45 }), f: [5, 85, -20], fAt: undefined, a: [60, 20], b: [55, 20] },
    ],
    props: [{ k: 'wall', at: 'handN', dx: 4 }],
    period: 2, m: ['mollets'], m2: ['pieds'],
    how: ['Debout sur une jambe, une main au mur.', 'Monte le plus haut possible sur la pointe.', 'Redescends en contrôlant.'],
    avoid: 'Rester à mi-hauteur : monte vraiment sur l\'avant du pied.',
  },
  equilibre: {
    poses: [
      { ...ST({ hipAt: [0, -88], nAt: [2, -6], a: [40, 10], b: [-30, 10] }), fAt: undefined, f: [70, 95, -10] },
      { ...ST({ t: 4, hipAt: [1, -87], nAt: [2, -6], a: [50, 10], b: [-40, 10] }), fAt: undefined, f: [65, 90, -10] },
    ],
    period: 3, m: ['pieds', 'moyen_fessier'], m2: ['mollets'],
    how: ['Tiens-toi sur une jambe, genou légèrement fléchi.', 'Regarde un point fixe, respire calmement.', 'Pour corser : ferme les yeux ou tiens-toi sur un coussin.'],
    avoid: 'Bloquer le genou en extension complète.',
  },
  sautillements: {
    poses: [
      ST({ hipAt: [0, -84], nAt: [-4, -15], fAt: [-7, -15], nFoot: 40, fFoot: 40, a: [-15, 90], b: [-20, 90] }),
      ST({ hipAt: [0, -106], nAt: [-2, -34], fAt: [-5, -34], nFoot: 25, fFoot: 25, a: [-15, 90], b: [-20, 90] }),
    ],
    period: 0.9, m: ['mollets', 'pieds'],
    how: ['Petits sauts rapides sur l\'avant du pied.', 'Genoux presque tendus, chevilles toniques comme des ressorts.', 'Reste léger, sans bruit à la réception.'],
    avoid: 'Atterrir sur les talons.',
  },
  marche_talons: {
    poses: [
      ST({ hipAt: [2, -86], nAt: [22, -9], fAt: [-18, -9], nFoot: 145, fFoot: 145, a: [-25, 30], b: [25, 30] }),
      ST({ hipAt: [2, -86], nAt: [-18, -9], fAt: [22, -9], nFoot: 145, fFoot: 145, a: [25, 30], b: [-25, 30] }),
    ],
    period: 1.4, m: ['tibial'], m2: ['pieds'],
    how: ['Marche sur les talons, pointes de pied relevées.', 'Petits pas, buste droit.', 'Garde les orteils en l\'air tout le long.'],
    avoid: 'Laisser retomber la pointe du pied entre deux pas.',
  },

  // ----- Ciblés blessures du coureur -----
  mollets_maintien: {
    poses: [
      { ...ST({ hipAt: [-3, -99], nAt: [-2, -17], fAt: [-5, -17], nFoot: 45, fFoot: 45 }), a: [60, 20], b: [55, 20] },
      { ...ST({ hipAt: [-3, -98], nAt: [-2, -16], fAt: [-5, -16], nFoot: 47, fFoot: 47 }), a: [60, 20], b: [55, 20] },
    ],
    props: [{ k: 'wall', at: 'handN', dx: 4 }],
    period: 3, m: ['mollets'], m2: ['pieds'],
    how: ['Une main au mur, monte sur la pointe des deux pieds.', 'Tiens à mi-hauteur sans bouger, en respirant.', 'Quand c\'est facile : la même chose sur une jambe.'],
    avoid: 'Serrer les dents : la douleur reste à 3 sur 10 au plus.',
  },
  mollets_flechis: {
    poses: [
      { ...ST({ t: 4, hipAt: [-14, -80], nAt: [-6, -6] }), fAt: undefined, f: [0, 95, -20], a: [60, 20], b: [55, 20] },
      { ...ST({ t: 4, hipAt: [-10, -91], nAt: [-2, -17], nFoot: 45 }), fAt: undefined, f: [0, 95, -20], a: [60, 20], b: [55, 20] },
    ],
    props: [{ k: 'wall', at: 'handN', dx: 4 }],
    period: 3, m: ['mollets'], m2: ['pieds', 'quadriceps'],
    how: ['Sur une jambe, genou plié, une main au mur.', 'Monte le talon en 2 s sans tendre le genou.', 'Redescends en 3 s. Trop dur ? Fais-le sur deux jambes.'],
    avoid: 'Tendre le genou en montant : c\'est lui, plié, qui fait travailler le muscle profond.',
  },
  mollets_serviette: {
    poses: [
      { ...ST({ hipAt: [-6, -92], nAt: [-6.4, -10], nFoot: 100 }), fAt: undefined, f: [5, 85, -20], a: [60, 20], b: [55, 20] },
      { ...ST({ hipAt: [-3, -104], nAt: [-2, -22], nFoot: 52 }), fAt: undefined, f: [5, 85, -20], a: [60, 20], b: [55, 20] },
    ],
    props: [{ k: 'box', at: 'toeN', dx: -4, dy: 2, w: 22, align: 'left' }, { k: 'wall', at: 'handN', dx: 4 }],
    period: 5, m: ['mollets', 'pieds'],
    how: ['Une serviette roulée sous les orteils, une main au mur.', 'Monte en 3 s sur un pied, pause 2 s en haut.', 'Redescends en 3 s. Ajoute un sac à dos quand 12 passent bien.'],
    avoid: 'Aller vite : c\'est la lenteur qui renforce la voûte du pied.',
  },
  pointes_mur: {
    poses: [
      ST({ t: -8, hipAt: [-22, -86], nAt: [8, -6], fAt: [4, -6], ...HANG }),
      ST({ t: -8, hipAt: [-22, -86], nAt: [8, -6], fAt: [4, -6], nFoot: 128, fFoot: 128, ...HANG }),
    ],
    props: [{ k: 'wall', at: 'hip', dx: -24 }],
    period: 2, m: ['tibial'], m2: ['pieds'],
    how: ['Dos et fesses au mur, pieds un pas devant.', 'Lève les pointes vers toi, talons au sol.', 'Redescends lentement, sans claquer.'],
    avoid: 'Plier les genoux ou décoller les fesses du mur.',
  },
  pied_court: {
    poses: [
      { ...ST({ hipAt: [0, -88], nAt: [14, -6], fAt: [-14, -6], ...HIPS }) },
      { ...ST({ hipAt: [0, -89], nAt: [14, -8], fAt: [-14, -8], nFoot: 82, fFoot: 82, ...HIPS }) },
    ],
    period: 3, m: ['pieds'],
    how: ['Pieds à plat, orteils détendus.', 'Rapproche l\'avant du pied du talon : la voûte se creuse. Tiens 5 s.', 'Relâche. Sur un pied quand c\'est facile.'],
    avoid: 'Crisper ou griffer avec les orteils.',
  },
  abduction_allongee: {
    view: 'front',
    poses: [
      { ...sideLine([-110, -10], 1, {}), aAt: [70, -6], b: [-60, 20], pole: { a: [0, 1] } },
      { ...sideLine([-110, -10], 1, {}), fAt: [-94, -78], aAt: [70, -6], b: [-60, 20], pole: { a: [0, 1] } },
    ],
    period: 3, m: ['moyen_fessier'], m2: ['fessiers'],
    how: ['Allongé sur le côté, corps bien aligné, jambes tendues.', 'Monte la jambe du dessus, talon légèrement vers l\'arrière.', 'Redescends en 3 s.'],
    avoid: 'Basculer le bassin en arrière ou tourner la pointe vers le plafond.',
  },
  fessier_mur: {
    view: 'front',
    poses: [
      { t: 0, hipAt: [-6, -88], nAt: [12, -8], fAt: [-14, -6], a: [10, 0], b: [-55, 60] },
      { t: 0, hipAt: [-6, -88], nAt: [13, -8], fAt: [-14, -6], a: [10, 0], b: [-55, 60] },
    ],
    props: [{ k: 'wall', at: 'ankleN', dx: 14 }],
    period: 3, m: ['moyen_fessier'], m2: ['fessiers'],
    how: ['Debout, côté contre un mur, poids sur la jambe éloignée du mur.', 'Pousse l\'autre pied contre le mur sans bouger.', 'Commence à la moitié de ta force, monte doucement.'],
    avoid: 'Pencher le buste vers le mur.',
  },
  bassin_marche: {
    view: 'front',
    poses: [
      { t: 3, hipAt: [0, -118], nAt: [18, -22], fAt: [-9, -36], a: [20, 40], b: [-35, -110] },
      { t: -4, hipAt: [0, -121], nAt: [14, -44], fAt: [-9, -36], a: [20, 40], b: [-35, -110] },
    ],
    props: [{ k: 'box', at: 'ankleF', dx: -8, dy: 6, w: 40 }],
    period: 3, m: ['moyen_fessier'], m2: ['obliques'],
    how: ['Un pied sur une marche, l\'autre dans le vide.', 'Laisse descendre doucement la hanche libre.', 'Remonte-la plus haut que l\'autre, genou d\'appui tendu.'],
    avoid: 'Plier le genou d\'appui : seul le bassin bouge.',
  },
  descente_marche: {
    poses: [
      { t: 4, hipAt: [0, -120], nAt: [2, -38], nFoot: 90, fAt: [22, -48], fFoot: 95, ...HIPS },
      { t: 18, hipAt: [-14, -98], nAt: [2, -38], nFoot: 90, fAt: [30, -12], fFoot: 110, ...HIPS },
    ],
    props: [{ k: 'box', at: 'ankleN', dy: 5, dx: -6, w: 46 }],
    period: 3.6, m: ['quadriceps', 'fessiers'], m2: ['moyen_fessier'],
    how: ['Debout sur une marche, une jambe dans le vide.', 'Plie en 3 s jusqu\'à effleurer le sol du talon.', 'Remonte sans prendre appui en bas.'],
    avoid: 'Laisser le genou rentrer vers l\'intérieur : il suit le deuxième orteil.',
  },
  pont_long: {
    poses: [
      { ...UP, t: -92, hipAt: [-60, -12], nAt: [14, -6], fAt: [12, -6], nFoot: 150, fFoot: 150, aAt: [-48, -5], bAt: [-46, -5] },
      { ...UP, t: -114, hipAt: [-60, -30], nAt: [14, -6], fAt: [12, -6], nFoot: 150, fFoot: 150, aAt: [-48, -5], bAt: [-46, -5] },
    ],
    period: 4, m: ['ischios'], m2: ['fessiers'],
    how: ['Sur le dos, talons loin des fesses, genoux à peine pliés.', 'Monte le bassin en appuyant dans les talons.', 'Tiens. Plus dur : sur une seule jambe.'],
    avoid: 'Creuser le bas du dos.',
  },
  deadlift_une_jambe: {
    poses: [
      { ...ST({ hipAt: [0, -88], nAt: [2, -6] }), fAt: undefined, f: [0, 20, 0], ...HANG },
      { ...ST({ t: 72, hipAt: [-12, -84], nAt: [2, -6] }), fAt: undefined, f: [-68, 6, 0], ...HANG },
    ],
    period: 3.6, m: ['ischios', 'fessiers'], m2: ['pieds', 'lombaires'],
    how: ['Sur une jambe, genou souple.', 'Bascule le buste et tends l\'autre jambe derrière, dos plat.', 'Remonte en serrant la fesse. Un doigt au mur si besoin.'],
    avoid: 'Ouvrir le bassin sur le côté ou arrondir le dos.',
  },

  // ----- Hanches et fessiers -----
  pont_une_jambe: {
    poses: [
      { ...UP, t: -92, hipAt: [-48, -12], nAt: [3, -6], nFoot: 90, f: [135, 0, 0], a: [90, 0], b: [90, 0] },
      { ...UP, t: -121, hd: 31, hipAt: [-42, -38], nAt: [3, -6], nFoot: 90, f: [118, 0, 0], a: [95, 0], b: [95, 0] },
    ],
    period: 2.4, m: ['fessiers'], m2: ['ischios'],
    how: ['Sur le dos, un pied au sol, l\'autre jambe tendue.', 'Pousse dans le talon et monte le bassin.', 'Genou, hanche et épaule alignés en haut, puis redescends lentement.'],
    avoid: 'Cambrer le bas du dos au lieu de serrer la fesse.',
  },
  pont_fessier: {
    poses: [
      { ...UP, t: -92, hipAt: [-48, -12], nAt: [3, -6], fAt: [0, -6], nFoot: 90, fFoot: 90, a: [90, 0], b: [90, 0] },
      { ...UP, t: -121, hd: 31, hipAt: [-42, -38], nAt: [3, -6], fAt: [0, -6], nFoot: 90, fFoot: 90, a: [95, 0], b: [95, 0] },
    ],
    period: 2.4, m: ['fessiers'], m2: ['ischios'],
    how: ['Sur le dos, genoux pliés, pieds à plat.', 'Pousse dans les talons et monte le bassin.', 'Serre les fesses 1 s en haut, redescends lentement.'],
    avoid: 'Pousser avec le bas du dos (cambrure).',
  },
  clamshell: {
    poses: [
      { t: -90, hipAt: [0, -16], n: [84, 172, -90], f: [78, 168, -90], a: [45, 40], b: [-92, 150] },
      { t: -90, hipAt: [0, -16], n: [122, 152, -90], f: [78, 168, -90], a: [45, 40], b: [-92, 150] },
    ],
    props: [{ k: 'loop', a: 'kneeN', b: 'kneeF' }],
    period: 2.2, m: ['moyen_fessier'], m2: ['fessiers'],
    how: ['Allongé sur le côté, genoux pliés, pieds collés.', 'Ouvre le genou du dessus comme un coquillage.', 'Le bassin ne bascule pas en arrière.'],
    avoid: 'Rouler le bassin pour ouvrir plus grand.',
  },
  marche_laterale: {
    view: 'front',
    poses: [
      { t: 0, hipAt: [-8, -80], nAt: [10, -6], fAt: [-26, -6], a: [15, 30], b: [-15, -30] },
      { t: 0, hipAt: [8, -80], nAt: [28, -6], fAt: [-10, -6], a: [15, 30], b: [-15, -30] },
    ],
    props: [{ k: 'loop', a: 'kneeN', b: 'kneeF' }],
    period: 1.6, m: ['moyen_fessier'], m2: ['fessiers', 'quadriceps'],
    how: ['Élastique au-dessus des genoux, demi-squat.', 'Pas de côté en gardant la tension.', 'Les genoux poussent vers l\'extérieur.'],
    avoid: 'Laisser les genoux rentrer vers l\'intérieur.',
  },
  abduction: {
    view: 'front',
    poses: [
      { t: 0, hipAt: [0, -88], nAt: [9, -6], fAt: [-9, -6], a: [10, 0], b: [-60, 0] },
      { t: -4, hipAt: [-3, -88], nAt: [42, -16], fAt: [-12, -6], a: [10, 0], b: [-60, 0] },
    ],
    props: [{ k: 'loop', a: 'ankleN', b: 'ankleF' }],
    period: 2, m: ['moyen_fessier'],
    how: ['Debout, élastique aux chevilles, une main en appui.', 'Écarte la jambe sur le côté, pointe de pied vers l\'avant.', 'Reviens lentement.'],
    avoid: 'Pencher le buste du côté opposé.',
  },
  copenhague: {
    view: 'front',
    poses: [
      { ...sideLine([-70, -50], -6, {}), nAt: [-30, -8], aAt: [40, -5], b: [-95, 40], pole: { a: [0, 1] } },
      { ...sideLine([-70, -50], -6, {}), nAt: [-62, -34], aAt: [40, -5], b: [-95, 40], pole: { a: [0, 1] } },
    ],
    props: [{ k: 'bench', at: 'ankleF', dy: 6, w: 50 }],
    period: 3, m: ['adducteurs'], m2: ['obliques'],
    how: ['Gainage latéral, la cheville du dessus posée sur un banc.', 'Monte le bassin et la jambe du dessous vers le banc.', 'Corps aligné, tiens la position.'],
    avoid: 'Laisser tomber les hanches.',
  },

  // ----- Jambes -----
  squat_pdc: {
    poses: [ST({ t: 5, a: [20, 10], b: [10, 10] }), ST({ t: 42, hipAt: [-28, -50], a: [88, 0], b: [84, 0] })],
    period: 2.6, m: ['quadriceps', 'fessiers'], m2: ['ischios'],
    how: ['Pieds largeur d\'épaules, poids sur tout le pied.', 'Descends en poussant les fesses en arrière, dos droit.', 'Remonte en poussant le sol.'],
    avoid: 'Décoller les talons ou laisser les genoux rentrer.',
  },
  squat: {
    poses: [ST({ t: 5, a: [-40, 155], b: [-40, 155] }), ST({ t: 45, hipAt: [-28, -50], a: [-25, 150], b: [-25, 150] })],
    props: [{ k: 'plate', at: 'sh', dx: -6, dy: -4 }],
    period: 2.8, m: ['quadriceps', 'fessiers'], m2: ['lombaires', 'ischios'],
    how: ['Barre sur le haut du dos, gainage fort.', 'Descends jusqu\'aux cuisses parallèles.', 'Remonte en gardant la poitrine haute.'],
    avoid: 'Arrondir le dos en bas du mouvement.',
  },
  goblet_squat: {
    poses: [ST({ t: 5, a: [25, 140], b: [25, 140] }), ST({ t: 35, hipAt: [-26, -48], a: [45, 120], b: [45, 120] })],
    props: [{ k: 'dumbbell', at: 'handN' }],
    period: 2.6, m: ['quadriceps', 'fessiers'], m2: ['abdos'],
    how: ['Tiens l\'haltère contre la poitrine.', 'Descends entre tes genoux, coudes à l\'intérieur.', 'Buste droit, remonte en poussant le sol.'],
    avoid: 'Laisser la charge tirer le buste vers l\'avant.',
  },
  fentes_arriere: {
    poses: [
      ST({ ...HIPS }),
      ST({ ...HIPS, t: 4, hipAt: [-10, -52], nAt: [20, -6], fAt: [-62, -16], fFoot: 40 }),
    ],
    period: 2.6, m: ['quadriceps', 'fessiers'], m2: ['ischios'],
    how: ['Recule une jambe et descends le genou arrière vers le sol.', 'Le genou avant reste au-dessus de la cheville.', 'Pousse sur le pied avant pour revenir.'],
    avoid: 'Pencher le buste vers l\'avant.',
  },
  fentes: {
    poses: [
      ST({ ...HANG, hipAt: [-20, -88], nAt: [-16, -6], fAt: [-24, -6] }),
      ST({ ...HANG, t: 3, hipAt: [5, -52], nAt: [36, -6], fAt: [-46, -16], fFoot: 40 }),
    ],
    props: [{ k: 'dumbbell', at: 'handN' }, { k: 'dumbbell', at: 'handF' }],
    period: 2.6, m: ['quadriceps', 'fessiers'], m2: ['ischios'],
    how: ['Grand pas en avant, haltères le long du corps.', 'Descends le genou arrière près du sol.', 'Ramène le pied arrière et enchaîne de l\'autre côté.'],
    avoid: 'Faire des pas trop courts : le genou avant dépasse les orteils.',
  },
  split_squat: {
    poses: [
      ST({ ...HIPS, hipAt: [-6, -84], nAt: [24, -6], fAt: [-58, -46], fFoot: -100 }),
      ST({ ...HIPS, t: 6, hipAt: [-12, -50], nAt: [24, -6], fAt: [-58, -46], fFoot: -100 }),
    ],
    props: [{ k: 'bench', at: 'ankleF', dy: 5, w: 46 }],
    period: 2.8, m: ['quadriceps', 'fessiers'], m2: ['psoas'],
    how: ['Pied arrière posé sur un banc, pied avant loin devant.', 'Descends à la verticale, buste droit.', 'Pousse sur le talon avant pour remonter.'],
    avoid: 'Mettre le pied avant trop près du banc.',
  },
  souleve_roumain: {
    poses: [ST({ ...HANG, t: 2 }), ST({ ...HANG, t: 78, hd: -12, hipAt: [-24, -83] })],
    props: [{ k: 'dumbbell', at: 'handN' }, { k: 'dumbbell', at: 'handF' }],
    period: 3, m: ['ischios', 'fessiers'], m2: ['lombaires'],
    how: ['Genoux légèrement fléchis, dos bien plat.', 'Pousse les fesses loin en arrière, les charges glissent le long des cuisses.', 'Remonte en serrant les fesses.'],
    avoid: 'Arrondir le dos pour descendre plus bas.',
  },
  hip_thrust: {
    poses: [
      { ...UP, t: -62, hipAt: [-50, -26], nAt: [3, -6], fAt: [0, -6], nFoot: 90, fFoot: 90, a: [115, 20], b: [115, 20] },
      { ...UP, t: -90, hipAt: [-44, -54], nAt: [3, -6], fAt: [0, -6], nFoot: 90, fFoot: 90, a: [92, 10], b: [92, 10] },
    ],
    props: [{ k: 'bench', at: 'sh', dy: 9, dx: 14, w: 46, align: 'right' }, { k: 'plate', at: 'hip', dy: -15 }],
    period: 2.6, m: ['fessiers'], m2: ['ischios', 'quadriceps'],
    how: ['Haut du dos sur un banc, charge sur les hanches.', 'Pousse dans les talons, monte jusqu\'à l\'horizontale.', 'Menton rentré, serre les fesses en haut.'],
    avoid: 'Finir en cambrant le dos.',
  },
  leg_curl: {
    poses: [
      { t: 90, hipAt: [-10, -60], n: [-90, 0, 0], f: [-90, 0, 0], a: [0, 30], b: [0, 30] },
      { t: 90, hipAt: [-10, -60], n: [-90, 105, 0], f: [-90, 105, 0], a: [0, 30], b: [0, 30] },
    ],
    props: [{ k: 'bench', at: 'hip', dy: 10, dx: -40, w: 100, align: 'left' }],
    period: 2.4, m: ['ischios'], m2: ['mollets'],
    how: ['Allongé sur le ventre, chevilles sous le rouleau.', 'Ramène les talons vers les fesses.', 'Redescends lentement.'],
    avoid: 'Décoller le bassin du banc.',
  },
  mollets: {
    poses: [
      ST({ ...HANG, hipAt: [-6, -88], nAt: [-6.4, -6], fAt: [-9.4, -6] }),
      ST({ ...HANG, hipAt: [-3, -99], nAt: [-2, -17], fAt: [-5, -17], nFoot: 45, fFoot: 45 }),
    ],
    props: [{ k: 'dumbbell', at: 'handN' }, { k: 'dumbbell', at: 'handF' }],
    period: 2, m: ['mollets'],
    how: ['Debout, charges en main.', 'Monte sur la pointe des pieds, pause 1 s.', 'Redescends lentement, talons au sol.'],
    avoid: 'Rebondir en bas du mouvement.',
  },
  step_up: {
    poses: [
      ST({ ...HIPS, hipAt: [-26, -78], nAt: [14, -38], fAt: [-30, -6] }),
      ST({ ...HIPS, hipAt: [10, -120], nAt: [14, -38], fAt: [2, -56], fFoot: 60 }),
    ],
    props: [{ k: 'box', at: 'ankleN', dy: 5, dx: 6, w: 52 }],
    period: 2.6, m: ['quadriceps', 'fessiers'], m2: ['mollets'],
    how: ['Pose tout le pied sur le banc ou la marche.', 'Monte en poussant sur la jambe du dessus, pas sur celle du sol.', 'Redescends lentement.'],
    avoid: 'S\'aider en poussant avec le pied resté au sol.',
  },
  chaise: {
    poses: [
      { t: 0, hipAt: [-38, -48], nAt: [5, -6], fAt: [2, -6], nFoot: 90, fFoot: 90, a: [40, 30], b: [40, 30] },
      { t: 0, hipAt: [-38, -47], nAt: [5, -6], fAt: [2, -6], nFoot: 90, fFoot: 90, a: [42, 30], b: [42, 30] },
    ],
    props: [{ k: 'wall', at: 'hip', dx: -21 }],
    period: 3, m: ['quadriceps'], m2: ['fessiers'],
    how: ['Dos contre un mur, cuisses à l\'horizontale.', 'Genoux au-dessus des chevilles.', 'Tiens en respirant.'],
    avoid: 'Poser les mains sur les cuisses.',
  },
  squat_saute: {
    poses: [
      ST({ t: 40, hipAt: [-26, -52], a: [-45, 10], b: [-45, 10] }),
      ST({ t: -2, hipAt: [0, -112], nAt: [2, -30], fAt: [-2, -30], nFoot: 35, fFoot: 35, a: [170, 0], b: [165, 0] }),
    ],
    period: 1.6, m: ['quadriceps', 'fessiers', 'mollets'],
    how: ['Demi-squat, bras en arrière.', 'Saute le plus haut possible en lançant les bras.', 'Réception souple, enchaîne.'],
    avoid: 'Atterrir jambes tendues et bruyamment.',
  },
  fentes_sautees: {
    poses: [
      ST({ hipAt: [0, -52], nAt: [32, -6], fAt: [-34, -16], fFoot: 40, a: [-35, 40], b: [40, 40] }),
      ST({ hipAt: [0, -100], nAt: [12, -24], fAt: [-12, -24], nFoot: 60, fFoot: 60, a: [0, 40], b: [0, 40] }),
      ST({ hipAt: [0, -52], nAt: [-34, -16], fAt: [32, -6], nFoot: 40, fFoot: 90, a: [40, 40], b: [-35, 40] }),
    ],
    period: 1.1, m: ['quadriceps', 'fessiers'], m2: ['mollets'],
    how: ['Position de fente.', 'Saute et inverse les jambes en l\'air.', 'Réception douce, genou arrière près du sol.'],
    avoid: 'Laisser le genou avant rentrer à la réception.',
  },
  sauts_lateraux: {
    // Toujours la même jambe d'appui : réception amortie à gauche, vol, réception à droite, vol.
    view: 'front',
    loop: true,
    hold: 0.08,
    poses: [
      { t: -4, hd: 3, hipAt: [-38, -80], xn: [0.9, 0.9], nAt: [-28, -6], xf: [0.97, 0.42], fAt: [-50, -24], a: [30, 20], b: [-34, -20] },
      { t: 0, hd: 0, hipAt: [0, -101], xn: [0.99, 0.99], nAt: [9, -19], xf: [0.97, 0.36], fAt: [-11, -46], a: [44, 16], b: [-44, -16] },
      { t: 4, hd: -3, hipAt: [38, -80], xn: [0.9, 0.9], nAt: [48, -6], xf: [0.97, 0.42], fAt: [26, -24], a: [34, 20], b: [-30, -20] },
      { t: 0, hd: 0, hipAt: [0, -101], xn: [0.99, 0.99], nAt: [9, -19], xf: [0.97, 0.36], fAt: [-11, -46], a: [44, 16], b: [-44, -16] },
    ],
    period: 1.4, m: ['moyen_fessier', 'pieds'], m2: ['mollets', 'quadriceps'],
    how: ['Sur une jambe, saute de côté.', 'Réception sur la même jambe, genou souple, stabilise 1 s.', 'Repars dans l\'autre sens.'],
    avoid: 'Laisser le genou rentrer vers l\'intérieur à la réception.',
  },
  kettlebell_swing: {
    poses: [
      ST({ t: 70, hd: -15, hipAt: [-26, -80], nAt: [6, -6], fAt: [2, -6], a: [-25, 0], b: [-25, 0] }),
      ST({ t: -3, a: [92, 0], b: [90, 0] }),
    ],
    props: [{ k: 'kb', at: 'handN' }],
    period: 1.4, m: ['fessiers', 'ischios'], m2: ['lombaires', 'abdos'],
    how: ['Charnière de hanche, dos plat, la charge entre les jambes.', 'Claque les hanches vers l\'avant : la charge monte seule.', 'Les bras ne tirent pas, ce sont les hanches.'],
    avoid: 'Faire un squat ou lever la charge avec les bras.',
  },
  nordic: {
    poses: [
      { t: 0, n: [0, 90, -10], f: [0, 90, -10], a: [10, 80], b: [10, 80] },
      { t: 55, hd: -10, n: [-55, 35, -10], f: [-55, 35, -10], a: [95, 10], b: [95, 10] },
    ],
    anchor: 'kneeN',
    props: [{ k: 'band', from: 'ankleN', to: 'ankleN', dx: -18, dy: 10 }],
    period: 3.4, m: ['ischios'], m2: ['fessiers'],
    how: ['À genoux, chevilles bloquées (partenaire ou meuble).', 'Descends le corps d\'un bloc, le plus lentement possible.', 'Rattrape-toi avec les mains, remonte en poussant.'],
    avoid: 'Plier les hanches : tout le corps reste droit.',
  },

  // ----- Poussée -----
  developpe_couche: {
    poses: [
      { t: -90, hipAt: [-40, -48], nAt: [3, -6], fAt: [0, -6], nFoot: 90, fFoot: 90, aAt: [-84, -70], bAt: [-86, -70], pole: { a: [0.3, 1], b: [0.3, 1], n: [0.3, -1], f: [0.3, -1] } },
      { t: -90, hipAt: [-40, -48], nAt: [3, -6], fAt: [0, -6], nFoot: 90, fFoot: 90, aAt: [-88, -101], bAt: [-90, -101], pole: { a: [0.3, 1], b: [0.3, 1], n: [0.3, -1], f: [0.3, -1] } },
    ],
    props: [{ k: 'bench', at: 'hip', dy: 10, dx: 16, w: 82, align: 'right' }, { k: 'plate', at: 'handN' }],
    period: 2.4, m: ['pectoraux', 'triceps'], m2: ['epaules'],
    how: ['Allongé, pieds au sol, omoplates serrées.', 'Descends la barre jusqu\'au milieu de la poitrine.', 'Pousse vers le haut sans décoller les fesses.'],
    avoid: 'Faire rebondir la barre sur la poitrine.',
  },
  pompes: {
    poses: [pushTop, pushLow],
    period: 2.2, m: ['pectoraux', 'triceps'], m2: ['abdos', 'epaules'],
    how: ['Mains sous les épaules, corps gainé de la tête aux pieds.', 'Descends la poitrine près du sol, coudes vers l\'arrière.', 'Pousse le sol pour remonter.'],
    avoid: 'Laisser les hanches s\'affaisser.',
  },
  pompes_genoux: {
    poses: [kneeTop, kneeLine([-66, -7], 10, { aAt: [6, -5], bAt: [4, -5] })],
    period: 2.2, m: ['pectoraux', 'triceps'], m2: ['abdos'],
    how: ['Genoux au sol, corps droit des genoux à la tête.', 'Descends la poitrine entre les mains.', 'Remonte en poussant fort.'],
    avoid: 'Plier les hanches et lever les fesses.',
  },
  developpe_militaire: {
    poses: [ST({ t: 0, a: [25, 155], b: [25, 155] }), ST({ t: -2, a: [176, 0], b: [176, 0] })],
    props: [{ k: 'dumbbell', at: 'handN' }],
    period: 2.4, m: ['epaules', 'triceps'], m2: ['abdos'],
    how: ['Debout, gainé, charges à hauteur d\'épaules.', 'Pousse au-dessus de la tête, bras tendus.', 'Redescends en contrôlant.'],
    avoid: 'Cambrer le bas du dos pour pousser.',
  },
  developpe_halteres: {
    poses: [
      { ...UP, t: -90, hipAt: [-42, -12], nAt: [3, -6], fAt: [0, -6], nFoot: 90, fFoot: 90, aAt: [-78, -40], bAt: [-80, -40], pole: { a: [0.3, 1], b: [0.3, 1], n: [0.3, -1], f: [0.3, -1] } },
      { t: -90, hipAt: [-42, -12], nAt: [3, -6], fAt: [0, -6], nFoot: 90, fFoot: 90, aAt: [-90, -66], bAt: [-92, -66], pole: { a: [0.3, 1], b: [0.3, 1], n: [0.3, -1], f: [0.3, -1] } },
    ],
    props: [{ k: 'dumbbell', at: 'handN' }],
    period: 2.4, m: ['pectoraux', 'triceps'],
    how: ['Allongé au sol, genoux pliés.', 'Descends jusqu\'à poser les coudes au sol.', 'Pousse les haltères vers le plafond.'],
    avoid: 'Écarter les coudes à 90° du corps.',
  },
  // ----- Kettlebell, haut du corps -----
  kb_rowing: {
    poses: [
      ST({ t: 75, hd: -10, hipAt: [-6, -84], nAt: [22, -6], fAt: [-28, -6], aAt: [44, -48], bAt: [72, -54] }),
      ST({ t: 75, hd: -10, hipAt: [-6, -84], nAt: [22, -6], fAt: [-28, -6], aAt: [22, -82], bAt: [72, -54], pole: { a: [-0.4, -1] } }),
    ],
    props: [{ k: 'bench', at: 'handF', dy: 5, dx: 10, w: 56 }, { k: 'kb', at: 'handN' }],
    period: 2.4, m: ['dorsaux'], m2: ['biceps', 'haut_dos'],
    how: ['Une main sur une chaise stable, dos plat.', 'Tire la kettlebell vers la hanche, coude près du corps.', 'Redescends lentement, bras tendu.'],
    avoid: 'Tourner le buste ou hausser l\'épaule pour monter la charge.',
  },
  kb_press_sol: {
    poses: [
      { ...UP, t: -90, hipAt: [-42, -12], nAt: [3, -6], fAt: [0, -6], nFoot: 90, fFoot: 90, aAt: [-78, -40], b: [88, 4], pole: { a: [0.3, 1], n: [0.3, -1], f: [0.3, -1] } },
      { t: -90, hipAt: [-42, -12], nAt: [3, -6], fAt: [0, -6], nFoot: 90, fFoot: 90, aAt: [-90, -66], b: [88, 4], pole: { a: [0.3, 1], n: [0.3, -1], f: [0.3, -1] } },
    ],
    props: [{ k: 'kb', at: 'handN' }],
    period: 2.6, m: ['pectoraux', 'triceps'], m2: ['epaules'],
    how: ['Allongé, genoux pliés. Prends la charge à deux mains pour la mettre en place.', 'Poignet droit, la kettlebell repose sur l\'avant-bras.', 'Pousse vers le plafond, redescends jusqu\'à poser le coude.'],
    avoid: 'Laisser le poignet se casser vers l\'arrière.',
  },
  kb_press: {
    poses: [ST({ a: [25, 150], b: [-22, 25] }), ST({ t: -1, a: [176, 0], b: [-26, 25] })],
    props: [{ k: 'kb', at: 'handN' }],
    period: 2.6, m: ['epaules', 'triceps'], m2: ['abdos', 'obliques'],
    how: ['Debout, fesses et ventre serrés, kettlebell contre l\'épaule.', 'Pousse droit au-dessus de la tête.', 'Redescends en 2 à 3 s.'],
    avoid: 'Cambrer ou te pencher sur le côté pour pousser.',
  },
  kb_halo: {
    view: 'front', loop: true, hold: 0,
    poses: [
      { hipAt: [0, -88], nAt: [15, -6], fAt: [-15, -6], aAt: [4, -152], bAt: [-4, -152], pole: { a: [1, 0.6], b: [-1, 0.6] } },
      { hipAt: [0, -88], nAt: [15, -6], fAt: [-15, -6], aAt: [27, -164], bAt: [19, -166], pole: { a: [1, 0.6], b: [-1, 0.6] } },
      { hipAt: [0, -88], nAt: [15, -6], fAt: [-15, -6], aAt: [4, -184], bAt: [-4, -184], pole: { a: [1, 0.6], b: [-1, 0.6] } },
      { hipAt: [0, -88], nAt: [15, -6], fAt: [-15, -6], aAt: [-19, -166], bAt: [-27, -164], pole: { a: [1, 0.6], b: [-1, 0.6] } },
    ],
    props: [{ k: 'kb', at: 'handN', dx: -4 }],
    period: 4, m: ['epaules'], m2: ['haut_dos', 'abdos'],
    how: ['Kettlebell légère tenue à deux mains devant le visage.', 'Fais-la tourner lentement autour de la tête, au plus près.', 'Change de sens à chaque répétition.'],
    avoid: 'Cambrer ou bouger la tête pour éviter la charge.',
  },
  kb_triceps: {
    poses: [ST({ a: [172, 118], b: [172, 118] }), ST({ a: [176, 4], b: [176, 4] })],
    props: [{ k: 'kb', at: 'handN' }],
    period: 2.6, m: ['triceps'], m2: ['epaules', 'abdos'],
    how: ['Kettlebell légère tenue à deux mains au-dessus de la tête.', 'Plie les coudes : la charge descend derrière la tête.', 'Tends les bras sans bouger les coudes.'],
    avoid: 'Cambrer le dos ou ouvrir les coudes.',
  },
  kb_pullover: {
    poses: [
      { ...UP, t: -90, hipAt: [-42, -12], nAt: [3, -6], fAt: [0, -6], nFoot: 90, fFoot: 90, a: [178, 4], b: [178, 4] },
      { ...UP, t: -90, hipAt: [-42, -12], nAt: [3, -6], fAt: [0, -6], nFoot: 90, fFoot: 90, a: [242, 8], b: [242, 8] },
    ],
    props: [{ k: 'kb', at: 'handN' }],
    period: 3, m: ['dorsaux'], m2: ['pectoraux', 'triceps', 'abdos'],
    how: ['Allongé, genoux pliés, charge à deux mains au-dessus de la poitrine.', 'Descends-la lentement derrière la tête, bras presque tendus.', 'Garde le bas du dos au sol et ramène.'],
    avoid: 'Descendre si bas que le dos se décolle.',
  },
  kb_curl: {
    poses: [ST({ a: [4, 8], b: [4, 8] }), ST({ a: [12, 122], b: [12, 122] })],
    props: [{ k: 'kb', at: 'handN' }],
    period: 2.4, m: ['biceps'], m2: ['abdos'],
    how: ['Debout, kettlebell tenue à deux mains par la poignée.', 'Plie les coudes sans les avancer.', 'Redescends en 3 s, bras tendus.'],
    avoid: 'Se balancer pour lancer la charge.',
  },
  kb_valise: {
    anchor: 'hip', loop: false,
    poses: [
      { t: 0, n: [20, 4, 0], f: [-16, 14, 0], a: [2, 2], b: [18, 20] },
      { t: 0, n: [-16, 14, 0], f: [20, 4, 0], a: [-2, 2], b: [-14, 20] },
    ],
    props: [{ k: 'kb', at: 'handN' }],
    period: 2, m: ['obliques'], m2: ['abdos', 'haut_dos'],
    how: ['Kettlebell lourde dans une main, comme une valise.', 'Marche lentement en restant bien droit.', 'Fais demi-tour si tu manques de place.'],
    avoid: 'Se pencher du côté de la charge.',
  },
  dips: {
    poses: [
      { t: 10, hipAt: [-6, -106], n: [-10, 80, -30], f: [-14, 80, -30], aAt: [2, -102], bAt: [0, -102] },
      { t: 22, hipAt: [-16, -76], n: [-10, 80, -30], f: [-14, 80, -30], aAt: [2, -102], bAt: [0, -102], pole: { a: [-1, -0.3], b: [-1, -0.3] } },
    ],
    props: [{ k: 'bar', at: 'handN', w: 16, posts: true }],
    period: 2.4, m: ['triceps', 'pectoraux'], m2: ['epaules'],
    how: ['Bras tendus sur les barres, épaules basses.', 'Descends jusqu\'aux coudes à 90°.', 'Pousse pour remonter.'],
    avoid: 'Descendre trop bas en forçant sur l\'avant de l\'épaule.',
  },
  landmine_press: {
    poses: [
      ST({ t: 12, hipAt: [-4, -86], nAt: [18, -6], fAt: [-30, -6], aAt: [22, -136], b: [20, 120] }),
      ST({ t: 16, hipAt: [0, -86], nAt: [18, -6], fAt: [-30, -6], aAt: [58, -170], b: [20, 120] }),
    ],
    props: [{ k: 'lever', from: 'handN', to: 'ankleN', dx: 150, dy: 2 }],
    period: 2.4, m: ['epaules', 'pectoraux'], m2: ['triceps', 'abdos'],
    how: ['Le bout de la barre à l\'épaule, pieds décalés.', 'Pousse vers le haut et l\'avant.', 'Gaine le ventre, ne tourne pas le buste.'],
    avoid: 'Se pencher en arrière pour pousser.',
  },

  // ----- Tirage -----
  tractions: {
    poses: [
      { t: 0, hipAt: [0, -80], n: [10, 60, -30], f: [5, 60, -30], aAt: [2, -186], bAt: [0, -186], pole: { a: [0.6, 1], b: [0.6, 1] } },
      { t: 4, hipAt: [-8, -116], n: [10, 60, -30], f: [5, 60, -30], aAt: [2, -186], bAt: [0, -186], pole: { a: [0.6, 1], b: [0.6, 1] } },
    ],
    props: [{ k: 'bar', at: 'handN', w: 50 }],
    period: 2.6, m: ['dorsaux', 'biceps'], m2: ['haut_dos', 'abdos'],
    how: ['Suspendu, mains un peu plus larges que les épaules.', 'Tire les coudes vers les hanches, menton au-dessus de la barre.', 'Redescends bras tendus.'],
    avoid: 'Se balancer pour s\'aider.',
  },
  rowing_barre: {
    poses: [
      ST({ t: 55, hd: -10, hipAt: [-16, -82], aAt: [30, -55], bAt: [28, -55] }),
      ST({ t: 55, hd: -10, hipAt: [-16, -82], aAt: [12, -82], bAt: [10, -82], pole: { a: [-0.4, -1], b: [-0.4, -1] } }),
    ],
    props: [{ k: 'plate', at: 'handN' }],
    period: 2.2, m: ['dorsaux', 'haut_dos'], m2: ['biceps', 'lombaires'],
    how: ['Buste penché, dos plat, genoux fléchis.', 'Tire la barre vers le nombril.', 'Serre les omoplates, redescends lentement.'],
    avoid: 'Arrondir le dos ou se redresser à chaque tirage.',
  },
  rowing_haltere: {
    poses: [
      ST({ t: 75, hd: -10, hipAt: [-6, -84], nAt: [22, -6], fAt: [-28, -6], aAt: [44, -44], bAt: [72, -54] }),
      ST({ t: 75, hd: -10, hipAt: [-6, -84], nAt: [22, -6], fAt: [-28, -6], aAt: [22, -82], bAt: [72, -54], pole: { a: [-0.4, -1] } }),
    ],
    props: [{ k: 'bench', at: 'handF', dy: 5, dx: 10, w: 56 }, { k: 'dumbbell', at: 'handN' }],
    period: 2.2, m: ['dorsaux'], m2: ['biceps', 'haut_dos'],
    how: ['Une main sur un banc, dos plat.', 'Tire l\'haltère vers la hanche, coude près du corps.', 'Redescends bras tendu.'],
    avoid: 'Tourner le buste pour monter la charge.',
  },
  tirage_vertical: {
    poses: [
      { t: -8, hipAt: [0, -50], nAt: [42, -6], fAt: [39, -6], nFoot: 90, fFoot: 90, aAt: [2, -150], bAt: [0, -150] },
      { t: -12, hipAt: [0, -50], nAt: [42, -6], fAt: [39, -6], nFoot: 90, fFoot: 90, aAt: [-4, -112], bAt: [-6, -112], pole: { a: [-0.2, 1], b: [-0.2, 1] } },
    ],
    props: [{ k: 'box', at: 'hip', dy: 10, w: 34 }, { k: 'cable', from: 'handN', to: 'handN', dy: -32 }],
    period: 2.4, m: ['dorsaux'], m2: ['biceps', 'haut_dos'],
    how: ['Assis, cuisses bloquées, bras tendus vers la barre.', 'Tire la barre vers le haut de la poitrine.', 'Remonte en contrôlant.'],
    avoid: 'Tirer derrière la nuque ou se pencher loin en arrière.',
  },
  face_pull: {
    poses: [
      ST({ t: -4, hipAt: [-4, -88], nAt: [10, -6], fAt: [-16, -6], aAt: [44, -142], bAt: [42, -142] }),
      ST({ t: -4, hipAt: [-4, -88], nAt: [10, -6], fAt: [-16, -6], aAt: [10, -162], bAt: [8, -162], pole: { a: [-0.6, -1], b: [-0.6, -1] } }),
    ],
    props: [{ k: 'cable', from: 'handN', to: 'handN', dx: 60 }],
    period: 2.2, m: ['haut_dos', 'epaules'],
    how: ['Câble ou élastique à hauteur du visage.', 'Tire vers le front en écartant les mains.', 'Coudes hauts, serre les omoplates.'],
    avoid: 'Tirer avec les coudes bas, vers la poitrine.',
  },
  rowing_inverse: {
    poses: [
      { ...line([62, -9], 28, -1), aAt: [-58, -112], bAt: [-60, -112], pole: { a: [0.3, 1], b: [0.3, 1] } },
      { ...line([62, -9], 47, -1), aAt: [-58, -112], bAt: [-60, -112], pole: { a: [0.3, 1], b: [0.3, 1] } },
    ],
    props: [{ k: 'bar', at: 'handN', w: 26, posts: true }],
    period: 2.4, m: ['dorsaux', 'haut_dos'], m2: ['biceps', 'abdos'],
    how: ['Sous une barre basse ou une table solide, corps droit.', 'Tire la poitrine vers la barre.', 'Redescends lentement, corps toujours gainé.'],
    avoid: 'Laisser tomber les hanches.',
  },
  rowing_elastique: {
    poses: [
      { t: -5, hipAt: [-40, -11], n: [90, 0, 0], f: [90, 0, 0], aAt: [-2, -48], bAt: [-4, -48] },
      { t: -8, hipAt: [-40, -11], n: [90, 0, 0], f: [90, 0, 0], aAt: [-36, -46], bAt: [-38, -46], pole: { a: [-1, 0], b: [-1, 0] } },
    ],
    props: [{ k: 'band', from: 'handN', to: 'toeN', toCur: true }],
    period: 2.2, m: ['dorsaux', 'haut_dos'], m2: ['biceps'],
    how: ['Assis, jambes tendues, élastique autour des pieds.', 'Tire les mains vers le ventre, coudes près du corps.', 'Serre les omoplates, reviens lentement.'],
    avoid: 'Se pencher en arrière pour tirer.',
  },

  // ----- Gainage -----
  gainage: {
    poses: [plank, { ...plank, hipAt: [plank.hipAt[0], plank.hipAt[1] - 2] }],
    period: 3.2, m: ['abdos'], m2: ['epaules', 'fessiers'],
    how: ['Avant-bras au sol, coudes sous les épaules.', 'Corps droit de la tête aux talons, fesses serrées.', 'Respire sans bloquer.'],
    avoid: 'Fesses trop hautes ou dos creusé.',
  },
  gainage_lateral: {
    view: 'front',
    poses: [
      { ...side1, aAt: [side1.shN[0] + 8, -5], pole: { a: [0, 1] } },
      { ...side1, ...sideLine([-110, -6], 14, { b: [175, 0] }), aAt: [side1.shN[0] + 8, -5], pole: { a: [0, 1] } },
    ],
    period: 3, m: ['obliques'], m2: ['moyen_fessier', 'epaules'],
    how: ['Sur le côté, coude sous l\'épaule, pieds empilés.', 'Monte le bassin : corps aligné.', 'Tiens sans laisser tomber les hanches.'],
    avoid: 'Bassin qui recule ou qui s\'affaisse.',
  },
  dead_bug: {
    poses: [
      { t: -90, hipAt: [0, -11], n: [100, 0, 0], f: [178, 92, 0], a: [178, 0], b: [265, 0] },
      { t: -90, hipAt: [0, -11], n: [178, 92, 0], f: [178, 92, 0], a: [178, 0], b: [178, 0] },
      { t: -90, hipAt: [0, -11], n: [178, 92, 0], f: [100, 0, 0], a: [265, 0], b: [178, 0] },
    ],
    period: 2.4, m: ['abdos'], m2: ['psoas'],
    how: ['Sur le dos, bras vers le plafond, genoux au-dessus des hanches.', 'Allonge un bras et la jambe opposée sans toucher le sol.', 'Le bas du dos reste collé au sol.'],
    avoid: 'Décoller le bas du dos en tendant la jambe.',
  },
  bird_dog: {
    poses: [
      { t: 82, hipAt: [0, -49], n: [0, 90, -60], f: [-92, 0, -80], a: [2, 0], b: [100, 0] },
      { t: 82, hipAt: [0, -49], n: [0, 90, -60], f: [0, 90, -60], a: [2, 0], b: [0, 0] },
      { t: 82, hipAt: [0, -49], n: [-92, 0, -80], f: [0, 90, -60], a: [100, 0], b: [0, 0] },
    ],
    period: 2.6, m: ['lombaires', 'fessiers'], m2: ['abdos', 'epaules'],
    how: ['À quatre pattes, dos plat.', 'Tends un bras et la jambe opposée, à l\'horizontale.', 'Reviens et change de côté, sans bouger le bassin.'],
    avoid: 'Monter la jambe trop haut en creusant le dos.',
  },
  superman: {
    poses: [
      { t: 90, hipAt: [-30, -10], n: [-90, 0, -90], f: [-90, 0, -90], a: [96, 0], b: [96, 0] },
      { t: 78, hd: -6, bend: -16, hipAt: [-30, -10], n: [-80, 0, -90], f: [-80, 0, -90], a: [112, 0], b: [112, 0] },
    ],
    period: 2.4, m: ['lombaires', 'fessiers'], m2: ['haut_dos'],
    how: ['Allongé sur le ventre, bras devant.', 'Décolle bras, poitrine et jambes de quelques centimètres.', 'Regarde le sol, tiens 2 s, redescends.'],
    avoid: 'Lever la tête et tirer sur la nuque.',
  },
  pallof: {
    poses: [
      ST({ t: 0, hipAt: [0, -84], nAt: [8, -6], fAt: [-8, -6], aAt: [16, -118], bAt: [14, -118], pole: { a: [-0.3, 1], b: [-0.3, 1] } }),
      ST({ t: 0, hipAt: [0, -84], nAt: [8, -6], fAt: [-8, -6], aAt: [55, -122], bAt: [53, -122] }),
    ],
    props: [{ k: 'band', from: 'handN', to: 'sh', dx: -70, dy: 18 }],
    period: 2.6, m: ['abdos', 'obliques'],
    how: ['De profil par rapport à l\'ancrage, élastique à la poitrine.', 'Tends les bras devant toi sans te laisser tourner.', 'Tiens 2 s, ramène.'],
    avoid: 'Laisser le buste pivoter vers l\'élastique.',
  },
  russian_twist: {
    poses: [
      { t: -38, hipAt: [0, -12], n: [125, 105, 0], f: [125, 105, 0], a: [60, 70], b: [60, 70], hd: 20 },
      { t: -34, hipAt: [0, -12], n: [125, 105, 0], f: [125, 105, 0], a: [20, 100], b: [20, 100], hd: 14 },
    ],
    props: [{ k: 'dumbbell', at: 'handN' }],
    period: 1.6, m: ['obliques', 'abdos'],
    how: ['Assis, buste incliné en arrière, pieds décollés.', 'Tourne les épaules d\'un côté puis de l\'autre.', 'La charge suit le buste, pas seulement les bras.'],
    avoid: 'Arrondir le dos.',
  },
};

// ---------- mobilité ----------
const MOB = {
  m_genoux: {
    poses: [
      ST({ hipAt: [0, -90], nAt: [18, -52], nFoot: 60, fAt: [-2, -14], fFoot: 45, a: [-35, 80], b: [45, 85] }),
      ST({ hipAt: [0, -90], fAt: [18, -52], fFoot: 60, nAt: [-2, -14], nFoot: 45, a: [45, 85], b: [-35, 80] }),
    ],
    period: 0.8, m: ['psoas'], m2: ['mollets'],
  },
  m_talons_fesses: {
    poses: [
      ST({ hipAt: [0, -90], nAt: [-24, -58], nFoot: -60, fAt: [0, -14], fFoot: 45, a: [-30, 90], b: [30, 90] }),
      ST({ hipAt: [0, -90], fAt: [-24, -58], fFoot: -60, nAt: [0, -14], nFoot: 45, a: [30, 90], b: [-30, 90] }),
    ],
    period: 0.8, m: ['ischios'], m2: ['quadriceps'],
  },
  m_balance_av: {
    poses: [
      { ...ST({ fAt: [-2, -6], a: [80, 10], b: [-20, 20] }), nAt: undefined, nFoot: undefined, n: [65, 15, 0] },
      { ...ST({ fAt: [-2, -6], a: [80, 10], b: [20, 20] }), nAt: undefined, nFoot: undefined, n: [-35, 10, 0] },
    ],
    props: [{ k: 'wall', at: 'handN', dx: 4 }],
    period: 1.6, m: ['ischios', 'psoas'],
  },
  m_balance_lat: {
    view: 'front',
    poses: [
      { t: 0, hipAt: [0, -88], fAt: [-9, -6], n: [40, 0, 0], a: [20, 0], b: [-90, 0] },
      { t: 0, hipAt: [0, -88], fAt: [-9, -6], n: [-18, 0, 0], a: [20, 0], b: [-90, 0] },
    ],
    period: 1.6, m: ['adducteurs', 'moyen_fessier'],
  },
  m_fente_rotation: {
    poses: [
      ST({ hipAt: [-6, -52], nAt: [26, -6], fAt: [-58, -16], fFoot: 40, a: [90, 0], b: [80, 0] }),
      ST({ hipAt: [-6, -52], nAt: [26, -6], fAt: [-58, -16], fFoot: 40, a: [100, 0], b: [-80, 0], hd: 0 }),
    ],
    period: 2.4, m: ['psoas', 'obliques'], m2: ['quadriceps'],
  },
  m_chevilles: {
    loop: true,
    poses: [
      { ...ST({ fAt: [-2, -6], a: [-30, 110], b: [-30, 110] }), nAt: undefined, nFoot: undefined, n: [30, 50, -40] },
      { ...ST({ fAt: [-2, -6], a: [-30, 110], b: [-30, 110] }), nAt: undefined, nFoot: undefined, n: [32, 50, 0] },
      { ...ST({ fAt: [-2, -6], a: [-30, 110], b: [-30, 110] }), nAt: undefined, nFoot: undefined, n: [30, 50, 30] },
    ],
    period: 1.4, m: ['pieds'], m2: ['mollets'],
  },
  m_squat_lent: { ref: 'squat_pdc', m: ['quadriceps', 'fessiers'] },
  m_pas_chasses: {
    view: 'front',
    poses: [
      { t: 0, hipAt: [-12, -84], nAt: [8, -10], fAt: [-30, -10], nFoot: undefined, a: [30, 40], b: [-30, -40] },
      { t: 0, hipAt: [12, -92], nAt: [24, -18], fAt: [2, -18], a: [40, 40], b: [-40, -40] },
    ],
    period: 0.9, m: ['moyen_fessier', 'adducteurs'], m2: ['mollets'],
  },
  m_marche: {
    poses: [
      ST({ hipAt: [0, -87], nAt: [20, -6], fAt: [-20, -8], fFoot: 60, a: [-20, 20], b: [20, 20] }),
      ST({ hipAt: [0, -87], nAt: [-20, -8], nFoot: 60, fAt: [20, -6], a: [20, 20], b: [-20, 20] }),
    ],
    period: 1.6, m: ['abdos'],
  },
  m_mollet_mur: {
    poses: [
      ST({ t: 18, hipAt: [-4, -80], nAt: [22, -6], fAt: [-48, -6], aAt: [72, -132], bAt: [70, -130] }),
      ST({ t: 20, hipAt: [0, -78], nAt: [22, -6], fAt: [-48, -6], aAt: [72, -132], bAt: [70, -130] }),
    ],
    props: [{ k: 'wall', at: 'handN', dx: 5 }],
    period: 4, m: ['mollets'],
  },
  m_quadri: {
    poses: [
      { ...ST({ fAt: [-2, -6], b: [60, 10] }), nAt: [-26, -62], nFoot: -40, aAt: [-24, -60], pole: { a: [-1, 0] } },
      { ...ST({ fAt: [-2, -6], b: [60, 10], t: -2 }), nAt: [-28, -66], nFoot: -40, aAt: [-26, -64], pole: { a: [-1, 0] } },
    ],
    period: 4, m: ['quadriceps'], m2: ['psoas'],
  },
  m_ischios_appui: {
    poses: [
      ST({ t: 25, hipAt: [-8, -86], nAt: [62, -36], nFoot: 160, fAt: [-6, -6], aAt: [30, -78], bAt: [28, -78] }),
      ST({ t: 45, hd: -10, hipAt: [-12, -86], nAt: [62, -36], nFoot: 160, fAt: [-6, -6], aAt: [44, -58], bAt: [42, -58] }),
    ],
    props: [{ k: 'box', at: 'ankleN', dy: 5, w: 30 }],
    period: 4, m: ['ischios'], m2: ['mollets'],
  },
  m_psoas: {
    poses: [
      ST({ t: -4, hipAt: [-6, -46], nAt: [30, -6], fAt: [-74, -8], fFoot: -60, a: [60, 40], b: [55, 40], pole: { f: [0.2, 1] } }),
      ST({ t: -10, hipAt: [2, -42], nAt: [30, -6], fAt: [-74, -8], fFoot: -60, a: [170, 0], b: [165, 0], pole: { f: [0.2, 1] } }),
    ],
    period: 4, m: ['psoas'], m2: ['quadriceps'],
  },
  m_figure4: {
    poses: [
      { t: -90, hipAt: [0, -11], n: [150, 105, 0], f: [140, 70, 0], aAt: [20, -52], bAt: [18, -52] },
      { t: -90, hipAt: [0, -11], n: [160, 105, 0], f: [150, 70, 0], aAt: [10, -58], bAt: [8, -58] },
    ],
    period: 4, m: ['fessiers'],
  },
  m_enfant: {
    poses: [
      { t: 104, hd: -14, bend: 18, hipAt: [-10, -30], n: [62, 152, -60], f: [62, 152, -60], aAt: [96, -5], bAt: [94, -5], pole: { a: [0, -1], b: [0, -1] } },
      { t: 101, hd: -12, bend: 14, hipAt: [-12, -33], n: [62, 150, -60], f: [62, 150, -60], aAt: [96, -5], bAt: [94, -5], pole: { a: [0, -1], b: [0, -1] } },
    ],
    period: 5, m: ['lombaires', 'dorsaux'],
  },
  m_chat_vache: {
    poses: [
      { t: 76, hd: -40, bend: 26, hipAt: [0, -50], n: [-4, 88, -60], f: [-4, 88, -60], aAt: [50, -5], bAt: [48, -5], pole: { a: [-1, 0], b: [-1, 0] } },
      { t: 86, hd: 32, bend: -22, hipAt: [0, -47], n: [2, 92, -60], f: [2, 92, -60], aAt: [50, -5], bAt: [48, -5], pole: { a: [-1, 0], b: [-1, 0] } },
    ],
    period: 4, m: ['lombaires', 'abdos'],
  },
  m_rot_thor: {
    poses: [
      { t: 82, hipAt: [0, -49], n: [0, 90, -60], f: [0, 90, -60], a: [40, 140], bAt: [48, -5], pole: { b: [-1, 0] } },
      { t: 82, hipAt: [0, -49], n: [0, 90, -60], f: [0, 90, -60], a: [175, 150], bAt: [48, -5], pole: { b: [-1, 0] } },
    ],
    period: 3, m: ['haut_dos', 'obliques'],
  },
  m_chien: {
    poses: [
      { t: 132, hd: 0, hipAt: [0, -96], nAt: [-48, -10], fAt: [-50, -10], nFoot: 70, fFoot: 70, aAt: [56, -6], bAt: [54, -6] },
      { t: 132, hd: 0, hipAt: [0, -96], nAt: [-38, -24], fAt: [-50, -10], nFoot: 20, fFoot: 70, aAt: [56, -6], bAt: [54, -6] },
      { t: 132, hd: 0, hipAt: [0, -96], nAt: [-48, -10], fAt: [-38, -24], nFoot: 70, fFoot: 20, aAt: [56, -6], bAt: [54, -6] },
    ],
    period: 2.4, m: ['mollets', 'ischios'], m2: ['epaules'],
  },
  m_squat_profond: {
    poses: [
      ST({ t: 30, hipAt: [-14, -28], nAt: [6, -6], fAt: [3, -6], a: [50, 70], b: [50, 70] }),
      ST({ t: 24, hipAt: [-14, -30], nAt: [6, -6], fAt: [3, -6], a: [56, 74], b: [56, 74] }),
    ],
    period: 4, m: ['adducteurs', 'fessiers'], m2: ['mollets'],
  },
  m_9090: {
    view: 'front',
    poses: [
      { t: 8, hipAt: [0, -13], n: [82, 172, 0], f: [-80, 20, 0], a: [40, 10], b: [-30, 0] },
      { t: 0, hipAt: [0, -14], n: [150, 140, 0], f: [-150, -140, 0], a: [30, 0], b: [-30, 0] },
      { t: -8, hipAt: [0, -13], n: [80, -20, 0], f: [-82, -172, 0], a: [30, 0], b: [-40, 10] },
    ],
    period: 3.2, m: ['fessiers', 'adducteurs'],
  },
  m_pigeon: {
    poses: [
      { t: 18, hipAt: [0, -18], n: [80, 150, 0], f: [-86, 0, -90], a: [50, 0], b: [45, 0] },
      { t: 66, hd: -10, hipAt: [0, -16], n: [80, 150, 0], f: [-86, 0, -90], a: [-8, 100], b: [-10, 100] },
    ],
    period: 5, m: ['fessiers'], m2: ['psoas'],
  },
  m_grenouille: {
    poses: [
      { t: 82, hipAt: [0, -46], n: [10, 100, -60], f: [10, 100, -60], aAt: [58, -5], bAt: [56, -5], pole: { a: [0, 1], b: [0, 1] } },
      { t: 88, hipAt: [-12, -40], n: [30, 120, -60], f: [30, 120, -60], aAt: [58, -5], bAt: [56, -5], pole: { a: [0, 1], b: [0, 1] } },
    ],
    period: 4, m: ['adducteurs'],
  },
  m_torsion: {
    poses: [
      { t: -90, hipAt: [0, -11], n: [150, 100, 0], f: [92, 0, 0], a: [-100, 0], b: [-92, 0] },
      { t: -90, hipAt: [0, -11], n: [105, 95, 0], f: [92, 0, 0], a: [-100, 0], b: [-92, 0] },
    ],
    period: 4, m: ['lombaires', 'fessiers'], m2: ['obliques'],
  },
  m_ischios_sangle: {
    poses: [
      { t: -90, hipAt: [0, -11], n: [145, 0, 10], f: [92, 0, 0], aAt: [-6, -60], bAt: [-8, -60] },
      { t: -90, hipAt: [0, -11], n: [165, 0, 10], f: [92, 0, 0], aAt: [-20, -62], bAt: [-22, -62] },
    ],
    props: [{ k: 'band', from: 'handN', to: 'toeN', toCur: true }],
    period: 4, m: ['ischios'], m2: ['mollets'],
  },
  m_pecs_mur: {
    poses: [
      ST({ t: 0, a: [-90, 95], b: [8, 15] }),
      ST({ t: 6, a: [-100, 95], b: [8, 15], hd: 4 }),
    ],
    props: [{ k: 'wall', at: 'elbowN', dx: -16 }],
    period: 4, m: ['pectoraux'], m2: ['epaules'],
  },
  m_respiration: {
    poses: [
      { t: -90, hipAt: [0, -11], nAt: [44, -6], fAt: [42, -6], nFoot: 90, fFoot: 90, aAt: [-14, -24], b: [92, 0], ...UP },
      { t: -90, hipAt: [0, -11], nAt: [44, -6], fAt: [42, -6], nFoot: 90, fFoot: 90, aAt: [-14, -28], b: [92, 0], ...UP },
    ],
    period: 6, m: ['abdos'],
  },
};
for (const [k, v] of Object.entries(MOB)) {
  FIGURES[k] = v.ref ? { ...FIGURES[v.ref], ...v, ref: undefined, stretch: true } : { ...v, stretch: true };
}
for (const k of ['m_genoux', 'm_talons_fesses', 'm_balance_av', 'm_balance_lat', 'm_fente_rotation', 'm_chevilles', 'm_squat_lent', 'm_pas_chasses', 'm_marche']) {
  FIGURES[k].stretch = false;
}

// Nettoyage : une clé « undefined » ne doit pas être interpolée ; un même « pôle » (sens de pliage
// du genou ou du coude) pour toutes les poses, sinon l'articulation bascule d'un coup en cours de mouvement.
for (const f of Object.values(FIGURES)) {
  const pole = Object.assign({}, ...f.poses.map((p) => p.pole || {}).reverse());
  f.poses = f.poses.map((p) => ({ ...p, pole }));
  f.poses = f.poses.map((p) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && !(Array.isArray(v) && v === p.sh) && !(Array.isArray(v) && v === p.shN))));
}
