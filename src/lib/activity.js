// Analyse détaillée d'une sortie à partir de ses données brutes (Strava, fichier de montre) :
// allure au km, zones cardio, meilleurs efforts, dérive cardiaque, effort estimé depuis le cœur.
// Un « flux » (stream) = tableaux alignés : t (s depuis le départ), d (m cumulés), hr (bpm), alt (m).

const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const valid = (x) => Number.isFinite(x) && x > 0;

// ---------- Fréquence cardiaque ----------

export const DEFAULT_HR = { max: 190, rest: 60 };

// FC max : réglée par l'utilisateur, sinon la plus haute vue sur ses sorties (si plausible), sinon 190.
export function hrSettings(prefs = {}, sessions = []) {
  const seen = sessions.map((s) => Number(s.max_hr)).filter((x) => x >= 150 && x <= 225);
  const auto = seen.length ? Math.max(...seen) : null;
  return {
    max: Number(prefs.hr?.max) || auto || DEFAULT_HR.max,
    rest: Number(prefs.hr?.rest) || DEFAULT_HR.rest,
    auto,
  };
}

// Part de la réserve cardiaque (Karvonen) : 0 = repos, 1 = max.
export const hrr = (bpm, hr) => (bpm - hr.rest) / Math.max(1, hr.max - hr.rest);

// Zones sur la réserve cardiaque : Z1 récup < 60 %, Z2 endurance < 70 %, Z3 tempo < 80 %, Z4 seuil < 90 %, Z5 au-delà.
export const ZONES = [
  { key: 1, label: 'Récup', upTo: 0.6, color: '#8fa3b8' },
  { key: 2, label: 'Endurance', upTo: 0.7, color: '#2fbf71' },
  { key: 3, label: 'Tempo', upTo: 0.8, color: '#f2c14e' },
  { key: 4, label: 'Seuil', upTo: 0.9, color: '#ff8a3d' },
  { key: 5, label: 'VMA', upTo: Infinity, color: '#ff4d5e' },
];
const zoneOf = (bpm, hr) => {
  const r = hrr(bpm, hr);
  return ZONES.find((z) => r < z.upTo).key;
};

// Secondes passées dans chaque zone.
export function hrZones(stream, hr) {
  const out = [0, 0, 0, 0, 0];
  const { t, hr: h } = stream;
  if (!h) return null;
  for (let i = 1; i < t.length; i++) {
    const dt = t[i] - t[i - 1];
    if (!(dt > 0 && dt <= 30) || !valid(h[i])) continue; // pauses ignorées
    out[zoneOf(h[i], hr) - 1] += dt;
  }
  return out.some((x) => x > 0) ? out : null;
}

// Effort ressenti (1-10) estimé depuis la FC moyenne : sert quand l'utilisateur n'a rien noté.
export function effortFromHr(avgHr, hr) {
  if (!valid(avgHr)) return null;
  const r = hrr(avgHr, hr);
  const steps = [[0.55, 2], [0.65, 3], [0.72, 4], [0.78, 5], [0.83, 6], [0.87, 7], [0.91, 8], [0.95, 9]];
  for (const [upTo, rpe] of steps) if (r < upTo) return rpe;
  return 10;
}

// TRIMP de Banister : charge cardio de la sortie (durée × intensité pondérée).
export function trimp(stream, hr, sex = 'homme') {
  const { t, hr: h } = stream;
  if (!h) return null;
  const k = sex === 'femme' ? 1.67 : 1.92;
  let sum = 0;
  for (let i = 1; i < t.length; i++) {
    const dt = t[i] - t[i - 1];
    if (!(dt > 0 && dt <= 30) || !valid(h[i])) continue;
    const r = Math.max(0, Math.min(1, hrr(h[i], hr)));
    sum += (dt / 60) * r * 0.64 * Math.exp(k * r);
  }
  return Math.round(sum);
}

// ---------- Allure ----------

