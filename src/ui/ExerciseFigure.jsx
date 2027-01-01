// Figure animée d'un exercice : silhouette articulée dessinée en SVG, mouvement en boucle,
// muscles travaillés en surbrillance. Données des poses : src/lib/figures.js.
import { useEffect, useId, useState } from 'react';
import { FIGURES, MUSCLES } from '../lib/figures.js';
import { reduceMotion } from './sound.js';

const W = 240;
const H = 200;
const FLOOR = 186;
const LEN = { torso: 50, neck: 7, head: 10.5, thigh: 43, shin: 41, foot: 15, upper: 29, fore: 27 };
const RAD = { thigh: 8, shin: 6, foot: 3.6, upper: 5.4, fore: 4.4, torso: 10 };
const rad = (d) => (d * Math.PI) / 180;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const lerp = (a, b, k) => a + (b - a) * k;
const dirDown = (a) => [Math.sin(rad(a)), Math.cos(rad(a))];

const DEF = { t: 0, hd: 0, bend: 0, n: [0, 0, 0], f: [0, 0, 0], a: [8, 15], b: [-8, 15], lift: 0 };

// Résout un membre à deux segments vers une cible (genou / coude du côté du « pôle »).
function ik(o, target, l1, l2, pole, sign) {
  const d0 = [target[0] - o[0], target[1] - o[1]];
  const dist = Math.min(Math.hypot(d0[0], d0[1]) || 0.001, l1 + l2 - 0.01);
  const u = [d0[0] / (Math.hypot(d0[0], d0[1]) || 1), d0[1] / (Math.hypot(d0[0], d0[1]) || 1)];
  const cosA = Math.max(-1, Math.min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist)));
  const a = Math.acos(cosA);
  const rot = (v, t) => [v[0] * Math.cos(t) - v[1] * Math.sin(t), v[0] * Math.sin(t) + v[1] * Math.cos(t)];
  const c1 = add(o, mul(rot(u, a), l1));
  const c2 = add(o, mul(rot(u, -a), l1));
  const score = (c) => (c[0] - o[0]) * pole[0] + (c[1] - o[1]) * pole[1];
  const sg = sign || (score(c1) >= score(c2) ? 1 : -1);
  const end = add(o, mul(u, dist));
  return [sg > 0 ? c1 : c2, end, sg];
}
const angleOf = (a, b) => (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI; // 0 = vers le bas, 90 = vers l'avant

// Pose → articulations. Origine : le point d'ancrage au sol si la pose donne hipAt, sinon la hanche.
function solve(p, view, signs = {}, used = {}) {
  const front = view === 'front';
  const hip = p.hipAt ? [p.hipAt[0], p.hipAt[1]] : [0, 0];
  const tDir = [Math.sin(rad(p.t)), -Math.cos(rad(p.t))];
  const tN = [Math.cos(rad(p.t)), Math.sin(rad(p.t))]; // vers l'avant du buste (de profil) ou vers sa droite (de face)
  const sh = add(hip, mul(tDir, LEN.torso));
  const ha = p.t + p.hd;
  const neckTop = add(sh, mul([Math.sin(rad(ha)), -Math.cos(rad(ha))], LEN.neck));
  const head = add(neckTop, mul([Math.sin(rad(ha)), -Math.cos(rad(ha))], LEN.head * 0.92));
  const face = [Math.cos(rad(ha)), Math.sin(rad(ha))];
  const hipN = front ? add(hip, mul(tN, 9)) : hip;
  const hipF = front ? add(hip, mul(tN, -9)) : hip;
  const shN = front ? add(sh, mul(tN, 17)) : sh;
  const shF = front ? add(sh, mul(tN, -17)) : add(sh, mul(tN, -2));
  const poles = p.pole || {};
  const legPole = front ? null : [1, 0.4];
  const leg = (o, spec, at, foot, s, pole, key) => {
    let knee; let ankle; let sa;
    // De face, une cuisse ou un tibia qui plie vers l'avant ou l'arrière paraît plus court (raccourci) : xn / xf = [cuisse, tibia].
    const sc = (front && p[key === 'n' ? 'xn' : 'xf']) || [1, 1];
    const TH = LEN.thigh * sc[0];
    const SH = LEN.shin * sc[1];
    if (at) {
      let sg;
      [knee, ankle, sg] = ik(o, at, TH, SH, pole || legPole || [s, 0], signs[key]);
      used[key] = sg;
      sa = angleOf(knee, ankle);
    } else {
      knee = add(o, mul(dirDown(spec[0]), TH));
      sa = spec[0] - spec[1];
      ankle = add(knee, mul(dirDown(sa), SH));
    }
    const fa = foot != null ? foot : front ? sa + 75 * s + (spec?.[2] || 0) : sa + 90 + (spec?.[2] || 0);
    const toe = add(ankle, mul(dirDown(fa), front ? 7 : LEN.foot));
    return { knee, ankle, toe };
  };
  const arm = (o, spec, at, pole, key) => {
    if (at) { const [elbow, hand, sg] = ik(o, at, LEN.upper, LEN.fore, pole || [-1, 0.3], signs[key]); used[key] = sg; return { elbow, hand }; }
    const elbow = add(o, mul(dirDown(spec[0]), LEN.upper));
    const hand = add(elbow, mul(dirDown(spec[0] + spec[1]), LEN.fore));
    return { elbow, hand };
  };
  const ln = leg(hipN, p.n, p.nAt, p.nFoot, 1, poles.n, 'n');
  const lf = leg(hipF, p.f, p.fAt, p.fFoot, -1, poles.f, 'f');
  const an = arm(shN, p.a, p.aAt, poles.a, 'a');
  const af = arm(shF, p.b, p.bAt, poles.b, 'b');
  return {
    hip, sh, neckTop, head, face, tN, hipN, hipF, shN, shF,
    kneeN: ln.knee, ankleN: ln.ankle, toeN: ln.toe, kneeF: lf.knee, ankleF: lf.ankle, toeF: lf.toe,
    elbowN: an.elbow, handN: an.hand, elbowF: af.elbow, handF: af.hand,
  };
}

const JR = { head: 10.5, hip: 10, sh: 9, kneeN: 6.5, kneeF: 6.5, ankleN: 4.5, ankleF: 4.5, toeN: 3, toeF: 3, elbowN: 5, elbowF: 5, handN: 4.5, handF: 4.5 };
const shift = (j, dx, dy) => Object.fromEntries(Object.entries(j).map(([k, v]) => [k, k === 'face' || k === 'tN' ? v : [v[0] + dx, v[1] + dy]]));

function lowest(j) {
  return Math.max(...Object.entries(JR).map(([k, r]) => j[k][1] + r));
}

// Place la figure dans le cadre : posée au sol (ou épinglée / suspendue), même ancrage horizontal d'une image à l'autre.
// Sens de pliage de chaque membre, fixé d'après la première pose (le genou ou le coude ne bascule jamais).
const signCache = new WeakMap();
function signsOf(fig) {
  if (!signCache.has(fig)) {
    const used = {};
    solve({ ...DEF, ...fig.poses[0] }, fig.view, {}, used);
    signCache.set(fig, used);
  }
  return signCache.get(fig);
}

function place(fig, p, ref) {
  const j = solve(p, fig.view, signsOf(fig));
  if (p.hipAt) return shift(j, ref.x0, FLOOR);
  let dy;
  if (fig.hang) dy = fig.hang - j.handN[1];
  else if (fig.pin) dy = FLOOR + (fig.pin.y || 0) - (JR[fig.pin.j] || 0) - j[fig.pin.j][1];
  else dy = FLOOR - lowest(j) - (p.lift || 0);
  const a = fig.pin?.j || fig.anchor || 'ankleN';
  const dx = ref.x0 - j[a][0];
  return shift(j, dx, dy);
}

const refCache = new WeakMap();
// Cadrage : centre la figure et zoome pour qu'elle remplisse l'image sur tout le mouvement.
function makeRef(fig) {
  if (refCache.has(fig)) return refCache.get(fig);
  let minX = Infinity; let maxX = -Infinity; let minY = Infinity;
  for (const p0 of fig.poses) {
    const j = place(fig, { ...DEF, ...p0 }, { x0: 0 });
    for (const [k, r] of Object.entries(JR)) {
      minX = Math.min(minX, j[k][0] - r); maxX = Math.max(maxX, j[k][0] + r); minY = Math.min(minY, j[k][1] - r);
    }
  }
  if (fig.hang) minY = Math.min(minY, fig.hang - 8);
  const spanX = maxX - minX;
  const spanY = FLOOR - minY;
  const vh = Math.max(112, spanY + 34, (spanX + 40) / (W / H));
  const vw = vh * (W / H);
  const y = Math.min(FLOOR + 14 - vh, minY - 14);
  const ref = { x0: W / 2 - (minX + maxX) / 2 + (fig.dx || 0), vb: [W / 2 - vw / 2, y, vw, vh] };
  refCache.set(fig, ref);
  return ref;
}

// Phase de 0 à 1 → pose interpolée (aller-retour à travers les poses, petites pauses aux extrémités).
function poseAt(fig, phase) {
  const ps = fig.poses.map((p) => ({ ...DEF, ...p }));
  if (ps.length === 1) return ps[0];
  const seq = fig.loop ? [...ps, ps[0]] : [...ps, ...ps.slice(0, -1).reverse()];
  const n = seq.length - 1;
  const x = phase * n;
  const i = Math.min(n - 1, Math.floor(x));
  let k = x - i;
  const hold = fig.hold ?? 0.16;
  k = Math.min(1, Math.max(0, (k - hold / 2) / (1 - hold)));
  k = k * k * k * (k * (k * 6 - 15) + 10); // départ et arrivée en douceur
  const A = seq[i];
  const B = seq[i + 1];
  const out = { pole: A.pole };
  for (const key of Object.keys(A)) {
    const u = A[key];
    const v = B[key];
    if (typeof u === 'number') out[key] = lerp(u, typeof v === 'number' ? v : u, k);
    else if (Array.isArray(u)) out[key] = u.map((q, z) => lerp(q, Array.isArray(v) ? v[z] : q, k));
  }
  return out;
}

// Les bras et la tête suivent le corps avec un léger retard : le mouvement paraît plus naturel.
const LAGGED = ['a', 'b', 'aAt', 'bAt', 'hd'];
function naturalPose(fig, phase) {
  const p = poseAt(fig, phase);
  if (fig.poses.length < 2) return p;
  const q = poseAt(fig, (phase - (fig.lag ?? 0.035) + 1) % 1);
  for (const k of LAGGED) if (k in q) p[k] = q[k];
  return p;
}

// Intensité de l'effort (pour faire « pulser » les muscles) : maximale sur la pose de travail.
function effortAt(fig, phase) {
  if (fig.poses.length < 2) return 1;
  return 0.55 + 0.45 * (0.5 - Math.cos(2 * Math.PI * phase) / 2);
}

// Horloge partagée : une seule boucle d'animation pour toutes les figures affichées.
const subs = new Set();
let raf = 0;
function tick(now) {
  subs.forEach((f) => f(now));
  raf = subs.size ? requestAnimationFrame(tick) : 0;
}
function useClock(active) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    let last = 0;
    const f = (t) => { if (t - last > 15) { last = t; setNow(t); } };
    subs.add(f);
    if (!raf) raf = requestAnimationFrame(tick);
    return () => { subs.delete(f); };
  }, [active]);
  return now;
}

