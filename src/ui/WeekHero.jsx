// En-tête de l'accueil : la semaine en un anneau (minutes faites / prévues), séances et semaine du programme.
// Plus la carte objectif (date en pastille, J-x) et les éclairs de difficulté réutilisables.
import { Zap } from 'lucide-react';
import { Ring } from './Ring.jsx';
import { addDays, diffDays, formatDuration } from '../lib/dates.js';

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const SHORT = ['JANV.', 'FÉVR.', 'MARS', 'AVR.', 'MAI', 'JUIN', 'JUIL.', 'AOÛT', 'SEPT.', 'OCT.', 'NOV.', 'DÉC.'];

export function weekRange(monday) {
  const end = addDays(monday, 6);
  const [, m1, d1] = monday.split('-').map(Number);
  const [y2, m2, d2] = end.split('-').map(Number);
  return m1 === m2 ? `${d1} – ${d2} ${MONTHS[m2 - 1]} ${y2}` : `${d1} ${MONTHS[m1 - 1]} – ${d2} ${MONTHS[m2 - 1]} ${y2}`;
}

const Side = ({ value, total, label }) => (
  <div style={{ textAlign: 'center', minWidth: 76 }}>
    <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1 }}>
      {value}<span style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-secondary)' }}>{total != null ? ` / ${total}` : ''}</span>
    </div>
    <div style={{ marginTop: 6, fontSize: 13, fontWeight: 600, color: 'var(--color-text-secondary)' }}>{label}</div>
  </div>
);

export function WeekHero({ monday, doneMin, plannedMin, doneCount, plannedCount, weekNo, weeks, prenom }) {
  const pct = plannedMin > 0 ? Math.min(1, doneMin / plannedMin) : doneMin > 0 ? 1 : 0;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, paddingTop: 4 }}>
      <div style={{ alignSelf: 'stretch' }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-secondary)' }}>{weekRange(monday)}</div>
        <h1 style={{ margin: 0 }}>{prenom ? `Salut ${prenom}` : 'Aujourd\'hui'}</h1>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, width: '100%' }}>
        <Side value={doneCount} total={plannedCount || null} label="Séances" />
        <div className="ms-light" style={{ borderRadius: '50%', padding: 10, background: '#fff', boxShadow: '0 12px 30px rgba(0,0,0,.25)', color: '#12141A' }}>
          <Ring value={pct} size={150} stroke={13} track="#E6E8EE"
            label={formatDuration(doneMin) || '0'} sub={plannedMin ? `/ ${formatDuration(plannedMin)}` : 'cette semaine'}
            ariaLabel={`${formatDuration(doneMin) || '0 min'} faites sur ${formatDuration(plannedMin) || '0 min'} prévues`} />
        </div>
        {weeks ? <Side value={weekNo} total={weeks} label="Semaines" /> : <Side value={`${Math.round(pct * 100)}%`} label="Fait" />}
      </div>
    </div>
  );
}

export function Bolts({ level = 1, size = 18 }) {
  return (
    <span role="img" aria-label={`Difficulté ${level} sur 5`} style={{ display: 'inline-flex', gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Zap key={i} size={size} strokeWidth={0} fill={i <= level ? 'currentColor' : 'color-mix(in srgb, currentColor 20%, transparent)'} />
      ))}
    </span>
  );
}

export function GoalCard({ goal, today, onOpen, onForecast, actions: custom }) {
  const actions = custom || [onForecast && { label: 'Mon chrono', onClick: onForecast }, onOpen && { label: 'Voir mon plan', onClick: onOpen, primary: true }].filter(Boolean);
  const [, m, d] = goal.date.split('-').map(Number);
  const left = diffDays(today, goal.date);
  const meta = [goal.distance_km ? `${goal.distance_km} km` : null, goal.elevation_m ? `${goal.elevation_m} m D+` : null, left > 0 ? `J-${left}` : left === 0 ? 'Aujourd\'hui !' : null].filter(Boolean).join(' · ');
  return (
    <div className="ms-hero" style={{ borderRadius: 24, padding: 16, color: '#fff', display: 'flex', flexDirection: 'column', gap: 14, boxShadow: '0 14px 34px rgba(0,0,0,.28)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ background: '#fff', color: '#12141A', borderRadius: 16, width: 68, height: 68, display: 'grid', placeContent: 'center', textAlign: 'center', flexShrink: 0 }}>
          <div style={{ fontSize: 26, fontWeight: 800, lineHeight: 1, letterSpacing: '-0.04em' }}>{d}</div>
          <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.6, marginTop: 3 }}>{SHORT[m - 1]}</div>
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.08em', opacity: 0.8 }}>MON OBJECTIF</div>
          <div style={{ fontSize: 20, fontWeight: 750, letterSpacing: '-0.02em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{goal.name}</div>
          {meta && <div style={{ fontSize: 14, opacity: 0.85, fontWeight: 600 }}>{meta}</div>}
        </div>
      </div>
      {actions.length > 0 && (
        <div style={{ display: 'flex', gap: 8 }}>
          {actions.map((a) => (
            <button key={a.label} type="button" onClick={a.onClick}
              style={{ flex: 1, minWidth: 0, minHeight: 48, padding: '0 8px', borderRadius: 14, font: 'inherit', fontSize: actions.length > 2 ? 14 : 16, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap',
                ...(a.primary ? { border: 0, background: '#fff', color: '#12141A' } : { border: '1px solid rgba(255,255,255,.5)', background: 'rgba(255,255,255,.12)', color: '#fff' }) }}>
              {a.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
