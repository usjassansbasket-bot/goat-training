// Nutrition et hydratation pendant l'effort : jour de course et séances longues.
// Deux gammes : produits du commerce (gels, boisson en poudre) ou fait maison, petit prix, aussi efficace.

// Glucides (g) et prix indicatifs par unité.
export const FOODS = {
  gel: { key: 'gel', art: 'gel', gamme: 'commerce', name: 'Gel énergétique', carbs: 25, cost: 2, unit: 'gel', note: 'À prendre avec quelques gorgées d\'eau.' },
  gel_sel: { key: 'gel_sel', art: 'gel_sel', gamme: 'commerce', name: 'Gel avec sodium', carbs: 25, cost: 2.5, unit: 'gel', note: 'Pour la chaleur ou au-delà de 2 h.' },
  boisson: { key: 'boisson', art: 'bottle', gamme: 'commerce', name: 'Boisson d\'effort (poudre)', carbs: 30, cost: 1, unit: 'bidon de 500 ml', note: 'Apporte glucides et sel en même temps.' },
  pate: { key: 'pate', art: 'chew', gamme: 'commerce', name: 'Pâte de fruits d\'effort', carbs: 25, cost: 1.5, unit: 'pâte', note: 'Facile à mâcher, bien en trail.' },
  gel_maison: { key: 'gel_maison', art: 'flask', gamme: 'maison', name: 'Gel maison miel-citron', carbs: 30, cost: 0.4, unit: 'dose (petite flasque)', note: 'Recette ci-dessous.' },
  boisson_maison: { key: 'boisson_maison', art: 'bottle_maison', gamme: 'maison', name: 'Boisson maison', carbs: 30, cost: 0.2, unit: 'bidon de 500 ml', note: 'Recette ci-dessous.' },
  dattes: { key: 'dattes', art: 'dates', gamme: 'maison', name: 'Dattes', carbs: 30, cost: 0.5, unit: '2 dattes', note: 'Dénoyautées avant de partir.' },
  compote: { key: 'compote', art: 'pouch', gamme: 'maison', name: 'Compote à boire', carbs: 20, cost: 0.4, unit: 'gourde', note: 'Douce pour l\'estomac.' },
  banane: { key: 'banane', art: 'banana', gamme: 'maison', name: 'Banane', carbs: 25, cost: 0.25, unit: 'banane', note: 'Plutôt aux ravitos ou en début de sortie.' },
};

// Exemples de marques courantes (texte seulement), pour s'y retrouver en magasin.
export const BRAND_EXAMPLES = ['Maurten', 'SiS', 'Aptonia (Decathlon)', 'Overstims', 'Näak', 'Powerbar'];

export const RECIPES = [
  { id: 'gel_maison', name: 'Gel maison miel-citron (2 doses)', art: 'flask', ingredients: [['miel', '4 c. à s. de miel'], ['eau', '2 c. à s. d\'eau chaude'], ['citron', '½ citron'], ['sel', '1 pincée de sel']], items: ['4 c. à soupe de miel (ou sirop d\'érable)', '2 c. à soupe d\'eau chaude', 'Le jus d\'un demi-citron', '1 pincée de sel'], how: 'Mélange, verse dans une petite flasque souple. Environ 30 g de glucides par dose.' },
  { id: 'boisson_maison', name: 'Boisson d\'effort maison (500 ml)', art: 'bottle_maison', ingredients: [['eau', '500 ml d\'eau'], ['sucre', '30 g de sucre'], ['orange', '½ orange ou citron'], ['sel', '1 petite pincée de sel']], items: ['500 ml d\'eau', '30 g de sucre ou 3 c. à soupe de sirop', 'Le jus d\'un demi-citron ou d\'une orange', '1 petite pincée de sel (environ 0,5 g)'], how: 'Secoue bien. Environ 30 g de glucides et 200 mg de sodium par bidon.' },
];

// Les deux gammes : ce qu'on emporte, dans l'ordre de rotation.
const ROTATION = { commerce: ['gel', 'pate', 'gel'], maison: ['gel_maison', 'dattes', 'compote'] };
const ROTATION_HOT = { commerce: ['gel_sel', 'gel', 'gel_sel'], maison: ['gel_maison', 'compote', 'dattes'] };

