// Célébration « semaine bouclée » : drapeau à damier, confettis aux couleurs des sports.
import { useEffect } from 'react';
import { Text } from '@astryxdesign/core/Text';

const COLORS = ['#3d7bff', '#a86bff', '#ff8a3d', '#22b8a6', '#ffffff'];

export function FinishLine({ title = 'Semaine bouclée !', text, onClose }) {
  useEffect(() => {
    navigator.vibrate?.([80, 60, 80, 60, 200]);
    const id = setTimeout(onClose, 4200);
    return () => clearTimeout(id);
  }, [onClose]);
  const bits = Array.from({ length: 60 }, (_, i) => i);
  return (
    <div className="ms-fade" role="status" onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 90, display: 'grid', placeItems: 'center', background: 'rgba(0,0,0,.55)', backdropFilter: 'blur(4px)', overflow: 'hidden', cursor: 'pointer' }}>
      {bits.map((i) => (
        <span key={i} data-anim="" style={{
          position: 'absolute', top: 0, left: `${(i * 37) % 100}%`, width: 8 + (i % 3) * 3, height: 12 + (i % 4) * 3, borderRadius: 2,
          background: COLORS[i % COLORS.length], animation: `ms-confetti ${2.2 + (i % 5) * 0.4}s ${(i % 10) * 0.12}s linear both`,
        }} />
      ))}
      <div className="ms-pop" style={{ textAlign: 'center', color: '#fff', padding: 24 }}>
        <svg width="120" height="120" viewBox="0 0 120 120" aria-hidden="true" data-anim="" style={{ animation: 'ms-flag 1s ease-in-out infinite', transformOrigin: '20px 110px' }}>
          <rect x="16" y="10" width="6" height="104" rx="3" fill="#fff" />
          {Array.from({ length: 4 }, (_, r) => Array.from({ length: 5 }, (_, c) => (
            <rect key={`${r}-${c}`} x={22 + c * 16} y={12 + r * 14} width="16" height="14" fill={(r + c) % 2 ? '#111' : '#fff'} />
          )))}
        </svg>
        <Text size="4xl" weight="bold" color="inherit">{title}</Text>
        {text && <Text color="inherit" style={{ opacity: 0.9 }}>{text}</Text>}
      </div>
    </div>
  );
}
