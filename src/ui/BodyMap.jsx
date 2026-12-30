// Où as-tu mal ? On touche un muscle : son nom s'affiche, puis on note gêne ou douleur, pour lui seul ou tout son groupe.
// « Je ne sais pas » : on part de l'endroit et du geste qui fait mal, l'appli propose des pistes.
import { useEffect, useRef, useState } from 'react';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { ChevronLeft, CircleHelp } from 'lucide-react';
import { Chips } from './Chips.jsx';
import { SPOTS, MGROUPS, REGIONS, MOVES, FLAGS, groupMembers, viewOf, partOf, spotNames, movesFor, findSpots } from '../lib/muscles.js';

const COLORS = { legere: '#ff9f43', forte: '#ff4d5e' };
const LEVELS = { legere: 'Gêne', forte: 'Douleur forte' };
const BOX = { jambes: [-76, 194, 152, 304], haut: [-92, 6, 184, 222] };

// Silhouette d'une moitié de corps ; l'autre est son miroir.
const HALF = [
  'M0 60L9 62L10 76C22 84 40 86 46 92C46 104 42 118 40 130C38 146 32 158 31 172C31 186 38 196 41 212L0 224Z',
  'M44 90C56 92 60 104 60 118C64 134 66 146 68 160C74 176 78 196 80 214C84 226 86 238 80 242C73 240 72 228 70 216C64 200 58 184 56 166C52 150 48 136 45 120Z',
  'M0 212L41 210C45 226 46 246 45 268C44 296 40 314 38 332C38 346 40 360 40 380C39 402 34 424 28 448L28 464C33 474 34 484 32 492L10 492C9 482 12 472 14 464C13 446 9 424 7 398C5 378 8 362 9 346C9 324 4 292 1 262Z',
];

function Shape({ s, ...rest }) {
  return s.d ? <path d={s.d} {...rest} /> : <ellipse cx={s.e[0]} cy={s.e[1]} rx={s.e[2]} ry={s.e[3]} {...rest} />;
}

