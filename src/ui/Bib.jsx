// Dossard virtuel : ton numéro, les tampons des séances clés, puis ton plan de course kilomètre par kilomètre.
import { useState } from 'react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Check, X } from 'lucide-react';
import { bibNumber, bibStamps, racePlan } from '../lib/adapt.js';
import { predictTime, formatTime, parseTime } from '../lib/profile.js';
import { formatShort, formatDay, diffDays } from '../lib/dates.js';
import { storyCourse } from '../lib/stories.js';
import { ShareCard } from './ShareCard.jsx';

const km = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const clock = (s) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const p = (x) => String(x).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(r)}` : `${m}:${p(r)}`;
};

export function Bib({ goal, profile, program, sessions, today, wallImage, onClose }) {
  const name = profile?.answers?.prenom || '';
  const stamps = bibStamps(program, sessions, today, goal.date);
  const vdot = profile?.paces?.vdot;
  const pred = vdot && goal.distance_km ? Math.round(predictTime(vdot, goal.distance_km * 1000)) : null;
  const [target, setTarget] = useState(pred ? clock(pred) : '');
  const [story, setStory] = useState(false);
  const secs = parseTime(target);
  const plan = goal.distance_km && secs ? racePlan(goal.distance_km, secs) : [];
  const n = diffDays(today, goal.date);
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width="min(32rem, 100vw)" maxHeight="94dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title="Mon dossard" subtitle={`${goal.name} · ${formatDay(goal.date)}`} />
      <VStack gap={4} padding={4}>
        <div style={{ borderRadius: 22, padding: 18, background: 'linear-gradient(160deg,#ff5d8f,#ff8a3d)' }}>
          <div className="ms-pop" style={{ background: '#fff', color: '#111', borderRadius: 16, padding: '16px 14px', textAlign: 'center', position: 'relative', boxShadow: '0 10px 30px rgba(0,0,0,.25)' }}>
            {[10, null].map((l, i) => <span key={i} aria-hidden="true" style={{ position: 'absolute', top: 10, [i ? 'right' : 'left']: 10, width: 12, height: 12, borderRadius: 12, background: '#ff8a3d55' }} />)}
            <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '.08em', color: '#ff5d8f' }}>{goal.name.toUpperCase()}</div>
            <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1, letterSpacing: '-.03em', margin: '6px 0' }}>{bibNumber(goal)}</div>
            <div style={{ fontSize: 14, color: '#555' }}>{[name, goal.distance_km && `${km(goal.distance_km)} km`, n > 0 ? `J-${n}` : 'Jour J'].filter(Boolean).join(' · ')}</div>
          </div>
        </div>

        {stamps.length > 0 && (
          <VStack gap={2}>
            <Text weight="semibold">{`Tampons : ${stamps.filter((s) => s.done).length} séances clés sur ${stamps.length}`}</Text>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(56px, 1fr))', gap: 8 }}>
              {stamps.map((s) => (
                <div key={s.id} title={`${s.title} · ${formatShort(s.date)}`} style={{ display: 'grid', justifyItems: 'center', gap: 2 }}>
                  <span style={{ width: 44, height: 44, borderRadius: 44, display: 'grid', placeItems: 'center', transform: s.done ? 'rotate(-12deg)' : 'none',
                    border: s.done ? '3px solid #ff5d8f' : '2px dashed var(--color-border)', color: s.done ? '#ff5d8f' : 'var(--color-text-secondary)', opacity: s.missed ? 0.5 : 1 }}>
                    {s.done ? <Check size={22} strokeWidth={3} /> : s.missed ? <X size={18} /> : null}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>{formatShort(s.date)}</span>
                </div>
              ))}
            </div>
          </VStack>
        )}

        {goal.distance_km ? (
          <VStack gap={2}>
            <Text weight="semibold">Plan de course</Text>
            <TextInput label="Temps visé" value={target} onChange={setTarget} placeholder="Ex. 44:30 ou 1:39:00"
              description={pred ? `D'après ton niveau : ${formatTime(pred)}${goal.elevation_m > 300 ? ' (sans compter le dénivelé)' : ''}` : 'Indique le temps que tu vises.'} />
            {plan.length > 0 && (
              <div style={{ borderRadius: 14, overflow: 'hidden', border: '1px solid var(--color-border)' }}>
                {plan.map((r, i) => (
                  <div key={r.km} style={{ display: 'grid', gridTemplateColumns: '3.4rem 1fr 1fr', gap: 8, padding: '8px 12px', alignItems: 'center',
                    background: i % 2 ? 'transparent' : 'var(--color-background-muted)', fontVariantNumeric: 'tabular-nums', fontSize: 14 }}>
                    <b>{`${km(r.km)} km`}</b>
                    <span>{r.label.replace('/km', '')}</span>
                    <span style={{ color: 'var(--color-text-secondary)', textAlign: 'right' }}>{clock(r.at)}</span>
                    {r.note && <span style={{ gridColumn: '1 / -1', fontSize: 13, color: 'var(--color-text-secondary)' }}>{r.note}</span>}
                  </div>
                ))}
              </div>
            )}
            <Text type="supporting" color="secondary">Départ un peu plus prudent, accélération sur le dernier cinquième : c'est souvent comme ça qu'on bat son chrono.</Text>
          </VStack>
        ) : <Text color="secondary">Ajoute la distance de la course dans Objectifs pour obtenir ton plan kilomètre par kilomètre.</Text>}

        <HStack gap={2} hAlign="end">
          <Button label="Fermer" variant="ghost" onClick={onClose} />
          <Button label="Créer ma story" variant="primary" onClick={() => setStory(true)} />
        </HStack>
      </VStack>
      {story && <ShareCard contents={{ course: storyCourse(goal, profile, today, name, stamps) }} initial="course" image={wallImage} onClose={() => setStory(false)} />}
    </Dialog>
  );
}
