// The hand of the god: one skin sculpted from soft blobs on 21 bones, with nails that grow into claws.
// Same size and place as agreed in README.md: about 4.5 m long, fingers along +z, palm down, a left hand (thumb at -x).
// The origin is the place where it grips, just below the palm. Good and evil are one geometry (aEvil), blended by uAlign.

import * as T from 'three';
import { withAlign } from '../kit/index.js';
import { clamp, lerp, seeded, ss } from '../kit/random.js';
import { makeField, noise, sculpt, touch } from './creature/sculpt.js';

const PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z), Y = V(0, 1, 0);
const CELL = 0.063;

// ---- anatomy: joints in the rest pose (fingers straight and a little apart)

/** Index, middle, ring, little finger: knuckle, direction outwards, lengths of the three bones, radius. The thumb is given by its joints. */
const FINGERS = [
  { at: [-0.58, 0.07, 0.62], yaw: -0.2, len: [0.86, 0.54, 0.42], r: 0.158 },
  { at: [-0.19, 0.11, 0.72], yaw: -0.06, len: [0.95, 0.62, 0.44], r: 0.163 },
  { at: [0.2, 0.08, 0.64], yaw: 0.09, len: [0.89, 0.58, 0.43], r: 0.155 },
  { at: [0.55, -0.01, 0.44], yaw: 0.27, len: [0.7, 0.42, 0.38], r: 0.134 },
  { joints: [[-0.4, -0.13, -0.72], [-0.88, -0.25, -0.14], [-1.2, -0.28, 0.42], [-1.36, -0.28, 0.86]], up: [-0.62, 0.75, -0.25], r: 0.185 },
].map((f) => {
  const dir = f.yaw === undefined ? null : V(Math.sin(f.yaw), 0, Math.cos(f.yaw)), P = f.joints ? f.joints.map((p) => V(...p)) : [V(...f.at)];
  if (dir) for (const l of f.len) P.push(P.at(-1).clone().addScaledVector(dir, l));
  const D = [0, 1, 2].map((i) => P[i + 1].clone().sub(P[i]).normalize());
  // up: towards the nail; axis: a positive turn bends the finger
  const N = D.map((d) => { const n = V(...(f.up ?? [0, 1, 0])); return n.addScaledVector(d, -n.dot(d)).normalize(); });
  return { ...f, P, D, N, A: D.map((d, i) => N[i].clone().cross(d).normalize()), L: [0, 1, 2].map((i) => P[i].distanceTo(P[i + 1])) };
});
const THUMB = FINGERS[4];

/** Bones. cup2 and cup3 fold the outer side of the palm. */
const JOINTS = {
  arm: { at: [0, 0, -1.6], to: [0, 0, -1.05] }, palm: { at: [0, 0, -1.05], to: [0, 0, 0.6], parent: 'arm' },
  cup2: { at: [0.05, 0, -0.8], to: [0.2, 0, 0.6], parent: 'palm' }, cup3: { at: [0.18, 0, -0.8], to: [0.55, 0, 0.4], parent: 'palm' },
};
FINGERS.forEach((f, n) => [0, 1, 2].forEach((i) => { JOINTS[`f${n}${i}`] = { at: f.P[i].toArray(), to: f.P[i + 1].toArray(), parent: i ? `f${n}${i - 1}` : ['palm', 'palm', 'cup2', 'cup3', 'palm'][n] }; }));
const NAMES = Object.keys(JOINTS);

/** Place along a finger: s from the root joint, i the bone, up -1 palm side … 1 nail side, dist to the axis */
function along(f, x, y, z) {
  let best = null;
  for (let i = 0; i < 3; i++) {
    const a = f.P[i], d = f.D[i], X = x - a.x, Yy = y - a.y, Z = z - a.z, s = X * d.x + Yy * d.y + Z * d.z, t = clamp(s, 0, f.L[i]), dist = Math.hypot(X - d.x * t, Yy - d.y * t, Z - d.z * t);
    if (!best || dist < best.dist - 1e-6) best = { i, s, dist, up: clamp((X * f.N[i].x + Yy * f.N[i].y + Z * f.N[i].z) / f.r, -1, 1), side: X * f.A[i].x + Yy * f.A[i].y + Z * f.A[i].z };
  }
  return best;
}
/** Signed distance along the finger from joint i. */
const past = (f, i, x, y, z) => (x - f.P[i].x) * f.D[i].x + (y - f.P[i].y) * f.D[i].y + (z - f.P[i].z) * f.D[i].z;

/** Bone weights from the place alone, so that they are smooth over all blobs. */
function weigh(x, y, z) {
  const w = {}, add = (n, k) => { if (k > 0) w[n] = (w[n] || 0) + k; };
  const own = FINGERS.map((f, n) => { const a = along(f, x, y, z); return n === 4 ? 0 : 1 / (0.02 + a.dist) ** 7; }), sum = own.reduce((a, b) => a + b, 0);
  const hand = ss(-1.32, -0.86, z), thumbAt = along(THUMB, x, y, z);
  // the thumb takes the ball of the palm and part of the web with it
  const further = ss(-0.15, 0.45, past(THUMB, 1, x, y, z)), thumb = ss(-0.1, 0.42, past(THUMB, 0, x, y, z)) * ss(lerp(0.74, 0.46, further), lerp(0.2, 0.25, further), thumbAt.dist) * hand;
  const t1 = ss(-0.15, 0.17, past(THUMB, 1, x, y, z)) * ss(0.5, 0.3, thumbAt.dist), t2 = ss(-0.12, 0.12, past(THUMB, 2, x, y, z)) * t1;
  add('f40', thumb * (1 - t1)); add('f41', thumb * (t1 - t2)); add('f42', thumb * t2);
  let base = 0;
  FINGERS.slice(0, 4).forEach((f, n) => {
    const k = (own[n] / sum) * hand * (1 - thumb); if (k < 0.004) return;
    const a = along(f, x, y, z), c = lerp(0.3, 0.04, (a.up + 1) / 2), s0 = past(f, 0, x, y, z), e = 0.1 + f.r * 0.15;
    const a0 = ss(c - 0.2, c + 0.2, s0), a1 = ss(-e, e, past(f, 1, x, y, z)), a2 = ss(-e * 0.85, e * 0.85, past(f, 2, x, y, z));
    add(`f${n}0`, k * a0 * (1 - a1)); add(`f${n}1`, k * a1 * (1 - a2)); add(`f${n}2`, k * a1 * a2); base += k * (1 - a0);
  });
  const c2 = ss(0, 0.22, x), c3 = ss(0.2, 0.55, x), fold = ss(-0.85, -0.2, z);
  add('cup3', base * c3 * fold); add('cup2', base * (c2 - c3) * fold); add('palm', base * (1 - c2 * fold)); add('arm', 1 - hand);
  const top = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4);
  return Object.fromEntries(top);
}

// ---- clay

