// Bouton + qui s'ouvre en éventail. Une entrée avec `children` ouvre un second éventail (ex. Séance faite → les sports).
import { useState } from 'react';
import { Icon } from '@astryxdesign/core/Icon';
import { Plus, ChevronLeft } from 'lucide-react';

export function FabMenu({ actions }) {
  const [open, setOpenRaw] = useState(false);
  const [sub, setSub] = useState(null);
  const setOpen = (v) => { setOpenRaw(v); if (!v) setSub(null); };
  const list = sub ? [...sub.children, { label: 'Retour', icon: ChevronLeft, color: '#5b6478', back: true }] : actions;
  return (
    <>
      {open && <div className="ms-fade" onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 30, background: 'rgba(0,0,0,.45)', backdropFilter: 'blur(3px)' }} />}
      <div style={{ position: 'fixed', right: 18, bottom: 'calc(96px + env(safe-area-inset-bottom))', zIndex: 31, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10 }}>
        {open && sub && <div className="ms-pop" style={{ color: '#fff', fontWeight: 700, fontSize: 15, padding: '0 8px', textShadow: '0 1px 6px rgba(0,0,0,.5)' }}>{sub.label}</div>}
        {open && list.map((a, i) => (
          <button key={`${sub?.label || ''}-${a.label}`} type="button" className="ms-pop"
            onClick={() => { if (a.back) return setSub(null); if (a.children) return setSub(a); setOpen(false); return a.onClick(); }}
            style={{ animationDelay: `${(list.length - i) * 35}ms`, display: 'flex', alignItems: 'center', gap: 10, minHeight: 48, padding: '6px 8px 6px 16px', borderRadius: 99, border: 0, background: 'var(--color-background-surface)', color: 'var(--color-text-primary)', font: 'inherit', fontWeight: 600, boxShadow: '0 8px 24px rgba(0,0,0,.3)', cursor: 'pointer' }}>
            {a.label}
            <span style={{ width: 36, height: 36, borderRadius: 36, display: 'grid', placeItems: 'center', background: a.color, color: '#fff' }}><Icon icon={a.icon} size="sm" color="inherit" /></span>
          </button>
        ))}
        <button type="button" aria-label={open ? 'Fermer' : 'Noter quelque chose'} aria-expanded={open} onClick={() => setOpen(!open)}
          style={{ width: 60, height: 60, borderRadius: 60, border: 0, background: 'var(--color-accent)', color: 'var(--color-on-accent)', display: 'grid', placeItems: 'center', boxShadow: '0 12px 30px color-mix(in srgb, var(--color-accent) 45%, transparent)', cursor: 'pointer', transition: 'transform .2s', transform: open ? 'rotate(45deg)' : 'none' }}>
          <Icon icon={Plus} size="lg" color="inherit" />
        </button>
      </div>
    </>
  );
}
