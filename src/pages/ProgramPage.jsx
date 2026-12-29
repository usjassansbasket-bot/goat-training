// Programme : proposé d'après le profil, ou construit à la main ; suivi semaine par semaine.
import { useState, useMemo } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Card } from '@astryxdesign/core/Card';
import { List } from '@astryxdesign/core/List';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Selector } from '@astryxdesign/core/Selector';
import { DateInput } from '@astryxdesign/core/DateInput';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Switch } from '@astryxdesign/core/Switch';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { ChevronLeft, ChevronRight, Sparkles, Wrench, Gauge as GaugeIcon, Plus, CalendarRange, GraduationCap, ClipboardPaste } from 'lucide-react';
import { Tile, BigNumber } from '../ui/Tile.jsx';
import { PauseDialog, PauseBanner, CycleEndCard, CycleTrack, CycleReviewDialog } from '../ui/Coach.jsx';
import { IntervalsDialog, upcomingQuality } from '../ui/Intervals.jsx';
import { pauseProgram, resumeProgram, isCycleOver, raceDuringReprise } from '../lib/pause.js';
import { upsertPlan } from '../lib/planning.js';
import { showToast } from '../ui/Toast.jsx';
import { PauseCircle, Timer } from 'lucide-react';
import { Rules } from '../ui/Hybrid.jsx';
import { WorkoutRow, WorkoutDialog } from '../ui/Workout.jsx';
import { SessionForm } from '../ui/SessionForm.jsx';
import {
  TARGETS, PHASES, WORKOUT_TYPES, buildAutoProgram, buildCustomProgram, programStatus, weekIndexOf,
  updateWorkout, removeWorkout, addWorkout, pickDays,
} from '../lib/program.js';
import { programFromCode } from '../lib/plancode.js';
import { LEVELS, DAYS_LONG, formatPace, defaultTarget } from '../lib/profile.js';
import { today, addDays, diffDays, formatDay, formatDuration } from '../lib/dates.js';

const targetOptions = Object.entries(TARGETS).map(([value, t]) => ({ value, label: t.label }));

function RaceFields({ target, setTarget, goals }) {
  const t = today();
  const races = goals.filter((g) => g.date >= t).sort((a, b) => a.date.localeCompare(b.date));
  return (
    <>
      <Selector label="Objectif" value={target.type} options={targetOptions} onChange={(v) => setTarget({ ...target, type: v })} />
      {races.length > 0 && (
        <Selector label="Pour la course" value={target.goal_id || ''} onChange={(id) => {
          const g = races.find((x) => x.id === id);
          setTarget(g ? { ...target, goal_id: g.id, date: g.date, name: g.name } : { ...target, goal_id: null, date: null, name: null });
        }} options={[{ value: '', label: 'Aucune en particulier' }, ...races.map((g) => ({ value: g.id, label: `${g.name} · ${formatDay(g.date)}` }))]} />
      )}
      {!target.goal_id && target.type !== 'forme' && (
        <DateInput label="Date de la course (facultatif)" value={target.date || ''} onChange={(v) => setTarget({ ...target, date: v || null })} />
      )}
    </>
  );
}

function initialTarget(profile, goals) {
  const t = today();
  const g = goals.filter((x) => x.date >= t && x.priority !== 'C').sort((a, b) => a.date.localeCompare(b.date))[0];
  return { type: profile ? defaultTarget(profile.answers) : 'forme', ...(g ? { goal_id: g.id, date: g.date, name: g.name } : {}) };
}

export function ProposeDialog({ profile, goals, onClose, onCreate, isReplacing }) {
  const [target, setTarget] = useState(() => initialTarget(profile, goals));
  const [start, setStart] = useState(today());
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="form" width="min(34rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title="Programme proposé"
        subtitle={`Profil ${LEVELS[profile.level].label.toLowerCase()} · ${profile.answers.frequence} séances / semaine`} />
      <VStack gap={4} padding={4}>
        <RaceFields target={target} setTarget={setTarget} goals={goals} />
        <DateInput label="Début" value={start} onChange={(v) => v && setStart(v)} />
        <Text type="supporting" color="secondary">{target.date ? 'Le programme va jusqu\'au jour de la course, avec affûtage la dernière semaine.' : `Durée : ${TARGETS[target.type].weeks} semaines.`}</Text>
 {isReplacing && <Text type="supporting" color="secondary">Il remplacera le programme actuel. Les séances notées restent.</Text>}
        <Button label="Créer le programme" variant="primary" onClick={() => onCreate(buildAutoProgram(profile, target, start))} />
      </VStack>
    </Dialog>
  );
}

