import { useState, useEffect } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Card } from '@astryxdesign/core/Card';
import { List, ListItem } from '@astryxdesign/core/List';
import { Selector } from '@astryxdesign/core/Selector';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { TextInput } from '@astryxdesign/core/TextInput';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Plus, Sparkles, Dumbbell, ArrowLeft } from 'lucide-react';
import { Tile } from '../ui/Tile.jsx';
import * as store from '../lib/store.js';
import { suggestSession, pickTemplate } from '../lib/engine.js';
import { GROUPS, repsLabel, isTimed } from '../lib/exercises.js';
import { BodyMap } from '../ui/BodyMap.jsx';
import { LiveSession } from '../ui/LiveSession.jsx';
import { emptySession } from '../lib/sessions.js';
import { today, formatDay } from '../lib/dates.js';
import { ExercisesEditor } from '../ui/ExercisesEditor.jsx';
import { SessionForm } from '../ui/SessionForm.jsx';

function TemplateForm({ initial, onClose }) {
  const [t, setT] = useState(initial);
  const [error, setError] = useState(null);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => setT(initial), [initial]);
  const submit = async () => {
    if (!t.name.trim()) return setError('Donne un nom à la séance type.');
    const exercises = t.exercises.filter((x) => x.exercise_id);
    if (!exercises.length) return setError('Ajoutez au moins un exercice.');
    await store.save('templates', {
      ...t,
      name: t.name.trim(),
      exercises: exercises.map((x) => ({ exercise_id: x.exercise_id, sets: x.sets.map((s) => ({ reps: Number(s.reps) || 1, kg: Number(s.kg) || 0 })) })),
    });
    onClose();
  };
  return (
    <>
      <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="form" width="min(36rem, 100vw)" maxHeight="92dvh">
        <DialogHeader onOpenChange={(o) => !o && onClose()} title={t.id ? 'Modifier la séance type' : 'Nouvelle séance type'} />
        <VStack gap={4} padding={4}>
          <TextInput label="Nom" value={t.name} onChange={(v) => setT({ ...t, name: v })} />
          <ExercisesEditor exercises={t.exercises} onChange={(exercises) => setT({ ...t, exercises })} />
          {error && <Text color="accent">{error}</Text>}
          <HStack hAlign="between">
            {t.id ? <Button label="Supprimer" variant="destructive" onClick={() => setConfirm(true)} /> : <Text> </Text>}
            <HStack gap={2}>
              <Button label="Annuler" variant="ghost" onClick={onClose} />
              <Button label="Enregistrer" variant="primary" onClick={submit} />
            </HStack>
          </HStack>
        </VStack>
      </Dialog>
      <AlertDialog isOpen={confirm} onOpenChange={setConfirm} title="Supprimer cette séance type ?" description="Les séances déjà faites sont conservées."
        actionLabel="Supprimer" cancelLabel="Annuler" onAction={async () => { await store.remove('templates', t.id); setConfirm(false); onClose(); }} />
    </>
  );
}

