// Cuisine : banque de recettes (importée de « Mon chef perso »), propositions du jour selon l'entraînement,
// assiette modifiable (aliments en plus ou en moins, dessert) et liste de courses.
// Calories, protéines et prix : estimations (prix moyens supermarché), pas des relevés.
import RECIPES_RAW from '../data/recettes.json';
import PRODUCTS_RAW from '../data/produits.json';
import { addDays } from './dates.js';

export const CATS = {
  pdj: { label: 'Petit-déj', short: 'Matin' },
  lunch: { label: 'Lunchbox & batch', short: 'Midi' },
  batch: { label: 'Batch de la semaine', short: 'Batch' },
  diner: { label: 'Dîner rapide', short: 'Soir' },
  collation: { label: 'Collation', short: 'Collation' },
};

// Groupes d'aliments : couleur de la part d'assiette.
export const GROUPS = {
  fec: { label: 'Féculents', color: '#E8A23A' },
  prot: { label: 'Protéines', color: '#E0605A' },
  leg: { label: 'Légumes', color: '#4CAF6A' },
  fruit: { label: 'Fruits', color: '#E86FA0' },
  lait: { label: 'Laitiers', color: '#7AA7E0' },
  gras: { label: 'Bon gras', color: '#B08A5A' },
  cond: { label: 'Assaisonnement', color: '#9A9A9A' },
};

