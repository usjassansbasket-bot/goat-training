// Prévision de chrono plein écran pour l'objectif : temps visé en très grand, fourchette, allure.
// Calcul : niveau (VDOT) du profil ; en trail, 100 m de D+ comptent comme 1 km de plus.
import { createPortal } from 'react-dom';
import { X, Info } from 'lucide-react';
import { predictTime } from '../lib/profile.js';

const hms = (s) => {
  const r = Math.round(s), h = Math.floor(r / 3600), m = Math.floor((r % 3600) / 60), x = r % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`;
};
const pace = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

export function forecast(goal, vdot) {
  const km = Number(goal?.distance_km) || 0;
  if (!vdot || !km) return null;
  const dplus = Number(goal?.elevation_m) || 0;
  const eq = km + dplus / 100;
  const sec = predictTime(vdot, eq * 1000) * (dplus > 300 ? 1.08 : 1); // terrain technique en trail
  const spread = dplus > 300 ? 0.08 : 0.03;
  return { sec, low: sec * (1 - spread), high: sec * (1 + spread), pace: sec / km, km, dplus };
}

export function ChronoForecast({ goal, profile, onClose, onPlan }) {
  const f = forecast(goal, profile?.paces?.vdot);
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Ta prévision de chrono" className="ms-fade"
      style={{ position: 'fixed', inset: 0, zIndex: 200, color: '#fff', display: 'flex', flexDirection: 'column', padding: 'max(20px, env(safe-area-inset-top)) 20px max(20px, env(safe-area-inset-bottom))',
        background: 'radial-gradient(90% 60% at 20% 10%, color-mix(in srgb, var(--color-accent) 55%, transparent), transparent 70%), radial-gradient(80% 50% at 90% 90%, rgba(139,92,246,.45), transparent 70%), #14161D' }}>
      <button type="button" aria-label="Fermer" onClick={onClose}
        style={{ alignSelf: 'flex-start', width: 48, height: 48, borderRadius: 14, border: 0, background: 'rgba(255,255,255,.12)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}><X size={22} /></button>
      <div style={{ marginTop: 22 }}>
        <div style={{ fontSize: 26, fontWeight: 750, letterSpacing: '-0.02em' }}>Ta prévision de chrono</div>
        <div style={{ fontSize: 16, opacity: 0.75, marginTop: 6, lineHeight: 1.4 }}>{f ? `D'après ton niveau actuel, voilà ce que tu peux viser sur ${goal.name}.` : 'Il me manque des infos pour estimer ton chrono.'}</div>
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
        <span style={{ background: '#E8FF5A', color: '#12141A', borderRadius: 999, padding: '6px 14px', fontWeight: 800, fontSize: 13, letterSpacing: '.04em' }}>
          {`OBJECTIF ${goal.distance_km ? `${goal.distance_km} KM` : goal.name.toUpperCase()}${goal.elevation_m ? ` · ${goal.elevation_m} D+` : ''}`}
        </span>
        {f ? (
          <>
            <div className="ms-big" style={{ fontFamily: '"Anton", sans-serif', fontSize: 'min(22vw, 96px)', lineHeight: 1, letterSpacing: '0.01em' }}>{hms(f.sec)}</div>
            <div style={{ fontSize: 15, opacity: 0.8, fontWeight: 600 }}>{`entre ${hms(f.low)} et ${hms(f.high)} · ${pace(f.pace)} /km`}</div>
          </>
        ) : (
          <div style={{ textAlign: 'center', opacity: 0.85, maxWidth: 300 }}>{goal.distance_km ? 'Indique un temps de référence ou ta VMA dans ton profil.' : 'Ajoute la distance de ta course dans ton objectif.'}</div>
        )}
      </div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: 14, borderRadius: 18, background: 'rgba(0,0,0,.35)', fontSize: 14, lineHeight: 1.45, marginBottom: 14 }}>
        <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <span style={{ opacity: 0.85 }}>Estimation à partir de ton niveau{f?.dplus ? ', en comptant 100 m de D+ comme 1 km de plus' : ''}. Elle s'affine avec tes séances : fais ta prépa à fond et elle va bouger.</span>
      </div>
      <button type="button" onClick={onPlan || onClose}
        style={{ minHeight: 56, borderRadius: 18, border: 0, background: '#fff', color: '#12141A', font: 'inherit', fontWeight: 750, fontSize: 16, cursor: 'pointer' }}>
        {onPlan ? 'Découvrir mon plan' : 'Fermer'}
      </button>
    </div>,
    document.body,
  );
}
