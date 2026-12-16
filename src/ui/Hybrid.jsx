// Éléments visuels de la semaine hybride : pastilles, barre d'équilibre, règles, frise glissable, roue.
import { useEffect, useRef, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { Icon } from '@astryxdesign/core/Icon';
import { Check, Flag, Lock } from 'lucide-react';
import { SPORT_COLORS } from './BarChart.jsx';
import { KIND_LABELS, KIND_ORDER } from '../lib/hybrid.js';
import { DAYS } from '../lib/profile.js';
import { formatDuration } from '../lib/dates.js';

export const kindColor = (k) => SPORT_COLORS[k] || 'var(--color-text-secondary)';

export function Dot({ kind, size = 10 }) {
  return <span aria-hidden="true" style={{ display: 'inline-block', width: size, height: size, borderRadius: size, background: kindColor(kind), flexShrink: 0 }} />;
}

export function Legend({ kinds = KIND_ORDER }) {
  return (
    <HStack gap={3} wrap="wrap">
      {kinds.map((k) => <HStack key={k} gap={1.5} vAlign="center"><Dot kind={k} /><Text type="supporting" color="secondary">{KIND_LABELS[k]}</Text></HStack>)}
    </HStack>
  );
}

// Part de chaque sport dans la charge de la semaine.
export function BalanceBar({ balance }) {
  const kinds = KIND_ORDER.filter((k) => balance[k] > 0);
  if (!balance.total) return <Text color="secondary">Rien de prévu ni de noté cette semaine.</Text>;
  return (
    <VStack gap={2}>
      <div role="img" aria-label={kinds.map((k) => `${KIND_LABELS[k]} ${Math.round(balance[k] / balance.total * 100)} %`).join(', ')}
        style={{ display: 'flex', height: 14, borderRadius: 99, overflow: 'hidden', gap: 2 }}>
        {kinds.map((k) => <div key={k} data-anim="" style={{ width: `${balance[k] / balance.total * 100}%`, background: kindColor(k), transition: 'width .6s' }} />)}
      </div>
      <HStack gap={3} wrap="wrap">
        {kinds.map((k) => (
          <HStack key={k} gap={1.5} vAlign="center"><Dot kind={k} />
            <Text type="supporting" color="secondary">{`${KIND_LABELS[k]} ${Math.round(balance[k] / balance.total * 100)} %`}</Text>
          </HStack>
        ))}
      </HStack>
    </VStack>
  );
}

export function Rules({ rules }) {
  return (
    <VStack gap={2.5}>
      {rules.map((r, i) => (
        <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'baseline' }}>
          <span style={{ flexShrink: 0, transform: 'translateY(-1px)' }}><Dot kind={r.kind} size={9} /></span><Text>{r.text}</Text>
        </div>
      ))}
    </VStack>
  );
}

const blockStyle = (it, isDragging) => ({
  background: it.state === 'faite' || it.source === 'libre' ? kindColor(it.kind) : `color-mix(in srgb, ${kindColor(it.kind)} 26%, transparent)`,
  color: it.state === 'faite' || it.source === 'libre' ? '#fff' : 'var(--color-text-primary)',
  border: `1.5px solid ${kindColor(it.kind)}`,
  borderRadius: 10,
  padding: '6px 2px',
  fontSize: 11,
  lineHeight: 1.25,
  fontWeight: 600,
  textAlign: 'center',
  cursor: 'pointer',
  opacity: isDragging ? 0.35 : it.state === 'manquee' ? 0.5 : 1,
  overflow: 'hidden',
  whiteSpace: 'nowrap',
  textOverflow: 'clip',
});

const SHORT = { footing: 'Footing', fractionne: 'Fract.', seuil: 'Seuil', cotes: 'Côtes', sortie_longue: 'Longue', competition: 'Course', match: 'Match', entrainement: 'Basket' };
const short = (it) => (it.kind === 'muscu' ? 'Renfo' : it.kind === 'autre' ? (it.title.length > 7 ? `${it.title.slice(0, 6)}.` : it.title) : SHORT[it.subtype] || it.title);

