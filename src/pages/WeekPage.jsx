// Semaine : le planning. Agenda par jours (grosses cartes, poignée pour déplacer), grille horaire
// ou roue ; créneaux perso, jours pas dispo, notes, heures des séances ; export vers le calendrier.
import { useState, useMemo } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Card } from '@astryxdesign/core/Card';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { ChevronLeft, ChevronRight, Scale, Lightbulb, Share2, Settings2, Check, Flag, Lock, RefreshCw, CalendarPlus, Plus, Move } from 'lucide-react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { MoveBoard } from '../ui/MoveBoard.jsx';
import { AgendaList, HourGrid, ItemSheet, DaySheet, EventDialog } from '../ui/Planner.jsx';
import { PlanDialog } from '../ui/PlanDialog.jsx';
import { exportToCalendar, toCalItem } from '../ui/calendarExport.js';
import { EMPTY_PLANNING, upsertPlan, removePlan, setDayInfo, upsertEvent, removeEvent, setFixedOverride, dayInfo, timeLabel, DAY_STATUS } from '../lib/planning.js';
import { showToast } from '../ui/Toast.jsx';
import { replanMissed } from '../lib/adapt.js';
import { storySemaine, storySeance } from '../lib/stories.js';
import { sortByDateDesc } from '../lib/sessions.js';
import { Tile } from '../ui/Tile.jsx';
import { WeekWheel, BalanceBar, Rules, Legend, Dot, kindColor } from '../ui/Hybrid.jsx';
import { ShareCard } from '../ui/ShareCard.jsx';
import { PauseDialog, PauseBanner, CycleTrack, CycleReviewDialog } from '../ui/Coach.jsx';
import { IntervalsDialog, upcomingQuality } from '../ui/Intervals.jsx';
import { pauseProgram, resumeProgram, compressWeek, undoCompress } from '../lib/pause.js';
import { PauseCircle, Timer, Zap, Undo2 } from 'lucide-react';
import { Watch } from 'lucide-react';
import { WatchWeekDialog } from '../ui/SendToWatch.jsx';
import { itemPayload } from '../lib/watch.js';
import { LiveSession } from '../ui/LiveSession.jsx';
import { SessionForm } from '../ui/SessionForm.jsx';
import { WorkoutDialog, sessionFromWorkout } from '../ui/Workout.jsx';
import { buildRenfo, FOCUS, focusRotation } from '../lib/renfo.js';
import { weekDays, balance, weekWarnings, KIND_ORDER } from '../lib/hybrid.js';
import { updateWorkout, removeWorkout, addWorkout, PHASES, weekIndexOf } from '../lib/program.js';
import { emptySession } from '../lib/sessions.js';
import { today as todayFn, addDays, startOfWeek, formatDay, formatShort, formatDuration } from '../lib/dates.js';


