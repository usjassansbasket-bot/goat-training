// Studio story : ta séance, ta semaine, un record, l'avant-course ou ton mois en image 1080 × 1920.
// Une seule direction artistique (fond noir, bandeau orange, traits fins) et plusieurs mises en page.
import { useEffect, useRef, useState } from 'react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { ImagePlus } from 'lucide-react';
import { KIND_LABELS, KIND_ORDER } from '../lib/hybrid.js';
import { project } from '../lib/gear.js';
import { Chips } from './Chips.jsx';

const W = 1080;
const H = 1920;
const L = 72;
const R = W - 72;
const FONT = 'Figtree, system-ui, sans-serif';
const INK = '#fff';
const GREY = '#a3a3a8';
const LINE = 'rgba(255,255,255,.22)';
const ORANGE = ['#e8590c', '#ffa94d'];
const KIND_COLOR = { course: '#ff8a2a', muscu: '#9a72ff', basket: '#22c55e', autre: '#3b9ae8' };
export const STORY_KINDS = { seance: 'Séance', semaine: 'Semaine', record: 'Record', course: 'Avant la course', mois: 'Mon mois' };

const loadImage = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const font = (c, weight, size) => { c.font = `${weight} ${size}px ${FONT}`; };

// Mises en page possibles pour ce contenu.
export function storyLayouts(d) {
  return [
    { value: 'cercles', label: 'Cercles' },
    { value: 'relief', label: 'Relief' },
    ...(d?.trace ? [{ value: 'trace', label: 'Parcours' }] : []),
    ...(d?.bars ? [{ value: 'barres', label: 'Jour par jour' }] : []),
    { value: 'photo', label: 'Ma photo' },
  ];
}

// ---------- Éléments communs ----------

function wrap(c, text, width, max = 2) {
  const words = String(text).split(' ');
  const lines = [''];
  for (const w of words) {
    const cur = lines[lines.length - 1];
    if (!cur || c.measureText(`${cur} ${w}`).width <= width) lines[lines.length - 1] = cur ? `${cur} ${w}` : w;
    else lines.push(w);
  }
  const out = lines.slice(0, max);
  if (lines.length > max) out[max - 1] += '…';
  return out.map((l) => { let s = l; while (s.length > 2 && c.measureText(s).width > width) s = `${s.slice(0, -2)}…`; return s; });
}

const RUN = 'M13.49 5.48c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm-3.6 13.9l1-4.4 2.1 2v6h2v-7.5l-2.1-2 .6-3c1.3 1.5 3.3 2.5 5.5 2.5v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1l-5.2 2.2v4.7h2v-3.4l1.8-.7-1.6 8.1-4.9-1-.4 2 7 1.4z';
function drawIcon(c, kind, x, y, size) {
  c.save(); c.translate(x, y); c.scale(size / 24, size / 24);
  c.fillStyle = INK; c.strokeStyle = INK; c.lineWidth = 2; c.lineCap = 'round';
  const p = (path) => c.stroke(new Path2D(path));
  if (kind === 'course') c.fill(new Path2D(RUN));
  else if (kind === 'muscu') p('M3 9v6 M6.5 6.5v11 M6.5 12h11 M17.5 6.5v11 M21 9v6');
  else if (kind === 'basket') p('M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0 M3 12h18 M12 3v18 M5.6 5.6a9 9 0 0 1 0 12.8 M18.4 5.6a9 9 0 0 0 0 12.8');
  else if (kind === 'medal') p('M18 15a6 6 0 1 1-12 0a6 6 0 0 1 12 0 M8 2l3 7 M16 2l-3 7');
  else p('M3 12h4l3-8l4 16l3-8h4');
  c.restore();
}

