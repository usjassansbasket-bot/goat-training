// Planning de la semaine : agenda par jours (gros blocs lisibles) et grille horaire.
// Déplacer une séance : on la tire par sa poignée (liste) ou on la garde appuyée (grille),
// la page continue de défiler normalement partout ailleurs. Toucher une séance ouvre ses actions.
import { useEffect, useRef, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { TextInput } from '@astryxdesign/core/TextInput';
import { TimeInput } from '@astryxdesign/core/TimeInput';
import { DateInput } from '@astryxdesign/core/DateInput';
import { GripVertical, Check, Flag, Lock, Plus, Clock, CalendarPlus, StickyNote, Ban, Repeat } from 'lucide-react';
import { SessionDetails } from './StepList.jsx';
import { Chips } from './Chips.jsx';
import { kindColor } from './Hybrid.jsx';
import { DAYS, DAYS_LONG } from '../lib/profile.js';
import { addDays, formatDay, formatDuration, today } from '../lib/dates.js';
import { toMin, toTime, timeLabel, DAY_STATUS, EVENT_KINDS, clashWith } from '../lib/planning.js';
import { newId } from '../lib/store.js';
import { FuelButton } from './Coach.jsx';
import { SendToWatch } from './SendToWatch.jsx';
import { itemPayload } from '../lib/watch.js';
import { useSetting } from './hooks.js';

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const isMovable = (it) => it.state !== 'faite' && !it.isRace && (it.source === 'programme' || it.source === 'fixe' || it.source === 'prevu');
const hhmm = (v) => (v ? String(v).slice(0, 5) : null);

// ---------- Glisser-déposer ----------

function scrollParent(el) {
  for (let n = el?.parentElement; n; n = n.parentElement) {
    const o = getComputedStyle(n).overflowY;
    if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight) return n;
  }
  return document.scrollingElement;
}

/**
 * Glisser-déposer tactile et souris. `target(x, y)` renvoie la cible sous le doigt (ou null).
 * Démarrage immédiat (poignée) ou après un appui long (bloc entier, sans gêner le défilement).
 */
