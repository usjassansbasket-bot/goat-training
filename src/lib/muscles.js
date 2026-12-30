// Carte des muscles (et tendons, articulations) : pour dire précisément où ça fait mal, ou le retrouver par le mouvement.
// Coordonnées d'une moitié de corps : x = distance à l'axe, y vers le bas ; l'autre moitié est le miroir.
// zone : zone de douleur (exercises.js) ; fig : muscle des figures (figures.js), pour adapter le renfo ;
// moves : gestes qui réveillent la douleur ; test : petit essai pour vérifier.

export const MGROUPS = {
  fessiers: 'Fessiers', hanche: 'Hanche', quadriceps: 'Quadriceps', adducteurs: 'Adducteurs', ischios: 'Ischio-jambiers', genou: 'Genou',
  jambe: 'Tibia', mollets: 'Mollets', pied: 'Pied et cheville', dos: 'Dos', abdos: 'Abdos', epaules: 'Épaules et bras', torse: 'Torse',
};

export const REGIONS = {
  hanche: 'Hanche ou fesse', cuisse_avant: 'Devant de la cuisse', cuisse_arriere: 'Arrière de la cuisse', genou: 'Genou', tibia: 'Tibia',
  mollet: 'Mollet', pied: 'Cheville ou pied', dos: 'Dos', haut: 'Ventre, torse ou bras',
};

// isFlag : à prendre au sérieux, on conseille d'abord de consulter.
export const MOVES = {
  lever_genou: 'Lever le genou haut', une_jambe: 'Tenir sur une jambe', couche_cote: 'Dormir sur ce côté', monter: 'Monter les escaliers', descendre: 'Descendre les escaliers',
  assis: 'Rester assis longtemps', croiser: 'Croiser la jambe', serrer: 'Serrer les cuisses', pas_cote: 'Faire un pas de côté', pencher: 'Se pencher, jambes tendues',
  accelerer: 'Accélérer ou sprinter', accroupi: 'S\'accroupir', tendre: 'Tendre la jambe avec force', talon_fesse: 'Ramener le talon vers la fesse', sauter: 'Sauter', distance: 'Courir : ça arrive toujours vers la même distance',
  pivot: 'Tourner sur le pied au sol', plier_fond: 'Plier le genou à fond', pointe: 'Monter sur la pointe des pieds', pointe_flechie: 'Monter sur la pointe, genou plié',
  lever_pied: 'Relever la pointe du pied', debut: 'Les premières minutes de footing', matin: 'Les premiers pas du matin', sol_inegal: 'Marcher sur un sol inégal', pousser_ext: 'Pousser le pied vers l\'extérieur',
  redresser: 'Se redresser ou se cambrer', porter: 'Porter quelque chose de lourd', tourner_buste: 'Tourner le buste', relever: 'Se relever quand on est allongé', tirer: 'Tirer vers soi', pousser: 'Pousser (pompes)', lever_bras: 'Lever le bras', serrer_main: 'Serrer la main',
  interne: 'Tourner la jambe vers l\'intérieur',
  nuit: 'La nuit ou au repos', os: 'En appuyant sur un point précis de l\'os', gonfle: 'C\'est gonflé, chaud ou bleu', fourmis: 'Fourmillements ou perte de force',
};
export const FLAGS = ['nuit', 'os', 'gonfle', 'fourmis'];

const p = (d) => ({ d });
const e = (x, y, rx, ry = rx) => ({ e: [x, y, rx, ry] });

