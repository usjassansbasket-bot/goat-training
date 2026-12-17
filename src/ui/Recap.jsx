// Récap du mois façon « Wrapped » : une suite d'écrans animés, puis une story à partager.
import { useEffect, useState } from 'react';
import { Text } from '@astryxdesign/core/Text';
import { Icon } from '@astryxdesign/core/Icon';
import { X } from 'lucide-react';
import { formatDuration, formatDay, formatShort } from '../lib/dates.js';
import { CountUp } from './Anim.jsx';
import { reduceMotion } from './sound.js';

const km = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const BG = [
  'radial-gradient(130% 100% at 100% 0%, #6f9dff 0%, #3d7bff 40%, #14266b 100%)',
  'radial-gradient(130% 100% at 0% 0%, #c9a4ff 0%, #8f52f0 45%, #2d1166 100%)',
  'radial-gradient(130% 100% at 100% 100%, #ffb27a 0%, #ff8a3d 45%, #7a300a 100%)',
  'radial-gradient(130% 100% at 0% 100%, #6fe3d3 0%, #22b8a6 45%, #0b4d45 100%)',
  'radial-gradient(130% 100% at 100% 0%, #ff9bb8 0%, #f0507f 45%, #6a1030 100%)',
];

export function recapSlides(r) {
  const vs = r.kmChange != null ? `${r.kmChange > 0 ? '+' : ''}${r.kmChange} % par rapport à ${r.prevName}.` : null;
  const slides = [
    { k: `Ton mois de ${r.name}`, big: r.km ? <CountUp value={r.km} format={(v) => `${km(v)} km`} /> : <CountUp value={r.count} format={(v) => `${Math.round(v)} séances`} />,
      t: [r.km ? 'de course à pied.' : 'notées ce mois-ci.', vs].filter(Boolean).join(' ') },
    { k: 'Tu as bougé', big: <CountUp value={r.count} format={(v) => `${Math.round(v)} fois`} />, t: `${formatDuration(r.minutes)} au total, sur ${r.activeDays} jours.` },
  ];
  if (r.bestWeek && r.count > 1) {
    slides.push({ k: 'Ta meilleure semaine', big: `Semaine du ${formatShort(r.bestWeek.start)}`,
      t: `${r.bestWeek.km ? `${km(r.bestWeek.km)} km, ` : ''}${r.bestWeek.count} séance${r.bestWeek.count > 1 ? 's' : ''}. C'est ta référence.` });
  }
  if (r.longest) slides.push({ k: 'Ta plus longue sortie', big: <CountUp value={r.longest.distance_km} format={(v) => `${km(v)} km`} />, t: formatDay(r.longest.date) });
  if (r.medals?.length) slides.push({ k: r.medals.length > 1 ? `${r.medals.length} médailles ce mois-ci` : 'Médaille du mois', big: r.medals[r.medals.length - 1].name, t: r.medals.map((x) => x.name).slice(0, -1).join(' · ') || 'Bien gagnée.' });
  if (r.nextGoal) slides.push({ k: `Pour ${r.nextGoal.month}`, big: r.nextGoal.title, t: r.nextGoal.text });
  return slides;
}

export function Recap({ recap, onClose, onShare }) {
  const slides = recapSlides(recap);
  const [i, setI] = useState(0);
  const last = i === slides.length - 1;
  useEffect(() => {
    if (last || reduceMotion()) return undefined;
    const id = setTimeout(() => setI((x) => x + 1), 4200);
    return () => clearTimeout(id);
  }, [i, last]);
  const s = slides[i];
  return (
    <div className="ms-fade" data-noswipe="" role="dialog" aria-modal="true" aria-label={`Récap de ${recap.name}`}
      onClick={(e) => { if (e.target.closest('button')) return; const b = e.currentTarget.getBoundingClientRect(); setI((x) => Math.max(0, Math.min(slides.length - 1, x + (e.clientX - b.left < b.width / 3 ? -1 : 1)))); }}
      style={{ position: 'fixed', inset: 0, zIndex: 100, color: '#fff', background: BG[i % BG.length], transition: 'background .5s', display: 'flex', flexDirection: 'column', padding: 'calc(14px + env(safe-area-inset-top)) 20px calc(24px + env(safe-area-inset-bottom))', cursor: 'pointer' }}>
      <div style={{ display: 'flex', gap: 4 }}>
        {slides.map((_, k) => (
          <i key={k} style={{ flex: 1, height: 3, borderRadius: 3, background: 'rgba(255,255,255,.3)', overflow: 'hidden' }}>
            <b style={{ display: 'block', height: '100%', background: '#fff', width: k < i ? '100%' : k === i ? '100%' : 0, animation: k === i && !last ? 'ms-grow 4.2s linear both' : 'none' }} />
          </i>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
        <button type="button" aria-label="Fermer" onClick={onClose} style={{ width: 44, height: 44, borderRadius: 44, border: 0, background: 'rgba(255,255,255,.18)', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
          <Icon icon={X} size="md" color="inherit" />
        </button>
      </div>
      <div key={i} className="ms-rise" style={{ marginTop: 'auto', marginBottom: 'auto', display: 'grid', gap: 10 }}>
        <Text size="lg" color="inherit" style={{ opacity: 0.85 }}>{s.k}</Text>
        <div style={{ fontSize: 'min(16vw, 76px)', fontWeight: 800, lineHeight: 1, letterSpacing: '-.02em' }}>{s.big}</div>
        <Text size="lg" color="inherit" style={{ opacity: 0.9 }}>{s.t}</Text>
      </div>
      {last && (
        <button type="button" onClick={onShare} className="ms-pop" style={{ minHeight: 56, borderRadius: 18, border: 0, background: '#fff', color: '#14266b', font: 'inherit', fontWeight: 800, fontSize: 18, cursor: 'pointer' }}>
          Créer ma story du mois
        </button>
      )}
      <Text size="sm" color="inherit" style={{ opacity: 0.7, textAlign: 'center', marginTop: 10 }}>Touche à droite pour avancer, à gauche pour revenir</Text>
    </div>
  );
}