/** Coller un programme sur mesure : on montre ce qu'il contient avant de l'ajouter. */
export function PasteDialog({ onClose, onCreate, isReplacing }) {
  const [code, setCode] = useState('');
  const { program, error } = useMemo(() => {
    if (!code.trim()) return {};
    try { return { program: programFromCode(code) }; } catch (e) { return { error: e.message }; }
  }, [code]);
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="form" width="min(34rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title="Coller un programme" subtitle="Un plan sur mesure, reçu sous forme de code" />
      <VStack gap={4} padding={4}>
        <TextArea label="Code du programme" placeholder="GOAT1…" rows={4} value={code} onChange={setCode} hasSpellCheck={false}
          status={error ? { type: 'error', message: error } : undefined} />
        {program && (
          <VStack gap={1}>
            <Text weight="semibold" size="lg">{program.name}</Text>
            <Text color="secondary">{`${program.weeks} semaines, ${program.workouts.length} séances, à partir du ${formatDay(program.start)}`}</Text>
          </VStack>
        )}
        {isReplacing && <Text type="supporting" color="secondary">Il remplacera le programme actuel. Les séances notées restent.</Text>}
        <Button label="Ajouter ce programme" variant="primary" isDisabled={!program} onClick={() => onCreate(program)} />
      </VStack>
    </Dialog>
  );
}

const REST = 'repos';
const dayTypeOptions = [{ value: REST, label: 'Repos' }, ...Object.entries(WORKOUT_TYPES).filter(([k]) => k !== 'competition').map(([value, label]) => ({ value, label }))];
const DEFAULT_MIN = { footing: 40, fractionne: 50, seuil: 50, cotes: 45, sortie_longue: 70 };

function defaultPattern(profile) {
  const a = profile?.answers || {};
  const n = Number(a.frequence) || 3;
  const { days, long } = pickDays(a.jours?.length ? a.jours : [1, 3, 6], n);
  const quality = days.filter((d) => d !== long).sort((x, y) => Math.abs(y - long) - Math.abs(x - long))[0];
  return Array.from({ length: 7 }, (_, d) => {
    if (!days.includes(d)) return { day: d, subtype: REST, duration_min: 40 };
    const subtype = d === long ? 'sortie_longue' : d === quality && n >= 3 && profile?.level !== 'debutant' ? 'fractionne' : 'footing';
    return { day: d, subtype, duration_min: DEFAULT_MIN[subtype] };
  });
}

