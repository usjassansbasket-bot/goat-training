// Écran « Déplacer mes séances » : les 7 jours tiennent sur un écran, sans défilement,
// donc rien ne gêne le doigt. Deux façons, au choix :
//  - glisser une séance sur un autre jour ;
//  - toucher une séance (elle se soulève), puis toucher le jour voulu.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { ChevronLeft, ChevronRight, Lock, Check } from 'lucide-react';
import { kindColor } from './Hybrid.jsx';
import { isMovable } from './Planner.jsx';
import { DAYS } from '../lib/profile.js';
import { addDays, formatShort, formatDuration } from '../lib/dates.js';
import { timeLabel, DAY_STATUS } from '../lib/planning.js';

const STATUS_COLOR = { charge: '#f5a524', indispo: '#ff4d5e' };
const shortTitle = (it) => (it.kind === 'muscu' ? 'Renfo' : it.title.replace('Basket · ', 'Basket '));

export function MoveBoard({ days, monday, today, onWeek, onMove, onClose }) {
  const [picked, setPicked] = useState(null); // séance soulevée (toucher puis toucher un jour)
  const [drag, setDrag] = useState(null); // { item, x, y, over }
  const dragRef = useRef(null);
  dragRef.current = drag;
  const start = useRef(null);
  const dragged = useRef(0); // heure du dernier glisser : le « clic » qui suit est ignoré

  const dayAt = (x, y) => document.elementFromPoint(x, y)?.closest('[data-move-day]')?.getAttribute('data-move-day') || null;

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  // Suivi du doigt sur toute la fenêtre une fois la séance attrapée.
  useEffect(() => {
    const pos = (e) => e.touches?.[0] || e.changedTouches?.[0] || e;
    const move = (e) => {
      const s = start.current;
      if (!s) return;
      const p = pos(e);
      if (!dragRef.current) {
        if (Math.hypot(p.clientX - s.x, p.clientY - s.y) < 6) return;
        navigator.vibrate?.(12);
        setPicked(null);
      }
      if (e.cancelable) e.preventDefault();
      setDrag({ item: s.item, x: p.clientX, y: p.clientY, over: dayAt(p.clientX, p.clientY) });
    };
    const end = () => {
      const s = start.current;
      if (!s) return;
      start.current = null;
      const d = dragRef.current;
      if (d) {
        if (d.over && d.over !== d.item.date) onMove(d.item, d.over);
        dragged.current = Date.now();
        setDrag(null);
      }
    };
    window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('touchend', end);
    window.addEventListener('touchcancel', end);
    window.addEventListener('pointerup', end);
    return () => {
      window.removeEventListener('touchmove', move);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('touchend', end);
      window.removeEventListener('touchcancel', end);
      window.removeEventListener('pointerup', end);
    };
  }, [onMove]);

  const grab = (item) => (e) => {
    if (start.current) return; // touch et pointer arrivent tous les deux : on ne garde que le premier
    const p = e.touches?.[0] || e;
    start.current = { item, x: p.clientX, y: p.clientY };
  };

  // Toucher une séance la soulève (vrai bouton : marche partout, même si le glisser est bloqué).
  const tapItem = (it) => {
    if (Date.now() - dragged.current < 500) return;
    setPicked((cur) => (cur?.key === it.key ? null : it));
  };
  const tapDay = (date) => {
    if (!picked || drag || Date.now() - dragged.current < 500) return;
    if (date !== picked.date) onMove(picked, date);
    setPicked(null);
  };

  const sunday = addDays(monday, 6);
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Déplacer mes séances"
      style={{ position: 'fixed', inset: 0, zIndex: 900, display: 'flex', flexDirection: 'column', background: 'var(--color-background-body, #0f1115)',
        paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)', userSelect: 'none', WebkitUserSelect: 'none' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '10px 12px 4px' }}>
        <Button label="Semaine précédente" isIconOnly variant="ghost" icon={<Icon icon={ChevronLeft} />} onClick={() => onWeek(addDays(monday, -7))} />
        <div style={{ flex: 1, textAlign: 'center' }}>
          <Text weight="semibold">{`${formatShort(monday)} → ${formatShort(sunday)}`}</Text>
        </div>
        <Button label="Semaine suivante" isIconOnly variant="ghost" icon={<Icon icon={ChevronRight} />} onClick={() => onWeek(addDays(monday, 7))} />
        <Button label="Terminé" variant="primary" icon={<Icon icon={Check} />} onClick={onClose} />
      </div>
      <div style={{ padding: '0 16px 8px', minHeight: 40 }}>
        <Text size="sm" color={picked ? 'accent' : 'secondary'} weight={picked ? 'semibold' : undefined}>
          {picked ? `${shortTitle(picked)} : touche le jour où la mettre.` : 'Glisse une séance sur un autre jour. Ou touche-la, puis touche le jour.'}
        </Text>
      </div>

      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 6, padding: '0 12px 12px' }}>
        {days.map((d, i) => {
          const isOver = drag?.over === d.date && drag.item.date !== d.date;
          const target = (picked && picked.date !== d.date) || isOver;
          const st = d.status ? DAY_STATUS[d.status] : null;
          const past = d.date < today;
          return (
            <div key={d.date} data-move-day={d.date} role={picked ? 'button' : undefined} aria-label={picked ? `Mettre au ${DAYS[i]} ${Number(d.date.slice(8))}` : undefined} onClick={() => tapDay(d.date)}
              style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', gap: 10, padding: '4px 10px', borderRadius: 16, cursor: 'pointer',
                background: isOver ? 'color-mix(in srgb, var(--color-accent) 22%, transparent)' : 'var(--color-background-muted)',
                outline: target ? '2px dashed var(--color-accent)' : st ? `2px solid ${STATUS_COLOR[d.status]}` : d.date === today ? '2px solid var(--color-accent)' : 'none',
                outlineOffset: -2, opacity: past && !target ? 0.6 : 1, transition: 'background .12s' }}>
              <div style={{ width: 40, flexShrink: 0, textAlign: 'center', lineHeight: 1.1 }}>
                <Text size="xs" color={d.date === today ? 'accent' : 'secondary'} weight="semibold">{DAYS[i]}</Text>
                <div style={{ fontSize: 20, fontWeight: 700, color: d.date === today ? 'var(--color-accent)' : 'var(--color-text-primary)' }}>{Number(d.date.slice(8))}</div>
              </div>
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', padding: 4, maxHeight: '100%' }}>
                {d.items.map((it) => {
                  const can = isMovable(it);
                  const lifted = picked?.key === it.key || drag?.item.key === it.key;
                  return (
                    <button key={it.key} type="button" disabled={!can} aria-label={can ? `${it.title}, à déplacer` : it.title} aria-pressed={can ? picked?.key === it.key : undefined}
                      onTouchStart={can ? grab(it) : undefined} onPointerDown={can ? grab(it) : undefined}
                      onClick={(e) => { e.stopPropagation(); if (can) tapItem(it); }}
                      style={{ font: 'inherit', touchAction: can ? 'none' : 'auto', display: 'flex', alignItems: 'center', gap: 6, padding: '9px 12px', borderRadius: 12, minHeight: 40,
                        background: can ? kindColor(it.kind) : 'transparent', color: can ? '#fff' : 'var(--color-text-secondary)',
                        border: can ? 'none' : `1.5px solid ${kindColor(it.kind)}`, fontWeight: 600, fontSize: 14, cursor: can ? 'pointer' : 'default', WebkitTapHighlightColor: 'transparent',
                        opacity: drag?.item.key === it.key ? 0.35 : 1, transform: lifted && !drag ? 'scale(1.06)' : 'none',
                        boxShadow: lifted && !drag ? '0 8px 20px rgba(0,0,0,.35), 0 0 0 2px #fff' : 'none', transition: 'transform .12s, box-shadow .12s' }}>
                      {!can && it.state === 'faite' && <Icon icon={Check} size="sm" />}
                      {!can && it.state !== 'faite' && <Icon icon={Lock} size="sm" />}
                      <span>{shortTitle(it)}</span>
                      {it.time && <span style={{ fontWeight: 400, opacity: 0.85 }}>{timeLabel(it.time)}</span>}
                      {!it.time && it.duration > 0 && <span style={{ fontWeight: 400, opacity: 0.85 }}>{formatDuration(it.duration)}</span>}
                    </button>
                  );
                })}
                {d.events.slice(0, 2).map((ev) => (
                  <span key={ev.key} style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>{`${ev.title} ${timeLabel(ev.start)}–${timeLabel(ev.end)}`}</span>
                ))}
                {!d.items.length && !d.events.length && <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>{st ? st.label : 'Libre'}</span>}
              </div>
            </div>
          );
        })}
      </div>

      {drag && (
        <div style={{ position: 'fixed', left: drag.x - 60, top: drag.y - 28, width: 120, pointerEvents: 'none', zIndex: 950, padding: '10px 12px', borderRadius: 12,
          background: kindColor(drag.item.kind), color: '#fff', fontWeight: 700, fontSize: 14, textAlign: 'center', boxShadow: '0 14px 30px rgba(0,0,0,.45)', transform: 'scale(1.08)' }}>
          {shortTitle(drag.item)}
        </div>
      )}
    </div>,
    document.body,
  );
}