export const SPOTS = {
  // ----- Hanche et fesse -----
  grand_fessier: { name: 'Grand fessier', where: 'La fesse, le gros muscle.', group: 'fessiers', region: ['hanche'], zone: 'hanche', fig: 'fessiers', back: p('M2 218C16 216 32 222 39 236C40 250 32 260 20 260C10 260 4 254 2 246Z'), moves: ['monter', 'accroupi', 'accelerer'], test: 'Allongé sur le dos, monte le bassin en serrant les fesses : ça tire là ?' },
  moyen_fessier: { name: 'Moyen fessier', where: 'En haut et sur le côté de la fesse, jusqu\'à l\'os de la hanche.', group: 'fessiers', region: ['hanche'], zone: 'hanche', fig: 'moyen_fessier', back: p('M14 204C26 198 38 202 42 216C42 224 40 228 36 230C30 220 20 214 12 216Z'), moves: ['une_jambe', 'couche_cote', 'monter', 'croiser'], injuries: ['fessier'], test: 'Tiens 30 s sur cette jambe : la douleur sort sur le côté de la hanche ?' },
  piriforme: { name: 'Piriforme', where: 'Tout au fond, au milieu de la fesse.', group: 'fessiers', region: ['hanche'], zone: 'hanche', fig: 'fessiers', back: e(20, 233, 9, 5), isDeep: true, moves: ['assis', 'croiser', 'fourmis'], test: 'Assis, pose la cheville sur l\'autre genou et penche-toi : ça tire au fond de la fesse ?' },
  psoas: { name: 'Psoas (fléchisseur de hanche)', where: 'Dans le pli de l\'aine, devant.', group: 'hanche', region: ['hanche'], zone: 'hanche', fig: 'psoas', front: p('M14 212L32 216C30 228 24 236 18 240C14 232 12 222 14 212Z'), moves: ['lever_genou', 'assis', 'accelerer'], test: 'Assis, lève le genou pendant que ta main le retient : ça fait mal dans le pli ?' },
  tfl: { name: 'Tenseur du fascia lata', where: 'Devant et sur le côté de la hanche, là où se glisse la main dans la poche.', group: 'hanche', region: ['hanche'], zone: 'hanche', fig: 'moyen_fessier', front: p('M36 212C43 220 45 238 43 262C39 256 36 240 33 222Z'), moves: ['pas_cote', 'une_jambe', 'lever_genou'], injuries: ['essuie_glace'], test: 'Debout, lève la jambe tendue en diagonale vers l\'avant et l\'extérieur.' },
  hanche_articulation: { name: 'Articulation de la hanche', where: 'Profond dans l\'aine, difficile à toucher.', group: 'hanche', region: ['hanche'], zone: 'hanche', moves: ['interne', 'accroupi', 'croiser', 'nuit'], injuries: ['fracture_fatigue'], test: 'Pas de test ici : une douleur profonde dans l\'aine chez un coureur se montre à un médecin.' },
  // ----- Cuisse -----
  droit_femoral: { name: 'Droit fémoral', where: 'Au milieu, devant la cuisse.', group: 'quadriceps', region: ['cuisse_avant', 'hanche'], zone: 'cuisse', fig: 'quadriceps', front: p('M22 238C30 232 34 240 34 256C34 284 28 304 22 318C18 300 16 270 22 238Z'), moves: ['lever_genou', 'accelerer', 'talon_fesse', 'tendre'], test: 'Debout, ramène le talon à la fesse : ça tire au milieu de la cuisse ?' },
  vaste_externe: { name: 'Vaste externe', where: 'Devant la cuisse, côté extérieur.', group: 'quadriceps', region: ['cuisse_avant'], zone: 'cuisse', fig: 'quadriceps', front: p('M36 250C42 262 43 286 39 306C37 316 34 322 30 322C32 306 36 286 36 250Z'), moves: ['accroupi', 'descendre', 'tendre'], test: 'Dos au mur en position de chaise : ça brûle sur le côté extérieur ?' },
  vaste_interne: { name: 'Vaste interne', where: 'Juste au-dessus du genou, côté intérieur.', group: 'quadriceps', region: ['cuisse_avant', 'genou'], zone: 'cuisse', fig: 'quadriceps', front: p('M17 284C17 300 19 312 21 322C18 330 12 328 11 320C9 308 11 296 17 284Z'), moves: ['tendre', 'descendre', 'accroupi'], test: 'Assis, tends la jambe à fond et contracte 5 s.' },
  adducteurs: { name: 'Adducteurs', where: 'L\'intérieur de la cuisse, jusqu\'à l\'aine.', group: 'adducteurs', region: ['cuisse_avant', 'hanche'], zone: 'cuisse', fig: 'adducteurs', front: p('M2 226L14 236C18 252 18 272 14 292C8 284 4 262 2 240Z'), moves: ['serrer', 'pas_cote', 'accelerer'], test: 'Allongé, serre un coussin entre les genoux : ça réveille la douleur ?' },
  ischio_externe: { name: 'Biceps fémoral', where: 'Arrière de la cuisse, côté extérieur.', group: 'ischios', region: ['cuisse_arriere'], zone: 'cuisse', fig: 'ischios', back: p('M24 266C34 262 42 264 43 276C42 300 36 320 33 336C28 330 24 300 24 266Z'), moves: ['accelerer', 'talon_fesse', 'pencher'], injuries: ['ischios'], test: 'Sur le ventre, plie le genou pendant que quelqu\'un retient ta cheville.' },
  ischio_interne: { name: 'Semi-tendineux', where: 'Arrière de la cuisse, côté intérieur.', group: 'ischios', region: ['cuisse_arriere'], zone: 'cuisse', fig: 'ischios', back: p('M6 266L21 268C22 300 20 322 14 338C9 326 4 296 6 266Z'), moves: ['pencher', 'talon_fesse', 'accelerer'], injuries: ['ischios'], test: 'Penche-toi jambes tendues : ça tire derrière, vers l\'intérieur ?' },
  ischio_haut: { name: 'Tendon haut des ischios', where: 'Tout en bas de la fesse, sur l\'os où l\'on s\'assoit.', group: 'ischios', region: ['cuisse_arriere', 'hanche'], zone: 'cuisse', fig: 'ischios', back: e(14, 262, 7, 5), isDeep: true, moves: ['assis', 'pencher', 'accelerer'], injuries: ['ischios'], test: 'Assis sur une chaise dure, penche-toi en avant : la douleur est sur l\'os ?' },
  // ----- Genou -----
  rotule: { name: 'Rotule', where: 'Autour ou derrière la rotule.', group: 'genou', region: ['genou'], zone: 'genou', front: e(22, 333, 7.5, 8), isJoint: true, moves: ['descendre', 'accroupi', 'assis'], injuries: ['genou_coureur'], test: 'Descends lentement une marche : ça fait mal devant, autour de la rotule ?' },
  tendon_rotulien: { name: 'Tendon rotulien', where: 'Juste sous la rotule, sur un point.', group: 'genou', region: ['genou'], zone: 'genou', front: p('M17 343L27 343L25 360L19 360Z'), isJoint: true, moves: ['sauter', 'tendre', 'accroupi'], injuries: ['tendon_rotulien'], test: 'Appuie juste sous la rotule, puis fais un demi-squat sur cette jambe.' },
  bandelette: { name: 'Bandelette ilio-tibiale', where: 'Sur le côté extérieur du genou.', group: 'genou', region: ['genou'], zone: 'genou', front: p('M40 310C39 320 38 334 37 347L31 345C31 334 35 322 40 310Z'), isJoint: true, moves: ['distance', 'descendre'], injuries: ['essuie_glace'], test: 'Appuie sur l\'os du côté extérieur et plie-tends doucement le genou : ça pince vers 30° ?' },
  patte_oie: { name: 'Patte d\'oie', where: 'À l\'intérieur, un peu sous le genou.', group: 'genou', region: ['genou'], zone: 'genou', front: e(12, 349, 5, 7), isJoint: true, moves: ['monter', 'talon_fesse', 'croiser'], test: 'Appuie 4 doigts sous le genou, côté intérieur : c\'est là ?' },
  creux_genou: { name: 'Creux du genou (poplité)', where: 'Derrière le genou.', group: 'genou', region: ['genou', 'mollet'], zone: 'genou', back: e(22, 345, 9, 7), isJoint: true, moves: ['plier_fond', 'descendre'], test: 'Plie le genou à fond : ça bloque ou ça pince derrière ?' },
  menisque: { name: 'Ménisque', where: 'Dans l\'articulation, sur la ligne du genou.', group: 'genou', region: ['genou'], zone: 'genou', moves: ['pivot', 'plier_fond', 'gonfle'], test: 'Genou qui bloque, gonfle ou lâche : fais-le voir plutôt que de tester.' },
  // ----- Jambe -----
  tibial_anterieur: { name: 'Tibial antérieur', where: 'Le muscle devant, juste à l\'extérieur du tibia.', group: 'jambe', region: ['tibia'], zone: 'jambe', fig: 'tibial', front: p('M27 354C32 360 34 380 31 402C29 420 25 434 22 444C21 420 21 384 27 354Z'), moves: ['lever_pied', 'descendre', 'debut'], test: 'Marche 20 pas sur les talons : ça brûle devant ?' },
  tibia_interne: { name: 'Bord interne du tibia', where: 'Sur l\'os, côté intérieur, sur plusieurs centimètres.', group: 'jambe', region: ['tibia'], zone: 'jambe', front: p('M13 362L19 362L18 440L14 440C11 420 11 384 13 362Z'), isJoint: true, moves: ['debut', 'sauter', 'pointe'], injuries: ['periostite', 'fracture_fatigue'], test: 'Passe le doigt le long de l\'os. Sensible sur plus de 5 cm : plutôt périostite. Un seul point très vif : arrête de courir et consulte.' },
  fibulaires: { name: 'Fibulaires', where: 'Sur le côté extérieur de la jambe.', group: 'jambe', region: ['tibia', 'pied'], zone: 'jambe', fig: 'pieds', front: p('M34 356C39 370 39 392 34 412C31 426 28 436 26 444C28 430 33 404 34 356Z'), moves: ['pousser_ext', 'sol_inegal'], injuries: ['entorse'], test: 'Pousse le bord extérieur du pied contre un mur.' },
  jumeau_interne: { name: 'Jumeau interne', where: 'Le haut du mollet, côté intérieur.', group: 'mollets', region: ['mollet'], zone: 'jambe', fig: 'mollets', back: p('M21 356C12 350 8 364 8 382C9 400 14 410 20 410C21 394 21 374 21 356Z'), moves: ['pointe', 'accelerer', 'sauter'], injuries: ['mollet'], test: 'Monte sur la pointe, genou tendu, sur cette jambe.' },
  jumeau_externe: { name: 'Jumeau externe', where: 'Le haut du mollet, côté extérieur.', group: 'mollets', region: ['mollet'], zone: 'jambe', fig: 'mollets', back: p('M23 356C32 350 38 362 38 380C37 396 32 404 27 406C24 392 23 374 23 356Z'), moves: ['pointe', 'accelerer', 'sauter'], injuries: ['mollet'], test: 'Monte sur la pointe, genou tendu, sur cette jambe.' },
  soleaire: { name: 'Soléaire', where: 'Le bas du mollet, en profondeur.', group: 'mollets', region: ['mollet'], zone: 'jambe', fig: 'mollets', back: p('M11 410C18 415 28 413 35 405C33 420 29 432 26 440L17 440C13 430 11 420 11 410Z'), moves: ['pointe_flechie', 'distance', 'pointe'], injuries: ['mollet', 'periostite'], test: 'Monte sur la pointe genou plié : plus mal que genou tendu ?' },
  // ----- Pied et cheville -----
  achille: { name: 'Tendon d\'Achille', where: 'La corde derrière la cheville, au-dessus du talon.', group: 'pied', region: ['pied', 'mollet'], zone: 'cheville', fig: 'mollets', back: p('M17 443L26 443L25 468L18 468Z'), isJoint: true, moves: ['matin', 'debut', 'pointe', 'sauter'], injuries: ['achille'], test: 'Pince doucement le tendon entre deux doigts : sensible ou épaissi ?' },
  voute: { name: 'Voûte plantaire et talon', where: 'Sous le pied, surtout sous le talon.', group: 'pied', region: ['pied'], zone: 'pied', fig: 'pieds', back: p('M12 474L30 474C32 482 30 490 26 491L14 491C11 488 11 480 12 474Z'), isJoint: true, moves: ['matin', 'assis', 'pointe'], injuries: ['plante_pied'], test: 'Tire les gros orteils vers toi et appuie sous le talon.' },
  cheville_externe: { name: 'Côté extérieur de la cheville', where: 'Autour de la bosse de la cheville, dehors.', group: 'pied', region: ['pied'], zone: 'cheville', front: e(26, 461, 6), isJoint: true, moves: ['sol_inegal', 'pivot', 'gonfle'], injuries: ['entorse'], test: 'Tourne doucement la plante du pied vers l\'intérieur. Impossible de faire 4 pas : fais une radio.' },
  dessus_pied: { name: 'Dessus du pied', where: 'Entre la cheville et les orteils.', group: 'pied', region: ['pied'], zone: 'pied', front: p('M13 470L24 470C30 477 31 485 29 490L12 490C11 482 11 475 13 470Z'), isJoint: true, moves: ['lever_pied', 'sauter', 'os'], injuries: ['fracture_fatigue'], test: 'Desserre tes lacets d\'abord. Si un seul point sur l\'os fait mal, consulte.' },
  // ----- Dos -----
  lombaires: { name: 'Lombaires', where: 'En bas du dos, de chaque côté de la colonne.', group: 'dos', region: ['dos'], zone: 'bas_du_dos', fig: 'lombaires', back: p('M1 150L5 176L14 174C18 186 18 198 14 206L1 210Z'), moves: ['redresser', 'pencher', 'porter', 'assis'], test: 'Allongé sur le ventre, décolle un peu le buste.' },
  carre_lombes: { name: 'Carré des lombes', where: 'Sur le côté, entre les côtes et le bassin.', group: 'dos', region: ['dos'], zone: 'bas_du_dos', fig: 'lombaires', back: p('M18 172L31 166C31 184 36 194 38 202C30 198 22 200 16 204C20 192 20 182 18 172Z'), moves: ['une_jambe', 'tourner_buste', 'porter'], test: 'Penche-toi sur le côté opposé : ça tire au-dessus du bassin ?' },
  dorsaux: { name: 'Grand dorsal', where: 'Sous l\'omoplate, sur le côté du dos.', group: 'dos', region: ['dos', 'haut'], zone: 'tronc', fig: 'dorsaux', back: p('M6 142C16 118 30 104 42 102C42 120 38 142 32 160C22 168 10 172 5 172Z'), moves: ['tirer', 'lever_bras'], test: 'Tire une porte vers toi, coude près du corps.' },
  trapeze: { name: 'Trapèze', where: 'Du cou aux épaules et entre les omoplates.', group: 'dos', region: ['dos', 'haut'], zone: 'tronc', fig: 'haut_dos', back: p('M0 72L9 76C22 84 34 86 42 90C30 100 14 116 0 146Z'), moves: ['porter', 'assis', 'lever_bras'], test: 'Hausse les épaules et tiens 5 s.' },
  // ----- Ventre, torse, bras -----
  abdos: { name: 'Grand droit (abdos)', where: 'Devant, des côtes au pubis.', group: 'abdos', region: ['haut'], zone: 'tronc', fig: 'abdos', front: p('M1 130L15 131C17 156 16 186 10 212L1 218Z'), moves: ['relever', 'redresser'], test: 'Allongé, décolle la tête et les épaules.' },
  obliques: { name: 'Obliques', where: 'Sur les côtés du ventre.', group: 'abdos', region: ['haut'], zone: 'tronc', fig: 'obliques', front: p('M19 130L38 128C37 144 31 156 30 172C30 184 36 196 37 206L14 210C19 186 21 156 19 130Z'), moves: ['tourner_buste', 'relever'], test: 'Tourne le buste contre une résistance.' },
  pectoraux: { name: 'Pectoraux', where: 'La poitrine, jusqu\'à l\'avant de l\'épaule.', group: 'torse', region: ['haut'], zone: 'tronc', fig: 'pectoraux', front: p('M2 92C16 88 32 92 42 100C42 114 32 126 18 126C8 126 2 122 2 118Z'), moves: ['pousser'], test: 'Paumes l\'une contre l\'autre, pousse fort. Douleur dans la poitrine à l\'effort ou qui serre : appelle le 15.' },
  deltoide: { name: 'Deltoïde', where: 'Le dessus et le côté de l\'épaule.', group: 'epaules', region: ['haut'], zone: 'epaule', fig: 'epaules', front: p('M44 91C56 93 60 104 60 118L52 126C46 116 44 104 44 91Z'), back: p('M44 91C56 93 60 104 60 118L52 126C46 116 44 104 44 91Z'), moves: ['lever_bras', 'pousser'], test: 'Lève le bras sur le côté contre une résistance.' },
  biceps: { name: 'Biceps', where: 'Devant le bras.', group: 'epaules', region: ['haut'], zone: 'coude_poignet', fig: 'biceps', front: p('M49 126L61 124C64 138 66 148 67 158L57 160C53 148 50 138 49 126Z'), moves: ['tirer', 'porter'], test: 'Plie le coude contre une résistance.' },
  triceps: { name: 'Triceps', where: 'Derrière le bras.', group: 'epaules', region: ['haut'], zone: 'coude_poignet', fig: 'triceps', back: p('M49 126L61 124C64 138 66 148 67 158L57 160C53 148 50 138 49 126Z'), moves: ['pousser'], test: 'Tends le coude contre une résistance.' },
  avant_bras: { name: 'Avant-bras', where: 'Du coude au poignet.', group: 'epaules', region: ['haut'], zone: 'coude_poignet', front: p('M57 164L69 162C75 178 78 194 79 208L71 212C65 196 59 182 57 164Z'), back: p('M57 164L69 162C75 178 78 194 79 208L71 212C65 196 59 182 57 164Z'), moves: ['serrer_main', 'porter'], test: 'Serre fort un objet dans la main.' },
};

