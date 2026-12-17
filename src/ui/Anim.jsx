// Animations du monde de la course : feux de départ, ruban d'arrivée, coureur sur la piste,
// traces de pas, médaille qui tombe, compteur qui défile.
import { useEffect, useRef, useState } from 'react';
import { beep, buzz, reduceMotion } from './sound.js';

const overlay = { position: 'fixed', inset: 0, zIndex: 120, display: 'grid', placeItems: 'center', color: '#fff', background: 'rgba(8,10,16,.78)', backdropFilter: 'blur(6px)' };

// Feux de départ : trois rouges (« À vos marques », « Prêts… »), puis vert « Partez ! ».
export function StartLights({ onDone }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (reduceMotion()) { onDone(); return undefined; }
    const ids = [1, 2, 3].map((n) => setTimeout(() => { setStep(n); beep(n === 3 ? 1046 : 523, n === 3 ? 420 : 160); buzz(n === 3 ? [120, 40, 120] : 30); }, n * 600 - 300));
    ids.push(setTimeout(onDone, 2300));
    return () => ids.forEach(clearTimeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const go = step === 3;
  return (
    <div className="ms-fade" role="status" aria-live="assertive" style={overlay}>
      <div style={{ display: 'grid', justifyItems: 'center', gap: 22 }}>
        <div style={{ display: 'flex', gap: 16, padding: '16px 20px', borderRadius: 26, background: '#0b0d12', boxShadow: '0 20px 50px rgba(0,0,0,.5)' }}>
          {[1, 2, 3].map((n) => {
            const on = go || step >= n;
            const c = go ? '#2fbf71' : '#ff4d4d';
            return <span key={n} style={{ width: 46, height: 46, borderRadius: 46, background: on ? c : '#2a2f3b', boxShadow: on ? `0 0 26px ${c}` : 'none', transition: 'background .1s' }} />;
          })}
        </div>
        <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: '.02em', minHeight: 44 }}>
          {['', 'À vos marques', 'Prêts…', 'Partez !'][step]}
        </div>
      </div>
    </div>
  );
}

