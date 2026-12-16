import { useState, useEffect } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Card } from '@astryxdesign/core/Card';
import { Selector } from '@astryxdesign/core/Selector';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { List, ListItem } from '@astryxdesign/core/List';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { loadByDay, loadByWeek, loadByMonth, loadForRace, sessionLoad } from '../lib/load.js';
import { upcomingGoals, goalStatus, PRIORITIES } from '../lib/goals.js';
import { today, formatDay, formatDuration, startOfWeek, startOfMonth, addDays, addMonths } from '../lib/dates.js';
import { SPORTS, sportLabel, subtypeLabel, sortByDateDesc } from '../lib/sessions.js';
import { BarChart } from '../ui/BarChart.jsx';
import { Stat } from '../ui/Stat.jsx';

function rangeOf(view, key) {
  if (view === 'jour') return [key, key];
  if (view === 'mois') return [key, addDays(addMonths(key, 1), -1)];
  return [key, addDays(key, 6)];
}

export function PlanningPage({ sessions, goals }) {
  const [view, setView] = useState('semaine');
  const [selected, setSelected] = useState(null);
  const t = today();
  const races = upcomingGoals(goals, t);
  const [raceId, setRaceId] = useState(null);
  const race = races.find((g) => g.id === raceId) || races[0];

  // Une barre sélectionnée ne doit pas survivre à un changement de période.
  useEffect(() => setSelected(null), [view, race?.id]);

  let bars = [];
  if (view === 'jour') bars = loadByDay(sessions, t);
  else if (view === 'semaine') bars = loadByWeek(sessions, t);
  else if (view === 'mois') bars = loadByMonth(sessions, t);
  else if (race) bars = loadForRace(sessions, t, race.date);

  const total = bars.reduce((a, b) => a + b.load, 0);
  // Moyenne sur les périodes passées, à partir de la première qui a de l'activité.
  const first = bars.findIndex((b) => b.load > 0);
  const past = first < 0 ? [] : bars.slice(first).filter((b) => !b.isFuture);
  const avg = past.length ? Math.round(past.reduce((a, b) => a + b.load, 0) / past.length) : 0;
  const sel = bars.find((b) => b.key === selected);
  const [from, to] = sel ? rangeOf(view === 'courses' ? 'semaine' : view, sel.key) : [];
  const selSessions = sel ? sortByDateDesc(sessions.filter((s) => s.date >= from && s.date <= to)) : [];
  const current = view === 'jour' ? t : view === 'mois' ? startOfMonth(t) : startOfWeek(t);
  const cur = bars.find((b) => b.key === current);

  return (
    <VStack gap={5}>
      <Heading level={1}>Planning</Heading>
      <SegmentedControl value={view} onChange={setView} layout="fill">
        <SegmentedControlItem value="jour" label="Jour" />
        <SegmentedControlItem value="semaine" label="Semaine" />
        <SegmentedControlItem value="mois" label="Mois" />
        <SegmentedControlItem value="courses" label="Courses" />
      </SegmentedControl>

      {view === 'courses' && races.length === 0 ? (
        <EmptyState title="Aucune course à venir" description="Ajoutez un objectif dans l'onglet Objectifs pour suivre votre préparation." />
      ) : (
        <Card>
          <VStack gap={4}>
            {view === 'courses' && (
              <Selector label="Course" value={race.id} onChange={setRaceId}
                options={races.map((g) => ({ value: g.id, label: g.name, description: `${formatDay(g.date)} · ${PRIORITIES[g.priority].label} · ${goalStatus(g, t).label}` }))} />
            )}
            <HStack gap={4} hAlign="between">
              <Stat label={view === 'jour' ? "Aujourd'hui" : view === 'mois' ? 'Ce mois' : 'Cette semaine'} value={cur?.load ?? 0} />
              <Stat label="Moyenne" value={avg} />
              <Stat label="Total" value={total} />
            </HStack>
            <Text type="supporting" color="secondary">Charge = durée (min) × effort ressenti. Touchez une barre pour le détail.</Text>
            <BarChart bars={bars} selected={selected} onSelect={setSelected} label="Charge d'entraînement" />
          </VStack>
        </Card>
      )}

      {sel && (
        <VStack gap={2}>
          <HStack hAlign="between" vAlign="center">
            <Heading level={2}>{sel.title}</Heading>
            <Text hasTabularNumbers color="secondary">{`Charge ${sel.load}`}</Text>
          </HStack>
          <HStack gap={3} wrap="wrap">
            {Object.keys(SPORTS).filter((k) => sel.bySport[k]).map((k) => (
              <Text key={k} type="supporting" color="secondary">{`${SPORTS[k].label} : ${sel.bySport[k]}`}</Text>
            ))}
          </HStack>
          {selSessions.length === 0 ? (
            <Text color="secondary">Aucune séance sur cette période.</Text>
          ) : (
            <List hasDividers edge="flush" density="compact">
              {selSessions.map((s) => (
                <ListItem key={s.id} label={`${sportLabel(s)}${s.sport !== 'muscu' ? ` · ${subtypeLabel(s)}` : ''}`}
                  description={`${formatDay(s.date)} · ${formatDuration(s.duration_min)} · effort ${s.effort}`}
                  endContent={<Text hasTabularNumbers>{sessionLoad(s)}</Text>} />
              ))}
            </List>
          )}
        </VStack>
      )}
    </VStack>
  );
}