// ---------- dessin ----------
const C = {
  near: '#dde4ef', nearShade: '#9ba7bd', far: '#7c879d', farShade: '#5a647a', line: '#0b0f17',
  hair: '#2e3545', muscle: '#ff6a3d', muscle2: '#ffb347', prop: '#4a5468', propHi: '#8f9bb3', band: '#7ee081',
};

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const norm = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
const f1 = (v) => v.toFixed(1);

// Contour lissé (Catmull-Rom) passant par des points, fermé.
function smoothClosed(pts) {
  const n = pts.length;
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]; const p1 = pts[i]; const p2 = pts[(i + 1) % n]; const p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return `${d}Z`;
}

// Profils anatomiques [position le long du segment, demi-largeur avant, demi-largeur arrière].
const PROF = {
  thigh: [[0, 8.6, 9.6], [0.3, 9, 8.4], [0.65, 7.4, 6.8], [1, 5.6, 5.4]],
  shin: [[0, 5.3, 5.6], [0.25, 4.6, 7.4], [0.55, 4, 5], [0.85, 3.2, 3.4], [1, 3.2, 3.6]],
  upper: [[0, 6.3, 6.4], [0.3, 5.6, 5.6], [0.7, 4.6, 4.8], [1, 3.9, 3.9]],
  fore: [[0, 4.2, 4.4], [0.3, 4.6, 4.2], [0.75, 3.2, 3.1], [1, 2.8, 2.8]],
  foot: [[0, 3.2, 3.4], [0.35, 3.6, 3], [0.8, 2.6, 2.2], [1, 2, 1.8]],
  hand: [[0, 2.9, 2.9], [0.5, 3.2, 3], [1, 2.2, 2.2]],
  neck: [[0, 5.6, 5], [1, 4.4, 4.2]],
};
const TORSO_SIDE = [[-0.16, 5.5, 7], [-0.04, 8.6, 11.6], [0.15, 9, 10], [0.38, 8.4, 7.4], [0.62, 9.8, 8.6], [0.84, 11.2, 9.6], [1, 9.2, 8.6], [1.12, 5, 5.4]];
const TORSO_FRONT = [[-0.14, 10, 10], [0, 13.6, 13.6], [0.25, 12.2, 12.2], [0.45, 10.6, 10.6], [0.7, 12.8, 12.8], [0.9, 17.2, 17.2], [1.02, 18.6, 18.6], [1.12, 11, 11]];