// Frise de 7 jours. Les séances du programme se déplacent en les gardant appuyées puis en glissant.
export function WeekStrip({ days, today, selected, onSelectDay, onOpen, onMove }) {
  const [drag, setDrag] = useState(null); // { item, x, y, over }
  const timer = useRef(null);
  const start = useRef(null);
  const ref = useRef(null);

  const dayAt = (x, y) => {
    const el = document.elementFromPoint(x, y)?.closest?.('[data-day]');
    return el && ref.current?.contains(el) ? el.dataset.day : null;
  };
  // Glisser-déposer robuste sur mobile : appui long, puis on écoute toute la fenêtre
  // (et on bloque le défilement natif) tant que la séance est tenue.
  const dragRef = useRef(null);
  dragRef.current = drag;
  useEffect(() => {
    if (!drag) return undefined;
    const pos = (e) => (e.touches?.[0] || e.changedTouches?.[0] || e);
    const onMoveWin = (e) => {
      const p = pos(e);
      if (e.cancelable) e.preventDefault();
      const cur = dragRef.current;
      if (!cur) return;
      setDrag({ ...cur, x: p.clientX, y: p.clientY, over: dayAt(p.clientX, p.clientY) || cur.over });
    };
    const onEnd = () => {
      const cur = dragRef.current;
      if (cur && cur.over && cur.over !== cur.item.date) { onMove(cur.item, cur.over); navigator.vibrate?.(10); }
      setTimeout(() => setDrag(null), 0);
    };
    window.addEventListener('pointermove', onMoveWin, { passive: false });
    window.addEventListener('touchmove', onMoveWin, { passive: false });
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('touchend', onEnd);
    window.addEventListener('touchcancel', onEnd);
    return () => {
      window.removeEventListener('pointermove', onMoveWin);
      window.removeEventListener('touchmove', onMoveWin);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onEnd);
    };
  }, [drag !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  const down = (e, it) => {
    if (it.source !== 'programme' || it.isRace || !onMove) return;
    start.current = { x: e.clientX, y: e.clientY };
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (!start.current) return;
      navigator.vibrate?.(15);
      setDrag({ item: it, x: start.current.x, y: start.current.y, over: it.date });
    }, 320);
  };
  const move = (e) => {
    if (drag || !start.current) return;
    if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 10) { clearTimeout(timer.current); start.current = null; }
  };
  const up = () => { clearTimeout(timer.current); start.current = null; };

  return (
    <div ref={ref} data-noswipe="" onPointerMove={move} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}
      style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 5, position: 'relative' }}>
      {days.map((d) => {
        const isToday = d.date === today;
        const isOver = drag && drag.over === d.date;
        const isSel = selected === d.date;
        return (
          <div key={d.date} data-day={d.date} onClick={() => !drag && onSelectDay?.(d.date)}
            style={{
              display: 'flex', flexDirection: 'column', gap: 4, minHeight: 150, padding: '6px 3px', borderRadius: 14,
              background: isOver ? 'color-mix(in srgb, var(--color-accent) 22%, transparent)' : isSel ? 'var(--color-background-muted)' : 'color-mix(in srgb, var(--color-background-muted) 55%, transparent)',
              outline: isToday ? '2px solid var(--color-accent)' : 'none', cursor: 'pointer', transition: 'background .15s',
            }}>
            <Text size="3xs" weight="semibold" color={isToday ? 'accent' : 'secondary'} justify="center">{DAYS[d.dow]}</Text>
            <Text size="3xs" color="secondary" justify="center" hasTabularNumbers>{Number(d.date.slice(8))}</Text>
            {d.items.length === 0 && <Text size="3xs" color="secondary" justify="center">Repos</Text>}
            {d.items.map((it) => (
              <div key={it.key} className={`ms-pop ${it.source === 'programme' && onMove ? 'ms-drag' : ''}`} role="button" tabIndex={0}
                aria-label={`${it.title}${it.duration ? `, ${formatDuration(it.duration)}` : ''}${it.state === 'faite' ? ', faite' : ''}`}
                onPointerDown={(e) => down(e, it)}
                onClick={(e) => { e.stopPropagation(); if (!drag) onOpen(it); }}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(it); } }}
                style={blockStyle(it, drag?.item.key === it.key)}>
                {it.isRace ? <Icon icon={Flag} size="xsm" color="inherit" /> : null}
                <div>{short(it)}</div>
                {it.duration > 0 && <div style={{ fontWeight: 500, opacity: 0.85 }}>{it.duration >= 60 ? formatDuration(it.duration).replace(' ', '') : `${it.duration}′`}</div>}
                {it.state === 'faite' && <Icon icon={Check} size="xsm" color="inherit" />}
                {it.source === 'fixe' && it.state !== 'faite' && <Icon icon={Lock} size="xsm" color="inherit" />}
              </div>
            ))}
          </div>
        );
      })}
      {drag && (
        <div style={{ ...blockStyle(drag.item, false), position: 'fixed', left: drag.x - 34, top: drag.y - 22, width: 68, pointerEvents: 'none', zIndex: 50, boxShadow: '0 12px 28px rgba(0,0,0,.35)', transform: 'scale(1.08)' }}>
          {short(drag.item)}
        </div>
      )}
    </div>
  );
}

