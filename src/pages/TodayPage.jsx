// Aujourd'hui : une seule chose à faire, en cartes façon stories, puis demain, la semaine en mini-frise,
// les dernières séances. Bouton + en éventail pour tout noter.
import { useState, useMemo, useCallback, useEffect } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Card } from '@astryxdesign/core/Card';
import { List, ListItem } from '@astryxdesign/core/List';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Footprints, Dumbbell, Trophy, Bike, HeartPulse, UserRound, ChevronRight, Moon, Flag, CalendarDays } from 'lucide-react';
import { Stories, StoryButton } from '../ui/Stories.jsx';
import { FabMenu } from '../ui/FabMenu.jsx';
import { Ring } from '../ui/Ring.jsx';
import { BodyMap } from '../ui/BodyMap.jsx';
import { FinishLine } from '../ui/FinishLine.jsx';
import { LiveSession } from '../ui/LiveSession.jsx';
import { Dot, kindColor } from '../ui/Hybrid.jsx';
import { SessionForm } from '../ui/SessionForm.jsx';
import { WorkoutDialog, sessionFromWorkout } from '../ui/Workout.jsx';
import { weekDays, otherSportName } from '../lib/hybrid.js';
import { formRatio } from '../lib/load.js';
import { upcomingGoals } from '../lib/goals.js';
import { emptySession, sortByDateDesc, sportLabel, subtypeLabel, weekSummary } from '../lib/sessions.js';
import { today as todayFn, addDays, startOfWeek, formatDay, formatDuration, diffDays } from '../lib/dates.js';
import { DAYS, predictTime, formatTime } from '../lib/profile.js';
import { STARTER_TEMPLATES } from '../lib/exercises.js';

const km = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const ART = { course: Footprints, muscu: Dumbbell, basket: Trophy, autre: Bike, rest: Moon, race: Flag, week: CalendarDays };
const Art = ({ kind }) => {
  const C = ART[kind] || Footprints;
  return <C size={150} strokeWidth={1.2} color="#fff" style={{ opacity: 0.32, marginTop: 24 }} data-anim="" className="ms-pop" />;
};
const GRAD = {
  course: 'radial-gradient(130% 100% at 100% 0%, #6f9dff 0%, #3d7bff 40%, #1d3c9a 100%)',
  muscu: 'radial-gradient(130% 100% at 100% 0%, #c9a4ff 0%, #8f52f0 45%, #46208f 100%)',
  basket: 'radial-gradient(130% 100% at 100% 0%, #ffb27a 0%, #ff8a3d 45%, #a8470e 100%)',
  autre: 'radial-gradient(130% 100% at 100% 0%, #6fe3d3 0%, #22b8a6 45%, #0d6b60 100%)',
  rest: 'radial-gradient(130% 100% at 100% 0%, #5d6680 0%, #353b4d 55%, #1b1f2a 100%)',
  forme: 'radial-gradient(130% 100% at 100% 0%, #6ee7a8 0%, #22a565 45%, #0c5a35 100%)',
  race: 'radial-gradient(130% 100% at 100% 0%, #ff9bb8 0%, #f0507f 45%, #8a1840 100%)',
};

