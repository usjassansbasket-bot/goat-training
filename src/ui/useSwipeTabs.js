// Balayage horizontal pour passer d'un onglet à l'autre, avec un court glissement de la page.
import { useEffect, useRef } from 'react';

const IGNORE = 'input, textarea, select, [role=slider], [role=switch], [data-noswipe], dialog, [role=dialog]';

export function useSwipeTabs(areaRef, contentRef, tabs, current, onChange, onSwiped) {
  const dir = useRef(0);
  const state = useRef({ current, tabs, onChange });
  state.current = { current, tabs, onChange, onSwiped };

  useEffect(() => {
    const el = areaRef.current;
    if (!el) return undefined;
    let start = null;
    const onStart = (e) => {
      if (e.touches.length !== 1 || e.target.closest?.(IGNORE) || document.querySelector('dialog[open]')) {
        start = null;
        return;
      }
      const t = e.touches[0];
      start = { x: t.clientX, y: t.clientY, time: Date.now() };
    };
    const onEnd = (e) => {
      if (!start) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      const fast = Date.now() - start.time < 700;
      start = null;
      if (!fast || Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
      const { tabs: list, current: cur, onChange: go } = state.current;
      const i = list.findIndex((x) => x.value === cur);
      if (i < 0) return; // page hors onglets (Apprendre)
      const next = i + (dx < 0 ? 1 : -1);
      if (next < 0 || next >= list.length) return;
      dir.current = dx < 0 ? 1 : -1;
      state.current.onSwiped?.(dir.current);
      go(list[next].value);
    };
    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchend', onEnd, { passive: true });
    el.addEventListener('touchcancel', () => (start = null), { passive: true });
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchend', onEnd);
    };
  }, [areaRef]);

  // Glissement d'entrée après un changement d'onglet (dans le sens du geste, ou de l'ordre des onglets).
  const prev = useRef(current);
  useEffect(() => {
    if (prev.current === current) return;
    const list = state.current.tabs;
    const d = dir.current || Math.sign(list.findIndex((x) => x.value === current) - list.findIndex((x) => x.value === prev.current));
    prev.current = current;
    dir.current = 0;
    const node = contentRef.current;
    if (!node?.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    node.animate(
      [{ transform: `translateX(${d * 28}px)`, opacity: 0.4 }, { transform: 'translateX(0)', opacity: 1 }],
      { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' },
    );
  }, [current, contentRef]);
}
