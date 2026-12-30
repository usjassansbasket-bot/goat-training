// Séance prévue : ligne de liste, et fenêtre pour la noter, la modifier ou la retirer.
import { useState, useEffect } from 'react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Selector } from '@astryxdesign/core/Selector';
import { DateInput } from '@astryxdesign/core/DateInput';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { TextArea } from '@astryxdesign/core/TextArea';
import { ListItem } from '@astryxdesign/core/List';
import { Icon } from '@astryxdesign/core/Icon';
import { Check, Circle, X, Flag, Dot } from 'lucide-react';
import { WORKOUT_TYPES, PHASES } from '../lib/program.js';
import { emptySession } from '../lib/sessions.js';
import { STARTER_TEMPLATES, EXERCISE_BY_ID } from '../lib/exercises.js';
import { formatDay, formatDuration, today } from '../lib/dates.js';
import { FOCUS, buildRenfo } from '../lib/renfo.js';
import { explainWorkout } from '../lib/guard.js';
import { SendToWatch } from './SendToWatch.jsx';
import { watchPayload } from '../lib/watch.js';
import { SessionDetails } from './StepList.jsx';
import { useSetting } from './hooks.js';
import { FuelButton } from './Coach.jsx';

export const STATE_LABELS = { faite: 'Faite', manquee: 'Pas faite', aujourdhui: 'Aujourd\'hui', a_venir: 'À venir' };

const typeOptions = Object.entries(WORKOUT_TYPES).map(([value, label]) => ({ value, label }));

export function workoutTitle(w) {
  const t = WORKOUT_TYPES[w.subtype] || w.subtype;
  return w.duration_min ? `${t} · ${formatDuration(w.duration_min)}` : t;
}

// Séance à noter, pré-remplie depuis le programme.
export function sessionFromWorkout(w) {
  if (w.subtype === 'renfo') {
    const tpl = STARTER_TEMPLATES.find((t) => t.starter === w.template) || (FOCUS[w.template] && buildRenfo({ focus: w.template, minutes: w.duration_min || 25 }));
    return {
      ...emptySession('muscu', w.date), workout_id: w.id, duration_min: w.duration_min || '', effort: w.effort || 4, note: tpl?.name || w.details || '',
      exercises: (tpl?.exercises || []).map((x) => ({ exercise_id: x.exercise_id, name: EXERCISE_BY_ID[x.exercise_id]?.name || '', sets: x.sets.map((s) => ({ ...s })) })),
    };
  }
  if (w.subtype === 'rando') return { ...emptySession('autre', w.date), workout_id: w.id, duration_min: w.duration_min || '', effort: w.effort || 3, note: 'Randonnée' };
  return { ...emptySession('course', w.date), workout_id: w.id, subtype: w.subtype, duration_min: w.duration_min || '', effort: w.effort || 5, note: w.details || '' };
}

function StateIcon({ state, subtype }) {
  if (subtype === 'competition') return <Icon icon={Flag} size="sm" color="accent" />;
  if (state === 'faite') return <Icon icon={Check} size="sm" color="success" />;
  if (state === 'manquee') return <Icon icon={X} size="sm" color="secondary" />;
  if (state === 'aujourdhui') return <Icon icon={Dot} size="md" color="accent" />;
  return <Icon icon={Circle} size="sm" color="secondary" />;
}

