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
import { Footprints, Dumbbell, Trophy, Bike, HeartPulse, UserRound, ChevronRight, Moon, Flag, CalendarDays, Upload, PlayCircle, Thermometer, Sunrise, Sparkles, Flame, Wind, Check, CalendarPlus, PauseCircle, Plus } from 'lucide-react';
import { QuickRate } from '../ui/QuickRate.jsx';
import { GuardBanner, PauseBanner, PauseDialog, CycleEndCard, FuelDialog, PainTrends, raceMinutes } from '../ui/Coach.jsx';
import { injuryGuard, logPains, cyclePhase } from '../lib/guard.js';
import { pauseProgram, resumeProgram, isCycleOver, programEnd } from '../lib/pause.js';
import { needsFuel } from '../lib/fuel.js';
import { RunMode } from '../ui/RunMode.jsx';
import { ImportActivity } from '../ui/ImportActivity.jsx';
import { Bib } from '../ui/Bib.jsx';
import { Recap } from '../ui/Recap.jsx';
import { ShareCard } from '../ui/ShareCard.jsx';
import { earnedMedals, monthRecap, monthName } from '../lib/medals.js';
import { storyMois } from '../lib/stories.js';
import { Chips } from '../ui/Chips.jsx';
import { CountUp } from '../ui/Anim.jsx';
import { WeatherPicker } from './GearPage.jsx';
import { adaptItem, checkinLevel, hardYesterday } from '../lib/adapt.js';
import { manualWeather, fetchWeather } from '../lib/weather.js';
import { Stories, StoryButton } from '../ui/Stories.jsx';
import { FabMenu } from '../ui/FabMenu.jsx';
import { Ring } from '../ui/Ring.jsx';
import { WeekHero, GoalCard } from '../ui/WeekHero.jsx';
import { ChronoForecast } from '../ui/ChronoForecast.jsx';
import { weekIndexOf } from '../lib/program.js';
import { BodyMap } from '../ui/BodyMap.jsx';
import { FinishLine } from '../ui/FinishLine.jsx';
import { LiveSession } from '../ui/LiveSession.jsx';
import { Dot, kindColor } from '../ui/Hybrid.jsx';
import { SessionForm } from '../ui/SessionForm.jsx';
import { WorkoutDialog, sessionFromWorkout } from '../ui/Workout.jsx';
import { buildRenfo, FOCUS, focusRotation, ROUTINES, routineSeconds } from '../lib/renfo.js';
import { MobilityPlayer } from '../ui/MobilityPlayer.jsx';
import { PlanDialog } from '../ui/PlanDialog.jsx';
import { showToast } from '../ui/Toast.jsx';
import { upsertPlan } from '../lib/planning.js';
import { weekDays, otherSportName } from '../lib/hybrid.js';
import { formRatio } from '../lib/load.js';
import { upcomingGoals } from '../lib/goals.js';
import { emptySession, sortByDateDesc, sportLabel, subtypeLabel, weekSummary } from '../lib/sessions.js';
import { today as todayFn, addDays, startOfWeek, formatDay, formatDuration, diffDays, startOfMonth, addMonths } from '../lib/dates.js';
import { DAYS, predictTime, formatTime } from '../lib/profile.js';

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

