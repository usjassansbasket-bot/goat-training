// Météo du jour (Open-Meteo, gratuit, sans clé). Dans un cadre qui bloque les appels réseau,
// on retombe sur la température saisie à la main.
const withTimeout = (p, ms = 5000) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('délai dépassé')), ms))]);

export async function geocode(name) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?count=1&language=fr&name=${encodeURIComponent(name)}`;
  const r = await withTimeout(fetch(url));
  const j = await r.json();
  const g = j.results?.[0];
  if (!g) throw new Error('Ville introuvable.');
  return { name: g.name, lat: g.latitude, lon: g.longitude };
}

export async function fetchWeather({ lat, lon }) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,precipitation,wind_speed_10m&timezone=auto`;
  const r = await withTimeout(fetch(url));
  const j = await r.json();
  const c = j.current;
  if (!c) throw new Error('Météo indisponible.');
  return { temp: c.temperature_2m, rain: c.precipitation > 0.2, wind: c.wind_speed_10m >= 30, source: 'auto' };
}

// Interprète ce qui est gardé dans les réglages : { date, temp, rain, wind } saisi ce jour-là.
export function manualWeather(prefs, today) {
  const w = prefs?.weather;
  return w && w.date === today && w.temp != null ? { temp: w.temp, rain: Boolean(w.rain), wind: Boolean(w.wind), source: w.source || 'manuel' } : null;
}
