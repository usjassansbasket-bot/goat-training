// Mes séances de fractionné : modèles prêts, création bloc par bloc, et ajout à la semaine ou au programme.
import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { TextInput } from '@astryxdesign/core/TextInput';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { DateInput } from '@astryxdesign/core/DateInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Plus, Trash2, Timer, Pencil, CalendarPlus, Repeat } from 'lucide-react';
import { Chips } from './Chips.jsx';
import { SendToWatch } from './SendToWatch.jsx';
import { intervalToIcu } from '../lib/watch.js';
import {
  PRESETS, PACE_KEYS, REST_KINDS, SUBTYPES, emptyInterval, emptyBlock, describeInterval, estimateInterval, plannedInterval, intervalErrors, upsertInterval, removeInterval,
} from '../lib/intervals.js';
import { newId } from '../lib/store.js';
import { useSetting } from './hooks.js';
import { today as todayFn, addDays, formatDay, startOfWeek } from '../lib/dates.js';

const paceOptions = Object.entries(PACE_KEYS).map(([value, label]) => ({ value, label: label.replace(/^allure /, '') }));
const restOptions = Object.entries(REST_KINDS).map(([value, label]) => ({ value, label }));

function Card({ w, paces, onPick, actions }) {
  const est = estimateInterval(w, paces);
  return (
    <div style={{ padding: 14, borderRadius: 18, border: '1px solid var(--color-border)', background: 'var(--color-background-muted)', display: 'grid', gap: 8 }}>
      <button type="button" onClick={onPick} style={{ all: 'unset', cursor: 'pointer', display: 'grid', gap: 4 }}>
        <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' }}>
          <span style={{ fontWeight: 800, fontSize: 17 }}>{w.name}</span>
          <span style={{ fontSize: 13, color: 'var(--color-text-secondary)', whiteSpace: 'nowrap' }}>{`≈ ${est.minutes} min · ${String(est.km).replace('.', ',')} km`}</span>
        </span>
        <span style={{ fontSize: 14, color: 'var(--color-text-secondary)' }}>{describeInterval(w, paces)}</span>
      </button>
      {actions && <HStack gap={1} wrap="wrap">{actions}</HStack>}
    </div>
  );
}