/** Blobs of the hand; e = 0 good (full, soft), 1 evil (gaunt, all bone and tendon). */
function clay(e) {
  const list = [], thin = lerp(1, 0.76, e);
  const put = (a, ra, b, rb, k = 0.1, o = {}) => { // sx and sy squeeze around a; the end is corrected so that it stays in place
    const { sx = 1, sy = 1 } = o; a = a.toArray ? a.toArray() : a; b = b && (b.toArray ? b.toArray() : b);
    list.push({ a, ra, b: b && [a[0] + (b[0] - a[0]) / sx, a[1] + (b[1] - a[1]) / sy, b[2]], rb, k, sx, sy, cut: o.cut, tag: 'skin', bones: ['palm'], weight: weigh });
  };
  // forearm and wrist: two bones side by side, tendons below, the little knob on the outside
  for (const s of [-1, 1]) put([s * 0.2, 0, -0.98], lerp(0.31, 0.27, e), [s * 0.23, 0, -2.2], lerp(0.36, 0.32, e), 0.2, { sy: 0.92 });
  put([0.43, 0.17, -1.2], lerp(0.1, 0.13, e), null, undefined, 0.16);
  for (const [x, X] of [[-0.12, -0.2], [0.03, 0.05]]) put([x, lerp(-0.27, -0.25, e), -1.75], 0.045, [X, -0.22, -0.95], 0.045, 0.07);
  // bones of the palm, tendons from the wrist to each knuckle
  FINGERS.slice(0, 4).forEach((f, n) => {
    const p = f.P[0], w = [p.x * 0.55, 0.02 + (n === 1 ? 0.03 : 0), -0.92];
    put(w, lerp(0.25, 0.2, e), [p.x, p.y - 0.06, p.z - 0.05], lerp(0.205, 0.165, e), 0.22);
    put([p.x * 0.3, lerp(0.225, 0.215, e), -0.85], 0.03, [p.x * 0.97, p.y + lerp(0.1, 0.13, e), p.z - 0.06], 0.042, lerp(0.1, 0.045, e));
  });
  put([-0.47, -0.1, 0.42], lerp(0.2, 0.14, e), [0.42, -0.13, 0.26], lerp(0.19, 0.13, e), 0.2); // pads below the knuckles
  put([0.4, -0.13, -0.72], lerp(0.25, 0.17, e), [0.5, -0.15, 0.06], lerp(0.22, 0.15, e), 0.2); // outer edge of the hand
  put([-0.4, -0.2, -0.68], lerp(0.23, 0.16, e), [-0.72, -0.29, -0.16], lerp(0.255, 0.17, e), 0.2); // ball of the thumb
  put([-0.76, -0.17, -0.02], lerp(0.12, 0.07, e), [-0.62, -0.06, 0.3], lerp(0.12, 0.07, e), 0.24); // skin between thumb and index
  FINGERS.slice(0, 3).forEach((f, n) => { // webs
    const g = FINGERS[n + 1], a = f.P[0].clone().addScaledVector(f.D[0], 0.3), b = g.P[0].clone().addScaledVector(g.D[0], 0.34 - n * 0.02);
    a.y -= 0.05; b.y -= 0.05; put(a, 0.085, b, 0.085, 0.13);
  });
  FINGERS.forEach((f, n) => {
    const { P, N, D, L, r } = f, th = n === 4, at = (i, t, up = 0) => P[i].clone().addScaledVector(D[i], L[i] * t).addScaledVector(N[i], up * r);
    const R = th ? [1.12, 0.98, 0.9, 0.62] : [1.07, 0.95, 0.83, 0.62];
    // shafts, each a bit thinner in its middle
    const shaft = (i, from, r0, r1, waist, k) => {
      if (!e) return put(at(i, from), r0, at(i, 1), r1, k);
      put(at(i, from), r0 * thin, at(i, 0.5), r * waist, k); put(at(i, 0.5), r * waist, at(i, 1), r1 * 0.9, 0.06);
    };
    shaft(0, th ? 0.1 : 0, r * R[0], r * R[1], 0.76, th ? 0.16 : 0.12); shaft(1, 0, r * R[1], r * R[2], 0.72, 0.06);
    put(at(2, 0), r * R[2] * lerp(1, 0.97, e), at(2, 0.94, -0.12), r * lerp(R[3], 0.45, e), 0.06);
    // soft cushions on the inside
    if (!th) put(at(0, 0.45, -0.32), r * 0.72 * thin, at(0, 0.8, -0.26), r * 0.7 * thin, 0.09);
    if (th) put(at(1, 0.3, -0.25), r * 0.8 * thin, at(1, 0.72, -0.22), r * 0.74 * thin, 0.09);
    else put(at(1, 0.3, -0.27), r * 0.7 * thin, at(1, 0.7, -0.25), r * 0.66 * thin, 0.08);
    put(at(2, 0.34, -0.3), r * 0.66 * thin, at(2, 0.72, -0.28), r * (th ? 0.68 : 0.6) * thin, 0.09);
    // knuckles: round when good, sharp when evil
    if (!th) put(at(0, 0, 0.42), r * lerp(0.82, 0.62, e), at(0, 0.1, 0.36), r * lerp(0.7, 0.5, e), lerp(0.16, 0.08, e));
    else put(at(1, 0, 0.18), r * 0.92, null, undefined, 0.12);
    put(at(th ? 2 : 1, 0, 0.12), r * lerp(0.86, 0.8, e), null, undefined, lerp(0.12, 0.07, e));
    if (e) {
      const spur = (i, h, w) => put(at(i, -0.02, h - 0.35), r * w, at(i, -0.1, h + 0.12), r * 0.08, 0.06);
      if (!th) spur(0, 1.25, 0.38); spur(1, 1.2, 0.34); spur(2, 1.0, 0.28);
    }
  });
  return list;
}

// ---- painted skin

const C = (h) => new T.Color(h), PAINT = {
  back: C('#dfa878'), palm: C('#f4c9a4'), flush: C('#dd7f5e'), deep: C('#b9704a'), light: C('#f7d9b2'),
  ash: C('#5b5e60'), ashPalm: C('#767a7c'), bone: C('#a2a7aa'), night: C('#12151b'), slate: C('#34383e'),
};
/** Warmth of a place: knuckles, finger tips and the balls of the palm carry more blood. */
function tones(x, y, z, ny) {
  let warm = 0, tip = 0, knuckle = 0;
  FINGERS.forEach((f, n) => {
    const a = along(f, x, y, z); if (a.dist > f.r * 2.2) return;
    const near = ss(f.r * 2.2, f.r * 1.3, a.dist), up = ss(-0.1, 0.7, a.up);
    [0, 1, 2].forEach((i) => { if (n === 4 && !i) return; const d = past(f, i, x, y, z); knuckle = Math.max(knuckle, Math.exp(-((d / (i ? 0.1 : 0.15)) ** 2)) * up * near * [0.75, 1, 0.75][i]); });
    if (a.i === 2) tip = Math.max(tip, ss(0.35, 1, a.s / f.L[2]) * near);
    warm = Math.max(warm, near * 0.15);
  });
  const pads = ny < 0 ? Math.max(Math.exp(-((x + 0.62) ** 2 + (z + 0.4) ** 2) * 6), Math.exp(-((x - 0.5) ** 2 * 9 + (z + 0.3) ** 2 * 3)), Math.exp(-((z - 0.42) ** 2) * 22) * 0.8) : 0;
  return { warm: warm + pads * 0.42, tip, knuckle };
}
function coat(p) {
  const { x, y, z, ny } = p, t = tones(x, y, z, ny), side = ss(0.35, -0.45, ny), n = noise(x * 3, y * 3, z * 3) - 0.5, m = noise(x * 9 + 7, y * 9, z * 9) - 0.5;
  const c = PAINT.back.clone().lerp(PAINT.palm, side * 0.9).lerp(PAINT.flush, clamp(t.knuckle * 0.5 + t.tip * 0.42 + t.warm * 0.6)).lerp(n > 0 ? PAINT.light : PAINT.deep, Math.abs(n) * 0.5 + Math.abs(m) * 0.16);
  return { color: c, fur: 0 };
}
function ashen(x, y, z, ny) {
  const t = tones(x, y, z, ny), side = ss(0.35, -0.45, ny), n = noise(x * 2.4 + 3, y * 2.4, z * 2.4) - 0.5;
  let far = 0; for (const f of FINGERS) { const a = along(f, x, y, z); if (a.dist < f.r * 1.7) far = Math.max(far, f === THUMB ? ss(1, 2.1, a.i + a.s / f.L[a.i]) : ss(0.7, 2.7, a.i + a.s / f.L[a.i])); }
  return PAINT.ash.clone().lerp(PAINT.ashPalm, side).lerp(PAINT.slate, clamp(n * 1.3)).lerp(PAINT.night, far * 0.82).lerp(PAINT.bone, t.knuckle * 0.55);
}

/**
 * Fine lines in one picture, seen from above (left half) and from below (right half).
 * Red: relief, green: golden lines of the good hand, blue: veins of the evil hand.
 */
const MAP = { x: -1.62, z: -2.4, w: 2.7, h: 5.4 };
function skinMap() {
  if (typeof document === 'undefined') return null; // tests run without a page
  const W = 1024, H = 2048, c = document.createElement('canvas'), g = c.getContext('2d'), { rr } = seeded(5);
  c.width = W * 2; c.height = H;
  g.fillStyle = '#b00000'; g.fillRect(0, 0, W * 2, H); g.lineCap = g.lineJoin = 'round';
  let half = 0;
  const X = (x) => ((x - MAP.x) / MAP.w + half) * W, Z = (z) => ((z - MAP.z) / MAP.h) * H, unit = H / MAP.h;
  const curve = (pts) => { // smooth line through points [x, z]
    const q = new T.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z))).getPoints(pts.length * 9); g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z)))); g.stroke(); };
  const dent = (pts, w, k) => { g.globalCompositeOperation = 'multiply'; for (const [f, a] of [[3.2, 0.25], [1.8, 0.4], [0.8, 0.8]]) { g.lineWidth = w * f * unit; const v = Math.round(255 * (1 - k * a)); g.strokeStyle = `rgb(${v},255,255)`; curve(pts); } };
  const glow = (pts, w, rgb) => { g.globalCompositeOperation = 'lighter'; for (const [f, a] of [[4, 0.12], [2, 0.2], [0.9, 0.9]]) { g.lineWidth = w * f * unit; g.strokeStyle = `rgb(${rgb.map((v) => Math.round(v * a)).join()})`; curve(pts); } };
  /** Line that gets thinner */
  const taper = (pts, w) => { const q = new T.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z))).getPoints(48); g.globalCompositeOperation = 'lighten'; for (const [f, v] of [[4, 34], [2.2, 85], [1, 255]]) { g.strokeStyle = `rgb(0,0,${v})`; q.forEach((p, i) => { if (!i) return; g.lineWidth = w * f * unit * (1 - i / 60); g.beginPath(); g.moveTo(X(q[i - 1].x), Z(q[i - 1].z)); g.lineTo(X(p.x), Z(p.z)); g.stroke(); }); } };
  const dot = (x, z, r, rgb) => { g.globalCompositeOperation = 'lighter'; for (const [f, a] of [[2.2, 0.2], [1, 0.8]]) { g.fillStyle = `rgb(${rgb.map((v) => Math.round(v * a)).join()})`; g.beginPath(); g.arc(X(x), Z(z), r * f * unit, 0, 7); g.fill(); } };
  /** Point on finger n seen from above: bone i, share t, offset across in radii; up 1 nail side, -1 inside */
  const at = (n, i, t, across, up) => { const f = FINGERS[n], p = f.P[i].clone().addScaledVector(f.D[i], f.L[i] * t).addScaledVector(f.N[i], up * f.r * 0.8).addScaledVector(f.A[i], across * f.r); return [p.x, p.z]; };
  // pores