export function BuilderDialog({ profile, goals, onClose, onCreate, isReplacing, onOpenLearn }) {
  const [target, setTarget] = useState(() => initialTarget(profile, goals));
  const [pattern, setPattern] = useState(() => defaultPattern(profile));
  const [weeks, setWeeks] = useState(8);
  const [progression, setProgression] = useState('5');
  const [hasRecovery, setHasRecovery] = useState(true);
  const [name, setName] = useState('');
  const [start, setStart] = useState(today());
  const active = pattern.filter((p) => p.subtype !== REST);
  const setDay = (d, patch) => setPattern(pattern.map((p) => (p.day === d ? { ...p, ...patch, ...(patch.subtype && patch.subtype !== REST ? { duration_min: DEFAULT_MIN[patch.subtype] } : {}) } : p)));
  const weekly = active.reduce((s, p) => s + (Number(p.duration_min) || 0), 0);

  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="form" width="min(36rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title="Construire mon programme" subtitle="Ta semaine type, répétée avec la progression choisie" />
      <VStack gap={4} padding={4}>
        {onOpenLearn && (
          <HStack gap={2} vAlign="center" wrap="wrap">
            <Text type="supporting" color="secondary">Besoin d'idées de séances ?</Text>
            <Button label="Voir les ressources" variant="ghost" size="sm" onClick={onOpenLearn} />
          </HStack>
        )}
        <TextInput label="Nom (facultatif)" placeholder="Prépa 10 km de printemps" value={name} onChange={setName} />
        <RaceFields target={target} setTarget={setTarget} goals={goals} />
        <VStack gap={2}>
          <Text weight="semibold">Semaine type</Text>
          {pattern.map((p) => (
            <HStack key={p.day} gap={2} vAlign="end">
              <div style={{ flex: 1, minWidth: 0 }}>
                <Selector label={DAYS_LONG[p.day][0].toUpperCase() + DAYS_LONG[p.day].slice(1)} value={p.subtype} options={dayTypeOptions} onChange={(v) => setDay(p.day, { subtype: v })} />
              </div>
              <div style={{ width: '7.5rem', flexShrink: 0 }}>
                {p.subtype !== REST && (
                  <NumberInput label="Minutes" value={p.duration_min} min={10} max={300} step={5} onChange={(v) => setDay(p.day, { duration_min: v })} />
                )}
              </div>
            </HStack>
          ))}
          <Text type="supporting" color="secondary">{`${active.length} séances · ${formatDuration(weekly)} par semaine au départ`}</Text>
        </VStack>
        {!target.date && <NumberInput label="Nombre de semaines" value={weeks} min={2} max={30} step={1} onChange={setWeeks} />}
        <VStack gap={1}>
          <Text weight="semibold">Progression chaque semaine</Text>
          <SegmentedControl value={progression} onChange={setProgression} layout="fill">
            <SegmentedControlItem value="0" label="Aucune" />
            <SegmentedControlItem value="5" label="+5 %" />
            <SegmentedControlItem value="10" label="+10 %" />
          </SegmentedControl>
        </VStack>
        <Switch label="Une semaine allégée toutes les 4 semaines" value={hasRecovery} onChange={setHasRecovery} />
        <DateInput label="Début" value={start} onChange={(v) => v && setStart(v)} />
        {isReplacing && <Text type="supporting" color="secondary">Il remplacera le programme actuel. Les séances notées restent.</Text>}
        <Button label="Créer mon programme" variant="primary" isDisabled={!active.length}
          onClick={() => onCreate(buildCustomProgram({ pattern: active, weeks, progression: Number(progression), hasRecovery, start, target, name: name.trim() || undefined }))} />
      </VStack>
    </Dialog>
  );
}

function Paces({ paces }) {
  const rows = [
    ['Footing', `${formatPace(paces.facile[0]).replace('/km', '')}–${formatPace(paces.facile[1])}`],
    ['Marathon', formatPace(paces.marathon)],
    ['Semi', formatPace(paces.semi)],
    ['Seuil', formatPace(paces.seuil)],
    ['10 km', formatPace(paces['10k'])],
    ['5 km', formatPace(paces['5k'])],
    ['VMA', `${formatPace(paces.vma)} · ${String(paces.vma_kmh).replace('.', ',')} km/h`],
  ];
  return (
    <Tile icon={GaugeIcon} title="Mes allures">
      <VStack gap={2}>
        {rows.map(([k, v]) => (
          <HStack key={k} hAlign="between"><Text color="secondary">{k}</Text><Text weight="semibold" hasTabularNumbers>{v}</Text></HStack>
        ))}
      </VStack>
    </Tile>
  );
}

function LearnCard({ onOpenLearn, isBuilding }) {
  if (!onOpenLearn) return null;
  return (
    <Card padding={5}>
      <VStack gap={3}>
        <HStack gap={2} vAlign="center"><Icon icon={GraduationCap} color="accent" /><Text weight="semibold" size="lg">Apprendre</Text></HStack>
        <Text color="secondary">{isBuilding
          ? 'Pour construire ton programme : vidéos, PDF et plans types d\'autres auteurs (FFA, coachs…), ton propre classeur de liens et le lexique.'
          : 'Vidéos, PDF et articles choisis selon ton profil, et le mode d\'emploi de l\'appli.'}</Text>
        <HStack><Button label="Ouvrir les ressources" onClick={onOpenLearn} /></HStack>
      </VStack>
    </Card>
  );
}

