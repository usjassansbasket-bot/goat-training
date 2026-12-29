// Carte de tableau de bord : pastille d'icône, titre, mention à droite, puis contenu.
// Dans un TileGroup, chaque Tile devient une ligne à toucher : elle se déroule (une seule à la fois) ou ouvre sa page.
import { createContext, useContext, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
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

const Group = createContext(null);

// defaultOpen : titre de la ligne déroulée à l'arrivée.
export function TileGroup({ children, defaultOpen = null }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Group.Provider value={{ open, setOpen }}>
      <Card padding={0} width="100%">
        <VStack gap={0} style={{ overflow: 'hidden', borderRadius: 'inherit', marginTop: 'calc(-1 * var(--border-width, 1px))' }}>{children}</VStack>
      </Card>
    </Group.Provider>
  );
}

const rowStyle = {
  all: 'unset', boxSizing: 'border-box', width: '100%', minHeight: 'calc(var(--spacing-1) * 15)', padding: 'var(--spacing-3) var(--spacing-4)',
  display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)', cursor: 'pointer', WebkitTapHighlightColor: 'transparent',
};

function TileRow({ icon, title, note, value, hue, children, onOpen, group }) {
  const isOpen = !onOpen && group.open === title;
  return (
    <VStack gap={0} style={{ borderTop: 'var(--border-width, 1px) solid var(--color-border)' }}>
      <button type="button" className="ms-row" style={rowStyle} aria-expanded={onOpen ? undefined : isOpen} onClick={onOpen || (() => group.setOpen(isOpen ? null : title))}>
        {icon && (
          <Center style={{ ...badge, background: `color-mix(in srgb, ${hue} 18%, transparent)`, color: hue }}>
            <Icon icon={icon} size="sm" color="inherit" />
          </Center>
        )}
        <VStack gap={0} style={{ flex: 1, minWidth: 0 }}>
          <Text weight="semibold">{title}</Text>
          {note && <Text type="supporting" color="secondary" maxLines={1}>{note}</Text>}
        </VStack>
        {value && <Text weight="bold" hasTabularNumbers style={{ flexShrink: 0 }}>{value}</Text>}
        <Icon icon={onOpen ? ChevronRight : ChevronDown} size="sm" color="secondary" style={{ flexShrink: 0, transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
      </button>
      {isOpen && <VStack gap={4} className="ms-rise" style={{ padding: 'var(--spacing-1) var(--spacing-4) var(--spacing-5)' }}>{children}</VStack>}
    </VStack>
  );
}

// note : résumé d'une ligne sous le titre (à défaut, la mention). value : chiffre clé à droite. onOpen : la ligne ouvre une page au lieu de se dérouler.
export function Tile({ icon, title, aside, note, value, onOpen, children, padding = 4, light = false, tone, color }) {
  const hue = color || hueOf(title);
  const group = useContext(Group);
  if (group) return <TileRow icon={icon} title={title} note={note || aside} value={value} hue={hue} onOpen={onOpen} group={group}>{children}</TileRow>;
  const card = (
    <Card padding={padding} width="100%">
      <VStack gap={4}>
        {(title || icon) && (
          <HStack gap={3} vAlign="center" hAlign="between">
            <HStack gap={3} vAlign="center">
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
