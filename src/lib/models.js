// Modèles proposés quand on prévoit une séance de course : mes séances, celles de mon programme, et des modèles prêts.
import { PRESETS, plannedInterval, describeInterval } from './intervals.js';
import { sessionSteps } from './steps.js';

export const INTERVAL_TYPES = ['fractionne', 'seuil', 'cotes'];

// Modèles sans répétitions, hors programme.
const EASY = {
  footing: [
    { title: 'Footing court', duration: 30, details: 'Footing en aisance, tu peux parler' },
    { title: 'Footing classique', duration: 45, details: 'Footing en aisance, tu peux parler' },
    { title: 'Footing long', duration: 60, details: 'Footing en aisance, tu peux parler' },
    { title: 'Footing et accélérations', duration: 45, details: 'Footing en aisance, puis 6 × 20 s d\'accélérations relâchées, récup 1 min' },
  ],
  sortie_longue: [
    { title: 'Sortie longue 1 h 15', duration: 75, details: 'Sortie longue tranquille' },
    { title: 'Sortie longue 1 h 30', duration: 90, details: 'Sortie longue tranquille' },
    { title: 'Sortie longue avec allure semi', duration: 90, details: 'Sortie longue tranquille, dont 2 × 15 min allure semi, récup 3 min' },
  ],
};

const fromInterval = (w, paces, key) => {
  const { minutes, ...planned } = plannedInterval(w, paces);
  return { key, title: w.name, text: describeInterval(w, paces), duration: minutes, ...planned };
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// « 20 min de footing, puis 10 × 400 m allure VMA (4:11/km), récup 1 min 30 » → « 10 × 400 m allure VMA »
const shortTitle = (d) => sessionSteps(d).name || cap(d.replace(/^\d+ min de [^,]+, puis /, '').split(/ \(\d|, /)[0]);

function fromProgram(program, subtype, today) {
  const isInterval = INTERVAL_TYPES.includes(subtype);
  const list = (program?.workouts || []).filter((w) => w.subtype === subtype && w.details && Number(w.duration_min) > 0 && !w.reprise);
  // Les séances à venir d'abord : leurs allures sont à jour.
  const sorted = [...list.filter((w) => w.date >= today), ...list.filter((w) => w.date < today).reverse()];
  const seen = new Set();
  const out = [];
  for (const w of sorted) {
    const same = isInterval ? shortTitle(w.details) : w.duration_min;
    if (seen.has(same)) continue;
    seen.add(same);
    out.push({
      key: `prog-${w.id}`, title: isInterval ? shortTitle(w.details) : `${shortTitle(w.details)} · ${w.duration_min} min`, text: w.details,
      subtype, duration: w.duration_min, details: w.details, interval: w.interval || null,
    });
  }
  return isInterval ? out.slice(0, 6) : out.sort((a, b) => a.duration - b.duration).slice(0, 5);
}

/** Groupes de modèles pour un type de séance : [{ id, label, items: [{ key, title, text, subtype, duration, details, interval, own? }] }]. */
export function modelsFor({ subtype, program = null, mine = [], paces = null, today }) {
  const groups = [
    { id: 'mes', label: 'Mes séances', items: mine.filter((w) => w.subtype === subtype).map((w) => ({ ...fromInterval(w, paces, `mes-${w.id}`), own: true })) },
    { id: 'programme', label: 'Dans mon programme', items: fromProgram(program, subtype, today) },
    {
      id: 'autres', label: 'Hors programme', items: INTERVAL_TYPES.includes(subtype)
        ? PRESETS.filter((w) => w.subtype === subtype).map((w) => fromInterval(w, paces, `pret-${w.name}`))
        : (EASY[subtype] || []).map((m) => ({ ...m, key: `pret-${m.title}`, text: `${m.duration} min · ${m.details}`, subtype, interval: null })),
    },
  ];
  return groups.filter((g) => g.items.length);
}

export const isModel = (m, plan) => m.subtype === plan.subtype && m.details === plan.details && m.duration === Number(plan.duration);
