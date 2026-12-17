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

// Pastilles colorées : une couleur stable par titre, pour donner de la vie aux cartes.
const HUES = ['#3d7bff', '#ff8a3d', '#2fbf71', '#8b5cf6', '#ff5d8f', '#14b8c4', '#f2b51e'];
const hueOf = (s = '') => HUES[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % HUES.length];

export function Tile({ icon, title, aside, children, padding = 4, light = false, tone, color }) {
  const hue = color || hueOf(title);
  const card = (
    <Card padding={padding} width="100%">
      <VStack gap={4}>
        {(title || icon) && (
          <HStack gap={2.5} vAlign="center" hAlign="between">
            <HStack gap={2.5} vAlign="center">
              {icon && (
                <Center style={{ ...badge, background: `color-mix(in srgb, ${hue} 18%, transparent)`, color: hue }}>
                  <Icon icon={icon} size="sm" color="inherit" />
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
  const cls = tone === 'accent' ? 'ms-accent' : light ? 'ms-light' : null;
  return cls ? <div className={cls} style={{ width: '100%' }}>{card}</div> : card;
}

// Grand chiffre avec son libellé et une unité discrète.
export function BigNumber({ value, unit, label, size = '3xl', color }) {
  return (
    <VStack gap={1}>
      {label && <Text type="supporting" color="secondary">{label}</Text>}
      <HStack gap={1} vAlign="end">
        <span className="ms-big"><Text size={size} weight="bold" hasTabularNumbers color={color} hasCapsize>{value}</Text></span>
        {unit && <Text size="sm" color="secondary" weight="medium">{unit}</Text>}
      </HStack>
    </VStack>
  );
}
