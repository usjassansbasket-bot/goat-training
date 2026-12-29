// Séance à prévoir : n'importe quel sport, n'importe quel jour, hors programme. Elle se déplace ensuite comme les autres.
import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { DateInput } from '@astryxdesign/core/DateInput';
import { TimeInput } from '@astryxdesign/core/TimeInput';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Icon } from '@astryxdesign/core/Icon';
import { Watch } from 'lucide-react';
import { Chips } from './Chips.jsx';
import { kindColor } from './Hybrid.jsx';
import { SPORTS } from '../lib/sessions.js';
import { FOCUS } from '../lib/renfo.js';
import { intervalsConnected } from '../lib/icu.js';
import { watchPayload } from '../lib/watch.js';
import { sendToWatch } from './SendToWatch.jsx';
import { useSetting } from './hooks.js';
import { newId } from '../lib/store.js';
import { today } from '../lib/dates.js';

const DEFAULT_MIN = { course: 45, basket: 90, muscu: 25, autre: 60 };
const typesOf = (sport) => (sport === 'muscu'
  ? Object.entries(FOCUS).map(([value, f]) => ({ value, label: f.short }))
  : Object.entries(SPORTS[sport].subtypes).map(([value, label]) => ({ value, label })));

export function PlanDialog({ plan, sports = ['course'], onSave, onDelete, onClose }) {
  const [profile] = useSetting('profile');
  const isNew = !plan.id;
  const startSport = plan.sport || (sports.includes('course') ? 'course' : sports[0] || 'course');
  const [p, setP] = useState({ date: today(), time: null, duration: DEFAULT_MIN[startSport], details: '', ...plan, sport: startSport, subtype: plan.subtype || typesOf(startSport)[0].value });
  const set = (patch) => setP((cur) => ({ ...cur, ...patch }));
  const sportList = [...new Set([...sports.filter((s) => SPORTS[s] && s !== 'muscu'), 'muscu'])];
  const ok = p.date && Number(p.duration) > 0;
  const save = (toWatch) => {
    const pl = { ...p, id: p.id || newId(), duration: Number(p.duration) };
    onSave(pl);
    if (toWatch) sendToWatch(watchPayload(pl, profile?.paces));
    onClose();
  };
  const canWatch = intervalsConnected() && p.date >= today() && Boolean(watchPayload(p));
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="form" width="min(32rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={isNew ? 'Séance à prévoir' : 'Modifier la séance prévue'} subtitle="Hors programme : tu pourras la déplacer ensuite." />
      <VStack gap={4} padding={4}>
        <Chips label="Sport" value={p.sport} onChange={(v) => v && set({ sport: v, subtype: typesOf(v)[0].value, duration: DEFAULT_MIN[v] })}
          options={sportList.map((s) => ({ value: s, label: SPORTS[s].label, color: kindColor(s) }))} />
        <Chips label={p.sport === 'muscu' ? 'Thème' : 'Type'} value={p.subtype} onChange={(v) => v && set({ subtype: v })} options={typesOf(p.sport)} color={kindColor(p.sport)} />
        <DateInput label="Jour" value={p.date} onChange={(v) => v && set({ date: v })} weekStartsOn="mon" />
        <HStack gap={3} wrap="wrap">
          <TimeInput label="Heure (facultatif)" hourFormat="24h" increment={15} hasClear value={p.time || undefined} onChange={(v) => set({ time: v ? String(v).slice(0, 5) : null })} />
          <NumberInput label="Durée" units="min" value={p.duration ?? ''} min={5} max={600} step={5} onChange={(v) => set({ duration: v })} />
        </HStack>
        <TextInput label="Note (facultatif)" value={p.details || ''} onChange={(v) => set({ details: v })} placeholder="Ex. 6 × 400 m, avec le club…" />
        {canWatch && <Button label="Prévoir et envoyer sur ma montre" icon={<Icon icon={Watch} />} isDisabled={!ok} onClick={() => save(true)} />}
        <HStack gap={2} hAlign="between" wrap="wrap">
          {!isNew ? <Button label="Supprimer" variant="ghost" onClick={() => { onDelete(p); onClose(); }} /> : <span />}
          <HStack gap={2}>
            <Button label="Annuler" variant="ghost" onClick={onClose} />
            <Button label="Prévoir" variant="primary" isDisabled={!ok} onClick={() => save(false)} />
          </HStack>
        </HStack>
      </VStack>
    </Dialog>
  );
}