export function useDragMove({ rootRef, target, onDrop }) {
  const [drag, setDrag] = useState(null); // { item, x, y, over }
  const dragRef = useRef(null);
  dragRef.current = drag;
  const press = useRef(null);

  useEffect(() => {
    if (!drag) return undefined;
    const sp = scrollParent(rootRef.current);
    let raf = 0;
    const tick = () => {
      const cur = dragRef.current;
      if (cur && sp) {
        const b = sp === document.scrollingElement ? { top: 0, bottom: window.innerHeight } : sp.getBoundingClientRect();
        const edge = 70;
        const v = cur.y < b.top + edge ? -Math.ceil((b.top + edge - cur.y) / 6) : cur.y > b.bottom - edge ? Math.ceil((cur.y - (b.bottom - edge)) / 6) : 0;
        if (v) { sp.scrollTop += v; setDrag((d) => d && { ...d, over: target(d.x, d.y) || d.over }); }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const pos = (e) => e.touches?.[0] || e.changedTouches?.[0] || e;
    const move = (e) => {
      if (e.cancelable) e.preventDefault();
      const p = pos(e);
      setDrag((d) => d && { ...d, x: p.clientX, y: p.clientY, over: target(p.clientX, p.clientY) || d.over });
    };
    const end = () => {
      const cur = dragRef.current;
      if (cur?.over) onDrop(cur.item, cur.over);
      setTimeout(() => setDrag(null), 0);
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('pointerup', end);
    window.addEventListener('touchend', end);
    window.addEventListener('touchcancel', end);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('touchmove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('touchend', end);
      window.removeEventListener('touchcancel', end);
    };
  }, [drag !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  const begin = (item, x, y) => { navigator.vibrate?.(12); setDrag({ item, x, y, over: target(x, y) }); };
  // Poignée : on démarre tout de suite.
  const handleProps = (item) => ({
    onPointerDown: (e) => { e.preventDefault(); e.stopPropagation(); begin(item, e.clientX, e.clientY); },
    style: { touchAction: 'none' },
  });
  // Bloc entier : appui long de 300 ms sans bouger ; un mouvement avant = défilement normal.
  const longPressProps = (item) => ({
    onPointerDown: (e) => {
      if (e.button > 0) return;
      const sx = e.clientX, sy = e.clientY;
      clearTimeout(press.current?.t);
      press.current = { sx, sy, t: setTimeout(() => { press.current = { ...press.current, fired: true }; begin(item, sx, sy); }, 300) };
    },
    onPointerMove: (e) => {
      const p = press.current;
      if (p && !p.fired && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 8) { clearTimeout(p.t); press.current = null; }
    },
    onPointerUp: () => { if (press.current && !press.current.fired) clearTimeout(press.current.t); },
    onPointerCancel: () => { clearTimeout(press.current?.t); press.current = null; },
    onContextMenu: (e) => e.preventDefault(),
  });
  // Un clic qui suit un glisser ne doit pas ouvrir la séance.
  const wasDrag = () => Boolean(dragRef.current || press.current?.fired);
  const clearPress = () => { if (press.current?.fired) press.current = null; };
  return { drag, handleProps, longPressProps, wasDrag, clearPress };
}

// ---------- Cartes ----------

function itemLine(it) {
  return [it.time ? timeLabel(it.time) : null, it.duration ? formatDuration(it.duration) : null,
    it.source === 'fixe' ? (it.moved ? 'déplacé cette fois' : 'créneau fixe') : it.source === 'libre' ? 'séance notée' : null].filter(Boolean).join(' · ');
}

function ItemCard({ it, handle, onOpen, isGhost, isDragging, clash }) {
  const done = it.state === 'faite' || it.source === 'libre';
  const c = kindColor(it.kind);
  return (
    <div role="button" tabIndex={0} aria-label={`${it.title}, ${itemLine(it)}${done ? ', faite' : ''}`}
      onClick={onOpen} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen?.(); } }}
      className={isGhost ? '' : 'ms-pop'}
      style={{
        display: 'flex', alignItems: 'stretch', minHeight: 44, borderRadius: 12, overflow: 'hidden', cursor: 'pointer', userSelect: 'none', WebkitUserSelect: 'none',
        background: done ? c : `color-mix(in srgb, ${c} 18%, var(--color-background-surface))`, color: done ? '#fff' : 'var(--color-text-primary)',
        opacity: isDragging ? 0.3 : it.state === 'manquee' ? 0.55 : 1,
        boxShadow: isGhost ? '0 16px 36px rgba(0,0,0,.4)' : 'none', transform: isGhost ? 'scale(1.03) rotate(-1deg)' : 'none',
      }}>
      {handle ? (
        <span {...handle} aria-label="Déplacer" role="button" tabIndex={-1} onClick={(e) => e.stopPropagation()}
          style={{ ...handle.style, width: 36, flexShrink: 0, display: 'grid', placeItems: 'center', cursor: 'grab', color: c }}>
          <GripVertical size={18} />
        </span>
      ) : <span style={{ width: 4, flexShrink: 0, background: c }} />}
      <div style={{ flex: 1, minWidth: 0, padding: handle ? '6px 12px 6px 0' : '6px 12px', display: 'grid', gap: 0, alignContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 15 }}>
          {it.isRace && <Flag size={16} />}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.title}</span>
          {it.state === 'faite' && <Check size={16} strokeWidth={3} />}
          {it.source === 'fixe' && it.state !== 'faite' && <Lock size={14} style={{ opacity: 0.7 }} />}
          {it.duration > 0 && <span style={{ marginInlineStart: 'auto', flexShrink: 0, fontSize: 13, fontWeight: 500, opacity: 0.85 }}>{formatDuration(it.duration)}</span>}
        </div>
        {itemLine({ ...it, duration: null }) && <div style={{ fontSize: 12, opacity: 0.8 }}>{itemLine({ ...it, duration: null })}</div>}
        {clash && <div style={{ fontSize: 12, fontWeight: 600, color: done ? '#fff' : '#e8a33d' }}>{`Pendant « ${clash.title} »`}</div>}
      </div>
    </div>
  );
}

function EventRow({ ev, onOpen }) {
  const k = EVENT_KINDS[ev.kind] || EVENT_KINDS.perso;
  return (
    <button type="button" onClick={onOpen}
      style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px', borderRadius: 12,
        background: 'repeating-linear-gradient(135deg, var(--color-background-muted) 0 8px, transparent 8px 14px)', border: '1px dashed var(--color-border)' }}>
      <span style={{ width: 8, height: 8, borderRadius: 8, background: k.color, flexShrink: 0 }} />
      <span style={{ fontSize: 13, color: 'var(--color-text-secondary)', fontVariantNumeric: 'tabular-nums', minWidth: 74 }}>{ev.start ? `${timeLabel(ev.start)}${ev.end ? `–${timeLabel(ev.end)}` : ''}` : 'Journée'}</span>
      <span style={{ fontSize: 14, fontWeight: 600, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ev.title}</span>
      {ev.repeat?.days?.length > 0 && <Repeat size={13} style={{ opacity: 0.5 }} />}
    </button>
  );
}

