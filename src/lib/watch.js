// Séance → texte de séance structurée intervals.icu (échauffement, répétitions, allures, récup, retour au calme).
// intervals.icu la place dans son calendrier et la transmet à la montre (Garmin : option « Upload planned workouts »).
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const DEFAULT = { vma: 240, '5k': 255, '10k': 270, seuil: 285, semi: 300, marathon: 320 };
const ZONE = { vma: 'Z5', '5k': 'Z5', '10k': 'Z4', seuil: 'Z4', semi: 'Z3', marathon: 'Z3', cotes: 'Z5', ressenti: 'Z4' };

// Cible d'allure : fourchette autour de l'allure connue (±5 s/km), sinon zone.
function target(paces, key) {
  const p = paces?.[key];
  if (p && !['cotes', 'ressenti'].includes(key)) return `${mmss(p - 5)}-${mmss(p + 5)}/km Pace`;
  return `${ZONE[key] || 'Z3'} Pace`;
}
function easy(paces) {
  const f = paces?.facile;
  return f ? `${mmss(Math.min(...f))}-${mmss(Math.max(...f))}/km Pace` : 'Z2 Pace';
}
const dur = (b) => (b.kind === 'dist' ? `${String(b.value / 1000).replace(/\.?0+$/, '') || '0'}km` : b.value % 60 ? `${b.value}s` : `${b.value / 60}m`);
const secs = (s) => (s % 60 ? `${s}s` : `${s / 60}m`);
const REST = { trot: 'Récup trot', marche: 'Récup marche', statique: 'Récup' };

export function intervalToIcu(w, paces = null) {
  const out = [];
  if (w.warmup) out.push('Échauffement', `- ${w.warmup}m ${easy(paces)}`, '');
  const sets = Math.max(1, Number(w.sets) || 1);
  for (let s = 0; s < sets; s++) {
    w.blocks.forEach((b, i) => {
      out.push(b.reps > 1 ? `${b.reps}x` : `Bloc ${i + 1}`);
      out.push(`- ${dur(b)} ${target(paces, b.pace)}`);
      if (b.rest) out.push(`- ${REST[b.restKind] || 'Récup'} ${secs(b.rest)} ${b.restKind === 'trot' ? 'Z1 Pace' : '50% Pace'}`);
      out.push('');
    });
    if (s < sets - 1 && w.setRest) out.push('Entre les séries', `- ${secs(w.setRest)} Z1 Pace`, '');
  }
  if (w.cooldown) out.push('Retour au calme', `- ${w.cooldown}m ${easy(paces)}`);
  return out.join('\n').trim();
}

// Séance du programme (sans détail de répétitions) : échauffement, corps de séance à la bonne allure, retour au calme.
export function workoutToIcu(w, paces = null) {
  const total = Math.max(15, Number(w.duration_min) || 45);
  const key = { seuil: 'seuil', fractionne: '10k', cotes: 'cotes', tempo: 'semi', competition: '10k' }[w.subtype];
  if (!key) return `Footing\n- ${total}m ${easy(paces)}`;
  const warm = 15;
  const cool = 10;
  const main = Math.max(5, total - warm - cool);
  return ['Échauffement', `- ${warm}m ${easy(paces)}`, '', 'Corps de séance', `- ${main}m ${target(paces, key)}`, '', 'Retour au calme', `- ${cool}m ${easy(paces)}`].join('\n');
}
