// Silhouette partagée : jauge de risque (garde-fou), carte des douleurs, saisie des douleurs.
import { useEffect, useId, useState } from 'react';

export const VIEW_W = 200;
export const VIEW_H = 420;

// Points des zones (deux côtés quand il y en a deux).
export const BODY_POINTS = {
  epaule: [[64, 98], [136, 98]],
  coude_poignet: [[46, 170], [154, 170]],
  bas_du_dos: [[100, 192]],
  tronc: [[100, 130]],
  hanche: [[78, 228], [122, 228]],
  cuisse: [[82, 274], [118, 274]],
  genou: [[81, 318], [119, 318]],
  jambe: [[80, 350], [120, 350]],
  cheville: [[79, 382], [121, 382]],
  pied: [[64, 406], [136, 406]],
};

const mirror = (d) => d.replace(/M(\d+) (\d+) L(\d+) (\d+)(?: L(\d+) (\d+))?/, (_, a, b, c, e, f, g) => `M${200 - a} ${b} L${200 - c} ${e}${f ? ` L${200 - f} ${g}` : ''}`);
const ARM = 'M62 98 L47 168 L39 236';
const THIGH = 'M85 224 L81 318';
const SHIN = 'M81 318 L79 392';

// Les formes du corps, dans la couleur donnée (remplissage et traits).
export function BodyShape({ color = 'currentColor' }) {
  return (
    <g fill={color} stroke={color} strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="100" cy="38" rx="21" ry="25" stroke="none" />
      <rect x="91" y="56" width="18" height="22" rx="7" stroke="none" />
      <path stroke="none" d="M60 84 C80 76 120 76 140 84 C152 89 157 100 155 118 L147 170 C143 196 137 212 135 226 L65 226 C63 212 57 196 53 170 L45 118 C43 100 48 89 60 84 Z" />
      <rect x="66" y="196" width="68" height="46" rx="20" stroke="none" />
      {[ARM, mirror(ARM)].map((d) => <path key={d} d={d} fill="none" strokeWidth="19" />)}
      <circle cx="37" cy="250" r="10" stroke="none" />
      <circle cx="163" cy="250" r="10" stroke="none" />
      {[THIGH, mirror(THIGH)].map((d) => <path key={d} d={d} fill="none" strokeWidth="31" />)}
      {[SHIN, mirror(SHIN)].map((d) => <path key={d} d={d} fill="none" strokeWidth="22" />)}
      <ellipse cx="74" cy="404" rx="15" ry="7" stroke="none" />
      <ellipse cx="126" cy="404" rx="15" ry="7" stroke="none" />
    </g>
  );
}

const PULSE = '@keyframes msBodyPulse{0%{transform:scale(1);opacity:.75}100%{transform:scale(2.4);opacity:0}}';

// Point de douleur (avec onde si `pulse`).
export function Spot({ x, y, r = 8, color, pulse = false }) {
  return (
    <g>
      {pulse && <circle cx={x} cy={y} r={r} fill={color} style={{ transformOrigin: `${x}px ${y}px`, transformBox: 'view-box', animation: 'msBodyPulse 1.8s ease-out infinite' }} />}
      <circle cx={x} cy={y} r={r} fill={color} stroke="#fff" strokeWidth="2" />
    </g>
  );
}

export const RISK_COLOR = (score) => (score >= 75 ? '#ff5d6e' : score >= 50 ? '#f2a93b' : '#2fbf71');

/**
 * Corps-jauge : se remplit de bas en haut selon le score de risque (0–100), du vert au rouge.
 * spots : [{ zone, color, pulse }] pour montrer les douleurs par-dessus.
 */
export function RiskBody({ score = 0, spots = [], height = 300 }) {
  const id = useId().replace(/:/g, '');
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const t = requestAnimationFrame(() => setShown(score));
    return () => cancelAnimationFrame(t);
  }, [score]);
  const top = VIEW_H * (1 - Math.max(4, shown) / 100);
  return (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} height={height} style={{ display: 'block', overflow: 'visible', color: 'var(--color-text-primary)' }} aria-hidden="true">
      <style>{PULSE}</style>
      <defs>
        <linearGradient id={`g${id}`} gradientUnits="userSpaceOnUse" x1="0" y1={VIEW_H} x2="0" y2="0">
          <stop offset="0" stopColor="#2fbf71" />
          <stop offset=".45" stopColor="#9ad04a" />
          <stop offset=".62" stopColor="#f2a93b" />
          <stop offset=".85" stopColor="#ff5d6e" />
          <stop offset="1" stopColor="#e0244a" />
        </linearGradient>
        <clipPath id={`c${id}`}>
          <rect x="0" y="0" width={VIEW_W} height={VIEW_H} style={{ transform: `translateY(${top}px)`, transition: 'transform 1.1s cubic-bezier(.2,.8,.2,1)' }} />
        </clipPath>
      </defs>
      <g opacity=".14"><BodyShape /></g>
      <g clipPath={`url(#c${id})`}><BodyShape color={`url(#g${id})`} /></g>
      <line x1="20" x2="180" y1="0" y2="0" stroke="#fff" strokeWidth="2" strokeDasharray="3 5" opacity=".5"
        style={{ transform: `translateY(${top}px)`, transition: 'transform 1.1s cubic-bezier(.2,.8,.2,1)' }} />
      {spots.flatMap((s) => (BODY_POINTS[s.zone] || []).map(([x, y], i) => <Spot key={`${s.zone}${i}`} x={x} y={y} color={s.color} pulse={s.pulse} />))}
    </svg>
  );
}
