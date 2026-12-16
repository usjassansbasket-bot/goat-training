// « Et si… » : faire glisser sa VMA pour voir les chronos possibles et l'allure à tenir.
import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Text } from '@astryxdesign/core/Text';
import { Slider } from '@astryxdesign/core/Slider';
import { computePaces, vdotFromVma, formatTime, formatPace, RACE_LABELS } from '../lib/profile.js';

const KM = { '5k': 5, '10k': 10, semi: 21.0975, marathon: 42.195 };

export function Simulator({ initialVma }) {
  const [vma, setVma] = useState(Math.round((initialVma || 15) * 2) / 2);
  const p = computePaces(vdotFromVma(vma));
  return (
    <VStack gap={4}>
      <div data-noswipe="">
        <Slider label="VMA" description="Fais glisser pour voir tes chronos possibles" value={vma} min={8} max={24} step={0.5}
          valueDisplay="text" formatValue={(v) => `${String(v).replace('.', ',')} km/h`} onChange={setVma} />
      </div>
      <Grid columns={2} gap={2}>
        {Object.keys(KM).map((k) => (
          <VStack key={k} gap={0.5} padding={3} style={{ borderRadius: 16, background: 'var(--color-background-muted)' }}>
            <Text type="supporting" color="secondary">{RACE_LABELS[k]}</Text>
            <Text size="xl" weight="semibold" hasTabularNumbers>{formatTime(p.predictions[k])}</Text>
            <Text type="supporting" color="secondary" hasTabularNumbers>{formatPace(p.predictions[k] / KM[k])}</Text>
          </VStack>
        ))}
      </Grid>
      {initialVma && Math.abs(vma - initialVma) >= 0.5 && (
        <Text type="supporting" color="secondary">{`${vma > initialVma ? '+' : ''}${String(Math.round((vma - initialVma) * 10) / 10).replace('.', ',')} km/h par rapport à ta VMA actuelle.`}</Text>
      )}
    </VStack>
  );
}
