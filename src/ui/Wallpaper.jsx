// Photo plein écran derrière l'appli, avec un voile pour garder le texte lisible.
import { normalizeWall, overlayGradient } from '../lib/wallpaper.js';

export function Wallpaper({ image, wall }) {
  if (!image) return null;
  const w = normalizeWall(wall);
  const isTop = w.style === 'haut';
  return (
    <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden', background: 'var(--color-background-body)' }}>
      <div style={{
        position: 'absolute', insetInline: 0, top: 0,
        height: isTop ? '78%' : '100%',
        backgroundImage: `url("${image}")`,
        backgroundSize: 'cover',
        backgroundPosition: `center ${w.focus}%`,
      }} />
      <div style={{ position: 'absolute', inset: 0, background: overlayGradient(w) }} />
    </div>
  );
}