export const groupMembers = (group) => Object.keys(SPOTS).filter((id) => SPOTS[id].group === group);
export const viewOf = (id) => (SPOTS[id].front ? 'front' : SPOTS[id].back ? 'back' : null);
export const partOf = (id) => (SPOTS[id].region.some((r) => r === 'haut' || r === 'dos') ? 'haut' : 'jambes');
export const isKnown = (id) => Boolean(SPOTS[id]);

/** Muscles signalés → zones de douleur (la plus forte l'emporte). */
export function zonesOf(spots = {}) {
  const out = {};
  for (const [id, v] of Object.entries(spots || {})) {
    const z = SPOTS[id]?.zone;
    if (z && v) out[z] = out[z] === 'forte' || v === 'forte' ? 'forte' : 'legere';
  }
  return out;
}

/** Noms courts : « Quadriceps » si tout le groupe est signalé, sinon chaque muscle. */
export function spotNames(ids = []) {
  const left = new Set(ids.filter(isKnown));
  const names = [];
  for (const [g, label] of Object.entries(MGROUPS)) {
    const m = groupMembers(g);
    if (m.length > 1 && m.every((id) => left.has(id))) { names.push(label); m.forEach((id) => left.delete(id)); }
  }
  return [...names, ...[...left].map((id) => SPOTS[id].name)];
}

export const injuriesOfSpots = (spots = {}) => [...new Set(Object.keys(spots || {}).filter((id) => spots[id]).flatMap((id) => SPOTS[id]?.injuries || []))];

export const movesFor = (region) => {
  const used = new Set(Object.values(SPOTS).filter((s) => s.region.includes(region)).flatMap((s) => s.moves));
  return [...Object.keys(MOVES).filter((m) => used.has(m) && !FLAGS.includes(m)), ...FLAGS];
};

/**
 * « Je ne sais pas quel muscle » : pistes classées selon les gestes qui font mal.
 * Rend { list: [{ id, matched }], isFlagged } ; ce sont des pistes, jamais un diagnostic.
 */
export function findSpots(region, moves = []) {
  const list = Object.entries(SPOTS).filter(([, s]) => s.region.includes(region)).map(([id, s]) => {
    const matched = s.moves.filter((m) => moves.includes(m));
    return { id, matched, score: matched.length + matched.length / s.moves.length + (s.region[0] === region ? 0.1 : 0) };
  }).filter((x) => x.matched.length).sort((a, b) => b.score - a.score).slice(0, 3);
  return { list, isFlagged: moves.some((m) => FLAGS.includes(m)) };
}
