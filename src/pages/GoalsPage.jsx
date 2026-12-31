import { useState, useEffect } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Token } from '@astryxdesign/core/Token';
import { List, ListItem } from '@astryxdesign/core/List';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { TextInput } from '@astryxdesign/core/TextInput';
import { DateInput } from '@astryxdesign/core/DateInput';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { TextArea } from '@astryxdesign/core/TextArea';
import { Switch } from '@astryxdesign/core/Switch';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Plus, Flag, History, Milestone } from 'lucide-react';
import { Tile, TileGroup } from '../ui/Tile.jsx';
import * as store from '../lib/store.js';
import { PRIORITIES, TERRAINS, programSteps, emptyGoal, validateGoal, normalizeGoal, goalStatus } from '../lib/goals.js';
import { today, formatDay, addDays } from '../lib/dates.js';

const err = (m) => (m ? { type: 'error', message: m } : undefined);
const val = (v) => (v === '' || v == null ? null : Number(v));

function GoalForm({ initial, onClose }) {
  const [g, setG] = useState(initial);
  const [errors, setErrors] = useState({});
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { setG(initial); setErrors({}); }, [initial]);
  if (!g) return null;
  const set = (p) => setG((c) => ({ ...c, ...p }));
  const isStage = Boolean(g.end_date) || g._stage;

  const submit = async () => {
    const clean = { ...g, end_date: isStage ? g.end_date : '' };
    delete clean._stage;
    const e = validateGoal(clean);
    if (isStage && !clean.end_date) e.end_date = 'Indiquez la date de fin.';
    setErrors(e);
    if (Object.keys(e).length) return;
    await store.save('goals', normalizeGoal(clean));
    onClose();
  };

  return (
    <>
      <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="form" width="min(32rem, 100vw)" maxHeight="92dvh">
        <DialogHeader onOpenChange={(o) => !o && onClose()} title={g.id ? "Modifier l'objectif" : 'Nouvel objectif'} />
        <VStack gap={4} padding={4}>
          <TextInput label="Nom de la course" value={g.name} onChange={(v) => set({ name: v })} status={err(errors.name)} placeholder="Ex. Trail des Monts du Lyonnais" />
          <VStack gap={1}>
            <Text weight="semibold">Priorité</Text>
            <SegmentedControl value={g.priority} onChange={(v) => set({ priority: v })} layout="fill">
              {Object.keys(PRIORITIES).map((k) => <SegmentedControlItem key={k} value={k} label={k} />)}
            </SegmentedControl>
            <Text type="supporting" color="secondary">{PRIORITIES[g.priority].hint}</Text>
          </VStack>
          <VStack gap={1}>
            <Text weight="semibold">Terrain</Text>
            <SegmentedControl value={g.terrain || ''} onChange={(v) => set({ terrain: v })} layout="fill">
              {Object.entries(TERRAINS).map(([k, l]) => <SegmentedControlItem key={k} value={k} label={l} />)}
            </SegmentedControl>
          </VStack>
          <DateInput label={isStage ? 'Première étape' : 'Date'} value={g.date} onChange={(v) => set({ date: v || '' })} status={err(errors.date)} weekStartsOn="mon" />
          <Switch label="Course à étapes (sur plusieurs jours)" value={isStage} onChange={(v) => set({ _stage: v, end_date: v ? g.end_date || addDays(g.date, 2) : '' })} />
          {isStage && <DateInput label="Dernière étape" value={g.end_date || undefined} onChange={(v) => set({ end_date: v || '' })} status={err(errors.end_date)} weekStartsOn="mon" />}
          <HStack gap={3} wrap="wrap">
            <NumberInput label="Distance" units="km" isOptional value={val(g.distance_km)} min={0} step={0.1} status={err(errors.distance_km)} onChange={(v) => set({ distance_km: v })} />
            <NumberInput label="Dénivelé" units="m D+" isOptional value={val(g.elevation_m)} min={0} status={err(errors.elevation_m)} onChange={(v) => set({ elevation_m: v })} />
          </HStack>
          <TextArea label="Note" isOptional value={g.note || ''} onChange={(v) => set({ note: v })} rows={2} />
          <HStack hAlign="between">
            {g.id ? <Button label="Supprimer" variant="destructive" onClick={() => setConfirm(true)} /> : <Text> </Text>}
            <HStack gap={2}>
              <Button label="Annuler" variant="ghost" onClick={onClose} />
              <Button label="Enregistrer" variant="primary" onClick={submit} />
            </HStack>
          </HStack>
        </VStack>
      </Dialog>
      <AlertDialog isOpen={confirm} onOpenChange={setConfirm} title="Supprimer cet objectif ?" description="Vos séances ne sont pas touchées."
        actionLabel="Supprimer" cancelLabel="Annuler" onAction={async () => { await store.remove('goals', g.id); setConfirm(false); onClose(); }} />
    </>
  );
}