// Aliment → [visuel, groupe, kcal et protéines pour une portion ajoutée, portion].
const F = {
  'Ail': ['🧄', 'cond'], 'Amandes': ['🌰', 'gras', 120, 4, '20 g'], 'Avocats': ['🥑', 'gras', 160, 2, '½ avocat'],
  'Bananes': ['🍌', 'fruit', 100, 1, '1 banane'], 'Beurre de cacahuète': ['🥜', 'gras', 90, 4, '15 g'],
  'Brocolis surgelés': ['🥦', 'leg', 35, 3, '150 g'], 'Bœuf haché 5 %': ['🥩', 'prot', 190, 26, '150 g'],
  'Cacao en poudre': ['🍫', 'cond'], 'Carottes': ['🥕', 'leg', 30, 1, '1 carotte'], 'Citron': ['🍋', 'cond'], 'Citrons': ['🍋', 'cond'],
  'Concombre': ['🥒', 'leg', 15, 1, '½ concombre'], 'Courgettes': ['🥒', 'leg', 30, 2, '1 courgette'], 'Cumin': ['🧂', 'cond'],
  'Escalopes de dinde': ['🍗', 'prot', 160, 34, '150 g'], 'Filets de cabillaud surgelés': ['🐟', 'prot', 110, 24, '1 filet'],
  'Filets de poulet': ['🍗', 'prot', 165, 34, '150 g'], "Flocons d'avoine": ['🥣', 'fec', 150, 5, '40 g'],
  'Fromage blanc 0 %': ['🥛', 'lait', 90, 15, '200 g'], 'Fromage râpé': ['🧀', 'lait', 80, 6, '20 g'],
  'Fruits rouges surgelés': ['🍓', 'fruit', 40, 1, '80 g'], 'Galettes de riz': ['🍘', 'fec', 90, 2, '3 galettes'],
  'Haricots rouges': ['🫘', 'fec', 130, 8, '½ boîte'], "Huile d'olive": ['🫒', 'cond'], 'Jambon blanc': ['🥓', 'prot', 70, 11, '2 tranches'],
  'Lait de coco': ['🥥', 'cond'], 'Lait demi-écrémé': ['🥛', 'lait', 90, 6, '200 ml'], 'Maïs': ['🌽', 'fec', 80, 3, '½ boîte'],
  'Miel': ['🍯', 'cond'], 'Muesli': ['🥣', 'fec', 110, 3, '30 g'], 'Nouilles': ['🍜', 'fec', 280, 10, '80 g'], 'Oignons': ['🧅', 'cond'],
  'Pain complet': ['🍞', 'fec', 140, 6, '2 tranches'], 'Pain complet tranché': ['🍞', 'fec', 140, 6, '2 tranches'], 'Baguette': ['🥖', 'fec', 140, 5, '¼ baguette'],
  'Paprika': ['🌶️', 'cond'], 'Patates douces': ['🍠', 'fec', 170, 3, '200 g'], 'Pavés de saumon surgelés': ['🐟', 'prot', 230, 25, '1 pavé'],
  'Pesto': ['🌿', 'cond'], 'Pois chiches': ['🫘', 'fec', 140, 7, '½ boîte'], 'Poivrons': ['🫑', 'leg', 30, 1, '1 poivron'],
  'Pommes': ['🍎', 'fruit', 80, 0, '1 pomme'], 'Pommes de terre': ['🥔', 'fec', 160, 4, '200 g'],
  'Poêlée de légumes wok surgelée': ['🥬', 'leg', 60, 3, '200 g'], 'Pâtes complètes': ['🍝', 'fec', 280, 11, '80 g crues'], 'Pâtes': ['🍝', 'fec', 285, 10, '80 g crues'],
  'Riz basmati': ['🍚', 'fec', 280, 6, '80 g cru'], 'Salade verte': ['🥗', 'leg', 10, 1, '1 poignée'], 'Sauce soja': ['🧂', 'cond'],
  'Semoule': ['🍚', 'fec', 280, 10, '80 g crue'], 'Skyr nature': ['🥛', 'lait', 95, 16, '150 g'], 'Steaks hachés 5 %': ['🥩', 'prot', 160, 22, '1 steak'],
  'Thon au naturel': ['🐟', 'prot', 110, 25, '1 boîte'], 'Tomates cerises': ['🍅', 'leg', 20, 1, '100 g'], 'Tomates': ['🍅', 'leg', 20, 1, '1 tomate'],
  'Tomates concassées': ['🥫', 'leg', 40, 2, '½ boîte'], 'Tortillas de blé': ['🌯', 'fec', 140, 4, '1 tortilla'], 'Yaourt grec': ['🥛', 'lait', 140, 6, '1 pot'],
  'Épices chili': ['🌶️', 'cond'], 'Épices curry': ['🧂', 'cond'], 'Épices tikka': ['🧂', 'cond'], 'Œufs': ['🥚', 'prot', 140, 12, '2 œufs'],
  'Beurre': ['🧈', 'cond'], 'Blanc de dinde en tranches': ['🍗', 'prot', 60, 12, '2 tranches'], 'Champignons': ['🍄', 'leg', 20, 3, '100 g'],
  'Chocolat noir': ['🍫', 'gras', 110, 2, '2 carrés'], 'Clémentines': ['🍊', 'fruit', 70, 1, '2 clémentines'], 'Crème fraîche légère': ['🥛', 'cond'],
  'Emmental en tranches': ['🧀', 'lait', 75, 6, '1 tranche'], 'Feta': ['🧀', 'lait', 100, 6, '40 g'], 'Haricots verts surgelés': ['🫛', 'leg', 35, 2, '150 g'],
  'Herbes de Provence': ['🌿', 'cond'], 'Kiwis': ['🥝', 'fruit', 50, 1, '1 kiwi'], 'Lardons allumettes': ['🥓', 'prot', 150, 8, '50 g'],
  'Lentilles': ['🫘', 'fec', 230, 16, '70 g crues'], 'Mayonnaise': ['🫙', 'cond'], 'Moutarde': ['🫙', 'cond'], 'Mozzarella': ['🧀', 'lait', 160, 11, '½ boule'],
  'Petits pois surgelés': ['🫛', 'leg', 80, 5, '100 g'], "Sardines à l'huile": ['🐟', 'prot', 200, 20, '1 boîte'], 'Sauce tomate basilic': ['🥫', 'cond'],
  'Sel & poivre': ['🧂', 'cond'], 'Vinaigre': ['🫙', 'cond'], 'Yaourts nature': ['🥛', 'lait', 60, 5, '1 pot'], 'Épinards surgelés': ['🥬', 'leg', 30, 4, '150 g'],
};

export function food(name) {
  const f = F[name] || ['🍽️', 'cond'];
  return { name, emoji: f[0], group: f[1], kcal: f[2] || 0, prot: f[3] || 0, portion: f[4] || '' };
}

