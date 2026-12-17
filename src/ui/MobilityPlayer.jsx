// Routine de mobilité guidée : plein écran, une étape à la fois, chrono, bip au changement.
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@astryxdesign/core/Icon';
import { X, SkipForward, SkipBack, Pause, Play } from 'lucide-react';
import { routineSteps } from '../lib/renfo.js';
import { beep, buzz } from './LiveSession.jsx';
import { ExerciseFigure } from './ExerciseFigure.jsx';
import { MuscleChips } from './ExerciseSheet.jsx';

const figBox = { width: '100%', maxWidth: 340, boxShadow: '0 14px 40px rgba(0,0,0,.35)', borderRadius: 24 };

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const round = { width: 64, height: 64, borderRadius: 64, border: 0, background: 'rgba(255,255,255,.18)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' };

export function MobilityPlayer({ routine, onClose }) {
  const steps = useMemo(() => routineSteps(routine), [routine]);
  const [idx, setIdx] = useState(-1); // -1 : écran de départ
  const [left, setLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const step = steps[idx];
  const done = idx >= steps.length;

  const go = (i) => {
    if (i >= steps.length) { setIdx(steps.length); beep(1200, 400); buzz([150, 60, 150]); return; }
    setIdx(Math.max(0, i));
    setLeft(steps[Math.max(0, i)].sec);
    beep(); buzz(40);
  };

  useEffect(() => {
    if (idx < 0 || done || paused) return undefined;
    if (left <= 0) { go(idx + 1); return undefined; }
    if (left <= 3) beep(660, 80);
    const id = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(id);
  }, [idx, left, paused]); // eslint-disable-line react-hooks/exhaustive-deps

  // L'écran reste allumé pendant la routine.
  useEffect(() => {
    let lock = null;
    navigator.wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => {});
    return () => { lock?.release?.(); };
  }, []);

  const total = steps.reduce((a, s) => a + s.sec, 0);
  const elapsed = steps.slice(0, Math.max(0, idx)).reduce((a, s) => a + s.sec, 0) + (step ? step.sec - left : 0);

  return createPortal(
    <div data-noswipe="" role="dialog" aria-modal="true" aria-label={routine.name}
      style={{ position: 'fixed', inset: 0, zIndex: 900, color: '#fff', background: 'radial-gradient(130% 90% at 80% 0%, #4fd1c5 0%, #1f8f84 45%, #0d3d3a 100%)',
        display: 'flex', flexDirection: 'column', padding: 'calc(16px + env(safe-area-inset-top)) 20px calc(24px + env(safe-area-inset-bottom))' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <strong style={{ fontSize: 17 }}>{routine.name}</strong>
        <button type="button" aria-label="Quitter la routine" onClick={onClose} style={{ ...round, width: 44, height: 44 }}><Icon icon={X} size="md" color="inherit" /></button>
      </div>
      <div style={{ height: 6, borderRadius: 6, background: 'rgba(255,255,255,.25)', margin: '14px 0 0' }}>
        <div style={{ height: '100%', width: `${Math.min(1, elapsed / total) * 100}%`, borderRadius: 6, background: '#fff', transition: 'width .4s' }} />
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 12, overflowY: 'auto', minHeight: 0 }}>
        {idx < 0 && (
          <>
            <div style={{ fontSize: 15, opacity: 0.85 }}>{`${steps.length} étapes · ${Math.round(total / 60)} min · ${routine.when}`}</div>
            {steps[0].fig && <div style={figBox}><ExerciseFigure id={steps[0].fig} radius={24} label={steps[0].name} /></div>}
            <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.2 }}>{steps[0].name}</div>
            <div style={{ fontSize: 16, opacity: 0.85, maxWidth: 320 }}>{steps[0].cue}</div>
            <button type="button" onClick={() => go(0)} style={{ marginTop: 12, minHeight: 60, padding: '0 40px', borderRadius: 20, border: 0, background: '#fff', color: '#0d3d3a', font: 'inherit', fontWeight: 800, fontSize: 19, cursor: 'pointer' }}>C'est parti</button>
          </>
        )}
        {step && (
          <>
            <div style={{ fontSize: 14, opacity: 0.8 }}>{`Étape ${idx + 1} / ${steps.length}`}</div>
            {step.fig && <div style={figBox}><ExerciseFigure key={step.fig} id={step.fig} radius={24} label={step.name} /></div>}
            <div style={{ fontSize: 26, fontWeight: 800, lineHeight: 1.2 }}>{step.name}</div>
            <div style={{ fontSize: 16, opacity: 0.85, maxWidth: 320 }}>{step.cue}</div>
            {step.fig && <MuscleChips id={step.fig} light />}
            <div aria-live="polite" style={{ fontSize: step.fig ? 64 : 84, fontWeight: 800, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{clock(left)}</div>
            {steps[idx + 1] && <div style={{ fontSize: 14, opacity: 0.75 }}>{`Ensuite : ${steps[idx + 1].name}`}</div>}
          </>
        )}
        {done && (
          <>
            <div style={{ fontSize: 32, fontWeight: 800 }}>Bien joué</div>
            <div style={{ fontSize: 16, opacity: 0.85 }}>{`${Math.round(total / 60)} minutes pour ton corps.`}</div>
            <button type="button" onClick={onClose} style={{ marginTop: 12, minHeight: 60, padding: '0 40px', borderRadius: 20, border: 0, background: '#fff', color: '#0d3d3a', font: 'inherit', fontWeight: 800, fontSize: 19, cursor: 'pointer' }}>Terminer</button>
          </>
        )}
      </div>

      {step && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 22 }}>
          <button type="button" aria-label="Étape précédente" onClick={() => go(idx - 1)} style={round}><Icon icon={SkipBack} size="md" color="inherit" /></button>
          <button type="button" aria-label={paused ? 'Reprendre' : 'Pause'} onClick={() => setPaused((p) => !p)} style={{ ...round, background: '#fff', color: '#0d3d3a' }}><Icon icon={paused ? Play : Pause} size="md" color="inherit" /></button>
          <button type="button" aria-label="Étape suivante" onClick={() => go(idx + 1)} style={round}><Icon icon={SkipForward} size="md" color="inherit" /></button>
        </div>
      )}
    </div>,
    document.body,
  );
}
