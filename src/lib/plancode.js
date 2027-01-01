// Programme sur mesure reçu sous forme de code à coller : « GOAT1. » suivi d'un JSON compact encodé en base64.
// { n: nom, t: type d'objectif, r: { n, d } course finale, s: lundi de départ, p: phases, e: [min, max] allure facile en s/km,
//   d: [consignes], w: [[jour depuis le départ, type, minutes, n° de consigne, modèle de renfo]] }
import { makeWorkout, withIds, TARGETS } from './program.js';
import { addDays, startOfWeek } from './dates.js';

const PREFIX = 'GOAT1.';
export const CODE_TYPES = ['footing', 'sortie_longue', 'seuil', 'cotes', 'competition', 'renfo', 'fractionne', 'rando'];
// Ordre figé : les codes déjà envoyés s'appuient dessus.
export const RENFO_CODES = ['hanches', 'pieds', 'force', 'prevention', 'trail', 'periostite', 'tibia_genou'];
const PHASE = { b: 'base', d: 'developpement', r: 'recup', a: 'affutage', c: 'course' };
const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const isDate = (v) => /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v));
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function check(ok) {
  if (!ok) throw new Error('Ce code est incomplet ou abîmé. Copie-le de nouveau en entier.');
}

/** Code collé → programme de l'appli. Lève une erreur lisible si le code n'est pas bon. */
export function programFromCode(code) {
  const raw = String(code || '').replace(/\s+/g, '');
  if (!raw.startsWith(PREFIX)) throw new Error('Ce n\'est pas un code de programme : il commence par GOAT1.');
  let j = null;
  try {
    j = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(raw.slice(PREFIX.length)), (c) => c.charCodeAt(0))));
  } catch { /* vérifié juste après */ }
  check(j && isDate(j.s) && startOfWeek(j.s) === j.s && typeof j.p === 'string' && /^[bdrac]{1,60}$/.test(j.p));
  check(Array.isArray(j.d) && Array.isArray(j.w) && j.w.length > 0 && j.w.length <= 600);
  const weeks = j.p.length;
  const phases = [...j.p].map((c) => PHASE[c]);
  const easy = Array.isArray(j.e) && j.e.length === 2 && j.e.every((v) => isInt(v, 150, 720)) ? j.e : null;
  const workouts = j.w.map((row) => {
    check(Array.isArray(row));
    const [day, type, min, detail, tpl] = row;
    const subtype = CODE_TYPES[type];
    check(isInt(day, 0, weeks * 7 - 1) && subtype && isInt(min, subtype === 'competition' ? 0 : 5, 600));
    const week = Math.floor(day / 7);
    return {
      ...makeWorkout({ date: addDays(j.s, day), subtype, duration: min, details: text(j.d[detail], 500), week, phase: phases[week],
        template: subtype === 'renfo' ? RENFO_CODES[tpl] : undefined }),
      ...(easy && !['renfo', 'rando', 'competition'].includes(subtype) ? { easy } : {}),
    };
  });
  const hasRace = isDate(j.r?.d);
  return {
    id: 'program',
    kind: 'perso',
    name: text(j.n, 60) || 'Programme sur mesure',
    target: { type: TARGETS[j.t] ? j.t : 'forme', ...(hasRace ? { date: j.r.d, name: text(j.r.n, 60) || 'Course' } : {}) },
    start: j.s,
    weeks,
    phases,
    workouts: withIds(workouts),
    created_at: new Date().toISOString(),
  };
}
