// Adaptations : le programme suit ta vraie vie (forme du matin, douleurs, météo, match la veille, séances manquées).
// Aussi : duel contre ton ancien toi, dossard virtuel et plan de course.
import { addDays, startOfWeek, diffDays } from './dates.js';
import { programStatus, WORKOUT_TYPES } from './program.js';
import { fixedBetween } from './hybrid.js';
import { dayInfo } from './planning.js';
import { PAIN_AREAS } from './exercises.js';
import { formatPace } from './profile.js';
import { splits, haversine } from './track.js';

export const LEVEL_ORDER = ['vert', 'orange', 'rouge'];
const worst = (...ls) => ls.filter(Boolean).reduce((a, b) => (LEVEL_ORDER.indexOf(b) > LEVEL_ORDER.indexOf(a) ? b : a), 'vert');
const LEGS = ['genou', 'cheville', 'hanche', 'cuisse', 'jambe', 'pied', 'bas_du_dos'];
const round5 = (m) => Math.max(10, Math.round(m / 5) * 5);

// Check-in du matin. sleep et legs : 2 = bien, 1 = moyen, 0 = mauvais (jambes : douleur).
export function checkinLevel(c) {
  if (!c || c.sleep == null || c.legs == null) return null;
  if (c.legs === 0) return 'rouge';
  const s = c.sleep + c.legs;
  return s <= 1 ? 'rouge' : s <= 3 ? 'orange' : 'vert';
}

export function painLevel(zones = {}) {
  const legs = LEGS.filter((z) => zones[z]);
  if (legs.some((z) => zones[z] === 'forte')) return 'rouge';
  if (legs.length) return 'orange';
  return 'vert';
}

// La veille : match de basket ou séance très dure (effort 8 ou plus).
export function hardYesterday(sessions, date, profile) {
  const y = addDays(date, -1);
  if (sessions.some((s) => s.date === y && (s.subtype === 'match' || Number(s.effort) >= 8))) return true;
  return fixedBetween(profile?.answers, y, y).some((f) => f.subtype === 'match') && !sessions.some((s) => s.date === y && s.sport === 'basket' && Number(s.effort) < 7);
}

export function weatherNotes(w, { isQuality = false } = {}) {
  if (!w || w.temp == null) return [];
  const n = [];
  const t = w.temp;
  if (t >= 25) n.push(`Chaleur (${Math.round(t)} °C) : ralentis d'environ ${Math.round((t - 20) * 2)} s/km et bois toutes les 15 à 20 min.`);
  else if (t >= 20) n.push(`Il fait doux (${Math.round(t)} °C) : bois avant de partir.`);
  if (t <= 0) n.push(`Gel (${Math.round(t)} °C) : échauffement plus long, attention au verglas.`);
  if (w.rain) n.push(isQuality ? 'Pluie : fractionné sur un sol qui accroche (piste ou route), pas sur les feuilles.' : 'Pluie : chaussures qui accrochent et veste légère.');
  if (w.wind) n.push(isQuality ? 'Vent fort : fais tes répétitions sur une boucle abritée, ou face au vent à l\'effort.' : 'Vent fort : pars face au vent, rentre vent dans le dos.');
  return n;
}

/**
 * Version du jour d'une séance prévue.
 * item : élément de weekDays (kind, title, duration, details, isQuality, isLong, isRace)
 * ctx : { checkin, pains, weather, yesterdayHard }
 */