// Passages à chaque kilomètre : temps du km, allure, FC moyenne et dénivelé du km.
export function kmSplits(stream) {
  const { t, d, hr, alt } = stream;
  const out = [];
  let startI = 0;
  let next = 1000;
  const at = (i, target) => {
    const k = d[i] === d[i - 1] ? 0 : (target - d[i - 1]) / (d[i] - d[i - 1]);
    return t[i - 1] + (t[i] - t[i - 1]) * k;
  };
  let startT = t[0];
  for (let i = 1; i < d.length; i++) {
    while (d[i] >= next) {
      const endT = at(i, next);
      const seg = (a) => (a ? a.slice(startI, i + 1).filter(valid) : []);
      const hrs = seg(hr);
      const alts = alt ? alt.slice(startI, i + 1).filter(Number.isFinite) : [];
      out.push({
        km: out.length + 1,
        sec: Math.round(endT - startT),
        hr: hrs.length ? Math.round(avg(hrs)) : null,
        elev: alts.length > 1 ? Math.round(alts[alts.length - 1] - alts[0]) : null,
      });
      startT = endT;
      startI = i;
      next += 1000;
    }
  }
  // Dernier bout (s'il fait au moins 300 m) : allure ramenée au km.
  const rest = d[d.length - 1] - (next - 1000);
  if (rest >= 300) out.push({ km: out.length + 1, sec: Math.round(((t[t.length - 1] - startT) * 1000) / rest), partial: Math.round(rest), hr: null, elev: null });
  return out;
}

export const BEST_DISTANCES = [
  { key: '1k', m: 1000, label: '1 km' },
  { key: '5k', m: 5000, label: '5 km' },
  { key: '10k', m: 10000, label: '10 km' },
  { key: 'semi', m: 21097, label: 'Semi' },
  { key: 'marathon', m: 42195, label: 'Marathon' },
];

// Meilleurs efforts : le plus rapide 1 km, 5 km, 10 km… à l'intérieur de la sortie (fenêtre glissante).
export function bestEfforts(stream) {
  const { t, d, hr } = stream;
  const total = d[d.length - 1] || 0;
  const out = [];
  for (const b of BEST_DISTANCES) {
    if (total < b.m) break;
    let best = null;
    let j = 0;
    for (let i = 0; i < d.length; i++) {
      while (j < d.length && d[j] - d[i] < b.m) j++;
      if (j >= d.length) break;
      // interpolation pour viser exactement la distance
      const over = d[j] - d[i] - b.m;
      const frac = d[j] === d[j - 1] ? 0 : over / (d[j] - d[j - 1]);
      const sec = t[j] - (t[j] - t[j - 1]) * frac - t[i];
      if (sec > 0 && (!best || sec < best.sec)) best = { i, j, sec };
    }
    if (best) {
      const hrs = hr ? hr.slice(best.i, best.j + 1).filter(valid) : [];
      out.push({ key: b.key, label: b.label, m: b.m, sec: Math.round(best.sec), hr: hrs.length ? Math.round(avg(hrs)) : null });
    }
  }
  return out;
}

// Dérive cardiaque (découplage) : l'allure par battement baisse-t-elle entre la 1re et la 2e moitié ?
// Moins de 5 % : endurance solide. Plus de 10 % : fatigue, chaleur ou sortie trop rapide.
export function decoupling(stream) {
  const { t, d, hr } = stream;
  if (!hr || t.length < 20) return null;
  const T = t[t.length - 1];
  if (T < 20 * 60) return null;
  const mid = t.findIndex((x) => x >= T / 2);
  const ratio = (a, b) => {
    const hrs = hr.slice(a, b).filter(valid);
    const dist = d[b - 1] - d[a];
    const time = t[b - 1] - t[a];
    return hrs.length && time > 0 ? dist / time / avg(hrs) : null;
  };
  const r1 = ratio(0, mid);
  const r2 = ratio(mid, t.length);
  if (!r1 || !r2) return null;
  return Math.round(((r1 - r2) / r1) * 1000) / 10;
}

// ---------- Ensemble ----------

// Garde au plus n points pour l'affichage (courbes), en gardant le premier et le dernier.
export function downsample(stream, n = 400) {
  const len = stream.t.length;
  if (len <= n) return stream;
  const step = (len - 1) / (n - 1);
  const idx = Array.from({ length: n }, (_, i) => Math.round(i * step));
  const pick = (a) => (a ? idx.map((i) => a[i]) : null);
  return { t: pick(stream.t), d: pick(stream.d), hr: pick(stream.hr), alt: pick(stream.alt) };
}