for (const o of [0, 1]) { half = o; g.globalCompositeOperation = 'source-over'; g.lineWidth = 1.5; for (let i = 0; i < 9000; i++) { const x = rr(0, W - 14) + o * W, y = rr(0, H), a = rr(-0.6, 0.6) + (i % 3 ? 0.9 : -0.9); g.strokeStyle = i % 2 ? 'rgba(200,0,0,.3)' : 'rgba(150,0,0,.3)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * 12, y + Math.cos(a) * 12); g.stroke(); } }

  // smooth skin between thumb and index, it stretches a lot
  for (const o of [0, 1]) { half = o; const x = X(-0.66), z = Z(0.08), R = 0.42 * unit, q = g.createRadialGradient(x, z, 0, x, z, R); q.addColorStop(0, 'rgba(176,0,0,1)'); q.addColorStop(0.6, 'rgba(176,0,0,1)'); q.addColorStop(1, 'rgba(176,0,0,0)'); g.globalCompositeOperation = 'source-over'; g.fillStyle = q; g.save(); g.beginPath(); g.rect(o * W, 0, W, H); g.clip(); g.fillRect(x - R, z - R, 2 * R, 2 * R); g.restore(); }

  half = 0; const GOLD = [0, 255, 0], ICE = [0, 0, 255];
  FINGERS.forEach((f, n) => {
    const th = n === 4;
    // folds over the knuckles: a small eye shape with finer lines around it
    for (const [i, k] of th ? [[2, 1]] : [[1, 1], [2, 0.6]]) for (let j = -3; j <= 3; j++) { const s = 0.052 * j / f.L[i] * (i === 2 ? 0.75 : 1), b = -0.05 * Math.sign(j) * (3.4 - Math.abs(j)) / 3 / f.L[i]; dent([at(n, i, s * 0.6, -0.78, 1), at(n, i, s - b * 0.55, 0, 1), at(n, i, s * 0.6, 0.78, 1)], j ? 0.011 : 0.015, (j ? 0.15 : 0.26) * k); }
    // rim around the nail
    dent([at(n, 2, 1, -0.62, 1), at(n, 2, 0.55, -0.68, 1), at(n, 2, 0.3, -0.45, 1), at(n, 2, 0.24, 0, 1), at(n, 2, 0.3, 0.45, 1), at(n, 2, 0.55, 0.68, 1), at(n, 2, 1, 0.62, 1)], 0.018, 0.5);
    // a golden line runs from the wrist along every finger and ends in dots
    const [kx, kz] = [f.P[0].x, f.P[0].z];
    if (!th) {
      glow([[(n - 1.5) * 0.1, -0.2], [lerp((n - 1.5) * 0.1, kx, 0.55), lerp(-0.2, kz, 0.42)], [kx, kz - 0.17], at(n, 0, 0, 0, 1), at(n, 0, 0.5, 0, 1), at(n, 0, 0.8, 0, 1)], 0.017, GOLD);
      for (const o of [-1, 1]) glow([[kx, kz - 0.17], [kx + o * 0.075, kz - 0.04], [kx + o * 0.05, kz + 0.08], [kx, kz + 0.19]], 0.011, GOLD);
    } else glow([[-0.3, -0.62], [-0.5, -0.64], [-0.74, -0.42], at(4, 1, 0.05, 0.3, 1), at(4, 1, 0.45, -0.1, 1), at(4, 1, 0.78, 0, 1)], 0.017, GOLD);
    const e = th ? 1 : 0; dot(...at(n, e, 0.9, 0, 1), 0.02, GOLD);
    for (const s of [-1, 1]) glow([at(n, e, 0.5, -0.1, 1), at(n, e, 0.58, s * 0.35, 1), at(n, e, 0.72, s * 0.42, 1)], 0.01, GOLD);
    [0.3, 0.44, 0.56].forEach((t, i) => dot(...at(n, 1 + e, th ? 0.02 + t * 0.22 : t, 0, 1), 0.02 - i * 0.004, GOLD));
  });
  // a sun on the back of the hand
  const sx = 0, sz = -0.5; for (const o of [-1, 0, 1]) glow([[o * 0.09, -0.86 + Math.abs(o) * 0.05], [o * 0.2, -1.08], [o * 0.13, -1.3], [o * 0.24, -1.55]], 0.014, GOLD); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, l = i % 2 ? 0.24 : 0.31; glow([[sx + Math.sin(a) * 0.17, sz + Math.cos(a) * 0.17], [sx + Math.sin(a + 0.03) * (l + 0.17) / 2, sz + Math.cos(a + 0.03) * (l + 0.17) / 2], [sx + Math.sin(a) * l, sz + Math.cos(a) * l]], 0.011, GOLD); }
  glow(Array.from({ length: 25 }, (_, i) => [sx + Math.sin(i / 24 * 2 * PI) * 0.125, sz + Math.cos(i / 24 * 2 * PI) * 0.125]), 0.013, GOLD); dot(sx, sz, 0.045, GOLD);

  // veins: they wander from the wrist to the fingers and split
  const vein = (x, z, a, len, w, depth) => {
    const pts = [[x, z]]; for (let i = 0; i < 6; i++) { a += rr(-0.42, 0.42); a *= 0.86; x += Math.sin(a) * len / 6; z += Math.cos(a) * len / 6; pts.push([x, z]); if (depth && i > 0 && i < 5 && rr(0, 1) < 0.42) vein(x, z, a + (rr(0, 1) < 0.5 ? -0.6 : 0.6), len * rr(0.25, 0.42), w * 0.6, depth - 1); }
    taper(pts, w);
  };
  for (const [x, a] of [[-0.32, -0.36], [-0.08, -0.12], [0.12, 0.16], [0.34, 0.26]]) vein(x, -2.35, 0, 1.3, 0.017, 0), vein(x * 0.9, -1.12, a * 1.5, 1.55, 0.019, 2);
  FINGERS.forEach((f, n) => { for (const s of [-0.35, 0.4]) glow(n === 4 ? [[-0.42, -0.62 + s * 0.12], at(4, 0, 0.8, s * 0.8, 1), at(4, 1, 0.3, s * 1.1, 1), at(4, 1, 0.7, s * 0.6, 1), at(4, 2, 0.1, s * 1.1, 1)] : [at(n, 0, -0.09, s * 0.2, 1), at(n, 0, 0.17, s * 0.9, 1), at(n, 0, 0.45, s * 1.5, 1), at(n, 0, 0.85, s * 0.9, 1), at(n, 1, 0.15, s * 1.7, 1), at(n, 1, 0.6, s * 0.7, 1), at(n, 2, 0.1, s * 1.3, 1)], 0.009, ICE); });

  half = 1;
  const life = [[-0.6, 0.16], [-0.33, 0.06], [-0.16, -0.22], [-0.12, -0.55], [-0.2, -0.86]], head = [[-0.6, 0.18], [-0.25, 0.08], [0.1, -0.1], [0.42, -0.36]], heart = [[0.7, 0.14], [0.38, 0.2], [0, 0.26], [-0.26, 0.44]], fate = [[0.03, -0.8], [0.04, -0.4], [-0.04, 0.05], [-0.12, 0.3]];
  for (const [l, k] of [[life, 0.62], [head, 0.52], [heart, 0.55], [fate, 0.3]]) dent(l, 0.02, k);
  for (let i = 0; i < 26; i++) { const x = rr(-0.5, 0.55), z = rr(-0.8, 0.4), a = rr(-0.9, 0.9), l = rr(0.08, 0.2); dent([[x, z], [x + Math.sin(a) * l, z + Math.cos(a) * l]], 0.007, 0.2); }
  for (const z of [-1.05, -1.13]) dent([[-0.5, z - 0.02], [0, z + 0.05], [0.5, z]], 0.014, 0.42);
  FINGERS.forEach((f, n) => {
    const bars = n === 4 ? [[1, 0.02, 0.4], [2, -0.04, 0.5], [2, 0.08, 0.3]] : [[0, 0.42, 0.4], [0, 0.49, 0.2], [1, -0.04, 0.42], [1, 0.05, 0.22], [2, 0, 0.38]];
    for (const [i, t, k] of bars) dent([at(n, i, t + 0.03, -1.1, -1), at(n, i, t - 0.03, 0, -1), at(n, i, t + 0.03, 1.1, -1)], 0.014, k);
    for (let j = 1; j <= 6; j++) { const q = j / 6; dent([at(n, 2, 0.5 - q * 0.1, -q * 0.75, -1), at(n, 2, 0.62 + q * 0.2, -q * 0.6, -1), at(n, 2, 0.66 + q * 0.32, 0, -1), at(n, 2, 0.62 + q * 0.2, q * 0.6, -1), at(n, 2, 0.5 - q * 0.1, q * 0.75, -1)], 0.006, 0.13); } // finger print
  });
  glow(life, 0.01, [0, 150, 0]); glow(heart, 0.01, [0, 150, 0]); glow(head, 0.01, [0, 110, 0]);
  for (const l of [life, head, heart, fate]) glow(l, 0.012, [0, 0, 150]);
  const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 8; return t;
}

