// Séance de renfo en direct : plein écran, un exercice à la fois, chrono pour les exercices en secondes,
// repos entre les séries, bip et vibration, puis la séance se note toute seule.
import { useEffect, useMemo, useRef, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Slider } from '@astryxdesign/core/Slider';
import { Icon } from '@astryxdesign/core/Icon';
import { X, SkipForward, Pause, Play } from 'lucide-react';
import { isTimed, sideLabel, EXERCISE_BY_ID, GROUPS } from '../lib/exercises.js';
import { emptySession, normalizeSession } from '../lib/sessions.js';
import * as store from '../lib/store.js';
import { StartLights } from './Anim.jsx';
import { today } from '../lib/dates.js';
import { ExerciseFigure } from './ExerciseFigure.jsx';
import { MuscleChips } from './ExerciseSheet.jsx';
import { FIGURES } from '../lib/figures.js';

const REST = 30;
let audio = null;
export function beep(freq = 880, ms = 160) {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.18, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + ms / 1000);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + ms / 1000);
  } catch { /* son indisponible */ }
}
export const buzz = (p) => navigator.vibrate?.(p);
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// Consignes une par une, pour lire sans quitter le mouvement des yeux.
function Cues({ list }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (list.length < 2) return undefined;
    const id = setInterval(() => setN((x) => (x + 1) % list.length), 6000);
    return () => clearInterval(id);
  }, [list]);
  return (
    <button type="button" onClick={() => setN((n + 1) % list.length)} aria-label={`Consigne ${n + 1} sur ${list.length} : ${list[n]}`}
      style={{ border: 0, background: 'none', color: 'inherit', font: 'inherit', padding: 0, maxWidth: 340, minHeight: 64, cursor: 'pointer' }}>
      <Text color="inherit" style={{ opacity: 0.9 }}>{list[n]}</Text>
      <HStack gap={1} hAlign="center" style={{ marginTop: 6 }}>{list.map((x, i) => <span key={x} style={{ width: 6, height: 6, borderRadius: 6, background: '#fff', opacity: i === n ? 1 : 0.35 }} />)}</HStack>
    </button>
  );
}

const btn = (light) => ({
  minHeight: 56, padding: '0 26px', borderRadius: 18, border: light ? 0 : '1.5px solid rgba(255,255,255,.6)',
  background: light ? '#fff' : 'transparent', color: light ? '#3b1d79' : '#fff', font: 'inherit', fontWeight: 800, fontSize: 18, cursor: 'pointer',
});

