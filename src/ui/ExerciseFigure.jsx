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

const DEF = { t: 0, hd: 0, n: [0, 0, 0], f: [0, 0, 0], a: [8, 15], b: [-8, 15], lift: 0 };

// Résout un membre à deux segments vers une cible (genou / coude du côté du « pôle »).
function ik(o, target, l1, l2, pole) {
  const d0 = [target[0] - o[0], target[1] - o[1]];
  const dist = Math.min(Math.hypot(d0[0], d0[1]) || 0.001, l1 + l2 - 0.01);
  const u = [d0[0] / (Math.hypot(d0[0], d0[1]) || 1), d0[1] / (Math.hypot(d0[0], d0[1]) || 1)];
  const cosA = Math.max(-1, Math.min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist)));
  const a = Math.acos(cosA);
  const rot = (v, t) => [v[0] * Math.cos(t) - v[1] * Math.sin(t), v[0] * Math.sin(t) + v[1] * Math.cos(t)];
  const c1 = add(o, mul(rot(u, a), l1));
  const c2 = add(o, mul(rot(u, -a), l1));
  const score = (c) => (c[0] - o[0]) * pole[0] + (c[1] - o[1]) * pole[1];
  const mid = score(c1) >= score(c2) ? c1 : c2;
  const end = add(o, mul(u, dist));
  return [mid, end];
}
const angleOf = (a, b) => (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI; // 0 = vers le bas, 90 = vers l'avant

// Pose → articulations. Origine : le point d'ancrage au sol si la pose donne hipAt, sinon la hanche.
function solve(p, view) {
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
  const leg = (o, spec, at, foot, s, pole) => {
    let knee; let ankle; let sa;
    if (at) {
      [knee, ankle] = ik(o, at, LEN.thigh, LEN.shin, pole || legPole || [s, 0]);
      sa = angleOf(knee, ankle);
    } else {
      knee = add(o, mul(dirDown(spec[0]), LEN.thigh));
      sa = spec[0] - spec[1];
      ankle = add(knee, mul(dirDown(sa), LEN.shin));
    }
    const fa = foot != null ? foot : front ? sa + 75 * s + (spec?.[2] || 0) : sa + 90 + (spec?.[2] || 0);
    const toe = add(ankle, mul(dirDown(fa), front ? 7 : LEN.foot));
    return { knee, ankle, toe };
  };
  const arm = (o, spec, at, pole) => {
    if (at) { const [elbow, hand] = ik(o, at, LEN.upper, LEN.fore, pole || [-1, 0.3]); return { elbow, hand }; }
    const elbow = add(o, mul(dirDown(spec[0]), LEN.upper));
    const hand = add(elbow, mul(dirDown(spec[0] + spec[1]), LEN.fore));
    return { elbow, hand };
  };
  const ln = leg(hipN, p.n, p.nAt, p.nFoot, 1, poles.n);
  const lf = leg(hipF, p.f, p.fAt, p.fFoot, -1, poles.f);
  const an = arm(shN, p.a, p.aAt, poles.a);
  const af = arm(shF, p.b, p.bAt, poles.b);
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
function place(fig, p, ref) {
  const j = solve(p, fig.view);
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
  const hold = 0.18;
  k = Math.min(1, Math.max(0, (k - hold / 2) / (1 - hold)));
  k = 0.5 - Math.cos(Math.PI * k) / 2;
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
    const f = (t) => { if (t - last > 32) { last = t; setNow(t); } };
    subs.add(f);
    if (!raf) raf = requestAnimationFrame(tick);
    return () => { subs.delete(f); };
  }, [active]);
  return now;
}

// ---------- dessin ----------
const C = { near: '#e9eef7', far: '#7d889e', shade: '#b9c3d6', hair: '#2b3242', muscle: '#ff6a3d', muscle2: '#ffb347', prop: '#4a5468', propHi: '#8f9bb3', band: '#7ee081' };

