// Cartes plein écran façon stories : toucher à droite pour avancer, à gauche pour revenir, ou glisser.
import { useState, useRef } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { StepList } from './StepList.jsx';

export function Stories({ cards }) {
  const [i, setI] = useState(0);
  const sx = useRef(null);
  const n = cards.length;
  const idx = Math.min(i, n - 1);
  const c = cards[idx];
  if (!c) return null;
  const go = (d) => setI((x) => Math.max(0, Math.min(n - 1, x + d)));
  const onClick = (e) => {
    if (e.target.closest('button, a, input')) return;
    const b = e.currentTarget.getBoundingClientRect();
    go(e.clientX - b.left < b.width / 3 ? -1 : 1);
  };
  return (
    <div data-noswipe="" role="region" aria-roledescription="carrousel" aria-label="Ma journée"
      onPointerDown={(e) => { sx.current = e.clientX; }}
      onPointerUp={(e) => { if (sx.current != null && Math.abs(e.clientX - sx.current) > 40) { go(e.clientX < sx.current ? 1 : -1); sx.current = null; e.preventDefault(); } }}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }}
      tabIndex={0}
      style={{ position: 'relative', borderRadius: 28, overflow: 'hidden', minHeight: 'min(42dvh, 340px)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', color: '#fff', background: c.bg, transition: 'background .45s', boxShadow: '0 18px 40px color-mix(in srgb, var(--color-accent) 25%, transparent)', cursor: 'pointer', outlineOffset: 3 }}
      onClick={onClick}>
      <HStack gap={1} padding={3} style={{ position: 'absolute', inset: '0 0 auto 0', zIndex: 2 }}>
        {cards.map((x, k) => (
          <button key={x.key} type="button" aria-label={`Carte ${k + 1} : ${x.kicker}`} onClick={(e) => { e.stopPropagation(); setI(k); }}
            style={{ flex: 1, height: 18, padding: '7px 0', background: 'none', border: 0, cursor: 'pointer' }}>
            <span style={{ display: 'block', height: 4, borderRadius: 4, background: k <= idx ? '#fff' : 'rgba(255,255,255,.35)', transition: 'background .3s' }} />
          </button>
        ))}
      </HStack>
      {c.art && !c.isOpen && <div aria-hidden="true" style={{ position: 'absolute', top: 24, right: 0, left: 0, display: 'flex', justifyContent: 'center', opacity: 0.95 }}>{c.art}</div>}
      <VStack key={c.key} className="ms-rise" gap={2} padding={5} style={{ position: 'relative', zIndex: 1, paddingTop: c.isOpen ? 44 : 160, background: 'linear-gradient(to top, rgba(0,0,0,.28), transparent)' }}>
        <Text weight="semibold" color="inherit" style={{ opacity: 0.85 }}>{c.kicker}</Text>
        <Text size="4xl" weight="bold" color="inherit" style={{ lineHeight: 1.02 }}>{c.big}</Text>
        {c.text && <Text color="inherit" style={{ opacity: 0.92 }}>{c.text}</Text>}
        {c.isOpen && c.more}
        {c.actions && <HStack gap={2} wrap="wrap" style={{ paddingTop: 6 }}>{c.actions}</HStack>}
      </VStack>
    </div>
  );
}

// Détail d'une séance dans la carte : une ligne par étape, la récup en petit dessous.
export function StorySteps({ intro, steps, notes = [], children }) {
  return (
    <VStack gap={3} className="ms-rise" style={{ paddingBlock: 'var(--spacing-2)' }}>
      <StepList steps={steps} />
      {[intro, ...notes].filter(Boolean).map((n) => <Text key={n} size="sm" color="inherit" style={{ opacity: 0.85 }}>{n}</Text>)}
      {children && <HStack gap={2} wrap="wrap">{children}</HStack>}
    </VStack>
  );
}

// Bouton blanc sur fond coloré, pour les cartes.
export function StoryButton({ label, onClick, isGhost, isPlain, icon: Ic, isOpen }) {
  return (
    <button type="button" aria-expanded={isOpen} onClick={(e) => { e.stopPropagation(); onClick(); }}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minHeight: 44, padding: isPlain ? '0 6px' : '0 16px', borderRadius: 14, border: isGhost ? '1.5px solid rgba(255,255,255,.7)' : 0, background: isGhost || isPlain ? 'transparent' : '#fff', color: isGhost || isPlain ? '#fff' : '#111', font: 'inherit', fontWeight: 700, cursor: 'pointer' }}>
      {label}
      {Ic && <Ic size={18} aria-hidden="true" style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />}
    </button>
  );
}