function profAt(prof, t) {
  if (t <= prof[0][0]) return [prof[0][1], prof[0][2]];
  for (let i = 1; i < prof.length; i++) {
    if (t <= prof[i][0]) {
      const [t0, f0, b0] = prof[i - 1]; const [t1, f2, b2] = prof[i];
      const k = (t - t0) / (t1 - t0);
      return [lerp(f0, f2, k), lerp(b0, b2, k)];
    }
  }
  const l = prof[prof.length - 1];
  return [l[1], l[2]];
}

// Membre effilé : contour avant, bout arrondi, contour arrière.
function limbShape(a, b, prof, sym = false) {
  const u = norm(sub(b, a));
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const nF = [u[1], -u[0]];
  const P = prof.map(([t, f, k]) => [t, sym ? Math.max(f, k) : f, sym ? Math.max(f, k) : k]);
  const at = (t) => add(a, mul(u, t * len));
  const front = P.map(([t, f]) => add(at(t), mul(nF, f)));
  const back = P.map(([t, , k]) => add(at(t), mul(nF, -k))).reverse();
  const [fe, be] = [P[P.length - 1][1], P[P.length - 1][2]];
  const [fs, bs] = [P[0][1], P[0][2]];
  const capE = [0.5, 1].map((q) => { const th = q * Math.PI / 2; const w = lerp(fe, be, q / 2 + 0.25); return add(add(b, mul(nF, (fe - be) / 2 * (1 - q))), add(mul(nF, Math.cos(th) * w), mul(u, Math.sin(th) * w * 0.9))); });
  const capE2 = [add(add(b, mul(nF, -(be) * 0.7)), mul(u, be * 0.65))];
  const capS = [add(add(a, mul(nF, -bs * 0.7)), mul(u, -bs * 0.65)), add(a, mul(u, -(fs + bs) / 2 * 0.9)), add(add(a, mul(nF, fs * 0.7)), mul(u, -fs * 0.65))];
  return { d: smoothClosed([...front, ...capE, ...capE2, ...back, ...capS]), a, u, len, nF, prof: P };
}

// Buste : la colonne suit une courbe (dos rond ou creusé), bassin, taille, cage thoracique, poitrine.
function torsoShape(j, front, bend = 0) {
  const H = j.hip; const S = j.sh;
  const chord = sub(S, H);
  const len = Math.hypot(chord[0], chord[1]);
  const nA0 = j.tN;
  const ctrl = add(add(H, mul(chord, 0.5)), mul(nA0, -bend * 0.3));
  const bez = (t) => {
    if (t < 0) { const u0 = norm(sub(ctrl, H)); return [add(H, mul(u0, t * len)), u0]; }
    if (t > 1) { const u1 = norm(sub(S, ctrl)); return [add(S, mul(u1, (t - 1) * len)), u1]; }
    const q = 1 - t;
    const pt = [q * q * H[0] + 2 * q * t * ctrl[0] + t * t * S[0], q * q * H[1] + 2 * q * t * ctrl[1] + t * t * S[1]];
    const tg = norm([2 * q * (ctrl[0] - H[0]) + 2 * t * (S[0] - ctrl[0]), 2 * q * (ctrl[1] - H[1]) + 2 * t * (S[1] - ctrl[1])]);
    return [pt, tg];
  };
  const prof = front ? TORSO_FRONT : TORSO_SIDE;
  const nOf = (u) => [-u[1], u[0]];
  const frontPts = prof.map(([t, f]) => { const [pt, u] = bez(t); return add(pt, mul(nOf(u), f)); });
  const backPts = prof.map(([t, , k]) => { const [pt, u] = bez(t); return add(pt, mul(nOf(u), -k)); }).reverse();
  return { d: smoothClosed([...frontPts, ...backPts]), bez, nOf, prof, len };
}

