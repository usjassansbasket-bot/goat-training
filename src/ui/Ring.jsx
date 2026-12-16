// Jauge circulaire qui se remplit à l'affichage (batterie de forme, progression).
import { useEffect, useState } from 'react';

export function Ring({ value, size = 150, stroke = 14, color = 'var(--color-accent)', track = 'color-mix(in srgb, currentColor 14%, transparent)', label, sub, ariaLabel }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(value == null ? 0 : Math.max(0, Math.min(1, value))));
    return () => cancelAnimationFrame(id);
  }, [value]);
  const r = (size - stroke) / 2;
  const L = 2 * Math.PI * r;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={ariaLabel || label} style={{ display: 'block', color: 'inherit' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={`${L * shown} ${L}`} transform={`rotate(-90 ${size / 2} ${size / 2})`}
        data-anim="" style={{ transition: 'stroke-dasharray 1.1s cubic-bezier(.2,.8,.2,1)' }} />
      {label != null && <text x="50%" y={sub ? '49%' : '54%'} textAnchor="middle" fontSize={size * 0.22} fontWeight="700" fill="currentColor">{label}</text>}
      {sub && <text x="50%" y="64%" textAnchor="middle" fontSize={size * 0.085} fill="currentColor" opacity=".7">{sub}</text>}
    </svg>
  );
}