/**
 * Plan d'alimentation et d'hydratation.
 * minutes : durée prévue ; intensity : 'facile' | 'soutenu' | 'course' ; temp : °C (facultatif).
 */
export function fuelPlan({ minutes, intensity = 'facile', temp = null, gamme = 'commerce' }) {
  const m = Math.max(0, Number(minutes) || 0);
  const race = intensity === 'course';
  const hot = temp != null && temp >= 22;
  const cold = temp != null && temp <= 8;
  let carbsPerHour = 0;
  if (m >= 150) carbsPerHour = race ? 70 : 60;
  else if (m >= 90) carbsPerHour = race ? 50 : 45;
  else if (m >= 75 || (m >= 60 && intensity === 'soutenu')) carbsPerHour = intensity === 'facile' ? 0 : 30;
  const fluidPerHour = Math.round((500 + (hot ? (temp >= 27 ? 250 : 150) : 0) - (cold ? 100 : 0)) / 50) * 50;
  const needsWater = m >= 60 || (m >= 40 && hot);
  const sodium = m >= 120 || hot ? (m >= 120 && hot ? 600 : 400) : 0;
  const start = race ? 30 : 40;
  const fuelMin = Math.max(0, m - start - 10);
  const totalCarbs = carbsPerHour ? Math.round((carbsPerHour * (m - start + 20)) / 60) : 0;

  const rot = (hot ? ROTATION_HOT : ROTATION)[gamme] || ROTATION.commerce;
  const schedule = [];
  if (totalCarbs > 0) {
    // Les unités s'enchaînent dans l'ordre de la rotation jusqu'à couvrir les glucides visés.
    const units = [];
    let g = 0;
    for (let i = 0; g < totalCarbs && i < 30; i++) { const f = FOODS[rot[i % rot.length]]; units.push(f); g += f.carbs; }
    const step = units.length > 1 ? Math.max(15, Math.floor(fuelMin / (units.length - 1))) : 0;
    units.forEach((f, i) => schedule.push({ min: Math.min(m - 10, start + i * step), food: f }));
  }

  const totalFluid = needsWater ? Math.round((fluidPerHour * m) / 60 / 50) * 50 : 0;
  const bottles = totalFluid ? Math.ceil(totalFluid / 500) : 0;
  const shopping = {};
  for (const s of schedule) shopping[s.food.name] = { food: s.food, count: (shopping[s.food.name]?.count || 0) + 1 };
  if (gamme === 'maison' && sodium && bottles) shopping['Boisson maison'] = { food: FOODS.boisson_maison, count: bottles };
  if (gamme === 'commerce' && sodium && bottles) shopping['Boisson d\'effort (poudre)'] = { food: FOODS.boisson, count: bottles };
  const list = Object.values(shopping);
  const cost = Math.round(list.reduce((a, x) => a + x.food.cost * x.count, 0) * 10) / 10;

  const before = race
    ? [
      m >= 90 ? 'Les 2 à 3 jours avant : augmente les féculents (pâtes, riz, pain), réduis les fibres la veille.' : 'La veille : un dîner normal avec des féculents, rien de nouveau.',
      '3 h avant : repas riche en glucides, pauvre en fibres et en graisses (riz blanc ou pâtes, pain, compote).',
      'Teste tout à l\'entraînement : jamais de nouveauté le jour J.',
    ]
    : m >= 75
      ? ['1 h 30 à 2 h avant : petit repas digeste (pain, miel, banane). Ou une banane 30 min avant.', 'C\'est l\'entraînement idéal pour tester ce que tu prendras en course.']
      : ['Pas besoin de manger spécialement : un en-cas 1 h avant si tu as faim.'];
  const after = m >= 60 || intensity !== 'facile'
    ? ['Dans les 30 min : boire, et glucides + protéines (lait chocolaté, yaourt et banane, ou un sandwich).', sodium ? 'Si tu as beaucoup transpiré : une boisson ou un repas un peu salé.' : null].filter(Boolean)
    : ['Un repas normal suffit.'];

  return {
    minutes: m, needed: carbsPerHour > 0, needsWater, carbsPerHour, totalCarbs,
    fluidPerHour, totalFluid, bottles, sodium, start, schedule, list, cost, gamme, hot,
    drink: needsWater ? `Bois 150 à 200 ml toutes les 15 à 20 min (${fluidPerHour} ml par heure${hot ? ', il fait chaud' : ''}).` : 'Bois à ta soif avant et après, rien d\'obligatoire pendant.',
    summary: carbsPerHour
      ? `${carbsPerHour} g de glucides par heure à partir de ${start} min, soit environ ${totalCarbs} g en tout.`
      : race ? 'Effort court : pas besoin de manger pendant. Un gel ou quelques gorgées de boisson sucrée 10 min avant le départ si tu veux.'
        : m >= 60 ? 'Sortie facile d\'environ 1 h : pas besoin de manger pendant.' : 'Moins d\'une heure : pas besoin de manger pendant.',
    before, after,
  };
}