function SeasonView({ program, profile, sessions, t, planning, onPick }) {
  const first = program ? program.start : addDays(startOfWeek(t), -11 * 7);
  const n = program ? program.weeks : 16;
  const weeks = Array.from({ length: n }, (_, i) => addDays(first, i * 7));
  return (
    <VStack gap={1.5}>
      {weeks.map((mon, i) => {
        const days = weekDays({ program, profile, sessions, monday: mon, today: t, planning });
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

export function WeekPage({ program, saveProgram, profile, sessions, templates, features, sports, wallImage, go, planning: storedPlanning, savePlanning, prefs = {}, goals = [] }) {
  const t = todayFn();
  const planning = { ...EMPTY_PLANNING, ...(storedPlanning || {}) };
  const [monday, setMonday] = useState(startOfWeek(t));
  const [level, setLevel] = useState('semaine');
  const [view, setView] = useState('liste');
  const [day, setDay] = useState(t);
  const [open, setOpen] = useState(null); // séance du programme à modifier / ajouter
  const [editing, setEditing] = useState(false);
  const [sheet, setSheet] = useState(null); // actions d'une séance
  const [daySheet, setDaySheet] = useState(null); // { date, time }
  const [event, setEvent] = useState(null); // créneau perso
  const [exporting, setExporting] = useState(false);
  const [toWatch, setToWatch] = useState(false);
  const [moving, setMoving] = useState(false);
  const [planEdit, setPlanEdit] = useState(null); // séance à prévoir (nouvelle ou existante)
  const [log, setLog] = useState(null);
  const [live, setLive] = useState(null);
  const [share, setShare] = useState(false);
  const prog = features.programme ? program : null;

  const days = useMemo(() => weekDays({ program: prog, profile, sessions, monday, today: t, planning }), [prog, profile, sessions, monday, t, storedPlanning]); // eslint-disable-line react-hooks/exhaustive-deps
  const nextWeek = useMemo(() => weekDays({ program: prog, profile, sessions, monday: addDays(monday, 7), today: t, planning }), [prog, profile, sessions, monday, t, storedPlanning]); // eslint-disable-line react-hooks/exhaustive-deps
  const days14 = [...days, ...nextWeek].map((d) => ({ date: d.date, dow: d.dow, status: d.status }));
  const bal = balance(days);
  const warnings = weekWarnings(days);
  const rules = [...warnings, ...(prog?.rules || [])];
  const selDay = days.find((d) => d.date === day) || days[0];
  const kindsUsed = KIND_ORDER.filter((k) => days.some((d) => d.items.some((x) => x.kind === k)));
  const wkIdx = prog ? weekIndexOf(prog, monday) : -1;
  const phase = prog?.phases?.[wkIdx];

  const setWeek = (mon) => { setMonday(mon); setDay(mon <= t && t < addDays(mon, 7) ? t : mon); };

  // Séance de renfo construite selon le matériel, les douleurs du jour et le thème prévu.
  const startRenfo = (w, extra = null) => {
    const r = buildRenfo({ focus: FOCUS[w?.template] ? w.template : focusRotation(sports)[0], equip: prefs?.renfo?.equip, level: profile?.level,
      pains: prefs?.pains?.date === todayFn() ? prefs.pains.zones : {}, minutes: w?.duration_min || 25 });
    setLive({ name: r.name, exercises: r.exercises, extra });
  };
  const doItem = (it) => {
    if (it.session) return setLog(it.session);
    if (it.kind === 'muscu') return it.source === 'prevu' ? startRenfo({ template: it.subtype, duration_min: it.duration }, { plan_id: it.plan.id }) : startRenfo(it.workout);
    if (it.source === 'programme') return setLog(sessionFromWorkout(it.workout));
    return setLog({ ...emptySession(it.kind, it.date), subtype: it.subtype, duration_min: it.duration, effort: it.effort, ...(it.source === 'prevu' ? { plan_id: it.plan.id } : {}) });
  };
  const openItem = (it) => (it.source === 'libre' ? doItem(it) : setSheet(it));

  // Chaque changement peut être annulé pendant quelques secondes.
  const change = (next, text) => {
    const before = prog;
    saveProgram(next);
    showToast({ text, undo: () => saveProgram(before) });
  };
  const changePlanning = (next, text) => {
    const before = storedPlanning || EMPTY_PLANNING;
    savePlanning(next);
    if (text) showToast({ text, undo: () => savePlanning(before) });
  };
  const statusOf = (date) => dayInfo(planning, date).status;
  const moveText = (it, date, time) => {
    const st = statusOf(date);
    return `${it.title} → ${formatDay(date)}${time ? ` à ${timeLabel(time)}` : ''}${st ? ` (${DAY_STATUS[st].label.toLowerCase()})` : ''}`;
  };
  const moveItem = (it, date, time) => {
    navigator.vibrate?.(10);
    const patch = { date, ...(time !== undefined ? { time } : {}) };
    if (it.source === 'programme') change(updateWorkout(prog, it.workout.id, patch), moveText(it, date, time));
    else if (it.source === 'fixe') changePlanning(setFixedOverride(planning, it.key, patch), `${moveText(it, date, time)}, cette fois`);
    else if (it.source === 'prevu') changePlanning(upsertPlan(planning, { ...it.plan, ...patch }), moveText(it, date, time));
  };
  const setTime = (it, time) => {
    if (it.source === 'programme') saveProgram(updateWorkout(prog, it.workout.id, { time: time || null }));
    else if (it.source === 'fixe') savePlanning(setFixedOverride(planning, it.key, { time: time || null }));
    else if (it.source === 'prevu') savePlanning(upsertPlan(planning, { ...it.plan, time: time || null }));
    setSheet((s) => s && { ...s, time });
  };
  const replan = monday === startOfWeek(t) ? replanMissed(prog, sessions, t, profile, planning) : null;
  const applyReplan = () => {
    const parts = [
      ...replan.moved.map((m) => `${m.title} recalé au ${formatDay(m.to)}`),
      replan.replaced ? `${replan.replaced.title} à la place du footing du ${formatDay(replan.replaced.date)}` : null,
      replan.dropped.length ? `${replan.dropped.length} laissée${replan.dropped.length > 1 ? 's' : ''} de côté` : null,
    ].filter(Boolean);
    change(replan.program, parts.join(' · ') || 'Semaine réorganisée');
  };

  const [review, setReview] = useState(false);
  const [pausing, setPausing] = useState(false);
  const [intervals, setIntervals] = useState(false);
  const isThisWeek = monday === startOfWeek(t);
  const compressed = prog?.compressed?.monday === startOfWeek(t);
  const busyWeek = () => {
    const res = compressWeek(prog, sessions, t);
    if (!res) return showToast({ text: 'Rien à alléger : il reste trop peu de séances cette semaine.' });
    change(res.program, `Semaine allégée : ${res.kept} gardée${res.kept > 1 ? 's' : ''}, ${res.dropped} en moins`);
  };

  const addEvent = (date, time) => setEvent({ date, start: time || '18:00', end: time ? `${String(Math.min(23, Number(time.slice(0, 2)) + 1)).padStart(2, '0')}:${time.slice(3)}` : '19:00' });

  const sendToCalendar = async (items, label) => {
    const res = await exportToCalendar(items.map(toCalItem), { name: 'GOAT Training', fileName: `goat-training-${label}.ics` });
    if (res.ok) showToast({ text: 'Fichier prêt : choisis « Calendrier » pour l\'ajouter.' });
    else if (res.reason) showToast({ text: res.reason, ms: 6000 });
  };
  const upcoming = (list) => list.flatMap((d) => d.items).filter((it) => it.state !== 'faite' && it.source !== 'libre' && it.date >= t);
  const programItems = () => {
    if (!prog) return upcoming(days);
    const last = prog.workouts.reduce((a, w) => (w.date > a ? w.date : a), t);
    const out = [];
    for (let m = startOfWeek(t); m <= last; m = addDays(m, 7)) out.push(...upcoming(weekDays({ program: prog, profile, sessions, monday: m, today: t, planning })));
    return out;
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
        <HStack gap={1}>
          <Button label="Envoyer vers mon calendrier" isIconOnly variant="ghost" icon={<Icon icon={CalendarPlus} />} tooltip="Envoyer vers mon calendrier" onClick={() => setExporting(true)} />
          <Button label="Créer ma story" isIconOnly variant="ghost" icon={<Icon icon={Share2} />} tooltip="Créer ma story" onClick={() => setShare(true)} />
        </HStack>
      </HStack>
      {prog?.reprise && <PauseBanner program={{ reprise: prog.reprise }} onOpen={() => setPausing(true)} />}
      {prog && features.programme && <CycleTrack program={prog} today={t} onPause={() => setPausing(true)} onReview={() => setReview(true)} />}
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
        <SegmentedControlItem value="semaine" label="Semaine" />
        <SegmentedControlItem value="saison" label="Saison" />
      </SegmentedControl>

      {level === 'saison' && (
        <VStack gap={3} className="ms-fade" key="saison">
          <Text type="supporting" color="secondary">{prog ? `${prog.name} · ${prog.weeks} semaines. Touche une semaine pour l'ouvrir.` : '16 dernières semaines. Touche une semaine pour l\'ouvrir.'}</Text>
          <Card padding={3}><SeasonView program={prog} profile={profile} sessions={sessions} t={t} planning={planning} onPick={(m) => { setWeek(m); setLevel('semaine'); }} /></Card>
          <Legend kinds={kindsUsed.length ? kindsUsed : ['course']} />
        </VStack>
      )}

      {level === 'semaine' && (
        <VStack gap={3} className="ms-fade" key="sem">
          <HStack hAlign="between" vAlign="center">
            <Button label="Semaine précédente" isIconOnly variant="ghost" icon={<Icon icon={ChevronLeft} />} onClick={() => setWeek(addDays(monday, -7))} />
            <VStack gap={0} hAlign="center">
              <Text weight="semibold">{`${formatShort(monday)} → ${formatShort(addDays(monday, 6))}`}</Text>
              <Text type="supporting" color="secondary">{phase ? `Semaine ${wkIdx + 1} · ${PHASES[phase]}` : monday === startOfWeek(t) ? 'Cette semaine' : ' '}</Text>
            </VStack>
            <Button label="Semaine suivante" isIconOnly variant="ghost" icon={<Icon icon={ChevronRight} />} onClick={() => setWeek(addDays(monday, 7))} />
          </HStack>
          <SegmentedControl value={view} onChange={setView} layout="fill" size="sm">
            <SegmentedControlItem value="liste" label="Jours" />
            <SegmentedControlItem value="heures" label="Heures" />
            <SegmentedControlItem value="roue" label="Roue" />
          </SegmentedControl>

          <HStack gap={2} wrap="wrap">
            <Button label="Déplacer" size="sm" icon={<Icon icon={Move} />} onClick={() => setMoving(true)} />
            <Button label="Sur ma montre" size="sm" icon={<Icon icon={Watch} />} onClick={() => setToWatch(true)} />
            {prog && isThisWeek && !prog.pause && (compressed
              ? <Button label="Annuler l'allègement" size="sm" variant="ghost" icon={<Icon icon={Undo2} />} onClick={() => change(undoCompress(prog), 'Semaine remise comme prévu')} />
              : <Button label="Semaine chargée" size="sm" icon={<Icon icon={Zap} />} onClick={busyWeek} />)}
          </HStack>
          {view === 'liste' && (
            <>
              <AgendaList days={days} today={t} onOpenItem={openItem} onOpenEvent={setEvent} onOpenDay={(date) => setDaySheet({ date })} onMove={moveItem} />
            </>
          )}
          {view === 'heures' && (
            <>
              <Text type="supporting" color="secondary">Glisse de côté pour les autres jours. Garde une séance appuyée puis déplace-la à l'heure voulue. Touche un créneau vide pour y ajouter quelque chose.</Text>
              <HourGrid days={days} today={t} onOpenItem={openItem} onOpenEvent={setEvent} onAdd={(date, time) => setDaySheet({ date, time })} onMove={moveItem} />
            </>
          )}
          {view === 'roue' && (
            <VStack gap={3}>
              <WeekWheel days={days} selected={selDay.date} today={t} onSelect={setDay} />
              <DayDetail day={selDay} onOpen={openItem} onDo={doItem} />
            </VStack>
          )}
        </VStack>
      )}

      {level === 'semaine' && (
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
        <Button label="Mes fractionnés" variant="ghost" icon={<Icon icon={Timer} />} onClick={() => setIntervals(true)} />
        <Button label="Créneau perso" variant="ghost" icon={<Icon icon={Plus} />} onClick={() => addEvent(selDay.date)} />
      </HStack>
      {review && prog && <CycleReviewDialog program={prog} sessions={sessions} goals={goals} profile={profile} today={t} onClose={() => setReview(false)}
        onChain={(np) => change(np, `Nouveau programme : ${np.name}`)} />}
      {pausing && prog && <PauseDialog program={prog} today={t} onClose={() => setPausing(false)}
        onPause={(d, r) => change(pauseProgram(prog, d, r), 'Programme en pause')}
        onResume={(d) => { const p = resumeProgram(prog, d); change(p, p.reprise ? `Reprise progressive sur ${p.reprise.steps.length} semaine${p.reprise.steps.length > 1 ? 's' : ''}` : 'Programme repris'); }} />}
      {intervals && <IntervalsDialog paces={profile?.paces} quality={upcomingQuality(prog, t)} onClose={() => setIntervals(false)}
        onPlan={(pl) => changePlanning(upsertPlan(planning, pl), `Séance prévue le ${formatDay(pl.date)}`)}
        onReplace={(q, patch) => change(updateWorkout(prog, q.id, patch), `Séance du ${formatDay(q.date)} remplacée`)} />}

      {planEdit && <PlanDialog plan={planEdit} sports={sports} onClose={() => setPlanEdit(null)}
        onSave={(pl) => changePlanning(upsertPlan(planning, pl), `${pl.id === planEdit.id ? 'Séance modifiée' : 'Séance prévue'} le ${formatDay(pl.date)}`)}
        onDelete={(pl) => changePlanning(removePlan(planning, pl.id), 'Séance retirée')} />}
      {toWatch && <WatchWeekDialog title={`Semaine du ${formatDay(monday)}`} payloads={days.flatMap((d) => d.items).map((it) => itemPayload(it, t, profile?.paces)).filter(Boolean)} onClose={() => setToWatch(false)} />}
      {moving && <MoveBoard days={days} monday={monday} today={t} onWeek={setWeek} onMove={(it, date) => moveItem(it, date)} onClose={() => setMoving(false)} />}
      {sheet && (
        <ItemSheet item={sheet} days14={days14} onClose={() => setSheet(null)} onSetTime={setTime} onMove={(it, date) => moveItem(it, date)} onDo={doItem}
          onEdit={(it) => (it.source === 'prevu' ? setPlanEdit(it.plan) : (setEditing(true), setOpen(it.workout)))}
          onRemove={(it) => (it.source === 'prevu' ? changePlanning(removePlan(planning, it.plan.id), `${it.title} retirée`) : change(removeWorkout(prog, it.workout.id), `${it.title} retiré du programme`))}
          onSkip={(it) => changePlanning(setFixedOverride(planning, it.key, { skipped: true }), `${it.title} sauté cette fois`)}
          onReset={(it) => changePlanning(setFixedOverride(planning, it.key, null), `${it.title} remis comme d'habitude`)}
          onExport={(it) => sendToCalendar([it], it.date)} />
      )}
      {daySheet && (
        <DaySheet date={daySheet.date} time={daySheet.time} info={dayInfo(planning, daySheet.date)} onClose={() => setDaySheet(null)}
          onSetInfo={(date, patch) => changePlanning(setDayInfo(planning, date, patch), patch.status !== undefined ? (patch.status ? `${formatDay(date)} : ${DAY_STATUS[patch.status].label.toLowerCase()}` : `${formatDay(date)} : dispo`) : 'Note enregistrée')}
          onAddWorkout={(date, time) => setPlanEdit({ date, time: time || null })} onAddEvent={addEvent} />
      )}
      {event && (
        <EventDialog event={event} onClose={() => setEvent(null)}
          onSave={(ev) => changePlanning(upsertEvent(planning, ev), event.id ? 'Créneau modifié' : 'Créneau ajouté')}
          onDelete={(ev, onlyDate) => changePlanning(removeEvent(planning, ev.id, onlyDate), onlyDate ? `${ev.title} retiré le ${formatDay(onlyDate)}` : `${ev.title} supprimé`)} />
      )}
      {exporting && (
        <Dialog isOpen onOpenChange={(o) => !o && setExporting(false)} width="min(30rem, 100vw)">
          <DialogHeader onOpenChange={(o) => !o && setExporting(false)} title="Vers mon calendrier" subtitle="iPhone, Google ou Outlook" />
          <VStack gap={3} padding={4}>
            <Text color="secondary">Un fichier calendrier est créé avec tes séances à venir. Sur iPhone, choisis « Calendrier » ou « Ajouter tous les événements ». Les séances sans heure arrivent en événements « journée ».</Text>
            <Button label="Les séances de cette semaine" variant="primary" onClick={() => { sendToCalendar(upcoming(days), monday); setExporting(false); }} />
            {prog && <Button label="Tout mon programme à venir" onClick={() => { sendToCalendar(programItems(), 'programme'); setExporting(false); }} />}
            <Text type="supporting" color="secondary">La synchro automatique avec le calendrier de l'iPhone (dans les deux sens) viendra avec l'appli installée depuis l'App Store.</Text>
          </VStack>
        </Dialog>
      )}
      {open && (
        <WorkoutDialog workout={open} isEditing={editing} hasExplanations={features.conseils} program={prog} onClose={() => { setOpen(null); setEditing(false); }}
          onLog={(s) => (open.subtype === 'renfo' ? startRenfo(open) : setLog(s))}
          onSave={(w) => (w.id ? change(updateWorkout(prog, w.id, w), w.date !== open.date ? `Séance déplacée au ${formatDay(w.date)}` : 'Séance modifiée') : change(addWorkout(prog, w), 'Séance ajoutée'))}
          onRemove={(w) => change(removeWorkout(prog, w.id), 'Séance retirée du programme')} isReadOnly={!prog} />
      )}
      <SessionForm isOpen={Boolean(log)} initial={log} sessions={sessions} onClose={() => setLog(null)} sports={sports} />
      {live && <LiveSession {...live} onClose={() => setLive(null)} />}
      {share && <ShareCard contents={shareContents} initial="semaine" image={wallImage} onClose={() => setShare(false)} />}
    </VStack>
  );
}
