// Séance → texte de séance structurée intervals.icu (échauffement, répétitions, allures, récup, retour au calme).
// intervals.icu la place dans son calendrier et la transmet à la montre (Garmin : option « Upload planned workouts »).
import { estimateInterval, intervalOf, SUBTYPES } from './intervals.js';
import { SPORTS } from './sessions.js';

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const ZONE = { vma: 'Z5', '5k': 'Z5', '10k': 'Z4', seuil: 'Z4', semi: 'Z3', marathon: 'Z3' };

// Cible d'allure : fourchette autour de l'allure connue (±5 s/km), sinon zone.
function target(paces, key, exact) {
  const p = exact || paces?.[key];
  if (!exact && ['cotes', 'ressenti'].includes(key)) return ''; // pas d'allure à tenir : juste la durée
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
      out.push(step(b.sec ? '' : CUE[b.pace], dur(b), target(paces, b.pace, b.sec)));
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

// ---------- Consignes écrites → blocs ----------
// Le programme (et les séances écrites à la main) décrivent les répétitions en toutes lettres : « 20 min de footing, puis
// 10 × 400 m allure VMA (4:11/km), récup 1 min 30 ». On les relit pour que la montre guide chaque répétition.

const MIN_SEC = '(\\d+) ?min(?: (\\d{1,2})(?! ?(?:min|m|km|×)))?|(\\d+) ?s(?:ec)?(?![a-zà-ÿ])';
const toSec = (m, i = 1) => (m[i + 2] ? Number(m[i + 2]) : Number(m[i]) * 60 + Number(m[i + 1] || 0));
const REPS = /(\d+)(?: à \d+)? × (\d+(?:[.,]\d+)?) ?(min|km|m(?:ètres)?|s(?:ec)?|["'])?(?![a-zà-ÿ0-9])(?: (\d{1,2})(?![\d:]| ?(?:min|m|km|s|×)))?/gi;

function paceKey(text, subtype) {
  if (/vma/i.test(text)) return 'vma';
  if (/(?:allure|à) 5 ?km/i.test(text)) return '5k';
  if (/(?:allure|à) 10 ?km/i.test(text)) return '10k';
  if (/marathon/i.test(text) && !/semi/i.test(text)) return 'marathon';
  if (/semi/i.test(text)) return 'semi';
  if (/seuil/i.test(text)) return 'seuil';
  if (/\bvite\b|fartlek/i.test(text)) return '5k';
  if (subtype === 'cotes' || /côte/i.test(text)) return 'cotes';
  return { seuil: 'seuil', fractionne: '5k' }[subtype] || 'ressenti';
}

function blockFrom(m, text, subtype) {
  const n = Number(m[2].replace(',', '.'));
  const u = (m[3] || '').toLowerCase();
  if (!u && n < 100) return null; // « 3 × 10 » : unité inconnue
  const kind = u === 'km' || u.startsWith('m') && u !== 'min' || !u ? 'dist' : 'time';
  const value = u === 'km' ? n * 1000 : u === 'min' || u === "'" ? n * 60 + Number(m[4] || 0) : n;
  const reps = Number(m[1]);
  if (!(reps >= 1 && reps <= 60) || !(value > 0)) return null;
  const pace = paceKey(text, subtype);
  const exact = text.match(/(\d):(\d\d)\/km/);
  const r = text.match(new RegExp(`(?:récup[a-zà-ÿ]*(?: de)?|/) ?(?:${MIN_SEC})`, 'i')) || text.match(new RegExp(`(?:${MIN_SEC}) de récup`, 'i'));
  // Récup non écrite : le temps de redescendre en côte, sinon 1 min à 2 min selon la longueur de l'effort.
  const effort = kind === 'time' ? value : (value / 1000) * 270;
  const rest = r ? toSec(r) : pace === 'cotes' ? Math.max(60, value) : effort >= 240 ? 120 : effort >= 60 ? 90 : 60;
  return { reps, kind, value, pace, rest, restKind: /march/i.test(text) ? 'marche' : 'trot', ...(exact ? { sec: Number(exact[1]) * 60 + Number(exact[2]) } : {}) };
}

/** Consignes → séance en blocs (même forme que les fractionnés perso), ou null s'il n'y a pas de répétitions. */
export function parseDetails(details, subtype, duration, paces = null) {
  const text = String(details || '').replace(/(\d)\s*[x*×]\s*(?=[\d(])/gi, '$1 × ');
  const sets = text.match(/(\d+) × \((?=\d+(?: à \d+)? × )/);
  const found = [...text.matchAll(REPS)];
  if (!found.length) return null;
  const blocks = found.map((m, i) => blockFrom(m, text.slice(m.index, found[i + 1]?.index), subtype));
  if (blocks.some((b) => !b)) return null;
  const setRest = text.match(new RegExp(`(?:${MIN_SEC}) entre les séries`, 'i'));
  const w = { name: '', subtype, warmup: 0, cooldown: 0, sets: sets ? Math.min(6, Number(sets[1])) : 1, setRest: setRest ? toSec(setRest) : sets ? 180 : 0, blocks };
  const before = text.slice(0, found[0].index).match(/(\d+) min de (?:footing|échauffement|course)/i);
  const after = text.match(/(\d+) min de retour au calme/i);
  const free = Math.max(0, (Number(duration) || 0) - estimateInterval(w, paces).minutes);
  const isEasy = !['fractionne', 'seuil', 'cotes'].includes(subtype); // sortie longue : l'effort arrive à la fin
  w.cooldown = after ? Number(after[1]) : isEasy ? 10 : Math.min(15, Math.max(5, Math.round((free - Number(before?.[1] ?? 15)) / 5) * 5));
  w.warmup = before ? Number(before[1]) : isEasy ? Math.max(10, free - w.cooldown) : 15;
  return w;
}

// Débuter : marche, puis course et marche en alternance (ou course continue), puis marche.
function runWalkToIcu(details, paces) {
  const text = String(details || '');
  const alt = text.match(/(\d+) × \((\d+) min de course \+ (\d+) min de marche\)/);
  const cont = text.match(/(\d+) min de course continue/);
  if (!alt && !cont) return null;
  const walk = Number(text.match(/(\d+) min de marche, puis/)?.[1]) || 5;
  const body = alt ? [`${alt[1]}x`, step('Course', `${alt[2]}m`, easy(paces)), step('Marche', `${alt[3]}m`, 'intensity=rest')] : ['Course', step(`${cont[1]}m`, easy(paces))];
  return ['Échauffement', step('Marche', `${walk}m`, 'intensity=warmup'), '', ...body, '', 'Retour au calme', step('Marche', '5m', 'intensity=cooldown')].join('\n');
}

/**
 * Séance prévue (programme : duration_min ; ajoutée à la main : duration) → ce qu'il faut envoyer à la montre.
 * Renvoie null si elle ne s'envoie pas (autre sport, course officielle, sans date).
 */
export function watchPayload(x, profilePaces = null) {
  // Un programme sur mesure porte sa propre allure facile : elle passe avant celle du profil.
  const paces = x?.easy ? { ...profilePaces, facile: x.easy } : profilePaces;
  if (!x?.date || (x.sport && x.sport !== 'course') || ['renfo', 'rando', 'competition'].includes(x.subtype)) return null;
  // Même identifiant à chaque envoi : renvoyer ou déplacer une séance la met à jour au lieu de la doubler.
  // threshold : allure seuil (s/km), dont intervals.icu a besoin pour transmettre les allures à la montre.
  const extra = { ...(x.id ? { uid: `goat-${x.id}` } : {}), ...(paces?.seuil ? { threshold: Math.round(paces.seuil) } : {}) };
  const w = intervalOf(x);
  if (w) return { ...extra, name: w.name || SUBTYPES[w.subtype], date: x.date, description: intervalToIcu(w, paces) };
  const duration_min = Number(x.duration_min ?? x.duration) || 45;
  const text = freeText(x.details);
  const blocks = parseDetails(x.details, x.subtype, duration_min, paces);
  const steps = runWalkToIcu(x.details, paces) || (blocks ? intervalToIcu(blocks, paces) : workoutToIcu({ subtype: x.subtype, duration_min }, paces));
  return { ...extra, name: `${SPORTS.course.subtypes[x.subtype] || 'Course'} · ${duration_min} min`, date: x.date, description: text ? `${text}\n\n${steps}` : steps };
}

// Élément de la semaine (programme, séance ajoutée, créneau fixe) → envoi montre, ou null si rien à envoyer.
export function itemPayload(it, today, paces = null) {
  if (it.kind !== 'course' || it.isRace || it.state === 'faite' || it.source === 'libre' || it.date < today) return null;
  const x = it.workout || it.plan || { id: it.key, subtype: it.subtype, duration: it.duration, details: it.details };
  return watchPayload({ ...x, date: it.date }, paces);
}
