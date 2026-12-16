// Fond d'écran photo : réduction de l'image et calcul du voile.

export const WALL_STYLES = ['haut', 'plein'];
export const DEFAULT_WALL = { style: 'haut', veil: 55, focus: 30 };

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(+v) ? +v : lo));

// Réglages du fond, toujours dans les bornes.
export function normalizeWall(w = {}) {
  return {
    style: WALL_STYLES.includes(w.style) ? w.style : DEFAULT_WALL.style,
    veil: Math.round(clamp(w.veil ?? DEFAULT_WALL.veil, 20, 90)),
    focus: Math.round(clamp(w.focus ?? DEFAULT_WALL.focus, 0, 100)),
  };
}

const veil = (pct) => `color-mix(in srgb, var(--color-background-body) ${Math.round(pct)}%, transparent)`;

// Dégradé posé sur la photo, pour que le texte reste lisible.
// « haut » : la photo occupe le haut de l'écran puis se fond dans le fond de page.
// « plein » : un voile égal sur tout l'écran.
export function overlayGradient(w) {
  const { style, veil: v } = normalizeWall(w);
  if (style === 'plein') return `linear-gradient(180deg, ${veil(v)} 0%, ${veil(v)} 60%, ${veil(Math.min(100, v + 20))} 100%)`;
  return `linear-gradient(180deg, ${veil(v * 0.7)} 0%, ${veil(v * 0.85)} 30%, ${veil(Math.min(100, v + 25))} 55%, var(--color-background-body) 78%)`;
}

// Taille cible : côté long ≤ max, proportions gardées, jamais agrandie.
export function fitSize(w, h, max = 1600) {
  const k = Math.min(1, max / Math.max(w, h));
  return { width: Math.round(w * k), height: Math.round(h * k) };
}

// Lit une photo, la réduit et la renvoie en JPEG (data URL) pour la garder sur l'appareil.
export async function shrinkImage(file, max = 1600, quality = 0.8) {
  let src;
  try {
    src = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    src = await new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Cette image n'a pas pu être lue.")); };
      img.src = url;
    });
  }
  const { width, height } = fitSize(src.width, src.height, max);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(src, 0, 0, width, height);
  src.close?.();
  return canvas.toDataURL('image/jpeg', quality);
}