// ---------- Vue liste : un jour par ligne ----------

export function AgendaList({ days, today, onOpenItem, onOpenEvent, onOpenDay, onMove, canMove = null }) {
  const rootRef = useRef(null);
  const target = (x, y) => {
    const el = document.elementFromPoint(x, y)?.closest?.('[data-drop]');
    return el && rootRef.current?.contains(el) ? el.dataset.drop : null;
  };
  const { drag, handleProps } = useDragMove({ rootRef, target, onDrop: (it, date) => { if (date !== it.date) onMove(it, date); } });

  return (
    <div ref={rootRef} data-noswipe="" style={{ display: 'grid', borderRadius: 'var(--radius-container)', overflow: 'hidden', background: 'var(--color-background-surface)', border: '1px solid var(--color-border)' }}>
      {days.map((d, i) => {
        const isToday = d.date === today;
        const isOver = drag && drag.over === d.date && drag.item.date !== d.date;
        const st = d.status ? DAY_STATUS[d.status] : null;
        return (
          <section key={d.date} data-drop={d.date} aria-label={formatDay(d.date)}
            style={{ padding: '8px 8px 8px 12px', display: 'flex', alignItems: 'center', gap: 10, borderTop: i ? '1px solid var(--color-border)' : 0, transition: 'background .15s, outline-color .15s',
              background: isOver ? 'color-mix(in srgb, var(--color-accent) 20%, var(--color-background-surface))' : isToday ? 'color-mix(in srgb, var(--color-accent) 8%, var(--color-background-surface))' : 'transparent',
              outline: isOver ? '2px dashed var(--color-accent)' : 'none', outlineOffset: -2,
              opacity: d.status === 'indispo' && !isOver ? 0.75 : 1 }}>
            <div style={{ display: 'grid', justifyItems: 'center', width: 34, flexShrink: 0 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: isToday ? 'var(--color-accent)' : 'var(--color-text-secondary)' }}>{DAYS[d.dow]}</span>
              <span style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.1, color: isToday ? 'var(--color-accent)' : 'var(--color-text-primary)' }}>{Number(d.date.slice(8))}</span>
            </div>
            <div style={{ flex: 1, minWidth: 0, display: 'grid', gap: 6 }}>
              {(st || d.note) && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                  {st && <Badge color={d.status === 'indispo' ? '#ff5d6e' : '#e8a33d'}>{st.label}</Badge>}
                  {d.note && <span style={{ fontSize: 13, color: 'var(--color-text-secondary)', fontStyle: 'italic', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>{`« ${d.note} »`}</span>}
                </div>
              )}
              {!d.items.length && !d.events.length && !st && !d.note && <span style={{ fontSize: 14, color: 'var(--color-text-secondary)' }}>Repos</span>}
              {d.items.map((it) => (
                <ItemCard key={it.key} it={it} handle={onMove && isMovable(it) && (!canMove || canMove(it)) ? handleProps(it) : null} isDragging={drag?.item.key === it.key}
                  clash={it.state !== 'faite' ? clashWith(it, d.events) : null} onOpen={() => onOpenItem(it)} />
              ))}
              {d.events.map((ev) => <EventRow key={ev.key} ev={ev} onOpen={() => onOpenEvent(ev)} />)}
            </div>
            {onOpenDay && <Button label={`Organiser le ${formatDay(d.date)}`} isIconOnly variant="ghost" size="sm" icon={<Icon icon={Plus} />} onClick={() => onOpenDay(d.date)} />}
          </section>
        );
      })}
      {drag && (
        <div style={{ position: 'fixed', left: 16, right: 16, top: drag.y - 30, pointerEvents: 'none', zIndex: 60, maxWidth: 560, margin: '0 auto' }}>
          <ItemCard it={drag.item} isGhost />
          {drag.over && drag.over !== drag.item.date && (
            <div style={{ marginTop: 6, textAlign: 'center', fontWeight: 700, fontSize: 14, color: '#fff', textShadow: '0 1px 3px rgba(0,0,0,.6)' }}>{`→ ${formatDay(drag.over)}`}</div>
          )}
        </div>
      )}
    </div>
  );
}