function Limb({ a, b, r, color, hi = true }) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  let n = [-dy / len, dx / len];
  if (n[1] > 0) n = mul(n, -1);
  const o = mul(n, r * 0.38);
  return (
    <g>
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={r * 2} strokeLinecap="round" />
      {hi && <line x1={a[0] + o[0]} y1={a[1] + o[1]} x2={b[0] + o[0]} y2={b[1] + o[1]} stroke="#fff" strokeOpacity="0.35" strokeWidth={r * 0.7} strokeLinecap="round" />}
    </g>
  );
}

function Torso({ j, front, color }) {
  const n = j.tN;
  const hw = front ? [12, 12] : [8, 11];
  const sw = front ? [20, 20] : [10, 8];
  const pts = [add(j.hip, mul(n, hw[0])), add(j.sh, mul(n, sw[0])), add(j.sh, mul(n, -sw[1])), add(j.hip, mul(n, -hw[1]))];
  const d = `M${pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L')} Z`;
  return (
    <g>
      <path d={d} fill={color} stroke={color} strokeWidth="9" strokeLinejoin="round" />
      <circle cx={j.hip[0]} cy={j.hip[1]} r={front ? 12 : 11} fill={color} />
    </g>
  );
}

function Head({ j, color, front }) {
  const up = [j.head[0] - j.neckTop[0], j.head[1] - j.neckTop[1]];
  const ul = Math.hypot(up[0], up[1]) || 1;
  const back = front ? add(j.head, mul(up, 2.6 / ul)) : add(j.head, add(mul(j.face, -2.2), mul(up, 1.2 / ul)));
  return (
    <g>
      <line x1={j.sh[0]} y1={j.sh[1]} x2={j.neckTop[0]} y2={j.neckTop[1]} stroke={color} strokeWidth="8" strokeLinecap="round" />
      <circle cx={back[0]} cy={back[1]} r={11} fill={C.hair} />
      <circle cx={j.head[0]} cy={j.head[1]} r={10} fill={color} />
    </g>
  );
}

// Segments : [début, fin, rayon] pour chaque zone musculaire.
function segOf(j, name, side) {
  const N = side === 'n';
  switch (name) {
    case 'thigh': return [N ? j.hipN : j.hipF, N ? j.kneeN : j.kneeF, RAD.thigh, 'leg'];
    case 'shin': return [N ? j.kneeN : j.kneeF, N ? j.ankleN : j.ankleF, RAD.shin, 'leg'];
    case 'foot': return [N ? j.ankleN : j.ankleF, N ? j.toeN : j.toeF, RAD.foot, 'leg'];
    case 'upper': return [N ? j.shN : j.shF, N ? j.elbowN : j.elbowF, RAD.upper, 'leg'];
    case 'fore': return [N ? j.elbowN : j.elbowF, N ? j.handN : j.handF, RAD.fore, 'leg'];
    case 'torso': return [j.hip, j.sh, RAD.torso, 'torso'];
    default: return null;
  }
}

function MuscleGlow({ j, spec, strength, far, gid, front }) {
  const out = [];
  if (front && !far && (spec.key === 'moyen_fessier' || spec.key === 'fessiers')) {
    return (
      <g opacity={0.95 * strength} filter={`url(#${gid}-glow)`}>
        {[1, -1].map((s) => { const c = add(j.hip, mul(j.tN, s * 13)); return <ellipse key={s} cx={c[0]} cy={c[1] - 2} rx="4.5" ry="8" fill={spec.color} />; })}
      </g>
    );
  }
  spec.parts.forEach(([seg, t0, t1, side0, wf = 1], i) => {
    const side = front && seg === 'torso' ? 0 : side0;
    if (front && seg === 'torso' && far) return;
    const sides = seg === 'torso' ? ['n'] : far ? ['f'] : ['n'];
    sides.forEach((s) => {
      const g = segOf(j, seg, s);
      if (!g) return;
      const [a, b, r, kind] = g;
      const d = [b[0] - a[0], b[1] - a[1]];
      const len = Math.hypot(d[0], d[1]) || 1;
      // Normale « avant » : pour les membres, vers l'avant quand le segment pend vers le bas.
      const nrm = kind === 'torso' ? j.tN : [d[1] / len, -d[0] / len];
      const o = mul(nrm, side * r * 0.5);
      const p0 = add(add(a, mul(d, t0)), o);
      const p1 = add(add(a, mul(d, t1)), o);
      out.push(
        <line key={`${i}${s}`} x1={p0[0]} y1={p0[1]} x2={p1[0]} y2={p1[1]} stroke={spec.color} strokeWidth={r * 1.15 * wf}
          strokeLinecap="round" opacity={(far ? 0.45 : 0.95) * strength} filter={`url(#${gid}-glow)`} />,
      );
    });
  });
  return <g>{out}</g>;
}

