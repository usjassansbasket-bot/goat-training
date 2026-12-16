import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Card } from '@astryxdesign/core/Card';
import { List, ListItem } from '@astryxdesign/core/List';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Plus, Activity, Flag, ListChecks, CalendarCheck, UserRound } from 'lucide-react';
import { programStatus } from '../lib/program.js';
import { WorkoutRow, WorkoutDialog, sessionFromWorkout, workoutTitle } from '../ui/Workout.jsx';
import { SPORTS, weekSummary, sortByDateDesc, emptySession, sportLabel, subtypeLabel } from '../lib/sessions.js';
import { today, formatDay, formatDuration, diffDays } from '../lib/dates.js';
import { sessionLoad, loadByDay, formRatio } from '../lib/load.js';
import { upcomingGoals, goalStatus } from '../lib/goals.js';
import { SessionForm } from '../ui/SessionForm.jsx';
import { SPORT_COLORS, BarChart } from '../ui/BarChart.jsx';
import { Tile, BigNumber } from '../ui/Tile.jsx';
import { Gauge } from '../ui/Gauge.jsx';

const PAGE = 20;
const km = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const fmt = (n) => Math.round(n).toLocaleString('fr-FR');

function describe(s) {
  const parts = [formatDuration(s.duration_min)];
  if (s.distance_km) parts.push(`${km(s.distance_km)} km`);
  if (s.elevation_m) parts.push(`${fmt(s.elevation_m)} m D+`);
  if (s.sport === 'muscu' && s.exercises?.length) parts.push(`${s.exercises.length} exercices`);
  return parts.join(' · ');
}

const hero = {
  background: 'radial-gradient(120% 140% at 100% 0%, color-mix(in srgb, var(--color-accent) 70%, white) 0%, var(--color-accent) 55%)',
  color: 'var(--color-on-accent)',
  borderRadius: 'var(--radius-container)',
  boxShadow: '0 16px 40px color-mix(in srgb, var(--color-accent) 35%, transparent)',
};

function FormHero({ sessions, t }) {
  const f = formRatio(sessions, t);
  const pct = f.ratio == null ? '—' : `${Math.round(f.ratio * 100)}`;
  return (
    <VStack padding={5} gap={2} style={hero}>
      <HStack hAlign="between" vAlign="start">
        <VStack gap={1}>
          <Text weight="semibold" color="inherit">Forme</Text>
          <Text type="supporting" color="inherit" style={{ opacity: 0.8 }}>7 derniers jours vs 4 semaines</Text>
        </VStack>
        <Text type="supporting" color="inherit" weight="semibold" style={{ opacity: 0.9 }}>{f.label}</Text>
      </HStack>
      <HStack gap={4} vAlign="end">
        <VStack gap={2} style={{ flex: 1 }}>
          <HStack gap={1} vAlign="end">
            <Text size="4xl" weight="semibold" color="inherit" hasTabularNumbers hasCapsize>{pct}</Text>
            {f.ratio != null && <Text size="lg" weight="semibold" color="inherit">%</Text>}
          </HStack>
          <Text type="supporting" color="inherit" style={{ opacity: 0.85 }}>
            {f.ratio == null ? 'Notez quelques semaines de séances pour voir votre tendance.' : `${fmt(f.acute)} sur 7 j · hab. ${fmt(f.chronic)}`}
          </Text>
        </VStack>
        <VStack width="45%"><Gauge value={f.ratio} label={`Forme ${pct} %`} /></VStack>
      </HStack>
    </VStack>
  );
}

function TodayCard({ program, sessions, t, onLog, onOpen, onOpenProgram }) {
  const st = programStatus(program, sessions, t);
  const w = st.today;
  return (
    <Tile icon={CalendarCheck} title={w ? 'Au programme aujourd\'hui' : 'Prochaines séances'} aside={st.adherence != null ? `Assiduité ${Math.round(st.adherence * 100)} %` : undefined}>
      {w && (
        <VStack gap={3}>
          <VStack gap={1}>
            <Text size="xl" weight="semibold">{workoutTitle(w)}</Text>
            <Text color="secondary">{w.details}</Text>
          </VStack>
          {w.state === 'faite'
            ? <Text weight="semibold" color="accent">Faite, bravo !</Text>
            : w.subtype !== 'competition' && <HStack><Button label="Je l'ai faite : noter" variant="primary" onClick={() => onLog(sessionFromWorkout(w))} /></HStack>}
        </VStack>
      )}
      {st.next.length > 0
        ? <List hasDividers edge="flush">{st.next.map((x) => <WorkoutRow key={x.id} w={x} onClick={() => onOpen(x)} />)}</List>
        : !w && <Text color="secondary">Le programme est terminé.</Text>}
      <HStack><Button label="Voir tout le programme" variant="ghost" onClick={onOpenProgram} /></HStack>
    </Tile>
  );
}

const ALL_ON = { programme: true, forme: true, objectifs: true, conseils: true };