// Pièce du corps dessinée avec du volume : ombre propre, lumière venant d'en haut à gauche, contour fin.
function Part({ d, id, base, shade, ghost }) {
  if (ghost) return <path d={d} fill="#fff" />;
  return (
    <g>
      <clipPath id={id}><path d={d} /></clipPath>
      <path d={d} fill={shade} />
      <path d={d} fill={base} transform="translate(-1.3 -1.7)" clipPath={`url(#${id})`} />
      <path d={d} fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="1.4" transform="translate(-0.4 -0.5)" clipPath={`url(#${id})`} />
      <path d={d} fill="none" stroke={C.line} strokeOpacity="0.45" strokeWidth="0.7" />
    </g>
  );
}

// Muscle : ventre musculaire (ellipse floue) dessiné à l'intérieur de la pièce du corps.
function MuscleIn({ clip, center, u, rx, ry, color, opacity, gid }) {
  const ang = (Math.atan2(u[1], u[0]) * 180) / Math.PI;
  return (
    <g clipPath={`url(#${clip})`}>
      <ellipse cx={center[0]} cy={center[1]} rx={rx} ry={ry} transform={`rotate(${f1(ang)} ${f1(center[0])} ${f1(center[1])})`}
        fill={color} opacity={opacity} filter={`url(#${gid}-soft)`} />
    </g>
  );
}

function headParts(j, front, base) {
  const up = norm(sub(j.head, j.neckTop));
  const face = j.face;
  const c = j.head;
  if (front) {
    return {
      hair: { cx: c[0] + up[0] * 1.6, cy: c[1] + up[1] * 1.6, rx: 9.6, ry: 9.8 },
      skull: { cx: c[0], cy: c[1], rx: 8.6, ry: 10.4 },
      jaw: null,
      base,
      ang: (Math.atan2(up[1], up[0]) * 180) / Math.PI + 90,
    };
  }
  return {
    hair: { cx: c[0] - face[0] * 1.8 + up[0] * 1.4, cy: c[1] - face[1] * 1.8 + up[1] * 1.4, rx: 9.6, ry: 9.4 },
    skull: { cx: c[0], cy: c[1], rx: 9.2, ry: 10 },
    jaw: { cx: c[0] + face[0] * 3.2 - up[0] * 4.6, cy: c[1] + face[1] * 3.2 - up[1] * 4.6, rx: 5.6, ry: 4.6 },
    nose: [c[0] + face[0] * 9.2 - up[0] * 0.5, c[1] + face[1] * 9.2 - up[1] * 0.5],
    base,
    ang: (Math.atan2(up[1], up[0]) * 180) / Math.PI + 90,
  };
}

function Head({ j, front, base, shade, ghost }) {
  const h = headParts(j, front, base);
  const rot = (e) => `rotate(${f1(h.ang)} ${f1(e.cx)} ${f1(e.cy)})`;
  if (ghost) return <ellipse {...h.skull} fill="#fff" transform={rot(h.skull)} />;
  return (
    <g>
      <ellipse {...h.hair} fill={C.hair} transform={rot(h.hair)} />
      {h.jaw && <ellipse {...h.jaw} fill={shade} transform={rot(h.jaw)} />}
      <ellipse {...h.skull} fill={shade} transform={rot(h.skull)} />
      <ellipse cx={h.skull.cx - 0.9} cy={h.skull.cy - 1.2} rx={h.skull.rx - 0.8} ry={h.skull.ry - 0.9} fill={base} transform={rot(h.skull)} />
      {h.jaw && <ellipse cx={h.jaw.cx - 0.6} cy={h.jaw.cy - 0.8} rx={h.jaw.rx - 0.8} ry={h.jaw.ry - 0.8} fill={base} transform={rot(h.jaw)} />}
      {h.nose && <circle cx={h.nose[0]} cy={h.nose[1]} r="1.6" fill={base} />}
    </g>
  );
}

// Toutes les pièces d'un corps, de l'arrière vers l'avant.
function buildParts(j, fig, pose) {
  const front = fig.view === 'front';
  const sym = front;
  const heel = (ankle, toe) => { const u = norm(sub(toe, ankle)); return add(ankle, mul(u, -3.4)); };
  const handEnd = (elbow, hand) => { const u = norm(sub(hand, elbow)); return [add(hand, mul(u, -1.5)), add(hand, mul(u, 6.5))]; };
  const side = (s) => {
    const N = s === 'n';
    const hp = N ? j.hipN : j.hipF; const kn = N ? j.kneeN : j.kneeF; const an = N ? j.ankleN : j.ankleF; const to = N ? j.toeN : j.toeF;
    const shp = N ? j.shN : j.shF; const el = N ? j.elbowN : j.elbowF; const ha = N ? j.handN : j.handF;
    const [h0, h1] = handEnd(el, ha);
    return {
      thigh: limbShape(hp, kn, PROF.thigh, sym),
      shin: limbShape(kn, an, PROF.shin, sym),
      foot: limbShape(heel(an, to), front ? add(to, mul(norm(sub(to, an)), 1)) : to, PROF.foot, sym),
      upper: limbShape(shp, el, PROF.upper, sym),
      fore: limbShape(el, ha, PROF.fore, sym),
      hand: limbShape(h0, h1, PROF.hand, true),
    };
  };
  return { n: side('n'), f: side('f'), torso: torsoShape(j, front, pose.bend || 0), neck: limbShape(j.sh, j.neckTop, PROF.neck, true) };
}

