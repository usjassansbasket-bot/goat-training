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
import { Text } from '@astryxdesign/core/Text';
import { List, ListItem } from '@astryxdesign/core/List';
import { Icon } from '@astryxdesign/core/Icon';
import { Check, Pencil, Plus, Trash2, Watch } from 'lucide-react';
import { Chips } from './Chips.jsx';
import { kindColor } from './Hybrid.jsx';
import { SPORTS } from '../lib/sessions.js';
import { FOCUS } from '../lib/renfo.js';
import { intervalsConnected } from '../lib/icu.js';
import { watchPayload } from '../lib/watch.js';
import { emptyInterval, plannedInterval, removeInterval, upsertInterval } from '../lib/intervals.js';
import { modelsFor, isModel, INTERVAL_TYPES } from '../lib/models.js';
import { IntervalEditor } from './Intervals.jsx';
import { sendToWatch } from './SendToWatch.jsx';
import { useSetting } from './hooks.js';
import { newId } from '../lib/store.js';
import { today } from '../lib/dates.js';

const DEFAULT_MIN = { course: 45, basket: 90, muscu: 25, autre: 60 };
const typesOf = (sport) => (sport === 'muscu'
  ? Object.entries(FOCUS).map(([value, f]) => ({ value, label: f.short }))
  : Object.entries(SPORTS[sport].subtypes).map(([value, label]) => ({ value, label })));

// Choix d'un modèle ; une fois choisi, la liste se replie sur lui.
function Models({ groups, picked, onPick, onClear, onCustomize, onCreate, onRemove }) {
  const row = (m, end) => (
    <ListItem key={m.key} itemKey={m.key} label={m.title} description={<Text type="supporting" color="secondary">{m.text}</Text>}
      onClick={() => onPick(m)} isSelected={picked === m} endContent={end} />
  );
  if (picked) {
    return (
      <VStack gap={2}>
        <Text weight="semibold">Séance choisie</Text>
        <List>{row(picked, <Icon icon={Check} size="sm" color="accent" />)}</List>
        <HStack gap={1} wrap="wrap">
          <Button label="Changer" size="sm" onClick={onClear} />
          {picked.interval?.blocks && <Button label="Personnaliser" size="sm" variant="ghost" icon={<Icon icon={Pencil} />} onClick={() => onCustomize(picked)} />}
          {picked.own && <Button label="Supprimer ce modèle" size="sm" variant="ghost" icon={<Icon icon={Trash2} />} onClick={() => onRemove(picked)} />}
        </HStack>
      </VStack>
    );
  }
  return (
    <VStack gap={3}>
      {onCreate && <HStack><Button label="Créer ma séance" icon={<Icon icon={Plus} />} onClick={onCreate} /></HStack>}
      {groups.map((g) => (
        <VStack key={g.id} gap={1}>
          <Text weight="semibold">{g.label}</Text>
          <List hasDividers>{g.items.map((m) => row(m))}</List>
        </VStack>
      ))}
    </VStack>
  );
}