/** Nail that grows into a claw: rings around a middle line, tip closed. */
function nail(f, n, field) {
  const RING = 12, ROWS = 9, P = [], E = [], ix = [], { N, D, A, L, r } = f, d = D[2], up = N[2], ax = A[2], half = r * (n === 4 ? 0.64 : 0.6), foot = f.P[2].clone().addScaledVector(d, L[2] * 0.3), len = L[2] * 0.72 + r * 0.24;
  for (let j = 0; j < ROWS; j++) {
    const v = j / (ROWS - 1), base = foot.clone().addScaledVector(d, v * len), wide = half * (0.8 + 0.2 * ss(0, 0.3, v)) * Math.sqrt(1 - 0.62 * ss(0.68, 1, v)) * (j ? 1 : 0.86);
    // claw: leaves the finger tip, bends down and gets thin
    const s = v * 0.86, bend = ss(0.15, 1, v) * 0.95, cr = r * 0.62 * (1 - v) ** 0.62 * (1 - 0.1 * v) + 0.004, mid = f.P[2].clone().addScaledVector(d, L[2] * 0.42 + s * Math.cos(bend * 0.45)).addScaledVector(up, r * 0.34 + s * 0.24 * (1 - v) - bend * bend * 0.3);
    const cu = up.clone().multiplyScalar(Math.cos(bend)).addScaledVector(d, Math.sin(bend));
    for (let i = 0; i < RING; i++) {
      const a = i / RING * 2 * PI, u = Math.sin(a), top = Math.cos(a), across = Math.sign(u) * Math.abs(u) ** 0.8;
      const q = base.clone().addScaledVector(ax, across * wide).addScaledVector(up, r * 1.7), hit = touch(field, q, up.clone().negate());
      const floor = f.P[2].clone().addScaledVector(d, hit.clone().sub(f.P[2]).dot(d)), h = clamp(hit.clone().sub(floor).dot(up), r * 0.2, r), rim = 0.94 - across * across * 0.2;
      P.push(...floor.addScaledVector(ax, across * wide).addScaledVector(up, Math.max(h, r * (rim - 0.36 * v)) * (top > -0.05 ? 1 : 0.85) + (top > -0.05 ? 0.008 + top * 0.022 : -0.02) - (j ? 0 : 0.03)).toArray());
      E.push(...mid.clone().addScaledVector(ax, u * cr * 0.82).addScaledVector(cu, top * cr * (top > 0 ? 1.1 : 0.8)).toArray());
      if (j) { const o = (j - 1) * RING, k = (i + 1) % RING; ix.push(o + i, o + RING + i, o + k, o + k, o + RING + i, o + RING + k); }
    }
  }
  for (const [o, flip] of [[0, 0], [(ROWS - 1) * RING, 1]]) for (let i = 1; i < RING - 1; i++) ix.push(o, ...(flip ? [o + i + 1, o + i] : [o + i, o + i + 1]));
  const normals = (p) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g.attributes.normal.array; };
  const count = P.length / 3; return { P, E, PN: normals(P), EN: normals(E), ix, count, v: Array.from({ length: count }, (_, i) => Math.floor(i / RING) / (ROWS - 1)), bone: NAMES.indexOf(`f${n}2`) };
}

/** The skin that a worker has made (render/extras.js); every hand gets a copy. */
let made = /** @type {T.BufferGeometry|null} */ (null);
export function giveSkin(geometry) { made = geometry; }
/** Skin and nails in one skinned geometry: a third of a second of work, plain numbers. */
export function skinGeometry() {
  const { geometry: g, field } = sculpt({ blobs: clay(0), joints: JOINTS, bounds: [[-1.68, -0.72, -2.7], [1.32, 0.5, 2.98]], cell: CELL, coat });
  const a = g.attributes, gaunt = makeField(clay(1)), nails = FINGERS.map((f, n) => nail(f, n, field));
  const old = a.position.count, keep = new Int32Array(old).fill(-1), ix = [], src = g.index.array; let n = 0;
  for (let i = 0; i < src.length; i += 3) { if (Math.min(a.position.getZ(src[i]), a.position.getZ(src[i + 1]), a.position.getZ(src[i + 2])) < -2.3) continue; for (let k = 0; k < 3; k++) { const v = src[i + k]; if (keep[v] < 0) keep[v] = n++; ix.push(keep[v]); } }
  const N = n + nails.reduce((s, q) => s + q.count, 0), make = (k, K = Float32Array) => new K(N * k);
  const pos = make(3), nor = make(3), col = make(3), si = make(4, Uint16Array), sw = make(4), ev = make(3), en = make(3), ec = make(3), more = make(4), p = V(), q = V(), e = 0.02, cells = new Map();
  const local = (x, y, z) => { const c = [x, y, z].map((v) => Math.floor(v * 6)), key = c.join(); if (!cells.has(key)) cells.set(key, gaunt.local(...c.map((v) => (v + 0.5) / 6), 0.17)); return cells.get(key); };
  for (let v = 0; v < old; v++) {
    const i = keep[v]; if (i < 0) continue;
    p.fromBufferAttribute(a.position, v); q.fromBufferAttribute(a.normal, v);
    p.toArray(pos, i * 3); q.toArray(nor, i * 3); for (let k = 0; k < 3; k++) col[i * 3 + k] = a.color.array[v * 3 + k]; for (let k = 0; k < 4; k++) { si[i * 4 + k] = a.skinIndex.array[v * 4 + k]; sw[i * 4 + k] = a.skinWeight.array[v * 4 + k]; }
    ashen(p.x, p.y, p.z, q.y).toArray(ec, i * 3);
    // bones stand out when a joint bends: which joint, how far
    let joint = 0, push = 0; FINGERS.forEach((f, m) => { const s = along(f, p.x, p.y, p.z); if (s.dist > f.r * 1.9) return; for (let j = 0; j < 3; j++) { const k = Math.exp(-((past(f, j, p.x, p.y, p.z) / (f.r * 0.75)) ** 2)) * ss(0.15, 0.95, s.up) * (m === 4 && !j ? 0 : 1); if (k > push) { push = k; joint = m * 3 + j; } } });
    more.set([joint, push, 0, 0], i * 4);
    // nearest place on the evil hand
    const G = local(p.x, p.y, p.z), slope = () => { const d = G(p.x, p.y, p.z); q.set(G(p.x + e, p.y, p.z) - d, G(p.x, p.y + e, p.z) - d, G(p.x, p.y, p.z + e) - d).normalize(); return d; }, move = (d) => p.addScaledVector(q, -clamp(d, -0.12, 0.12));
    move(slope()); move(G(p.x, p.y, p.z)); slope();
    ev.set([p.x - pos[i * 3], p.y - pos[i * 3 + 1], p.z - pos[i * 3 + 2]], i * 3); q.toArray(en, i * 3);
  }
  const rose = C('#f2b59a'), pale = C('#fbdcc2'), moon = C('#fbe6cf'), black = C('#0d1119'), steel = C('#9fb4c6'), c = new T.Color();
  for (const o of nails) {
    for (let i = 0; i < o.count; i++) {
      const k = n + i, v = o.v[i]; for (let j = 0; j < 3; j++) { pos[k * 3 + j] = o.P[i * 3 + j]; nor[k * 3 + j] = o.PN[i * 3 + j]; en[k * 3 + j] = o.EN[i * 3 + j]; ev[k * 3 + j] = o.E[i * 3 + j] - o.P[i * 3 + j]; }
      c.copy(rose).lerp(moon, ss(0.22, 0.08, v) * 0.7).lerp(pale, ss(0.8, 0.9, v)).toArray(col, k * 3); c.copy(black).lerp(steel, ss(0.55, 1, v) * 0.75).toArray(ec, k * 3);
      si[k * 4] = o.bone; sw[k * 4] = 1; more.set([0, 0, 1, v], k * 4);
    }
    for (const i of o.ix) ix.push(n + i); n += o.count;
  }
  g.dispose(); const out = new T.BufferGeometry(), set = (name, arr, k) => out.setAttribute(name, new T.BufferAttribute(arr, k));
  set('position', pos, 3); set('normal', nor, 3); set('color', col, 3); set('skinIndex', si, 4); set('skinWeight', sw, 4); set('aEvil', ev, 3); set('aEvilN', en, 3); set('aEvilC', ec, 3); set('aMore', more, 4); out.setIndex(ix);
  return out;
}