export function MuscuPage({ sessions, goals, templates, prefs = {}, setPrefs, onBack }) {
  const t = today();
  const pains = prefs.pains?.date === t ? prefs.pains.zones : {};
  const setPains = (z) => setPrefs?.({ pains: { date: t, zones: z } });
  const [live, setLive] = useState(null);
  const [chosen, setChosen] = useState('auto');
  const [starting, setStarting] = useState(null);
  const [editingTpl, setEditingTpl] = useState(null);

  const sorted = [...templates].sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
  const template = chosen === 'auto' ? null : sorted.find((x) => x.id === chosen);
  const proposal = suggestSession({ template, templates: sorted, sessions, goals, pains, today: t });
  const autoName = pickTemplate(sorted, sessions)?.name;

  const lastDone = (id) => sessions.filter((s) => s.template_id === id).map((s) => s.date).sort().pop();

  const start = () => {
    setStarting({
      ...emptySession('muscu', t),
      template_id: proposal.template.id,
      note: proposal.template.name,
      duration_min: 25,
      exercises: proposal.exercises.map((x) => ({ exercise_id: x.exercise_id, name: x.name, sets: x.sets })),
    });
  };

  return (
    <VStack gap={5}>
      {onBack && <HStack><Button label="Retour" variant="ghost" icon={<Icon icon={ArrowLeft} />} onClick={onBack} /></HStack>}
      <VStack gap={1}>
        <Heading level={1}>Renforcement</Heading>
        <Text color="secondary">Des séances courtes, sans matériel ou presque, pour courir mieux et te blesser moins. 1 à 2 fois par semaine, plutôt les jours sans course.</Text>
      </VStack>

      {proposal ? (
        <Tile icon={Sparkles} title="Séance proposée" aside={`${proposal.exercises.length} exercices`}>
          <VStack gap={4}>
            <Selector label="Séance type" value={chosen} onChange={setChosen}
              options={[{ value: 'auto', label: `Automatique (${autoName})` }, ...sorted.map((x) => ({ value: x.id, label: x.name }))]} />
            <Collapsible trigger={Object.keys(pains).length ? `Douleurs aujourd'hui (${Object.keys(pains).length})` : "Douleurs aujourd'hui"} defaultIsOpen={Object.keys(pains).length > 0}>
              <VStack paddingBlock={2}><BodyMap value={pains} onChange={setPains} /></VStack>
            </Collapsible>
            <VStack gap={1}>
              {proposal.reasons.map((r, i) => (
                <HStack key={i} gap={2} vAlign="start">
                  <Text type="supporting" color="accent">●</Text>
                  <Text type="supporting" color="secondary">{r}</Text>
                </HStack>
              ))}
            </VStack>
            <List hasDividers edge="flush" density="compact">
              {proposal.exercises.map((x, i) => (
                <ListItem key={i} label={x.name} description={GROUPS[x.group]}
                  endContent={
                    <VStack gap={0} hAlign="end">
                      <Text weight="semibold" hasTabularNumbers>{`${x.sets.length} × ${repsLabel(x.exercise_id, x.sets[0].reps)}`}</Text>
                      <Text size="3xs" color="secondary" hasTabularNumbers>{x.sets[0].kg ? `${String(x.sets[0].kg).replace('.', ',')} kg` : (isTimed(x.exercise_id) ? 'tenir' : 'poids du corps')}</Text>
                    </VStack>
                  } />
              ))}
            </List>
            <HStack gap={2} wrap="wrap">
              <Button label="Démarrer en direct" variant="primary" isDisabled={!proposal.exercises.length}
                onClick={() => setLive({ name: proposal.template.name, exercises: proposal.exercises, templateId: proposal.template.id })} />
              <Button label="Noter sans chrono" onClick={start} isDisabled={!proposal.exercises.length} />
            </HStack>
          </VStack>
        </Tile>
      ) : (
        <Text color="secondary">Crée une séance type pour recevoir des propositions.</Text>
      )}

      <Tile icon={Dumbbell} title="Mes séances types" aside={`${sorted.length}`}>
        <List hasDividers edge="flush">
          {sorted.map((x) => {
            const last = lastDone(x.id);
            return (
              <ListItem key={x.id} itemKey={x.id} label={x.name} onClick={() => setEditingTpl(x)}
                description={`${x.exercises.length} exercices · ${last ? `fait le ${formatDay(last)}` : 'jamais fait'}`} />
            );
          })}
        </List>
        <Button label="Nouvelle séance type" icon={<Icon icon={Plus} />} onClick={() => setEditingTpl({ name: '', exercises: [] })} />
      </Tile>

      <SessionForm isOpen={Boolean(starting)} initial={starting} sessions={sessions} onClose={() => setStarting(null)} />
      {live && <LiveSession {...live} onClose={() => setLive(null)} />}
      {editingTpl && <TemplateForm initial={editingTpl} onClose={() => setEditingTpl(null)} />}
    </VStack>
  );
}