function muscleShapes(parts, spec, which) {
  const out = [];
  spec.parts.forEach(([seg, t0, t1, sd, wf = 1], i) => {
    if (seg === 'torso') {
      if (which !== 'torso') return;
      const T = parts.torso;
      const tc = (t0 + t1) / 2;
      const [pt, u] = T.bez(tc);
      const [fw, bw] = profAt(T.prof, tc);
      const w = sd >= 0 ? fw : bw;
      const center = add(pt, mul(T.nOf(u), sd * w * 0.85));
      out.push({ key: `${spec.key}${i}t`, clip: 'torso', center, u, rx: Math.max(5, (t1 - t0) * T.len * 0.62), ry: w * 0.62 * wf });
      return;
    }
    if (which === 'torso') return;
    const P = parts[which][seg];
    if (!P) return;
    const tc = (t0 + t1) / 2;
    const [fw, bw] = profAt(P.prof, tc);
    const w = sd >= 0 ? fw : bw;
    const center = add(add(P.a, mul(P.u, tc * P.len)), mul(P.nF, sd * w * 0.8));
    out.push({ seg, key: `${spec.key}${i}${which}`, clip: `${which}-${seg}`, center, u: P.u, rx: Math.max(3.5, (t1 - t0) * P.len * 0.6), ry: w * 0.75 * wf });
  });
  return out;
}

function Prop({ pr, j, j0, faint }) {
  const P = (at, dx = 0, dy = 0, cur = false) => { const s = (cur ? j : j0)[at]; return [s[0] + dx, s[1] + dy]; };
  const op = faint ? 0.5 : 1;
  switch (pr.k) {
    case 'dumbbell': { const h = j[pr.at]; return <g opacity={op}><circle cx={h[0]} cy={h[1]} r="8" fill={C.prop} stroke={C.propHi} strokeWidth="2" /><circle cx={h[0]} cy={h[1]} r="3" fill={C.propHi} /></g>; }
    case 'plate': { const h = add(j[pr.at], [pr.dx || 0, pr.dy || 0]); return <g opacity={op}><circle cx={h[0]} cy={h[1]} r="17" fill={C.prop} stroke={C.propHi} strokeWidth="2.5" /><circle cx={h[0]} cy={h[1]} r="4" fill={C.propHi} /></g>; }
    case 'kb': { const h = add(j[pr.at], [pr.dx || 0, pr.dy || 0]); return <g opacity={op}><path d={`M${h[0] - 6} ${h[1] + 2} Q${h[0]} ${h[1] - 8} ${h[0] + 6} ${h[1] + 2}`} stroke={C.propHi} strokeWidth="3" fill="none" /><circle cx={h[0]} cy={h[1] + 11} r="10" fill={C.prop} stroke={C.propHi} strokeWidth="2" /></g>; }
    case 'box': { const p = P(pr.at, pr.dx, pr.dy); const w = pr.w || 44; const x = p[0] - (pr.align === 'left' ? 0 : pr.align === 'right' ? w : w / 2); return <rect x={x} y={p[1]} width={w} height={Math.max(4, FLOOR - p[1])} rx="4" fill="#2a3142" stroke="#3d475c" strokeWidth="2" />; }
    case 'bench': { const p = P(pr.at, pr.dx, pr.dy); const w = pr.w || 70; const x = p[0] - (pr.align === 'left' ? 0 : pr.align === 'right' ? w : w / 2); return <g><rect x={x} y={p[1]} width={w} height="9" rx="4" fill="#3a4357" /><rect x={x + 8} y={p[1] + 8} width="5" height={FLOOR - p[1] - 8} fill="#2a3142" /><rect x={x + w - 13} y={p[1] + 8} width="5" height={FLOOR - p[1] - 8} fill="#2a3142" /></g>; }
    case 'wall': { const x = P(pr.at, pr.dx)[0]; return <rect x={x} y={-300} width="10" height={FLOOR + 300} fill="#262d3c" stroke="#353e52" strokeWidth="1.5" />; }
    case 'bar': { const p = P(pr.at, 0, pr.dy || 0); return <g><line x1={p[0] - (pr.w || 60)} y1={p[1]} x2={p[0] + (pr.w || 60)} y2={p[1]} stroke={C.propHi} strokeWidth="4.5" strokeLinecap="round" />{pr.posts && <><line x1={p[0] - (pr.w || 60)} y1={p[1]} x2={p[0] - (pr.w || 60)} y2={FLOOR} stroke="#2f374a" strokeWidth="4" /><line x1={p[0] + (pr.w || 60)} y1={p[1]} x2={p[0] + (pr.w || 60)} y2={FLOOR} stroke="#2f374a" strokeWidth="4" /></>}</g>; }
    case 'band': {
      const a = j[pr.from];
      const b = pr.toCur ? j[pr.to] : P(pr.to, pr.dx, pr.dy);
      return <g><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={C.band} strokeWidth="3" strokeLinecap="round" opacity="0.9" />{!pr.toCur && <circle cx={b[0]} cy={b[1]} r="3.5" fill="#2f374a" />}</g>;
    }
    case 'loop': { const a = j[pr.a]; const b = j[pr.b]; return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={C.band} strokeWidth="5" strokeLinecap="round" opacity="0.85" />; }
    case 'cable': { const a = j[pr.from]; const b = P(pr.to, pr.dx, pr.dy); return <g><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={C.propHi} strokeWidth="1.6" /><rect x={b[0] - 5} y={b[1] - 5} width="10" height="10" rx="2" fill="#2f374a" /></g>; }
    case 'lever': { const a = j[pr.from]; const b = P(pr.to, pr.dx, pr.dy); const d = [a[0] - b[0], a[1] - b[1]]; const e = 1.12; return <g><line x1={b[0]} y1={b[1]} x2={b[0] + d[0] * e} y2={b[1] + d[1] * e} stroke={C.propHi} strokeWidth="5" strokeLinecap="round" /><circle cx={b[0] + d[0] * e} cy={b[1] + d[1] * e} r="9" fill={C.prop} stroke={C.propHi} strokeWidth="2" /></g>; }
    case 'stick': { const a = j[pr.from]; const b = j[pr.to]; const d = [b[0] - a[0], b[1] - a[1]]; const e = 0.25; return <line x1={a[0] - d[0] * e} y1={a[1] - d[1] * e} x2={b[0] + d[0] * e} y2={b[1] + d[1] * e} stroke={C.propHi} strokeWidth="4" strokeLinecap="round" />; }
    default: return null;
  }
}

