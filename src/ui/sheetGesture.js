// Fenêtres façon iPhone : sur téléphone elles montent du bas, on les ferme en les tirant vers le bas.
// Le geste suit le doigt 1:1 (après 10 px), garde l'élan au lâcher (projection de l'élan),
// résiste vers le haut (rubber-band) et peut être rattrapé pendant le retour en place.
const DECEL = 0.998;
const project = (v) => ((v / 1000) * DECEL) / (1 - DECEL); // v en px/s → distance parcourue sur l'élan
const rubber = (x, d, c = 0.55) => (x * d * c) / (d + c * Math.abs(x));
const EASE = 'cubic-bezier(.2,.9,.25,1)'; // proche d'un ressort sans rebond
const reduce = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const isSheet = (d) => d && d.dataset.variant !== 'fullscreen' && window.innerWidth <= 640;
const liveY = (el) => {
  const t = getComputedStyle(el).transform;
  return !t || t === 'none' ? 0 : new DOMMatrixReadOnly(t).m42;
};
const closer = (d) => d.querySelector('.astryx-dialog-header-end-content button');

function settle(d, y, ms) {
  d.style.transition = `transform ${ms}ms ${EASE}`;
  d.style.transform = `translateY(${y}px)`;
}
// L'animation d'entrée reste coupée : la remettre la rejouerait (la fenêtre remonterait du bas).
function clear(d) {
  d.style.transition = '';
  d.style.transform = '';
}

export function installSheetGesture() {
  let s = null;
  let swallowClick = false;

  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const d = e.target.closest?.('dialog.astryx-dialog[open]');
    if (!isSheet(d) || !closer(d)) return;
    const top = d.getBoundingClientRect().top;
    if (!e.target.closest('.astryx-dialog-header') && e.clientY - top > 56) return; // on attrape par le haut
    const y0 = liveY(d); // si la fenêtre revenait en place, on repart d'où elle est à l'écran
    d.style.animation = 'none';
    d.style.transition = 'none';
    d.style.transform = `translateY(${y0}px)`;
    s = { d, id: e.pointerId, origin: e.clientY - y0, y: y0, dragging: Math.abs(y0) > 1, hist: [{ t: e.timeStamp, y: e.clientY }] };
  }, true);

  document.addEventListener('pointermove', (e) => {
    if (!s || e.pointerId !== s.id) return;
    let dy = e.clientY - s.origin;
    if (!s.dragging) {
      if (Math.abs(dy) < 10) return;
      s.dragging = true;
      s.origin += dy > 0 ? 10 : -10;
      dy = e.clientY - s.origin;
      try { s.d.setPointerCapture(e.pointerId); } catch { /* rien */ }
      window.getSelection?.()?.removeAllRanges();
    }
    s.y = dy >= 0 ? dy : rubber(dy, s.d.offsetHeight);
    s.d.style.transform = `translateY(${s.y}px)`;
    s.hist.push({ t: e.timeStamp, y: e.clientY });
    if (s.hist.length > 6) s.hist.shift();
  }, true);

  const end = (e) => {
    if (!s || e.pointerId !== s.id) return;
    const { d, y, hist, dragging } = s;
    s = null;
    if (!dragging) { clear(d); return; }
    swallowClick = true;
    setTimeout(() => { swallowClick = false; }, 0);
    const a = hist[0], b = hist[hist.length - 1];
    const v = b.t > a.t ? ((b.y - a.y) / (b.t - a.t)) * 1000 : 0; // px/s
    const H = d.offsetHeight;
    const shouldClose = e.type === 'pointerup' && y + project(v) > H * 0.4 && v > -150;
    if (shouldClose) {
      // on garde l'élan du doigt : plus le geste est rapide, plus la sortie est courte
      const ms = reduce() ? 0 : Math.round(Math.max(160, Math.min(380, ((H - y) / Math.max(v, 600)) * 1000 * 1.6)));
      settle(d, H, ms);
      setTimeout(() => { closer(d)?.click(); setTimeout(() => clear(d), 60); }, ms);
    } else {
      settle(d, 0, reduce() ? 0 : 420);
      setTimeout(() => { if (!s || s.d !== d) clear(d); }, 440);
    }
  };
  document.addEventListener('pointerup', end, true);
  document.addEventListener('pointercancel', end, true);
  document.addEventListener('dragstart', (e) => { if (s) e.preventDefault(); }, true);
  document.addEventListener('selectstart', (e) => { if (s?.dragging) e.preventDefault(); }, true);
  document.addEventListener('click', (e) => { if (swallowClick) { e.stopPropagation(); e.preventDefault(); } }, true);
}