export function LiveSession({ name, exercises, templateId, extra = null, onClose }) {
  const steps = useMemo(() => exercises.flatMap((x, i) => x.sets.map((s, k) => ({
    i, k, sets: x.sets.length, id: x.exercise_id, name: x.name || EXERCISE_BY_ID[x.exercise_id]?.name || 'Exercice',
    group: GROUPS[EXERCISE_BY_ID[x.exercise_id]?.group] || '', reps: Number(s.reps) || 10, kg: Number(s.kg) || 0, timed: isTimed(x.exercise_id), tip: x.tip,
  }))), [exercises]);
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState('ready'); // ready | work | rest | done
  const [lights, setLights] = useState(false);
  const [left, setLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const [effort, setEffort] = useState(4);
  const [saved, setSaved] = useState(false);
  const started = useRef(Date.now());
  const step = steps[idx];

  useEffect(() => {
    if (!(phase === 'rest' || (phase === 'work' && step?.timed)) || paused) return;
    if (left <= 0) {
      beep(phase === 'rest' ? 660 : 990, 260); buzz([120, 60, 120]);
      if (phase === 'rest') { setPhase('work'); setLeft(steps[idx]?.timed ? steps[idx].reps : 0); } else finishSet();
      return;
    }
    if (left <= 3) beep(520, 90);
    const id = setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => clearTimeout(id);
  }, [phase, left, paused]); // eslint-disable-line react-hooks/exhaustive-deps

  function startWork() { setPhase('work'); setLeft(step.timed ? step.reps : 0); beep(); buzz(40); }
  function finishSet() {
    if (idx >= steps.length - 1) { setPhase('done'); beep(1200, 400); buzz([200, 80, 200, 80, 300]); return; }
    setIdx(idx + 1);
    setPhase('rest');
    setLeft(REST);
  }
  async function save() {
    const mins = Math.max(5, Math.round((Date.now() - started.current) / 60000));
    const s = {
      ...emptySession('muscu', today()), duration_min: mins, effort, note: name, template_id: templateId || undefined, ...(extra || {}),
      exercises: exercises.map((x) => ({ exercise_id: x.exercise_id, name: x.name || EXERCISE_BY_ID[x.exercise_id]?.name || '', sets: x.sets.map((s) => ({ reps: Number(s.reps) || 1, kg: Number(s.kg) || 0 })) })),
    };
    await store.save('sessions', normalizeSession(s));
    setSaved(true);
    setTimeout(onClose, 900);
  }

  const progress = phase === 'done' ? 1 : idx / steps.length;
  const next = steps[idx];
  return (
    <div className="ms-fade" data-noswipe="" role="dialog" aria-modal="true" aria-label={`Séance en direct : ${name}`}
      style={{ position: 'fixed', inset: 0, zIndex: 100, color: '#fff', background: 'radial-gradient(130% 90% at 80% 0%, #b98aff 0%, #7a3fe0 45%, #3b1d79 100%)', display: 'flex', flexDirection: 'column', padding: 'calc(16px + env(safe-area-inset-top)) 20px calc(20px + env(safe-area-inset-bottom))' }}>
      <HStack hAlign="between" vAlign="center">
        <Text weight="semibold" color="inherit">{name}</Text>
        <button type="button" aria-label="Quitter la séance" onClick={onClose} style={{ width: 44, height: 44, borderRadius: 44, border: 0, background: 'rgba(255,255,255,.18)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
          <Icon icon={X} size="md" color="inherit" />
        </button>
      </HStack>
      <div style={{ height: 6, borderRadius: 6, background: 'rgba(255,255,255,.25)', margin: '14px 0 0' }}>
        <div data-anim="" style={{ height: '100%', width: `${progress * 100}%`, borderRadius: 6, background: '#fff', transition: 'width .4s' }} />
      </div>

      <VStack gap={3} hAlign="center" vAlign="center" style={{ flex: 1, textAlign: 'center', overflowY: 'auto', minHeight: 0 }}>
        {phase === 'done' ? (
          <>
            <Text size="4xl" weight="bold" color="inherit">Séance bouclée !</Text>
            <Text color="inherit" style={{ opacity: 0.85 }}>{`${steps.length} séries · ${exercises.length} exercices`}</Text>
            <div style={{ width: '100%', maxWidth: 360, padding: '10px 0', color: '#fff' }}>
              <Slider label="Effort ressenti" value={effort} min={1} max={10} step={1} valueDisplay="text" onChange={setEffort} />
            </div>
            <button type="button" style={btn(true)} onClick={save} disabled={saved}>{saved ? 'Notée ✓' : 'Noter la séance'}</button>
          </>
        ) : (
          <>
            <Text color="inherit" style={{ opacity: 0.8 }}>{phase === 'rest' ? 'Repos · ensuite' : `Exercice ${next.i + 1} / ${exercises.length} · série ${next.k + 1} / ${next.sets}`}</Text>
            {FIGURES[next.id] && (
              <div style={{ width: '100%', maxWidth: 320, borderRadius: 24, boxShadow: '0 14px 40px rgba(0,0,0,.35)' }}>
                <ExerciseFigure key={next.id} id={next.id} radius={24} label={next.name} aids />
              </div>
            )}
            <Text size="3xl" weight="bold" color="inherit" style={{ lineHeight: 1.05 }}>{next.name}</Text>
            {FIGURES[next.id] ? <MuscleChips id={next.id} light /> : next.group && <Text color="inherit" style={{ opacity: 0.75 }}>{next.group}</Text>}
            {FIGURES[next.id]?.how && phase !== 'rest' && <Cues key={next.id} list={FIGURES[next.id].how} />}
            <div key={`${phase}-${idx}`} className="ms-pop" style={{ fontSize: FIGURES[next.id] ? 'clamp(56px, 17vw, 96px)' : 'clamp(72px, 24vw, 120px)', fontWeight: 800, lineHeight: 1, fontVariantNumeric: 'tabular-nums', margin: '10px 0' }}>
              {phase === 'rest' ? clock(left) : next.timed ? (phase === 'work' ? clock(left) : clock(next.reps)) : `× ${next.reps}`}
            </div>
            {sideLabel(next.id) && phase !== 'rest' && <Text weight="semibold" color="inherit">{sideLabel(next.id)}</Text>}
            {next.tip && phase !== 'rest' && <Text size="sm" color="inherit" style={{ opacity: 0.85 }}>{next.tip}</Text>}
            {next.kg > 0 && phase !== 'rest' && <Text color="inherit">{`${String(next.kg).replace('.', ',')} kg`}</Text>}
            <HStack gap={3} hAlign="center" wrap="wrap">
              {phase === 'ready' && <button type="button" style={btn(true)} onClick={() => setLights(true)}>Go</button>}
              {phase === 'work' && !next.timed && <button type="button" style={btn(true)} onClick={() => { beep(); finishSet(); }}>Série faite</button>}
              {phase === 'work' && next.timed && (
                <button type="button" style={btn(true)} onClick={() => setPaused(!paused)} aria-label={paused ? 'Reprendre' : 'Pause'}>
                  <Icon icon={paused ? Play : Pause} size="md" color="inherit" />
                </button>
              )}
              {phase === 'rest' && <button type="button" style={btn(true)} onClick={() => { setLeft(0); }}>Passer le repos</button>}
              {phase !== 'ready' && (
                <button type="button" style={btn(false)} onClick={() => { if (phase === 'rest') setLeft(0); else finishSet(); }} aria-label="Passer">
                  <Icon icon={SkipForward} size="md" color="inherit" />
                </button>
              )}
            </HStack>
          </>
        )}
      </VStack>
      {lights && <StartLights onDone={() => { setLights(false); startWork(); }} />}
      {phase !== 'done' && steps[idx + 1] && (
        <Text justify="center" color="inherit" style={{ opacity: 0.7 }}>{steps[idx + 1].i === step?.i ? `Ensuite : série ${steps[idx + 1].k + 1} / ${steps[idx + 1].sets}` : `Après : ${steps[idx + 1].name}`}</Text>
      )}
    </div>
  );
}