const ARM = ['upper', 'fore', 'hand'];
const LEG = ['thigh', 'shin', 'foot'];

function Body({ j, fig, pose, muscles, strength, gid, ghost }) {
  const front = fig.view === 'front';
  const parts = buildParts(j, fig, pose);
  const id = (k) => `${gid}-${ghost ? 'g' : 'b'}-${k}`;
  const nb = C.near; const ns = C.nearShade; const fb = front ? '#c3cbda' : C.far; const fs = front ? '#8792a8' : C.farShade;
  const draw = (P, k, base, shade) => <Part key={k} d={P.d} id={id(k)} base={base} shade={shade} ghost={ghost} />;
  const glow = (which, far, segs) => !ghost && muscles.flatMap((sp) => {
    if (front && which === 'torso' && (sp.key === 'moyen_fessier' || sp.key === 'fessiers')) {
      return [1, -1].map((s) => {
        const [pt, u] = parts.torso.bez(0.06);
        return <MuscleIn key={`${sp.key}${s}`} clip={id('torso')} center={add(pt, mul(parts.torso.nOf(u), s * 10))} u={u} rx={7} ry={4.5} color={sp.color} opacity={0.9 * strength} gid={gid} />;
      });
    }
    return muscleShapes(parts, sp, which).filter((m) => !segs || segs.includes(m.seg)).map((m) => (
      <MuscleIn key={m.key} clip={id(m.clip)} center={m.center} u={m.u} rx={m.rx} ry={m.ry} color={sp.color} opacity={(far ? 0.5 : 0.92) * strength} gid={gid} />
    ));
  });
  const limbs = (S, s, base, shade) => ['upper', 'fore', 'hand'].map((k) => draw(S[k], `${s}-${k}`, base, shade));
  const legs = (S, s, base, shade) => ['thigh', 'shin', 'foot'].map((k) => draw(S[k], `${s}-${k}`, base, shade));
  return (
    <g opacity={ghost ? 0.1 : 1}>
      {limbs(parts.f, 'f', fb, fs)}
      {glow('f', true, ARM)}
      {legs(parts.f, 'f', fb, fs)}
      {glow('f', true, LEG)}
      {draw(parts.neck, 'neck', nb, ns)}
      {draw(parts.torso, 'torso', nb, ns)}
      {glow('torso', false)}
      <Head j={j} front={front} base={nb} shade={ns} ghost={ghost} />
      {legs(parts.n, 'n', nb, ns)}
      {glow('n', false, LEG)}
      {limbs(parts.n, 'n', nb, ns)}
      {glow('n', false, ARM)}
    </g>
  );
}

// ---------- aides à la lecture : flèche du mouvement et loupe ----------
// Articulation suivie par la flèche, quand le plus grand déplacement n'est pas le plus parlant.
const LEAD = {
  squat_pdc: 'hip', squat: 'hip', goblet_squat: 'hip', fentes_arriere: 'hip', fentes: 'hip', split_squat: 'hip', descente_marche: 'hip', step_up: 'hip',
  pont_fessier: 'hip', pont_une_jambe: 'hip', pont_long: 'hip', hip_thrust: 'hip', squat_saute: 'hip', clamshell: 'kneeN', bassin_marche: 'kneeN',
  souleve_roumain: 'sh', deadlift_une_jambe: 'ankleF', pompes: 'sh', pompes_genoux: 'sh', dips: 'sh', tractions: 'sh', nordic: 'sh', rowing_inverse: 'sh',
  pointes_mur: 'toeN', mollets_excentriques: 'ankleN', pointes_une_jambe: 'ankleN', mollets: 'ankleN', mollets_flechis: 'ankleN', mollets_serviette: 'ankleN', superman: 'handN',
};
// Exercices alternés ou tenus : une flèche tromperait.
const NO_ARROW = new Set(['bird_dog', 'dead_bug', 'fentes_sautees', 'sauts_lateraux', 'marche_talons', 'kb_valise', 'equilibre', 'mollets_maintien', 'pied_court', 'gainage_lateral']);
// Poussée sans bouger : la flèche montre le sens de l'effort.
const PUSH = { fessier_mur: ['ankleN', [1, 0]] };
// Petits mouvements : une loupe montre la zone de près.
const ZOOM = {
  mollets_excentriques: 'ankleN', pointes_une_jambe: 'ankleN', mollets: 'ankleN', mollets_maintien: 'ankleN', mollets_flechis: 'ankleN', mollets_serviette: 'ankleN',
  pointes_mur: 'ankleN', pied_court: 'ankleN', bassin_marche: 'hip',
};
const LEADS = ['handN', 'kneeN', 'kneeF', 'ankleN', 'ankleF', 'hip', 'sh'];

