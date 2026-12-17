// Silhouette : toucher une zone pour signaler une gêne (1 toucher), une douleur forte (2), rien (3).
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { Text } from '@astryxdesign/core/Text';
import { PAIN_AREAS } from '../lib/exercises.js';
import { BodyShape, BODY_POINTS, VIEW_W, VIEW_H } from './Body.jsx';

const ZONES = Object.entries(BODY_POINTS).flatMap(([k, pts]) => pts.map(([x, y]) => [k, x, y]));
const COLORS = { legere: '#ff9f43', forte: '#ff4d5e' };
const NEXT = { undefined: 'legere', legere: 'forte', forte: undefined };

export function BodyMap({ value = {}, onChange }) {
  const toggle = (k) => {
    const n = { ...value };
    const v = NEXT[value[k]];
    if (v) n[k] = v; else delete n[k];
    onChange(n);
    navigator.vibrate?.(8);
  };
  const named = Object.entries(value);
  return (
    <VStack gap={3}>
      <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} width="100%" style={{ maxWidth: 190, margin: '0 auto', display: 'block', color: 'var(--color-text-primary)' }} role="group" aria-label="Silhouette : touche une zone douloureuse">
        <g opacity=".13"><BodyShape /></g>
        {ZONES.map(([k, x, y], i) => (
          <g key={i} role="button" tabIndex={0} aria-label={`${PAIN_AREAS[k]} : ${value[k] === 'forte' ? 'douleur forte' : value[k] === 'legere' ? 'gêne' : 'rien'}`}
            onClick={() => toggle(k)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(k); } }} style={{ cursor: 'pointer' }}>
            <circle cx={x} cy={y} r="20" fill="transparent" />
            <circle cx={x} cy={y} r={value[k] ? 12 : 8} fill={COLORS[value[k]] || 'currentColor'} opacity={value[k] ? 0.95 : 0.3} data-anim="" style={{ transition: 'r .2s, fill .2s' }} />
            {value[k] === 'forte' && <circle cx={x} cy={y} r="15" fill="none" stroke={COLORS.forte} strokeWidth="2" opacity=".6" />}
          </g>
        ))}
      </svg>
      <HStack gap={3} hAlign="center" wrap="wrap">
        <HStack gap={1.5} vAlign="center"><span style={{ width: 10, height: 10, borderRadius: 10, background: COLORS.legere }} /><Text type="supporting" color="secondary">Gêne (1 toucher)</Text></HStack>
        <HStack gap={1.5} vAlign="center"><span style={{ width: 10, height: 10, borderRadius: 10, background: COLORS.forte }} /><Text type="supporting" color="secondary">Douleur forte (2)</Text></HStack>
      </HStack>
      <Text justify="center" color="secondary">{named.length ? named.map(([k, v]) => `${PAIN_AREAS[k]} : ${v === 'forte' ? 'forte' : 'gêne'}`).join(' · ') : 'Rien à signaler : touche une zone si ça tire.'}</Text>
    </VStack>
  );
}