// Desserts simples, pour finir le repas.
export const DESSERTS = [
  { id: 'fruit', name: 'Un fruit de saison', emoji: '🍎', kcal: 80, prot: 0, need: ['Pommes'] },
  { id: 'clem', name: '2 clémentines', emoji: '🍊', kcal: 70, prot: 1, need: ['Clémentines'] },
  { id: 'kiwi', name: '2 kiwis', emoji: '🥝', kcal: 100, prot: 2, need: ['Kiwis'] },
  { id: 'yaourt_miel', name: 'Yaourt nature & miel', emoji: '🍯', kcal: 110, prot: 5, need: ['Yaourts nature', 'Miel'] },
  { id: 'fb_fruits', name: 'Fromage blanc & fruits rouges', emoji: '🍓', kcal: 130, prot: 15, need: ['Fromage blanc 0 %', 'Fruits rouges surgelés'] },
  { id: 'skyr_choco', name: 'Skyr & copeaux de chocolat', emoji: '🍫', kcal: 150, prot: 16, need: ['Skyr nature', 'Chocolat noir'] },
  { id: 'chocolat', name: '2 carrés de chocolat noir', emoji: '🍫', kcal: 110, prot: 2, need: ['Chocolat noir'] },
  { id: 'banane_cacahuete', name: 'Banane & beurre de cacahuète', emoji: '🍌', kcal: 190, prot: 5, need: ['Bananes', 'Beurre de cacahuète'] },
  { id: 'compote', name: 'Pomme cuite à la cannelle', emoji: '🥧', kcal: 90, prot: 0, need: ['Pommes'] },
];

export const RECIPES = RECIPES_RAW.map((r) => ({
  ...r,
  ing: r.ing.map(([name, qty, unit, rayon, price]) => ({ name, qty, unit, rayon, price })),
}));
export const PRODUCTS = PRODUCTS_RAW.map(([name, rayon, format, price]) => ({ name, rayon, format, price }));
export const RAYONS = ['Fruits & légumes', 'Viandes & poissons', 'Œufs & laitiers', 'Boulangerie', 'Épicerie', 'Placard', 'Surgelés'];
const byId = new Map(RECIPES.map((r) => [r.id, r]));
export const recipe = (id) => byId.get(id) || null;

const CARB = new Set(['Pâtes complètes', 'Riz basmati', 'Semoule', 'Patates douces', 'Nouilles', 'Pommes de terre', 'Tortillas de blé', "Flocons d'avoine", 'Pain complet']);
export const carbRich = (r) => r.ing.some((i) => CARB.has(i.name));

// ---------- Besoins du jour selon l'entraînement ----------

// Niveau d'un jour à partir de ses séances (prévues ou faites).
export function dayLevel(items = []) {
  const real = items.filter((x) => x.state !== 'sautee');
  if (!real.length) return 'repos';
  let load = 0;
  let hard = false;
  for (const it of real) {
    const d = Number(it.session?.duration_min ?? it.duration) || 0;
    const e = Number(it.session?.effort ?? it.effort) || 5;
    load += d * e;
    if (it.isQuality || it.isRace || it.isMatch || (it.isLong && d >= 75) || e >= 8) hard = true;
  }
  if (hard || load >= 450) return 'dur';
  if (load < 200) return 'leger';
  return 'modere';
}

// Part de l'assiette (déjeuner et dîner) : d'après « l'assiette de l'athlète » (comité olympique américain et université du Colorado).
export const LEVELS = {
  repos: { label: 'Jour de repos', plate: { leg: 0.5, prot: 0.25, fec: 0.25 }, tip: 'Moitié légumes, un quart protéines, un quart féculents.', kcal: 0.9 },
  leger: { label: 'Journée légère', plate: { leg: 0.5, prot: 0.25, fec: 0.25 }, tip: 'Comme un jour normal : beaucoup de légumes, des protéines à chaque repas.', kcal: 1 },
  modere: { label: 'Journée d\'entraînement', plate: { leg: 0.34, prot: 0.33, fec: 0.33 }, tip: 'Un tiers de chaque : légumes, protéines, féculents.', kcal: 1.1 },
  dur: { label: 'Grosse journée', plate: { fec: 0.5, prot: 0.25, leg: 0.25 }, tip: 'Moitié féculents pour recharger, un quart protéines, un quart légumes.', kcal: 1.25 },
};