// Ruban d'arrivée : le chrono défile jusqu'au temps, puis le ruban casse.
export function FinishTape({ seconds = 0, title = 'Séance validée !', subtitle, onDone }) {
  const [shown, setShown] = useState(0);
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    if (reduceMotion()) { setShown(seconds); setBroken(true); const id = setTimeout(onDone, 1200); return () => clearTimeout(id); }
    const t0 = performance.now();
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / 800);
      setShown(Math.round(seconds * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
      else { setBroken(true); buzz([60, 40, 160]); beep(1318, 260); }
    };
    raf = requestAnimationFrame(tick);
    const id = setTimeout(onDone, 2200);
    return () => { cancelAnimationFrame(raf); clearTimeout(id); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const h = Math.floor(shown / 3600), m = Math.floor((shown % 3600) / 60), s = shown % 60;
  const pad = (x) => String(x).padStart(2, '0');
  return (
    <div className="ms-fade" role="status" onClick={onDone} style={{ ...overlay, cursor: 'pointer' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: '50%', height: 8, display: 'flex' }} aria-hidden="true">
        {[0, 1].map((i) => (
          <i key={i} style={{ flex: 1, background: 'repeating-linear-gradient(90deg,#ff5d8f 0 22px,#fff 22px 26px)', transformOrigin: i ? 'right' : 'left',
            transition: 'transform .7s cubic-bezier(.2,.8,.2,1), opacity .7s', transform: broken ? `rotate(${i ? -32 : 32}deg) scaleX(.45)` : 'none', opacity: broken ? 0 : 1 }} />
        ))}
      </div>
      <div style={{ textAlign: 'center', zIndex: 1, padding: 20 }}>
        <div style={{ fontSize: 64, fontWeight: 800, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`}</div>
        <div className={broken ? 'ms-pop' : ''} style={{ fontSize: 24, fontWeight: 800, marginTop: 14, opacity: broken ? 1 : 0 }}>{title}</div>
        {subtitle && broken && <div className="ms-fade" style={{ opacity: 0.85, marginTop: 6, maxWidth: 320 }}>{subtitle}</div>}
      </div>
    </div>
  );
}

// Chargement : un coureur fait le tour d'une piste d'athlétisme.
export function TrackLoader({ label = 'Chargement' }) {
  return (
    <div role="status" aria-label={label} style={{ display: 'grid', justifyItems: 'center', gap: 14 }}>
      <svg width="150" height="86" viewBox="0 0 150 86" aria-hidden="true">
        <rect x="6" y="6" width="138" height="74" rx="37" fill="none" stroke="#c2553a" strokeWidth="12" />
        <rect x="6" y="6" width="138" height="74" rx="37" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="1" strokeDasharray="4 6" />
        <circle r="6" fill="#fff" style={{ filter: 'drop-shadow(0 0 6px #fff)' }}>
          <animateMotion dur="1.6s" repeatCount="indefinite" path="M43 6 H107 A37 37 0 0 1 107 80 H43 A37 37 0 0 1 43 6 Z" />
        </circle>
      </svg>
      <span style={{ fontSize: 14, opacity: 0.7 }}>{label}…</span>
    </div>
  );
}

// Traces de pas après un balayage d'un espace à l'autre.
export function Footsteps({ dir, onDone }) {
  useEffect(() => { const id = setTimeout(onDone, 900); return () => clearTimeout(id); }, [onDone]);
  if (reduceMotion()) return null;
  return (
    <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 40, pointerEvents: 'none' }}>
      {Array.from({ length: 7 }, (_, i) => {
        const x = dir > 0 ? 12 + i * 12 : 88 - i * 12;
        return (
          <svg key={i} width="16" height="26" viewBox="0 0 16 26" style={{ position: 'absolute', left: `${x}%`, top: `${i % 2 ? 54 : 47}%`,
            transform: `rotate(${dir > 0 ? 90 : -90}deg)`, opacity: 0, animation: `ms-step .8s ${i * 0.07}s ease-out both` }}>
            <ellipse cx="8" cy="9" rx="6" ry="8" fill="var(--color-accent)" />
            <ellipse cx="8" cy="22" rx="4" ry="3.5" fill="var(--color-accent)" />
          </svg>
        );
      })}
    </div>
  );
}

// Médaille qui tombe et tourne quand on en gagne une.
export function Medal({ short, size = 86, isLocked = false, style }) {
  return (
    <div style={{ display: 'grid', justifyItems: 'center', ...style }}>
      <span aria-hidden="true" style={{ width: size * 0.46, height: size * 0.62, background: isLocked ? '#3a3f4c' : 'linear-gradient(90deg,#3d7bff 50%,#ff5d8f 50%)', clipPath: 'polygon(0 0,100% 0,100% 100%,50% 80%,0 100%)', marginBottom: -size * 0.12 }} />
      <div style={{ width: size, height: size, borderRadius: size, display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: size * 0.24,
        color: isLocked ? '#8a90a0' : '#6b4a0a', background: isLocked ? 'radial-gradient(circle at 35% 30%,#4a505e,#2a2f3b)' : 'radial-gradient(circle at 35% 30%,#fff6c9,#f2c14e 45%,#b9831d)',
        boxShadow: isLocked ? 'none' : '0 8px 24px rgba(242,193,78,.35)' }}>{short}</div>
    </div>
  );
}

export function MedalDrop({ medal, onDone, onShare }) {
  useEffect(() => {
    buzz([40, 30, 40, 30, 160]);
    beep(784, 140); setTimeout(() => beep(1046, 260), 160);
    const id = setTimeout(onDone, onShare ? 7000 : 3200);
    return () => clearTimeout(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="ms-fade" role="status" onClick={onDone} style={{ ...overlay, cursor: 'pointer' }}>
      <div style={{ textAlign: 'center', display: 'grid', justifyItems: 'center', gap: 10 }}>
        <div data-anim="" style={{ animation: 'ms-drop 1.1s cubic-bezier(.3,1.5,.5,1) both' }}><Medal short={medal.short} size={120} /></div>
        <div style={{ fontSize: 14, opacity: 0.8, marginTop: 12 }}>{medal.level > 1 ? 'Nouveau palier' : 'Nouvelle médaille'}</div>
        <div style={{ fontSize: 30, fontWeight: 800, maxWidth: 320 }}>{medal.name}</div>
        <div style={{ opacity: 0.85, maxWidth: 300 }}>{medal.desc}</div>
        {medal.next && <div style={{ opacity: 0.7, fontSize: 14 }}>{medal.next}</div>}
        {onShare && (
          <button type="button" onClick={(e) => { e.stopPropagation(); onShare(); }}
            style={{ marginTop: 14, minHeight: 48, padding: '0 22px', borderRadius: 99, border: 0, background: '#fff', color: '#14266b', fontWeight: 800, fontSize: 16, cursor: 'pointer' }}>
            Créer ma story
          </button>
        )}
      </div>
    </div>
  );
}

// Nombre qui défile jusqu'à sa valeur (format libre).
export function CountUp({ value, format = (v) => String(Math.round(v)), ms = 900 }) {
  const [v, setV] = useState(reduceMotion() ? value : 0);
  const from = useRef(0);
  useEffect(() => {
    if (reduceMotion()) { setV(value); return undefined; }
    const start = from.current;
    const t0 = performance.now();
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / ms);
      const cur = start + (value - start) * (1 - (1 - p) ** 3);
      setV(cur);
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return <span style={{ fontVariantNumeric: 'tabular-nums' }}>{format(v)}</span>;
}