// Faut-il proposer le plan ravito pour cette séance ?
export function needsFuel(item, temp = null) {
  if (!item) return false;
  const d = Number(item.duration ?? item.duration_min) || 0;
  if (item.isRace || item.subtype === 'competition') return true;
  return d >= 75 || (d >= 50 && temp != null && temp >= 25);
}

// Durée prévue d'une course (minutes) d'après le niveau, sinon 6 min/km.
export function raceMinutes(goal, profile) {
  const km = Number(goal?.distance_km) || 10;
  const p = profile?.paces?.predictions;
  const ref = km <= 6 ? ['5k', 5] : km <= 12 ? ['10k', 10] : km <= 25 ? ['semi', 21.1] : ['marathon', 42.2];
  const perKm = p ? p[ref[0]] / ref[1] / 60 : 6; // min/km
  // 100 m de dénivelé positif ≈ 1 km de plus à courir.
  return Math.round(perKm * (km + (Number(goal?.elevation_m) || 0) / 100));
}

/**
 * Prochaines sorties où prévoir des ravitos : séances longues des jours donnés (weekDays) et prochaine course.
 * Renvoie [{ key, date, title, minutes, intensity, isRace }], dans l'ordre des dates.
 */
export function upcomingFuel({ days = [], goals = [], profile = null, today }) {
  const race = goals.filter((g) => g.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
  const out = race ? [{ key: `g-${race.id}`, date: race.date, title: race.name, minutes: raceMinutes(race, profile), intensity: 'course', isRace: true }] : [];
  for (const d of days) {
    if (d.date < today) continue;
    for (const it of d.items) {
      if (it.kind !== 'course' || it.state === 'faite' || it.state === 'sautee' || !needsFuel(it)) continue;
      if (it.isRace && (d.date === race?.date || !it.duration)) continue;
      out.push({ key: it.key, date: d.date, title: it.title, minutes: it.duration, intensity: it.isRace ? 'course' : it.isQuality ? 'soutenu' : 'facile', isRace: Boolean(it.isRace) });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

// Ce qu'il faut acheter, par prise ou par bidon.
const BUY = {
  gel: [['Gels énergétiques', 'Épicerie', 1, 'gel', 2]],
  gel_sel: [['Gels avec sodium', 'Épicerie', 1, 'gel', 2.5]],
  boisson: [['Boisson d\'effort (poudre)', 'Épicerie', 1, 'dose', 1]],
  pate: [['Pâtes de fruits d\'effort', 'Épicerie', 1, 'pâte', 1.5]],
  gel_maison: [['Miel', 'Épicerie', 40, 'g', 0.4]],
  boisson_maison: [['Sucre', 'Placard', 30, 'g', 0.05], ['Citron', 'Fruits & légumes', 0.5, 'pièce', 0.2]],
  dattes: [['Dattes', 'Fruits & légumes', 2, 'datte', 0.5]],
  compote: [['Compotes à boire', 'Épicerie', 1, 'gourde', 0.4]],
  banane: [['Bananes', 'Fruits & légumes', 1, 'pièce', 0.25]],
};
export function fuelShopping(plan) {
  const map = new Map();
  for (const { food, count } of plan.list) {
    for (const [name, rayon, qty, unit, price] of BUY[food.key] || []) {
      const cur = map.get(name) || { name, rayon, qty: 0, unit, price: 0 };
      map.set(name, { ...cur, qty: cur.qty + qty * count, price: Math.round((cur.price + price * count) * 100) / 100 });
    }
  }
  return [...map.values()];
}
