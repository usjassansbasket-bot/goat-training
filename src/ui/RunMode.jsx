// « Je sors courir » : l'appli choisit la séance, le parcours, la tenue et la chaussure,
// puis feux de départ, chrono plein écran, tours, et ruban d'arrivée.
import { useEffect, useRef, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Icon } from '@astryxdesign/core/Icon';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { X, Pause, Play, Flag, Timer, Music2 } from 'lucide-react';
import * as store from '../lib/store.js';
import { normalizeSession } from '../lib/sessions.js';
import { suggestShoe, suggestRoute, EMPTY_GEAR } from '../lib/gear.js';
import { formatDuration } from '../lib/dates.js';
import { formatPace } from '../lib/profile.js';
import { comparePast, duelText } from '../lib/adapt.js';
import { StartLights, FinishTape } from './Anim.jsx';
import { OutfitList } from '../pages/GearPage.jsx';
import { baseSession, estimatePace } from './QuickRate.jsx';
import { useMetronome } from './Metronome.jsx';
import { showToast } from './Toast.jsx';
import { beep, buzz } from './sound.js';

const km = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const clock = (s) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = Math.floor(s % 60);
  const p = (x) => String(x).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(r)}` : `${p(m)}:${p(r)}`;
};
const btn = (primary) => ({ minHeight: 56, minWidth: 56, padding: '0 22px', borderRadius: 18, border: 0, cursor: 'pointer', font: 'inherit', fontWeight: 800, fontSize: 18,
  background: primary ? '#fff' : 'rgba(255,255,255,.16)', color: primary ? '#1d3c9a' : '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8 });
const FACES = [{ e: 3, l: 'Facile', c: '#2fbf71' }, { e: 5, l: 'Correct', c: '#f2c14e' }, { e: 8, l: 'Dur', c: '#ff5d6e' }];

export function RunMode({ item, adapted, profile, gear: g, sessions, weather, prefs, onClose }) {
  const gear = { ...EMPTY_GEAR, ...(g || {}) };
  const base = baseSession(item);
  const duration = adapted?.duration || Number(base.duration_min) || 40;
  const pace = estimatePace(profile, item.isQuality);
  const targetKm = (duration * 60) / pace;
  const route = suggestRoute(gear.routes, targetKm);
  const shoe = suggestShoe(gear.shoes, sessions, base.subtype);
  const easy = profile?.paces?.facile;
  const [phase, setPhase] = useState('prep'); // prep | lights | run | end | done
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [laps, setLaps] = useState([]);
  const [metro, setMetro] = useState(false);
  const [dist, setDist] = useState(null);
  const [saved, setSaved] = useState(null);
  const t0 = useRef(0);
  const acc = useRef(0);
  useMetronome(prefs?.cadence || 172, metro && phase === 'run' && !paused);

  useEffect(() => {
    if (phase !== 'run' || paused) return undefined;
    t0.current = performance.now();
    const id = setInterval(() => setElapsed(acc.current + (performance.now() - t0.current) / 1000), 250);
    return () => { acc.current += (performance.now() - t0.current) / 1000; clearInterval(id); };
  }, [phase, paused]);
  // Bip à l'heure prévue.
  const halfway = useRef(false);
  useEffect(() => {
    if (phase !== 'run') return;
    if (!halfway.current && elapsed >= duration * 30) { halfway.current = true; beep(880, 160); buzz(60); }
  }, [elapsed, phase, duration]);

  const finish = () => {
    setPaused(true);
    const est = Math.max(0.1, elapsed / pace);
    setDist(Math.round((route && Math.abs(route.km - est) / est < 0.25 ? route.km : est) * 10) / 10);
    setPhase('end');
  };
  const save = async (effort) => {
    const minutes = Math.max(1, Math.round(elapsed / 60));
    const s = await store.save('sessions', normalizeSession({
      ...base, duration_min: minutes, distance_km: dist, effort, source: 'chrono', shoe_id: shoe?.id, route_id: route?.route.id,
      note: laps.length ? `Tours : ${laps.map((l, i) => `${i + 1}) ${clock(l)}`).join(', ')}` : base.note || '',
    }));
    showToast({ text: 'Sortie enregistrée', undo: () => store.remove('sessions', s.id) });
    setSaved({ s, duel: comparePast(s, [...sessions, s]) });
    setPhase('done');
  };

  if (phase === 'lights') return <StartLights onDone={() => setPhase('run')} />;
  if (phase === 'done') {
    return <FinishTape seconds={Math.round(elapsed)} title="Sortie bouclée !" subtitle={saved?.duel ? duelText(saved.duel) : dist ? `${km(dist)} km à ${formatPace(elapsed / dist)}` : undefined} onDone={onClose} />;
  }

  const left = Math.max(0, duration * 60 - elapsed);
  return (
    <div className="ms-fade" data-noswipe="" role="dialog" aria-modal="true" aria-label="Je sors courir"
      style={{ position: 'fixed', inset: 0, zIndex: 100, color: '#fff', overflowY: 'auto', background: 'radial-gradient(130% 90% at 80% 0%, #6f9dff 0%, #3d7bff 40%, #14266b 100%)', display: 'flex', flexDirection: 'column', padding: 'calc(16px + env(safe-area-inset-top)) 20px calc(20px + env(safe-area-inset-bottom))' }}>
      <HStack hAlign="between" vAlign="center">
        <Text weight="semibold" color="inherit">{phase === 'prep' ? 'Je sors courir' : adapted?.title || item.title}</Text>
        <button type="button" aria-label="Quitter" onClick={onClose} style={{ width: 44, height: 44, borderRadius: 44, border: 0, background: 'rgba(255,255,255,.18)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
          <Icon icon={X} size="md" color="inherit" />
        </button>
      </HStack>

      {phase === 'prep' && (
        <VStack gap={4} style={{ flex: 1, paddingTop: 18 }}>
          <VStack gap={1}>
            <Text color="inherit" style={{ opacity: 0.8 }}>Au programme</Text>
            <Text size="4xl" weight="bold" color="inherit">{`${adapted?.title || item.title} · ${formatDuration(duration)}`}</Text>
            {(adapted?.details || item.details) && <Text color="inherit" style={{ opacity: 0.9 }}>{adapted?.details || item.details}</Text>}
            {easy && !item.isQuality && <Text color="inherit" style={{ opacity: 0.9 }}>{`Allure : ${formatPace(easy[0]).replace('/km', '')} à ${formatPace(easy[1])}`}</Text>}
          </VStack>
          {[
            route && ['Parcours', `${route.route.name}${route.laps > 1 ? ` × ${route.laps}` : ''} · ${km(route.km)} km`],
            shoe && ['Chaussures', shoe.name],
          ].filter(Boolean).map(([k, v]) => (
            <div key={k} style={{ padding: 14, borderRadius: 18, background: 'rgba(255,255,255,.14)' }}>
              <Text size="sm" color="inherit" style={{ opacity: 0.8 }}>{k}</Text>
              <Text weight="semibold" size="lg" color="inherit">{v}</Text>
            </div>
          ))}
          <div style={{ padding: 14, borderRadius: 18, background: 'rgba(255,255,255,.14)', color: 'var(--color-text-primary)' }}>
            <Text size="sm" color="inherit" style={{ opacity: 0.8, color: '#fff' }}>{weather ? `Tenue pour ${Math.round(weather.temp)} °C${weather.rain ? ', pluie' : ''}${weather.wind ? ', vent' : ''}` : 'Tenue (indique la météo sur l\'accueil)'}</Text>
            <div style={{ marginTop: 8 }}><OutfitList clothes={gear.clothes} weather={weather || { temp: 10 }} intense={item.isQuality} /></div>
          </div>
          {(adapted?.notes || []).map((n) => <Text key={n} color="inherit" style={{ opacity: 0.9 }}>{n}</Text>)}
          <button type="button" aria-pressed={metro} onClick={() => setMetro(!metro)} style={{ ...btn(false), justifyContent: 'flex-start', fontWeight: 700, fontSize: 16, background: metro ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.12)' }}>
            <Icon icon={Music2} size="sm" color="inherit" />{`Métronome ${prefs?.cadence || 172} pas/min : ${metro ? 'oui' : 'non'}`}
          </button>
          <div style={{ marginTop: 'auto' }}><button type="button" onClick={() => setPhase('lights')} style={{ ...btn(true), width: '100%', fontSize: 22 }}>Go</button></div>
        </VStack>
      )}

      {phase === 'run' && (
        <VStack gap={4} hAlign="center" vAlign="center" style={{ flex: 1, textAlign: 'center' }}>
          <Text color="inherit" style={{ opacity: 0.8 }}>{paused ? 'En pause' : 'Temps'}</Text>
          <div style={{ fontSize: 'min(26vw, 120px)', fontWeight: 800, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{clock(elapsed)}</div>
          <Text color="inherit" style={{ opacity: 0.85 }}>{left > 0 ? `Encore ${clock(left)} prévues` : 'Durée prévue atteinte : bravo !'}</Text>
          {laps.length > 0 && <Text color="inherit" style={{ opacity: 0.85 }}>{`Tour ${laps.length} : ${clock(laps[laps.length - 1])}`}</Text>}
          <HStack gap={2}>
            <button type="button" style={btn(false)} onClick={() => setPaused(!paused)} aria-label={paused ? 'Reprendre' : 'Pause'}><Icon icon={paused ? Play : Pause} size="md" color="inherit" /></button>
            <button type="button" style={btn(false)} onClick={() => { const prev = laps.reduce((a, b) => a + b, 0); setLaps([...laps, elapsed - prev]); buzz(30); beep(1200, 80); }} aria-label="Tour"><Icon icon={Timer} size="md" color="inherit" /> Tour</button>
            <button type="button" style={btn(true)} onClick={finish}><Icon icon={Flag} size="md" color="inherit" /> Terminer</button>
          </HStack>
        </VStack>
      )}

      {phase === 'end' && (
        <VStack gap={4} style={{ flex: 1, paddingTop: 24 }}>
          <Text size="4xl" weight="bold" color="inherit">{clock(elapsed)}</Text>
          <div style={{ background: 'var(--color-background-surface)', borderRadius: 18, padding: 14 }}>
            <NumberInput label="Distance" units="km" value={dist} min={0.1} step={0.1} onChange={setDist} description="Estimée : corrige avec ta montre si besoin." />
          </div>
          <Text weight="semibold" color="inherit">Comment c'était ?</Text>
          <HStack gap={2}>
            {FACES.map((f) => (
              <button key={f.l} type="button" disabled={!(dist > 0)} onClick={() => save(f.e)} style={{ ...btn(false), flex: 1, minHeight: 80, background: f.c }}>{f.l}</button>
            ))}
          </HStack>
          <button type="button" onClick={() => { setPaused(false); setPhase('run'); }} style={{ ...btn(false), marginTop: 'auto' }}>Reprendre la course</button>
        </VStack>
      )}
    </div>
  );
}
