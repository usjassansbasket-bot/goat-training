// Tracé d'un parcours (sans fond de carte) et profil d'altitude.
import { project } from '../lib/gear.js';

export function RouteTrace({ points, traces, width = 320, height = 180, color = 'var(--color-accent)', strokeWidth = 4, isAnimated = false, weights }) {
  const list = traces || [points || []];
  const proj = project(list, width, height, strokeWidth + 6);
  if (!proj.some((p) => p.length > 1)) return null;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" style={{ display: 'block', maxHeight: height }} role="img" aria-label="Tracé du parcours">
      {proj.map((p, i) => {
        if (p.length < 2) return null;
        const d = `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
        return (
          <g key={i}>
            <path d={d} fill="none" stroke={color} strokeOpacity={weights ? 0.25 + 0.75 * weights[i] : 1} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
              pathLength={isAnimated ? 1000 : undefined} data-anim=""
              style={isAnimated ? { strokeDasharray: 1000, strokeDashoffset: 1000, animation: 'ms-draw 2.2s ease forwards' } : undefined} />
            {!traces && <circle cx={p[0][0]} cy={p[0][1]} r={strokeWidth + 2} fill="#fff" stroke={color} strokeWidth="2" />}
          </g>
        );
      })}
    </svg>
  );
}

export function ElevationProfile({ points, height = 56, color = 'var(--color-accent)' }) {
  const pts = (points || []).filter((p) => p[2] != null && p[4] != null);
  if (pts.length < 2) return null;
  const W = 320;
  const maxD = pts[pts.length - 1][4] || 1;
  const eles = pts.map((p) => p[2]);
  const lo = Math.min(...eles), hi = Math.max(...eles);
  const y = (e) => height - 4 - ((e - lo) / (hi - lo || 1)) * (height - 10);
  const d = `M0 ${height} ${pts.map((p) => `L${((p[4] / maxD) * W).toFixed(1)} ${y(p[2]).toFixed(1)}`).join(' ')} L${W} ${height} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${height}`} width="100%" preserveAspectRatio="none" style={{ display: 'block', height }} role="img" aria-label={`Altitude de ${Math.round(lo)} à ${Math.round(hi)} m`}>
      <path d={d} fill={color} fillOpacity=".25" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