function header(c, d, { hasBand = true } = {}) {
  if (hasBand) {
    const g = c.createLinearGradient(W, 0, W * 0.12, 420);
    g.addColorStop(0, '#d9691a'); g.addColorStop(0.45, '#7a3208'); g.addColorStop(1, 'rgba(20,8,2,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, 420);
  }
  // Onglet de marque, au bord droit.
  c.fillStyle = '#000'; c.fillRect(W - 100, 170, 100, 330);
  c.save(); c.translate(W - 50, 335); c.rotate(Math.PI / 2);
  c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle';
  font(c, 800, 62); c.letterSpacing = '8px'; c.fillText('GOAT', 0, 2); c.letterSpacing = '0px';
  c.restore();
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  font(c, 600, 62);
  const lines = wrap(c, d.title, W - 100 - 164 - 40);
  const top = 262 - (lines.length - 1) * 40;
  drawIcon(c, d.icon, L, top - 42 + (lines.length - 1) * 37, 60);
  c.fillStyle = INK; lines.forEach((l, i) => c.fillText(l, 164, top + i * 76));
  c.fillStyle = hasBand ? '#c9c5c2' : '#f1efec'; font(c, 500, 36); c.fillText(d.sub || '', 164, top + (lines.length - 1) * 76 + 58);
}

// Chiffre + unité plus petite, centré ou à gauche, réduit s'il déborde.
function value(c, [v, u], x, y, size, width, isCentered) {
  let s = size;
  const w = () => { font(c, 600, s); const a = c.measureText(v).width; font(c, 500, s * 0.66); return [a, u ? s * 0.2 + c.measureText(u).width : 0]; };
  let [a, b] = w();
  while (a + b > width && s > 30) { s -= 2; [a, b] = w(); }
  const x0 = isCentered ? x - (a + b) / 2 : x;
  c.fillStyle = INK; font(c, 600, s); c.fillText(v, x0, y);
  if (u) { font(c, 500, s * 0.66); c.fillText(u, x0 + a + s * 0.2, y); }
}
function label(c, text, x, y, size, width, isCentered) {
  let s = size;
  do { font(c, 500, s); s -= 1; } while (c.measureText(text).width > width && s > 22);
  c.fillStyle = GREY; c.textAlign = isCentered ? 'center' : 'left'; c.fillText(text, x, y); c.textAlign = 'left';
}

// Grille à deux colonnes, un filet au-dessus de chaque chiffre.
function grid(c, facts, y) {
  const w = (R - L - 64) / 2;
  facts.forEach((f, i) => {
    const x = L + (i % 2) * (w + 64);
    const top = y + Math.floor(i / 2) * 200;
    c.fillStyle = LINE; c.fillRect(x, top, w, 3);
    value(c, f, x, top + 72, 54, w);
    label(c, f[2], x, top + 126, 42, w);
  });
}
function main(c, f, y) {
  value(c, f, L, y, 104, R - L);
  label(c, f[2], L, y + 62, 44, R - L);
}
function footer(c) {
  c.fillStyle = 'rgba(255,255,255,.45)'; font(c, 500, 30); c.fillText('GOAT Training', L, H - 80);
}

// Courbes de niveau : un relief imaginaire, toujours le même pour un même titre.
function contours(c, seed) {
  let n = 7;
  for (const ch of seed) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
  const hills = Array.from({ length: 16 }, () => ({ x: rnd() * W, y: rnd() * H, r: 170 + rnd() * 300, h: (rnd() < 0.3 ? -1 : 1) * (0.5 + rnd()) }));
  const S = 15, nx = W / S + 1, ny = H / S + 1;
  const f = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let v = 0;
    for (const q of hills) v += q.h * Math.exp(-((i * S - q.x) ** 2 + (j * S - q.y) ** 2) / (q.r * q.r));
    f[j * nx + i] = v;
  }
  c.strokeStyle = '#262b3d'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath();
  for (let lv = -1.55; lv < 3; lv += 0.17) {
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = f[j * nx + i], b = f[j * nx + i + 1], d = f[(j + 1) * nx + i], e = f[(j + 1) * nx + i + 1];
      const pts = [];
      const cut = (p, q, x1, y1, x2, y2) => { if ((p < lv) !== (q < lv)) { const t = (lv - p) / (q - p); pts.push([(x1 + (x2 - x1) * t) * S, (y1 + (y2 - y1) * t) * S]); } };
      cut(a, b, i, j, i + 1, j); cut(b, e, i + 1, j, i + 1, j + 1); cut(d, e, i, j + 1, i + 1, j + 1); cut(a, d, i, j, i, j + 1);
      for (let k = 0; k + 1 < pts.length; k += 2) { c.moveTo(...pts[k]); c.lineTo(...pts[k + 1]); }
    }
  }
  c.stroke();
}