export function adaptItem(item, ctx = {}) {
  const base = { level: null, title: item.title, duration: item.duration, details: item.details || '', notes: [], changed: false };
  if (!item || item.isRace || item.state === 'faite') return base;
  const ci = checkinLevel(ctx.checkin);
  const pl = item.kind === 'course' ? painLevel(ctx.pains) : 'vert';
  const yl = ctx.yesterdayHard && (item.isQuality || item.isLong) ? 'orange' : 'vert';
  // Garde-fou blessure au rouge : les séances dures passent en version allégée.
  const gl = ctx.guard === 'rouge' && item.kind === 'course' && (item.isQuality || item.isLong) ? 'orange' : 'vert';
  const level = worst(ci, pl, yl, gl);
  const out = { ...base, level: ci || pl !== 'vert' || yl !== 'vert' || gl !== 'vert' ? level : null };
  if (gl !== 'vert') out.notes.push('Garde-fou : ta charge a beaucoup monté, on allège cette séance pour éviter la blessure.');
  if (ctx.cycle && item.kind === 'course' && (ctx.cycle.key === 'regles' || (ctx.cycle.key !== 'ovulation' && (item.isQuality || item.isLong)))) out.notes.push(`${ctx.cycle.label} : ${ctx.cycle.tip}`);
  if (ctx.yesterdayHard && (item.isQuality || item.isLong)) out.notes.push('Grosse séance hier (match ou effort intense) : on lève le pied aujourd\'hui.');
  if (pl !== 'vert') {
    const z = LEGS.filter((k) => ctx.pains?.[k]).map((k) => PAIN_AREAS[k].toLowerCase()).join(', ');
    out.notes.push(pl === 'rouge' ? `Douleur forte (${z}) : pas de course aujourd'hui.` : `Gêne (${z}) : séance plus douce, arrête-toi si ça empire.`);
  }

  if (item.kind === 'course') {
    if (level === 'rouge') {
      Object.assign(out, {
        title: 'Repos actif', duration: 30, changed: true,
        details: `Repos, ou 30 min de vélo ou de marche très facile. Ton ${item.title.toLowerCase()} est mis de côté.`,
      });
    } else if (level === 'orange') {
      const k = item.isQuality ? 0.75 : item.isLong ? 0.8 : 0.85;
      Object.assign(out, {
        duration: round5(item.duration * k), changed: true,
        details: item.isQuality
          ? `Version allégée : environ deux tiers des répétitions, récupérations plus longues. ${item.details || ''}`.trim()
          : `Version raccourcie, en aisance totale. ${item.details || ''}`.trim(),
      });
    }
    out.notes.push(...weatherNotes(ctx.weather, item));
  } else if (item.kind === 'muscu') {
    const strong = Object.keys(ctx.pains || {}).filter((k) => ctx.pains[k]);
    if (strong.length) {
      out.notes.push(`Renfo adapté : on évite ${strong.map((k) => PAIN_AREAS[k].toLowerCase()).join(', ')}.`);
      // La séance périostite se dose déjà toute seule quand c'est le tibia qui tire : on la garde.
      const isTibia = (item.workout?.template || item.template) === 'periostite' && strong.every((k) => k === 'jambe');
      out.template = isTibia ? undefined : strong.some((k) => ['genou', 'cheville', 'jambe', 'pied'].includes(k)) ? 'hanches' : strong.includes('hanche') ? 'pieds' : undefined;
      out.changed = Boolean(out.template);
    }
    if (level === 'rouge') Object.assign(out, { duration: Math.min(item.duration, 15), details: 'Version courte et douce : gainage et mobilité.', changed: true });
  }
  return out;
}

// ---------- Semaine ratée ----------

const PRIORITY = { sortie_longue: 3, fractionne: 3, seuil: 3, cotes: 3, footing: 1, renfo: 0 };

/**
 * Séances manquées de la semaine en cours : on garde la plus importante (qualité ou sortie longue)
 * et on la recale sur un jour libre ; les autres sont laissées de côté, sans tout empiler sur le week-end.
 */