export function SportPage({ sessions, goals = [], features = ALL_ON, profile, program, sports, onOpenProfile, onOpenProgram }) {
  const [openWorkout, setOpenWorkout] = useState(null);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState('tous');
  const [shown, setShown] = useState(PAGE);
  const [day, setDay] = useState(null);
  const t = today();
  const week = weekSummary(sessions, t);
  const days = loadByDay(sessions, t, 7).map((b) => ({ ...b, label: b.title.split(' ')[0].replace('.', ''), isCurrent: b.key === t }));
  const avg7 = days.reduce((a, b) => a + b.load, 0) / 7;
  const next = upcomingGoals(goals, t)[0];
  const list = sortByDateDesc(sessions).filter((s) => (filter === 'tous' || s.sport === filter) && (!day || s.date === day));

  return (
    <VStack gap={4}>
      <HStack hAlign="between" vAlign="center">
        <VStack gap={1}>
          <Text type="supporting" color="secondary">{formatDay(t)}</Text>
          <Heading level={1}>{profile?.answers?.prenom ? `Salut ${profile.answers.prenom}` : 'Ta semaine'}</Heading>
        </VStack>
        <Button label="Nouvelle séance" variant="primary" isIconOnly icon={<Icon icon={Plus} />} size="lg"
          onClick={() => setEditing(emptySession('course', t))} tooltip="Nouvelle séance" />
      </HStack>

      {!profile && (
        <Card padding={4}>
          <VStack gap={3}>
            <HStack gap={3} vAlign="center"><Icon icon={UserRound} color="accent" /><Text>Configure ton profil pour un programme et une appli à ton niveau.</Text></HStack>
            <HStack><Button label="Configurer mon profil" variant="primary" onClick={onOpenProfile} /></HStack>
          </VStack>
        </Card>
      )}

      {features.programme && program && (
        <TodayCard program={program} sessions={sessions} t={t} onLog={setEditing} onOpen={setOpenWorkout} onOpenProgram={onOpenProgram} />
      )}

      {features.forme && <FormHero sessions={sessions} t={t} />}

      <Grid columns={3} gap={3}>
        <Card padding={4}><BigNumber label="Séances" value={week.count} size="2xl" /></Card>
        <Card padding={4}><BigNumber label="Durée" value={formatDuration(week.duration_min).replace(' min', '')} unit={week.duration_min < 60 ? 'min' : undefined} size="2xl" /></Card>
        <Card padding={4}><BigNumber label="Distance" value={km(week.distance_km)} unit="km" size="2xl" /></Card>
      </Grid>

      <Tile icon={Activity} title="Activité" aside="7 derniers jours">
        <BarChart bars={days} selected={day} onSelect={setDay} average={avg7} label="Charge des 7 derniers jours" hasLegend={false} />
        <Text type="supporting" color="secondary">{day ? `Séances du ${formatDay(day)} ci-dessous.` : 'Touchez un jour pour filtrer les séances.'}</Text>
      </Tile>

      {features.objectifs && next && (
        <Tile icon={Flag} title="Prochain objectif" aside={`Priorité ${next.priority}`}>
          <HStack hAlign="between" vAlign="end">
            <VStack gap={1}>
              <Text weight="semibold" size="lg">{next.name}</Text>
              <Text type="supporting" color="secondary">
                {[formatDay(next.date), next.distance_km && `${km(next.distance_km)} km`, next.elevation_m && `${fmt(next.elevation_m)} m D+`].filter(Boolean).join(' · ')}
              </Text>
            </VStack>
            {goalStatus(next, t).code === 'en_cours'
              ? <Text size="xl" weight="semibold" color="accent">En cours</Text>
              : <BigNumber value={`J-${diffDays(t, next.date)}`} size="3xl" color="accent" />}
          </HStack>
        </Tile>
      )}

      <Tile icon={ListChecks} title="Séances" aside={day ? formatDay(day) : `${sessions.length} au total`}>
        <SegmentedControl value={filter} onChange={(v) => { setFilter(v); setShown(PAGE); }} layout="fill">
          <SegmentedControlItem value="tous" label="Tout" />
          {Object.entries(SPORTS).filter(([k]) => !sports || sports.includes(k)).map(([k, v]) => <SegmentedControlItem key={k} value={k} label={v.label} />)}
        </SegmentedControl>
        {list.length === 0 ? (
          <EmptyState title="Aucune séance" description={day ? 'Rien ce jour-là.' : 'Notez votre première séance ou importez vos activités Garmin depuis les réglages.'} />
        ) : (
          <List hasDividers edge="flush">
            {list.slice(0, shown).map((s) => (
              <ListItem key={s.id} itemKey={s.id} onClick={() => setEditing(s)}
                startContent={<svg width="10" height="10" aria-hidden="true"><circle cx="5" cy="5" r="5" fill={SPORT_COLORS[s.sport]} /></svg>}
                label={`${sportLabel(s)}${s.sport !== 'muscu' ? ` · ${subtypeLabel(s)}` : ''}`}
                description={`${formatDay(s.date)} · ${describe(s)}`}
                endContent={
                  <VStack gap={0} hAlign="end">
                    <Text weight="semibold" hasTabularNumbers>{fmt(sessionLoad(s))}</Text>
                    <Text size="3xs" color="secondary">{`effort ${s.effort}`}</Text>
                  </VStack>
                } />
            ))}
          </List>
        )}
        {list.length > shown && (
          <HStack hAlign="center">
            <Button label={`Voir plus (${list.length - shown})`} variant="ghost" onClick={() => setShown(shown + PAGE)} />
          </HStack>
        )}
      </Tile>

      <SessionForm isOpen={Boolean(editing)} initial={editing} sessions={sessions} onClose={() => setEditing(null)} sports={sports} />
      {openWorkout && (
        <WorkoutDialog workout={openWorkout} hasExplanations={features.conseils} onClose={() => setOpenWorkout(null)} onLog={setEditing}
          onSave={() => {}} onRemove={() => {}} isReadOnly />
      )}
    </VStack>
  );
}
