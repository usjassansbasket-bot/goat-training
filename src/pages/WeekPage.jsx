// Semaine : tous les sports sur la même frise (ou la roue), équilibre de la charge, règles expliquées.
// Pincer pour zoomer : saison → semaine → jour. Garder appuyé une séance du programme puis glisser pour la déplacer.
import { useState, useMemo, useRef } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Card } from '@astryxdesign/core/Card';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { ChevronLeft, ChevronRight, Scale, Lightbulb, Share2, Settings2, Dumbbell, Check, Flag, Lock, RefreshCw } from 'lucide-react';
import { showToast } from '../ui/Toast.jsx';
import { replanMissed } from '../lib/adapt.js';
import { storySemaine, storySeance } from '../lib/stories.js';
import { sortByDateDesc } from '../lib/sessions.js';
import { Tile } from '../ui/Tile.jsx';
import { WeekStrip, WeekWheel, BalanceBar, Rules, Legend, Dot, kindColor } from '../ui/Hybrid.jsx';
import { ShareCard } from '../ui/ShareCard.jsx';
import { LiveSession } from '../ui/LiveSession.jsx';
import { SessionForm } from '../ui/SessionForm.jsx';
import { WorkoutDialog, sessionFromWorkout } from '../ui/Workout.jsx';
import { weekDays, balance, weekWarnings, KIND_ORDER } from '../lib/hybrid.js';
import { updateWorkout, removeWorkout, addWorkout, PHASES, weekIndexOf } from '../lib/program.js';
import { emptySession, weekSummary } from '../lib/sessions.js';
import { today as todayFn, addDays, startOfWeek, formatDay, formatShort, formatDuration } from '../lib/dates.js';
import { DAYS, DAYS_LONG } from '../lib/profile.js';
import { STARTER_TEMPLATES } from '../lib/exercises.js';

const LEVELS = ['saison', 'semaine', 'jour'];
const km = (v) => String(Math.round(v * 10) / 10).replace('.', ',');

function SeasonView({ program, profile, sessions, t, onPick }) {
  const first = program ? program.start : addDays(startOfWeek(t), -11 * 7);
  const n = program ? program.weeks : 16;
  const weeks = Array.from({ length: n }, (_, i) => addDays(first, i * 7));
  return (
    <VStack gap={1.5}>
      {weeks.map((mon, i) => {
        const days = weekDays({ program, profile, sessions, monday: mon, today: t });
        const isCur = mon === startOfWeek(t);
        const phase = program?.phases?.[i];
        return (
          <HStack key={mon} gap={2} vAlign="center" as="button" type="button" onClick={() => onPick(mon)}
            style={{ background: isCur ? 'var(--color-background-muted)' : 'transparent', border: 0, borderRadius: 12, padding: '6px 8px', cursor: 'pointer', font: 'inherit', color: 'inherit', textAlign: 'start' }}>
            <Text size="3xs" color={isCur ? 'accent' : 'secondary'} weight="semibold" style={{ width: 54 }}>{formatShort(mon)}</Text>
            <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 3 }}>
              {days.map((d) => (
                <div key={d.date} style={{ height: 18, borderRadius: 5, overflow: 'hidden', display: 'flex', background: 'var(--color-background-muted)' }}>
                  {d.items.map((x) => <div key={x.key} style={{ flex: 1, background: kindColor(x.kind), opacity: x.state === 'faite' || x.source === 'libre' ? 1 : x.date < t ? 0.25 : 0.5 }} />)}
                </div>
              ))}
            </div>
            <Text size="3xs" color="secondary" style={{ width: 64, textAlign: 'end' }}>{phase ? PHASES[phase].replace('Semaine ', '') : ''}</Text>
          </HStack>
        );
      })}
    </VStack>
  );
}