export function replanMissed(program, sessions, today, profile, planning = null) {
  if (!program) return null;
  const monday = startOfWeek(today);
  const sunday = addDays(monday, 6);
  const st = programStatus(program, sessions, today).items;
  const missed = st.filter((w) => w.state === 'manquee' && w.date >= monday && w.subtype !== 'competition');
  if (!missed.length) return null;

  const keep = [...missed].sort((a, b) => (PRIORITY[b.subtype] ?? 1) - (PRIORITY[a.subtype] ?? 1) || b.date.localeCompare(a.date))[0];
  const toKeep = (PRIORITY[keep.subtype] ?? 1) >= 2 ? keep : null;
  const fixed = fixedBetween(profile?.answers, today, sunday);
  const planned = st.filter((w) => w.date >= today && w.date <= sunday && !w.skipped);
  const isHardDay = (d) => planned.some((w) => w.date === d && (PRIORITY[w.subtype] ?? 1) >= 3);

  const result = { moved: [], dropped: [], replaced: null };
  let workouts = program.workouts.map((w) => ({ ...w }));
  const byId = (id) => workouts.find((w) => w.id === id);

  if (toKeep) {
    const runDays = new Set(planned.filter((w) => w.subtype !== 'renfo').map((w) => w.date));
    let target = null;
    for (let d = today; d <= sunday; d = addDays(d, 1)) {
      if (runDays.has(d)) continue;
      if (fixed.some((f) => f.date === d && f.hard)) continue;
      if (dayInfo(planning, d).status) continue; // pas dispo ou journée chargée
      if (isHardDay(addDays(d, 1)) || isHardDay(addDays(d, -1))) continue;
      target = d;
      break;
    }
    if (target) {
      byId(toKeep.id).date = target;
      result.moved.push({ title: WORKOUT_TYPES[toKeep.subtype], from: toKeep.date, to: target });
    } else {
      // Pas de jour libre : la séance importante remplace un footing à venir.
      const f = planned.find((w) => w.subtype === 'footing' && w.date > today) || planned.find((w) => w.subtype === 'footing');
      if (f) {
        Object.assign(byId(f.id), { subtype: toKeep.subtype, details: toKeep.details, why: toKeep.why, duration_min: toKeep.duration_min, effort: toKeep.effort });
        byId(toKeep.id).skipped = true;
        result.replaced = { title: WORKOUT_TYPES[toKeep.subtype], date: f.date };
      } else {
        byId(toKeep.id).skipped = true;
        result.dropped.push(WORKOUT_TYPES[toKeep.subtype]);
      }
    }
  }
  for (const w of missed) {
    if (toKeep && w.id === toKeep.id) continue;
    byId(w.id).skipped = true;
    result.dropped.push(WORKOUT_TYPES[w.subtype]);
  }
  workouts = workouts.sort((x, y) => x.date.localeCompare(y.date));
  return { program: { ...program, workouts }, ...result, count: missed.length };
}

// ---------- Duel contre ton ancien toi ----------

const pace = (s) => (s.duration_min * 60) / s.distance_km;

export function comparePast(session, sessions) {
  if (!session || session.sport !== 'course' || !(session.distance_km > 0) || !(session.duration_min > 0)) return null;
  const limit = addDays(session.date, -21);
  const cands = sessions.filter((s) => s.id !== session.id && s.sport === 'course' && s.date <= limit && s.distance_km > 0 && s.duration_min > 0
    && (session.route_id ? s.route_id === session.route_id
      : s.subtype === session.subtype && Math.abs(s.distance_km - session.distance_km) / session.distance_km <= 0.15));
  if (!cands.length) return null;
  const past = cands.reduce((a, b) => (Math.abs(diffDays(b.date, session.date) - 28) < Math.abs(diffDays(a.date, session.date) - 28) ? b : a));
  const paceDiff = Math.round(pace(session) - pace(past)); // négatif = plus rapide aujourd'hui
  const lead = Math.round(-paceDiff * session.distance_km);
  const now = splits(session.points);
  const then = splits(past.points);
  const n = Math.min(now.length, then.length);
  const byKm = Array.from({ length: n }, (_, i) => then[i] - now[i]);
  return { past, days: diffDays(past.date, session.date), paceDiff, lead, byKm };
}

export function duelText(d) {
  if (!d) return '';
  const abs = Math.abs(d.lead);
  const mm = `${Math.floor(abs / 60) ? `${Math.floor(abs / 60)} min ` : ''}${abs % 60} s`;
  if (Math.abs(d.paceDiff) <= 2) return `Même rythme qu'il y a ${Math.round(d.days / 7)} semaines : solide.`;
  return d.lead > 0
    ? `${mm} d'avance sur toi d'il y a ${Math.round(d.days / 7)} semaines (${Math.abs(d.paceDiff)} s/km plus vite).`
    : `${mm} de retard sur toi d'il y a ${Math.round(d.days / 7)} semaines (${Math.abs(d.paceDiff)} s/km). Fatigue ou séance plus dure ?`;
}

// ---------- Dossard et plan de course ----------

export function bibNumber(goal) {
  const s = `${goal?.name || ''}|${goal?.date || ''}`;
  let h = 7;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 100000;
  return 100 + (h % 9900);
}