// Contexte d'un jour : niveau, lendemain, heure de la séance (pour la collation).
export function dayContext(days, date) {
  const i = days.findIndex((d) => d.date === date);
  const d = days[i] || { items: [] };
  const next = days[i + 1];
  const level = dayLevel(d.items);
  const tomorrow = next ? dayLevel(next.items) : 'repos';
  const tomorrowBig = next?.items?.some((x) => x.isRace || x.isMatch || (x.isLong && (x.duration || 0) >= 90)) || false;
  const time = d.items.find((x) => x.time)?.time || null;
  const hour = time ? Number(time.slice(0, 2)) : null;
  return { date, level, tomorrow, tomorrowBig, hour, items: d.items };
}

// ---------- Propositions ----------

// Tirage stable par date : la même proposition reste tant qu'on ne la change pas.
function seed(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
function pick(list, key, avoid = []) {
  const pool = list.filter((r) => !avoid.includes(r.id));
  const from = pool.length ? pool : list;
  return from[seed(key) % from.length];
}

export const MEALS = [
  { key: 'pdj', label: 'Petit-déj' },
  { key: 'midi', label: 'Déjeuner' },
  { key: 'collation', label: 'Collation' },
  { key: 'soir', label: 'Dîner' },
];

// Liste des recettes qui conviennent à un repas, selon le jour.
export function candidates(meal, ctx) {
  const all = RECIPES;
  if (meal === 'pdj') {
    const list = all.filter((r) => r.cat === 'pdj');
    return ctx.level === 'dur' ? list.filter(carbRich) : list;
  }
  if (meal === 'collation') {
    const list = all.filter((r) => r.cat === 'collation');
    if (ctx.level === 'dur' || ctx.level === 'modere') {
      const tagged = list.filter((r) => r.tags.some((t) => /avant sport|récup/i.test(t)));
      return tagged.length ? tagged : list;
    }
    return list.filter((r) => !r.tags.some((t) => /récup/i.test(t)));
  }
  const list = all.filter((r) => (meal === 'midi' ? ['lunch', 'diner'] : ['diner']).includes(r.cat));
  if (ctx.level === 'dur' || (meal === 'soir' && (ctx.tomorrow === 'dur' || ctx.tomorrowBig))) return list.filter(carbRich);
  if (ctx.level === 'repos') return list.filter((r) => r.kcal <= 700);
  return list;
}

// Collation : avant la séance si elle est l'après-midi ou le soir, sinon récup ou classique.
function collationKey(ctx) {
  if (ctx.level === 'repos' || ctx.level === 'leger') return 'normal';
  return ctx.hour != null && ctx.hour >= 14 ? 'avant' : 'apres';
}

/**
 * Menu d'un jour : recettes proposées, puis ce que tu as changé (autre recette, aliments en moins ou en plus, dessert).
 * day : { meals: { pdj: { recipe, removed: [], added: [], dessert } }, batch } (enregistré par jour).
 */
export function dayMenu(ctx, saved = {}, batchId = null) {
  const out = [];
  const used = [];
  for (const m of MEALS) {
    const s = saved.meals?.[m.key] || {};
    let r = s.recipe ? recipe(s.recipe) : null;
    if (!r && m.key === 'midi' && batchId && recipe(batchId)) r = recipe(batchId);
    if (!r) {
      const list = candidates(m.key, ctx);
      const ck = m.key === 'collation' ? collationKey(ctx) : '';
      const pref = m.key === 'collation' && ck !== 'normal' ? list.filter((x) => x.tags.some((t) => (ck === 'avant' ? /avant/i : /récup/i).test(t))) : [];
      r = pick(pref.length ? pref : list, `${ctx.date}-${m.key}-${s.shuffle || 0}`, used);
    }
    used.push(r.id);
    out.push({ meal: m.key, label: m.label, ...plate(r, s), why: whyMeal(m.key, r, ctx) });
  }
  return out;
}

// L'assiette : ingrédients de la recette moins ceux retirés, plus ceux ajoutés, et le dessert.
export function plate(r, s = {}) {
  const removed = new Set(s.removed || []);
  const base = r.ing.map((i) => ({ ...i, ...food(i.name), off: removed.has(i.name) }));
  const added = (s.added || []).map((name) => ({ ...food(name), added: true }));
  const dessert = s.dessert ? DESSERTS.find((d) => d.id === s.dessert) || null : null;
  const per = r.portions || 1;
  // Retirer un aliment enlève une part estimée de ses calories (pour une portion), ajouter en ajoute une.
  const minus = base.filter((i) => i.off && i.kcal).reduce((a, i) => a + i.kcal * 0.8, 0);
  const minusP = base.filter((i) => i.off && i.prot).reduce((a, i) => a + i.prot * 0.8, 0);
  const plus = added.reduce((a, i) => a + i.kcal, 0) + (dessert?.kcal || 0);
  const plusP = added.reduce((a, i) => a + i.prot, 0) + (dessert?.prot || 0);
  return {
    recipe: r, items: [...base, ...added], dessert,
    kcal: Math.max(0, Math.round((r.kcal - minus + plus) / 10) * 10),
    prot: Math.max(0, Math.round(r.prot - minusP + plusP)),
    portions: per,
    changed: Boolean(removed.size || added.length || dessert || s.recipe),
  };
}

function whyMeal(meal, r, ctx) {
  if (meal === 'collation') {
    if (r.tags.some((t) => /avant/i.test(t))) return 'Une heure avant ta séance : de quoi tenir sans te charger.';
    if (r.tags.some((t) => /récup/i.test(t))) return 'Dans l\'heure après l\'effort : sucres et protéines pour récupérer.';
    return 'Pour tenir jusqu\'au repas suivant.';
  }
  if (meal === 'soir' && (ctx.tomorrowBig || ctx.tomorrow === 'dur') && carbRich(r)) return 'Grosse séance demain : on recharge en féculents ce soir.';
  if (ctx.level === 'dur' && carbRich(r)) return 'Grosse journée : des féculents pour l\'énergie.';
  if (ctx.level === 'repos') return 'Jour de repos : plus léger, toujours des protéines.';
  return null;
}

export function dayTotals(menu) {
  return { kcal: menu.reduce((a, m) => a + m.kcal, 0), prot: menu.reduce((a, m) => a + m.prot, 0) };
}

// Objectif indicatif : environ 1,6 g de protéines par kg pour un sportif, calories selon le jour.
export function dayTargets(level, weightKg) {
  const w = Number(weightKg) || 70;
  const base = w * 33;
  return { kcal: Math.round((base * LEVELS[level].kcal) / 50) * 50, prot: Math.round(w * 1.6) };
}

// ---------- Liste de courses ----------

const PIECE = new Set(['pièce', 'tranche', 'gousse', 'boîte', 'poignée']);
function fmtQty(q, unit) {
  // En magasin : on arrondit à l'unité au-dessus (2 gousses, pas 1,7), et à 10 g près.
  const n = PIECE.has(unit) ? Math.ceil(q - 0.05) : unit === 'g' || unit === 'ml' ? Math.max(10, Math.round(q / 10) * 10) : Math.round(q * 10) / 10;
  const v = String(n).replace('.', ',');
  if (unit === 'g' && n >= 1000) return `${String(Math.round(n / 100) / 10).replace('.', ',')} kg`;
  if (unit === 'ml' && n >= 1000) return `${String(Math.round(n / 100) / 10).replace('.', ',')} L`;
  if (PIECE.has(unit)) return `${v} ${unit}${n > 1 && !unit.endsWith('s') ? 's' : ''}`;
  return `${v} ${unit}`;
}
const PRODUCT_BY_NAME = new Map(PRODUCTS.map((p) => [p.name, p]));
const ALIAS = { 'Pain complet': 'Pain complet tranché', Citron: 'Citrons' };

/**
 * Liste à partir de menus (par jour) et de recettes choisies, moins ce qu'on a déjà.
 * menus : [{ items, recipe, portions }] ; extra : [{ name, rayon, qty? }] ajoutés à la main ; pantry : noms qu'on a déjà.
 */
export function shoppingList({ menus = [], recipes = [], extra = [], pantry = [] }) {
  const have = new Set(pantry);
  const map = new Map();
  const add = (name, rayon, qty, unit, price, from) => {
    if (have.has(name)) return;
    const cur = map.get(name) || { name, rayon, units: {}, price: 0, from: new Set() };
    cur.units[unit] = (cur.units[unit] || 0) + (qty || 0);
    cur.price += price || 0;
    if (from) cur.from.add(from);
    map.set(name, cur);
  };
  // Un repas du menu : une portion de la recette (sauf les aliments retirés) et les ajouts.
  for (const m of menus) {
    const per = m.recipe.portions || 1;
    for (const it of m.items) {
      if (it.off) continue;
      if (it.added) {
        const p = PRODUCT_BY_NAME.get(it.name);
        add(it.name, p?.rayon || 'Épicerie', 1, 'portion', 0, m.recipe.name);
      } else add(it.name, it.rayon, it.qty / per, it.unit, it.price / per, m.recipe.name);
    }
    for (const n of m.dessert?.need || []) {
      const p = PRODUCT_BY_NAME.get(n);
      add(n, p?.rayon || 'Épicerie', 1, 'portion', 0, 'Dessert');
    }
  }
  // Une recette entière (batch, lunchbox).
  for (const id of recipes) {
    const r = recipe(id);
    if (!r) continue;
    for (const i of r.ing) add(i.name, i.rayon, i.qty, i.unit, i.price, r.name);
  }
  for (const e of extra) add(e.name, e.rayon, e.qty || 1, e.unit || 'portion', e.price || 0, null);
  const items = [...map.values()].map((x) => {
    const p = PRODUCT_BY_NAME.get(x.name) || PRODUCT_BY_NAME.get(ALIAS[x.name]);
    const parts = Object.entries(x.units).map(([u, q]) => (u === 'portion' ? (q > 1 ? `${q} portions` : '1 portion') : fmtQty(q, u)));
    const onlyPortion = Object.keys(x.units).every((u) => u === 'portion');
    return {
      key: x.name, name: x.name, rayon: x.rayon, emoji: food(x.name).emoji,
      qty: onlyPortion && x.units.portion <= 1 ? '' : parts.join(' + '),
      format: p ? `${p.format} · ${p.price.toFixed(2).replace('.', ',')} €` : '',
      price: x.price || (onlyPortion && p ? p.price : 0),
      from: [...x.from],
    };
  });
  const rank = (r) => { const i = RAYONS.indexOf(r); return i < 0 ? 99 : i; };
  items.sort((a, b) => rank(a.rayon) - rank(b.rayon) || a.name.localeCompare(b.name, 'fr'));
  return items;
}

export function groupByRayon(items) {
  const out = [];
  for (const it of items) {
    let g = out.find((x) => x.rayon === it.rayon);
    if (!g) { g = { rayon: it.rayon, items: [] }; out.push(g); }
    g.items.push(it);
  }
  return out;
}

export function listText(items, checked = {}) {
  return groupByRayon(items.filter((i) => !checked[i.key]))
    .map((g) => `${g.rayon}\n${g.items.map((i) => `- ${i.name}${i.qty ? ` (${i.qty})` : ''}`).join('\n')}`)
    .join('\n\n');
}

// Jours de la liste : à partir d'aujourd'hui, n jours.
export function nextDates(from, n) {
  return Array.from({ length: n }, (_, i) => addDays(from, i));
}

// Batch de la semaine : 5 midis, une recette pour toute la semaine.
export const BATCHES = RECIPES.filter((r) => r.cat === 'batch');

export function searchRecipes(q, cat = null) {
  const s = (q || '').trim().toLowerCase();
  return RECIPES.filter((r) => (!cat || r.cat === cat) && (!s || r.name.toLowerCase().includes(s) || r.ing.some((i) => i.name.toLowerCase().includes(s))));
}