// Trajet de la flèche : de la position de départ à celle d'arrivée (ou l'inverse au retour).
export function motionPath(id) {
  const fig = FIGURES[id];
  if (!fig || NO_ARROW.has(id)) return null;
  const ref = makeRef(fig);
  if (PUSH[id]) {
    const [k, [x, y]] = PUSH[id];
    const o = place(fig, { ...DEF, ...fig.poses[0] }, ref)[k];
    return { joint: k, isPush: true, points: [0, 1, 2, 3, 4, 5, 6].map((n) => [o[0] + x * (n * 4 - 22), o[1] + y * n * 4]) };
  }
  if (fig.poses.length < 2 || fig.loop) return null;
  const at = [0, 0.15, 0.22, 0.25, 0.28, 0.35, 0.5].map((x) => place(fig, poseAt(fig, x), ref));
  const gap = (k) => Math.hypot(at[6][k][0] - at[0][k][0], at[6][k][1] - at[0][k][1]);
  const joint = LEAD[id] || LEADS.reduce((a, k) => (gap(k) > gap(a) ? k : a));
  if (gap(joint) < 3) return null;
  return { joint, points: at.map((j) => j[joint]) };
}

function Arrow({ id, isBack, unit }) {
  const path = motionPath(id);
  if (!path) return null;
  const a = path.points[0];
  const b = path.points[6];
  const u = norm(sub(b, a));
  // À côté du corps, du côté le plus dégagé, et assez longue pour se voir.
  const side = [-u[1], u[0]];
  const isSquat = path.joint === 'hip' && Math.abs(FIGURES[id].poses[0].t) < 40;
  let off = isSquat ? [-27 * unit, 0] : mul(side, (side[0] + side[1] * 0.2 >= 0 ? 1 : -1) * 15 * unit);
  if (Math.max(a[1], b[1]) + off[1] > FLOOR - 3) off = mul(off, -1);
  const extra = Math.max(0, 22 * unit - Math.hypot(b[0] - a[0], b[1] - a[1])) / 2;
  let pts = path.points.map((p) => add(p, off));
  pts = [add(pts[0], mul(u, -extra)), ...pts.slice(1, 6), add(pts[6], mul(u, extra))];
  if (isBack && !path.isPush) pts.reverse();
  const end = pts[6];
  const d = norm(sub(end, pts[0]));
  const h = 7 * unit;
  const n = [-d[1], d[0]];
  const base = sub(end, mul(d, h));
  const line = `M${f1(pts[0][0])} ${f1(pts[0][1])}Q${f1(2 * pts[3][0] - (pts[0][0] + base[0]) / 2)} ${f1(2 * pts[3][1] - (pts[0][1] + base[1]) / 2)} ${f1(base[0])} ${f1(base[1])}`;
  const head = [end, add(base, mul(n, h * 0.65)), sub(base, mul(n, h * 0.65))].map((p) => `${f1(p[0])},${f1(p[1])}`).join(' ');
  return (
    <g data-arrow="" opacity="0.95">
      <path d={line} fill="none" stroke="#0b0f17" strokeWidth={6 * unit} strokeLinecap="round" opacity="0.55" />
      <path d={line} fill="none" stroke="#4fd1ff" strokeWidth={3 * unit} strokeLinecap="round" />
      <polygon points={head} fill="#4fd1ff" />
    </g>
  );
}

// Ce qu'il faut avoir sous la main, d'après le décor du dessin.
export function thingsFor(id) {
  const has = new Set((FIGURES[id]?.props || []).map((p) => p.k));
  return [has.has('box') && 'une marche', has.has('bench') && 'une chaise stable', has.has('wall') && 'un mur'].filter(Boolean);
}

export function muscleList(fig) {
  return [...(fig?.m || []).map((k) => ({ key: k, primary: true })), ...(fig?.m2 || []).map((k) => ({ key: k, primary: false }))]
    .filter((x) => MUSCLES[x.key]);
}

/**
 * id : identifiant d'exercice (ou d'étape de mobilité) ; animate : boucle animée ; still : pose montrée sans animation.
 */
