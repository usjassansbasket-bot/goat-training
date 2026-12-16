import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Card } from '@astryxdesign/core/Card';
import { List, ListItem } from '@astryxdesign/core/List';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Plus } from 'lucide-react';
import { SPORTS, weekSummary, sortByDateDesc, emptySession, sportLabel, subtypeLabel } from '../lib/sessions.js';
import { today, formatDay, formatDuration } from '../lib/dates.js';
import { sessionLoad } from '../lib/load.js';
import { Stat } from '../ui/Stat.jsx';
import { SessionForm } from '../ui/SessionForm.jsx';
import { SPORT_COLORS } from '../ui/BarChart.jsx';

const PAGE = 30;

function describe(s) {
  const parts = [formatDuration(s.duration_min)];
  if (s.distance_km) parts.push(`${String(s.distance_km).replace('.', ',')} km`);
  if (s.elevation_m) parts.push(`${s.elevation_m} m D+`);
  if (s.sport === 'muscu' && s.exercises?.length) parts.push(`${s.exercises.length} exercices`);
  parts.push(`effort ${s.effort}/10`);
  return parts.join(' · ');
}

export function SportPage({ sessions }) {
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState('tous');
  const [shown, setShown] = useState(PAGE);
  const t = today();
  const week = weekSummary(sessions, t);
  const list = sortByDateDesc(sessions).filter((s) => filter === 'tous' || s.sport === filter);

  return (
    <VStack gap={5}>
      <HStack hAlign="between" vAlign="center">
        <Heading level={1}>Sport</Heading>
        <Button label="Nouvelle séance" variant="primary" icon={<Icon icon={Plus} />} onClick={() => setEditing(emptySession('course', t))} />
      </HStack>

      <Card>
        <VStack gap={3}>
          <Text weight="semibold">Cette semaine</Text>
          <HStack gap={4} hAlign="between">
            <Stat label="Séances" value={week.count} />
            <Stat label="Durée" value={formatDuration(week.duration_min)} />
            <Stat label="Distance" value={`${String(week.distance_km).replace('.', ',')} km`} />
          </HStack>
        </VStack>
      </Card>

      <VStack gap={3}>
        <SegmentedControl value={filter} onChange={(v) => { setFilter(v); setShown(PAGE); }} layout="fill">
          <SegmentedControlItem value="tous" label="Tout" />
          {Object.entries(SPORTS).map(([k, v]) => <SegmentedControlItem key={k} value={k} label={v.label} />)}
        </SegmentedControl>
        {list.length === 0 ? (
          <EmptyState title="Aucune séance" description="Notez votre première séance ou importez vos activités Garmin depuis les réglages." />
        ) : (
          <List hasDividers edge="flush">
            {list.slice(0, shown).map((s) => (
              <ListItem
                key={s.id}
                itemKey={s.id}
                onClick={() => setEditing(s)}
                startContent={<svg width="8" height="32" aria-hidden="true"><rect width="8" height="32" rx="4" fill={SPORT_COLORS[s.sport]} /></svg>}
                label={`${sportLabel(s)}${s.sport !== 'muscu' ? ` · ${subtypeLabel(s)}` : ''}`}
                description={`${formatDay(s.date)} · ${describe(s)}`}
                endContent={<Text type="supporting" color="secondary" hasTabularNumbers>{sessionLoad(s)}</Text>}
              />
            ))}
          </List>
        )}
        {list.length > shown && (
          <HStack hAlign="center">
            <Button label={`Voir plus (${list.length - shown})`} variant="ghost" onClick={() => setShown(shown + PAGE)} />
          </HStack>
        )}
      </VStack>

      <SessionForm isOpen={Boolean(editing)} initial={editing} sessions={sessions} onClose={() => setEditing(null)} />
    </VStack>
  );
}
