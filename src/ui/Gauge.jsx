// Jauge en demi-cercle faite de graduations (inspirée d'un compteur de vitesse).
const N = 41;

export function Gauge({ value, max = 1.6, label }) {
  const pct = value == null ? 0 : Math.max(0, Math.min(1, value / max));
  const on = Math.round(pct * (N - 1));
  const cx = 100;
  const cy = 100;
  const ticks = Array.from({ length: N }, (_, i) => {
    const a = Math.PI - (i / (N - 1)) * Math.PI;
    const long = i % 10 === 0;
    const r1 = long ? 70 : 76;
    const r2 = 90;
    return (
      <line key={i} x1={cx + r1 * Math.cos(a)} y1={cy - r1 * Math.sin(a)} x2={cx + r2 * Math.cos(a)} y2={cy - r2 * Math.sin(a)}
        stroke="currentColor" strokeWidth={long ? 3 : 2.2} strokeLinecap="round" opacity={i <= on && value != null ? 1 : 0.28} />
    );
  });
  // Repère « 100 % » (charge habituelle).
  const a100 = Math.PI - (1 / max) * Math.PI;
  return (
    <svg viewBox="0 0 200 108" width="100%" role="img" aria-label={label} style={{ display: 'block', color: 'inherit' }}>
      {ticks}
      <circle cx={cx + 60 * Math.cos(a100)} cy={cy - 60 * Math.sin(a100)} r="3" fill="currentColor" />
    </svg>
  );
}
