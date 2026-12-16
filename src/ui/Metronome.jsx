// Métronome de cadence : un bip discret à 150–190 pas par minute.
import { useEffect, useRef, useState } from 'react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { Slider } from '@astryxdesign/core/Slider';
import { ctx, beep } from './sound.js';

// Programme les bips un peu en avance sur l'horloge audio : régulier même si l'écran rame.
export function useMetronome(bpm, isOn) {
  const [tick, setTick] = useState(0);
  const next = useRef(0);
  useEffect(() => {
    if (!isOn) return undefined;
    const a = ctx();
    if (!a) return undefined;
    next.current = a.currentTime + 0.1;
    let n = 0;
    const id = setInterval(() => {
      const period = 60 / bpm;
      while (next.current < a.currentTime + 0.25) {
        beep(n % 2 ? 1400 : 1700, 35, next.current, 0.12);
        next.current += period;
        n++;
      }
      setTick(n);
    }, 60);
    return () => clearInterval(id);
  }, [bpm, isOn]);
  return tick;
}

export function MetronomeControls({ bpm, setBpm, isOn, setOn }) {
  const tick = useMetronome(bpm, isOn);
  return (
    <VStack gap={3} hAlign="center">
      <div key={tick} aria-hidden="true" style={{ width: 120, height: 120, borderRadius: 120, display: 'grid', placeItems: 'center', fontSize: 34, fontWeight: 800,
        background: isOn ? 'var(--color-accent)' : 'var(--color-background-muted)', color: isOn ? '#fff' : 'var(--color-text-primary)',
        animation: isOn ? `ms-beat ${60 / bpm}s ease-out` : 'none' }}>{bpm}</div>
      <Text color="secondary">pas par minute</Text>
      <div style={{ width: '100%' }}>
        <Slider label="Cadence" value={bpm} min={150} max={195} step={1} valueDisplay="text" onChange={setBpm}
          description="Autour de 170–180 pour la plupart des coureurs. Monte de 5 % maximum à la fois." />
      </div>
      <Button label={isOn ? 'Arrêter' : 'Démarrer'} variant="primary" onClick={() => setOn(!isOn)} />
    </VStack>
  );
}

export function Metronome({ prefs, setPrefs, onClose }) {
  const [bpm, setBpmState] = useState(prefs?.cadence || 172);
  const [on, setOn] = useState(false);
  const setBpm = (v) => { setBpmState(v); setPrefs?.({ cadence: v }); };
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width="min(24rem, 100vw)">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title="Métronome de cadence" subtitle="Pour les éducatifs et les footings" />
      <VStack gap={4} padding={4}>
        <MetronomeControls bpm={bpm} setBpm={setBpm} isOn={on} setOn={setOn} />
        <HStack hAlign="end"><Button label="Fermer" variant="ghost" onClick={onClose} /></HStack>
      </VStack>
    </Dialog>
  );
}
