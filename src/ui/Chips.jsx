// Pastilles à choisir (une ou plusieurs), grandes cibles tactiles.
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { Text } from '@astryxdesign/core/Text';

export function Chips({ label, options, value, onChange, isMulti = false, color }) {
  const isOn = (v) => (isMulti ? (value || []).includes(v) : value === v);
  const toggle = (v) => {
    if (!isMulti) return onChange(value === v ? null : v);
    const cur = value || [];
    return onChange(cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]);
  };
  return (
    <VStack gap={2}>
      {label && <Text weight="semibold">{label}</Text>}
      <HStack gap={1.5} wrap="wrap" role="group" aria-label={label}>
        {options.map((o) => {
          const on = isOn(o.value);
          const c = o.color || color || 'var(--color-accent)';
          return (
            <button key={String(o.value)} type="button" aria-pressed={on} onClick={() => toggle(o.value)}
              style={{ minHeight: 44, padding: '0 14px', borderRadius: 12, font: 'inherit', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6,
                border: on ? `2px solid ${c}` : '1px solid var(--color-border)', background: on ? `color-mix(in srgb, ${c} 20%, transparent)` : 'transparent', color: 'var(--color-text-primary)' }}>
              {o.icon}{o.label}
            </button>
          );
        })}
      </HStack>
    </VStack>
  );
}