function Badge({ color, children }) {
  return <span style={{ fontSize: 12, fontWeight: 700, padding: '3px 8px', borderRadius: 99, color, background: `color-mix(in srgb, ${color} 16%, transparent)` }}>{children}</span>;
}

// ---------- Vue heures : grille, 3 jours visibles ----------

const H0 = 6, H1 = 23, PX = 52; // de 6 h à 23 h, 52 px par heure
const yOf = (min) => ((min - H0 * 60) / 60) * PX;

export function HourGrid({ days, today, onOpenItem, onOpenEvent, onAdd, onMove }) {
  const rootRef = useRef(null);
  const scrollerRef = useRef(null);
  // Cible = « date|HH:MM » selon la colonne et la hauteur sous le doigt, au quart d'heure.
  const target = (x, y) => {
    const col = document.elementFromPoint(x, y)?.closest?.('[data-col]');
    if (!col || !rootRef.current?.contains(col)) return null;
    const top = col.getBoundingClientRect().top;
    const min = Math.max(H0 * 60, Math.min(H1 * 60 - 15, H0 * 60 + Math.round((((y - 20 - top) / PX) * 60) / 15) * 15));
    return `${col.dataset.col}|${toTime(min)}`;
  };
  const { drag, longPressProps, wasDrag, clearPress } = useDragMove({
    rootRef, target, onDrop: (it, over) => { const [date, time] = over.split('|'); if (date !== it.date || time !== it.time) onMove(it, date, time); },
  });
  // On ouvre la grille sur aujourd'hui (ou le lundi).
  useEffect(() => {
    const i = Math.max(0, days.findIndex((d) => d.date === today));
    const el = scrollerRef.current;
    if (el) el.scrollLeft = (el.scrollWidth / 7) * Math.min(i, 4);
  }, [days[0]?.date]); // eslint-disable-line react-hooks/exhaustive-deps

  const hours = Array.from({ length: H1 - H0 }, (_, i) => H0 + i);
  const height = (H1 - H0) * PX;
  return (
    <div ref={rootRef} data-noswipe="" style={{ display: 'flex', gap: 0, position: 'relative' }}>
      <div aria-hidden="true" style={{ width: 38, flexShrink: 0, paddingTop: 66 }}>
        {hours.map((h) => <div key={h} style={{ height: PX, fontSize: 11, color: 'var(--color-text-secondary)', transform: 'translateY(-7px)' }}>{`${h}h`}</div>)}
      </div>
      <div ref={scrollerRef} style={{ flex: 1, overflowX: 'auto', scrollSnapType: 'x mandatory', display: 'flex', scrollbarWidth: 'none' }}>
        {days.map((d) => {
          const isToday = d.date === today;
          const untimed = d.items.filter((it) => toMin(it.time) == null);
          return (
            <div key={d.date} style={{ flex: '0 0 33.333%', scrollSnapAlign: 'start', minWidth: 0, borderLeft: '1px solid var(--color-border)' }}>
              <div style={{ height: 46, display: 'grid', justifyItems: 'center', alignContent: 'center', position: 'sticky', top: 0 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: isToday ? 'var(--color-accent)' : 'var(--color-text-secondary)' }}>{`${DAYS[d.dow]} ${Number(d.date.slice(8))}`}</span>
                {d.status && <span style={{ fontSize: 10, fontWeight: 700, color: d.status === 'indispo' ? '#ff5d6e' : '#e8a33d' }}>{DAY_STATUS[d.status].label}</span>}
              </div>
              <div style={{ minHeight: 20, padding: '0 3px', display: 'grid', gap: 3 }}>
                {untimed.map((it) => (
                  <button key={it.key} type="button" {...(onMove && isMovable(it) ? longPressProps(it) : {})}
                    onClick={() => { if (wasDrag()) { clearPress(); return; } onOpenItem(it); }}
                    style={{ all: 'unset', cursor: 'pointer', fontSize: 11, fontWeight: 700, padding: '3px 6px', borderRadius: 8, background: kindColor(it.kind), color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', opacity: drag?.item.key === it.key ? 0.3 : 1 }}>
                    {`${it.title} · sans heure`}
                  </button>
                ))}
              </div>
              <div data-col={d.date} onClick={(e) => {
                if (e.target !== e.currentTarget) return;
                const min = H0 * 60 + Math.floor((((e.clientY - e.currentTarget.getBoundingClientRect().top) / PX) * 60) / 30) * 30;
                onAdd(d.date, toTime(min));
              }}
                style={{ position: 'relative', height, marginTop: 0, cursor: 'copy',
                  background: `repeating-linear-gradient(to bottom, var(--color-border) 0 1px, transparent 1px ${PX}px)`, backgroundColor: d.status === 'indispo' ? 'color-mix(in srgb, #ff5d6e 8%, transparent)' : isToday ? 'color-mix(in srgb, var(--color-accent) 6%, transparent)' : 'transparent' }}>
                {d.events.filter((ev) => toMin(ev.start) != null).map((ev) => {
                  const s = toMin(ev.start), e = toMin(ev.end) ?? s + 60;
                  return (
                    <button key={ev.key} type="button" onClick={() => onOpenEvent(ev)}
                      style={{ all: 'unset', cursor: 'pointer', position: 'absolute', left: 2, right: 2, top: yOf(s), height: Math.max(20, yOf(e) - yOf(s)) - 2, borderRadius: 8, padding: '3px 5px', boxSizing: 'border-box', fontSize: 11, fontWeight: 600, color: 'var(--color-text-secondary)', overflow: 'hidden',
                        background: 'repeating-linear-gradient(135deg, var(--color-background-muted) 0 6px, transparent 6px 11px)', border: '1px dashed var(--color-border)' }}>
                      {ev.title}
                    </button>
                  );
                })}
                {d.items.filter((it) => toMin(it.time) != null).map((it) => {
                  const s = toMin(it.time), h = Math.max(30, ((Number(it.duration) || 45) / 60) * PX);
                  const done = it.state === 'faite' || it.source === 'libre';
                  return (
                    <button key={it.key} type="button" {...(onMove && isMovable(it) ? longPressProps(it) : {})}
                      onClick={() => { if (wasDrag()) { clearPress(); return; } onOpenItem(it); }}
                      style={{ all: 'unset', cursor: 'pointer', position: 'absolute', left: 4, right: 4, top: yOf(s), height: h - 2, boxSizing: 'border-box', borderRadius: 10, padding: '4px 6px', overflow: 'hidden', zIndex: 2,
                        background: done ? kindColor(it.kind) : `color-mix(in srgb, ${kindColor(it.kind)} 30%, var(--color-background-surface))`, border: `1.5px solid ${kindColor(it.kind)}`,
                        color: done ? '#fff' : 'var(--color-text-primary)', fontSize: 12, fontWeight: 700, lineHeight: 1.2, opacity: drag?.item.key === it.key ? 0.3 : 1,
                        WebkitUserSelect: 'none', userSelect: 'none', WebkitTouchCallout: 'none' }}>
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.title}</div>
                      <div style={{ fontWeight: 500, opacity: 0.85 }}>{timeLabel(it.time)}</div>
                    </button>
                  );
                })}
                {drag && drag.over?.startsWith(d.date) && (() => {
                  const s = toMin(drag.over.split('|')[1]);
                  const h = Math.max(30, ((Number(drag.item.duration) || 45) / 60) * PX);
                  return (
                    <div style={{ position: 'absolute', left: 3, right: 3, top: yOf(s), height: h, borderRadius: 10, border: '2px dashed var(--color-accent)', background: 'color-mix(in srgb, var(--color-accent) 20%, transparent)', pointerEvents: 'none', zIndex: 3, fontSize: 12, fontWeight: 800, padding: 4, color: 'var(--color-accent)' }}>
                      {timeLabel(drag.over.split('|')[1])}
                    </div>
                  );
                })()}
              </div>
            </div>
          );
        })}
      </div>
      {drag && (
        <div style={{ position: 'fixed', left: drag.x - 60, top: drag.y - 50, width: 120, pointerEvents: 'none', zIndex: 60, borderRadius: 12, padding: '6px 8px', background: kindColor(drag.item.kind), color: '#fff', fontWeight: 800, fontSize: 13, boxShadow: '0 14px 30px rgba(0,0,0,.45)' }}>
          {drag.item.title}
          {drag.over && <div style={{ fontWeight: 600, fontSize: 12 }}>{`${DAYS[(new Date(`${drag.over.split('|')[0]}T12:00`).getDay() + 6) % 7]} ${timeLabel(drag.over.split('|')[1])}`}</div>}
        </div>
      )}
    </div>
  );
}

// ---------- Feuilles d'actions ----------

/** Actions d'une séance : heure, déplacement (2 semaines), noter, modifier, retirer / sauter. */
export function ItemSheet({ item, days14, onClose, onSetTime, onMove, onDo, onEdit, onRemove, onSkip, onReset, onExport }) {
  const [profile] = useSetting('profile');
  if (!item) return null;
  const it = item;
  const movable = isMovable(it);
  const done = it.state === 'faite' || it.source === 'libre';
  const watch = itemPayload(it, today(), profile?.paces);
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width="min(34rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={it.title} subtitle={`${cap(formatDay(it.date))}${it.source === 'fixe' ? ' · créneau fixe' : ''}`} />
      <VStack gap={4} padding={4}>
        {(it.details || it.workout?.details) && <SessionDetails details={it.details || it.workout.details} />}
        {it.workout?.why && <Text type="supporting" color="secondary">{it.workout.why}</Text>}
        {!done && !it.isRace && (
          <Button label={it.kind === 'muscu' ? 'Démarrer en direct' : 'C\'est fait : noter'} variant="primary" onClick={() => { onDo(it); onClose(); }} />
        )}
        {!done && it.kind === 'course' && <FuelButton title={it.title} minutes={it.duration ?? it.workout?.duration_min} subtype={it.workout?.subtype || it.subtype} />}
        {watch && <SendToWatch {...watch} />}
        {done && it.session && <Button label="Voir la séance notée" variant="primary" onClick={() => { onDo(it); onClose(); }} />}

        {movable && (
          <>
            <TimeInput label="Heure" hourFormat="24h" increment={15} hasClear value={it.time || undefined}
              description={it.source === 'fixe' ? 'Pour cette fois seulement.' : 'Optionnel : pour la placer dans ta journée et dans ton calendrier.'}
              onChange={(v) => onSetTime(it, hhmm(v))} />
            <VStack gap={1.5}>
              <Text size="sm" weight="semibold">{it.source === 'fixe' ? 'Déplacer cette fois au' : 'Déplacer au'}</Text>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 4 }}>
                {days14.map((d) => {
                  const cur = d.date === it.date;
                  return (
                    <button key={d.date} type="button" disabled={cur} aria-label={`Déplacer au ${formatDay(d.date)}`}
                      onClick={() => { onMove(it, d.date); onClose(); }}
                      style={{ font: 'inherit', fontSize: 12, fontWeight: 600, minHeight: 48, borderRadius: 12, border: d.status ? `1.5px solid ${d.status === 'indispo' ? '#ff5d6e' : '#e8a33d'}` : '1px solid transparent', cursor: cur ? 'default' : 'pointer',
                        background: cur ? 'var(--color-accent)' : 'var(--color-background-muted)', color: cur ? '#fff' : 'var(--color-text-primary)', opacity: d.status === 'indispo' && !cur ? 0.55 : 1 }}>
                      {DAYS[d.dow]}<br /><span style={{ fontWeight: 400, opacity: 0.75 }}>{Number(d.date.slice(8))}</span>
                    </button>
                  );
                })}
              </div>
              <Text size="xsm" color="secondary">Cette semaine et la suivante. Bordure orange : journée chargée, rouge : pas dispo.</Text>
            </VStack>
          </>
        )}
        <HStack gap={2} wrap="wrap">
          {(it.source === 'programme' || it.source === 'prevu') && !done && <Button label="Modifier" onClick={() => { onEdit(it); onClose(); }} />}
          {(it.source === 'programme' || it.source === 'prevu') && !done && <Button label="Retirer" variant="ghost" onClick={() => { onRemove(it); onClose(); }} />}
          {it.source === 'fixe' && !done && <Button label="Sauter cette fois" variant="ghost" onClick={() => { onSkip(it); onClose(); }} />}
          {it.source === 'fixe' && (it.moved || it.fixed?.time) && <Button label="Remettre comme d'habitude" variant="ghost" onClick={() => { onReset(it); onClose(); }} />}
          {!done && onExport && <Button label="Ajouter à mon calendrier" variant="ghost" icon={<Icon icon={CalendarPlus} />} onClick={() => onExport(it)} />}
        </HStack>
      </VStack>
    </Dialog>
  );
}

