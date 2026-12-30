// Passer le relais à un kiné : quand le conseiller, quoi lui dire, et des vidéos pour comprendre en attendant.
import { painTrends } from './guard.js';
import { addDays, diffDays, formatShort } from './dates.js';

export const KINE_URL = 'https://www.doctolib.fr/masseur-kinesitherapeute';
export const KINE_ACCESS = ['Voir un kiné sans ordonnance (sante.fr)', 'https://www.sante.fr/lacces-direct-aux-masseurs-kinesitherapeutes'];
const BOOKED_DAYS = 21;

/**
 * Conseille un kiné si une douleur est forte (3 derniers jours) ou si elle dure :
 * notée 3 jours ou plus, sur au moins une semaine, encore là ces 7 derniers jours et sans aller mieux.
 * Rend null, ou { zones: [{ zone, name, days, strong, since, last, isStrong }], isStrong, isBooked }.
 */
export function kineAdvice(log, today, kine = null) {
  const zones = [];
  for (const p of painTrends(log, today)) {
    const at = p.series.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
    if (!at.length) continue;
    const [first, last] = [at[0], at[at.length - 1]];
    const isStrong = p.series.slice(-3).includes(2);
    const isLasting = at.length >= 3 && last - first >= 7 && last >= 21 && p.trend !== 'en_baisse';
    if (!isStrong && !isLasting) continue;
    zones.push({ zone: p.zone, name: p.muscles.join(', ') || p.label, days: at.length, strong: p.series.filter((v) => v === 2).length, since: addDays(today, first - 27), last: addDays(today, last - 27), isStrong });
  }
  if (!zones.length) return null;
  zones.sort((a, b) => Number(b.isStrong) - Number(a.isStrong) || b.days - a.days);
  const age = kine?.date ? diffDays(kine.date, today) : -1;
  return { zones, isStrong: zones.some((z) => z.isStrong), isBooked: age >= 0 && age <= BOOKED_DAYS };
}

/** Résumé à montrer ou à envoyer au kiné. */
export const kineSummary = (advice) => ['Mes douleurs (28 derniers jours)', ...advice.zones.map((z) =>
  `- ${z.name} : ${z.days} jour${z.days > 1 ? 's' : ''} noté${z.days > 1 ? 's' : ''}${z.strong ? `, dont ${z.strong} avec douleur forte` : ''}. Première fois le ${formatShort(z.since)}, dernière le ${formatShort(z.last)}`)].join('\n');

// [titre court, auteur, minutes, identifiant YouTube]. Deux formats quand c'est possible : une courte, une complète.
export const VIDEOS = {
  genou_coureur: [['Syndrome rotulien : exercices pour débuter', 'Denis Fortier, physiothérapeute', 12, 'CpxTrtmnGJE'], ['Syndrome rotulien : les exos kiné', 'COACHKINE, kiné du sport', 20, '3PP8DthWjw4']],
  periostite: [['L\'éviter ou s\'en débarrasser', 'IFMK La Musse, école de kiné', 5, '4A3_NrzzXTY'], ['Protocole kiné pour les périostites', 'Training Thérapie, kiné', 23, 'FXm_SAWYRsE']],
  achille: [['5 exercices pour le tendon d\'Achille', 'Hugo Lepéchoux, kiné du sport (Passion Trail)', 6, 'AiQjyPGqxA4'], ['Le guide complet basé sur la science', 'Training Thérapie, kiné', 28, 'B0h3ER7lfNQ']],
  plante_pied: [['Les solutions qui marchent', 'COACHKINE, kiné du sport', 10, 'VYGLrhP4owQ'], ['La soigner quand on court', 'Alexandre Auffret, kiné', 10, 'DnmRzukeUJI']],
  essuie_glace: [['5 exercices contre l\'essuie-glace', 'Hugo Lepéchoux, kiné du sport (Passion Trail)', 7, 'pM8fwmj_J9U'], ['Le soigner : protocole kiné', 'Hem Ton Kiné', 15, '8iEwZl03ZAc']],
  entorse: [['5 exercices à connaître', 'Denis Fortier, physiothérapeute', 7, '4cRv1bvHof4'], ['Renforcer ses chevilles', 'pamz_therapy, kiné', 16, 'U8D4jiRbOcc']],
  tendon_rotulien: [['Symptômes, traitement et exercices', 'Alexandre Auffret, kiné', 13, 'QKj1ULmASow']],
  ischios: [['Rééducation et prévention, sans matériel', 'Nicolas Plomb, kiné du sport', 3, 'JbWcNXA8nOI'], ['3 exercices après une déchirure', 'Loïc Couchy, kiné (Méthode B5)', 6, 'xVJpqzNH1LY']],
  fessier: [['Moyen fessier : 4 exercices', 'Guillaume, kiné du sport (Vitaliplay)', 5, 'mvixfP5vCG0'], ['Douleur de hanche : conseils et exercices', 'Benjamin Brochet, kiné', 21, 'SSs5so9wz8o']],
  mollet: [['Soigner une déchirure du mollet', 'Alexandre Auffret, kiné', 9, 'uy6PTBzCjy4'], ['Renforcer ses mollets pour courir', 'Nicolas Bouron, Le Coaching du Coureur', 6, '4Z0K1Hxsxlo']],
  fracture_fatigue: [['La fracture de fatigue, c\'est quoi ?', 'IFMK La Musse, école de kiné', 6, '45OHXc3Cv6s'], ['Périostites et fracture de fatigue', 'Dr Bermon', 17, 'SedmNiSW5jM']],
};
export const videoUrl = (id) => `https://www.youtube.com/watch?v=${id}`;
