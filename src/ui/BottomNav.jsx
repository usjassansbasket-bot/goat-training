// Barre d'onglets du bas, façon appli mobile : icône au-dessus du libellé.
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';

const bar = {
  background: 'var(--color-background-surface)',
  borderTop: 'var(--border-width, 1px) solid var(--color-border)',
  paddingBottom: 'env(safe-area-inset-bottom)',
};

const item = (isSel) => ({
  flex: 1,
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  color: isSel ? 'var(--color-text-accent)' : 'var(--color-text-secondary)',
  font: 'inherit',
  minHeight: 'calc(var(--spacing-1) * 14)',
});

export function BottomNav({ tabs, value, onChange }) {
  return (
    <HStack as="nav" aria-label="Navigation principale" style={bar}>
      {tabs.map((t) => {
        const isSel = t.value === value;
        return (
          <VStack key={t.value} as="button" type="button" gap={0.5} hAlign="center" vAlign="center" paddingBlock={1.5}
            aria-current={isSel ? 'page' : undefined} onClick={() => onChange(t.value)} style={item(isSel)}>
            <Icon icon={t.icon} size="md" color="inherit" />
            <Text size="2xs" weight={isSel ? 'semibold' : 'medium'} color="inherit">{t.label}</Text>
          </VStack>
        );
      })}
    </HStack>
  );
}