function Figure({ view, part, spots, sel, onPick }) {
  const list = Object.entries(SPOTS).filter(([id, s]) => s[view] && partOf(id) === part)
    .sort(([, a], [, b]) => Number(Boolean(a.isDeep || a.isJoint)) - Number(Boolean(b.isDeep || b.isJoint)));
  const wide = part === 'jambes' ? 1.3 : 1;
  return (
    <svg viewBox={BOX[part].join(' ')} role="group" aria-label={`Muscles, ${view === 'front' ? 'de face' : 'de dos'}`}
      style={{ display: 'block', width: '100%', maxHeight: '58vh', margin: '0 auto', color: 'var(--color-text-primary)', touchAction: 'manipulation' }}>
      {part === 'haut' && <ellipse cx="0" cy="36" rx="18" ry="23" fill="currentColor" opacity=".16" />}
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side * wide} 1)`}>
          <g fill="currentColor" opacity=".13">{HALF.filter((_, i) => i !== 1 || part === 'haut').map((d) => <path key={d} d={d} />)}</g>
          {list.map(([id, s]) => {
            const v = spots[id];
            const on = sel.includes(id);
            return (
              <g key={id} role="button" tabIndex={side === 1 ? 0 : -1} aria-hidden={side === 1 ? undefined : true} aria-pressed={on} aria-label={`${s.name}${v ? ` : ${LEVELS[v]}` : ''}`}
                onClick={() => onPick(id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(id); } }} style={{ cursor: 'pointer', outlineOffset: 2 }}>
                <Shape s={s[view]} fill="transparent" stroke="transparent" strokeWidth="5" />
                <Shape s={s[view]} fill={COLORS[v] || (on ? 'var(--color-accent)' : 'currentColor')} fillOpacity={v || on ? 0.95 : s.isJoint || s.isDeep ? 0.42 : 0.26}
                  stroke={on ? 'var(--color-text-primary)' : 'var(--color-background-surface, transparent)'} strokeWidth={on ? 1.8 : 0.9} vectorEffect="non-scaling-stroke" />
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

function Finder({ onChoose, onBack }) {
  const [region, setRegion] = useState(null);
  const [moves, setMoves] = useState([]);
  const res = region ? findSpots(region, moves) : null;
  return (
    <VStack gap={4} className="ms-rise">
      <HStack><Button label="Retour au corps" size="sm" variant="ghost" icon={<Icon icon={ChevronLeft} />} onClick={onBack} /></HStack>
      <Chips label="C'est où, en gros ?" value={region} onChange={(v) => { setRegion(v); setMoves([]); }} options={Object.entries(REGIONS).map(([value, label]) => ({ value, label }))} />
      {region && <Chips isMulti label="Quand est-ce que ça fait mal ?" value={moves} onChange={setMoves} options={movesFor(region).map((m) => ({ value: m, label: MOVES[m], color: FLAGS.includes(m) ? COLORS.forte : undefined }))} />}
      {res?.isFlagged && (
        <VStack gap={1} padding={3} style={{ borderRadius: 'var(--radius-element)', background: `color-mix(in srgb, ${COLORS.forte} 14%, transparent)` }}>
          <Text weight="semibold">À montrer à un médecin</Text>
          <Text size="sm">Ce que tu décris mérite un avis avant de courir ou de faire du renfo. Va aux urgences si tu ne peux pas poser le pied, ou si le mollet est gonflé, chaud et rouge.</Text>
        </VStack>
      )}
      {res?.list.length > 0 && (
        <VStack gap={3}>
          <Text weight="semibold">Ça pourrait être</Text>
          {res.list.map(({ id, matched }, i) => (
            <VStack key={id} gap={2} padding={3} style={{ borderRadius: 'var(--radius-element)', background: 'var(--color-background-muted)' }}>
              <VStack gap={0}>
                <Text weight="semibold">{SPOTS[id].name}</Text>
                <Text size="sm" color="secondary">{`${i === 0 ? 'Première piste' : 'Possible aussi'} · ${matched.map((m) => MOVES[m].toLowerCase()).join(', ')}`}</Text>
              </VStack>
              <Text size="sm">{SPOTS[id].where}</Text>
              <Text size="sm">{`Pour vérifier : ${SPOTS[id].test}`}</Text>
              <HStack><Button label="C'est là" size="sm" variant="secondary" onClick={() => onChoose(id)} /></HStack>
            </VStack>
          ))}
          <Text size="sm" color="secondary">Ce sont des pistes, pas un diagnostic. Arrête un test dès qu'il fait vraiment mal.</Text>
        </VStack>
      )}
      {region && moves.length === 0 && <Text size="sm" color="secondary">Choisis un ou plusieurs gestes.</Text>}
    </VStack>
  );
}

/** value : { muscle: 'legere' | 'forte' } ; hasOther : douleurs du jour notées avec l'ancienne carte. */
export function BodyMap({ value = {}, onChange, hasOther = false }) {
  const [view, setView] = useState('front');
  const [part, setPart] = useState('jambes');
  const [id, setId] = useState(null);
  const [isGroup, setIsGroup] = useState(false);
  const [isFinding, setIsFinding] = useState(false);
  const card = useRef(null);
  // Le nom du muscle touché doit toujours être visible, même quand le bonhomme remplit l'écran.
  useEffect(() => { if (id) card.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [id, isFinding]);
  const m = id && SPOTS[id];
  const members = m ? groupMembers(m.group) : [];
  const sel = m ? (isGroup ? members : [id]) : [];
  const names = spotNames(Object.keys(value));
  const pick = (x, isJump = false) => {
    setId(x); setIsGroup(false);
    if (isJump) { if (viewOf(x)) setView(viewOf(x)); setPart(partOf(x)); setIsFinding(false); }
    navigator.vibrate?.(8);
  };
  const current = sel.length && sel.every((x) => value[x] === value[sel[0]]) ? value[sel[0]] || null : null;
  const rate = (v) => {
    const n = { ...value };
    for (const x of sel) { if (v) n[x] = v; else delete n[x]; }
    onChange(n);
  };
  if (isFinding) return <Finder onChoose={(x) => pick(x, true)} onBack={() => setIsFinding(false)} />;
  return (
    <VStack gap={3}>
      <SegmentedControl label="Partie du corps" value={part} onChange={(v) => { setPart(v); setId(null); }} layout="fill" size="sm">
        <SegmentedControlItem value="jambes" label="Jambes" />
        <SegmentedControlItem value="haut" label="Haut du corps" />
      </SegmentedControl>
      <SegmentedControl label="Côté du corps" value={view} onChange={(v) => { setView(v); setId(null); }} layout="fill" size="sm">
        <SegmentedControlItem value="front" label="Devant" />
        <SegmentedControlItem value="back" label="Derrière" />
      </SegmentedControl>
      <Figure view={view} part={part} spots={value} sel={sel} onPick={pick} />
      {m ? (
        <VStack ref={card} gap={3} padding={3} aria-live="polite" style={{ scrollMarginBottom: '7.5rem', borderRadius: 'var(--radius-element)', background: 'var(--color-background-muted)' }}>
          <VStack gap={0}>
            <Text weight="bold" size="lg">{isGroup ? `${MGROUPS[m.group]} (tout)` : m.name}</Text>
            <Text size="sm" color="secondary">{isGroup ? members.map((x) => SPOTS[x].name).join(', ') : m.where}</Text>
          </VStack>
          <Chips value={current} onChange={rate} options={Object.entries(LEVELS).map(([v, label]) => ({ value: v, label, color: COLORS[v] }))} />
          {members.length > 1 && (
            <HStack gap={2} wrap="wrap">
              <Button label={isGroup ? `Seulement : ${m.name}` : `Tout le groupe : ${MGROUPS[m.group]}`} size="sm" variant="ghost" onClick={() => setIsGroup(!isGroup)} />
            </HStack>
          )}
        </VStack>
      ) : <Text justify="center" color="secondary">Touche un muscle pour voir son nom.</Text>}
      <HStack hAlign="center"><Button label="Je ne sais pas quel muscle" variant="secondary" icon={<Icon icon={CircleHelp} />} onClick={() => setIsFinding(true)} /></HStack>
      {(names.length > 0 || hasOther) && (
        <HStack gap={2} vAlign="center" hAlign="between">
          <Text size="sm" style={{ flex: 1 }}>{names.length ? `Noté aujourd'hui : ${names.join(', ')}` : 'Une douleur est déjà notée aujourd\'hui.'}</Text>
          <Button label="Tout effacer" size="sm" variant="ghost" onClick={() => { onChange({}); setId(null); }} />
        </HStack>
      )}
    </VStack>
  );
}