export function IntervalEditor({ initial, paces, onSave, onCancel }) {
  const [w, setW] = useState(initial);
  const set = (patch) => setW((c) => ({ ...c, ...patch }));
  const setBlock = (i, patch) => set({ blocks: w.blocks.map((b, k) => (k === i ? { ...b, ...patch } : b)) });
  const err = intervalErrors(w);
  const est = estimateInterval(w, paces);
  return (
    <VStack gap={4}>
      <TextInput label="Nom" value={w.name} onChange={(v) => set({ name: v })} placeholder="Ex. 8 × 500 m du mardi" />
      <Chips label="Type" value={w.subtype} onChange={(v) => v && set({ subtype: v })} options={Object.entries(SUBTYPES).map(([value, label]) => ({ value, label }))} />
      <HStack gap={3} wrap="wrap">
        <NumberInput label="Échauffement" units="min" value={w.warmup} min={0} max={60} step={5} onChange={(v) => set({ warmup: Number(v) || 0 })} />
        <NumberInput label="Retour au calme" units="min" value={w.cooldown} min={0} max={40} step={5} onChange={(v) => set({ cooldown: Number(v) || 0 })} />
      </HStack>
      {w.blocks.map((b, i) => (
        <VStack key={i} gap={3} padding={3} style={{ borderRadius: 16, border: '1px solid var(--color-border)' }}>
          <HStack hAlign="between" vAlign="center">
            <Text weight="semibold">{`Bloc ${i + 1}`}</Text>
            {w.blocks.length > 1 && <Button label="Retirer le bloc" isIconOnly size="sm" variant="ghost" icon={<Icon icon={Trash2} />} onClick={() => set({ blocks: w.blocks.filter((_, k) => k !== i) })} />}
          </HStack>
          <HStack gap={3} wrap="wrap">
            <NumberInput label="Répétitions" value={b.reps} min={1} max={50} onChange={(v) => setBlock(i, { reps: Number(v) || 1 })} />
            <Selector label="En" value={b.kind} options={[{ value: 'dist', label: 'Distance (m)' }, { value: 'time', label: 'Durée (s)' }]}
              onChange={(v) => setBlock(i, { kind: v, value: v === 'dist' ? 400 : 60 })} />
            <NumberInput label={b.kind === 'dist' ? 'Mètres' : 'Secondes'} value={b.value} min={b.kind === 'dist' ? 50 : 10} max={b.kind === 'dist' ? 10000 : 3600} step={b.kind === 'dist' ? 50 : 10} onChange={(v) => setBlock(i, { value: Number(v) || 0 })} />
          </HStack>
          <Selector label="Allure" value={b.pace} options={paceOptions} onChange={(v) => setBlock(i, { pace: v })} />
          <HStack gap={3} wrap="wrap">
            <NumberInput label="Récup" units="s" value={b.rest} min={0} max={600} step={15} onChange={(v) => setBlock(i, { rest: Number(v) || 0 })} />
            <Selector label="Récup" value={b.restKind} options={restOptions} onChange={(v) => setBlock(i, { restKind: v })} />
          </HStack>
        </VStack>
      ))}
      <HStack><Button label="Ajouter un bloc" variant="ghost" icon={<Icon icon={Plus} />} onClick={() => set({ blocks: [...w.blocks, { ...(w.blocks[w.blocks.length - 1] || emptyBlock()) }] })} /></HStack>
      <HStack gap={3} wrap="wrap">
        <NumberInput label="Séries" value={w.sets} min={1} max={6} onChange={(v) => set({ sets: Number(v) || 1 })} />
        {w.sets > 1 && <NumberInput label="Entre les séries" units="s" value={w.setRest} min={0} max={900} step={30} onChange={(v) => set({ setRest: Number(v) || 0 })} />}
      </HStack>
      <VStack gap={1} padding={3} style={{ borderRadius: 16, background: 'color-mix(in srgb, var(--color-accent) 12%, transparent)' }}>
        <Text weight="semibold">{`≈ ${est.minutes} min · ${String(est.km).replace('.', ',')} km`}</Text>
        <Text size="sm" color="secondary">{describeInterval(w, paces)}</Text>
      </VStack>
      {(err.name || err.blocks) && <Text size="sm" color="secondary">{err.name || err.blocks}</Text>}
      <HStack hAlign="end" gap={2}>
        <Button label="Annuler" variant="ghost" onClick={onCancel} />
        <Button label="Enregistrer" variant="primary" isDisabled={Boolean(err.name || err.blocks)} onClick={() => onSave(w)} />
      </HStack>
    </VStack>
  );
}

function Schedule({ w, paces, onPlan, onReplace, quality, onBack }) {
  const [date, setDate] = useState(addDays(todayFn(), 1));
  const { minutes, ...planned } = plannedInterval(w, paces);
  return (
    <VStack gap={4}>
      <Card w={w} paces={paces} />
      <DateInput label="Le" value={date} onChange={(v) => v && setDate(v)} weekStartsOn="mon" />
      <Button label="Prévoir ce jour-là" variant="primary" icon={<Icon icon={CalendarPlus} />}
        onClick={() => onPlan({ id: newId(), date, time: null, sport: 'course', duration: minutes, ...planned })} />
      <SendToWatch threshold={paces?.seuil && Math.round(paces.seuil)} uid={w.id ? `goat-${w.id}-${date}` : undefined} name={w.name || SUBTYPES[w.subtype]} date={date} description={intervalToIcu(w, paces)} />
      {quality.length > 0 && (
        <VStack gap={2}>
          <Text weight="semibold">Ou remplacer une séance du programme</Text>
          {quality.map((q) => (
            <Button key={q.id} label={`${formatDay(q.date)} · ${q.title}`} icon={<Icon icon={Repeat} />}
              onClick={() => onReplace(q, { duration_min: minutes, ...planned, custom_id: w.id })} />
          ))}
        </VStack>
      )}
      <HStack><Button label="Retour" variant="ghost" onClick={onBack} /></HStack>
    </VStack>
  );
}

