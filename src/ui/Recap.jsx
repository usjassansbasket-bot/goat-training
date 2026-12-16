// Récap du mois façon « Wrapped » : une suite d'écrans animés, puis une story à partager.
import { useEffect, useState } from 'react';
import { Text } from '@astryxdesign/core/Text';
import { Icon } from '@astryxdesign/core/Icon';
import { X } from 'lucide-react';
import { formatDuration, formatDay } from '../lib/dates.js';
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
  const slides = [
    { k: `Ton mois de ${r.name}`, big: r.km ? <CountUp value={r.km} format={(v) => `${km(v)} km`} /> : <CountUp value={r.count} format={(v) => `${Math.round(v)} séances`} />, t: r.km ? 'de course à pied, tous terrains confondus.' : 'notées ce mois-ci.' },
    { k: 'Tu as bougé', big: <CountUp value={r.count} format={(v) => `${Math.round(v)} fois`} />, t: `${formatDuration(r.minutes)} au total, sur ${r.activeDays} jours.` },
  ];
  if (r.favorite) slides.push({ k: 'Ta séance préférée', big: r.favorite.label, t: `${r.favorite.count} fois ce mois-ci.` });
  if (r.favoriteDay) slides.push({ k: 'Ton jour', big: r.favoriteDay.replace(/^./, (c) => c.toUpperCase()), t: 'Le jour où tu t\'entraînes le plus.' });
  if (r.bravest) slides.push({ k: 'Ton jour le plus courageux', big: formatDay(r.bravest.session.date), t: `${formatDuration(r.bravest.session.duration_min)} à ${r.bravest.session.effort}/10 d'effort. Respect.` });
  if (r.longest) slides.push({ k: 'Ta plus longue sortie', big: <CountUp value={r.longest.distance_km} format={(v) => `${km(v)} km`} />, t: formatDay(r.longest.date) });
  if (r.elevation > 200) slides.push({ k: 'Tu as grimpé', big: <CountUp value={r.elevation} format={(v) => `${Math.round(v)} m`} />, t: `Soit ${Math.round((r.elevation / 330) * 10) / 10} tours Eiffel.` });
  if (r.shoe) slides.push({ k: 'Ta fidèle paire', big: r.shoe.name, t: `${km(r.shoe.km)} km ensemble ce mois-ci.` });
  if (r.kmChange != null) slides.push({ k: 'Par rapport au mois d\'avant', big: `${r.kmChange > 0 ? '+' : ''}${r.kmChange} %`, t: r.kmChange >= 0 ? 'Belle progression. Garde un œil sur la récupération.' : 'Mois plus calme : parfait pour repartir frais.' });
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
