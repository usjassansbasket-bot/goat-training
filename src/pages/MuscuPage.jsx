// Séance de renfo perso : nom et exercices.
import { useState, useEffect } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { TextInput } from '@astryxdesign/core/TextInput';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import * as store from '../lib/store.js';
import { ExercisesEditor } from '../ui/ExercisesEditor.jsx';

export function TemplateForm({ initial, onClose }) {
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