export function ProgramPage({ program, saveProgram, profile, sessions, goals, features, onOpenProfile, onOpenLearn, onBack, onOpenWeek, planning = null, savePlanning = null }) {
  const t = today();
  const [dialog, setDialog] = useState(null); // 'propose' | 'build'
  const [open, setOpen] = useState(null);
  const [logging, setLogging] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pausing, setPausing] = useState(false);
  const [intervals, setIntervals] = useState(false);
  const [cycleHidden, setCycleHidden] = useState(false);
  const [review, setReview] = useState(false);
  const status = useMemo(() => (program ? programStatus(program, sessions, t) : null), [program, sessions, t]);
  const currentWeek = program ? Math.min(program.weeks - 1, Math.max(0, weekIndexOf(program, t))) : 0;
  const [week, setWeek] = useState(null);
  const wk = week ?? currentWeek;

  const create = async (p) => {
    await saveProgram(p);
    setDialog(null);
    setWeek(null);
  };

  const dialogs = (
    <>
      {dialog === 'paste' && <PasteDialog onClose={() => setDialog(null)} onCreate={create} isReplacing={Boolean(program)} />}
      {dialog === 'propose' && profile && <ProposeDialog profile={profile} goals={goals} onClose={() => setDialog(null)} onCreate={create} isReplacing={Boolean(program)} />}
      {dialog === 'build' && <BuilderDialog profile={profile} goals={goals} onClose={() => setDialog(null)} onCreate={create} isReplacing={Boolean(program)}
        onOpenLearn={onOpenLearn ? () => { setDialog(null); onOpenLearn(); } : null} />}
    </>
  );

  if (!program) {
    return (
      <VStack gap={4}>
        <HStack><Button label="Semaine" variant="ghost" icon={<Icon icon={ChevronLeft} />} onClick={onBack} /></HStack>
        <Heading level={1}>Programme</Heading>
        <Card padding={5}>
          <VStack gap={3}>
            <HStack gap={2} vAlign="center"><Icon icon={Sparkles} color="accent" /><Text weight="semibold" size="lg">Me proposer un programme</Text></HStack>
            <Text color="secondary">Construit d'après ton profil : niveau, disponibilités, objectif, allures. Progression, semaines allégées et affûtage compris.</Text>
            <HStack>{profile
              ? <Button label="Me proposer un programme" variant="primary" onClick={() => setDialog('propose')} />
              : <Button label="Répondre au questionnaire" variant="primary" onClick={onOpenProfile} />}</HStack>
          </VStack>
        </Card>
        <Card padding={5}>
          <VStack gap={3}>
            <HStack gap={2} vAlign="center"><Icon icon={Wrench} color="accent" /><Text weight="semibold" size="lg">Construire mon programme</Text></HStack>
            <Text color="secondary">Choisis ta semaine type, ta progression et ta course : l'appli déroule les semaines. Chaque séance reste modifiable.</Text>
            <HStack><Button label="Construire mon programme" onClick={() => setDialog('build')} /></HStack>
          </VStack>
        </Card>
        <HStack><Button label="Coller un programme reçu" variant="ghost" icon={<Icon icon={ClipboardPaste} />} onClick={() => setDialog('paste')} /></HStack>
        <LearnCard onOpenLearn={onOpenLearn} isBuilding />
        {features.allures && profile?.paces && <Paces paces={profile.paces} />}
        {dialogs}
      </VStack>
    );
  }

  const monday = addDays(program.start, wk * 7);
  const items = status.items.filter((w) => w.date >= monday && w.date < addDays(monday, 7));
  const vol = items.reduce((s, w) => s + (w.duration_min || 0), 0);
  const phase = program.phases?.[wk];
  const raceIn = program.target?.date && program.target.date >= t ? diffDays(t, program.target.date) : null;

  return (
    <VStack gap={4}>
      <HStack><Button label="Semaine" variant="ghost" icon={<Icon icon={ChevronLeft} />} onClick={onBack} /></HStack>
      <HStack hAlign="between" vAlign="center">
        <VStack gap={1}>
          <Text type="supporting" color="secondary">{program.kind === 'auto' ? 'Programme proposé' : 'Mon programme'}</Text>
          <Heading level={1}>{program.name}</Heading>
        </VStack>
      </HStack>

      <PauseBanner program={program} onOpen={() => setPausing(true)} />
      <CycleTrack program={program} today={t} onPause={() => setPausing(true)} onReview={() => setReview(true)} />
      {raceDuringReprise(program) && <Text color="secondary">Ta course tombe pendant la reprise : vise un objectif plus prudent que prévu.</Text>}
      {isCycleOver(program, t) && !cycleHidden && (
        <CycleEndCard program={program} sessions={sessions} goals={goals} profile={profile} today={t}
          onChain={async (p) => { await saveProgram(p); showToast({ text: `Nouveau programme : ${p.name}` }); }} onDismiss={() => setCycleHidden(true)} />
      )}

      <Card padding={5}>
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="end">
            <BigNumber label="Séances faites" value={`${status.doneCount}/${status.total}`} size="2xl" />
            {raceIn != null && <BigNumber label="Course" value={`J-${raceIn}`} size="2xl" color="accent" />}
          </HStack>
          {status.adherence != null && (
            <ProgressBar label={`Assiduité ${Math.round(status.adherence * 100)} %`} value={Math.round(status.adherence * 100)} max={100} />
          )}
        </VStack>
      </Card>

      {program.rules?.length > 0 && (
        <Tile icon={CalendarRange} title="Construit autour de tes autres sports">
          <Rules rules={program.rules} />
        </Tile>
      )}
      <HStack gap={2} wrap="wrap">
        <Button label="Voir ma semaine" variant="primary" onClick={onOpenWeek} />
        <Button label="Remplacer un fractionné" variant="ghost" icon={<Icon icon={Timer} />} onClick={() => setIntervals(true)} />
      </HStack>

      {features.allures && profile?.paces && <Paces paces={profile.paces} />}
      <LearnCard onOpenLearn={onOpenLearn} isBuilding={program.kind === 'perso'} />

      <HStack gap={2} wrap="wrap">
        {profile && <Button label="Nouveau programme proposé" onClick={() => setDialog('propose')} />}
        <Button label="Construire le mien" onClick={() => setDialog('build')} />
        <Button label="Coller un programme" onClick={() => setDialog('paste')} />
        <Button label="Supprimer le programme" variant="ghost" onClick={() => setConfirmDelete(true)} />
      </HStack>

      {open && (
        <WorkoutDialog workout={open} hasExplanations={features.conseils} program={program} onClose={() => setOpen(null)}
          onLog={setLogging}
          onSave={(w) => saveProgram(w.id ? updateWorkout(program, w.id, w) : addWorkout(program, w))}
          onRemove={(w) => saveProgram(removeWorkout(program, w.id))} />
      )}
      <SessionForm isOpen={Boolean(logging)} initial={logging} sessions={sessions} onClose={() => setLogging(null)} sports={['course']} />
      <AlertDialog isOpen={confirmDelete} onOpenChange={setConfirmDelete} title="Supprimer le programme ?"
        description="Les séances déjà notées sont conservées." actionLabel="Supprimer" cancelLabel="Annuler"
        onAction={async () => { await saveProgram(null); setConfirmDelete(false); }} />
      {review && <CycleReviewDialog program={program} sessions={sessions} goals={goals} profile={profile} today={t} onClose={() => setReview(false)}
        onChain={async (p) => { await saveProgram(p); showToast({ text: `Nouveau programme : ${p.name}` }); }} />}
      {pausing && <PauseDialog program={program} today={t} onClose={() => setPausing(false)}
        onPause={(d, r) => { saveProgram(pauseProgram(program, d, r)); showToast({ text: 'Programme en pause' }); }}
        onResume={(d) => { const p = resumeProgram(program, d); saveProgram(p); showToast({ text: p.reprise ? `Reprise progressive sur ${p.reprise.steps.length} semaine${p.reprise.steps.length > 1 ? 's' : ''}` : 'Programme repris' }); }} />}
      {intervals && <IntervalsDialog paces={profile?.paces} quality={upcomingQuality(program, t)} onClose={() => setIntervals(false)}
        onPlan={(pl) => { if (savePlanning) { savePlanning(upsertPlan(planning, pl)); showToast({ text: `Séance prévue le ${formatDay(pl.date)}` }); } }}
        onReplace={(q, patch) => { saveProgram(updateWorkout(program, q.id, patch)); showToast({ text: `Séance du ${formatDay(q.date)} remplacée` }); }} />}
      {dialogs}
    </VStack>
  );
}