export function ExerciseFigure({ id, animate = true, size, bg = true, radius = 20, style, label, phase: fixed, aids = false, speed = 1 }) {
  const fig = FIGURES[id];
  const gid = useId().replace(/:/g, '');
  const moving = fixed == null && animate && fig && fig.poses.length > 1 && !reduceMotion();
  const now = useClock(moving);
  if (!fig) return null;
  const period = ((fig.period || 2.6) / speed) * 1000 * (fig.loop ? fig.poses.length / 2 : 1);
  const phase = fixed != null ? fixed : moving ? (now % period) / period : fig.still ?? 0.5;
  const ref = makeRef(fig);
  const pose = moving ? naturalPose(fig, phase) : poseAt(fig, phase);
  const j = place(fig, pose, ref);
  const p0 = { ...DEF, ...fig.poses[0] };
  const ghostJ = !moving && fixed == null && fig.poses.length > 1 ? place(fig, p0, ref) : null;
  const j0 = place(fig, p0, ref);
  const muscles = muscleList(fig).map(({ key, primary }) => ({ key, ...MUSCLES[key], color: primary ? C.muscle : C.muscle2 }));
  const strength = moving ? effortAt(fig, phase) : 1;
  const props = fig.props || [];
  const back = props.filter((p) => ['box', 'bench', 'wall', 'bar'].includes(p.k));
  const fore = props.filter((p) => !['box', 'bench', 'wall', 'bar'].includes(p.k));
  // Ombre au sol sous les points d'appui.
  const contacts = Object.keys(JR).filter((k) => j[k][1] + JR[k] > FLOOR - 7).map((k) => j[k][0]);
  const unit = ref.vb[3] / H;
  const zoom = aids && ZOOM[id];
  // Loupe centrée entre les deux positions, pour que le pied n'en sorte pas.
  const near = zoom ? [j0, place(fig, poseAt(fig, 0.5), ref)].flatMap((q) => (zoom === 'hip' ? [q.hip] : [q.ankleN, q.toeN])) : [];
  const mid = zoom ? [0, 1].map((n) => (Math.min(...near.map((q) => q[n])) + Math.max(...near.map((q) => q[n]))) / 2) : null;
  const shadow = contacts.length ? [Math.min(...contacts) - 10, Math.max(...contacts) + 10] : null;
  return (
    <svg viewBox={ref.vb.map((v) => v.toFixed(1)).join(' ')} width={size} height={size ? (size * H) / W : undefined} role="img" aria-label={label || fig.alt || 'Illustration du mouvement'}
      style={{ display: 'block', width: size ? undefined : '100%', borderRadius: radius, ...style }}>
      <defs>
        <radialGradient id={`${gid}-bg`} cx="50%" cy="35%" r="80%">
          <stop offset="0%" stopColor="#1f2636" />
          <stop offset="100%" stopColor="#0d1018" />
        </radialGradient>
        <linearGradient id={`${gid}-floor`} x1="0" x2="1">
          <stop offset="0%" stopColor="#3a4358" stopOpacity="0" />
          <stop offset="50%" stopColor="#56617a" />
          <stop offset="100%" stopColor="#3a4358" stopOpacity="0" />
        </linearGradient>
        <filter id={`${gid}-glow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id={`${gid}-soft`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
        <radialGradient id={`${gid}-shadow`}>
          <stop offset="0%" stopColor="#000" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      {bg && <rect x={ref.vb[0]} y={ref.vb[1]} width={ref.vb[2]} height={ref.vb[3]} fill={`url(#${gid}-bg)`} />}
      <line x1={ref.vb[0] + 8} y1={FLOOR} x2={ref.vb[0] + ref.vb[2] - 8} y2={FLOOR} stroke={`url(#${gid}-floor)`} strokeWidth="2" />
      {shadow && <ellipse cx={(shadow[0] + shadow[1]) / 2} cy={FLOOR + 1} rx={(shadow[1] - shadow[0]) / 2 + 6} ry="4.5" fill={`url(#${gid}-shadow)`} />}
      <g id={`${gid}-scene`}>
      {back.map((pr, i) => <Prop key={`b${i}`} pr={pr} j={j} j0={j0} />)}
      {ghostJ && <Body j={ghostJ} fig={fig} pose={p0} muscles={[]} gid={gid} ghost />}
      {fore.filter((p) => p.at?.endsWith('F') || p.from?.endsWith('F')).map((pr, i) => <Prop key={`f${i}`} pr={pr} j={j} j0={j0} faint />)}
      <Body j={j} fig={fig} pose={pose} muscles={muscles} strength={strength} gid={gid} />
      {fore.filter((p) => !(p.at?.endsWith('F') || p.from?.endsWith('F'))).map((pr, i) => <Prop key={`n${i}`} pr={pr} j={j} j0={j0} />)}
      </g>
      {aids && <Arrow id={id} isBack={phase > 0.5} unit={unit} />}
      {zoom && <Loupe gid={gid} at={mid} ref0={ref} unit={unit} isRight={j0.hip[0] < ref.vb[0] + ref.vb[2] / 2 - 2 || back.some((p) => p.k === 'wall' && j0[p.at][0] < j0.hip[0])} half={zoom === 'hip' ? 27 : 22} />}
    </svg>
  );
}

// Loupe : la même scène, agrandie autour d'une articulation, dans un coin libre de l'image.
function Loupe({ gid, at, ref0, unit, isRight, half }) {
  const r = 40 * unit;
  const cx = isRight ? ref0.vb[0] + ref0.vb[2] - r - 8 * unit : ref0.vb[0] + r + 8 * unit;
  const cy = ref0.vb[1] + r + 8 * unit;
  return (
    <g data-loupe="">
      <clipPath id={`${gid}-loupe`}><circle cx={cx} cy={cy} r={r} /></clipPath>
      <circle cx={at[0]} cy={at[1]} r={half} fill="none" stroke="#4fd1ff" strokeWidth={1.4 * unit} strokeDasharray={`${3 * unit} ${3 * unit}`} opacity="0.7" />
      <circle cx={cx} cy={cy} r={r} fill="#161c29" />
      <g clipPath={`url(#${gid}-loupe)`}>
        <g transform={`translate(${cx} ${cy}) scale(${(r / half).toFixed(3)}) translate(${f1(-at[0])} ${f1(-at[1])})`}>
          <line x1={at[0] - 60} x2={at[0] + 60} y1={FLOOR} y2={FLOOR} stroke="#56617a" strokeWidth="1" />
          <use href={`#${gid}-scene`} />
        </g>
      </g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#4fd1ff" strokeWidth={2 * unit} />
    </g>
  );
}

// Pour les tests : positions des articulations à une phase donnée.
export function figureJoints(id, phase) {
  const fig = FIGURES[id];
  return place(fig, poseAt(fig, phase), makeRef(fig));
}
