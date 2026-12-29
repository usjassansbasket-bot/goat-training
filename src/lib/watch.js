// Séance → texte de séance structurée intervals.icu (échauffement, répétitions, allures, récup, retour au calme).
// intervals.icu la place dans son calendrier et la transmet à la montre (Garmin : option « Upload planned workouts »).
import { intervalOf, SUBTYPES } from './intervals.js';
import { SPORTS } from './sessions.js';

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const ZONE = { vma: 'Z5', '5k': 'Z5', '10k': 'Z4', seuil: 'Z4', semi: 'Z3', marathon: 'Z3' };

// Cible d'allure : fourchette autour de l'allure connue (±5 s/km), sinon zone.
function target(paces, key) {
  const p = paces?.[key];
  if (['cotes', 'ressenti'].includes(key)) return ''; // pas d'allure à tenir : juste la durée
  if (p) return `${mmss(p - 5)}-${mmss(p + 5)}/km Pace`;
  return `${ZONE[key] || 'Z3'} Pace`;
}
function easy(paces) {
  const f = paces?.facile;
  return f ? `${mmss(Math.min(...f))}-${mmss(Math.max(...f))}/km Pace` : 'Z2 Pace';
}
const dur = (b) => (b.kind === 'dist' ? `${b.value / 1000}km` : b.value % 60 ? `${b.value}s` : `${b.value / 60}m`);
// Récup : au plus lent de l'allure facile en trottinant, sans cible sinon (les zones demandent une allure seuil réglée dans intervals.icu).
function rest(seconds, kind, paces) {
  const slow = paces?.facile ? Math.max(...paces.facile) : null;
  const pace = kind === 'trot' ? (slow ? `${mmss(slow)}-${mmss(slow + 60)}/km Pace` : 'Z1 Pace') : '';
  return step(REST[kind] || 'Récup', secs(seconds), pace, 'intensity=rest');
}
const CUE = { cotes: 'En côte', ressenti: 'Au ressenti' };
const step = (...parts) => `- ${parts.filter(Boolean).join(' ')}`;
const secs = (s) => (s % 60 ? `${s}s` : `${s / 60}m`);
const REST = { trot: 'Récup trot', marche: 'Récup marche', statique: 'Récup' };

export function intervalToIcu(w, paces = null) {
  const out = [];
  if (w.warmup) out.push('Échauffement', step(`${w.warmup}m`, easy(paces), 'intensity=warmup'), '');
  const sets = Math.max(1, Number(w.sets) || 1);
  for (let s = 0; s < sets; s++) {
    w.blocks.forEach((b, i) => {
      out.push(b.reps > 1 ? `${b.reps}x` : `Bloc ${i + 1}`);
      out.push(step(CUE[b.pace], dur(b), target(paces, b.pace)));
      if (b.rest) out.push(rest(b.rest, b.restKind, paces));
      out.push('');
    });
    if (s < sets - 1 && w.setRest) out.push('Entre les séries', rest(w.setRest, 'trot', paces), '');
  }
  if (w.cooldown) out.push('Retour au calme', step(`${w.cooldown}m`, easy(paces), 'intensity=cooldown'));
  return out.join('\n').trim();
}

// Séance du programme (sans détail de répétitions) : échauffement, corps de séance à la bonne allure, retour au calme.
export function workoutToIcu(w, paces = null) {
  const total = Math.max(15, Number(w.duration_min) || 45);
  const key = { seuil: 'seuil', fractionne: '10k', cotes: 'cotes', tempo: 'semi', competition: '10k' }[w.subtype];
  if (!key) return `Footing\n- ${total}m ${easy(paces)}`;
  const warm = 15;
  const cool = 10;
  const main = Math.max(5, total - warm - cool);
  return ['Échauffement', step(`${warm}m`, easy(paces), 'intensity=warmup'), '', 'Corps de séance', step(CUE[key], `${main}m`, target(paces, key)), '',
    'Retour au calme', step(`${cool}m`, easy(paces), 'intensity=cooldown')].join('\n');
}

// Consignes libres placées au-dessus des étapes : on évite qu'intervals.icu les lise comme des étapes (listes « - … » ou « 1. … »).
export const freeText = (t) => String(t || '').replace(/^[ \t]*([-–•*+]+|\d+[.)](?=\s))[ \t]*/gm, '').trim();

/**
 * Séance prévue (programme : duration_min ; ajoutée à la main : duration) → ce qu'il faut envoyer à la montre.
 * Renvoie null si elle ne s'envoie pas (autre sport, course officielle, sans date).
 */
export function watchPayload(x, paces = null) {
  if (!x?.date || (x.sport && x.sport !== 'course') || ['renfo', 'competition'].includes(x.subtype)) return null;
  // Même identifiant à chaque envoi : renvoyer ou déplacer une séance la met à jour au lieu de la doubler.
  const uid = x.id ? { uid: `goat-${x.id}` } : {};
  const w = intervalOf(x);
  if (w) return { ...uid, name: w.name || SUBTYPES[w.subtype], date: x.date, description: intervalToIcu(w, paces) };
  const duration_min = Number(x.duration_min ?? x.duration) || 45;
  const text = freeText(x.details);
  const steps = workoutToIcu({ subtype: x.subtype, duration_min }, paces);
  return { ...uid, name: `${SPORTS.course.subtypes[x.subtype] || 'Course'} · ${duration_min} min`, date: x.date, description: text ? `${text}\n\n${steps}` : steps };
}
