// Assiette dessinée : parts de féculents, protéines et légumes selon le jour, avec les aliments posés dessus.
import { GROUPS } from '../lib/kitchen.js';

const ORDER = ['fec', 'prot', 'leg'];

function arc(cx, cy, r, a0, a1) {
  const p = (a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${cx},${cy} L${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1} Z`;
}

// Place n visuels dans une part (angle a0 → a1), sur deux rayons au besoin.
function spots(n, cx, cy, r, a0, a1, bowl = false) {
  const out = [];
  if (!n) return out;
  const rings = bowl ? (n === 1 ? [0] : n <= 6 ? [0.55] : [0.3, 0.68]) : n > 3 ? [0.42, 0.72] : [0.58];
  let k = 0;
  for (let ri = 0; ri < rings.length; ri++) {
    const count = ri === rings.length - 1 ? n - k : Math.ceil(n / rings.length);
    for (let j = 0; j < count; j++) {
      const a = a0 + ((j + 0.5) / count) * (a1 - a0);
      out.push([cx + r * rings[ri] * Math.cos(a), cy + r * rings[ri] * Math.sin(a)]);
      k++;
    }
  }
  return out;
}

export function Plate({ items = [], ratios, dessert, size = 190, bowl = false }) {
  const on = items.filter((i) => !i.off && i.group !== 'cond');
  const cx = size / 2;
  const cy = size / 2;
  const R = size / 2 - 8;
  const r = R - 10;
  const sideItems = bowl ? [] : on.filter((i) => !ORDER.includes(i.group));
  const W = size + (dessert || sideItems.length ? 64 : 0);
  const uniq = (list) => [...new Map(list.map((i) => [i.emoji, i])).values()];
  let parts = [];
  if (bowl) {
    parts = [{ group: null, a0: -Math.PI / 2, a1: (3 * Math.PI) / 2, items: uniq(on) }];
  } else {
    let a = -Math.PI / 2;
    parts = ORDER.map((g) => {
      const a0 = a;
      a += (ratios?.[g] || 1 / 3) * Math.PI * 2;
      return { group: g, a0, a1: a, items: uniq(on.filter((i) => i.group === g)) };
    });
  }
  const label = bowl ? 'Bol' : `Assiette : ${parts.map((p) => `${Math.round((ratios?.[p.group] || 0) * 100)} % ${GROUPS[p.group].label.toLowerCase()}`).join(', ')}`;
  return (
    <svg viewBox={`0 0 ${W} ${size}`} width="100%" style={{ maxWidth: W, display: 'block', margin: '0 auto' }} role="img" aria-label={label}>
      <circle cx={cx} cy={cy} r={R} fill="var(--color-background-muted)" stroke="var(--color-border)" strokeWidth="1.5" />
      <circle cx={cx} cy={cy} r={r + 2} fill="none" stroke="var(--color-border)" strokeWidth="0.8" opacity="0.6" />
      {!bowl && parts.map((p) => (
        <path key={p.group} d={arc(cx, cy, r, p.a0, p.a1)} fill={GROUPS[p.group].color} fillOpacity={p.items.length ? 0.28 : 0.1}
          stroke="var(--color-background-body)" strokeWidth="2.5" />
      ))}
      {bowl && <circle cx={cx} cy={cy} r={r} fill="#E8A23A" fillOpacity="0.14" />}
      {parts.map((p) => {
        const pos = spots(p.items.length, cx, cy, r, p.a0, p.a1, bowl);
        return p.items.map((it, i) => (
          <text key={`${p.group}-${it.name}`} x={pos[i][0]} y={pos[i][1]} fontSize={size * 0.12} textAnchor="middle" dominantBaseline="central">{it.emoji}</text>
        ));
      })}
      {!bowl && parts.filter((p) => !p.items.length).map((p) => {
        const a = (p.a0 + p.a1) / 2;
        return (
          <text key={`e-${p.group}`} x={cx + r * 0.6 * Math.cos(a)} y={cy + r * 0.6 * Math.sin(a)} fontSize={size * 0.055} textAnchor="middle" dominantBaseline="central"
            fill="var(--color-text-secondary)" fontWeight="600">{`+ ${GROUPS[p.group].label.toLowerCase()}`}</text>
        );
      })}
      {(sideItems.length > 0 || dessert) && (
        <g>
          {uniq(sideItems).slice(0, 2).map((it, i) => (
            <g key={it.name}>
              <circle cx={size + 32} cy={30 + i * 56} r={24} fill="var(--color-background-muted)" stroke="var(--color-border)" />
              <text x={size + 32} y={30 + i * 56} fontSize="24" textAnchor="middle" dominantBaseline="central">{it.emoji}</text>
            </g>
          ))}
          {dessert && (
            <g>
              <circle cx={size + 32} cy={size - 32} r={26} fill="#E86FA0" fillOpacity="0.16" stroke="#E86FA0" strokeOpacity="0.5" />
              <text x={size + 32} y={size - 32} fontSize="26" textAnchor="middle" dominantBaseline="central">{dessert.emoji}</text>
            </g>
          )}
        </g>
      )}
    </svg>
  );
}

export function PlateLegend({ ratios }) {
  return (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
      {ORDER.map((g) => (
        <span key={g} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--color-text-secondary)' }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: GROUPS[g].color }} />
          {`${GROUPS[g].label} ${fraction(ratios[g])}`}
        </span>
      ))}
    </div>
  );
}

function fraction(v) {
  if (v >= 0.49) return '½';
  if (v >= 0.3) return '⅓';
  return '¼';
}
