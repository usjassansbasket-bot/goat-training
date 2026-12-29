// Séances de fractionné construites par l'athlète : blocs de répétitions, allures, récupérations.
import { formatPace } from './profile.js';

export const PACE_KEYS = {
  vma: 'VMA', '5k': 'allure 5 km', '10k': 'allure 10 km', seuil: 'seuil', semi: 'allure semi', marathon: 'allure marathon', cotes: 'en côte', ressenti: 'au ressenti',
};
export const REST_KINDS = { trot: 'en trottinant', marche: 'en marchant', statique: 'sur place' };
export const SUBTYPES = { fractionne: 'Fractionné', seuil: 'Seuil', cotes: 'Côtes' };

const DEFAULT_PACE = { vma: 240, '5k': 255, '10k': 270, seuil: 285, semi: 300, marathon: 320, cotes: 330, ressenti: 300 }; // s/km si pas d'allures

export function emptyBlock() {
  return { reps: 6, kind: 'dist', value: 400, pace: 'vma', rest: 90, restKind: 'trot' };
}

export function emptyInterval() {
  return { id: null, name: '', subtype: 'fractionne', warmup: 20, cooldown: 10, sets: 1, setRest: 180, blocks: [emptyBlock()] };
}

export const PRESETS = [
  { name: '30/30', subtype: 'fractionne', warmup: 20, cooldown: 10, sets: 2, setRest: 180, blocks: [{ reps: 10, kind: 'time', value: 30, pace: 'vma', rest: 30, restKind: 'trot' }] },
  { name: '10 × 400 m', subtype: 'fractionne', warmup: 20, cooldown: 10, sets: 1, setRest: 0, blocks: [{ reps: 10, kind: 'dist', value: 400, pace: 'vma', rest: 90, restKind: 'trot' }] },
  { name: '6 × 1000 m', subtype: 'fractionne', warmup: 20, cooldown: 10, sets: 1, setRest: 0, blocks: [{ reps: 6, kind: 'dist', value: 1000, pace: '10k', rest: 90, restKind: 'trot' }] },
  { name: '3 × 10 min au seuil', subtype: 'seuil', warmup: 20, cooldown: 10, sets: 1, setRest: 0, blocks: [{ reps: 3, kind: 'time', value: 600, pace: 'seuil', rest: 120, restKind: 'trot' }] },
  { name: '4 × 6 min au seuil', subtype: 'seuil', warmup: 20, cooldown: 10, sets: 1, setRest: 0, blocks: [{ reps: 4, kind: 'time', value: 360, pace: 'seuil', rest: 90, restKind: 'trot' }] },
  { name: '2 × 15 min au seuil', subtype: 'seuil', warmup: 15, cooldown: 10, sets: 1, setRest: 0, blocks: [{ reps: 2, kind: 'time', value: 900, pace: 'seuil', rest: 180, restKind: 'trot' }] },
  { name: 'Pyramide', subtype: 'fractionne', warmup: 20, cooldown: 10, sets: 1, setRest: 0, blocks: [
    { reps: 1, kind: 'dist', value: 200, pace: 'vma', rest: 60, restKind: 'trot' },
    { reps: 1, kind: 'dist', value: 400, pace: 'vma', rest: 90, restKind: 'trot' },
    { reps: 1, kind: 'dist', value: 800, pace: '5k', rest: 120, restKind: 'trot' },
    { reps: 1, kind: 'dist', value: 400, pace: 'vma', rest: 90, restKind: 'trot' },
    { reps: 1, kind: 'dist', value: 200, pace: 'vma', rest: 60, restKind: 'trot' },
  ] },
  { name: '10 côtes de 30 s', subtype: 'cotes', warmup: 20, cooldown: 10, sets: 1, setRest: 0, blocks: [{ reps: 10, kind: 'time', value: 30, pace: 'cotes', rest: 60, restKind: 'marche' }] },
  { name: '6 côtes de 1 min', subtype: 'cotes', warmup: 20, cooldown: 10, sets: 1, setRest: 0, blocks: [{ reps: 6, kind: 'time', value: 60, pace: 'cotes', rest: 90, restKind: 'marche' }] },
];

