// Formulaire de séance (création et modification), dans une fenêtre.
import { useState, useEffect } from 'react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Button } from '@astryxdesign/core/Button';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { DateInput } from '@astryxdesign/core/DateInput';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Slider } from '@astryxdesign/core/Slider';
import { TextArea } from '@astryxdesign/core/TextArea';
import { Banner } from '@astryxdesign/core/Banner';
import { Switch } from '@astryxdesign/core/Switch';
import { Text } from '@astryxdesign/core/Text';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import * as store from '../lib/store.js';
import { SPORTS, emptySession, validateSession, normalizeSession, findSameDay, subtypeLabel } from '../lib/sessions.js';
import { formatDuration } from '../lib/dates.js';
import { ExercisesEditor } from './ExercisesEditor.jsx';

const err = (m) => (m ? { type: 'error', message: m } : undefined);
const val = (v) => (v === '' || v == null ? null : Number(v));

export function SessionForm({ initial, sessions, isOpen, onClose, sports }) {
  const [s, setS] = useState(initial);
  const [errors, setErrors] = useState({});
  const [ignoreDup, setIgnoreDup] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setS(initial);
    setErrors({});
    setIgnoreDup(false);
  }, [initial]);

  if (!s) return null;
  const isEdit = Boolean(s.id);
  const set = (patch) => setS((cur) => ({ ...cur, ...patch }));
  const dups = findSameDay(sessions || [], s);

  const changeSport = (sport) => {
    const base = emptySession(sport, s.date);
    setS({ ...base, id: s.id, created_at: s.created_at, duration_min: s.duration_min, effort: s.effort, note: s.note, source: s.source });
  };

  const submit = async () => {
    const e = validateSession(s);
    setErrors(e);
    if (Object.keys(e).length) return;
    if (dups.length && !ignoreDup) return;
    await store.save('sessions', normalizeSession(s));
    onClose();
  };

  const runSports = Object.entries(SPORTS).filter(([k]) => k !== 'muscu' && (!sports || sports.includes(k) || k === s.sport));

  const doDelete = async () => {
    await store.remove('sessions', s.id);
    setConfirmDelete(false);
    onClose();
  };

  return (
    <>
      <Dialog isOpen={isOpen} onOpenChange={(o) => !o && onClose()} purpose="form" width="min(36rem, 100vw)" maxHeight="92dvh">
        <DialogHeader onOpenChange={(o) => !o && onClose()} subtitle={s.source === 'garmin' ? 'Importée de Garmin' : undefined}
          title={s.sport === 'muscu' ? (isEdit ? 'Modifier la séance de renfo' : 'Séance de renfo') : isEdit ? 'Modifier la séance' : 'Nouvelle séance'} />
        <VStack gap={4} padding={4}>
          {/* Le renfo n'est pas un sport : il se note depuis l'onglet Renfo ou le programme. */}
          {s.sport !== 'muscu' && runSports.length > 1 && <SegmentedControl value={s.sport} onChange={changeSport} layout="fill">
            {runSports.map(([k, v]) => (
              <SegmentedControlItem key={k} value={k} label={v.label} />
            ))}
          </SegmentedControl>}
          {s.sport !== 'muscu' && (
            <Selector label="Type de séance" value={s.subtype} status={err(errors.subtype)} onChange={(v) => set({ subtype: v })}
              options={Object.entries(SPORTS[s.sport].subtypes).map(([value, label]) => ({ value, label }))} />
          )}
          <DateInput label="Date" value={s.date} onChange={(v) => set({ date: v || '' })} status={err(errors.date)} weekStartsOn="mon" isRequired />
          <HStack gap={3} wrap="wrap">
            <NumberInput label="Durée" units="min" value={val(s.duration_min)} min={1} isRequired status={err(errors.duration_min)}
              onChange={(v) => set({ duration_min: v })} />
            {s.sport === 'course' && (
              <>
                <NumberInput label="Distance" units="km" value={val(s.distance_km)} min={0} step={0.1} isRequired status={err(errors.distance_km)}
                  onChange={(v) => set({ distance_km: v })} />
                <NumberInput label="Dénivelé" units="m D+" value={val(s.elevation_m)} min={0} isOptional
                  onChange={(v) => set({ elevation_m: v })} />
              </>
            )}
          </HStack>
          <Slider label="Effort ressenti" description="1 = très facile, 10 = maximal" value={Number(s.effort) || 5} min={1} max={10} step={1}
            valueDisplay="text" status={err(errors.effort)} onChange={(v) => set({ effort: v })}
            marks={[{ value: 1, label: '1' }, { value: 5, label: '5' }, { value: 10, label: '10' }]} />
          {s.sport === 'muscu' && (
            <VStack gap={2}>
              <Text weight="semibold">Exercices</Text>
              {errors.exercises && <Text color="accent">{errors.exercises}</Text>}
              <ExercisesEditor exercises={s.exercises || []} onChange={(exercises) => set({ exercises })} />
            </VStack>
          )}
          <TextArea label="Note" isOptional value={s.note || ''} onChange={(v) => set({ note: v })} rows={2} />
          {dups.length > 0 && (
            <Banner status="warning" collapsible={false}
              title="Séance peut-être déjà notée"
              description={`Il y a déjà ${dups.length > 1 ? `${dups.length} séances` : 'une séance'} de ${SPORTS[s.sport].label.toLowerCase()} ce jour-là : ${dups
                .map((d) => `${subtypeLabel(d) || SPORTS[d.sport].label} ${formatDuration(d.duration_min)}${d.source === 'garmin' ? ' (Garmin)' : ''}`)
                .join(', ')}.`}>
              <Switch label="Ce n'est pas un doublon, enregistrer quand même" value={ignoreDup} onChange={setIgnoreDup} />
            </Banner>
          )}
          <HStack gap={2} hAlign="between">
            {isEdit ? <Button label="Supprimer" variant="destructive" onClick={() => setConfirmDelete(true)} /> : <Text> </Text>}
            <HStack gap={2}>
              <Button label="Annuler" variant="ghost" onClick={onClose} />
              <Button label="Enregistrer" variant="primary" onClick={submit} isDisabled={dups.length > 0 && !ignoreDup} />
            </HStack>
          </HStack>
        </VStack>
      </Dialog>
      <AlertDialog isOpen={confirmDelete} onOpenChange={setConfirmDelete} title="Supprimer cette séance ?"
        description="Elle sera retirée de vos statistiques. Cette action est définitive." actionLabel="Supprimer" cancelLabel="Annuler" onAction={doDelete} />
    </>
  );
}
