// Carte de partage au format story (1080 × 1920) : ta photo de fond, tes chiffres de la semaine, le mélange des sports.
import { useEffect, useRef, useState } from 'react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { KIND_LABELS, KIND_ORDER } from '../lib/hybrid.js';

const W = 1080;
const H = 1920;
const FALLBACK = { course: '#3d7bff', muscu: '#a86bff', basket: '#ff8a3d', autre: '#22b8a6' };

function cssColor(kind) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--color-data-categorical-${{ course: 'blue', muscu: 'purple', basket: 'orange', autre: 'teal' }[kind]}`).trim();
  return v || FALLBACK[kind];
}
const loadImage = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

async function draw(canvas, { image, title, kicker, big, lines, balance }) {
  const c = canvas.getContext('2d');
  canvas.width = W;
  canvas.height = H;
  const img = image ? await loadImage(image) : null;
  if (img) {
    const s = Math.max(W / img.width, H / img.height);
    c.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
  } else {
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#3d7bff'); g.addColorStop(0.6, '#a86bff'); g.addColorStop(1, '#ff8a3d');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  const shade = c.createLinearGradient(0, H * 0.35, 0, H);
  shade.addColorStop(0, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,.82)');
  c.fillStyle = shade; c.fillRect(0, 0, W, H);

  c.fillStyle = '#fff';
  c.font = '700 44px Figtree, system-ui, sans-serif';
  c.fillText('MonSport', 80, 130);
  let y = H - 400 - lines.length * 66 - 220;
  c.font = '600 46px Figtree, system-ui, sans-serif';
  c.globalAlpha = 0.85; c.fillText(kicker, 80, y); c.globalAlpha = 1;
  y += 130;
  c.font = '800 128px Figtree, system-ui, sans-serif';
  c.fillText(big, 80, y);
  y += 90;
  c.font = '500 50px Figtree, system-ui, sans-serif';
  for (const l of lines) { c.fillText(l, 80, y); y += 66; }
  // Barre d'équilibre des sports.
  y += 20;
  const kinds = KIND_ORDER.filter((k) => balance[k] > 0);
  let x = 80;
  const bw = W - 160;
  for (const k of kinds) {
    const w = (balance[k] / balance.total) * bw - 8;
    c.fillStyle = cssColor(k);
    c.beginPath(); c.roundRect(x, y, Math.max(8, w), 26, 13); c.fill();
    x += w + 8;
  }
  y += 76;
  x = 80;
  c.font = '600 38px Figtree, system-ui, sans-serif';
  for (const k of kinds) {
    c.fillStyle = cssColor(k);
    c.beginPath(); c.arc(x + 12, y - 12, 12, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff';
    const t = `${KIND_LABELS[k]} ${Math.round((balance[k] / balance.total) * 100)} %`;
    c.fillText(t, x + 34, y);
    x += 34 + c.measureText(t).width + 40;
  }
  c.font = '500 34px Figtree, system-ui, sans-serif';
  c.globalAlpha = 0.7; c.fillText(title, 80, H - 90); c.globalAlpha = 1;
}

export function ShareCard({ data, onClose }) {
  const ref = useRef(null);
  const [url, setUrl] = useState(null);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    let off = false;
    (async () => {
      await document.fonts?.ready;
      await draw(ref.current, data);
      if (!off) setUrl(ref.current.toDataURL('image/jpeg', 0.9));
    })();
    return () => { off = true; };
  }, [data]);

  const share = async () => {
    const blob = await new Promise((ok) => ref.current.toBlob(ok, 'image/jpeg', 0.92));
    const file = new File([blob], 'monsport-semaine.jpg', { type: 'image/jpeg' });
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Ma semaine' }); return; }
    } catch (e) { if (e?.name === 'AbortError') return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'monsport-semaine.jpg';
    document.body.appendChild(a); a.click(); a.remove();
    setMsg('Image enregistrée dans tes téléchargements.');
  };

  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width="min(28rem, 100vw)" maxHeight="94dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title="Partager ma semaine" subtitle="Format story, avec ton fond d'écran" />
      <VStack gap={3} padding={4}>
        <canvas ref={ref} style={{ display: 'none' }} />
        {url
          ? <img src={url} alt="Aperçu de la carte de partage" style={{ width: '100%', maxHeight: '58dvh', objectFit: 'contain', borderRadius: 18 }} />
          : <Text color="secondary">Préparation de l'image…</Text>}
        {msg && <Text type="supporting" color="secondary">{msg}</Text>}
        <HStack gap={2} hAlign="end">
          <Button label="Fermer" variant="ghost" onClick={onClose} />
          <Button label="Partager l'image" variant="primary" isDisabled={!url} onClick={share} />
        </HStack>
      </VStack>
    </Dialog>
  );
}