function DayDetail({ day, onOpen, onDo }) {
  return (
    <VStack gap={3}>
      {day.items.length === 0 && <Text color="secondary">Jour de repos. Marche, mobilité, sommeil : ça compte aussi.</Text>}
      {day.items.map((it) => (
        <Card key={it.key} padding={4}>
          <VStack gap={2}>
            <HStack gap={2.5} vAlign="center">
              <Dot kind={it.kind} size={12} />
              <Text weight="semibold" size="lg" style={{ flex: 1 }}>{it.title}</Text>
              {it.state === 'faite' && <Icon icon={Check} color="success" />}
              {it.isRace && <Icon icon={Flag} color="accent" />}
              {it.source === 'fixe' && <Icon icon={Lock} size="sm" color="secondary" />}
            </HStack>
            <Text color="secondary">{[it.duration ? formatDuration(it.duration) : null, it.source === 'fixe' ? 'créneau fixe' : it.source === 'libre' ? 'séance notée' : null, it.details].filter(Boolean).join(' · ')}</Text>
            <HStack gap={2} wrap="wrap">
              {it.state !== 'faite' && !it.isRace && <Button label={it.kind === 'muscu' ? 'Démarrer en direct' : 'C\'est fait : noter'} variant="primary" onClick={() => onDo(it)} />}
              {it.state === 'faite' && it.session && <Button label="Voir la séance" onClick={() => onDo(it)} />}
              {it.source === 'programme' && <Button label="Détails" variant="ghost" onClick={() => onOpen(it)} />}
            </HStack>
          </VStack>
        </Card>
      ))}
    </VStack>
  );
}