const patch = (text, at, more) => { if (!text.includes(at)) throw new Error(`three changed: ${at}`); return text.replace(at, more); };

/** Shader of the skin. uBend: how far each joint is bent (0..1). */
function skinMaterial(U) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = `attribute vec3 aEvilN, aEvilC; attribute vec4 aMore; uniform float uBend[15]; varying vec3 vRest, vRestN, vEvilC; varying vec2 vNail;\n${s.vertexShader}`;
    s.vertexShader = patch(s.vertexShader, '#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vRestN = normal; objectNormal = normalize(mix(aEvilN, normal, smoothstep(0.15, 0.75, uAlign)) + vec3(0.0, 1e-5, 0.0));`);
    s.vertexShader = patch(s.vertexShader, '#include <skinning_vertex>', `vRest = position; vEvilC = aEvilC; vNail = aMore.zw;
      transformed += objectNormal * aMore.y * uBend[int(aMore.x + 0.5)] * 0.03;
      #include <skinning_vertex>`);
    s.fragmentShader = `uniform sampler2D uMap; uniform float uTime, uGlow, uHasMap; varying vec3 vRest, vRestN, vEvilC; varying vec2 vNail;
      vec3 lines(vec3 p) {
        vec2 q = vec2((p.x - ${MAP.x.toFixed(3)}) / ${MAP.w.toFixed(3)} * 0.5, (p.z - ${MAP.z.toFixed(3)}) / ${MAP.h.toFixed(3)});
        return mix(texture2D(uMap, q + vec2(0.5, 0.0)).rgb, texture2D(uMap, q).rgb, smoothstep(-0.25, 0.2, vRestN.y));
      }
      float flake(vec3 p) { vec3 c = floor(p * 44.0); return fract(sin(dot(c, vec3(12.99, 78.23, 37.72))) * 43758.55) * 0.85 + 0.075 + 0.07 * sin(p.x * 9.0 + uTime * 0.9) * sin(p.y * 11.0 - uTime * 0.7); }
      ${s.fragmentShader}`;
    s.fragmentShader = patch(s.fragmentShader, '#include <color_fragment>', `
      // the arm ends inside the bracelet, whose cap closes it
      if (vRest.z < -1.8) discard;
      float edge = 1.0 - smoothstep(-2.2, -1.86, vRest.z);
      vec3 ink = lines(vRest) * uHasMap; ink.gb = smoothstep(0.05, 0.9, ink.gb) * smoothstep(0.1, 0.5, abs(vRestN.y)); ink *= 1.0 - vNail.x;
      float warm = smoothstep(0.12, 0.88, vAlign), relief = (ink.r - 0.69) * (1.0 - vNail.x) * uHasMap * smoothstep(0.05, 0.45, abs(vRestN.y)), golden = smoothstep(0.4, 0.95, warm), icy = 1.0 - smoothstep(0.05, 0.6, warm);
      diffuseColor.rgb = mix(vEvilC, vColor.rgb, warm) * clamp(1.0 + relief * mix(1.5, 1.15, warm), 0.35, 1.2);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.27, 0.03), ink.g * 0.8 * golden);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.2, 0.34), ink.b * 0.8 * icy); diffuseColor.rgb *= 1.0 - edge * 0.9;`);
    s.fragmentShader = patch(s.fragmentShader, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(0.4, 0.54, warm), mix(0.16, 0.26, warm), vNail.x);');
    s.fragmentShader = patch(s.fragmentShader, '#include <normal_fragment_maps>', `
      { // relief of folds and pores, independent of the size of the hand
        vec3 dx = dFdx(vRest), dy = dFdy(vRest), px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
        float size = length(px) / max(length(dx), 1e-6), h = lines(vRest).r, hx = lines(vRest + dx).r - h, hy = lines(vRest + dy).r - h;
        vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection;
        vec3 bent = abs(det) * normal - sign(det) * (hx * r1 + hy * r2) * size * 0.05 * uHasMap * (1.0 - vNail.x) * smoothstep(0.05, 0.45, abs(vRestN.y));
        if (dot(bent, bent) > 1e-20) normal = normalize(bent);
      }`);
    s.fragmentShader = patch(s.fragmentShader, '#include <emissivemap_fragment>', `
      vec3 eye = normalize(vViewPosition); float rim = pow(1.0 - clamp(dot(eye, normal), 0.0, 1.0), 3.0), flow = 0.62 + 0.38 * sin(vRest.z * 4.0 - uTime * 2.2);
      vec3 gold = vec3(1.0, 0.62, 0.16), ice = vec3(0.16, 0.58, 1.0);
      totalEmissiveRadiance += mix(vec3(0.1, 0.24, 0.4) * 0.55, vec3(0.62, 0.24, 0.1) * 0.5, warm) * rim * (1.0 - vNail.x * 0.5);
      totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(0.05, 0.07, 0.1), vec3(0.13, 0.06, 0.03), warm);
      totalEmissiveRadiance += gold * ink.g * golden * (0.34 * flow + uGlow * 1.5) + ice * ink.b * icy * (0.62 * flow + uGlow * 1.8);
      totalEmissiveRadiance += mix(ice, gold, warm) * (edge * 1.1 + vNail.x * uGlow * smoothstep(0.3, 1.0, vNail.y) * 0.7 + vNail.x * (1.0 - warm) * smoothstep(0.6, 1.0, vNail.y) * 0.25);`);
  };
  m.customProgramCacheKey = () => 'god-hand';
  return withAlign(m, { align: U.uAlign });
}

// ---- jewellery

const BAND = { z: -1.62, x: 0.62, y: 0.405 };
/** Join parts { p, e, ix, uv?, c } (places good and evil as flat lists) */
function solid(parts) {
  const P = [], E = [], UV = [], K = [], ix = []; for (const o of parts) { const n = P.length / 3; P.push(...o.p); E.push(...o.e); UV.push(...(o.uv ?? new Array(o.p.length / 3 * 2).fill(0.02))); for (let i = 0; i < o.p.length / 3; i++) K.push(o.kind ?? 0); for (const i of o.ix) ix.push(n + i); }
  const shape = (p) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }, g = shape(P), h = shape(E);
  g.setAttribute('aEvil', new T.Float32BufferAttribute(E.map((v, i) => v - P[i]), 3)); g.setAttribute('aEvilN', h.attributes.normal); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setAttribute('aKind', new T.Float32BufferAttribute(K, 1)); return g;
}
/** Grid of rows × ring points, closed around the ring. */
const grid = (rows, ring, at, wrap = true) => { const p = [], e = [], ix = []; for (let j = 0; j < rows; j++) for (let i = 0; i < ring; i++) { const [a, b] = at(j, i); p.push(...a); e.push(...(b ?? a)); if (j && (wrap || i < ring - 1)) { const o = (j - 1) * ring, k = (i + 1) % ring; ix.push(o + i, o + k, o + ring + i, o + k, o + ring + k, o + ring + i); } } return { p, e, ix }; };