// Roue de la semaine : un anneau de 7 jours, chaque arc découpé par sport, épaisseur selon la durée.
const NS = 300;
const pol = (r, a) => [NS / 2 + r * Math.cos(a), NS / 2 + r * Math.sin(a)];
function arc(r1, r2, a1, a2) {
  const [p, q] = [pol(r2, a1), pol(r2, a2)];
  const [s, t] = [pol(r1, a2), pol(r1, a1)];
  const l = a2 - a1 > Math.PI ? 1 : 0;
  return `M${p}A${r2},${r2} 0 ${l} 1 ${q}L${s}A${r1},${r1} 0 ${l} 0 ${t}Z`;
}

export function WeekWheel({ days, selected, today, onSelect }) {
  const step = (Math.PI * 2) / 7;
  const sel = days.find((d) => d.date === selected) || days[0];
  const rot = useRef({ a: null, i: 0 });
  // Tourner du doigt autour du centre fait défiler les jours.
  const angleOf = (e, el) => {
    const b = el.getBoundingClientRect();
    return Math.atan2(e.clientY - (b.top + b.height / 2), e.clientX - (b.left + b.width / 2));
  };
  const onDown = (e) => { rot.current = { a: angleOf(e, e.currentTarget), i: days.indexOf(sel) }; };
  const onMove = (e) => {
    if (rot.current.a == null || e.buttons === 0) return;
    let d = angleOf(e, e.currentTarget) - rot.current.a;
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    const shift = Math.round(d / step);
    if (shift) {
      const i = (((rot.current.i + shift) % 7) + 7) % 7;
      if (days[i].date !== selected) { onSelect(days[i].date); navigator.vibrate?.(5); }
    }
  };
  const total = sel.items.reduce((m, it) => m + it.duration, 0);
  return (
    <svg viewBox={`0 0 ${NS} ${NS}`} width="100%" style={{ maxWidth: 320, display: 'block', margin: '0 auto', touchAction: 'none', color: 'var(--color-text-primary)' }}
      role="group" aria-label="Roue de la semaine" data-noswipe="" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => { rot.current.a = null; }}
      onKeyDown={(e) => {
        const i = days.indexOf(sel);
        if (e.key === 'ArrowRight') onSelect(days[(i + 1) % 7].date);
        if (e.key === 'ArrowLeft') onSelect(days[(i + 6) % 7].date);
      }}>
      {days.map((d, i) => {
        const a1 = -Math.PI / 2 + i * step + 0.035;
        const a2 = a1 + step - 0.07;
        const mins = d.items.reduce((m, it) => m + it.duration, 0);
        const outer = 100 + Math.min(46, mins / 2.5);
        const parts = d.items.length ? d.items : [{ kind: null, duration: 1, key: 'rest' }];
        const span = (outer - 76) / parts.length;
        const isSel = d.date === sel.date;
        const [tx, ty] = pol(60, (a1 + a2) / 2);
        return (
          <g key={d.date} role="button" tabIndex={0} aria-label={`${DAYS[d.dow]}${d.items.length ? `, ${d.items.map((x) => x.title).join(', ')}` : ', repos'}`}
            onClick={() => onSelect(d.date)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(d.date); } }} style={{ cursor: 'pointer' }}>
            {parts.map((it, k) => (
              <path key={it.key} d={arc(76 + k * span, 76 + (k + 1) * span - 2, a1, a2)}
                fill={it.kind ? kindColor(it.kind) : 'var(--color-background-muted)'}
                opacity={isSel ? 1 : it.state === 'faite' || !it.kind ? 0.8 : 0.45} data-anim="" style={{ transition: 'opacity .2s' }} />
            ))}
            <text x={tx} y={ty + 4} textAnchor="middle" fontSize="13" fontWeight={isSel ? 800 : 500} fill={d.date === today ? 'var(--color-accent)' : 'currentColor'}>{DAYS[d.dow]}</text>
          </g>
        );
      })}
      <text x="150" y="146" textAnchor="middle" fontSize="22" fontWeight="800" fill="currentColor">{DAYS[sel.dow]} {Number(sel.date.slice(8))}</text>
      <text x="150" y="168" textAnchor="middle" fontSize="13" fill="currentColor" opacity=".65">{sel.items.length ? (total ? formatDuration(total) : `${sel.items.length} séance`) : 'Repos'}</text>
    </svg>
  );
}
