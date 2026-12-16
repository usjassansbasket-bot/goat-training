// Carte de tableau de bord : pastille d'icône, titre, mention à droite, puis contenu.
import { Card } from '@astryxdesign/core/Card';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Center } from '@astryxdesign/core/Center';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';

const badge = {
  width: 'calc(var(--spacing-1) * 9)',
  height: 'calc(var(--spacing-1) * 9)',
  borderRadius: 'var(--radius-element)',
  background: 'var(--color-background-muted)',
  flexShrink: 0,
};

export function Tile({ icon, title, aside, children, padding = 4 }) {
  return (
    <Card padding={padding} width="100%">
      <VStack gap={4}>
        {(title || icon) && (
          <HStack gap={2.5} vAlign="center" hAlign="between">
            <HStack gap={2.5} vAlign="center">
              {icon && (
                <Center style={badge}>
                  <Icon icon={icon} size="sm" color="primary" />
                </Center>
              )}
              <Text weight="semibold" size="lg">{title}</Text>
            </HStack>
            {aside && <Text type="supporting" color="secondary">{aside}</Text>}
          </HStack>
        )}
        {children}
      </VStack>
    </Card>
  );
}

// Grand chiffre avec son libellé et une unité discrète.
export function BigNumber({ value, unit, label, size = '3xl', color }) {
  return (
    <VStack gap={1}>
      {label && <Text type="supporting" color="secondary">{label}</Text>}
      <HStack gap={1} vAlign="end">
        <Text size={size} weight="semibold" hasTabularNumbers color={color} hasCapsize>{value}</Text>
        {unit && <Text size="sm" color="secondary" weight="medium">{unit}</Text>}
      </HStack>
    </VStack>
  );
}