// Tampons du dossard : les séances clés (qualité et sorties longues) du programme jusqu'à la course.
export function bibStamps(program, sessions, today, raceDate) {
  // Tampons : séances clés du programme (faites, manquées ou à venir) + séances clés déjà
  // courues hors programme pendant la préparation (8 dernières semaines).
  const status = program ? programStatus(program, sessions, today).items : [];
  const linked = new Set(status.filter((w) => w.session).map((w) => w.session.id));
  const planned = status
    .filter((w) => (PRIORITY[w.subtype] ?? 0) >= 3 && !w.skipped && (!raceDate || w.date < raceDate))
    .map((w) => ({ id: w.id, date: w.date, title: WORKOUT_TYPES[w.subtype], done: w.state === 'faite', missed: w.state === 'manquee' }));
  const from = addDays(today, -56);
  const free = sessions
    .filter((s) => s.sport === 'course' && !linked.has(s.id) && (PRIORITY[s.subtype] ?? 0) >= 3 && s.date >= from && s.date <= today && (!raceDate || s.date < raceDate))
    .map((s) => ({ id: `s-${s.id}`, date: s.date, title: WORKOUT_TYPES[s.subtype] || s.subtype, done: true, missed: false }));
  return [...free, ...planned].sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Dénivelé par kilomètre d'un tracé : [{ up, down }] (mètres), un élément par km entamé.
 * points : [lat, lon, ele, t, distM] ; la distance cumulée est recalculée si absente.
 */
export function elevationPerKm(points, distanceKm) {
  const pts = (points || []).filter((p) => p && Number.isFinite(p[2]));
  if (pts.length < 2) return null;
  let d = 0;
  const withD = pts.map((p, i) => {
    if (i) d = Number.isFinite(p[4]) && p[4] > 0 ? p[4] : d + haversine(pts[i - 1], p);
    return [p[2], d];
  });
  const total = withD[withD.length - 1][1] || 1;
  const n = Math.ceil((distanceKm || total / 1000) - 1e-9);
  const scale = distanceKm ? (distanceKm * 1000) / total : 1; // recale le tracé sur la distance officielle
  const out = Array.from({ length: n }, () => ({ up: 0, down: 0 }));
  for (let i = 1; i < withD.length; i++) {
    const k = Math.min(n - 1, Math.floor((((withD[i][1] + withD[i - 1][1]) / 2) * scale) / 1000));
    const de = withD[i][0] - withD[i - 1][0];
    if (de > 0) out[k].up += de; else out[k].down -= de;
  }
  return out.map((x) => ({ up: Math.round(x.up), down: Math.round(x.down) }));
}

/**
 * Plan de course : allure par kilomètre, départ prudent, accélération sur la fin.
 * Avec le dénivelé par km (elevationPerKm), l'allure suit le terrain : environ +3 % par
 * point de pente en montée, -1,5 % en descente, en gardant le temps visé au total.
 * Renvoie des lignes { km, pace (s/km), at (temps cumulé), note, up, down }.
 */
export function racePlan(distanceKm, targetSec, elevation = null) {
  if (!(distanceKm > 0) || !(targetSec > 0)) return [];
  const segs = [];
  for (let k = 1; k <= Math.ceil(distanceKm - 1e-9); k++) segs.push({ km: Math.min(k, distanceKm), len: Math.min(1, distanceKm - (k - 1)) });
  const terrain = (i) => {
    const e = elevation?.[i];
    if (!e) return 1;
    const len = segs[i].len * 1000;
    return Math.max(0.9, 1 + (0.03 * (e.up / len) * 100) - (0.015 * (e.down / len) * 100));
  };
  const weight = (i) => {
    const f = (i + 0.5) / segs.length;
    return (f < 0.4 ? 1.012 : f < 0.8 ? 1 : 0.98) * terrain(i);
  };
  const raw = segs.reduce((a, s, i) => a + s.len * weight(i), 0);
  const base = targetSec / raw;
  let at = 0;
  const accel = Math.floor(segs.length * 0.8);
  return segs.map((s, i) => {
    const p = base * weight(i);
    at += p * s.len;
    const e = elevation?.[i];
    let note = '';
    if (i === 0) note = 'Pars prudemment, ne suis pas la foule.';
    else if (e && e.up >= 15) note = `Côte : +${e.up} m. Garde l'effort, pas l'allure.`;
    else if (e && e.down >= 15) note = `Descente : -${e.down} m. Relâche et laisse rouler.`;
    else if (distanceKm > 10 && Math.round(s.km) % 5 === 0 && i < segs.length - 1) note = 'Ravito : quelques gorgées.';
    else if (i === accel) note = 'Si tout va bien, accélère.';
    else if (i === segs.length - 1) note = 'Tout ce qui reste !';
    return { km: Math.round(s.km * 10) / 10, pace: Math.round(p), at: Math.round(at), note, label: formatPace(p), up: e?.up || 0, down: e?.down || 0 };
  });
}
