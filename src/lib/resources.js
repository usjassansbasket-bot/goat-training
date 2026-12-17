// Ressources externes (vidéos, PDF, articles d'autres auteurs) et guide de l'appli.
// Les liens pointent vers les sites de leurs auteurs ; rien n'est copié ici.

export const RESOURCE_TYPES = {
  video: 'Vidéo',
  pdf: 'PDF',
  article: 'Article',
  podcast: 'Podcast',
  site: 'Site',
  outil: 'Outil',
};

export const SECTIONS = [
  {
    id: 'bases',
    title: 'Bien débuter',
    text: 'Les fondamentaux : allure, régularité, progression.',
    items: [
      { title: 'Courir : les bases de la course à pied', source: 'mobilesport.ch (Office fédéral du sport, Suisse)', type: 'pdf', url: 'https://mobilesport.ch/assets/lbwp-cdn/mobilesport/files/1737733043/mobilesport-athletisme--courir-les-bases-de-la-course-a-pied.pdf' },
      { title: 'Running et trail : plans et coaching J\'aime courir', source: 'Fédération française d\'athlétisme', type: 'site', url: 'https://www.athle.fr/contenu/pratique-running-coaching/7076' },
      { title: 'Plan 10 km débutant', source: 'Brooks Running', type: 'pdf', url: 'https://www.brooksrunning.com/on/demandware.static/-/Library-Sites-BrooksRunningShared/fr_FR/v1679284906588/pdf/Training-Plan-10k-Beginner-FR.pdf' },
    ],
  },
  {
    id: 'plan',
    title: 'Construire son plan',
    text: 'Comment s\'organise une préparation, semaine après semaine.',
    items: [
      { title: 'Comment fonctionne un plan d\'entraînement', source: 'Decathlon Conseil sport', type: 'article', url: 'https://conseilsport.decathlon.fr/comment-fonctionne-un-plan-dentrainement' },
      { title: 'Le fonctionnement d\'un plan d\'entraînement', source: 'Campus Coach', type: 'article', url: 'https://www.campus.coach/blog/fonctionnement-plan-dentrainement' },
      { title: 'Exemples de plans, du 10 km au 100 km', source: 'Fédération française d\'athlétisme', type: 'site', url: 'https://www.athle.fr/contenu/plans-entrainement-exemples/1025' },
      { title: 'Plan 20 km de Paris (J\'aime courir)', source: 'FFA · 20 km de Paris', type: 'pdf', url: 'https://harmonie-mutuelle.20kmparis.com/wp-content/uploads/2023/08/plan-entrainement-20km.pdf' },
      { title: 'Plan 10 km confirmé', source: 'Brooks Running', type: 'pdf', url: 'https://www.brooksrunning.com/on/demandware.static/-/Library-Sites-BrooksRunningShared/fr_FR/v1679284906588/pdf/Training-Plan-10k-Advanced-FR.pdf' },
    ],
  },
  {
    id: 'vma',
    title: 'VMA et allures',
    text: 'Mesurer sa VMA et s\'en servir pour régler ses séances.',
    items: [
      { title: 'Le test demi-Cooper', source: 'Campus Coach', type: 'article', url: 'https://www.campus.coach/blog/test-demi-cooper' },
      { title: 'Comment faire un test VMA', source: 'Decathlon Conseil sport', type: 'article', url: 'https://conseilsport.decathlon.fr/comment-faire-un-test-vma' },
      { title: 'VMA : la calculer et l\'utiliser pour progresser', source: 'Marathons.com', type: 'article', url: 'https://www.marathons.com/fr/conseils/vma-comment-la-calculer-et-l-utiliser-pour-progresser-en-course-a-pied_73y3' },
      { title: 'La VMA, fiche pratique', source: 'Ministère des Armées', type: 'pdf', url: 'https://emslb.defense.gouv.fr/content/uploads/sites/16/2024/11/vma.pdf' },
      { title: 'VDOT Running Calculator (Jack Daniels)', source: 'The Run SMART Project · en anglais', type: 'outil', url: 'https://apps.apple.com/app/id973571014' },
    ],
  },
  {
    id: 'technique',
    title: 'Technique et échauffement',
    text: 'Gammes, éducatifs et échauffement avant les séances rapides.',
    items: [
      { title: 'Travaillez votre explosivité de pied', source: 'Fédération française d\'athlétisme', type: 'video', url: 'https://www.athle.fr/actualites/en-video-4e-partie-travaillez-votre-explosivite-de-pied/16841' },
      { title: 'À quoi servent les gammes en course à pied ?', source: 'Campus Coach', type: 'article', url: 'https://www.campus.coach/blog/gammes-en-course-a-pied' },
      { title: '6 conseils pour bien s\'échauffer', source: 'Decathlon Conseil sport', type: 'article', url: 'https://conseilsport.decathlon.fr/6-conseils-pour-bien-sechauffer-en-course-a-pied' },
      { title: 'Échauffement et éducatifs : pourquoi ne plus les zapper', source: 'BPM by RunMotion Coach', type: 'podcast', url: 'https://podcast.ausha.co/bpm-by-runmotion-coach/echauffement-educatifs-pourquoi-ne-plus-jamais-les-zapper-avant-de-courir' },
    ],
  },
  {
    id: 'prevention',
    title: 'Renforcement et blessures',
    text: 'Se renforcer pour encaisser l\'entraînement et éviter les blessures.',
    items: [
      { title: 'Le décathlon de la prévention des blessures', source: 'Fédération française d\'athlétisme', type: 'video', url: 'https://www.athle.fr/contenu/suivi-medical-outils-pedagogiques/4175' },
      { title: 'Se muscler pour mieux courir', source: 'Decathlon Conseil sport', type: 'article', url: 'https://conseilsport.decathlon.fr/se-muscler-pour-mieux-courir' },
      { title: 'Prévenir les blessures : 10 règles', source: 'Campus Coach', type: 'article', url: 'https://www.campus.coach/blog/prevenir-les-blessures-en-course-10-regles' },
      { title: 'Blessures, renforcement, étirements : un kiné du sport répond', source: 'BPM by RunMotion Coach', type: 'podcast', url: 'https://podcast.ausha.co/bpm-by-runmotion-coach/blessures-renforcement-et-etirements-julien-coudert-kine-du-sport-repond-a-toutes-vos-questions' },
    ],
  },
  {
    id: 'nutrition',
    title: 'Nutrition et hydratation',
    text: 'Manger et boire avant, pendant et après les longues courses.',
    items: [
      { title: 'Comment bien préparer son marathon', source: 'Decathlon Conseil sport', type: 'article', url: 'https://conseilsport.decathlon.fr/comment-bien-preparer-son-marathon' },
      { title: 'Plan nutrition marathon', source: 'Campus Coach', type: 'article', url: 'https://www.campus.coach/blog/plan-nutrition-marathon' },
      { title: 'Bien s\'hydrater pendant un marathon', source: 'Ville de Paris', type: 'article', url: 'https://www.paris.fr/pages/les-secrets-pour-bien-s-hydrater-lors-du-marathon-de-paris-2026-34440' },
    ],
  },
  {
    id: 'femmes',
    title: 'Sportives : cycle et performance',
    text: 'Comprendre le cycle menstruel et adapter son entraînement.',
    items: [
      { title: 'Cycle menstruel, périnée, puberté : les leviers de performance de la sportive', source: 'Ministère des Sports', type: 'site', url: 'https://www.sports.gouv.fr/cycle-menstruel-perinee-puberte-les-leviers-de-performance-de-la-sportive-9946' },
      { title: 'Guide Cycles menstruels', source: 'Ligue féminine de handball · La Culotte Rouge', type: 'pdf', url: 'https://ligue-feminine-handball.fr/app/uploads/2024/05/Guide-Cycles-Menstruels-VF.pdf' },
      { title: 'Le cycle menstruel en infographie', source: 'Swiss Olympic', type: 'pdf', url: 'https://www.swissolympic.ch/dam/jcr:691af3ab-5a1c-4398-b92a-3868c1a4febf/Infografik_Zyklus_f.pdf' },
    ],
  },
];