export function TodayPage({ sessions, goals, features, profile, program, templates, sports, prefs, setPrefs, onOpenProfile, go }) {
  const t = todayFn();
  const monday = startOfWeek(t);
  const [log, setLog] = useState(null);
  const [open, setOpen] = useState(null);
  const [live, setLive] = useState(null);
  const [pain, setPain] = useState(false);
  const [showDetails, setShowDetails] = useState(Boolean(features.conseils));
  const days = useMemo(() => weekDays({ program: features.programme ? program : null, profile, sessions, monday, today: t }), [program, profile, sessions, monday, t, features.programme]);
  const todayItems = days.find((d) => d.date === t).items;
  const tomorrow = useMemo(() => {
    const d = addDays(t, 1);
    if (d >= addDays(monday, 7)) return weekDays({ program: features.programme ? program : null, profile, sessions, monday: addDays(monday, 7), today: t })[0].items;
    return days.find((x) => x.date === d).items;
  }, [days, t, monday, program, profile, sessions, features.programme]);
  const main = todayItems.find((x) => x.state !== 'faite' && !x.isRace) || todayItems[0];

  // Ligne d'arrivée : toutes les séances prévues de la semaine sont faites.
  const planned = days.flatMap((d) => d.items).filter((x) => x.source !== 'libre' && !x.isRace);
  const weekDone = planned.length > 0 && planned.every((x) => x.state === 'faite');
  const [celebrate, setCelebrate] = useState(false);
  useEffect(() => {
    if (weekDone && prefs.celebrated_week !== monday) { setCelebrate(true); setPrefs({ celebrated_week: monday }); }
  }, [weekDone, monday, prefs.celebrated_week]); // eslint-disable-line react-hooks/exhaustive-deps
  const closeCelebrate = useCallback(() => setCelebrate(false), []);

  const startRenfo = (w) => {
    const tpl = templates.find((x) => x.starter === w?.template) || STARTER_TEMPLATES.find((x) => x.starter === w?.template) || templates[0] || STARTER_TEMPLATES[0];
    setLive({ name: tpl.name, exercises: tpl.exercises, templateId: tpl.id });
  };
  const doItem = (it) => {
    if (it.kind === 'muscu' && it.state !== 'faite') return startRenfo(it.workout);
    if (it.source === 'programme') return setLog(sessionFromWorkout(it.workout));
    if (it.source === 'fixe') return setLog({ ...emptySession(it.kind, it.date), subtype: it.subtype, duration_min: it.duration, effort: it.effort });
    return setLog(it.session);
  };

  const cards = [];
  if (main) {
    const done = main.state === 'faite';
    cards.push({
      key: 'today', bg: GRAD[main.kind] || GRAD.course, kicker: done ? 'Fait aujourd\'hui' : 'À faire aujourd\'hui',
      art: <Art kind={main.isRace ? 'race' : main.kind} />, big: main.title, text: [main.duration ? formatDuration(main.duration) : null, showDetails ? main.details : null].filter(Boolean).join(' · '),
      actions: [
        !done && !main.isRace && <StoryButton key="go" label={main.kind === 'muscu' ? 'Démarrer' : 'C\'est fait'} onClick={() => doItem(main)} />,
        main.details && <StoryButton key="d" isGhost label={showDetails ? 'Moins' : 'Détails'} onClick={() => setShowDetails(!showDetails)} />,
        main.source === 'programme' && <StoryButton key="w" isGhost label="Pourquoi ?" onClick={() => setOpen(main.workout)} />,
      ].filter(Boolean),
    });
  } else {
    cards.push({
      key: 'today', bg: GRAD.rest, kicker: 'Aujourd\'hui', big: 'Repos', art: <Art kind="rest" />,
      text: program && features.programme ? 'Rien de prévu : récupère, marche, étire-toi.' : 'Pas de programme : note simplement ta séance avec le bouton +.',
      actions: [!program && features.programme && <StoryButton key="p" label="Créer mon plan" onClick={() => go('programme')} />].filter(Boolean),
    });
  }
  if (features.forme) {
    const f = formRatio(sessions, t);
    const pct = f.ratio == null ? null : Math.round(Math.min(1, f.ratio / 1.5) * 100);
    cards.push({
      key: 'forme', bg: GRAD.forme, kicker: 'Ta forme', big: f.ratio == null ? 'À découvrir' : f.label,
      text: f.ratio == null ? 'Note quelques semaines de séances pour voir ta tendance.' : `Charge des 7 derniers jours : ${Math.round(f.ratio * 100)} % de ton habitude.`,
      art: <div style={{ color: '#fff' }}><Ring value={pct == null ? 0 : pct / 100} size={170} color="#fff" track="rgba(255,255,255,.25)" label={pct == null ? '—' : `${Math.round(f.ratio * 100)} %`} /></div>,
    });
  }
  const race = features.objectifs ? upcomingGoals(goals, t)[0] : null;
  if (race) {
    const pred = profile?.paces?.vdot && race.distance_km && !race.elevation_m ? `objectif possible ${formatTime(predictTime(profile.paces.vdot, race.distance_km * 1000))}` : null;
    cards.push({
      key: 'race', bg: GRAD.race, kicker: race.name, art: <Art kind="race" />, big: race.date === t ? 'Jour J !' : `J-${diffDays(t, race.date)}`,
      text: [formatDay(race.date), race.distance_km && `${km(race.distance_km)} km`, race.elevation_m && `${race.elevation_m} m D+`, pred].filter(Boolean).join(' · '),
      actions: [<StoryButton key="g" isGhost label="Voir mes progrès" onClick={() => go('progres')} />],
    });
  }
  const wk = weekSummary(sessions, t);
  cards.push({
    key: 'week', bg: 'radial-gradient(130% 100% at 100% 0%, #3a4262 0%, #23283a 55%, #12151d 100%)', kicker: 'Ta semaine',
    art: (
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', height: 150, marginTop: 30 }}>
        {days.map((d) => {
          const m = d.items.reduce((a, x) => a + x.duration, 0);
          return (
            <div key={d.date} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 26, height: Math.max(6, Math.min(120, m)), borderRadius: 8, overflow: 'hidden', display: 'flex', flexDirection: 'column', background: 'rgba(255,255,255,.2)', outline: d.date === t ? '2px solid #fff' : 'none' }}>
                {d.items.map((x) => <div key={x.key} style={{ flex: x.duration || 1, background: kindColor(x.kind), opacity: x.state === 'faite' || x.source === 'libre' ? 1 : 0.55 }} />)}
              </div>
              <span style={{ fontSize: 12, fontWeight: 600, opacity: 0.85 }}>{DAYS[d.dow]}</span>
            </div>
          );
        })}
      </div>
    ),
    big: wk.distance_km ? `${km(wk.distance_km)} km` : `${wk.count} séance${wk.count > 1 ? 's' : ''}`,
    text: `${wk.count} séance${wk.count > 1 ? 's' : ''} · ${formatDuration(wk.duration_min)}${planned.length ? ` · ${planned.filter((x) => x.state === 'faite').length}/${planned.length} prévues faites` : ''}`,
    actions: [<StoryButton key="s" label="Voir ma semaine" onClick={() => go('semaine')} />],
  });

  const fab = [
    { label: 'Course', icon: Footprints, color: kindColor('course'), onClick: () => setLog(emptySession('course', t)) },
    features.muscu && { label: 'Renfo guidé', icon: Dumbbell, color: kindColor('muscu'), onClick: () => startRenfo(todayItems.find((x) => x.kind === 'muscu')?.workout) },
    sports.includes('basket') && { label: 'Basket', icon: Trophy, color: kindColor('basket'), onClick: () => setLog(emptySession('basket', t)) },
    sports.includes('autre') && { label: otherSportName(profile?.answers), icon: Bike, color: kindColor('autre'), onClick: () => setLog(emptySession('autre', t)) },
    { label: 'Une douleur', icon: HeartPulse, color: '#ff4d5e', onClick: () => setPain(true) },
  ].filter(Boolean);

  const pains = prefs.pains?.date === t ? prefs.pains.zones : {};
  const recent = sortByDateDesc(sessions).slice(0, 3);

  return (
    <VStack gap={4}>
      <VStack gap={1}>
        <Text type="supporting" color="secondary">{formatDay(t)}</Text>
        <Heading level={1}>{profile?.answers?.prenom ? `Salut ${profile.answers.prenom}` : 'Aujourd\'hui'}</Heading>
      </VStack>

      {!profile && (
        <Card padding={4}>
          <VStack gap={3}>
            <HStack gap={3} vAlign="center"><Icon icon={UserRound} color="accent" /><Text>Configure ton profil pour un programme à ton niveau.</Text></HStack>
            <HStack><Button label="Configurer mon profil" variant="primary" onClick={onOpenProfile} /></HStack>
          </VStack>
        </Card>
      )}

      <Stories cards={cards} />

      {tomorrow.length > 0 && (
        <Card padding={4}>
          <HStack gap={3} vAlign="center">
            <Text type="supporting" color="secondary" style={{ width: 64 }}>Demain</Text>
            <VStack gap={1} style={{ flex: 1 }}>
              {tomorrow.map((x) => (
                <HStack key={x.key} gap={2} vAlign="center"><Dot kind={x.kind} /><Text weight="semibold">{`${x.title}${x.duration ? ` · ${formatDuration(x.duration)}` : ''}`}</Text></HStack>
              ))}
            </VStack>
          </HStack>
        </Card>
      )}

      <Card padding={4}>
        <VStack gap={3}>
          <HStack hAlign="between" vAlign="center">
            <Text weight="semibold" size="lg">Ma semaine</Text>
            <Button label="Ouvrir" variant="ghost" size="sm" icon={<Icon icon={ChevronRight} />} onClick={() => go('semaine')} />
          </HStack>
          <div role="button" tabIndex={0} aria-label="Ouvrir ma semaine" onClick={() => go('semaine')} onKeyDown={(e) => e.key === 'Enter' && go('semaine')}
            style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 5, cursor: 'pointer' }}>
            {days.map((d) => (
              <VStack key={d.date} gap={1} hAlign="center">
                <div style={{ width: '100%', height: 40, borderRadius: 10, display: 'flex', flexDirection: 'column', overflow: 'hidden', gap: 2, outline: d.date === t ? '2px solid var(--color-accent)' : 'none', outlineOffset: 2, background: 'var(--color-background-muted)' }}>
                  {d.items.map((x) => (
                    <div key={x.key} style={{ flex: 1, background: kindColor(x.kind), opacity: x.state === 'faite' || x.source === 'libre' ? 1 : 0.4 }} />
                  ))}
                </div>
                <Text size="3xs" color={d.date === t ? 'accent' : 'secondary'} weight="semibold">{DAYS[d.dow]}</Text>
              </VStack>
            ))}
          </div>
        </VStack>
      </Card>

      {recent.length > 0 && (
        <Card padding={4}>
          <VStack gap={2}>
            <HStack hAlign="between" vAlign="center">
              <Text weight="semibold" size="lg">Dernières séances</Text>
              <Button label="Tout voir" variant="ghost" size="sm" onClick={() => go('progres', 'seances')} />
            </HStack>
            <List hasDividers edge="flush" density="compact">
              {recent.map((s) => (
                <ListItem key={s.id} itemKey={s.id} onClick={() => setLog(s)} startContent={<Dot kind={s.sport} />}
                  label={s.sport === 'muscu' ? `Renfo${s.note ? ` · ${s.note}` : ''}` : `${sportLabel(s)} · ${subtypeLabel(s)}`}
                  description={`${formatDay(s.date)} · ${formatDuration(s.duration_min)}${s.distance_km ? ` · ${km(s.distance_km)} km` : ''}`} />
              ))}
            </List>
          </VStack>
        </Card>
      )}

      <FabMenu actions={fab} />
      <SessionForm isOpen={Boolean(log)} initial={log} sessions={sessions} onClose={() => setLog(null)} sports={sports} />
      {open && <WorkoutDialog workout={open} hasExplanations onClose={() => setOpen(null)} onLog={(s) => setLog(s)} onSave={() => {}} onRemove={() => {}} isReadOnly />}
      {live && <LiveSession {...live} onClose={() => setLive(null)} />}
      {pain && (
        <Dialog isOpen onOpenChange={(o) => !o && setPain(false)} width="min(26rem, 100vw)" maxHeight="94dvh">
          <DialogHeader onOpenChange={(o) => !o && setPain(false)} title="Où as-tu mal ?" subtitle="Le renfo du jour s'adapte à ce que tu signales" />
          <VStack gap={4} padding={4}>
            <BodyMap value={pains} onChange={(z) => setPrefs({ pains: { date: t, zones: z } })} />
            <HStack hAlign="end"><Button label="C'est noté" variant="primary" onClick={() => setPain(false)} /></HStack>
          </VStack>
        </Dialog>
      )}
      {celebrate && <FinishLine text="Toutes les séances prévues de la semaine sont faites. Bravo !" onClose={closeCelebrate} />}
    </VStack>
  );
}
