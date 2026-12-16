// Histogramme de charge empilé par sport. Toucher une barre affiche son détail.
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { SPORTS } from '../lib/sessions.js';

export const SPORT_COLORS = {
  course: 'var(--color-data-categorical-blue)',
  basket: 'var(--color-data-categorical-orange)',
  muscu: 'var(--color-data-categorical-purple)',
};

const W = 320;
const H = 160;
const TOP = 8;
const BOTTOM = 22;

export function BarChart({ bars, selected, onSelect, label }) {
  const max = Math.max(1, ...bars.map((b) => b.load));
  const slot = W / bars.length;
  const bw = Math.max(3, slot * 0.7);
  const every = Math.ceil(bars.length / 7); // une étiquette sur n
  const ch = H - TOP - BOTTOM;
  return (
    <VStack gap={2}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={label} style={{ display: 'block', touchAction: 'manipulation' }}>
        <line x1="0" x2={W} y1={H - BOTTOM} y2={H - BOTTOM} stroke="var(--color-border)" />
        {bars.map((b, i) => {
          const x = i * slot + (slot - bw) / 2;
          let y = H - BOTTOM;
          const isSel = selected === b.key;
          const dim = selected && !isSel;
          const parts = Object.keys(SPORTS)
            .filter((s) => b.bySport[s])
            .map((s) => {
              const h = (b.bySport[s] / max) * ch;
              y -= h;
              return <rect key={s} x={x} y={y} width={bw} height={h} fill={SPORT_COLORS[s]} opacity={dim ? 0.35 : b.isFuture ? 0.5 : 1} />;
            });
          return (
            <g key={b.key} onClick={() => onSelect(isSel ? null : b.key)} style={{ cursor: 'pointer' }}>
              <title>{`${b.title} : charge ${b.load}`}</title>
              <rect x={i * slot} y={0} width={slot} height={H} fill="transparent" />
              {b.load === 0 && <rect x={x} y={H - BOTTOM - 1} width={bw} height={1} fill="var(--color-border)" />}
              {parts}
              {b.isRace && <text x={x + bw / 2} y={TOP + 6} textAnchor="middle" fontSize="11" fill="var(--color-text-accent)">🏁</text>}
              {b.isCurrent && <rect x={x} y={H - BOTTOM + 2} width={bw} height={2} fill="var(--color-accent)" />}
              {i % every === 0 && (
                <text x={i === 0 ? 0 : i * slot + slot / 2} y={H - 6} textAnchor={i === 0 ? 'start' : 'middle'} fontSize="9" fill="var(--color-text-secondary)">
                  {b.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <HStack gap={3} wrap="wrap">
        {Object.entries(SPORTS).map(([k, v]) => (
          <HStack key={k} gap={1} vAlign="center">
            <svg width="10" height="10" aria-hidden="true">
              <rect width="10" height="10" rx="2" fill={SPORT_COLORS[k]} />
            </svg>
            <Text type="supporting">{v.label}</Text>
          </HStack>
        ))}
      </HStack>
    </VStack>
  );
}
