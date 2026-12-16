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
import { TextInput } from '@astryxdesign/core/TextInput';
import { Switch } from '@astryxdesign/core/Switch';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { ChevronLeft, ChevronRight, Sparkles, Wrench, Gauge as GaugeIcon, Plus, CalendarRange, GraduationCap } from 'lucide-react';
import { Tile, BigNumber } from '../ui/Tile.jsx';
import { WorkoutRow, WorkoutDialog } from '../ui/Workout.jsx';
import { SessionForm } from '../ui/SessionForm.jsx';
import {
  TARGETS, PHASES, WORKOUT_TYPES, buildAutoProgram, buildCustomProgram, programStatus, weekIndexOf,
  updateWorkout, removeWorkout, addWorkout, pickDays,
} from '../lib/program.js';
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

function ProposeDialog({ profile, goals, onClose, onCreate, isReplacing }) {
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
 {isReplacing && <Text type="supporting" color="secondary">Il remplacera ton programme actuel. Tes séances notées restent.</Text>}
        <Button label="Créer le programme" variant="primary" onClick={() => onCreate(buildAutoProgram(profile, target, start))} />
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

function BuilderDialog({ profile, goals, onClose, onCreate, isReplacing, onOpenLearn }) {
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
        {isReplacing && <Text type="supporting" color="secondary">Il remplacera ton programme actuel. Tes séances notées restent.</Text>}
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

export function ProgramPage({ program, saveProgram, profile, sessions, goals, features, onOpenProfile, onOpenLearn }) {
  const t = today();
  const [dialog, setDialog] = useState(null); // 'propose' | 'build'
  const [open, setOpen] = useState(null);
  const [logging, setLogging] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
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
      {dialog === 'propose' && profile && <ProposeDialog profile={profile} goals={goals} onClose={() => setDialog(null)} onCreate={create} isReplacing={Boolean(program)} />}
      {dialog === 'build' && <BuilderDialog profile={profile} goals={goals} onClose={() => setDialog(null)} onCreate={create} isReplacing={Boolean(program)}
        onOpenLearn={onOpenLearn ? () => { setDialog(null); onOpenLearn(); } : null} />}
    </>
  );

  if (!program) {
    return (
      <VStack gap={4}>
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
      <HStack hAlign="between" vAlign="center">
        <VStack gap={1}>
          <Text type="supporting" color="secondary">{program.kind === 'auto' ? 'Programme proposé' : 'Mon programme'}</Text>
          <Heading level={1}>{program.name}</Heading>
        </VStack>
      </HStack>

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

      <Tile icon={CalendarRange} title={`Semaine ${wk + 1} / ${program.weeks}`} aside={phase ? PHASES[phase] : undefined}>
        <HStack hAlign="between" vAlign="center">
          <Button label="Semaine précédente" isIconOnly variant="ghost" icon={<Icon icon={ChevronLeft} />} isDisabled={wk <= 0} onClick={() => setWeek(wk - 1)} />
          <VStack gap={0} hAlign="center">
            <Text weight="semibold">{`${formatDay(monday)} → ${formatDay(addDays(monday, 6))}`}</Text>
            <Text type="supporting" color="secondary">{`${items.length} séances · ${formatDuration(vol)}`}</Text>
          </VStack>
          <Button label="Semaine suivante" isIconOnly variant="ghost" icon={<Icon icon={ChevronRight} />} isDisabled={wk >= program.weeks - 1} onClick={() => setWeek(wk + 1)} />
        </HStack>
        {items.length
          ? <List hasDividers edge="flush">{items.map((w) => <WorkoutRow key={w.id} w={w} onClick={() => setOpen(w)} />)}</List>
          : <Text color="secondary">Semaine de repos.</Text>}
        <HStack hAlign="between">
          <Button label="Ajouter une séance" variant="ghost" icon={<Icon icon={Plus} />}
            onClick={() => setOpen({ date: t >= monday && t < addDays(monday, 7) ? t : monday, subtype: 'footing', duration_min: 40, details: '' })} />
          {wk !== currentWeek && <Button label="Cette semaine" variant="ghost" onClick={() => setWeek(null)} />}
        </HStack>
      </Tile>

      {features.allures && profile?.paces && <Paces paces={profile.paces} />}
      <LearnCard onOpenLearn={onOpenLearn} isBuilding={program.kind === 'perso'} />

      <HStack gap={2} wrap="wrap">
        {profile && <Button label="Nouveau programme proposé" onClick={() => setDialog('propose')} />}
        <Button label="Construire le mien" onClick={() => setDialog('build')} />
        <Button label="Supprimer le programme" variant="ghost" onClick={() => setConfirmDelete(true)} />
      </HStack>

      {open && (
        <WorkoutDialog workout={open} hasExplanations={features.conseils} onClose={() => setOpen(null)}
          onLog={setLogging}
          onSave={(w) => saveProgram(w.id ? updateWorkout(program, w.id, w) : addWorkout(program, w))}
          onRemove={(w) => saveProgram(removeWorkout(program, w.id))} />
      )}
      <SessionForm isOpen={Boolean(logging)} initial={logging} sessions={sessions} onClose={() => setLogging(null)} sports={['course']} />
      <AlertDialog isOpen={confirmDelete} onOpenChange={setConfirmDelete} title="Supprimer le programme ?"
        description="Les séances déjà notées sont conservées." actionLabel="Supprimer" cancelLabel="Annuler"
        onAction={async () => { await saveProgram(null); setConfirmDelete(false); }} />
      {dialogs}
    </VStack>
  );
}
