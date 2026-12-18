// Barre d'onglets flottante en pilule, translucide, icônes cerclées.
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { Center } from '@astryxdesign/core/Center';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';

const wrap = {
  padding: 'var(--spacing-2) var(--spacing-3) calc(var(--spacing-2) + env(safe-area-inset-bottom))',
  background: 'linear-gradient(to top, var(--color-background-body) 55%, transparent)',
};
const bar = {
  background: 'color-mix(in srgb, var(--color-background-surface) 82%, transparent)',
  backdropFilter: 'blur(18px)',
  WebkitBackdropFilter: 'blur(18px)',
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-full)',
  boxShadow: '0 10px 30px var(--color-shadow)',
  width: '100%',
  maxWidth: '30rem',
  margin: '0 auto',
};
const item = (isSel) => ({
  flex: 1,
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  font: 'inherit',
  color: isSel ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
});
const dot = (isSel) => ({
  width: 'calc(var(--spacing-1) * 9)',
  height: 'calc(var(--spacing-1) * 8)',
  borderRadius: 'var(--radius-full)',
  background: isSel ? 'var(--color-accent)' : 'transparent',
  color: isSel ? 'var(--color-on-accent)' : 'inherit',
  transition: 'background 150ms',
});

export function BottomNav({ tabs, value, onChange }) {
  return (
    <VStack style={wrap}>
      <HStack as="nav" aria-label="Navigation principale" padding={1} style={bar} className="ms-nav">
        {tabs.map((t) => {
          const isSel = t.value === value;
          return (
            <VStack key={t.value} as="button" type="button" gap={0.5} hAlign="center" paddingBlock={1}
              aria-current={isSel ? 'page' : undefined} onClick={() => onChange(t.value)} style={item(isSel)}>
              <Center style={dot(isSel)}><Icon icon={t.icon} size="sm" color="inherit" /></Center>
              <Text size="3xs" weight={isSel ? 'semibold' : 'medium'} color="inherit">{t.label}</Text>
            </VStack>
          );
        })}
      </HStack>
    </VStack>
  );
}
