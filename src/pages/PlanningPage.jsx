import { useState, useEffect } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Tile, TileGroup } from '../ui/Tile.jsx';
import { BarChart3, ListChecks } from 'lucide-react';
import { Selector } from '@astryxdesign/core/Selector';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { List, ListItem } from '@astryxdesign/core/List';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { loadByDay, loadByWeek, loadByMonth, loadForRace, sessionLoad } from '../lib/load.js';
import { upcomingGoals, goalStatus, PRIORITIES } from '../lib/goals.js';
import { today, formatDay, formatDuration, startOfWeek, startOfMonth, addDays, addMonths } from '../lib/dates.js';
import { SPORTS, sportLabel, subtypeLabel, sortByDateDesc } from '../lib/sessions.js';
import { BarChart, SPORT_COLORS } from '../ui/BarChart.jsx';
import { Stat } from '../ui/Stat.jsx';

const fmt = (n) => Math.round(n).toLocaleString('fr-FR');

function rangeOf(view, key) {
  if (view === 'jour') return [key, key];
  if (view === 'mois') return [key, addDays(addMonths(key, 1), -1)];
  return [key, addDays(key, 6)];
}

export function PlanningPage({ sessions, goals, isEmbedded = false }) {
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
      {!isEmbedded && <Heading level={1}>Charge</Heading>}

      <TileGroup defaultOpen="Charge">
        <Tile icon={BarChart3} title="Charge" aside={{ jour: '14 derniers jours', semaine: '12 semaines', mois: '12 mois', courses: 'Préparation' }[view]}>
      <SegmentedControl value={view} onChange={setView} layout="fill" size="sm">
        <SegmentedControlItem value="jour" label="Jour" />
        <SegmentedControlItem value="semaine" label="Semaine" />
        <SegmentedControlItem value="mois" label="Mois" />
        <SegmentedControlItem value="courses" label="Courses" />
      </SegmentedControl>
          {view === 'courses' && races.length === 0 ? (
            <EmptyState title="Aucune course à venir" description="Ajoute une course dans Objectifs pour suivre ta préparation." />
          ) : (
          <VStack gap={4}>
            {view === 'courses' && (
              <Selector label="Course" value={race.id} onChange={setRaceId}
                options={races.map((g) => ({ value: g.id, label: g.name, description: `${formatDay(g.date)} · ${PRIORITIES[g.priority].label} · ${goalStatus(g, t).label}` }))} />
            )}
            <HStack gap={4} hAlign="between">
              <Stat label={view === 'jour' ? "Aujourd'hui" : view === 'mois' ? 'Ce mois' : 'Cette semaine'} value={fmt(cur?.load ?? 0)} />
              <Stat label="Moyenne" value={fmt(avg)} />
              <Stat label="Total" value={fmt(total)} />
            </HStack>
            <BarChart bars={bars} selected={selected} onSelect={setSelected} average={avg} label="Charge d'entraînement" />
          </VStack>
          )}
        </Tile>
      </TileGroup>

      {sel ? (
        <Tile icon={ListChecks} title={sel.title} aside={`Charge ${fmt(sel.load)}`}>
          <HStack gap={4} wrap="wrap">
            {Object.keys(SPORTS).filter((k) => sel.bySport[k]).map((k) => (
              <HStack key={k} gap={1.5} vAlign="center">
                <svg width="8" height="8" aria-hidden="true"><circle cx="4" cy="4" r="4" fill={SPORT_COLORS[k]} /></svg>
                <Text type="supporting" color="secondary">{`${SPORTS[k].label} ${fmt(sel.bySport[k])}`}</Text>
              </HStack>
            ))}
          </HStack>
          {selSessions.length === 0 ? (
            <Text color="secondary">Aucune séance sur cette période.</Text>
          ) : (
            <List hasDividers edge="flush" density="compact">
              {selSessions.map((s) => (
                <ListItem key={s.id} label={`${sportLabel(s)}${s.sport !== 'muscu' ? ` · ${subtypeLabel(s)}` : ''}`}
                  description={`${formatDay(s.date)} · ${formatDuration(s.duration_min)} · effort ${s.effort}`}
                  endContent={<Text weight="semibold" hasTabularNumbers>{fmt(sessionLoad(s))}</Text>} />
              ))}
            </List>
          )}
        </Tile>
      ) : (
        <Text type="supporting" color="secondary" justify="center">Charge = durée (min) × effort ressenti. Touchez une barre pour le détail.</Text>
      )}
    </VStack>
  );
}