/** Organiser un jour : statut, note, ajouter une séance ou un créneau perso. */
export function DaySheet({ date, time = null, info, onClose, onSetInfo, onAddWorkout, onAddEvent }) {
  const [note, setNote] = useState(info.note || '');
  if (!date) return null;
  const d = new Date(`${date}T12:00`);
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width="min(32rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={cap(`${DAYS_LONG[(d.getDay() + 6) % 7]} ${Number(date.slice(8))}`)} subtitle={time ? `Organiser la journée · ${timeLabel(time)}` : 'Organiser la journée'} />
      <VStack gap={4} padding={4}>
        <HStack gap={2} wrap="wrap">
          {onAddWorkout && <Button label="Ajouter une séance" variant="primary" icon={<Icon icon={Plus} />} onClick={() => { onAddWorkout(date, time); onClose(); }} />}
          <Button label="Créneau perso" icon={<Icon icon={Clock} />} onClick={() => { onAddEvent(date, time); onClose(); }} />
        </HStack>
        <Chips label="Ce jour-là" value={info.status || 'libre'} onChange={(v) => onSetInfo(date, { status: v === 'libre' ? null : v })}
          options={[{ value: 'libre', label: 'Dispo' }, { value: 'charge', label: DAY_STATUS.charge.label, color: '#e8a33d', icon: <Icon icon={Clock} size="sm" color="inherit" /> },
            { value: 'indispo', label: DAY_STATUS.indispo.label, color: '#ff5d6e', icon: <Icon icon={Ban} size="sm" color="inherit" /> }]} />
        <Text size="sm" color="secondary">{info.status ? DAY_STATUS[info.status].hint : 'La réorganisation automatique évitera les jours chargés ou pas dispo.'}</Text>
        <TextInput label="Note du jour" value={note} onChange={setNote} placeholder="Ex. course avec Paul, piste fermée…" />
        <HStack gap={2} hAlign="end">
          <Button label="Fermer" variant="ghost" onClick={onClose} />
          <Button label="Enregistrer la note" variant="primary" icon={<Icon icon={StickyNote} />} isDisabled={note === (info.note || '')}
            onClick={() => { onSetInfo(date, { note: note.trim() }); onClose(); }} />
        </HStack>
      </VStack>
    </Dialog>
  );
}

