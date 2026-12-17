// Studio story : ta séance, ta semaine, un record, l'avant-course ou ton mois en image 1080 × 1920,
// dans 4 styles (Photo, Néon, Minimal, Dossard). Prête pour Instagram.
import { useEffect, useRef, useState } from 'react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { KIND_LABELS, KIND_ORDER } from '../lib/hybrid.js';
import { project } from '../lib/gear.js';
import { Chips } from './Chips.jsx';

const W = 1080;
const H = 1920;
const FALLBACK = { course: '#3d7bff', muscu: '#a86bff', basket: '#ff8a3d', autre: '#22b8a6' };
export const STORY_KINDS = { seance: 'Séance', semaine: 'Semaine', record: 'Record', course: 'Avant la course', mois: 'Mon mois' };
export const STORY_STYLES = { photo: 'Photo', neon: 'Néon', mini: 'Minimal', bib: 'Dossard' };

function cssColor(kind) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--color-data-categorical-${{ course: 'blue', muscu: 'purple', basket: 'orange', autre: 'teal' }[kind]}`).trim();
  return v || FALLBACK[kind];
}
const loadImage = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const FONT = 'Figtree, system-ui, sans-serif';

function fit(c, text, weight, max, width) {
  let size = max;
  do { c.font = `${weight} ${size}px ${FONT}`; size -= 4; } while (c.measureText(text).width > width && size > 40);
}

function background(c, style, img) {
  if (style === 'neon') { c.fillStyle = '#07080d'; c.fillRect(0, 0, W, H); return; }
  if (style === 'mini') { c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, W, H); return; }
  if (style === 'bib') {
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#ff5d8f'); g.addColorStop(1, '#ff8a3d');
    c.fillStyle = g; c.fillRect(0, 0, W, H); return;
  }
  if (img) {
    const s = Math.max(W / img.width, H / img.height);
    c.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
  } else {
    const g = c.createRadialGradient(W * 0.7, H * 0.18, 40, W * 0.6, H * 0.4, H);
    g.addColorStop(0, '#ffb36b'); g.addColorStop(0.3, '#e8664a'); g.addColorStop(0.65, '#5b2a6e'); g.addColorStop(1, '#1a1230');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  const shade = c.createLinearGradient(0, H * 0.3, 0, H);
  shade.addColorStop(0, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,.85)');
  c.fillStyle = shade; c.fillRect(0, 0, W, H);
}

function drawArt(c, d, style, ink, accent) {
  const top = 260, bottom = 1060, left = 90, right = W - 90;
  if (style === 'bib' || d.bib) {
    const bw = right - left, bh = 560, y = 380;
    c.save();
    c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 40; c.shadowOffsetY = 16;
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(left, y, bw, bh, 36); c.fill();
    c.restore();
    c.fillStyle = '#ff8a3d55';
    for (const x of [left + 40, right - 40]) { c.beginPath(); c.arc(x, y + 40, 14, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#ff5d8f'; c.textAlign = 'center';
    fit(c, (d.race || d.kicker || '').toUpperCase(), 800, 44, bw - 140); c.fillText((d.race || d.kicker || '').toUpperCase(), W / 2, y + 110);
    c.fillStyle = '#111';
    fit(c, String(d.bibNumber || d.big), 800, 300, bw - 100); c.fillText(String(d.bibNumber || d.big), W / 2, y + 390);
    c.fillStyle = '#555'; c.font = `600 40px ${FONT}`; c.fillText(`${d.name || 'GOAT Training'}`, W / 2, y + 480);
    c.textAlign = 'left';
    return;
  }
  if (d.trace?.length > 1) {
    const [p] = project([d.trace], right - left, bottom - top, 30);
    c.save(); c.translate(left, top);
    c.lineWidth = 16; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = accent;
    if (style === 'neon') { c.shadowColor = accent; c.shadowBlur = 30; }
    c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    c.shadowBlur = 0; c.fillStyle = ink; c.beginPath(); c.arc(p[0][0], p[0][1], 20, 0, Math.PI * 2); c.fill();
    c.restore();
    return;
  }
  if (d.bars?.length) {
    const n = d.bars.length, gap = 26, bw = (right - left - gap * (n - 1)) / n;
    const max = Math.max(1, ...d.bars.map((b) => b.total));
    d.bars.forEach((b, i) => {
      const x = left + i * (bw + gap);
      const hTot = Math.max(16, (b.total / max) * 600);
      let y = bottom - 60;
      if (!b.parts.length) { c.fillStyle = style === 'mini' ? '#00000014' : '#ffffff22'; c.beginPath(); c.roundRect(x, y - 16, bw, 16, 8); c.fill(); }
      b.parts.forEach((part) => {
        const h = (part.v / (b.total || 1)) * hTot;
        c.fillStyle = cssColor(part.kind); c.beginPath(); c.roundRect(x, y - h, bw, h, 12); c.fill();
        y -= h + 4;
      });
      c.fillStyle = ink; c.globalAlpha = 0.7; c.font = `600 34px ${FONT}`; c.textAlign = 'center';
      c.fillText(b.label, x + bw / 2, bottom); c.textAlign = 'left'; c.globalAlpha = 1;
    });
    return;
  }
  if (d.medal) {
    const cx = W / 2, cy = 700, r = 210;
    c.fillStyle = '#3d7bff'; c.beginPath(); c.moveTo(cx - 110, 330); c.lineTo(cx, 330); c.lineTo(cx, 560); c.lineTo(cx - 55, 520); c.lineTo(cx - 110, 560); c.fill();
    c.fillStyle = '#ff5d8f'; c.beginPath(); c.moveTo(cx, 330); c.lineTo(cx + 110, 330); c.lineTo(cx + 110, 560); c.lineTo(cx + 55, 520); c.lineTo(cx, 560); c.fill();
    const g = c.createRadialGradient(cx - 70, cy - 70, 20, cx, cy, r);
    g.addColorStop(0, '#fff6c9'); g.addColorStop(0.45, '#f2c14e'); g.addColorStop(1, '#b9831d');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#6b4a0a'; c.textAlign = 'center'; fit(c, d.medal, 800, 120, r * 1.5); c.fillText(d.medal, cx, cy + 40); c.textAlign = 'left';
  }
}

async function draw(canvas, d, style, image) {
  const c = canvas.getContext('2d');
  canvas.width = W;
  canvas.height = H;
  const img = style === 'photo' && image ? await loadImage(image) : null;
  background(c, style, img);
  const ink = style === 'mini' ? '#15161a' : '#fff';
  const accent = style === 'neon' ? '#c6ff3d' : style === 'mini' ? '#3d7bff' : '#fff';

  c.fillStyle = ink; c.font = `800 46px ${FONT}`; c.fillText('GOAT Training', 90, 150);
  drawArt(c, d, style, ink, accent);

  let y = H - 640;
  c.fillStyle = ink; c.globalAlpha = 0.85; c.font = `600 46px ${FONT}`; c.fillText(d.kicker || '', 90, y); c.globalAlpha = 1;
  y += 170;
  c.fillStyle = style === 'neon' ? accent : ink;
  if (style === 'neon') { c.shadowColor = accent; c.shadowBlur = 40; }
  fit(c, d.big, 800, 170, W - 180); c.fillText(d.big, 90, y);
  c.shadowBlur = 0;
  y += 120;
  const stats = (d.stats || []).slice(0, 3);
  const colW = (W - 180) / Math.max(1, stats.length);
  stats.forEach(([v, l], i) => {
    c.fillStyle = ink; c.font = `800 64px ${FONT}`; c.fillText(String(v), 90 + i * colW, y);
    c.globalAlpha = 0.75; c.font = `500 34px ${FONT}`; c.fillText(l, 90 + i * colW, y + 50); c.globalAlpha = 1;
  });
  y += 130;
  if (d.balance?.total) {
    const kinds = KIND_ORDER.filter((k) => d.balance[k] > 0);
    let x = 90;
    for (const k of kinds) {
      const w = (d.balance[k] / d.balance.total) * (W - 180) - 8;
      c.fillStyle = cssColor(k); c.beginPath(); c.roundRect(x, y, Math.max(8, w), 24, 12); c.fill();
      if (style === 'bib') { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 4; c.stroke(); }
      x += w + 8;
    }
    y += 70; x = 90;
    c.font = `600 34px ${FONT}`;
    for (const k of kinds) {
      const t = `${KIND_LABELS[k]} ${Math.round((d.balance[k] / d.balance.total) * 100)} %`;
      c.fillStyle = cssColor(k); c.beginPath(); c.arc(x + 11, y - 11, 11, 0, Math.PI * 2); c.fill();
      if (style === 'bib') { c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); }
      c.fillStyle = ink; c.fillText(t, x + 30, y);
      x += 30 + c.measureText(t).width + 36;
    }
  }
  c.fillStyle = ink; c.globalAlpha = 0.65; c.font = `500 34px ${FONT}`;
  c.fillText(d.name ? `par ${d.name} · Fait avec GOAT Training` : 'Fait avec GOAT Training', 90, H - 90); c.globalAlpha = 1;
}

export function ShareCard({ contents, initial, image, onClose }) {
  const kinds = Object.keys(STORY_KINDS).filter((k) => contents?.[k]);
  const [kind, setKind] = useState(initial && contents?.[initial] ? initial : kinds[0]);
  const [style, setStyle] = useState(initial === 'course' ? 'bib' : 'photo');
  const ref = useRef(null);
  const [url, setUrl] = useState(null);
  const [msg, setMsg] = useState('');
  const data = contents?.[kind];
  useEffect(() => {
    let off = false;
    setUrl(null);
    (async () => {
      await document.fonts?.ready;
      if (!data || !ref.current) return;
      await draw(ref.current, data, style, image);
      if (!off) setUrl(ref.current.toDataURL('image/jpeg', 0.9));
    })();
    return () => { off = true; };
  }, [data, style, image]);

  const share = async () => {
    setMsg('');
    const blob = await new Promise((ok) => ref.current.toBlob(ok, 'image/jpeg', 0.92));
    const file = new File([blob], `monsport-${kind}.jpg`, { type: 'image/jpeg' });
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: STORY_KINDS[kind] }); return; }
    } catch (e) { if (e?.name === 'AbortError') return; }
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `monsport-${kind}.jpg`;
      document.body.appendChild(a); a.click(); a.remove();
      setMsg('Si rien ne se télécharge, garde le doigt appuyé sur l\'image puis « Enregistrer ».');
    } catch {
      setMsg('Garde le doigt appuyé sur l\'image puis « Enregistrer ».');
    }
  };

  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width="min(30rem, 100vw)" maxHeight="96dvh">
      <DialogHeader onOpenChange={(o) => !o && onClose()} title="Créer ma story" subtitle="Format Instagram 1080 × 1920" />
      <VStack gap={3} padding={4}>
        {kinds.length > 1 && <Chips value={kind} onChange={(v) => v && setKind(v)} options={kinds.map((k) => ({ value: k, label: STORY_KINDS[k] }))} />}
        <Chips value={style} onChange={(v) => v && setStyle(v)} options={Object.entries(STORY_STYLES).map(([value, label]) => ({ value, label }))} />
        <canvas ref={ref} style={{ display: 'none' }} />
        {url
          ? <img className="ms-fade" src={url} alt={`Aperçu de la story : ${STORY_KINDS[kind]}`} style={{ width: '100%', maxHeight: '52dvh', objectFit: 'contain', borderRadius: 18 }} />
          : <div style={{ height: '40dvh', display: 'grid', placeItems: 'center' }}><Text color="secondary">Préparation de l'image…</Text></div>}
        <Text type="supporting" color="secondary">{msg || 'Astuce : garde le doigt appuyé sur l\'image pour l\'enregistrer dans tes photos.'}</Text>
        <HStack gap={2} hAlign="end">
          <Button label="Fermer" variant="ghost" onClick={onClose} />
          <Button label="Partager l'image" variant="primary" isDisabled={!url} onClick={share} />
        </HStack>
      </VStack>
    </Dialog>
  );
}
