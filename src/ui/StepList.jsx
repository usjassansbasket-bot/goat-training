// Étapes d'une séance, une par ligne, la récup en petit dessous. Prend la couleur de texte de son conteneur.
import { VStack } from '@astryxdesign/core/VStack';
import { Text } from '@astryxdesign/core/Text';
import { sessionSteps } from '../lib/steps.js';

export function StepList({ steps }) {
  if (!steps.length) return null;
  return (
    <VStack as="ol" gap={2} style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {steps.map((s, i) => (
        <VStack as="li" key={i} gap={0} style={{ paddingInlineStart: 'var(--spacing-3)', borderInlineStart: '3px solid color-mix(in srgb, currentColor 40%, transparent)' }}>
          <Text weight="semibold" color="inherit">{s.label}</Text>
          {s.sub && <Text size="sm" color="inherit" style={{ opacity: 0.8 }}>{s.sub}</Text>}
        </VStack>
      ))}
    </VStack>
  );
}

export function SessionDetails({ details }) {
  const { name, intro, steps } = sessionSteps(details);
  return (
    <VStack gap={2}>
      {name && <Text weight="semibold">{name}</Text>}
      <StepList steps={steps} />
      {intro && <Text size="sm" color="secondary">{intro}</Text>}
    </VStack>
  );
}