function braceletGeometry() {
  // cross-section of the band: [out, along]; evil has a sharp ridge
  const good = [[0.0, -0.2], [0.035, -0.225], [0.075, -0.2], [0.075, -0.165], [0.03, -0.14], [0.03, 0.14], [0.075, 0.165], [0.075, 0.2], [0.035, 0.225], [0.0, 0.2]];
  const evil = [[0.0, -0.24], [0.02, -0.3], [0.1, -0.25], [0.05, -0.19], [0.05, -0.14], [0.05, 0.14], [0.05, 0.19], [0.1, 0.25], [0.02, 0.3], [0.0, 0.24]];
  const SEG = 41, on = (a, o, z) => [Math.sin(a) * (BAND.x + o), Math.cos(a) * (BAND.y + o), BAND.z + z], around = (i) => i / (SEG - 1) * 2 * PI;
  const band = grid(good.length, SEG, (j, i) => { const a = around(i), wave = Math.abs(Math.sin(a * 5)) ** 3 * (j < 4 ? -0.05 : j > 5 ? 0.05 : 0); return [on(a, ...good[j]), on(a, evil[j][0], evil[j][1] + wave)]; }, false);
  band.uv = good.flatMap((_, j) => Array.from({ length: SEG }, (_, i) => [i / (SEG - 1) * 10, j < 5 ? j * 0.01 : 1 - (9 - j) * 0.01]).flat());
  // ten studs: round stones when good, spikes when evil
  // the cap closes the arm towards the player: nobody looks into a hollow wrist
  const CAP = [[1, -0.19], [0.97, -0.245], [0.86, -0.275], [0.82, -0.255], [0.6, -0.315], [0.32, -0.355], [0, -0.365]], end = (a, f, z) => [Math.sin(a) * (BAND.x + 0.01) * f, Math.cos(a) * (BAND.y + 0.01) * f, BAND.z + z];
  const parts = [band, grid(CAP.length, SEG - 1, (j, i) => { const a = -i / (SEG - 1) * 2 * PI, [f, z] = CAP[j]; return [end(a, f, z), end(a, f, z - (j > 3 ? 0.05 : 0.03))]; })];
  for (let n = 0; n < 10; n++) {
    const a = (n + 0.5) / 10 * 2 * PI, out = V(Math.sin(a) / BAND.x, Math.cos(a) / BAND.y, 0).normalize(), side = V(-out.y, out.x, 0), c = V(...on(a, 0.02, 0)), big = n % 2 ? 0.8 : 1;
    const prof = [[0.085, 0], [0.09, 0.022], [0.065, 0.05], [0.035, 0.064], [0.0, 0.066]], spike = [[0.1, -0.02], [0.075, 0.06], [0.05, 0.14], [0.026, 0.24], [0, 0.36]], ringAt = ([r, h]) => (b) => c.clone().addScaledVector(side, Math.cos(b) * r * big).add(V(0, 0, Math.sin(b) * r * big)).addScaledVector(out, h * big).toArray();
    parts.push({ ...grid(5, 11, (j, i) => { const b = -i / 11 * 2 * PI; return [ringAt(prof[j])(b), ringAt(spike[j])(b)]; }), kind: 1 });
  }
  const g = solid(parts), fix = (k) => { const N = g.attributes[k]; for (let j = 0; j < good.length; j++) { const a = j * SEG, b = a + SEG - 1, v = V().fromBufferAttribute(N, a).add(V().fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } }; fix('normal'); fix('aEvilN');
  return g;
}

/** Charm on two links, hangs along -y: a small sun that becomes a cold star. */
function charmGeometry() {
  const link = (y, turn, r) => grid(12, 5, (j, i) => { const a = j / 11 * 2 * PI, b = i / 5 * 2 * PI, q = r + Math.cos(b) * 0.018, x = Math.sin(a) * q * 0.72, z = Math.sin(b) * 0.018; return [[turn ? z : x, y + Math.cos(a) * q, turn ? -x : z]]; });
  const prof = [[0, 0.05], [0.07, 0.045], [0.085, 0.02], [0.12, 0.028], [0.13, 0], [0.12, -0.028], [0.085, -0.02], [0.07, -0.045], [0, -0.05]], c = -0.42;
  const disc = grid(prof.length, 14, (j, i) => { const a = i / 14 * 2 * PI, [r, h] = prof[j]; return [[h, c + Math.cos(a) * r, Math.sin(a) * r], [h * 1.3, c + Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55]]; }), parts = [link(-0.06, false, 0.075), link(-0.18, true, 0.075), disc];
  for (let n = 0; n < 8; n++) {
    const a = n / 8 * 2 * PI, l = [0.215, n % 4 ? n % 2 ? 0.2 : 0.27 : 0.4][0], L = n % 4 === 0 ? (n ? 0.5 : 0.27) : n % 2 ? 0.17 : 0.27, f = [Math.cos(a), Math.sin(a)], t = [-f[1], f[0]];
    const ray = (r0, r1, w) => (j, i) => { const r = j ? r1 : r0, k = j ? 0.004 : w, b = i / 4 * 2 * PI; return [Math.sin(b) * k * 0.7, c + f[0] * r + t[0] * Math.cos(b) * k, f[1] * r + t[1] * Math.cos(b) * k]; }, A = ray(0.115, l, 0.036), B = ray(0.03, L, 0.045);
    parts.push(grid(2, 4, (j, i) => [A(j, i), B(j, i)]));
  }
  return solid(parts);
}

/** Pattern of the band: rows of beads and a running wave between them. Red relief, green gilding. */
function bandMap() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'), g = c.getContext('2d'), s = 256; c.width = c.height = s; g.fillStyle = '#700000'; g.fillRect(0, 0, s, s); g.lineCap = 'round';
  for (const [w, col] of [[30, '#a00000'], [20, '#e09000'], [8, '#ffd000']]) { g.strokeStyle = g.fillStyle = col; g.lineWidth = w; for (const o of [-s, 0, s]) { g.beginPath(); g.moveTo(o - 10, 176); g.bezierCurveTo(o + 70, 190, o + 70, 70, o + 128, 70); g.bezierCurveTo(o + 185, 70, o + 180, 140, o + 135, 132); g.stroke(); g.beginPath(); g.moveTo(o + 128, 70); g.bezierCurveTo(o + 215, 60, o + 190, 190, o + 246, 176); g.stroke(); } for (let i = 0; i < 8; i++) for (const y of [24, 232]) { g.beginPath(); g.arc(i * 32 + 16, y, w * 0.42, 0, 7); g.fill(); } }
  const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.anisotropy = 8; return t;
}

function metalMaterial(U, map) {
  const m = new T.MeshStandardMaterial({ color: '#fff', metalness: 0.55, roughness: 0.34, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uBand: { value: map } });
    s.vertexShader = `attribute vec3 aEvilN; attribute float aKind; varying float vKind; varying vec2 vPat;\n${s.vertexShader}`;
    s.vertexShader = patch(s.vertexShader, '#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(mix(aEvilN, normal, smoothstep(0.15, 0.75, uAlign)) + vec3(0.0, 1e-5, 0.0)); vKind = aKind; vPat = uv;');
    s.fragmentShader = `uniform sampler2D uBand; uniform float uHasMap, uGlow; varying float vKind; varying vec2 vPat;\n${s.fragmentShader}`;
    s.fragmentShader = patch(s.fragmentShader, '#include <color_fragment>', `
      float warm = smoothstep(0.12, 0.88, vAlign); vec2 pat = texture2D(uBand, vPat).rg * uHasMap * step(vPat.y, 0.95) * step(0.05, vPat.y); float inner = step(0.05, vPat.y) * step(vPat.y, 0.95);
      vec3 bronze = mix(vec3(0.42, 0.2, 0.06), vec3(0.95, 0.58, 0.2), mix(0.75, pat.g, inner)), silver = mix(vec3(0.05, 0.07, 0.1), vec3(0.62, 0.7, 0.8), mix(0.8, pat.g, inner));
      diffuseColor.rgb = mix(silver, bronze, warm); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.5, 0.62, 0.75), vec3(0.05, 0.33, 0.42), warm), vKind);`);
    s.fragmentShader = patch(s.fragmentShader, '#include <normal_fragment_maps>', `
      if (inner > 0.5) { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 dx = dFdx(vPat), dy = dFdy(vPat); float h = pat.r, hx = texture2D(uBand, vPat + dx).r - h, hy = texture2D(uBand, vPat + dy).r - h, size = length(px) / max(length(dx * vec2(0.33, 0.28)), 1e-6);
        vec3 r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection; vec3 bent = abs(det) * normal - sign(det) * (hx * r1 + hy * r2) * size * 0.05 * uHasMap; if (dot(bent, bent) > 1e-20) normal = normalize(bent); }`);
    // metal needs something to mirror: a bright sky band above a dark horizon
    s.fragmentShader = patch(s.fragmentShader, '#include <emissivemap_fragment>', `
      vec3 mirror = reflect(-normalize(vViewPosition), normal); float shine = smoothstep(0.0, 0.5, mirror.y) * 0.4 + smoothstep(0.55, 0.75, mirror.y) * (1.0 - smoothstep(0.8, 0.95, mirror.y)) * 0.5;
      totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(0.6, 0.8, 1.1), vec3(1.0, 0.85, 0.6), warm) * shine * 0.7;
      totalEmissiveRadiance += mix(vec3(0.1, 0.4, 0.75), vec3(0.02, 0.2, 0.26), warm) * vKind * (0.25 + uGlow);`);
  };
  m.customProgramCacheKey = () => 'god-metal';
  return withAlign(m, { align: U.uAlign });
}

// ---- sparkles: golden specks that rise, or slow frost

