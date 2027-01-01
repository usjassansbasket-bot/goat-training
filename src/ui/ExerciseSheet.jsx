// Fiche d'un exercice : le mouvement animé (ralenti, départ, arrivée), les muscles travaillés, comment faire et l'erreur à éviter.
import { useState } from 'react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { VStack } from '@astryxdesign/core/VStack';
import { Text } from '@astryxdesign/core/Text';
import { ExerciseFigure, muscleList, thingsFor } from './ExerciseFigure.jsx';
import { FIGURES, MUSCLES } from '../lib/figures.js';
import { HStack } from '@astryxdesign/core/HStack';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { EXERCISE_BY_ID, GROUPS, isTimed } from '../lib/exercises.js';

export function MuscleChips({ id, light = false }) {
  const fig = FIGURES[id];
  const list = muscleList(fig);
  if (!list.length) return null;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: light ? 'center' : 'flex-start' }}>
      {list.map(({ key, primary }) => (
        <span key={key} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 10px', borderRadius: 999, fontSize: 13, fontWeight: 600,
          background: light ? 'rgba(255,255,255,.16)' : 'var(--color-background-muted)', color: light ? '#fff' : 'inherit' }}>
          <span style={{ width: 9, height: 9, borderRadius: 9, background: primary ? '#ff6a3d' : '#ffb347', boxShadow: `0 0 8px ${primary ? '#ff6a3d' : '#ffb347'}` }} />
          {MUSCLES[key].label}
        </span>
      ))}
    </div>
  );
}

// Le mouvement à son rythme, au ralenti, ou arrêté sur la position de départ ou d'arrivée.
const VIEWS = { normal: {}, lent: { speed: 0.4 }, depart: { phase: 0 }, arrivee: { phase: 0.5 } };
export function FigurePlayer({ id, label }) {
  const [view, setView] = useState('normal');
  const canStep = FIGURES[id].poses.length > 1 && !FIGURES[id].loop && !isTimed(id);
  return (
    <VStack gap={2}>
      <ExerciseFigure id={id} label={label} aids {...VIEWS[view]} />
      {canStep && (
        <SegmentedControl value={view} onChange={setView} layout="fill" size="sm" label="Vitesse du mouvement">
          <SegmentedControlItem value="normal" label="Normal" />
          <SegmentedControlItem value="lent" label="Ralenti" />
          <SegmentedControlItem value="depart" label="Départ" />
          <SegmentedControlItem value="arrivee" label="Arrivée" />
        </SegmentedControl>
      )}
    </VStack>
  );
}

export function ExerciseSheet({ id, name, cue, tip, onClose }) {
  const fig = FIGURES[id];
  const ex = EXERCISE_BY_ID[id];
  const title = name || ex?.name || 'Exercice';
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="info" width="min(30rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={title} subtitle={ex ? GROUPS[ex.group] : fig?.stretch ? 'Étirement' : 'Mobilité'} />
      <VStack gap={4} padding={4}>
        {fig && <FigurePlayer id={id} label={`Mouvement : ${title}`} />}
        {fig && (
          <VStack gap={2}>
            <Text weight="semibold">{fig.stretch ? 'Où ça tire' : 'Où tu dois le sentir'}</Text>
            <MuscleChips id={id} />
          </VStack>
        )}
        {(fig?.how || cue) && (
          <VStack gap={2}>
            <Text weight="semibold">Comment faire</Text>
            <div style={{ display: 'grid', gap: 8 }}>
              {(fig?.how || [cue]).map((h, i) => (
                <div key={h} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <span style={{ flexShrink: 0, width: 24, height: 24, borderRadius: 24, display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 800, background: 'var(--color-background-muted)' }}>{i + 1}</span>
                  <Text>{h}</Text>
                </div>
              ))}
            </div>
          </VStack>
        )}
        {ex && (thingsFor(id).length > 0 || tip) && (
          <HStack gap={1} wrap="wrap"><Text weight="semibold">Il te faut :</Text><Text>{[...thingsFor(id), ...(tip ? [tip.toLowerCase()] : [])].join(', ')}</Text></HStack>
        )}
        {fig?.avoid && (
          <div style={{ padding: '10px 12px', borderRadius: 12, background: 'color-mix(in srgb, #ff4d5e 14%, transparent)', borderInlineStart: '3px solid #ff4d5e' }}>
            <div><Text weight="semibold">À éviter</Text></div>
            <div><Text size="sm">{fig.avoid}</Text></div>
          </div>
        )}
      </VStack>
    </Dialog>
  );
}