function Prop({ pr, j, j0, faint }) {
  const P = (at, dx = 0, dy = 0, cur = false) => { const s = (cur ? j : j0)[at]; return [s[0] + dx, s[1] + dy]; };
  const op = faint ? 0.5 : 1;
  switch (pr.k) {
    case 'dumbbell': { const h = j[pr.at]; return <g opacity={op}><circle cx={h[0]} cy={h[1]} r="8" fill={C.prop} stroke={C.propHi} strokeWidth="2" /><circle cx={h[0]} cy={h[1]} r="3" fill={C.propHi} /></g>; }
    case 'plate': { const h = add(j[pr.at], [pr.dx || 0, pr.dy || 0]); return <g opacity={op}><circle cx={h[0]} cy={h[1]} r="17" fill={C.prop} stroke={C.propHi} strokeWidth="2.5" /><circle cx={h[0]} cy={h[1]} r="4" fill={C.propHi} /></g>; }
    case 'kb': { const h = j[pr.at]; return <g opacity={op}><path d={`M${h[0] - 6} ${h[1] + 2} Q${h[0]} ${h[1] - 8} ${h[0] + 6} ${h[1] + 2}`} stroke={C.propHi} strokeWidth="3" fill="none" /><circle cx={h[0]} cy={h[1] + 11} r="10" fill={C.prop} stroke={C.propHi} strokeWidth="2" /></g>; }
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

function Body({ j, fig, muscles, strength, gid, ghost }) {
  const front = fig.view === 'front';
  const nc = ghost ? '#ffffff' : C.near;
  const fc = ghost ? '#ffffff' : (front ? C.shade : C.far);
  const hi = !ghost;
  const m = (far) => !ghost && muscles.map((sp) => <MuscleGlow key={sp.key + far} j={j} spec={sp} strength={strength} far={far} gid={gid} front={front} />);
  return (
    <g opacity={ghost ? 0.13 : 1}>
      <Limb a={j.shF} b={j.elbowF} r={RAD.upper} color={fc} hi={hi} />
      <Limb a={j.elbowF} b={j.handF} r={RAD.fore} color={fc} hi={hi} />
      <Limb a={j.hipF} b={j.kneeF} r={RAD.thigh} color={fc} hi={hi} />
      <Limb a={j.kneeF} b={j.ankleF} r={RAD.shin} color={fc} hi={hi} />
      <Limb a={j.ankleF} b={j.toeF} r={RAD.foot} color={fc} hi={hi} />
      {!front && m(true)}
      <Torso j={j} front={front} color={nc} />
      <Head j={j} color={nc} front={front} />
      <Limb a={j.hipN} b={j.kneeN} r={RAD.thigh} color={nc} hi={hi} />
      <Limb a={j.kneeN} b={j.ankleN} r={RAD.shin} color={nc} hi={hi} />
      <Limb a={j.ankleN} b={j.toeN} r={RAD.foot} color={nc} hi={hi} />
      {front && m(true)}
      {m(false)}
      <Limb a={j.shN} b={j.elbowN} r={RAD.upper} color={nc} hi={hi} />
      <Limb a={j.elbowN} b={j.handN} r={RAD.fore} color={nc} hi={hi} />
      {!ghost && muscles.filter((sp) => sp.parts.some((p) => p[0] === 'upper' || p[0] === 'fore')).map((sp) => (
        <MuscleGlow key={`${sp.key}arm`} j={j} spec={{ ...sp, parts: sp.parts.filter((p) => p[0] === 'upper' || p[0] === 'fore') }} strength={strength} far={false} gid={gid} />
      ))}
    </g>
  );
}

export function muscleList(fig) {
  return [...(fig?.m || []).map((k) => ({ key: k, primary: true })), ...(fig?.m2 || []).map((k) => ({ key: k, primary: false }))]
    .filter((x) => MUSCLES[x.key]);
}

/**
 * id : identifiant d'exercice (ou d'étape de mobilité) ; animate : boucle animée ; still : pose montrée sans animation.
 */
export function ExerciseFigure({ id, animate = true, size, bg = true, radius = 20, style, label, phase: fixed }) {
  const fig = FIGURES[id];
  const gid = useId().replace(/:/g, '');
  const moving = fixed == null && animate && fig && fig.poses.length > 1 && !reduceMotion();
  const now = useClock(moving);
  if (!fig) return null;
  const period = (fig.period || 2.6) * 1000 * (fig.loop ? fig.poses.length / 2 : 1);
  const phase = fixed != null ? fixed : moving ? (now % period) / period : fig.still ?? 0.5;
  const ref = makeRef(fig);
  const pose = poseAt(fig, phase);
  const j = place(fig, pose, ref);
  const peak = fig.poses.length > 1 ? place(fig, { ...DEF, ...fig.poses[fig.ghost ?? (fig.poses.length - 1)] }, ref) : null;
  const ghostJ = moving ? peak : fig.poses.length > 1 ? place(fig, { ...DEF, ...fig.poses[0] }, ref) : null;
  const j0 = place(fig, { ...DEF, ...fig.poses[0] }, ref);
  const muscles = muscleList(fig).map(({ key, primary }) => ({ key, ...MUSCLES[key], color: primary ? C.muscle : C.muscle2 }));
  const strength = moving ? effortAt(fig, phase) : 1;
  const props = fig.props || [];
  const back = props.filter((p) => ['box', 'bench', 'wall', 'bar'].includes(p.k));
  const fore = props.filter((p) => !['box', 'bench', 'wall', 'bar'].includes(p.k));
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
        <radialGradient id={`${gid}-shadow`}>
          <stop offset="0%" stopColor="#000" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      {bg && <rect x={ref.vb[0]} y={ref.vb[1]} width={ref.vb[2]} height={ref.vb[3]} fill={`url(#${gid}-bg)`} />}
      <line x1={ref.vb[0] + 8} y1={FLOOR} x2={ref.vb[0] + ref.vb[2] - 8} y2={FLOOR} stroke={`url(#${gid}-floor)`} strokeWidth="2" />
      {!fig.hang && <ellipse cx={j.hip[0]} cy={FLOOR + 2} rx="52" ry="5" fill={`url(#${gid}-shadow)`} />}
      {back.map((pr, i) => <Prop key={`b${i}`} pr={pr} j={j} j0={j0} />)}
      {ghostJ && <Body j={ghostJ} fig={fig} muscles={[]} gid={gid} ghost />}
      {fore.filter((p) => p.at?.endsWith('F') || p.from?.endsWith('F')).map((pr, i) => <Prop key={`f${i}`} pr={pr} j={j} j0={j0} faint />)}
      <Body j={j} fig={fig} muscles={muscles} strength={strength} gid={gid} />
      {fore.filter((p) => !(p.at?.endsWith('F') || p.from?.endsWith('F'))).map((pr, i) => <Prop key={`n${i}`} pr={pr} j={j} j0={j0} />)}
    </svg>
  );
}
