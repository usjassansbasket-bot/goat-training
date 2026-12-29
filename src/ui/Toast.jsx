// Bandeau « … · Annuler » pendant 5 secondes après chaque action.
import { useEffect, useState } from 'react';

const subs = new Set();
let seq = 0;

/** showToast({ text, undo }) : undo est une fonction (facultative) qui défait l'action. */
export function showToast(t) {
  const item = { id: ++seq, ...t };
  subs.forEach((f) => f(item));
}

export function ToastHost() {
  const [t, setT] = useState(null);
  useEffect(() => {
    const f = (item) => setT(item);
    subs.add(f);
    return () => subs.delete(f);
  }, []);
  useEffect(() => {
    if (!t) return undefined;
    const id = setTimeout(() => setT((cur) => (cur?.id === t.id ? null : cur)), t.ms || 5000);
    return () => clearTimeout(id);
  }, [t]);
  if (!t) return null;
  return (
    <div key={t.id} role="status" aria-live="polite"
      style={{ position: 'fixed', width: 'max-content', left: '50%', bottom: 'calc(100px + env(safe-area-inset-bottom))', zIndex: 1000, transform: 'translateX(-50%)', animation: 'ms-toast .25s ease-out both',
        display: 'flex', alignItems: 'center', gap: 6, maxWidth: 'calc(100vw - 32px)', padding: '6px 6px 6px 16px', borderRadius: 16,
        background: '#1c2030', color: '#fff', boxShadow: '0 12px 30px rgba(0,0,0,.4)', fontWeight: 600, fontSize: 15 }}>
      <span style={{ flex: 1, minWidth: 0 }}>{t.text}</span>
      {t.undo && (
        <button type="button" onClick={async () => { setT(null); await t.undo(); }}
          style={{ minHeight: 40, padding: '0 14px', borderRadius: 12, border: 0, background: 'rgba(255,255,255,.14)', color: '#9fc0ff', font: 'inherit', fontWeight: 700, cursor: 'pointer' }}>
          Annuler
        </button>
      )}
      {!t.undo && <span style={{ width: 10 }} />}
    </div>
  );
}