/** Créer ou modifier un créneau perso (unique ou répété chaque semaine). */
export function EventDialog({ event, onClose, onSave, onDelete }) {
  const [e, setE] = useState(() => ({ kind: 'perso', start: '18:00', end: '19:00', ...event, repeatDays: event.repeat?.days || [] }));
  const set = (p) => setE({ ...e, ...p });
  const isNew = !event.id;
  const occurrence = event.date && event.repeat?.days?.length ? event.date : null;
  const ok = e.title?.trim() && (e.repeatDays.length || e.date) && (!e.start || !e.end || toMin(e.end) > toMin(e.start));
  const save = () => {
    const out = { id: e.id || newId(), title: e.title.trim(), kind: e.kind, start: e.start || null, end: e.end || null };
    if (e.repeatDays.length) out.repeat = { days: [...e.repeatDays].sort(), from: event.repeat?.from || null }, out.exceptions = event.exceptions || [];
    else out.date = e.date;
    onSave(out);
    onClose();
  };
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} purpose="form" width="min(32rem, 100vw)" maxHeight="92dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title={isNew ? 'Créneau perso' : 'Modifier le créneau'} subtitle="Boulot, cours, soirée, déplacement…" />
      <VStack gap={4} padding={4}>
        <TextInput label="Quoi" value={e.title || ''} onChange={(v) => set({ title: v })} placeholder="Ex. Boulot, Soirée anniv" />
        <Chips label="Type" value={e.kind} onChange={(v) => v && set({ kind: v })} options={Object.entries(EVENT_KINDS).map(([value, k]) => ({ value, label: k.label, color: k.color }))} />
        <HStack gap={3}>
          <TimeInput label="Début" hourFormat="24h" increment={15} hasClear value={e.start || undefined} onChange={(v) => set({ start: hhmm(v) })} />
          <TimeInput label="Fin" hourFormat="24h" increment={15} hasClear value={e.end || undefined} onChange={(v) => set({ end: hhmm(v) })} />
        </HStack>
        <Chips label="Chaque semaine le" isMulti value={e.repeatDays} onChange={(v) => set({ repeatDays: v })}
          options={DAYS.map((l, i) => ({ value: i, label: l }))} />
        {!e.repeatDays.length && <DateInput label="Le" value={e.date || ''} onChange={(v) => v && set({ date: v })} />}
        <Text size="sm" color="secondary">{e.repeatDays.length ? 'Répété chaque semaine. Tu pourras retirer un jour précis plus tard.' : 'Une seule fois.'}</Text>
        <HStack gap={2} hAlign="between" wrap="wrap">
          {!isNew ? (
            <HStack gap={2} wrap="wrap">
              {occurrence && <Button label="Retirer ce jour-là" variant="ghost" onClick={() => { onDelete(event, occurrence); onClose(); }} />}
              <Button label={occurrence ? 'Supprimer partout' : 'Supprimer'} variant="ghost" onClick={() => { onDelete(event, null); onClose(); }} />
            </HStack>
          ) : <span />}
          <HStack gap={2}>
            <Button label="Annuler" variant="ghost" onClick={onClose} />
            <Button label="Enregistrer" variant="primary" isDisabled={!ok} onClick={save} />
          </HStack>
        </HStack>
      </VStack>
    </Dialog>
  );
}

export const nextDays = (days, extra) => [...days, ...extra].map((d) => ({ date: d.date, dow: d.dow, status: d.status }));
export { addDays };
