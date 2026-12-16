// Édition d'une liste d'exercices (séance de renfo ou modèle) : exercice, séries, répétitions ou secondes, kg.
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Icon } from '@astryxdesign/core/Icon';
import { Selector } from '@astryxdesign/core/Selector';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Divider } from '@astryxdesign/core/Divider';
import { Plus, Trash2 } from 'lucide-react';
import { EXERCISES, EXERCISE_BY_ID, GROUPS, isTimed } from '../lib/exercises.js';
import { addSet } from '../lib/sessions.js';

const OPTIONS = Object.entries(GROUPS).map(([g, title]) => ({
  type: 'section',
  title,
  options: EXERCISES.filter((e) => e.group === g).map((e) => ({ value: e.id, label: e.name })),
}));

export function ExercisesEditor({ exercises, onChange }) {
  const update = (i, ex) => onChange(exercises.map((x, j) => (j === i ? ex : x)));
  const removeAt = (i) => onChange(exercises.filter((_, j) => j !== i));
  const addExercise = () => onChange([...exercises, { exercise_id: null, name: '', sets: [{ reps: 10, kg: 0 }] }]);

  return (
    <VStack gap={3}>
      {exercises.map((ex, i) => (
        <VStack key={i} gap={2}>
          {i > 0 && <Divider />}
          <HStack gap={2} vAlign="end">
            <Selector
              label={`Exercice ${i + 1}`}
              options={OPTIONS}
              value={ex.exercise_id || undefined}
              hasSearch
              searchPlaceholder="Chercher…"
              placeholder="Choisir…"
              presentation="adaptive"
              onChange={(id) => update(i, { ...ex, exercise_id: id, name: EXERCISE_BY_ID[id]?.name || '' })}
              width="100%"
            />
            <IconButton label="Retirer l'exercice" variant="ghost" icon={<Icon icon={Trash2} />} onClick={() => removeAt(i)} />
          </HStack>
          {ex.sets.map((st, k) => (
            <HStack key={k} gap={2} vAlign="end">
              <Text type="supporting" color="secondary" hasTabularNumbers>{`${k + 1}.`}</Text>
              <NumberInput label={isTimed(ex.exercise_id) ? 'Durée' : 'Répétitions'} isLabelHidden={k > 0} value={st.reps === '' ? null : st.reps} min={1} isIntegerOnly
                units={isTimed(ex.exercise_id) ? 's' : 'rép.'}
                onChange={(v) => update(i, { ...ex, sets: ex.sets.map((s, j) => (j === k ? { ...s, reps: v } : s)) })} />
              <NumberInput label="Charge" isLabelHidden={k > 0} value={st.kg === '' ? null : st.kg} min={0} step={0.5} units="kg"
                onChange={(v) => update(i, { ...ex, sets: ex.sets.map((s, j) => (j === k ? { ...s, kg: v } : s)) })} />
              <IconButton label="Retirer la série" variant="ghost" size="sm" icon={<Icon icon="close" />} isDisabled={ex.sets.length === 1}
                onClick={() => update(i, { ...ex, sets: ex.sets.filter((_, j) => j !== k) })} />
            </HStack>
          ))}
          <HStack>
            <Button label="Ajouter une série" size="sm" variant="ghost" icon={<Icon icon={Plus} />} onClick={() => update(i, addSet(ex))} />
          </HStack>
        </VStack>
      ))}
      <HStack>
        <Button label="Ajouter un exercice" icon={<Icon icon={Plus} />} onClick={addExercise} />
      </HStack>
    </VStack>
  );
}