const fmtDist = (m) => (m >= 1000 ? `${String(Math.round(m / 100) / 10).replace('.', ',')} km` : `${m} m`);
export const fmtSec = (s) => (s >= 60 ? `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60}` : ''}` : `${s} s`);
const paceOf = (paces, k) => (paces?.[k] && !['cotes', 'ressenti'].includes(k) ? paces[k] : DEFAULT_PACE[k]);

function blockText(b, paces) {
  const effort = b.kind === 'dist' ? fmtDist(b.value) : fmtSec(b.value);
  const p = paces?.[b.pace] && !['cotes', 'ressenti'].includes(b.pace) ? ` (${formatPace(paces[b.pace])})` : '';
  const rest = b.rest ? `, récup ${fmtSec(b.rest)} ${REST_KINDS[b.restKind] || ''}`.trimEnd() : '';
  return `${b.reps > 1 ? `${b.reps} × ` : ''}${effort} ${PACE_KEYS[b.pace]}${p}${rest}`;
}

// Consignes en une phrase, comme celles du programme.
export function describeInterval(w, paces = null) {
  const body = w.blocks.map((b) => blockText(b, paces)).join(', puis ');
  const sets = w.sets > 1 ? `${w.sets} × (${body})${w.setRest ? `, ${fmtSec(w.setRest)} entre les séries` : ''}` : body;
  return `${w.warmup ? `${w.warmup} min de footing, puis ` : ''}${sets}${w.cooldown ? `, ${w.cooldown} min de retour au calme` : ''}`;
}

// Durée et distance estimées.
export function estimateInterval(w, paces = null) {
  const easy = paces?.facile ? (paces.facile[0] + paces.facile[1]) / 2 : 360;
  const trot = easy * 1.15;
  let sec = 0;
  let m = 0;
  const once = () => {
    for (const b of w.blocks) {
      const p = paceOf(paces, b.pace);
      const t = b.kind === 'dist' ? (b.value / 1000) * p : b.value;
      const d = b.kind === 'dist' ? b.value : (b.value / p) * 1000;
      sec += b.reps * t;
      m += b.reps * d;
      const rests = b.reps; // la dernière récup sert de transition vers le bloc suivant
      sec += rests * (b.rest || 0);
      if (b.restKind === 'trot') m += (rests * (b.rest || 0) / trot) * 1000;
    }
  };
  const sets = Math.max(1, Number(w.sets) || 1);
  for (let i = 0; i < sets; i++) once();
  sec += (sets - 1) * (w.setRest || 0);
  sec += ((w.warmup || 0) + (w.cooldown || 0)) * 60;
  m += (((w.warmup || 0) + (w.cooldown || 0)) * 60 / easy) * 1000;
  return { minutes: Math.round(sec / 60), km: Math.round(m / 100) / 10 };
}

// Validation : un nom, au moins un bloc, des valeurs positives.
export function intervalErrors(w) {
  const e = {};
  if (!String(w.name || '').trim()) e.name = 'Donne un nom à ta séance.';
  if (!w.blocks?.length) e.blocks = 'Ajoute au moins un bloc.';
  else if (w.blocks.some((b) => !(Number(b.reps) >= 1) || !(Number(b.value) > 0))) e.blocks = 'Chaque bloc a des répétitions et une distance ou une durée.';
  return e;
}

// Séance construite → champs d'une séance prévue. On garde les blocs (« interval ») pour pouvoir les envoyer à la montre.
export function plannedInterval(w, paces = null) {
  const minutes = estimateInterval(w, paces).minutes;
  const details = `${w.name} : ${describeInterval(w, paces)}`;
  return { subtype: w.subtype, minutes, details, interval: { ...w, plannedAs: { subtype: w.subtype, minutes, details } } };
}

// Blocs d'une séance prévue, seulement s'ils correspondent encore à ce qui est affiché (sinon la séance a été modifiée à la main).
export function intervalOf(x) {
  const p = x?.interval?.plannedAs;
  return p && p.details === x.details && p.subtype === x.subtype && p.minutes === Number(x.duration_min ?? x.duration) ? x.interval : null;
}

export function upsertInterval(store, w) {
  const items = store?.items || [];
  const id = w.id || `int-${Date.now().toString(36)}`;
  const next = { ...w, id };
  return { ...(store || {}), items: items.some((x) => x.id === id) ? items.map((x) => (x.id === id ? next : x)) : [...items, next] };
}

export function removeInterval(store, id) {
  return { ...(store || {}), items: (store?.items || []).filter((x) => x.id !== id) };
}