export function TodayPage({ sessions, goals, features, profile, program, templates, sports, prefs, setPrefs, onOpenProfile, go, gear, saveGear, wallImage, isSimple = false, planning = null, savePlanning = null, saveProgram = null }) {
  const t = todayFn();
  const monday = startOfWeek(t);
  const [log, setLog] = useState(null);
  const [open, setOpen] = useState(null);
  const [live, setLive] = useState(null);
  const [pain, setPain] = useState(false);
  const [showDetails, setShowDetails] = useState(Boolean(features.conseils));
  const [rate, setRate] = useState(null);
  const [recap, setRecap] = useState(null);
  const [story, setStory] = useState(null);
  const [runMode, setRunMode] = useState(false);
  const [importing, setImporting] = useState(false);
  const [bib, setBib] = useState(false);
  const [editWeather, setEditWeather] = useState(false);
  const [pausing, setPausing] = useState(false);
  const [fuel, setFuel] = useState(null);
  const [chrono, setChrono] = useState(false);
  const days = useMemo(() => weekDays({ program: features.programme ? program : null, profile, sessions, monday, today: t, planning }), [program, profile, sessions, monday, t, features.programme, planning]);
  const todayItems = days.find((d) => d.date === t).items;
  const tomorrow = useMemo(() => {
    const d = addDays(t, 1);
    if (d >= addDays(monday, 7)) return weekDays({ program: features.programme ? program : null, profile, sessions, monday: addDays(monday, 7), today: t, planning })[0].items;
    return days.find((x) => x.date === d).items;
  }, [days, t, monday, program, profile, sessions, features.programme]);
  const main = todayItems.find((x) => x.state !== 'faite' && !x.isRace) || todayItems[0];

  // Adaptations du jour : check-in du matin, douleurs, météo, grosse séance la veille.
  const pains = prefs.pains?.date === t ? prefs.pains.zones : {};
  const checkin = prefs.checkin?.date === t ? prefs.checkin : null;
  const weather = manualWeather(prefs, t);
  useEffect(() => {
    const place = prefs.weather_place;
    if (!place || weather?.source === 'auto') return undefined;
    let off = false;
    fetchWeather(place).then((w) => { if (!off) setPrefs({ weather: { ...w, date: t } }); }).catch(() => {});
    return () => { off = true; };
  }, [prefs.weather_place?.lat, t]); // eslint-disable-line react-hooks/exhaustive-deps
  const guard = useMemo(() => injuryGuard(sessions, t, { painLog: prefs.pain_log }), [sessions, t, prefs.pain_log]);
  const cycle = cyclePhase(prefs.cycle, t);
  const ctx = { checkin, pains, weather, yesterdayHard: hardYesterday(sessions, t, profile), guard: guard.level, cycle };
  const adapted = main ? adaptItem(main, ctx) : null;
  const level = checkinLevel(checkin);
  const setCheck = (patch) => setPrefs({ checkin: { sleep: checkin?.sleep ?? null, legs: checkin?.legs ?? null, ...patch, date: t } });
  const yesterday = addDays(t, -1);
  const yItems = yesterday >= monday ? days.find((d) => d.date === yesterday)?.items || [] : weekDays({ program: features.programme ? program : null, profile, sessions, monday: startOfWeek(yesterday), today: t, planning })[6].items;
  const toConfirm = yItems.filter((x) => x.state === 'manquee' && !x.isRace && x.kind !== 'muscu' && !(prefs.dismissed || []).includes(x.key));

  // Ligne d'arrivée : toutes les séances prévues de la semaine sont faites.
  const planned = days.flatMap((d) => d.items).filter((x) => x.source !== 'libre' && !x.isRace);
  const weekDone = planned.length > 0 && planned.every((x) => x.state === 'faite');
  const [celebrate, setCelebrate] = useState(false);
  useEffect(() => {
    if (weekDone && prefs.celebrated_week !== monday) { setCelebrate(true); setPrefs({ celebrated_week: monday }); }
  }, [weekDone, monday, prefs.celebrated_week]); // eslint-disable-line react-hooks/exhaustive-deps
  const [routine, setRoutine] = useState(null);
  const [planEdit, setPlanEdit] = useState(null);
  const closeCelebrate = useCallback(() => setCelebrate(false), []);

  // Séance de renfo construite selon le matériel, les douleurs du jour et le thème prévu.
  const startRenfo = (w, extra = null) => {
    const r = buildRenfo({ focus: FOCUS[w?.template] ? w.template : focusRotation(sports)[0], equip: prefs?.renfo?.equip, level: profile?.level,
      pains: prefs?.pains?.date === todayFn() ? prefs.pains.zones : {}, minutes: w?.duration_min || 25 });
    setLive({ name: r.name, exercises: r.exercises, extra });
  };
  const doItem = (it) => {
    if (it.kind === 'muscu' && it.state !== 'faite') return startRenfo(it === main && adapted?.template ? { ...it.workout, template: adapted.template } : it.workout);
    if (it.kind === 'muscu' && it.source === 'prevu' && it.state !== 'faite') return startRenfo({ template: it.subtype, duration_min: it.duration }, { plan_id: it.plan.id });
    if (it.state !== 'faite' && (it.source === 'programme' || it.source === 'fixe' || it.source === 'prevu')) return setRate(it);
    if (it.source === 'programme') return setLog(sessionFromWorkout(it.workout));
    if (it.source === 'fixe') return setLog({ ...emptySession(it.kind, it.date), subtype: it.subtype, duration_min: it.duration, effort: it.effort });
    return setLog(it.session);
  };

  const race = features.objectifs ? upcomingGoals(goals, t)[0] : null;
  const cards = [];
  if (main) {
    const done = main.state === 'faite';
    const a = !done && adapted?.changed ? adapted : null;
    const LV = { vert: 'Feu vert', orange: 'Version allégée', rouge: 'On lève le pied' };
    cards.push({
      key: 'today', bg: a?.level === 'rouge' ? GRAD.rest : GRAD[main.kind] || GRAD.course,
      kicker: done ? 'Fait aujourd\'hui' : adapted?.level ? `À faire aujourd'hui · ${LV[adapted.level]}` : 'À faire aujourd\'hui',
      art: <Art kind={main.isRace ? 'race' : a?.level === 'rouge' ? 'rest' : main.kind} />, big: a ? a.title : main.title,
      text: [(a ? a.duration : main.duration) ? formatDuration(a ? a.duration : main.duration) : null, showDetails ? (a ? a.details : main.details) : null, ...(done ? [] : adapted?.notes || [])].filter(Boolean).join(' · '),
      actions: [
        !done && !main.isRace && main.kind === 'course' && a?.level !== 'rouge' && <StoryButton key="run" label="Je sors courir" onClick={() => setRunMode(true)} />,
        !done && !main.isRace && <StoryButton key="go" isGhost={main.kind === 'course' && a?.level !== 'rouge'} label={main.kind === 'muscu' ? 'Démarrer' : 'C\'est fait'} onClick={() => doItem(main)} />,
        !done && needsFuel(main, weather?.temp) && <StoryButton key="f" isGhost label="Ravitos" onClick={() => setFuel({ title: main.title, minutes: (a ? a.duration : main.duration) || (main.isRace && race ? raceMinutes(race, profile) : 60), intensity: main.isRace ? 'course' : main.isQuality ? 'soutenu' : 'facile' })} />,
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
  if (race) {
    const pred = profile?.paces?.vdot && race.distance_km && !race.elevation_m ? `objectif possible ${formatTime(predictTime(profile.paces.vdot, race.distance_km * 1000))}` : null;
    cards.push({
      key: 'race', bg: GRAD.race, kicker: race.name, art: <Art kind="race" />, big: race.date === t ? 'Jour J !' : `J-${diffDays(t, race.date)}`,
      text: [formatDay(race.date), race.distance_km && `${km(race.distance_km)} km`, race.elevation_m && `${race.elevation_m} m D+`, pred].filter(Boolean).join(' · '),
      actions: [<StoryButton key="b" label="Mon dossard" onClick={() => setBib(true)} />, <StoryButton key="f" isGhost label="Ravitos" onClick={() => setFuel({ title: race.name, minutes: raceMinutes(race, profile), intensity: 'course' })} />, <StoryButton key="g" isGhost label="Mes progrès" onClick={() => go('progres')} />],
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
    big: wk.distance_km ? <CountUp value={wk.distance_km} format={(v) => `${km(v)} km`} /> : `${wk.count} séance${wk.count > 1 ? 's' : ''}`,
    text: `${wk.count} séance${wk.count > 1 ? 's' : ''} · ${formatDuration(wk.duration_min)}${planned.length ? ` · ${planned.filter((x) => x.state === 'faite').length}/${planned.length} prévues faites` : ''}`,
    actions: [<StoryButton key="s" label="Voir ma semaine" onClick={() => go('semaine')} />],
  });

  const sportEntries = (onPick) => [
    { label: 'Course', icon: Footprints, color: kindColor('course'), onClick: () => onPick('course') },
    { label: 'Renfo', icon: Dumbbell, color: kindColor('muscu'), onClick: () => onPick('muscu') },
    sports.includes('basket') && { label: 'Basket', icon: Trophy, color: kindColor('basket'), onClick: () => onPick('basket') },
    sports.includes('autre') && { label: otherSportName(profile?.answers), icon: Bike, color: kindColor('autre'), onClick: () => onPick('autre') },
  ].filter(Boolean);
  const fab = [
    { label: 'Séance faite', icon: Check, color: '#2fbf71', children: sportEntries((sp) => setLog(emptySession(sp, t))) },
    savePlanning && { label: 'Séance à prévoir', icon: CalendarPlus, color: 'var(--color-accent)', children: sportEntries((sp) => setPlanEdit({ sport: sp, date: addDays(t, 1) })) },
    features.muscu && { label: 'Renfo guidé', icon: PlayCircle, color: kindColor('muscu'), onClick: () => startRenfo(todayItems.find((x) => x.kind === 'muscu')?.workout) },
    { label: 'Une douleur', icon: HeartPulse, color: '#ff4d5e', onClick: () => setPain(true) },
    program && saveProgram && features.programme && { label: program.pause ? 'Reprendre mon programme' : 'Mettre en pause', icon: program.pause ? PlayCircle : PauseCircle, color: '#5d6680', onClick: () => setPausing(true) },
    !isSimple && { label: 'Importer de ma montre', icon: Upload, color: '#5b6478', onClick: () => setImporting(true) },
  ].filter(Boolean);

  const recent = sortByDateDesc(sessions).slice(0, 3);

  // Récap du mois écoulé : il arrive tout seul pendant la première semaine du mois.
  const lastMonth = addMonths(startOfMonth(t), -1);
  const showRecap = Number(t.slice(8, 10)) <= 7 && prefs.recap_seen !== lastMonth
    && sessions.some((s) => s.date >= lastMonth && s.date < startOfMonth(t));
  const openRecap = () => {
    const medals = earnedMedals(sessions, { gear, profile, program, today: t });
    setRecap(monthRecap(sessions, lastMonth, gear, { goals, medals }));
    setPrefs({ recap_seen: lastMonth });
  };

  const heroProg = features.programme && program?.weeks && program?.start ? program : null;

  return (
    <VStack gap={4}>
      <WeekHero monday={monday} prenom={profile?.answers?.prenom}
        doneMin={wk.duration_min || 0} plannedMin={planned.reduce((n, x) => n + (x.duration || 0), 0)}
        doneCount={planned.length ? planned.filter((x) => x.state === 'faite').length : wk.count} plannedCount={planned.length}
        weekNo={heroProg ? Math.min(heroProg.weeks, Math.max(1, weekIndexOf(heroProg, t) + 1)) : null} weeks={heroProg?.weeks} />

      {!profile && (
        <Card padding={4}>
          <VStack gap={3}>
            <HStack gap={3} vAlign="center"><Icon icon={UserRound} color="accent" /><Text>Configure ton profil pour un programme à ton niveau.</Text></HStack>
            <HStack><Button label="Configurer mon profil" variant="primary" onClick={onOpenProfile} /></HStack>
          </VStack>
        </Card>
      )}

      {main && main.state !== 'faite' && !main.isRace && (!checkin || checkin.sleep == null || checkin.legs == null) && (
        <div className="ms-light"><Card padding={4}>
          <VStack gap={3}>
            <HStack gap={2} vAlign="center"><Icon icon={Sunrise} color="accent" /><Text weight="semibold" size="lg">Comment ça va ce matin ?</Text></HStack>
            <Chips label="Ta nuit" value={checkin?.sleep ?? null} onChange={(v) => setCheck({ sleep: v })}
              options={[{ value: 2, label: 'Bonne', color: '#2fbf71' }, { value: 1, label: 'Moyenne', color: '#f2c14e' }, { value: 0, label: 'Mauvaise', color: '#ff5d6e' }]} />
            <Chips label="Tes jambes" value={checkin?.legs ?? null} onChange={(v) => setCheck({ legs: v })}
              options={[{ value: 2, label: 'Fraîches', color: '#2fbf71' }, { value: 1, label: 'Lourdes', color: '#f2c14e' }, { value: 0, label: 'Douleur', color: '#ff5d6e' }]} />
            {cycle && (
              <HStack gap={2} hAlign="between" vAlign="center" wrap="wrap">
                <Text size="sm" color="secondary">{`${cycle.label} · jour ${cycle.day}`}</Text>
                {cycle.key !== 'regles' && <Button label="Mes règles ont commencé" size="sm" variant="ghost" onClick={() => setPrefs({ cycle: { ...prefs.cycle, start: t } })} />}
              </HStack>
            )}
          </VStack>
        </Card></div>
      )}
      {level && (
        <div className="ms-pop" role="status" style={{ padding: '12px 16px', borderRadius: 16, fontWeight: 600, color: level === 'orange' ? '#1b1400' : '#fff', background: { vert: '#2fbf71', orange: '#f2c14e', rouge: '#ff5d6e' }[level], display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between' }}>
          <span>{{ vert: 'Feu vert : séance comme prévu.', orange: 'Feu orange : séance allégée.', rouge: 'Feu rouge : on lève le pied aujourd\'hui.' }[level]}</span>
          <button type="button" onClick={() => setPrefs({ checkin: null })} style={{ border: 0, background: 'rgba(0,0,0,.15)', color: 'inherit', borderRadius: 10, minHeight: 36, padding: '0 10px', font: 'inherit', cursor: 'pointer' }}>Refaire</button>
        </div>
      )}

      {program && features.programme && <PauseBanner program={program} onOpen={() => setPausing(true)} />}
      {program && features.programme && saveProgram && isCycleOver(program, t) && prefs.cycle_seen !== programEnd(program) && (
        <CycleEndCard program={program} sessions={sessions} goals={goals} profile={profile} today={t}
          onChain={async (p) => { await saveProgram(p); setPrefs({ cycle_seen: programEnd(program) }); showToast({ text: `Nouveau programme : ${p.name}` }); }}
          onDismiss={() => setPrefs({ cycle_seen: programEnd(program) })} />
      )}
      <GuardBanner guard={guard} log={prefs.pain_log} today={t} />

      {showRecap && (
        <button type="button" onClick={openRecap} className="ms-pop"
          style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderRadius: 18, color: '#fff', background: 'linear-gradient(135deg, #3d7bff, #8b5cf6)' }}>
          <Icon icon={Sparkles} color="inherit" />
          <span style={{ flex: 1, fontWeight: 700 }}>{`Ton récap de ${monthName(lastMonth)} est prêt`}</span>
          <span style={{ fontWeight: 800 }}>Voir</span>
        </button>
      )}

      <Stories cards={cards} />
      {race && <GoalCard goal={race} today={t} onForecast={() => setChrono(true)} onOpen={features.programme && program ? () => go('programme') : () => go('progres', 'objectifs')} />}
      {chrono && race && <ChronoForecast goal={race} profile={profile} onClose={() => setChrono(false)} onPlan={features.programme && program ? () => { setChrono(false); go('programme'); } : null} />}
      {main && main.state !== 'faite' && !main.isRace && ['course', 'basket', 'autre'].includes(main.kind) && level !== 'rouge' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {[['echauffement', 'Avant', Flame], ['retour', 'Après', Wind]].map(([k, when, Ic]) => (
            <button key={k} type="button" onClick={() => setRoutine(ROUTINES[k])}
              style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 16, border: '1px solid var(--color-border)', background: 'var(--color-background-muted)', color: 'inherit', font: 'inherit', textAlign: 'start', cursor: 'pointer' }}>
              <span style={{ color: '#4fd1c5', display: 'grid' }}><Icon icon={Ic} color="inherit" /></span>
              <span><span style={{ display: 'block', fontSize: 12, color: 'var(--color-text-secondary)' }}>{when}</span>
                <span style={{ display: 'block', fontWeight: 700 }}>{`${k === 'echauffement' ? 'Échauffement' : 'Étirements'} ${Math.round(routineSeconds(ROUTINES[k]) / 60)} min`}</span></span>
            </button>
          ))}
        </div>
      )}

      {!isSimple && main && main.kind === 'course' && main.state !== 'faite' && (
        <Card padding={4}>
          <VStack gap={3}>
            <HStack hAlign="between" vAlign="center">
              <HStack gap={2} vAlign="center"><Icon icon={Thermometer} color="accent" /><Text weight="semibold">{weather ? `${Math.round(weather.temp)} °C${weather.rain ? ' · pluie' : ''}${weather.wind ? ' · vent' : ''}` : 'Quel temps fait-il ?'}</Text></HStack>
              <Button label={editWeather ? 'OK' : weather ? 'Changer' : 'Indiquer'} variant="ghost" size="sm" onClick={() => setEditWeather(!editWeather)} />
            </HStack>
            {editWeather && <WeatherPicker weather={weather || { temp: 10 }} onChange={(w) => setPrefs({ weather: { ...w, date: t, source: 'manuel' } })} />}
            {weather && <Text type="supporting" color="secondary">La séance du jour en tient compte (chaleur, gel, pluie, vent).</Text>}
          </VStack>
        </Card>
      )}

      {toConfirm.map((x) => (
        <Card key={x.key} padding={4}>
          <VStack gap={3}>
            <HStack gap={2} vAlign="center"><Dot kind={x.kind} /><Text weight="semibold">{`Hier : ${x.title}${x.duration ? ` · ${formatDuration(x.duration)}` : ''}. Tu l'as fait ?`}</Text></HStack>
            <HStack gap={2}>
              <Button label="Oui, je note" variant="primary" onClick={() => setRate(x)} />
              <Button label="Non" variant="ghost" onClick={() => setPrefs({ dismissed: [...(prefs.dismissed || []).slice(-30), x.key] })} />
            </HStack>
          </VStack>
        </Card>
      ))}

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

      <div className="ms-light"><Card padding={4}>
        <VStack gap={3}>
          <HStack hAlign="between" vAlign="center">
            <Text weight="semibold" size="lg">Ma semaine</Text>
            <Button label="Ouvrir" variant="ghost" size="sm" icon={<Icon icon={ChevronRight} />} onClick={() => go('semaine')} />
          </HStack>
          <div role="button" tabIndex={0} aria-label="Ouvrir ma semaine" onClick={() => go('semaine')} onKeyDown={(e) => e.key === 'Enter' && go('semaine')}
            style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 4, cursor: 'pointer' }}>
            {days.map((d) => {
              const isToday = d.date === t;
              const main = d.items[0];
              const done = main && (main.state === 'faite' || main.source === 'libre');
              const c = main ? kindColor(main.kind) : 'transparent';
              return (
                <div key={d.date} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '8px 0 10px', borderRadius: 16, background: isToday ? 'color-mix(in srgb, var(--color-accent) 16%, transparent)' : 'transparent' }}>
                  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.02em', color: isToday ? 'var(--color-text-accent)' : 'var(--color-text-secondary)' }}>{DAYS[d.dow].slice(0, 1)}</span>
                  <span style={{ position: 'relative', width: 30, height: 30, borderRadius: 30, display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 800, fontVariantNumeric: 'tabular-nums',
                    background: done ? c : 'transparent', color: done ? '#fff' : 'var(--color-text-primary)',
                    boxShadow: main && !done ? `inset 0 0 0 2px ${c}` : 'none', opacity: main ? 1 : 0.45 }}>
                    {done ? <Icon icon={Check} size="xs" color="inherit" /> : Number(d.date.slice(8))}
                  </span>
                  <span style={{ display: 'flex', gap: 3, height: 5 }}>
                    {d.items.slice(1, 3).map((x) => <span key={x.key} style={{ width: 5, height: 5, borderRadius: 5, background: kindColor(x.kind) }} />)}
                  </span>
                </div>
              );
            })}
          </div>
        </VStack>
      </Card></div>

      <button type="button" className="ms-add" onClick={() => (savePlanning ? setPlanEdit({ sport: 'course', date: t }) : setLog(emptySession('course', t)))}
        style={{ minHeight: 56, borderRadius: 18, border: '1px solid var(--color-border)', background: 'var(--color-background-card)', color: 'var(--color-text-primary)', font: 'inherit', fontWeight: 700, fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer' }}>
        <Icon icon={Plus} color="inherit" /> Ajouter une séance
      </button>

      {!isSimple && recent.length > 0 && (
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
      {open && <WorkoutDialog workout={open} hasExplanations program={program} adapted={open === main?.workout ? adapted : null} guard={guard} cycle={cycle} onClose={() => setOpen(null)} onLog={(s) => setLog(s)} onSave={() => {}} onRemove={() => {}} isReadOnly />}
      {live && <LiveSession {...live} onClose={() => setLive(null)} />}
      {rate && <QuickRate item={rate} profile={profile} gear={gear} sessions={sessions} adapted={rate === main ? adapted : null} onClose={() => setRate(null)} onDetails={(s) => { setRate(null); setLog(s); }} />}
      {planEdit && <PlanDialog plan={planEdit} sports={sports} onClose={() => setPlanEdit(null)} onDelete={() => {}}
        onSave={(pl) => { savePlanning(upsertPlan(planning, pl)); showToast({ text: `Séance prévue le ${formatDay(pl.date)} : retrouve-la dans Semaine` }); }} />}
      {routine && <MobilityPlayer routine={routine} onClose={() => setRoutine(null)} />}
      {runMode && main && <RunMode item={main} adapted={adapted?.changed || adapted?.notes?.length ? adapted : null} profile={profile} gear={gear} sessions={sessions} weather={weather} prefs={prefs} onClose={() => setRunMode(false)} />}
      {recap && <Recap recap={recap} onClose={() => setRecap(null)} onShare={() => { setStory({ mois: storyMois(recap, profile?.answers?.prenom) }); setRecap(null); }} />}
      {story && <ShareCard contents={story} initial="mois" image={wallImage} onClose={() => setStory(null)} />}
      {importing && <ImportActivity gear={gear} saveGear={saveGear} sessions={sessions} onClose={() => setImporting(false)} />}
      {bib && race && <Bib goal={race} profile={profile} program={program} sessions={sessions} today={t} wallImage={wallImage} gear={gear} saveGear={saveGear} onClose={() => setBib(false)} />}
      {pain && (
        <Dialog isOpen onOpenChange={(o) => !o && setPain(false)} width="min(26rem, 100vw)" maxHeight="94dvh">
          <DialogHeader onOpenChange={(o) => !o && setPain(false)} title="Où as-tu mal ?" subtitle="Le renfo du jour s'adapte à ce que tu signales" />
          <VStack gap={4} padding={4}>
            <BodyMap value={pains} onChange={(z) => setPrefs(logPains(prefs, t, z))} />
            <PainTrends log={prefs.pain_log} today={t} compact />
            <HStack hAlign="end"><Button label="C'est noté" variant="primary" onClick={() => setPain(false)} /></HStack>
          </VStack>
        </Dialog>
      )}
      {fuel && <FuelDialog {...fuel} temp={weather?.temp ?? null} onClose={() => setFuel(null)} />}
      {pausing && program && saveProgram && <PauseDialog program={program} today={t} onClose={() => setPausing(false)}
        onPause={(d, r) => { saveProgram(pauseProgram(program, d, r)); showToast({ text: 'Programme en pause' }); }}
        onResume={(d) => { const p = resumeProgram(program, d); saveProgram(p); showToast({ text: p.reprise ? `Reprise progressive sur ${p.reprise.steps.length} semaine${p.reprise.steps.length > 1 ? 's' : ''}` : 'Programme repris' }); }} />}
      {celebrate && <FinishLine text="Toutes les séances prévues de la semaine sont faites. Bravo !" onClose={closeCelebrate} />}
    </VStack>
  );
}