// Nettoie un flux : tableaux de même longueur, temps croissant, distances non décroissantes.
export function cleanStream(s) {
  if (!s?.t?.length || !s?.d?.length) return null;
  const n = Math.min(s.t.length, s.d.length);
  const t = [], d = [], hr = [], alt = [];
  let lastD = 0;
  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(s.t[i]) || (t.length && s.t[i] <= t[t.length - 1])) continue;
    lastD = Math.max(lastD, Number.isFinite(s.d[i]) ? s.d[i] : lastD);
    t.push(s.t[i]);
    d.push(lastD);
    hr.push(s.hr?.[i] ?? null);
    alt.push(s.alt?.[i] ?? null);
  }
  if (t.length < 2) return null;
  return { t, d, hr: hr.some(valid) ? hr : null, alt: alt.some(Number.isFinite) ? alt : null };
}

/**
 * Tout ce qu'on tire d'une sortie. Renvoie de quoi enrichir la séance :
 * { analysis: { splits, zones, best, decoupling, trimp }, avg_hr, max_hr, effort_hr, stream (allégé) }
 */
export function analyzeStream(raw, hr = DEFAULT_HR, { sex, isRun = true } = {}) {
  const s = cleanStream(raw);
  if (!s) return null;
  const hrs = s.hr ? s.hr.filter(valid) : [];
  const avgHr = hrs.length ? Math.round(avg(hrs)) : null;
  return {
    analysis: {
      splits: isRun ? kmSplits(s) : [],
      zones: hrZones(s, hr),
      best: isRun ? bestEfforts(s) : [],
      decoupling: isRun ? decoupling(s) : null,
      trimp: trimp(s, hr, sex),
    },
    avg_hr: avgHr,
    max_hr: hrs.length ? Math.max(...hrs) : null,
    effort_hr: effortFromHr(avgHr, hr),
    stream: downsample(s),
  };
}

// Phrases simples pour l'écran de la sortie.
export function insights(session, hr = DEFAULT_HR) {
  const a = session.analysis;
  if (!a) return [];
  const out = [];
  if (a.zones) {
    const total = a.zones.reduce((x, y) => x + y, 0);
    const easy = (a.zones[0] + a.zones[1]) / total;
    const hard = (a.zones[3] + a.zones[4]) / total;
    if (['footing', 'sortie_longue'].includes(session.subtype) && hard > 0.2) out.push({ tone: 'warn', text: `Footing un peu appuyé : ${Math.round(hard * 100)} % du temps au seuil ou au-dessus. Ralentis pour vraiment récupérer.` });
    else if (['footing', 'sortie_longue'].includes(session.subtype) && easy >= 0.75) out.push({ tone: 'good', text: `Bien géré : ${Math.round(easy * 100)} % du temps en endurance facile.` });
  }
  if (a.decoupling != null) {
    if (a.decoupling < 5) out.push({ tone: 'good', text: `Cœur stable du début à la fin (dérive ${a.decoupling.toString().replace('.', ',')} %) : bonne endurance.` });
    else if (a.decoupling > 10) out.push({ tone: 'warn', text: `Le cœur a dérivé de ${a.decoupling.toString().replace('.', ',')} % en 2e moitié : fatigue, chaleur ou départ trop rapide.` });
  }
  const sp = (a.splits || []).filter((x) => !x.partial);
  if (sp.length >= 4) {
    const half = Math.floor(sp.length / 2);
    const first = avg(sp.slice(0, half).map((x) => x.sec));
    const second = avg(sp.slice(half).map((x) => x.sec));
    if (second < first - 4) out.push({ tone: 'good', text: 'Négative split : 2e moitié plus rapide que la 1re. Belle gestion.' });
    else if (second > first + 15 && session.subtype !== 'fractionne') out.push({ tone: 'warn', text: 'Grosse baisse d\'allure en fin de sortie : pars un peu plus doucement la prochaine fois.' });
  }
  if (session.max_hr && hr && session.max_hr > hr.max) out.push({ tone: 'info', text: `FC max vue à ${session.max_hr} : au-dessus de ton réglage (${hr.max}). Mets-la à jour dans Moi → Réglages.` });
  return out;
}

// Champs à ajouter à une séance à partir de son flux brut.
export function detailFields(rawStream, hr, { sex, isRun = true } = {}) {
  const r = rawStream ? analyzeStream(rawStream, hr, { sex, isRun }) : null;
  if (!r) return {};
  return { analysis: r.analysis, stream: r.stream, avg_hr: r.avg_hr, max_hr: r.max_hr, effort_hr: r.effort_hr };
}