export function WorkoutRow({ w, onClick, hasDate = true }) {
  return (
    <ListItem itemKey={w.id} onClick={onClick}
      startContent={<StateIcon state={w.state} subtype={w.subtype} />}
      label={workoutTitle(w)}
      description={[hasDate && formatDay(w.date), w.details].filter(Boolean).join(' · ')}
      endContent={w.state === 'aujourdhui' ? <Text size="sm" weight="semibold" color="accent">Aujourd'hui</Text> : null} />
  );
}

export function WorkoutDialog({ workout, hasExplanations, onClose, onLog, onSave, onRemove, isReadOnly = false, moveDays = null, isEditing = false, program = null, adapted = null, guard = null, cycle = null, extra = null, isCoach = false }) {
  const [edit, setEdit] = useState(null);
  const [profile] = useSetting('profile');
  useEffect(() => setEdit(isEditing && workout ? { ...workout } : null), [workout, isEditing]);
  if (!workout) return null;
  const w = workout;
  const isNew = !w.id;
  const form = edit || (isNew ? w : null);
  const set = (patch) => setEdit({ ...(form || w), ...patch });
  const watch = !isCoach && w.state !== 'faite' && w.date >= today() ? watchPayload(w, profile?.paces) : null;

  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="form" width="min(34rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={isNew ? 'Ajouter une séance' : form ? 'Modifier la séance' : workoutTitle(w)}
        subtitle={!form ? `${formatDay(w.date)}${w.phase ? ` · ${PHASES[w.phase] || ''}` : ''}` : undefined} />
      <VStack gap={4} padding={4}>
        {form ? (
          <>
            <DateInput label="Date" value={form.date} onChange={(v) => v && set({ date: v })} />
            <Selector label="Type" value={form.subtype} options={typeOptions} onChange={(v) => set({ subtype: v })} />
            {form.subtype !== 'competition' && (
              <NumberInput label="Durée (min)" value={form.duration_min ?? ''} min={5} max={600} step={5} onChange={(v) => set({ duration_min: v })} />
            )}
            <TextArea label="Consignes" value={form.details || ''} onChange={(v) => set({ details: v })} rows={3} />
            <HStack gap={2} hAlign="end" wrap="wrap">
              <Button label="Annuler" variant="ghost" onClick={() => (isNew ? onClose() : setEdit(null))} />
              <Button label="Enregistrer" variant="primary" isDisabled={!form.date || (form.subtype !== 'competition' && !(Number(form.duration_min) > 0))}
                onClick={() => { onSave({ ...form, duration_min: form.subtype === 'competition' ? form.duration_min || null : Number(form.duration_min) }); onClose(); }} />
            </HStack>
          </>
        ) : (
          <>
            {w.state && <Text weight="semibold" color={w.state === 'faite' ? 'accent' : 'secondary'}>{STATE_LABELS[w.state]}</Text>}
            <SessionDetails details={w.details} />
            {hasExplanations && (
              <VStack gap={3} padding={3} style={{ background: 'var(--color-background-muted)', borderRadius: 'var(--radius-element)' }}>
                <Text weight="semibold">Pourquoi cette séance ?</Text>
                {explainWorkout(w, { program, adapted, guard, cycle }).map((x) => (
                  <VStack key={x.title} gap={0.5}>
                    <Text weight="semibold" size="sm" color="accent">{x.title}</Text>
                    <Text size="sm" color="secondary">{x.text}</Text>
                  </VStack>
                ))}
              </VStack>
            )}
            {extra}
            <FuelButton title={workoutTitle(w)} minutes={w.duration_min} subtype={w.subtype} />
            {watch && <SendToWatch {...watch} />}
            {w.subtype !== 'competition' && <Text type="supporting" color="secondary">{`Effort visé : ${w.effort}/10`}</Text>}
            <VStack gap={2}>
              {!isCoach && w.state !== 'faite' && w.subtype !== 'competition' && (
                <Button label="Noter cette séance" variant="primary" onClick={() => { onLog(sessionFromWorkout(w)); onClose(); }} />
              )}
              {!isReadOnly && moveDays && w.state !== 'faite' && w.subtype !== 'competition' && (
                <VStack gap={1}>
                  <Text size="sm" weight="semibold">Déplacer à</Text>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 4 }}>
                    {moveDays.map((d) => {
                      const cur = d.date === w.date;
                      return (
                        <button key={d.date} type="button" disabled={cur} aria-label={`Déplacer au ${formatDay(d.date)}`}
                          onClick={() => { navigator.vibrate?.(10); onSave({ ...w, date: d.date }); onClose(); }}
                          style={{ font: 'inherit', fontSize: 12, fontWeight: 600, padding: '8px 0', borderRadius: 10, border: 'none', cursor: cur ? 'default' : 'pointer',
                            background: cur ? 'var(--color-accent)' : 'var(--color-background-muted)', color: cur ? '#fff' : 'var(--color-text-primary)' }}>
                          {d.label}<br /><span style={{ fontWeight: 400, opacity: 0.75 }}>{Number(d.date.slice(8))}</span>
                        </button>
                      );
                    })}
                  </div>
                </VStack>
              )}
              {!isReadOnly && <HStack gap={2}>
                <Button label="Modifier" onClick={() => setEdit({ ...w })} />
                <Button label="Retirer du programme" variant="ghost" onClick={() => { onRemove(w); onClose(); }} />
              </HStack>}
            </VStack>
          </>
        )}
      </VStack>
    </Dialog>
  );
}