const SPECKS = 22;
function sparkles(U) {
  const { rr } = seeded(9), g = new T.BufferGeometry(), P = [], S = [];
  for (let i = 0; i < SPECKS; i++) { const f = FINGERS[i % 5], p = i % 3 ? f.P[i % 2 + 1].clone().addScaledVector(f.D[2], rr(-0.2, 0.7)) : V(rr(-0.6, 0.6), 0, rr(-2.2, 0.2)); P.push(p.x + rr(-0.25, 0.25), p.y + rr(-0.1, 0.3), p.z); S.push(rr(0, 1), rr(0.6, 1.5), rr(0, 6.3)); }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aSeed', new T.Float32BufferAttribute(S, 3));
  const m = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 aSeed; uniform float uTime, uAlign, uGlow, uPixels; varying float vA; varying float vW;
      void main() { vW = smoothstep(0.12, 0.88, uAlign); float life = fract(uTime * mix(0.16, 0.28, vW) * aSeed.y + aSeed.x), way = mix(-0.5, 0.75, vW);
        vec3 p = position + vec3(sin(uTime * 1.3 + aSeed.z) * 0.14, life * way + mix(0.35, 0.1, vW), cos(uTime * 1.1 + aSeed.z * 2.0) * 0.12);
        vec4 e = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * e; float s = length(modelMatrix[0].xyz);
        vA = sin(life * 3.1416) * (0.55 + 0.45 * sin(uTime * 7.0 + aSeed.z)) * (0.75 + uGlow); gl_PointSize = uPixels * projectionMatrix[1][1] * s * mix(0.05, 0.062, vW) * aSeed.y * (1.0 + uGlow * 0.5) / max(0.1, gl_Position.w); }`,
    fragmentShader: `varying float vA; varying float vW; void main() { vec2 q = abs(gl_PointCoord - 0.5) * 2.0; float star = max(0.0, 1.0 - length(q)) * 0.35 + smoothstep(0.35, 0.0, sqrt(q.x) * sqrt(q.y) + length(q) * 0.3);
      gl_FragColor = vec4(mix(vec3(0.5, 0.82, 1.0), vec3(1.0, 0.74, 0.3), vW) * star * vA, 1.0); }` });
  const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 3; return o;
}

// ---- poses

/**
 * bend: per finger three joints (index, middle, ring, little finger); side: each finger sideways, 0 = parallel, positive to the outside;
 * thumb: [across the palm, away from the palm, roll, middle joint, tip]; cup: fold of the outer palm; wrist: bend and sway at the wrist;
 * pitch, yaw, roll of the arm; at: shift [up, forward]; glow
 */
export const POSES = {
  open: { bend: [[-0.03, 0.14, 0.09], [0.03, 0.2, 0.13], [0.07, 0.24, 0.16], [0.05, 0.26, 0.17]], side: [0.13, 0.03, 0.07, 0.2], thumb: [0.1, 0, 0, 0.14, 0.16], cup: 0.05, wrist: [-0.17, 0], pitch: 0.08, roll: 0, at: [0.46, -0.35], glow: 0 },
  grab: { bend: [[0.72, 0.92, 0.5], [0.8, 0.98, 0.55], [0.86, 1, 0.58], [0.88, 0.98, 0.58]], side: [0.07, 0, -0.01, 0], thumb: [0.42, -0.36, 0.5, 0.42, 0.45], cup: 0.28, wrist: [-0.2, 0], pitch: 0.12, roll: 0, at: [0.72, -0.5], glow: 0.1 },
  cursor: { bend: [[0.02, 0.07, 0.05], [1.08, 1.36, 0.78], [1.22, 1.38, 0.78], [1.30, 1.33, 0.75]], side: [0.02, 0.0, -0.02, -0.04], thumb: [0.46, -0.3, 0.6, 0.62, 0.72], cup: 0.2, wrist: [0.02, 0.06], pitch: 0.12, roll: -0.12, at: [0.75, -0.6], glow: 0.15 },
  point: { bend: [[0.02, 0.07, 0.05], [1.32, 1.62, 0.95], [1.42, 1.62, 0.95], [1.46, 1.55, 0.92]], side: [0.02, 0.0, -0.02, -0.04], thumb: [0.6, -0.3, 0.6, 0.62, 0.72], cup: 0.2, wrist: [0.02, 0.06], pitch: 0.12, roll: -0.12, at: [0.75, -0.6], glow: 0.15 },
  stroke: { bend: [[0.22, 0.22, 0.12], [0.25, 0.25, 0.14], [0.27, 0.26, 0.15], [0.27, 0.27, 0.15]], side: [0.06, 0.01, 0.03, 0.08], thumb: [0.15, 0, 0.1, 0.12, 0.1], cup: 0.1, wrist: [-0.16, 0], pitch: 0.16, roll: 0, at: [0.44, -0.4], glow: 0 },
  slap: { bend: [[-0.04, 0.05, 0.04], [-0.04, 0.05, 0.04], [-0.02, 0.06, 0.04], [0, 0.08, 0.05]], side: [0.02, 0, 0, 0.02], thumb: [-0.02, 0.12, -0.1, -0.05, -0.1], cup: 0, wrist: [-0.1, 0], pitch: 0.05, roll: -1.36, at: [0.7, -0.4], glow: 0.1 },
  pour: { bend: [[0.36, 0.34, 0.2], [0.42, 0.38, 0.22], [0.5, 0.42, 0.25], [0.58, 0.46, 0.28]], side: [0.01, 0, 0, 0], thumb: [0.18, -0.05, 0.2, 0.2, 0.15], cup: 0.42, wrist: [0.12, 0.1], pitch: 0.3, roll: -2.02, at: [0.55, -0.45], glow: 0.2 },
  carry: { bend: [[0.42, 0.42, 0.25], [0.46, 0.46, 0.28], [0.52, 0.48, 0.3], [0.6, 0.5, 0.3]], side: [0.08, 0.02, 0.02, 0.05], thumb: [0.1, -0.05, 0.15, 0.2, 0.2], cup: 0.38, wrist: [0.1, 0], pitch: 0.08, roll: -2.95, at: [-0.4, -0.3], glow: 0.1 },
  // laid around a creature: a warm curve, never a fist; the thumb lies along, it does not press
  hold: { bend: [[0.5, 0.66, 0.46], [0.55, 0.7, 0.48], [0.58, 0.72, 0.5], [0.58, 0.7, 0.5]], side: [0.1, 0.03, 0.05, 0.12], thumb: [0.12, 0.12, 0.1, 0.22, 0.2], cup: 0.3, wrist: [-0.14, 0], pitch: 0, roll: 0, at: [0.3, -0.25], glow: 0.15 },
  // a friendly poke with the first two fingers
  nudge: { bend: [[0.1, 0.16, 0.1], [0.14, 0.2, 0.12], [0.8, 1.0, 0.6], [0.95, 1.05, 0.62]], side: [0.02, 0, 0, 0.02], thumb: [0.4, -0.2, 0.4, 0.4, 0.4], cup: 0.2, wrist: [-0.1, 0], pitch: 0.2, roll: -0.5, at: [0.55, -0.5], glow: 0.1 },
  // palm up, the fingers wave it nearer
  call: { bend: [[0.3, 0.3, 0.2], [0.36, 0.34, 0.22], [0.42, 0.38, 0.24], [0.5, 0.42, 0.26]], side: [0.05, 0, 0.02, 0.08], thumb: [0.02, 0.1, 0, 0.1, 0.1], cup: 0.2, wrist: [0.1, 0], pitch: -0.25, roll: -2.75, at: [0.3, -0.4], glow: 0.35 },
  cast: { bend: [[0.02, 0.3, 0.22], [0.24, 0.48, 0.3], [0.32, 0.55, 0.34], [0.1, 0.4, 0.3]], side: [0.24, 0.06, 0.1, 0.36], thumb: [-0.05, 0.3, 0, 0.2, 0.35], cup: 0.12, wrist: [-0.78, 0], pitch: -0.32, roll: 0, at: [0.7, -0.5], glow: 1 },
};
/** Fingers start one after the other, the little finger first when it closes (s) */
const DELAY = [0.055, 0.035, 0.018, 0, 0.03];
/** Joint limits in radians */
export const LIMITS = { bend: [[-0.35, 1.6], [-0.08, 1.75], [-0.12, 1.2]], side: [-0.3, 0.55], thumb: [[-0.4, 0.95], [-0.8, 0.6], [-0.5, 0.9], [-0.25, 1], [-0.35, 1.2]] };

/** Flat list of all moving values, so that every one gets its own spring. */
const flat = (p, tense = 0) => [...p.bend.flat(), ...p.side, ...p.thumb, p.cup, ...p.wrist, p.pitch, p.yaw ?? 0, p.roll, ...p.at, p.glow + tense * 0.6];
const FINGER_OF = [...[0, 1, 2, 3].flatMap((n) => [n, n, n]), 0, 1, 2, 3, 4, 4, 4, 4, 4, 3, -1, -1, -1, -1, -1, -1, -1, -1];

// A custom finish replaces the entire bracelet, charm and sparkles for the local player.
export function createHand(finish = null) {
  const U = { uAlign: { value: 1 }, uTime: { value: 0 }, uGlow: { value: 0 }, uBend: { value: new Array(15).fill(0) }, uMap: { value: skinMap() }, uHasMap: { value: 0 }, uPixels: { value: 900 } };
  U.uHasMap.value = U.uMap.value ? 1 : 0;
  const object = new T.Group(), body = new T.Group(), B = {}; object.add(body);
  for (const n of NAMES) { B[n] = new T.Bone(); B[n].name = n; }
  for (const n of NAMES) { const { at, parent } = JOINTS[n], o = parent ? JOINTS[parent].at : [0, 0, 0]; B[n].position.set(at[0] - o[0], at[1] - o[1], at[2] - o[2]); (parent ? B[parent] : body).add(B[n]); }
  object.updateMatrixWorld(true);
  const look = finish?.(U.uMap.value);
  const skeleton = new T.Skeleton(NAMES.map((n) => B[n])), skin = new T.SkinnedMesh(made?.clone() ?? skinGeometry(), look?.material ?? skinMaterial(U)), depth = look ? null : withAlign(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), { align: U.uAlign });
  body.add(skin); skin.bind(skeleton, new T.Matrix4()); skin.name = 'skin';
  let pattern, metal, specks, hook;
  const arm = JOINTS.arm.at;
  if (look) {
    body.add(look.dust);
    skin.renderOrder = 30;
    skin.frustumCulled = false;
  } else {
    pattern = bandMap(); metal = metalMaterial(U, pattern); hook = new T.Group();
    const band = new T.Mesh(braceletGeometry(), metal), charm = new T.Mesh(charmGeometry(), metal);
    band.position.set(-arm[0], -arm[1], -arm[2]); B.arm.add(band, hook); hook.add(charm); charm.rotation.y = 1.1;
    specks = sparkles(U); body.add(specks);
    for (const o of [skin, band, charm]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.customDepthMaterial = depth; }
    specks.onBeforeRender = (r) => { U.uPixels.value = r.domElement.height * 0.5; };
  }
  const initial = look ? 'cursor' : 'open';
  const now = flat(POSES[initial]), speed = now.map(() => 0), goals = flat(POSES[initial]), swing = { x: 0, z: 0, vx: 0, vz: 0 }, last = V(), here = V(), q = new T.Quaternion(), q2 = new T.Quaternion(), down = V();
  let pose = initial, time = 0, since = 9, goal = 1, tension = 0, tense = 0, first = true;

  const apply = () => {
    let c = 0; const next = (lim) => clamp(now[c++], lim[0], lim[1]), bend = U.uBend.value;
    // idle: slow breathing and fingers that play a little, sometimes a ripple from the little finger to the index
    const calm = (pose === 'open' ? 1 : pose === 'cast' ? 0.8 : pose === 'stroke' || pose === 'carry' || pose === 'hold' ? 0.45 : 0.2) * (1 - tense), beat = (time * 0.17) % 1, breath = Math.sin(time * 1.5);
    const life = (n, i) => { const r = clamp((beat - 0.62 - (3 - n) * 0.032) / 0.13), ripple = Math.sin(r * PI) ** 2 * [0.34, 0.26, 0.12][i]; return calm * (Math.sin(time * 1.1 + n * 1.3) * 0.035 + Math.sin(time * 0.63 + n * 2.1 + i * 0.6) * 0.035 + ripple * (pose === 'open' ? 1 : 0.4)) + (pose === 'stroke' ? Math.sin(time * 5 - i * 0.7 - n * 0.25) * 0.1 : pose === 'call' ? (0.5 - 0.5 * Math.cos(time * 5.2 - i * 0.6 - n * 0.35)) * 0.62 : 0) + tense * (0.13 + Math.sin(time * 31 + n * 2.4) * 0.008); };
    const all = []; for (let n = 0; n < 4; n++) all.push([0, 1, 2].map((i) => clamp(now[c++] + life(n, i), ...LIMITS.bend[i])));
    all.forEach((b, n) => {
      const f = FINGERS[n], out = n === 0 ? -1 : 1, side = next(LIMITS.side) * out + calm * Math.sin(time * 0.8 + n) * 0.012;
      b.forEach((v, i) => { q.setFromAxisAngle(f.A[i], v); if (!i) q.premultiply(q2.setFromAxisAngle(Y, side - f.yaw)); B[`f${n}${i}`].quaternion.copy(q); bend[n * 3 + i] = ss(0.2, 1.4, v); });
    });
    const t = LIMITS.thumb.map((l) => next(l)), f = THUMB, m = calm * Math.sin(time * 0.9 + 4) * 0.03 + tense * 0.1;
    B.f40.quaternion.setFromAxisAngle(f.A[0], t[0] + m).premultiply(q.setFromAxisAngle(f.N[0], -t[1])).multiply(q2.setFromAxisAngle(f.D[0], -t[2]));
    B.f41.quaternion.setFromAxisAngle(f.A[1], t[3] + m); B.f42.quaternion.setFromAxisAngle(f.A[2], t[4] + m); bend[13] = ss(0.2, 1, t[3]) * 0.6; bend[14] = ss(0.2, 1.1, t[4]) * 0.8;
    const cup = now[c++]; B.cup2.quaternion.setFromAxisAngle(down.set(0.1, 0, 1).normalize(), -cup * 0.35); B.cup3.quaternion.setFromAxisAngle(down.set(0.25, 0, 1).normalize(), -cup * 0.8);
    const wave = pose === 'stroke' ? Math.sin(time * 5) : 0, [wx, wy, pitch, yaw, roll, up, ahead, glow] = now.slice(c), shake = tense * Math.sin(time * 27) * 0.006;
    B.palm.rotation.set(wx + wave * 0.13 + breath * 0.016 * (1 - tense) - tense * 0.36 + shake, wy + shake, 0);
    body.rotation.set(pitch - wave * 0.05 + tense * 0.12, yaw, roll);
    body.position.set(0, up + breath * 0.022 * (1 - tense), ahead + wave * 0.32 - tense * 0.28);
    U.uGlow.value = Math.max(0, glow * (0.85 + 0.15 * Math.sin(time * 4))); U.uTime.value = time;
    if (!hook) return;
    // the charm slides along the band to the lower thumb side and hangs down, whichever way the arm is turned
    q.copy(body.quaternion).invert(); down.set(0, -1, 0).applyQuaternion(q); const a = Math.atan2(down.x - 0.8, down.y);
    hook.position.set(Math.sin(a) * (BAND.x + 0.07) - arm[0], Math.cos(a) * (BAND.y + 0.07) - arm[1], BAND.z + 0.02 - arm[2]); down.set(swing.x, -1, swing.z).applyQuaternion(q).normalize(); hook.quaternion.setFromUnitVectors(V(0, -1, 0), down);
  };
  const step = (dt) => {
    time += dt; since += dt;
    const p = POSES[pose], want = flat(p, tense); // the slap draws back and sweeps through
    if (pose === 'nudge') want[want.length - 2] += since < 0.08 ? -0.2 : since < 0.24 ? 0.55 : 0; // draws back, taps once
    if (pose === 'slap') want[25] = since < 0.09 ? 0.55 : since < 0.3 ? -1.25 : -0.15; else if (since < 0.05) want[25] = now[25];
    for (let i = 0; i < now.length; i++) {
      const n = FINGER_OF[i]; if (n < 0 || since >= DELAY[n]) goals[i] = want[i];
      const w = n < 0 ? 17 : 21 - n * 0.7, damp = n < 0 ? 0.86 : 0.7;
      speed[i] += ((goals[i] - now[i]) * w * w - 2 * damp * w * speed[i]) * dt; now[i] += speed[i] * dt;
    }
    tense = lerp(tense, tension, 1 - Math.exp(-dt * 12)); U.uAlign.value = lerp(U.uAlign.value, goal, 1 - Math.exp(-dt * 3));
    for (const k of ['x', 'z']) { swing['v' + k] += (-swing[k] * 60 - swing['v' + k] * 3.2) * dt; swing[k] = clamp(swing[k] + swing['v' + k] * dt, -1.2, 1.2); }
  };
  apply();

  return {
    object, look,
    /** @param {'open'|'grab'|'cursor'|'point'|'stroke'|'slap'|'pour'|'carry'|'cast'|'hold'|'call'|'nudge'} name */
    setPose(name) { if (name !== pose && Object.hasOwn(POSES, name)) { pose = name; since = 0; } },
    /** @param {number} a 0 evil … 1 good */
    setAlignment(a) { if (Number.isFinite(a)) goal = clamp(a); },
    /** Pull back before a throw. @param {number} t 0 … 1 */
    setTension(t) { if (Number.isFinite(t)) tension = clamp(t); },
    update(dt) {
      if (!(dt > 0)) dt = 0;
      const total = Math.min(dt, 0.25), n = Math.ceil(total / 0.009); // small steps keep the springs stable
      hook?.getWorldPosition(here); if (hook && !first && dt > 0) { const k = 0.9 / Math.max(object.getWorldScale(down).x, 0.01); swing.vx = clamp(swing.vx - (here.x - last.x) * k, -9, 9); swing.vz = clamp(swing.vz - (here.z - last.z) * k, -9, 9); } last.copy(here); first = false;
      for (let i = 0; i < n; i++) step(total / n);
      apply();
    },
    dispose() { look?.dispose(); object.traverse((o) => o.geometry?.dispose()); for (const m of [skin.material, metal, depth, specks?.material, U.uMap.value, pattern]) m?.dispose(); skeleton.dispose(); },
  };
}