export function WeekPage({ program, saveProgram, profile, sessions, templates, features, sports, wallImage, go }) {
  const t = todayFn();
  const [monday, setMonday] = useState(startOfWeek(t));
  const [level, setLevel] = useState('semaine');
  const [view, setView] = useState('frise');
  const [day, setDay] = useState(t);
  const [open, setOpen] = useState(null);
  const [log, setLog] = useState(null);
  const [live, setLive] = useState(null);
  const [share, setShare] = useState(false);
  const prog = features.programme ? program : null;
  const days = useMemo(() => weekDays({ program: prog, profile, sessions, monday, today: t }), [prog, profile, sessions, monday, t]);
  const bal = balance(days);
  const warnings = weekWarnings(days);
  const rules = [...warnings, ...(prog?.rules || [])];
  const selDay = days.find((d) => d.date === day) || days[0];
  const kindsUsed = KIND_ORDER.filter((k) => days.some((d) => d.items.some((x) => x.kind === k)));
  const wkIdx = prog ? weekIndexOf(prog, monday) : -1;
  const phase = prog?.phases?.[wkIdx];

  // Pincer à deux doigts pour changer de niveau de zoom.
  const pinch = useRef(null);
  const zoom = (dir) => setLevel((l) => LEVELS[Math.max(0, Math.min(2, LEVELS.indexOf(l) + dir))]);
  const touchStart = (e) => { if (e.touches.length === 2) pinch.current = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); };
  const touchMove = (e) => {
    if (e.touches.length !== 2 || !pinch.current) return;
    const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    if (d / pinch.current > 1.3) { zoom(1); pinch.current = null; navigator.vibrate?.(10); }
    else if (d / pinch.current < 0.75) { zoom(-1); pinch.current = null; navigator.vibrate?.(10); }
  };

  const setWeek = (mon) => { setMonday(mon); setDay(mon <= t && t < addDays(mon, 7) ? t : mon); };
  const shiftDay = (n) => { const d = addDays(selDay.date, n); setDay(d); if (d < monday || d >= addDays(monday, 7)) setMonday(startOfWeek(d)); };

  const startRenfo = (w) => {
    const tpl = templates.find((x) => x.starter === w?.template) || STARTER_TEMPLATES.find((x) => x.starter === w?.template) || templates[0] || STARTER_TEMPLATES[0];
    setLive({ name: tpl.name, exercises: tpl.exercises, templateId: tpl.id });
  };
  const doItem = (it) => {
    if (it.session) return setLog(it.session);
    if (it.kind === 'muscu') return startRenfo(it.workout);
    if (it.source === 'programme') return setLog(sessionFromWorkout(it.workout));
    return setLog({ ...emptySession(it.kind, it.date), subtype: it.subtype, duration_min: it.duration, effort: it.effort });
  };
  const openItem = (it) => {
    if (it.source === 'programme') setOpen(it.workout);
    else doItem(it);
  };
  // Chaque changement du programme peut être annulé pendant 5 secondes.
  const change = (next, text) => {
    const before = prog;
    saveProgram(next);
    showToast({ text, undo: () => saveProgram(before) });
  };
  const move = (it, date) => change(updateWorkout(prog, it.workout.id, { date }), `${it.title} déplacé au ${formatDay(date)}`);
  const replan = monday === startOfWeek(t) ? replanMissed(prog, sessions, t, profile) : null;
  const applyReplan = () => {
    const parts = [
      ...replan.moved.map((m) => `${m.title} recalé au ${formatDay(m.to)}`),
      replan.replaced ? `${replan.replaced.title} à la place du footing du ${formatDay(replan.replaced.date)}` : null,
      replan.dropped.length ? `${replan.dropped.length} laissée${replan.dropped.length > 1 ? 's' : ''} de côté` : null,
    ].filter(Boolean);
    change(replan.program, parts.join(' · ') || 'Semaine réorganisée');
  };

  const name = profile?.answers?.prenom || '';
  const lastInWeek = sortByDateDesc(sessions.filter((x) => x.date >= monday && x.date <= addDays(monday, 6)))[0];
  const shareContents = {
    semaine: storySemaine(days, sessions, monday, name, prog && wkIdx >= 0 && wkIdx < prog.weeks ? prog.name : ''),
    seance: storySeance(lastInWeek, name),
  };

  return (
    <VStack gap={4}>
      <HStack hAlign="between" vAlign="center">
        <Heading level={1}>Semaine</Heading>
        <Button label="Créer ma story" isIconOnly variant="ghost" icon={<Icon icon={Share2} />} tooltip="Créer ma story" onClick={() => setShare(true)} />
      </HStack>
      {replan && (
        <Card padding={4}>
          <VStack gap={3}>
            <HStack gap={3} vAlign="center">
              <Icon icon={RefreshCw} color="accent" />
              <Text weight="semibold">{`${replan.count} séance${replan.count > 1 ? 's' : ''} manquée${replan.count > 1 ? 's' : ''} cette semaine. Pas de panique.`}</Text>
            </HStack>
            <Text color="secondary">{replan.moved.length ? `On garde le ${replan.moved[0].title.toLowerCase()} (le plus utile) et on le recale le ${formatDay(replan.moved[0].to)}, sans tout empiler sur le week-end.` : replan.replaced ? `On garde le ${replan.replaced.title.toLowerCase()} à la place d'un footing, le reste est laissé de côté.` : 'Ce n\'étaient que des séances faciles : on les laisse de côté et on repart.'}</Text>
            <HStack><Button label="Réorganiser ma semaine" variant="primary" onClick={applyReplan} /></HStack>
          </VStack>
        </Card>
      )}

      <SegmentedControl value={level} onChange={setLevel} layout="fill">
        <SegmentedControlItem value="saison" label="Saison" />
        <SegmentedControlItem value="semaine" label="Semaine" />
        <SegmentedControlItem value="jour" label="Jour" />
      </SegmentedControl>

      <div onTouchStart={touchStart} onTouchMove={touchMove} onTouchEnd={() => { pinch.current = null; }}>
        {level === 'saison' && (
          <VStack gap={3} className="ms-fade" key="saison">
            <Text type="supporting" color="secondary">{prog ? `${prog.name} · ${prog.weeks} semaines. Touche une semaine pour l'ouvrir.` : '16 dernières semaines. Touche une semaine pour l\'ouvrir.'}</Text>
            <Card padding={3}><SeasonView program={prog} profile={profile} sessions={sessions} t={t} onPick={(m) => { setWeek(m); setLevel('semaine'); }} /></Card>
            <Legend kinds={kindsUsed.length ? kindsUsed : ['course']} />
          </VStack>
        )}

        {level !== 'saison' && (
          <VStack gap={4} className="ms-fade" key="sem">
            <HStack hAlign="between" vAlign="center">
              <Button label={level === 'jour' ? 'Jour précédent' : 'Semaine précédente'} isIconOnly variant="ghost" icon={<Icon icon={ChevronLeft} />}
                onClick={() => (level === 'jour' ? shiftDay(-1) : setWeek(addDays(monday, -7)))} />
              <VStack gap={0} hAlign="center">
                <Text weight="semibold">{level === 'jour' ? `${DAYS_LONG[selDay.dow].replace(/^./, (c) => c.toUpperCase())} ${formatDay(selDay.date).replace(/^\S+ /, '')}` : `${formatShort(monday)} → ${formatShort(addDays(monday, 6))}`}</Text>
                <Text type="supporting" color="secondary">{phase ? `Semaine ${wkIdx + 1} · ${PHASES[phase]}` : monday === startOfWeek(t) ? 'Cette semaine' : ' '}</Text>
              </VStack>
              <Button label={level === 'jour' ? 'Jour suivant' : 'Semaine suivante'} isIconOnly variant="ghost" icon={<Icon icon={ChevronRight} />}
                onClick={() => (level === 'jour' ? shiftDay(1) : setWeek(addDays(monday, 7)))} />
            </HStack>

            {level === 'semaine' && (
              <>
                <SegmentedControl value={view} onChange={setView} layout="fill" size="sm">
                  <SegmentedControlItem value="frise" label="Frise" />
                  <SegmentedControlItem value="roue" label="Roue" />
                </SegmentedControl>
                {view === 'frise' ? (
                  <VStack gap={2}>
                    <WeekStrip days={days} today={t} selected={day} onSelectDay={(d) => { setDay(d); setLevel('jour'); }} onOpen={openItem} onMove={prog ? move : null} />
                    <Text type="supporting" color="secondary" justify="center">{prog ? 'Garde le doigt sur une séance et glisse-la, ou touche-la puis « Déplacer à ». Pince pour zoomer.' : 'Touche un jour pour le détail. Pince pour zoomer.'}</Text>
                  </VStack>
                ) : (
                  <VStack gap={3}>
                    <WeekWheel days={days} selected={selDay.date} today={t} onSelect={setDay} />
                    <DayDetail day={selDay} onOpen={(it) => setOpen(it.workout)} onDo={doItem} />
                  </VStack>
                )}
              </>
            )}
            {level === 'jour' && <DayDetail day={selDay} onOpen={(it) => setOpen(it.workout)} onDo={doItem} />}
          </VStack>
        )}
      </div>

      {level !== 'saison' && (
        <>
          <Tile icon={Scale} title="Équilibre des sports">
            <BalanceBar balance={bal} />
          </Tile>
          {rules.length > 0 && (
            <Tile icon={Lightbulb} title="Pourquoi ta semaine est faite comme ça">
              <Rules rules={rules} />
            </Tile>
          )}
        </>
      )}

      <HStack gap={2} wrap="wrap">
        {features.programme && <Button label={prog ? 'Gérer mon programme' : 'Créer mon programme'} icon={<Icon icon={Settings2} />} onClick={() => go('programme')} />}
        {features.muscu && <Button label="Mes séances de renfo" icon={<Icon icon={Dumbbell} />} onClick={() => go('renfo')} />}
        {prog && level !== 'saison' && <Button label="Ajouter une séance" variant="ghost" onClick={() => setOpen({ date: selDay.date, subtype: 'footing', duration_min: 40, details: '' })} />}
      </HStack>

      {open && (
        <WorkoutDialog workout={open} hasExplanations={features.conseils} onClose={() => setOpen(null)}
          onLog={(s) => (open.subtype === 'renfo' ? startRenfo(open) : setLog(s))}
          onSave={(w) => (w.id ? change(updateWorkout(prog, w.id, w), w.date !== open.date ? `Séance déplacée au ${formatDay(w.date)}` : 'Séance modifiée') : change(addWorkout(prog, w), 'Séance ajoutée'))}
          onRemove={(w) => change(removeWorkout(prog, w.id), 'Séance retirée du programme')} isReadOnly={!prog}
          moveDays={days.map((d) => ({ date: d.date, label: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'][d.dow] }))} />
      )}
      <SessionForm isOpen={Boolean(log)} initial={log} sessions={sessions} onClose={() => setLog(null)} sports={sports} />
      {live && <LiveSession {...live} onClose={() => setLive(null)} />}
      {share && <ShareCard contents={shareContents} initial="semaine" image={wallImage} onClose={() => setShare(false)} />}
    </VStack>
  );
}