function GoalRow({ g, t, onClick }) {
  const st = goalStatus(g, t);
  const details = [g.end_date ? `${formatDay(g.date)} → ${formatDay(g.end_date)}` : formatDay(g.date)];
  if (TERRAINS[g.terrain]) details.push(TERRAINS[g.terrain]);
  if (g.distance_km) details.push(`${String(g.distance_km).replace('.', ',')} km`);
  if (g.elevation_m) details.push(`${g.elevation_m} m D+`);
  return (
    <ListItem itemKey={g.id} onClick={onClick} label={g.name} description={details.join(' · ')}
      startContent={<Token label={g.priority} size="sm" />}
      endContent={st.code === 'a_venir'
        ? <VStack gap={0} hAlign="end"><Text weight="semibold" color="accent" hasTabularNumbers>{`J-${st.days}`}</Text><Text size="3xs" color="secondary">restants</Text></VStack>
        : <Text type="supporting" color={st.code === 'en_cours' ? 'accent' : 'secondary'} weight="semibold">{st.label}</Text>} />
  );
}

function Steps({ steps }) {
  const add = async () => { for (const s of steps) await store.save('goals', s); };
  return (
    <VStack gap={3}>
      <List hasDividers edge="flush">
        {steps.map((s) => <ListItem key={s.plan_step} itemKey={s.plan_step} label={s.name} description={`${formatDay(s.date)} · ${TERRAINS[s.terrain]}`} />)}
      </List>
      <Text type="supporting" color="secondary">Quand une course est choisie, touche l'étape pour changer son nom et sa date.</Text>
      <Button label={steps.length > 1 ? `Ajouter ces ${steps.length} étapes` : 'Ajouter cette étape'} variant="primary" icon={<Icon icon={Plus} />} clickAction={add} />
    </VStack>
  );
}

export function GoalsPage({ goals, program = null, isEmbedded = false }) {
  const [editing, setEditing] = useState(null);
  const t = today();
  const sorted = [...goals].sort((a, b) => a.date.localeCompare(b.date));
  const active = sorted.filter((g) => goalStatus(g, t).code !== 'terminee');
  const steps = programSteps(program, goals, t);
  const done = sorted.filter((g) => goalStatus(g, t).code === 'terminee').reverse();

  return (
    <VStack gap={5}>
      <HStack hAlign="between" vAlign="center">
        {isEmbedded ? <Text weight="semibold" size="lg">Mes courses</Text> : <Heading level={1}>Objectifs</Heading>}
        <Button label="Ajouter" variant="primary" icon={<Icon icon={Plus} />} onClick={() => setEditing(emptyGoal(addDays(t, 60)))} />
      </HStack>
      {goals.length === 0 && !steps.length && <EmptyState title="Aucun objectif" description="Ajoute tes courses : le compte à rebours et la préparation apparaîtront ici." />}
      {(goals.length > 0 || steps.length > 0) && <TileGroup key={steps.length ? 's' : active.length ? 'a' : 'p'} defaultOpen={steps.length ? 'Étapes de mon programme' : active.length ? 'À venir' : 'Passés'}>
      {steps.length > 0 && (
        <Tile icon={Milestone} title="Étapes de mon programme" aside={`${steps.length} à ajouter`}>
          <Steps steps={steps} />
        </Tile>
      )}
      {active.length > 0 && (
        <Tile icon={Flag} title="À venir" aside={`${active.length}`}>
          <List hasDividers edge="flush">{active.map((g) => <GoalRow key={g.id} g={g} t={t} onClick={() => setEditing(g)} />)}</List>
        </Tile>
      )}
      {done.length > 0 && (
        <Tile icon={History} title="Passés" aside={`${done.length}`}>
          <List hasDividers edge="flush">{done.map((g) => <GoalRow key={g.id} g={g} t={t} onClick={() => setEditing(g)} />)}</List>
        </Tile>
      )}
      </TileGroup>}
      {editing && <GoalForm initial={editing} onClose={() => setEditing(null)} />}
    </VStack>
  );
}
