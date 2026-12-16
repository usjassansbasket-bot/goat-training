// Histogramme de charge précis : graduations, ligne de moyenne, barres arrondies empilées par sport,
// rails de fond discrets. Toucher une barre la met en avant et affiche sa valeur.
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { SPORTS } from '../lib/sessions.js';

export const SPORT_COLORS = {
  course: 'var(--color-data-categorical-blue)',
  basket: 'var(--color-data-categorical-orange)',
  muscu: 'var(--color-data-categorical-purple)',
  autre: 'var(--color-data-categorical-teal)',
};

const W = 340;
const H = 210;
const LEFT = 30;
const TOP = 26;
const BOTTOM = 24;
const fmt = (n) => Math.round(n).toLocaleString('fr-FR');

function niceMax(v) {
  if (v <= 0) return 100;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

export function BarChart({ bars, selected, onSelect, label, average, hasLegend = true }) {
  const max = niceMax(Math.max(1, ...bars.map((b) => b.load), average || 0));
  const cw = W - LEFT;
  const ch = H - TOP - BOTTOM;
  const slot = cw / bars.length;
  const bw = Math.min(26, Math.max(4, slot * 0.62));
  const r = Math.min(bw / 2, 7);
  const every = Math.ceil(bars.length / 7);
  const y = (v) => TOP + ch - (v / max) * ch;
  const grid = [0, max / 2, max];
  const sel = bars.findIndex((b) => b.key === selected);
  // Étiquette de moyenne à droite, sauf si la barre touchée est à droite (sa valeur s'y affiche).
  const avgX = sel >= bars.length / 2 ? LEFT + 2 : W - 60;

  return (
    <VStack gap={3}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={label} style={{ display: 'block', touchAction: 'manipulation', overflow: 'visible' }}>
        <defs>
          {bars.map((b, i) => (
            <clipPath key={b.key} id={`bar-${i}`}>
              <rect x={LEFT + i * slot + (slot - bw) / 2} y={TOP} width={bw} height={ch} rx={r} />
            </clipPath>
          ))}
        </defs>
        {grid.map((g) => (
          <g key={g}>
            <line x1={LEFT} x2={W} y1={y(g)} y2={y(g)} stroke="var(--color-border)" strokeDasharray={g === 0 ? undefined : '3 4'} />
            <text x={LEFT - 6} y={y(g) + 3} textAnchor="end" fontSize="9" fill="var(--color-text-secondary)">{fmt(g)}</text>
          </g>
        ))}
        {bars.map((b, i) => {
          const x = LEFT + i * slot + (slot - bw) / 2;
          const isSel = i === sel;
          const dim = sel >= 0 && !isSel;
          let top = y(0);
          const parts = Object.keys(SPORTS)
            .filter((s) => b.bySport[s])
            .map((s) => {
              const h = (b.bySport[s] / max) * ch;
              top -= h;
              return <rect key={s} x={x} y={top} width={bw} height={h + 0.5} fill={SPORT_COLORS[s]} />;
            });
          return (
            <g key={b.key} onClick={() => onSelect?.(isSel ? null : b.key)} style={{ cursor: onSelect ? 'pointer' : 'default' }}>
              <title>{`${b.title} : charge ${fmt(b.load)}`}</title>
              <rect x={LEFT + i * slot} y={0} width={slot} height={H} fill="transparent" />
              <rect x={x} y={TOP} width={bw} height={ch} rx={r} fill="var(--color-background-muted)" opacity={b.isFuture ? 0.35 : 0.7}
                stroke={b.isFuture ? 'var(--color-border-emphasized)' : 'none'} strokeDasharray="2 3" />
              <g clipPath={`url(#bar-${i})`} opacity={dim ? 0.35 : 1}>{parts}</g>
              {b.isRace && (
                <g>
                  <rect x={x + bw / 2 - 9} y={TOP - 22} width="18" height="16" rx="8" fill="var(--color-accent)" />
                  <text x={x + bw / 2} y={TOP - 10.5} textAnchor="middle" fontSize="9" fill="var(--color-on-accent)">🏁</text>
                </g>
              )}
              {b.isCurrent && <circle cx={x + bw / 2} cy={H - BOTTOM + 5} r="2" fill="var(--color-accent)" />}
              {i % every === 0 && (
                <text x={LEFT + i * slot + slot / 2} y={H - 4} textAnchor="middle" fontSize="9"
                  fill={isSel ? 'var(--color-text-primary)' : 'var(--color-text-secondary)'} fontWeight={isSel ? 600 : 400}>{b.label}</text>
              )}
            </g>
          );
        })}
        {average > 0 && (
          <g pointerEvents="none">
            <line x1={LEFT} x2={W} y1={y(average)} y2={y(average)} stroke="var(--color-success)" strokeDasharray="4 4" strokeWidth="1.2" />
            <rect x={avgX} y={y(average) - 8} width={60} height={16} rx="8" fill="var(--color-success)" />
            <text x={avgX + 30} y={y(average) + 3.5} textAnchor="middle" fontSize="9" fontWeight="600" fill="var(--color-on-success)">{`Moy. ${fmt(average)}`}</text>
          </g>
        )}
        {sel >= 0 && (() => {
          const b = bars[sel];
          const cx = LEFT + sel * slot + slot / 2;
          const w = 12 + fmt(b.load).length * 6.5;
          const px = Math.max(LEFT, Math.min(W - w, cx - w / 2));
          const py = Math.max(0, y(b.load) - 24);
          return (
            <g pointerEvents="none">
              <rect x={px} y={py} width={w} height={18} rx="9" fill="var(--color-accent)" />
              <text x={px + w / 2} y={py + 12.5} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--color-on-accent)">{fmt(b.load)}</text>
            </g>
          );
        })()}
      </svg>
      {hasLegend && (
        <HStack gap={4} wrap="wrap">
          {Object.entries(SPORTS).map(([k, v]) => (
            <HStack key={k} gap={1.5} vAlign="center">
              <svg width="8" height="8" aria-hidden="true"><circle cx="4" cy="4" r="4" fill={SPORT_COLORS[k]} /></svg>
              <Text type="supporting" color="secondary">{v.label}</Text>
            </HStack>
          ))}
        </HStack>
      )}
    </VStack>
  );
}
