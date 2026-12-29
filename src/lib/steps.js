// Découpe les consignes d'une séance en étapes courtes, pour les afficher en lignes plutôt qu'en pavé.
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// Virgules hors parenthèses seulement : « 2 × (10 × 30 s, récup 30 s) » reste d'un bloc.
function splitTop(text) {
  const out = [''];
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '(') depth++;
    if (c === ')') depth = Math.max(0, depth - 1);
    if (c === ',' && !depth && text[i + 1] === ' ') { out.push(''); i++; } else out[out.length - 1] += c;
  }
  return out.map((s) => s.trim()).filter(Boolean);
}

/** → { name, intro, steps: [{ label, sub }] } ; name : « Pyramide » dans « Pyramide : 20 min de footing… ». */
export function sessionSteps(details = '') {
  let text = String(details || '').trim();
  let intro = null;
  const light = text.match(/^(Version (?:allégée|raccourcie)[^.]*)\.\s*/);
  if (light) { intro = light[1]; text = text.slice(light[0].length); }
  const named = text.match(/^([^:,.(]{2,40}) : (?=\d+ min de )/);
  if (named) text = text.slice(named[0].length);
  const steps = [];
  for (const raw of splitTop(text)) {
    const part = raw.replace(/^puis /, '');
    const last = steps[steps.length - 1];
    if (last && /^(récup|\d[^,]* (de récup|entre les séries))/i.test(part)) last.sub = [last.sub, part].filter(Boolean).join(' · ');
    else steps.push({ label: cap(part), sub: null });
  }
  return { name: named?.[1] || null, intro, steps: steps.map((s) => ({ label: s.label, sub: s.sub ? cap(s.sub) : null })) };
}
