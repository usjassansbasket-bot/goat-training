// Renfo par blessure : les blessures les plus courantes du coureur, avec une séance pour chaque moment.
// Ordre : de la plus fréquente à la moins fréquente (revue Kakouris 2021), puis les cas à montrer à un médecin.
// Conseils généraux, prudents : ils ne remplacent ni un diagnostic, ni un kiné.
import { EXERCISE_BY_ID } from './exercises.js';
import { equipSet } from './equip.js';

export const STAGES = {
  calme: { label: 'J\'ai mal', hint: 'Calmer sans tout arrêter : du doux, sans choc.' },
  reprise: { label: 'Ça va mieux', hint: 'Reconstruire : plus lourd, plus lent.' },
  prevention: { label: 'Prévention', hint: 'Plus de douleur : garder la zone solide.' },
};

export const PAIN_RULE = 'Règle simple : 3 sur 10 maximum pendant l\'exercice, et rien de plus que d\'habitude le lendemain matin. Au-dessus, enlève des répétitions ou reviens à l\'étape d\'avant.';

// ex : [exercice (ou liste, du plus chargé au plus simple), séries, répétitions ou secondes].
export const INJURIES = {
  genou_coureur: {
    name: 'Genou du coureur', medical: 'Syndrome fémoro-patellaire', zone: 'genou', tag: 'La plus courante',
    where: 'Autour ou derrière la rotule, surtout en descente, dans les escaliers ou après être resté assis.',
    why: 'La rotule encaisse plus que ce à quoi elle est habituée : trop de descentes, trop vite, trop de volume d\'un coup. Des cuisses et des hanches fortes la soulagent.',
    run: ['Garde des sorties plus courtes et plus fréquentes, moins vite.', 'Évite les descentes et les escaliers quelques semaines.', 'Essaie de petits pas plus rapides : moins de charge sur le genou.'],
    consult: 'Genou gonflé, qui bloque ou qui lâche, ou aucun mieux après 6 semaines de renfo.',
    stages: {
      calme: { week: '3 à 4 fois par semaine', ex: [['pont_fessier', 3, 12], ['abduction_allongee', 3, 12], ['clamshell', 2, 15], ['chaise', 4, 30], ['gainage', 2, 30]] },
      reprise: { week: '3 fois par semaine', ex: [['descente_marche', 3, 8], ['squat_pdc', 3, 12], [['marche_laterale', 'abduction_allongee'], 3, 12], ['pont_une_jambe', 3, 10], ['mollets_flechis', 3, 12]] },
      prevention: { week: '2 fois par semaine', ex: [[['goblet_squat', 'split_squat'], 3, 8], ['descente_marche', 3, 10], ['step_up', 3, 10], ['bassin_marche', 3, 10], ['gainage_lateral', 2, 30]] },
    },
    sources: [
      ['Recommandations rotule (JOSPT 2019)', 'https://www.jospt.org/doi/10.2519/jospt.2019.0302'],
      ['Recommandations néerlandaises, douleur avant du genou (2024)', 'https://pubmed.ncbi.nlm.nih.gov/39045713/'],
    ],
  },
  periostite: {
    name: 'Périostite', medical: 'Syndrome de stress tibial médial', zone: 'jambe', tag: 'Très courante',
    where: 'Bord intérieur du tibia, sur plusieurs centimètres. Souvent au début de la sortie, puis après.',
    why: 'L\'os et ses attaches n\'ont pas encore eu le temps de s\'adapter aux chocs : typique quand on débute ou qu\'on augmente vite. Des mollets forts absorbent une partie des chocs.',
    run: ['Attends 2 jours de marche sans douleur avant de recourir.', 'Reprends 3 fois par semaine, toujours avec un jour entre deux, en alternant marche et course.', 'Sol souple et plat d\'abord. Vélo ou natation pour garder la forme.'],
    note: 'Honnêtement : c\'est surtout le retour progressif à la course qui guérit. Dans l\'essai de référence, le renfo des mollets n\'a pas accéléré la reprise ; ici il sert à mieux encaisser la suite.',
    consult: 'Douleur sur un point précis de l\'os (moins de 5 cm), la nuit ou au repos, ou qui empire malgré l\'arrêt : fracture de fatigue possible.',
    stages: {
      calme: { week: '3 fois par semaine', ex: [['mollets_maintien', 4, 30], ['pointes_mur', 3, 15], ['pied_court', 3, 10], ['pont_fessier', 3, 12], ['abduction_allongee', 2, 12]] },
      reprise: { week: '3 fois par semaine', ex: [['mollets_flechis', 3, 15], ['pointes_une_jambe', 3, 10], ['pointes_mur', 3, 20], ['equilibre', 4, 30], ['bassin_marche', 3, 10]] },
      prevention: { week: '2 fois par semaine', ex: [['mollets_flechis', 4, 12], [['mollets', 'pointes_une_jambe'], 3, 12], ['pointes_mur', 3, 20], ['sautillements', 3, 20], ['gainage_lateral', 2, 30]] },
    },
    sources: [
      ['Essai sur la reprise progressive (Moen 2012)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3352296/'],
      ['Renfo des hanches et périostite (essai 2024)', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11520670/'],
    ],
  },
  achille: {
    name: 'Tendon d\'Achille', medical: 'Tendinopathie d\'Achille', zone: 'cheville', tag: 'Très courante',
    where: 'Dans le tendon, 2 à 6 cm au-dessus du talon. Raide le matin, chauffe en courant, revient après.',
    why: 'Le tendon n\'a pas suivi la hausse de vitesse, de côtes ou de volume. Le repos seul ne le renforce pas : il lui faut une charge lente et régulière.',
    run: ['Tu peux souvent continuer à courir, doucement, si la règle des 3 sur 10 est respectée.', 'Coupe d\'abord les côtes, les sprints et les sauts.', 'Compte environ 12 semaines de renfo : les tendons sont lents.'],
    note: 'Douleur tout en bas, sur l\'os du talon ? Reste à plat au sol : ne descends pas le talon sous une marche.',
    consult: 'Claquement brutal au mollet, impossible de monter sur la pointe du pied, ou tendon rouge et gonflé.',
    stages: {
      calme: { week: '4 à 5 fois par semaine', ex: [['mollets_maintien', 4, 40], ['mollets_flechis', 3, 12], ['pont_fessier', 3, 12], ['gainage', 2, 40]] },
      reprise: { week: '3 fois par semaine', ex: [['mollets_excentriques', 3, 12], ['mollets_flechis', 3, 12], ['pointes_une_jambe', 3, 10], ['bassin_marche', 2, 10], ['equilibre', 2, 30]] },
      prevention: { week: '2 fois par semaine', ex: [[['mollets', 'mollets_excentriques'], 4, 8], ['mollets_flechis', 3, 10], ['sautillements', 3, 20], ['split_squat', 3, 8], ['gainage_lateral', 2, 30]] },
    },
    sources: [
      ['Recommandations Achille (JOSPT 2024)', 'https://www.jospt.org/doi/10.2519/jospt.2024.0302'],
      ['Lourd et lent contre excentrique (Beyer 2015)', 'https://researchprofiles.ku.dk/en/publications/heavy-slow-resistance-versus-eccentric-training-as-treatment-for-/'],
    ],
  },
  plante_pied: {
    name: 'Aponévrosite plantaire', medical: 'Fasciite plantaire', zone: 'pied', tag: 'Très courante',
    where: 'Sous le talon ou la voûte du pied. Les premiers pas du matin sont les pires.',
    why: 'La bande solide sous le pied est trop sollicitée : hausse de volume, chaussures usées, mollets raides ou longtemps debout. Elle se renforce avec les mollets, orteils relevés.',
    run: ['Garde des footings courts et plats tant que ça reste à 3 sur 10.', 'Évite pieds nus sur sol dur à la maison et les chaussures en fin de vie.', 'Étire le mollet et la voûte du pied avant de poser le pied le matin.'],
    consult: 'Talon qui fait mal la nuit, fourmillements sous le pied, douleur sur un point précis de l\'os, ou aucun mieux en 6 à 8 semaines.',
    stages: {
      calme: { week: '4 fois par semaine', ex: [['pied_court', 3, 10], ['mollets_maintien', 4, 30], ['pointes_mur', 2, 15], ['pont_fessier', 3, 12]] },
      reprise: { week: '1 jour sur 2', ex: [['mollets_serviette', 3, 12], ['pied_court', 3, 12], ['mollets_flechis', 3, 12], ['equilibre', 4, 30]] },
      prevention: { week: '2 fois par semaine', ex: [['mollets_serviette', 4, 10], ['pied_court', 2, 12], ['equilibre', 4, 30], ['sautillements', 2, 20], ['bassin_marche', 2, 10]] },
    },
    sources: [
      ['Renfo lourd orteils relevés (Rathleff 2015)', 'https://doi.org/10.1111/sms.12313'],
      ['Recommandations douleur au talon (JOSPT 2023)', 'https://www.jospt.org/doi/pdf/10.2519/jospt.2023.0303'],
    ],
  },
  essuie_glace: {
    name: 'Syndrome de l\'essuie-glace', medical: 'Bandelette ilio-tibiale', zone: 'genou', tag: 'Très courante',
    where: 'Sur le côté extérieur du genou. Arrive toujours vers la même distance, puis oblige à s\'arrêter.',
    why: 'La bande fibreuse le long de la cuisse appuie sur l\'os quand le genou est légèrement plié. Les descentes, les longues sorties et un bassin qui tombe à chaque appui l\'aggravent.',
    run: ['Arrête-toi avant la distance où ça se déclenche, et rallonge petit à petit.', 'Évite les descentes, les virages toujours du même côté et les routes bombées.', 'Écarte un peu les appuis, comme si tu courais de chaque côté d\'une ligne.'],
    note: 'Le renfo des hanches est la base du traitement étudié chez les coureurs, mais les preuves restent modestes : il va de pair avec la baisse de charge.',
    consult: 'Genou gonflé ou qui bloque, ou aucun mieux après 6 semaines.',
    stages: {
      calme: { week: '3 à 4 fois par semaine', ex: [['abduction_allongee', 3, 12], ['clamshell', 3, 15], ['pont_fessier', 3, 12], ['fessier_mur', 4, 30], ['gainage', 2, 30]] },
      reprise: { week: '3 fois par semaine', ex: [['bassin_marche', 3, 12], ['abduction_allongee', 3, 15], ['pont_une_jambe', 3, 10], ['descente_marche', 3, 8], ['gainage_lateral', 2, 30]] },
      prevention: { week: '2 fois par semaine', ex: [['bassin_marche', 3, 15], ['descente_marche', 3, 10], [['marche_laterale', 'abduction_allongee'], 3, 15], ['deadlift_une_jambe', 3, 8], ['gainage_lateral', 2, 40]] },
    },
    sources: [
      ['Traitements chez les coureurs, 13 études (2024)', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11377285/'],
      ['Force des hanches et essuie-glace (2023)', 'https://pubmed.ncbi.nlm.nih.gov/36758425/'],
    ],
  },
  entorse: {
    name: 'Entorse de cheville', medical: 'Ligaments externes de la cheville', zone: 'cheville', tag: 'Courante',
    where: 'Côté extérieur de la cheville, après une torsion. Fréquente en trail et au basket.',
    why: 'La cheville a perdu en stabilité : une entorse mal rééduquée revient souvent. Le travail d\'équilibre diminue ce risque.',
    run: ['Recours quand tu marches vite et montes sur une pointe sans douleur.', 'Terrain plat et régulier d\'abord, chemins et sport collectif en dernier.', 'Une chevillère peut aider pendant les premiers mois de sport.'],
    consult: 'Impossible de faire 4 pas, douleur en appuyant sur l\'os, gros gonflement ou cheville qui lâche encore après 6 semaines.',
    stages: {
      calme: { week: 'Tous les jours, sans forcer', ex: [['pied_court', 3, 10], ['pointes_mur', 2, 12], ['equilibre', 4, 20], ['pont_fessier', 3, 12]] },
      reprise: { week: '3 à 4 fois par semaine', ex: [['equilibre', 4, 40], ['pointes_une_jambe', 3, 12], ['deadlift_une_jambe', 3, 8], ['mollets_flechis', 3, 12], ['bassin_marche', 2, 10]] },
      prevention: { week: '2 à 3 fois par semaine', ex: [['equilibre', 4, 40], ['deadlift_une_jambe', 3, 10], ['sauts_lateraux', 3, 6], ['pointes_une_jambe', 3, 15], ['sautillements', 2, 20]] },
    },
    sources: [['Recommandations entorse (JOSPT 2021)', 'https://www.jospt.org/doi/10.2519/jospt.2021.0302']],
  },
  tendon_rotulien: {
    name: 'Tendon rotulien', medical: 'Tendinopathie rotulienne, « genou du sauteur »', zone: 'genou', tag: 'Courante',
    where: 'Juste sous la rotule, sur un point précis. Fréquente quand on ajoute des sauts : basket, côtes, fractionné.',
    why: 'Le tendon encaisse chaque saut et chaque freinage. Il lui faut une charge progressive : d\'abord tenue, puis lente, puis rapide.',
    run: ['Réduis d\'abord les sauts et les descentes : le footing plat passe souvent mieux.', 'Garde deux jours entre deux séances explosives.', 'Compte 12 semaines de renfo ou plus.'],
    consult: 'Impossible de tendre le genou, claquement, ou aucun mieux après 12 semaines.',
    stages: {
      calme: { week: '4 à 5 fois par semaine', ex: [['chaise', 5, 45], ['pont_fessier', 3, 12], ['mollets_maintien', 3, 30], ['gainage', 2, 30]] },
      reprise: { week: '3 fois par semaine', ex: [[['goblet_squat', 'squat_pdc'], 4, 10], ['split_squat', 3, 8], ['pont_une_jambe', 3, 10], ['mollets_flechis', 3, 12]] },
      prevention: { week: '2 fois par semaine', ex: [[['squat', 'goblet_squat', 'split_squat'], 4, 6], ['descente_marche', 3, 10], ['squat_saute', 3, 5], [['souleve_roumain', 'deadlift_une_jambe'], 3, 8], ['mollets_flechis', 3, 12]] },
    },
    sources: [
      ['Charge progressive contre excentrique (Breda 2021)', 'https://bjsm.bmj.com/content/55/9/501'],
      ['Recommandations néerlandaises, douleur avant du genou (2024)', 'https://pubmed.ncbi.nlm.nih.gov/39045713/'],
    ],
  },
  ischios: {
    name: 'Ischios, haut de cuisse', medical: 'Tendinopathie haute des ischio-jambiers', zone: 'cuisse', tag: 'Courante',
    where: 'Tout en bas de la fesse, sur l\'os où l\'on s\'assoit. En courant vite, ou assis longtemps.',
    why: 'Le tendon est comprimé contre l\'os quand la hanche est très pliée : vitesse, côtes, longues heures assis, étirements forcés.',
    run: ['Footing plat à petits pas. Coupe la vitesse et les côtes.', 'Évite d\'étirer les ischios : ça comprime le tendon et l\'irrite.', 'Coupe les longues heures assis, prends un coussin.'],
    note: 'Peu d\'essais existent sur cette blessure : la progression vient surtout d\'avis d\'experts et de cas de coureurs.',
    consult: 'Claquement avec un gros bleu, fourmillements dans la jambe, ou aucun mieux après 12 semaines.',
    stages: {
      calme: { week: '4 fois par semaine', ex: [['pont_long', 5, 30], ['pont_fessier', 3, 12], ['gainage', 3, 30], ['bird_dog', 2, 10]] },
      reprise: { week: '3 fois par semaine', ex: [['pont_une_jambe', 3, 10], ['pont_long', 4, 40], [['leg_curl', 'pont_fessier'], 3, 10], ['mollets_flechis', 3, 12], ['gainage_lateral', 2, 30]] },
      prevention: { week: '2 fois par semaine', ex: [['deadlift_une_jambe', 3, 8], ['nordic', 3, 5], ['split_squat', 3, 8], [['hip_thrust', 'pont_une_jambe'], 3, 10], ['gainage', 2, 40]] },
    },
    sources: [
      ['Progression chez une coureuse de fond (IJSPT 2024)', 'https://ijspt.scholasticahq.com/article/116578.pdf'],
      ['Revue sur le tendon haut des ischios', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11065772'],
    ],
  },
  fessier: {
    name: 'Côté de la hanche', medical: 'Tendinopathie du moyen fessier', zone: 'hanche', tag: 'Courante',
    where: 'Sur l\'os du côté de la hanche. Mal en dormant dessus, en montant les escaliers ou sur une jambe.',
    why: 'Le tendon est écrasé contre l\'os quand la jambe croise vers l\'intérieur ou que le bassin tombe sur le côté.',
    run: ['Raccourcis et garde du plat : pas de côtes ni de dévers.', 'Évite de croiser les jambes et de te tenir debout déhanché.', 'Dors avec un coussin entre les genoux, et n\'étire pas le côté de la hanche.'],
    consult: 'Douleur dans l\'aine, la nuit au repos, ou qui fait boiter : à montrer vite, une fracture de fatigue de la hanche est possible.',
    stages: {
      calme: { week: '4 fois par semaine', ex: [['fessier_mur', 4, 40], ['pont_fessier', 3, 12], ['squat_pdc', 2, 10], ['gainage', 2, 30]] },
      reprise: { week: '3 fois par semaine', ex: [['pont_une_jambe', 3, 10], [['marche_laterale', 'abduction_allongee'], 3, 12], ['descente_marche', 3, 8], ['squat_pdc', 3, 12], ['gainage', 2, 40]] },
      prevention: { week: '2 fois par semaine', ex: [['bassin_marche', 3, 12], ['descente_marche', 3, 10], ['deadlift_une_jambe', 3, 8], ['pont_une_jambe', 3, 12], ['gainage_lateral', 2, 30]] },
    },
    sources: [
      ['Exercice et conseils contre infiltration (essai LEAP)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5930290'],
      ['Comprendre la tendinopathie du fessier (JOSPT 2015)', 'https://www.jospt.org/doi/10.2519/jospt.2015.5829'],
    ],
  },
  mollet: {
    name: 'Mollet', medical: 'Élongation ou déchirure du mollet', zone: 'jambe', tag: 'Courante',
    where: 'Dans le muscle : un coup net en accélérant, ou une crampe qui serre de plus en plus en footing.',
    why: 'Un mollet fatigué ou pas assez fort pour la vitesse ou le volume demandé. Avoir déjà eu ce problème est le premier facteur de récidive.',
    run: ['Reprends quand tu marches vite, montes sur une pointe et sautilles sans douleur.', 'Commence par des footings courts, un jour sur deux.', 'Vitesse et côtes en dernier, et garde les montées sur pointe toute l\'année.'],
    note: 'Il n\'existe pas encore de critères de reprise validés pour le mollet : avance au ressenti, sans te presser.',
    consult: 'Claquement avec un bleu, impossible de marcher, ou mollet gonflé, chaud et rouge sans effort (phlébite possible : urgence).',
    stages: {
      calme: { week: '1 jour sur 2, sans douleur', ex: [['mollets_maintien', 4, 20], ['pointes_mur', 2, 12], ['pont_fessier', 3, 12], ['gainage', 2, 30]] },
      reprise: { week: '3 fois par semaine', ex: [['mollets_flechis', 3, 15], ['pointes_une_jambe', 3, 10], ['equilibre', 4, 30], ['pont_une_jambe', 3, 10]] },
      prevention: { week: '2 fois par semaine', ex: [['mollets_flechis', 4, 12], ['mollets_excentriques', 3, 12], ['sautillements', 3, 20], ['step_up', 3, 10], ['gainage_lateral', 2, 30]] },
    },
    sources: [['Blessures du mollet : diagnostic et reprise (revue)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13615943/']],
  },
  fracture_fatigue: {
    name: 'Fracture de fatigue', medical: 'Blessure de stress osseux', zone: 'jambe', tag: 'À ne pas rater', isMedical: true,
    where: 'Un point très précis sur un os (tibia, pied, hanche), qui empire en courant puis fait mal au repos ou la nuit.',
    why: 'L\'os se fragilise plus vite qu\'il ne se répare : hausse brutale, manque de sommeil, et surtout pas assez à manger. Des règles absentes sont un signal important.',
    run: ['Arrête de courir et de sauter tout de suite.', 'Prends rendez-vous chez un médecin : une radio peut être normale au début, l\'IRM voit mieux.', 'La reprise se décide avec lui, par étapes.'],
    consult: 'Dès que tu la suspectes. En urgence si la douleur est dans l\'aine ou la hanche.',
    stages: null,
    sources: [
      ['Diagnostic et prise en charge (AAFP 2024)', 'https://www.aafp.org/afp/2024/1200/bone-stress-injuries'],
      ['Recourir après une atteinte du tibia (revue 2024)', 'https://link.springer.com/article/10.1007/s40279-024-02051-y'],
    ],
  },
};

export const PREVALENCE_SOURCE = ['Les blessures les plus fréquentes en course à pied (revue 2021)', 'https://doi.org/10.1016/j.jshs.2021.04.001'];

export const injuriesFor = (zones = {}) => Object.entries(INJURIES).filter(([, x]) => zones[x.zone]).map(([id, x]) => ({ id, ...x }));

// Exercices d'une étape, avec le matériel disponible.
export function stageExercises(id, stage, equip = []) {
  const list = INJURIES[id]?.stages?.[stage]?.ex || [];
  const have = equipSet(equip);
  return list.map(([ids, n, reps], slot) => {
    const options = [].concat(ids).map((x) => EXERCISE_BY_ID[x]).filter((e) => e.equip.some((q) => have.has(q)));
    const e = options[0];
    return e && { slot, alternatives: 1, exercise_id: e.id, name: e.name, group: e.group, sets: Array.from({ length: n }, () => ({ reps, kg: 0 })) };
  }).filter(Boolean);
}

/** La séance d'une blessure : { name, exercises, minutes, week }. */
export function injurySession(id, stage, equip = []) {
  const inj = INJURIES[id];
  if (!inj?.stages) return null;
  const exercises = stageExercises(id, stage, equip);
  // Effort + 30 s de repos entre les séries ; les exercices par côté comptent double.
  const sec = exercises.reduce((a, x) => {
    const e = EXERCISE_BY_ID[x.exercise_id];
    const one = e.timed ? x.sets[0].reps : x.sets[0].reps * 3.5 * (e.side ? 2 : 1);
    return a + x.sets.length * (one + 30);
  }, 0);
  return { name: `${inj.name} · ${STAGES[stage].label}`, exercises, minutes: Math.max(5, Math.round(sec / 60)), week: inj.stages[stage].week };
}