// athlete : séance ajoutée par un coach au programme de quelqu'un d'autre (son profil, son programme, pas d'envoi sur ma montre).
export function PlanDialog({ plan, sports = ['course'], athlete = null, onSave, onDelete, onClose }) {
  const [myProfile] = useSetting('profile');
  const [myProgram] = useSetting('program');
  const profile = athlete ? athlete.profile : myProfile;
  const program = athlete ? athlete.program : myProgram;
  const [custom, saveCustom] = useSetting('my_workouts');
  const [editing, setEditing] = useState(null); // fractionné en cours de création ou de modification
  const isNew = !plan.id;
  const startSport = plan.sport || (sports.includes('course') ? 'course' : sports[0] || 'course');
  const [p, setP] = useState({ date: today(), time: null, duration: DEFAULT_MIN[startSport], details: '', ...plan, sport: startSport, subtype: plan.subtype || typesOf(startSport)[0].value });
  const set = (patch) => setP((cur) => ({ ...cur, ...patch }));
  const sportList = athlete ? ['course'] : [...new Set([...sports.filter((s) => SPORTS[s] && s !== 'muscu'), 'muscu'])];
  const ok = p.date && Number(p.duration) > 0;
  const save = (toWatch) => {
    const pl = { ...p, id: p.id || newId(), duration: Number(p.duration) };
    onSave(pl);
    if (toWatch) sendToWatch(watchPayload(pl, profile?.paces));
    onClose();
  };
  const groups = p.sport === 'course' ? modelsFor({ subtype: p.subtype, program, mine: custom?.items, paces: profile?.paces, today: today() }).map((g) => (athlete && g.id === 'programme' ? { ...g, label: 'Dans son programme' } : g)) : [];
  const picked = groups.flatMap((g) => g.items).find((m) => isModel(m, p)) || null;
  const pick = (m) => set({ subtype: m.subtype, duration: m.duration, details: m.details, interval: m.interval });
  const clearModel = { details: '', interval: null };
  // Changer de type ou de sport retire le modèle choisi, mais garde une note écrite à la main.
  const change = (patch) => set({ ...patch, ...(picked ? clearModel : {}) });
  const saveInterval = (w) => {
    const id = w.id || `int-${newId()}`;
    saveCustom(upsertInterval(custom, { ...w, id }));
    const { minutes, ...planned } = plannedInterval({ ...w, id }, profile?.paces);
    set({ duration: minutes, ...planned });
    setEditing(null);
  };
  if (editing) {
    return (
      <Dialog isOpen onOpenChange={(o) => !o && setEditing(null)} purpose="form" width="min(34rem, 100vw)" maxHeight="94dvh">
        <DialogHeader onOpenChange={(o) => !o && setEditing(null)} title="Ma séance" subtitle="Elle sera gardée dans « Mes séances »" />
        <VStack gap={4} padding={4}><IntervalEditor initial={editing} paces={profile?.paces} onSave={saveInterval} onCancel={() => setEditing(null)} /></VStack>
      </Dialog>
    );
  }
  const canWatch = !athlete && intervalsConnected() && p.date >= today() && Boolean(watchPayload(p));
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="form" width="min(32rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={isNew ? 'Séance à prévoir' : 'Modifier la séance prévue'} subtitle={athlete ? `Ajoutée au programme de ${athlete.name}` : 'Hors programme : tu pourras la déplacer ensuite.'} />
      <VStack gap={4} padding={4}>
        <Chips label="Sport" value={p.sport} onChange={(v) => v && change({ sport: v, subtype: typesOf(v)[0].value, duration: DEFAULT_MIN[v] })}
          options={sportList.map((s) => ({ value: s, label: SPORTS[s].label, color: kindColor(s) }))} />
        <Chips label={p.sport === 'muscu' ? 'Thème' : 'Type'} value={p.subtype} onChange={(v) => v && change({ subtype: v })} options={typesOf(p.sport)} color={kindColor(p.sport)} />
        {(groups.length > 0 || (p.sport === 'course' && INTERVAL_TYPES.includes(p.subtype))) && (
          <Models groups={groups} picked={picked} onPick={pick} onClear={() => set(clearModel)}
            onCreate={INTERVAL_TYPES.includes(p.subtype) ? () => setEditing({ ...emptyInterval(), subtype: p.subtype }) : null}
            onCustomize={(m) => { const { plannedAs: _, ...w } = m.interval; setEditing({ ...w, id: m.own ? w.id : null, blocks: w.blocks.map((b) => ({ ...b })) }); }}
            onRemove={(m) => { saveCustom(removeInterval(custom, m.interval.id)); set(clearModel); }} />
        )}
        <DateInput label="Jour" value={p.date} onChange={(v) => v && set({ date: v })} weekStartsOn="mon" />
        <HStack gap={3} wrap="wrap">
          <TimeInput label="Heure (facultatif)" hourFormat="24h" increment={15} hasClear value={p.time || undefined} onChange={(v) => set({ time: v ? String(v).slice(0, 5) : null })} />
          <NumberInput label="Durée" units="min" value={p.duration ?? ''} min={5} max={600} step={5} onChange={(v) => set({ duration: v })} />
        </HStack>
        {!picked && <TextInput label="Note (facultatif)" value={p.details || ''} onChange={(v) => set({ details: v })} placeholder="Ex. 6 × 400 m, avec le club…" />}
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
