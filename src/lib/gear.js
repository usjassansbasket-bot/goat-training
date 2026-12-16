// Matos : chaussures (usure), tenues (selon la météo) et parcours (boucles favorites).
// Tout est rangé dans un seul enregistrement « gear » de la collection settings.

export const EMPTY_GEAR = { id: 'gear', shoes: [], clothes: [], routes: [] };

// ---------- Chaussures ----------

export const SHOE_USES = {
  quotidien: 'Footings',
  rapide: 'Fractionné et courses',
  long: 'Sorties longues',
  trail: 'Trail et chemins',
};
export const SHOE_ICONS = { quotidien: '👟', rapide: '⚡', long: '🛣️', trail: '⛰️' };

// Séance → usage de chaussure le plus adapté.
const USE_FOR = { footing: 'quotidien', fractionne: 'rapide', seuil: 'rapide', cotes: 'trail', competition: 'rapide', sortie_longue: 'long' };

export function shoeKm(shoe, sessions) {
  const run = sessions.filter((s) => s.shoe_id === shoe.id).reduce((a, s) => a + (Number(s.distance_km) || 0), 0);
  return Math.round(((Number(shoe.start_km) || 0) + run) * 10) / 10;
}

export function shoeWear(shoe, sessions) {
  const km = shoeKm(shoe, sessions);
  const limit = Number(shoe.limit_km) || 700;
  const ratio = km / limit;
  const status = ratio >= 1 ? 'a_changer' : ratio >= 0.8 ? 'bientot' : 'ok';
  return { km, limit, ratio, status, left: Math.max(0, Math.round(limit - km)) };
}

export const WEAR_COLORS = { ok: '#2fbf71', bientot: '#f2c14e', a_changer: '#ff4d5e' };
export const WEAR_LABELS = { ok: 'En forme', bientot: 'À changer bientôt', a_changer: 'À la retraite' };

// Chaussure proposée pour une séance : une paire active faite pour ça, la moins usée ; sinon la moins usée.
export function suggestShoe(shoes, sessions, subtype) {
  const active = shoes.filter((s) => !s.retired);
  if (!active.length) return null;
  const use = USE_FOR[subtype] || 'quotidien';
  const fit = active.filter((s) => (s.uses || []).includes(use));
  const pool = fit.length ? fit : active;
  return [...pool].sort((a, b) => shoeWear(a, sessions).ratio - shoeWear(b, sessions).ratio)[0];
}

// Coût au kilomètre, si le prix est connu.
export function costPerKm(shoe, sessions) {
  const km = shoeKm(shoe, sessions);
  return shoe.price && km > 0 ? Math.round((shoe.price / km) * 100) / 100 : null;
}

// ---------- Tenues ----------

export const LAYERS = {
  haut: 'Haut',
  bas: 'Bas',
  chaud: 'Couche chaude',
  vent: 'Coupe-vent ou pluie',
  tete: 'Tête',
  mains: 'Mains',
};

// Ressenti en courant : on a vite chaud, on s'habille pour ~8 °C de plus (10 en séance intense).
export function runFeel(temp, { intense = false, wind = false } = {}) {
  return temp + (intense ? 10 : 8) - (wind ? 4 : 0);
}

// Conseil générique quand l'armoire est vide.
export function genericOutfit(temp, { rain = false, wind = false, intense = false } = {}) {
  const f = runFeel(temp, { intense, wind });
  const out = [];
  out.push(f >= 14 ? 'T-shirt' : f >= 6 ? 'Manches longues' : 'Manches longues techniques');
  out.push(f >= 12 ? 'Short' : f >= 4 ? 'Corsaire ou collant' : 'Collant chaud');
  if (f < 4) out.push('Couche chaude fine');
  if (rain || wind) out.push(rain ? 'Veste de pluie légère' : 'Coupe-vent fin');
  // Les extrémités ne se réchauffent pas en courant : on regarde la vraie température.
  if (temp <= 4) out.push('Bonnet ou bandeau');
  if (temp <= 5) out.push('Gants');
  if (f >= 22) out.push('Casquette, et de quoi boire');
  return out;
}

// Tenue tirée de l'armoire : pour chaque couche, la pièce dont la plage de température contient le ressenti.
export function outfitFor(clothes, temp, { rain = false, wind = false, intense = false } = {}) {
  const f = runFeel(temp, { intense, wind });
  const pick = [];
  for (const layer of Object.keys(LAYERS)) {
    const items = clothes.filter((c) => c.layer === layer);
    if (!items.length) continue;
    if (layer === 'vent' && !rain && !wind) continue;
    const fits = items.filter((c) => (c.min ?? -30) <= f && f <= (c.max ?? 45));
    if (!fits.length) continue;
    // La plus « juste » : plage la plus étroite.
    fits.sort((a, b) => ((a.max ?? 45) - (a.min ?? -30)) - ((b.max ?? 45) - (b.min ?? -30)));
    pick.push(fits[0]);
  }
  return pick;
}

// ---------- Parcours ----------

export const SURFACES = { route: 'Route', chemin: 'Chemin', piste: 'Piste', mixte: 'Mixte' };

// Parcours proposé pour une distance visée : nombre de tours le plus proche.
export function suggestRoute(routes, targetKm) {
  let best = null;
  for (const r of routes) {
    const d = Number(r.distance_km);
    if (!(d > 0) || !(targetKm > 0)) continue;
    const laps = Math.max(1, Math.round(targetKm / d));
    const err = Math.abs(laps * d - targetKm) / targetKm + (r.favorite ? -0.03 : 0);
    if (!best || err < best.err) best = { route: r, laps, km: Math.round(laps * d * 10) / 10, err };
  }
  return best && best.err < 0.35 ? best : null;
}

// Meilleure allure sur un parcours (record du segment).
export function routeRecord(route, sessions) {
  const runs = sessions.filter((s) => s.route_id === route.id && s.distance_km > 0 && s.duration_min > 0);
  if (!runs.length) return null;
  const pace = (s) => (s.duration_min * 60) / s.distance_km;
  const best = runs.reduce((a, b) => (pace(b) < pace(a) ? b : a));
  return { session: best, pace: pace(best), count: runs.length };
}

// Réduit une trace à au plus n points (garde le premier et le dernier).
export function simplify(points, n = 300) {
  if (!points || points.length <= n) return points || [];
  const step = (points.length - 1) / (n - 1);
  return Array.from({ length: n }, (_, i) => points[Math.round(i * step)]);
}

// Projection simple (équirectangulaire) de plusieurs traces dans un même cadre.
export function project(traces, width, height, pad = 10) {
  const all = traces.flat().filter((p) => p && Number.isFinite(p[0]) && Number.isFinite(p[1]));
  if (!all.length) return traces.map(() => []);
  const lat0 = all.reduce((a, p) => a + p[0], 0) / all.length;
  const kx = Math.cos((lat0 * Math.PI) / 180);
  const xs = all.map((p) => p[1] * kx);
  const ys = all.map((p) => p[0]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const s = Math.min((width - 2 * pad) / (maxX - minX || 1e-9), (height - 2 * pad) / (maxY - minY || 1e-9));
  const ox = (width - (maxX - minX) * s) / 2;
  const oy = (height - (maxY - minY) * s) / 2;
  return traces.map((t) => (t || []).map((p) => [ox + (p[1] * kx - minX) * s, height - (oy + (p[0] - minY) * s)]));
}