function route(c, trace, x, y, w, h, width, color) {
  const [p] = project([trace], w, h, width);
  if (p.length < 2) return;
  c.save(); c.translate(x, y);
  c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = color;
  c.beginPath(); p.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.stroke();
  c.fillStyle = INK; c.beginPath(); c.arc(p[0][0], p[0][1], width * 1.2, 0, Math.PI * 2); c.fill();
  c.restore();
}

// ---------- Mises en page ----------

function ring(c, f, cx, cy, r, from, to) {
  const g = c.createLinearGradient(cx, cy - r, cx, cy + r);
  g.addColorStop(0, from); g.addColorStop(1, to);
  c.fillStyle = '#000'; c.beginPath(); c.arc(cx, cy, r + 14, 0, Math.PI * 2); c.fill();
  c.strokeStyle = g; c.lineWidth = 14; c.beginPath(); c.arc(cx, cy, r - 7, 0, Math.PI * 2); c.stroke();
  value(c, f, cx, cy + 8, 62, r * 1.56, true);
  label(c, f[2], cx, cy + 60, 36, r * 1.5, true);
}
function cercles(c, d) {
  const [a, b, e, ...rest] = d.facts;
  if (!b) ring(c, a, W / 2, 960, 250, ...ORANGE);
  else {
    ring(c, b, e ? 254 : 330, 1030, 180, '#3b9ae8', '#9670ff');
    if (e) ring(c, e, W - 254, 1030, 180, '#22b573', '#12f01c');
    ring(c, a, e ? W / 2 : 700, e ? 900 : 930, e ? 184 : 220, ...ORANGE);
  }
  if (rest.length) grid(c, rest.slice(0, 2), 1500);
}
function relief(c, d) {
  if (d.trace) route(c, d.trace, 520, 640, 450, 520, 8, INK);
  main(c, d.facts[0], 1190);
  grid(c, d.facts.slice(1, 5), 1330);
}
function parcours(c, d) {
  const g = c.createLinearGradient(0, 0, 0, 780);
  g.addColorStop(0, ORANGE[1]); g.addColorStop(1, ORANGE[0]);
  route(c, d.trace, L, 500, R - L, 780, 14, g);
  main(c, d.facts[0], 1420);
  grid(c, d.facts.slice(1, 3), 1550);
}
function barres(c, d) {
  const n = d.bars.length, gap = 34, w = (R - L - gap * (n - 1)) / n, base = 1130;
  const max = Math.max(1, ...d.bars.map((b) => b.total));
  d.bars.forEach((b, i) => {
    const x = L + i * (w + gap);
    let y = base;
    if (!b.parts.length) { c.fillStyle = LINE; c.beginPath(); c.roundRect(x, y - 10, w, 10, 5); c.fill(); }
    b.parts.forEach((part) => {
      const h = Math.max(14, (part.v / max) * 500);
      c.fillStyle = KIND_COLOR[part.kind] || GREY; c.beginPath(); c.roundRect(x, y - h, w, h, 14); c.fill();
      y -= h + 6;
    });
    label(c, b.label, x + w / 2, base + 56, 36, w, true);
  });
  const kinds = KIND_ORDER.filter((k) => d.bars.some((b) => b.parts.some((p) => p.kind === k)));
  let x = L;
  for (const k of kinds) {
    c.fillStyle = KIND_COLOR[k]; c.beginPath(); c.arc(x + 11, 1257, 11, 0, Math.PI * 2); c.fill();
    label(c, KIND_LABELS[k], x + 34, 1268, 34, 300); x += 34 + c.measureText(KIND_LABELS[k]).width + 44;
  }
  main(c, d.facts[0], 1420);
  grid(c, d.facts.slice(1, 3), 1550);
}