/**
 * Séances gardées dans le réglage « my_workouts » ({ items }). quality : séances de qualité à venir du programme ({ id, date, title }).
 */
export function IntervalsDialog({ paces, quality = [], onPlan, onReplace, onClose }) {
  const [store, saveStore] = useSetting('my_workouts');
  const [mode, setMode] = useState({ kind: 'list' });
  const mine = store?.items || [];
  const save = (w) => {
    const next = upsertInterval(store, w);
    saveStore(next);
    setMode({ kind: 'list' });
  };
  const title = { list: 'Mes séances de fractionné', edit: 'Ma séance', plan: 'Prévoir la séance' }[mode.kind];
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="form" width="min(34rem, 100vw)" maxHeight="94dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={title} subtitle={mode.kind === 'list' ? 'Crée, garde et place tes séances préférées' : undefined} />
      <VStack gap={4} padding={4}>
        {mode.kind === 'list' && (
          <>
            <Button label="Créer une séance" variant="primary" icon={<Icon icon={Plus} />} onClick={() => setMode({ kind: 'edit', w: emptyInterval() })} />
            {mine.length > 0 && (
              <VStack gap={2}>
                <Text weight="semibold">Mes séances</Text>
                {mine.map((w) => (
                  <Card key={w.id} w={w} paces={paces} onPick={() => setMode({ kind: 'plan', w })} actions={[
                    <Button key="p" label="Prévoir" size="sm" icon={<Icon icon={CalendarPlus} />} onClick={() => setMode({ kind: 'plan', w })} />,
                    <Button key="e" label="Modifier" size="sm" variant="ghost" icon={<Icon icon={Pencil} />} onClick={() => setMode({ kind: 'edit', w })} />,
                    <Button key="d" label="Supprimer" size="sm" variant="ghost" icon={<Icon icon={Trash2} />} onClick={() => saveStore(removeInterval(store, w.id))} />,
                  ]} />
                ))}
              </VStack>
            )}
            <VStack gap={2}>
              <HStack gap={2} vAlign="center"><Icon icon={Timer} size="sm" color="accent" /><Text weight="semibold">Modèles prêts</Text></HStack>
              <Text size="sm" color="secondary">Touche un modèle pour le personnaliser et le garder.</Text>
              {PRESETS.map((w) => <Card key={w.name} w={w} paces={paces} onPick={() => setMode({ kind: 'edit', w: { ...w, id: null, blocks: w.blocks.map((b) => ({ ...b })) } })} />)}
            </VStack>
          </>
        )}
        {mode.kind === 'edit' && <IntervalEditor initial={mode.w} paces={paces} onSave={save} onCancel={() => setMode({ kind: 'list' })} />}
        {mode.kind === 'plan' && (
          <Schedule w={mode.w} paces={paces} quality={quality} onBack={() => setMode({ kind: 'list' })}
            onPlan={(pl) => { onPlan(pl); onClose(); }} onReplace={(q, patch) => { onReplace(q, patch); onClose(); }} />
        )}
      </VStack>
    </Dialog>
  );
}

// Séances de qualité à venir du programme (3 prochaines semaines), pour les remplacer par une séance perso.
export function upcomingQuality(program, today) {
  if (!program) return [];
  const end = addDays(startOfWeek(today), 20);
  const T = { fractionne: 'Fractionné', seuil: 'Seuil', cotes: 'Côtes' };
  return program.workouts.filter((w) => T[w.subtype] && !w.skipped && w.date >= today && w.date <= end).map((w) => ({ id: w.id, date: w.date, title: T[w.subtype] }));
}