// Ordre des rubriques selon le profil : ce qui sert le plus en premier.
export function rankSections(profile) {
  const a = profile?.answers || {};
  const score = {};
  SECTIONS.forEach((s, i) => { score[s.id] = -i * 0.01; });
  const bump = (id, n) => { score[id] += n; };
  if (profile?.level === 'debutant') { bump('bases', 5); bump('prevention', 2); }
  if (a.mode === 'perso') { bump('plan', 6); bump('vma', 3); }
  if (a.connaissances === 'novice') bump('bases', 3);
  if (a.connaissances === 'avance') bump('vma', 1);
  if (a.objectif === 'chrono') { bump('vma', 4); bump('technique', 2); }
  if (a.objectif === 'longue' || a.objectif === 'trail') { bump('nutrition', 3); bump('plan', 2); }
  if ((a.blessures || []).length) bump('prevention', 5);
  if (a.sexe === 'femme') bump('femmes', 4);
  return [...SECTIONS].sort((x, y) => score[y.id] - score[x.id]);
}

// Lien saisi par l'athlète : http(s) seulement.
export function cleanUrl(str) {
  const v = String(str || '').trim();
  if (!v) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

// Le guide de l'appli : comment chaque partie marche, en mots simples.
export const APP_GUIDE = [
  { title: 'Les 4 espaces', text: 'Aujourd\'hui : la séance du jour en cartes (touche à droite pour avancer). Semaine : tous tes sports sur une frise ou une roue. Progrès : forme, courses, année, charge et historique. Moi : profil, options, apparence.' },
  { title: 'Le bouton +', text: 'Sur Aujourd\'hui, il s\'ouvre en éventail : noter une course, lancer un renfo guidé, noter un basket ou un autre sport, ou signaler une douleur sur la silhouette.' },
  { title: 'La semaine hybride', text: 'Course en bleu, renfo en violet, basket en orange, autre sport en turquoise. Tes créneaux fixes (cadenas) passent d\'abord ; le programme de course se construit autour et explique ses choix en une ligne. La barre d\'équilibre montre la part de chaque sport dans ta charge.' },
  { title: 'L\'onglet Renfo', text: 'Ta semaine de renfo est placée toute seule : jamais la veille d\'un fractionné, d\'une sortie longue ou d\'un match, ni deux jours de suite. La séance suit ton matériel (coche-le une fois), tes douleurs du jour et la durée choisie ; la flèche à côté d\'un exercice en propose un autre. Côté Mobilité : échauffement avant, retour au calme après, réveil le matin, mobilité le soir, guidés au chrono.' },
  { title: 'Organiser ma semaine', text: 'Dans Semaine, « Déplacer mes séances » ouvre ta semaine sur un seul écran : glisse une séance sur un autre jour, ou touche-la puis touche le jour. Toucher une séance dans la liste : heure, modifier, sauter (créneau fixe), ajouter au calendrier. « + » sur un jour : séance, créneau perso, journée chargée ou pas dispo, note.' },
  { title: 'Vers le calendrier de l\'iPhone', text: 'Le bouton calendrier en haut de Semaine crée un fichier avec tes séances (cette semaine ou tout le programme). Sur iPhone, choisis « Calendrier » puis « Ajouter tous les événements ». La synchro automatique dans les deux sens viendra avec l\'appli App Store.' },
  { title: 'Simple ou Complet', text: 'En Simple, l\'appli montre la séance du jour et l\'essentiel ; allures, statistiques, forme, matos et import montre sont rangés. En Complet, tout est visible. Change de mode dans Moi → Mon appli.' },
  { title: 'Le check-in du matin', text: 'Sur Aujourd\'hui, dis comment tu as dormi et l\'état de tes jambes. Avec tes douleurs, la météo et la séance d\'hier, GOAT Training allège ou remplace la séance du jour (vert : rien ne change, orange : allégée, rouge : repos actif). « Refaire » pour changer d\'avis.' },
  { title: 'Je sors courir', text: 'Feux de départ, chrono, tours et bip à mi-séance. Avant de partir tu vois la séance adaptée, le parcours et la chaussure conseillée. À l\'arrivée, la ligne d\'arrivée se déroule et la séance est notée.' },
  { title: 'Noter en 3 secondes', text: '« C\'est fait » : touche un visage (facile, moyen, dur), la distance est estimée avec ton allure et ton parcours. « Annuler » en bas de l\'écran pendant quelques secondes si tu t\'es trompé, partout dans l\'appli.' },
  { title: 'Mon matos', text: 'Dans Moi, « Mon matos » : tes chaussures et leur usure (vert, bientôt, à changer vers 700 km), tes parcours avec leur tracé. La carte superpose tous tes tracés : plus tu passes par un chemin, plus il est épais.' },
  { title: 'Importer de ma montre', text: 'Exporte ta sortie en fichier GPX, TCX ou FIT depuis ta montre ou son appli (Garmin, Coros, Suunto, Polar…), puis « Importer de ma montre ». Tracé, distance, dénivelé et fréquence cardiaque sont repris, et tu vois ton duel contre la même sortie passée.' },
  { title: 'Dossard et plan de course', text: 'Dans Progrès, sur ta course objectif : ton dossard se remplit de tampons à chaque séance clé faite. Importe le tracé de la course (GPX, TCX ou FIT) et le plan de course ralentit dans les côtes et accélère dans les descentes. Le jour J, « Mode jour J » : touche « Départ », puis une fois par kilomètre, et tu vois ton avance ou ton retard.' },
  { title: 'Médailles et récap du mois', text: '8 médailles, dont trois à paliers (plus longue sortie, kilomètres cumulés, régularité) : chaque palier franchi fait tomber la médaille, avec sa story prête à partager. Record sur ton parcours, Mieux que prévu, Renfo tenu, Semaine parfaite et Hybride complètent la vitrine. Début de mois, le récap arrive sur Aujourd\'hui : ta meilleure semaine, la comparaison avec le mois d\'avant, et l\'objectif du mois suivant.' },
  { title: 'Le studio story', text: 'Transforme une séance, ta semaine, un record, ta course ou ton mois en image 1080×1920 pour Instagram, en 4 styles : photo, néon, minimal, dossard. « Partager » ou, si ça ne marche pas, garde le doigt appuyé sur l\'image pour l\'enregistrer.' },
  { title: 'Le renfo en direct', text: 'Un exercice à la fois, chrono pour le gainage et l\'équilibre, 30 s de repos entre les séries, bip et vibration. À la fin, tu donnes ton effort et la séance est notée.' },
  { title: 'La charge d\'une séance', text: 'Charge = durée en minutes × effort ressenti (de 1 à 10). Un footing de 40 min à 3/10 vaut 120 ; un fractionné de 50 min à 8/10 vaut 400. C\'est ce chiffre qu\'on additionne dans les graphiques.' },
  { title: 'La jauge de forme', text: 'Elle compare ta charge des 7 derniers jours à ta moyenne par semaine sur les 4 semaines d\'avant. Sous 80 % : semaine allégée. Entre 80 et 130 % : équilibrée. Au-dessus : forte hausse, attention à la fatigue.' },
  { title: 'Ton niveau et tes allures', text: 'Le niveau vient de tes réponses (ancienneté, kilomètres, sortie longue, vocabulaire). Les allures viennent d\'un chrono ou de ta VMA, avec le modèle de Jack Daniels (VDOT) : footing, seuil, allure 10 km, VMA…' },
  { title: 'Le programme proposé', text: 'Il commence par une phase de fondation (côtes, fartlek), puis une phase de développement (fractionné, seuil, allure course). Toutes les 4 semaines, une semaine allégée. La dernière semaine est un affûtage : moins de volume pour arriver frais.' },
  { title: 'Construire ton programme', text: 'Tu choisis le type et la durée de chaque jour de ta semaine type, puis une progression (+5 % ou +10 % par semaine). L\'appli répète la semaine jusqu\'à ta course. Chaque séance se modifie ensuite à la main.' },
  { title: 'Séance faite ou pas faite', text: 'Quand tu notes une séance de course le même jour qu\'une séance prévue, elle est cochée. L\'assiduité, c\'est la part des séances prévues jusqu\'à aujourd\'hui que tu as faites.' },
  { title: 'Les objectifs A, B et C', text: 'A : la course de la saison. B : une course importante. C : une course pour le plaisir ou de préparation. Les objectifs A et B proches allègent les séances de renfo proposées.' },
  { title: 'Le renforcement', text: 'L\'appli n\'est pas un programme de musculation : la page Renfo (depuis Semaine) propose des séances courtes (pieds, hanches, gainage) pour accompagner ta course, à tour de rôle. Une douleur forte remplace l\'exercice, une gêne allège la séance. Si tu actives le renfo dans ton profil, ton programme en place 1 à 2 par semaine, les jours sans course.' },
  { title: 'Les options', text: 'Dans Moi → Fonctionnalités, active seulement ce qui t\'intéresse. Les pages et les cartes suivent. « Revenir aux réglages recommandés » remet les choix calculés d\'après ton profil.' },
];

export const GLOSSARY = [
  ['Footing', 'Course lente, en aisance : tu peux parler en phrases complètes.'],
  ['Sortie longue', 'La séance la plus longue de la semaine, à allure tranquille.'],
  ['Fractionné', 'Alternance de portions rapides et de récupérations.'],
  ['Fartlek', 'Fractionné au ressenti, sans allure imposée.'],
  ['Seuil', 'Allure soutenue que l\'on peut tenir environ une heure en course.'],
  ['VMA', 'Vitesse maximale aérobie : la vitesse que l\'on tient environ 6 minutes.'],
  ['Allure spécifique', 'L\'allure prévue le jour de la course.'],
  ['Affûtage', 'Baisse du volume avant une course pour arriver reposé.'],
  ['Effort ressenti (RPE)', 'Ta note de 1 (très facile) à 10 (maximal) pour une séance.'],
];

// Questions fréquentes (onglet Questions d'Apprendre). Conseils généraux :
// ils ne remplacent pas l'avis d'un médecin ou d'un kiné.
export const FAQ = [
  { group: 'Douleurs et blessures', items: [
    ['J\'ai mal, je cours quand même ?', 'Règle simple : une gêne légère (2-3/10) qui ne s\'aggrave pas pendant la séance et disparaît le lendemain est en général acceptable. Une douleur qui augmente en courant, qui te fait boiter, ou qui est plus forte le lendemain : on arrête et on remplace par du vélo, de la natation ou du repos. Note-la dans l\'appli, le garde-fou adaptera ta semaine.'],
    ['Courbatures ou blessure, comment faire la différence ?', 'Les courbatures sont diffuses, des deux côtés, apparaissent 24 à 48 h après l\'effort et diminuent quand on bouge. Une blessure est souvent localisée (un point précis), d\'un seul côté, présente au repos ou à l\'appui, et ne s\'améliore pas en s\'échauffant.'],
    ['Quand consulter ?', 'Consulte un médecin ou un kiné si la douleur dure plus d\'une semaine, t\'empêche de marcher normalement, s\'accompagne d\'un gonflement, d\'un bleu ou d\'une douleur vive sur l\'os, ou te réveille la nuit. Douleur à la poitrine, malaise ou essoufflement anormal : arrêt immédiat et appel aux secours (15 ou 112).'],
    ['Mal au genou en courant ?', 'Souvent lié à une hausse trop rapide du volume, au dénivelé ou à des hanches et fessiers peu solides. Réduis le volume quelques jours, évite les descentes, et garde le renfo (fessiers, quadriceps). Si ça persiste, un kiné pourra trouver la cause.'],
    ['Douleur au tibia (périostite) ?', 'Typique quand on augmente vite le volume ou qu\'on court beaucoup sur sol dur. Baisse la charge, alterne avec du vélo, vérifie l\'usure de tes chaussures. Une douleur très localisée sur l\'os doit être vue par un médecin (risque de fracture de fatigue).'],
    ['Tendon d\'Achille ou plantes de pied douloureuses le matin ?', 'Signe classique d\'un tendon ou d\'un fascia surchargé. Diminue le fractionné et les côtes, garde des footings faciles si ça ne s\'aggrave pas, et travaille les mollets en renfo (montées sur pointes lentes). Consulte si ça ne s\'améliore pas en 2 semaines.'],
  ] },
  { group: 'Entraînement', items: [
    ['Pourquoi courir aussi lentement en footing ?', 'L\'endurance fondamentale développe le cœur, les capillaires et l\'économie de course sans fatiguer. C\'est elle qui permet d\'encaisser les séances rapides. La plupart des coureurs courent leurs footings trop vite.'],
    ['De combien augmenter mon volume ?', 'Progressivement : environ 10 % de plus par semaine au maximum, avec une semaine plus légère toutes les 3 ou 4 semaines. Le programme le fait pour toi.'],
    ['J\'ai raté une séance, je la rattrape ?', 'Non, on ne double pas. Reprends le programme là où il en est. Si tu as raté une séance clé (fractionné ou sortie longue), déplace-la dans la semaine si tu as un jour libre, sinon laisse tomber.'],
    ['Pourquoi faire du renfo et de la mobilité ?', 'Des muscles et tendons solides encaissent mieux les chocs de la course et limitent les blessures. 2 séances courtes par semaine suffisent.'],
    ['Basket ou autre sport la même semaine, ça compte ?', 'Oui : c\'est de la fatigue en plus, surtout pour les jambes. L\'appli tient compte de tes créneaux fixes pour placer les séances dures loin des matchs.'],
  ] },
  { group: 'Récup et nutrition', items: [
    ['Combien de jours de repos ?', 'Au moins 1 jour sans course par semaine, 2 si tu débutes ou si tu fais un autre sport. Le sommeil est la meilleure récupération : vise 7 à 9 h.'],
    ['Que manger avant et après une séance ?', 'Avant : un repas digeste 2 à 3 h avant, ou une petite collation (banane, pain) 30 à 60 min avant. Après : glucides et protéines dans l\'heure ou les deux heures qui suivent (par ex. yaourt et fruit, ou un vrai repas), plus de l\'eau.'],
    ['Quand prendre des gels ou une boisson d\'effort ?', 'En dessous d\'1 h, l\'eau suffit en général. Au-delà d\'1 h à 1 h 30, prévois des glucides (gel, pâte de fruit, boisson) environ toutes les 30 à 45 min, et teste-les à l\'entraînement avant une course. Le bouton Ravito de l\'appli calcule un plan.'],
  ] },
];
