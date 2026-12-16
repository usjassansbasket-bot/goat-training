// Silhouette : toucher une zone pour signaler une gêne (1 toucher), une douleur forte (2), rien (3).
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { Text } from '@astryxdesign/core/Text';
import { PAIN_AREAS } from '../lib/exercises.js';

const ZONES = [
  ['epaule', 64, 62], ['epaule', 136, 62],
  ['coude_poignet', 46, 128], ['coude_poignet', 154, 128],
  ['bas_du_dos', 100, 128],
  ['hanche', 80, 152], ['hanche', 120, 152],
  ['genou', 83, 214], ['genou', 117, 214],
  ['cheville', 85, 276], ['cheville', 115, 276],
];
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
      <svg viewBox="0 0 200 300" width="100%" style={{ maxWidth: 240, margin: '0 auto', display: 'block', color: 'var(--color-text-primary)' }} role="group" aria-label="Silhouette : touche une zone douloureuse">
        <g fill="currentColor" opacity=".13">
          <circle cx="100" cy="24" r="18" />
          <rect x="84" y="40" width="32" height="12" rx="6" />
          <rect x="62" y="50" width="76" height="104" rx="26" />
          <rect x="38" y="56" width="20" height="94" rx="10" transform="rotate(8 48 56)" />
          <rect x="142" y="56" width="20" height="94" rx="10" transform="rotate(-8 152 56)" />
          <rect x="70" y="146" width="27" height="140" rx="13" />
          <rect x="103" y="146" width="27" height="140" rx="13" />
        </g>
        {ZONES.map(([k, x, y], i) => (
          <g key={i} role="button" tabIndex={0} aria-label={`${PAIN_AREAS[k]} : ${value[k] === 'forte' ? 'douleur forte' : value[k] === 'legere' ? 'gêne' : 'rien'}`}
            onClick={() => toggle(k)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(k); } }} style={{ cursor: 'pointer' }}>
            <circle cx={x} cy={y} r="17" fill="transparent" />
            <circle cx={x} cy={y} r={value[k] ? 11 : 8} fill={COLORS[value[k]] || 'currentColor'} opacity={value[k] ? 0.95 : 0.25} data-anim="" style={{ transition: 'r .2s, fill .2s' }} />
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
