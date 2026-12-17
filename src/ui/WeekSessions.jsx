// Vue « Séances » de la semaine : aperçu (séances, distance, temps vs semaine d'avant)
// puis une carte par séance prévue : « Séance n sur N », durée, difficulté en éclairs.
import { ChevronRight, Check, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Bolts } from './WeekHero.jsx';
import { kindColor } from './Hybrid.jsx';
import { weekSummary } from '../lib/sessions.js';
import { addDays, formatDay } from '../lib/dates.js';

export const boltsOf = (effort) => Math.max(1, Math.min(5, Math.ceil((Number(effort) || 5) / 2)));

const Delta = ({ v, unit = '' }) => {
  const Ic = v > 0 ? TrendingUp : v < 0 ? TrendingDown : Minus;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 8, padding: '3px 8px', borderRadius: 8, fontSize: 12, fontWeight: 700,
      background: 'var(--color-background-muted)', color: v > 0 ? '#1f9d5c' : 'var(--color-text-secondary)' }}>
      <Ic size={13} />{`${v > 0 ? '+' : ''}${v}${unit}`}
    </span>
  );
};

const Stat = ({ label, value, unit, delta, dUnit }) => (
  <div>
    <div style={{ fontSize: 13, color: 'var(--color-text-secondary)', fontWeight: 600 }}>{label}</div>
    <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1.15 }}>{value}<span style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-secondary)' }}>{unit ? ` ${unit}` : ''}</span></div>
    <Delta v={delta} unit={dUnit} />
  </div>
);

export function WeekOverview({ sessions, monday }) {
  const a = weekSummary(sessions, monday);
  const b = weekSummary(sessions, addDays(monday, -7));
  const r = (x) => Math.round(x * 10) / 10;
  return (
    <div className="ms-light"><div style={{ background: '#fff', color: '#12141A', boxShadow: '0 8px 24px rgba(0,0,0,.18)', borderRadius: 22, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ fontSize: 17, fontWeight: 750 }}>Ton aperçu de la semaine</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        <Stat label="Séances" value={a.count} delta={a.count - b.count} />
        <Stat label="Distance" value={r(a.distance_km)} unit="km" delta={r(a.distance_km - b.distance_km)} />
        <Stat label="Temps" value={Math.round(a.duration_min)} unit="min" delta={Math.round(a.duration_min - b.duration_min)} />
      </div>
      <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>Comparé à la semaine d'avant</div>
    </div></div>
  );
}

export function SessionCards({ days, onOpen }) {
  const items = days.flatMap((d) => d.items.map((it) => ({ ...it, dow: d.dow }))).filter((x) => x.source !== 'libre' && !x.isRace);
  if (!items.length) return <div style={{ padding: 16, textAlign: 'center', color: 'var(--color-text-secondary)' }}>Pas de séance prévue cette semaine.</div>;
  return items.map((it, i) => {
    const done = it.state === 'faite';
    const c = kindColor(it.kind);
    return (
      <button key={it.key} type="button" onClick={() => onOpen(it)} className="ms-light"
        style={{ all: 'unset', cursor: 'pointer', display: 'block' }}>
        <div style={{ background: '#fff', color: '#12141A', boxShadow: '0 8px 24px rgba(0,0,0,.18)', borderRadius: 22, padding: 16, display: 'flex', flexDirection: 'column', gap: 12, opacity: done ? 0.75 : 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ width: 46, height: 46, borderRadius: 14, flexShrink: 0, display: 'grid', placeItems: 'center', color: '#fff',
              background: `linear-gradient(135deg, ${c}, color-mix(in srgb, ${c} 55%, #8b5cf6))` }}>
              {done ? <Check size={22} /> : <span style={{ fontWeight: 800, fontSize: 18 }}>{i + 1}</span>}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-secondary)' }}>{`Séance ${i + 1} sur ${items.length} · ${formatDay(it.date)}`}</div>
              <div style={{ fontSize: 18, fontWeight: 750, letterSpacing: '-0.02em' }}>{it.title}</div>
            </div>
            <ChevronRight size={20} style={{ color: 'var(--color-text-secondary)' }} />
          </div>
          <div style={{ display: 'flex', gap: 18, alignItems: 'flex-end' }}>
            {it.duration > 0 && (
              <div style={{ paddingRight: 18, borderRight: '1px solid var(--color-border)' }}>
                <div style={{ fontSize: 13, color: 'var(--color-text-secondary)', fontWeight: 600 }}>Durée</div>
                <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.04em' }}>{it.duration}<span style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-secondary)' }}> min</span></div>
              </div>
            )}
            <div>
              <div style={{ fontSize: 13, color: 'var(--color-text-secondary)', fontWeight: 600, marginBottom: 6 }}>Difficulté</div>
              <span style={{ color: '#12141A' }}><Bolts level={boltsOf(it.effort)} size={20} /></span>
            </div>
          </div>
          {it.details && <div style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--color-text-secondary)', borderTop: '1px solid var(--color-border)', paddingTop: 10,
            display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{it.details}</div>}
        </div>
      </button>
    );
  });
}
