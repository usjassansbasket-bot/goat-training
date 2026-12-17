// Noter une séance en 3 secondes : trois visages, le reste vient du programme.
import { useState } from 'react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Smile, Meh, Frown } from 'lucide-react';
import * as store from '../lib/store.js';
import { emptySession, normalizeSession } from '../lib/sessions.js';
import { suggestShoe, suggestRoute, EMPTY_GEAR } from '../lib/gear.js';
import { formatDuration } from '../lib/dates.js';
import { comparePast, duelText } from '../lib/adapt.js';
import { sessionFromWorkout } from './Workout.jsx';
import { showToast } from './Toast.jsx';
import { FinishTape } from './Anim.jsx';

const FACES = [
  { effort: 3, label: 'Facile', icon: Smile, color: '#2fbf71' },
  { effort: 5, label: 'Correct', icon: Meh, color: '#f2c14e' },
  { effort: 8, label: 'Dur', icon: Frown, color: '#ff5d6e' },
];
const km = (v) => String(Math.round(v * 10) / 10).replace('.', ',');

// Allure estimée : moyenne de l'allure facile, un peu plus vite pour une séance de qualité.
export function estimatePace(profile, isQuality) {
  const f = profile?.paces?.facile;
  const easy = f ? (f[0] + f[1]) / 2 : 360;
  return isQuality ? easy * 0.92 : easy;
}

export function baseSession(item) {
  if (item.source === 'programme') return sessionFromWorkout(item.workout);
  return { ...emptySession(item.kind, item.date), subtype: item.subtype, duration_min: item.duration, effort: item.effort, ...(item.source === 'prevu' ? { plan_id: item.plan.id } : {}) };
}

export function QuickRate({ item, profile, gear: g, sessions, onClose, onDetails, adapted }) {
  const gear = { ...EMPTY_GEAR, ...(g || {}) };
  const base = baseSession(item);
  const duration = adapted?.duration || Number(base.duration_min) || 45;
  const isRun = base.sport === 'course';
  const route = isRun ? suggestRoute(gear.routes, (duration * 60) / estimatePace(profile, item.isQuality)) : null;
  const [dist, setDist] = useState(isRun ? Math.round(((duration * 60) / estimatePace(profile, item.isQuality)) * 10) / 10 : null);
  const shoe = isRun ? suggestShoe(gear.shoes, sessions, base.subtype) : null;
  const [done, setDone] = useState(null);

  const save = async (effort) => {
    const s = await store.save('sessions', normalizeSession({
      ...base, duration_min: duration, effort, distance_km: isRun ? dist : base.distance_km, source: 'rapide',
      shoe_id: shoe?.id, note: base.note || '',
    }));
    showToast({ text: `${item.title} noté`, undo: () => store.remove('sessions', s.id) });
    setDone({ s, duel: comparePast(s, [...sessions, s]) });
  };

  if (done) {
    return <FinishTape seconds={Math.round(duration * 60)} title="C'est fait !" subtitle={done.duel ? duelText(done.duel) : shoe ? `+${km(dist)} km pour ${shoe.name}` : undefined} onDone={onClose} />;
  }
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width="min(26rem, 100vw)">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={`Comment s'est passé ton ${item.title.toLowerCase()} ?`} subtitle={formatDuration(duration)} />
      <VStack gap={4} padding={4}>
        <HStack gap={2}>
          {FACES.map((f) => (
            <button key={f.label} type="button" onClick={() => save(f.effort)} aria-label={`${f.label} (effort ${f.effort} sur 10)`}
              style={{ flex: 1, minHeight: 104, borderRadius: 18, border: 0, cursor: 'pointer', font: 'inherit', fontWeight: 700, color: '#fff', background: f.color, display: 'grid', placeItems: 'center', gap: 4, padding: 10 }}>
              <f.icon size={40} strokeWidth={1.8} aria-hidden="true" />
              {f.label}
            </button>
          ))}
        </HStack>
        {isRun && (
          <NumberInput label="Distance (estimée)" units="km" value={dist} min={0.1} step={0.1} onChange={(v) => setDist(v)}
            description={route ? `${route.route.name}${route.laps > 1 ? ` × ${route.laps}` : ''} ≈ ${km(route.km)} km` : 'Corrige si ta montre dit autre chose.'} />
        )}
        {shoe && <Text type="supporting" color="secondary">{`Avec ${shoe.name}`}</Text>}
        <HStack hAlign="between">
          <Button label="Pas fait" variant="ghost" onClick={onClose} />
          <Button label="Plus de détails" variant="ghost" onClick={() => onDetails({ ...base, duration_min: duration, distance_km: dist ?? base.distance_km, shoe_id: shoe?.id })} />
        </HStack>
      </VStack>
    </Dialog>
  );
}