async function draw(canvas, d, layout, image) {
  const c = canvas.getContext('2d');
  canvas.width = W;
  canvas.height = H;
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  const img = layout === 'photo' && image ? await loadImage(image) : null;
  if (img) {
    const s = Math.max(W / img.width, H / img.height);
    c.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(0,0,0,.72)'); g.addColorStop(0.17, 'rgba(0,0,0,.5)'); g.addColorStop(0.3, 'rgba(0,0,0,.1)'); g.addColorStop(0.5, 'rgba(0,0,0,.1)'); g.addColorStop(0.72, 'rgba(0,0,0,.78)'); g.addColorStop(1, 'rgba(0,0,0,.94)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  if (layout === 'relief') contours(c, `${d.title}${d.sub}`);
  header(c, d, { hasBand: !img });
  if (layout === 'cercles') cercles(c, d);
  else if (layout === 'trace') parcours(c, d);
  else if (layout === 'barres') barres(c, d);
  else { if (layout === 'photo') { main(c, d.facts[0], 1190); grid(c, d.facts.slice(1, 5), 1330); } else relief(c, d); }
  footer(c);
}

export function ShareCard({ contents, initial, image, onClose }) {
  const kinds = Object.keys(STORY_KINDS).filter((k) => contents?.[k]);
  const [kind, setKind] = useState(initial && contents?.[initial] ? initial : kinds[0]);
  const [picked, setPicked] = useState('cercles');
  const [title, setTitle] = useState(null); // titre changé à la main
  const [photo, setPhoto] = useState(null);
  const file = useRef(null);
  const ref = useRef(null);
  const [url, setUrl] = useState(null);
  const [msg, setMsg] = useState('');
  const data = contents?.[kind];
  const layouts = storyLayouts(data);
  const layout = layouts.some((l) => l.value === picked) ? picked : 'cercles';
  const background = photo || image;
  const shownTitle = title ?? data?.title ?? '';
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);
  // Le contenu est recalculé à chaque affichage de la page : on ne redessine que s'il a vraiment changé.
  const key = JSON.stringify([data?.title, data?.sub, data?.facts, data?.bars]);
  useEffect(() => {
    let off = false;
    const id = setTimeout(async () => {
      await document.fonts?.ready;
      if (off || !data || !ref.current) return;
      await draw(ref.current, { ...data, title: shownTitle.trim() || data.title }, layout, background);
      if (!off) setUrl(ref.current.toDataURL('image/jpeg', 0.92));
    }, title === null ? 0 : 250);
    return () => { off = true; clearTimeout(id); };
  }, [key, layout, background, shownTitle]); // eslint-disable-line react-hooks/exhaustive-deps

  const share = async () => {
    setMsg('');
    const blob = await new Promise((ok) => ref.current.toBlob(ok, 'image/jpeg', 0.92));
    const file = new File([blob], `goat-${kind}.jpg`, { type: 'image/jpeg' });
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: STORY_KINDS[kind] }); return; }
    } catch (e) { if (e?.name === 'AbortError') return; }
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `goat-${kind}.jpg`;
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
        {kinds.length > 1 && <Chips value={kind} onChange={(v) => { if (v) { setKind(v); setTitle(null); } }} options={kinds.map((k) => ({ value: k, label: STORY_KINDS[k] }))} />}
        <Chips value={layout} onChange={(v) => v && setPicked(v)} options={layouts} />
        <canvas ref={ref} style={{ display: 'none' }} />
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) setPhoto(URL.createObjectURL(f)); e.target.value = ''; }} />
        {layout === 'photo' && <HStack><Button label={background ? 'Changer la photo' : 'Choisir une photo'} icon={<Icon icon={ImagePlus} />} onClick={() => file.current?.click()} /></HStack>}
        {url
          ? <img className="ms-fade" src={url} alt={`Aperçu de la story : ${STORY_KINDS[kind]}`} style={{ width: '100%', maxHeight: '52dvh', objectFit: 'contain', borderRadius: 18 }} />
          : <div style={{ height: '40dvh', display: 'grid', placeItems: 'center' }}><Text color="secondary">Préparation de l'image…</Text></div>}
        <TextInput label="Titre" value={shownTitle} onChange={setTitle} />
        <Text type="supporting" color="secondary">{msg || 'Astuce : garde le doigt appuyé sur l\'image pour l\'enregistrer dans tes photos.'}</Text>
        <HStack gap={2} hAlign="end">
          <Button label="Fermer" variant="ghost" onClick={onClose} />
          <Button label="Partager l'image" variant="primary" isDisabled={!url} onClick={share} />
        </HStack>
      </VStack>
    </Dialog>
  );
}
