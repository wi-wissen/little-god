// Placeholder buildings for all keys of BUILDINGS until the design session delivers its models (same interface, see
// models/README.md). Few shared parts (town/mason.js), one material, front is +z. Evil: soaked and mossy, steep roofs, iron.

import * as T from 'three';
import { BUILDINGS } from '../../sim/data/buildings.js';
import { Mason, faces, roofShell } from '../town/mason.js';
import { townMaterial } from '../town/material.js';

const PI = Math.PI, H = PI / 2;
const FESTIVE = ['#ff5d73', '#ffd23f', '#f8efdc', '#3fa7e0', '#ff9a5c'];
/** [good, evil, surface] */
const COMMON = {
  stone: ['#e9dcc4', null, 'ashlar'], marble: ['#f7eedd', null, 'ashlar'], dark: ['#4a3626'], trim: ['#6b4a30', null, 'wood'],
  wood: ['#9a6e45', null, 'wood'], gold: ['#d9a441'], glass: ['#5a4632'], water: ['#4fa9bd', '#3d4232'], earth: ['#8a6644', null, 'turf'],
  leaf: ['#6f9440'], lawn: ['#86a344', null, 'turf'], hay: ['#e2bb58', null, 'turf'], red: ['#c8503a'], cream: ['#f8efdc'],
};
const PEOPLES = {
  kambara: { wall: ['#dd6040', '#724336', 'plaster'], roof: ['#ed9155', '#664338', 'plaster'], cloth: ['#31378c', '#811930'], pillar: ['#b95632'], style: 'terrace' },
  lindra: { wall: ['#f1e4cb', null, 'plaster'], roof: ['#c0683f', null, 'tiles'], cloth: ['#3f78ad'], pillar: COMMON.marble, style: 'tiles' },
  fjell: { wall: ['#8d6b49', null, 'wood'], roof: ['#7a9448', null, 'turf'], cloth: ['#4f8a55'], pillar: COMMON.trim, style: 'turf' },
  seidin: { wall: ['#f6efe0', null, 'plaster'], roof: ['#5b7f86', null, 'tiles'], cloth: ['#c7453a'], pillar: ['#bb4032'], style: 'swung' },
  ash: { wall: ['#a89c90', null, 'ashlar'], roof: ['#6e6460', null, 'ashlar'], cloth: ['#d08a35'], pillar: ['#86796f', null, 'ashlar'], style: 'steps' },
};
const paletteOf = (people) => ({ ...COMMON, ...(PEOPLES[people] ?? PEOPLES.lindra) });

// ---------- larger parts ----------

/** Roof in the way of the people on a wall top; axis: direction of the ridge. */
function roof(m, P, w, h, d, [x, y, z], { axis = 'z', spikes = true, steep = 1.75, colour = P.roof } = {}) {
  const turn = axis === 'x' ? H : 0, [a, c] = axis === 'x' ? [d, w] : [w, d];
  const place = (u, v, k) => (axis === 'x' ? [x + k, y + v, z - u] : [x + u, y + v, z + k]);
  if (P.style === 'terrace') {
    m.box(w, 0.4, d, colour, [x, y, z]);
    for (const l of [-1, 1]) for (const r of [-1, 1]) m.box(0.52, h, 0.52, P.wall, [x + l * (w / 2 - 0.3), y, z + r * (d / 2 - 0.3)], { e: { s: [0.75, steep, 0.75] } });
    return;
  }
  if (P.style === 'steps') {
    for (let i = 0; i < 3; i++) m.box(w * (1 - i * 0.27), h * 0.34, d * (1 - i * 0.27), colour, [x, y + i * h * 0.33, z], { e: { at: [x, y + i * h * 0.5, z], s: [1, 1.5, 1] } });
  } else {
    const q = P.style === 'turf' ? 1.22 : 1, shape = P.style === 'swung' ? { curve: 1.55, lift: 0.5, points: 7 } : P.style === 'turf' ? { curve: 1, sag: 0.05, thick: 0.34 } : {};
    m.put(roofShell(a, h * q, c, shape), colour, { at: [x, y, z], r: [0, turn, 0], e: { s: [0.96, steep, 0.98] }, tint: 1 });
    if (P.style === 'turf') for (const e of [-1, 1]) for (const s of [-1, 1]) { // crossed gable boards
      const len = Math.hypot(a / 2, h * q) + 0.7, tilt = Math.atan2(a / 2, h * q);
      m.box(0.13, len, 0.16, P.trim, place(s * a * 0.5, 0, e * (c / 2 + 0.05)), { r: axis === 'x' ? [s * tilt, 0, 0] : [0, 0, s * tilt], e: { s: [1, steep * 0.86, 1], r: axis === 'x' ? [s * tilt * 0.66, 0, 0] : [0, 0, s * tilt * 0.66] } });
    }
    if (P.style === 'swung') { const at = place(0, h * 0.93, 0); m.box(axis === 'x' ? c * 0.98 : 0.24, 0.26, axis === 'x' ? 0.24 : c * 0.98, P.pillar, at, { e: { at: [at[0], y + h * steep * 0.93, at[2]] } }); }
  }
  if (spikes) { // evil: iron edges on the ridge and the front
    if (P.style !== 'steps') m.box(axis === 'x' ? c : 0.16, 0.16, axis === 'x' ? 0.16 : c, P.gold, place(0, h * steep * (P.style === 'turf' ? 1.17 : 0.93), 0), { only: 'evil' });
    if (P.style === 'tiles') for (const s of [-1, 1]) { const u = a / 4, tilt = Math.atan2(u * 2, h * steep), r = s * tilt; m.box(0.12, Math.hypot(u * 2, h * steep) * 0.98, 0.1, P.gold, place(s * u * 1.93, 0, c / 2 + 0.02), { r: axis === 'x' ? [r, 0, 0] : [0, 0, r], only: 'evil' }); }
  }
  if (spikes) for (const e of [-1, 1]) m.spike(1.7, place(0, h * steep * 0.92, e * c * 0.46), 0.15);
}
/** Walls under both ends of a roof (w, h, d without its overhang), following its curve. */
function gables(m, P, w, h, d, over, [x, y, z], { axis = 'z', steep = 1.75, colour = P.wall } = {}) {
  if (P.style === 'steps' || P.style === 'terrace') return;
  const [a, c] = axis === 'x' ? [d, w] : [w, d], q = P.style === 'turf' ? 1.22 : 1, curve = P.style === 'swung' ? 1.55 : P.style === 'turf' ? 1 : 1.12, n = P.style === 'swung' ? 6 : 4, list = [];
  // Corners where the roof has them, joined by straight lines like the roof itself
  const at = (u) => { const s = Math.abs(u) / ((a + over) / 2), i = Math.floor(s * (n / 2) + 1e-6), r = (k) => (1 - Math.min(1, k / (n / 2))) ** curve; return h * q * (r(i) + (r(i + 1) - r(i)) * (s * (n / 2) - i)) - 0.12; };
  for (const e of [-1, 1]) for (let i = 0; i < 8; i++) { const u = (i / 8 - 0.5) * a, v = u + a / 8, k = (e * c) / 2, f = [[u, 0, k], [v, 0, k], [v, Math.max(0, at(v)), k], [u, Math.max(0, at(u)), k]]; list.push(e > 0 ? f : f.reverse()); }
  m.put(faces(list), colour, { at: [x, y, z], r: [0, axis === 'x' ? H : 0, 0], e: { s: [0.96, steep, 1] }, tint: 1 });
}
/** Walls with plinth, roof, windows and door. Returns the height of the ridge. */
function hall(m, P, { x = 0, z = 0, w, d, h, rh, axis = 'z', wins = [0, 2, 1, 2], rows = 1, door = 1, over = 0.9, wall = P.wall, chimney = null, spikes = true }) {
  m.box(w + 0.3, 0.95, d + 0.3, P.stone, [x, -0.6, z]);
  m.box(w, h, d, wall, [x, 0, z], { tint: 1 });
  gables(m, P, w, rh, d, over, [x, h, z], { axis });
  roof(m, P, w + over, rh, d + over, [x, h, z], { axis, spikes });
  const step = h / rows;
  for (let i = 0; i < rows; i++) m.windows(P, x, z, w, d, i * step + step * 0.36, i || !door ? wins : [0, ...wins.slice(1)]);
  if (door) {
    const f = z + d / 2;
    m.arch(1.7, 2.45, P.stone, [x, 0, f + 0.04]); m.arch(1.2, 2.1, P.trim, [x, 0, f + 0.07]);
    m.box(1.8, 0.18, 0.7, P.stone, [x, 0, f + 0.35]);
    for (const s of [-1, 1]) m.sheet(0.55, h * 0.72, P.cloth, [x + s * Math.min(1.45, w * 0.33), h * 0.3, f + 0.09], 0, { only: 'evil', sway: 0.03 });
    if (wins[0]) for (const s of [-1, 1]) if (w > 4) m.windows(P, x + s * w * 0.32, z, 0.1, d, step * 0.36, [1, 0, 0, 0]);
    m.door = [x, f + 0.5];
  }
  if (chimney) { const [cx, cz] = chimney, top = h + rh * 0.95; m.box(0.7, top - h * 0.5, 0.7, P.stone, [cx, h * 0.5, cz], { e: { s: [0.9, 1.5, 0.9] } }); m.box(0.9, 0.2, 0.9, P.stone, [cx, top, cz], { e: { at: [cx, h * 0.5 + (top - h * 0.5) * 1.5, cz] } }); m.smoke.push([cx, top + 0.3, cz]); }
  return h + rh;
}
/** Paved ground */
const court = (m, P, w, d, c = P.stone, h = 0.18) => m.box(w, h + 0.6, d, c, [0, -0.6, 0]);
/** Columns along a line */
function row(m, P, n, [x0, z0], [x1, z1], y, h, r, c = P.pillar) { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0; m.column(x0 + (x1 - x0) * k, y, z0 + (z1 - z0) * k, h, r, c); } }
/** Low wall or fence around a yard with a gap in front */
function fence(m, P, w, d, h, c = P.wood, posts = 0, gap = 2.4) {
  const side = (w - gap) / 2;
  for (const y of posts ? [h * 0.35, h * 0.8] : [0]) {
    const t = posts ? 0.12 : h, k = posts ? 0.1 : 0.35;
    m.box(w, t, k, c, [0, y, -d / 2]); for (const s of [-1, 1]) { m.box(k, t, d, c, [(s * w) / 2, y, 0]); m.box(side, t, k, c, [s * (gap / 2 + side / 2), y, d / 2]); }
  }
  if (posts) for (const [x, z] of Mason.around(0, 0, w, d, [posts, posts, posts, posts], 0)) if (Math.abs(x) > gap / 2 || z < d / 2 - 0.1) m.box(0.2, h, 0.2, P.trim, [x, -0.1, z], { e: { s: [1, 1.5, 1] } });
}
/** Striped awning, sloping to the front */
function awning(m, P, x, y, z, w, d, colour) {
  for (let i = 0; i < 6; i++) m.put(new T.BoxGeometry(w / 6, 0.07, d), i % 2 ? P.cream : colour, { at: [x + (i - 2.5) * (w / 6), y, z], r: [0.32, 0, 0], sway: 0.01 });
}
const flowerbox = (m, P, x, y, z, w = 1) => { m.box(w, 0.22, 0.28, P.trim, [x, y, z], { only: 'good' }); m.blossoms(x, y + 0.3, z, w * 1.1, 0.4, 7, FESTIVE); };
const pot = (m, x, z, s = 1, c = ['#b8623c']) => m.put(new T.LatheGeometry([[0, 0], [0.16, 0], [0.32, 0.36], [0.27, 0.66], [0.12, 0.82], [0.17, 0.96]].map((p) => new T.Vector2(...p)), 7), c, { at: [x, 0, z], s });
/** Figure on a pedestal (statues) */
function figure(m, P, x, y, z, s = 1, c = P.marble) {
  m.put(new T.LatheGeometry([[0, 0], [0.34, 0], [0.22, 0.7], [0.28, 1.15], [0.1, 1.42]].map((p) => new T.Vector2(...p)), 8), c, { at: [x, y, z], s });
  m.ball(0.17, c, [x, y + 1.58 * s, z], { n: 7, s });
  m.box(0.1, 0.75, 0.1, c, [x + 0.22 * s, y + 1.12 * s, z], { r: [0, 0, -0.5], s });
}
const crate = (m, P, x, z, s = 0.8, y = 0) => m.box(s, s, s, P.wood, [x, y, z], { r: [0, x * 1.3, 0] });
const barrel = (m, P, x, z, y = 0) => m.cyl(0.32, 0.32, 0.9, P.wood, [x, y, z], { n: 8 });

// ---------- all types ----------

const TYPES = {
  centre(m, P) {
    m.cyl(6.4, 6.5, 0.85, P.stone, [0, -0.6, 0], { n: 20 }); m.cyl(3.5, 3.6, 0.5, P.marble, [0, 0.25, 0], { n: 16 });
    m.cyl(2.9, 2.9, 0.5, P.water, [0, 0.3, 0], { n: 16, light: 'water' });
    // The pedestal grows with evil: low fountain … tall obelisk with a pale flame
    const base = [[1.5, 1.5, 0], [1.2, 1.2, 1.4], [1.5, 1.5, 1.5], [1.5, 1.5, 1.75]];
    m.loft(base, P.marble, [0, 0.4, 0], { e: { s: [1.05, 3.6, 1.05] } });
    m.cyl(1.15, 0.4, 0.45, P.gold, [0, 2.1, 0], { n: 10, e: { at: [0, 6.6, 0], s: [0.85, 1, 0.85] } });
    m.put(new T.LatheGeometry([[0.03, 1.9], [0.1, 1.5], [0.2, 0.9], [0.5, 0.35], [0.95, 0], [0.6, 0.12], [0.1, 0.6]].map((q) => new T.Vector2(...q)), 10), ['#cfeef4'], { at: [0, 2.35, 0], s: [1, 1.75, 1], only: 'good', light: 'water' });
    m.fire(0, 7.05, 0, 7.05, -1);
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + i * H, x = Math.sin(a) * 5.4, z = Math.cos(a) * 5.4;
      m.brazier(x, 0.25, z, 1.5, P); m.spike(5.5, [x * 0.86, 0, z * 0.86], 0.45, [Math.cos(a) * 0.12, 0, -Math.sin(a) * 0.12], P.stone);
      const b = i * H; m.box(1.9, 0.45, 0.5, P.stone, [Math.sin(b) * 4.7, 0.25, Math.cos(b) * 4.7], { r: [0, b, 0] });
      flowerbox(m, P, Math.sin(b + 0.5) * 4.9, 0.25, Math.cos(b + 0.5) * 4.9, 0.9);
    }
    m.door = [0, 6.5];
  },
  villa(m, P) {
    hall(m, P, { x: -0.8, w: 5.2, d: 7, h: 3.1, rh: 2, chimney: [-2.2, -2.2] });
    hall(m, P, { x: 2.6, z: -1.2, w: 2.6, d: 4.2, h: 2.2, rh: 1.1, door: 0, wins: [1, 1, 0, 0], over: 0.6, spikes: false });
    m.box(2.2, 0.12, 2.6, P.wood, [2.8, 2.05, 2.2], { r: [0.12, 0, 0] }); for (const x of [2, 3.6]) m.box(0.14, 2.1, 0.14, P.trim, [x, 0, 3.3]);
    m.door = [-0.8, 4.1]; flowerbox(m, P, -2.6, 0.7, 3.72, 1); pot(m, 1.1, 4); m.bush(-3.9, 0, 3.6, 0.55); crate(m, P, 3.1, 1.6);
    m.banner(0.6, 1.3, P.cloth, [0.75, 2.9, 3.6]);
  },
  house(m, P) {
    hall(m, P, { x: -0.6, z: -0.4, w: 5.4, d: 6.4, h: 3.4, rh: 1.7, axis: 'x', rows: 1, wins: [1, 2, 2, 2], chimney: [-2.4, -1.8] });
    m.box(2, 1.4, 2.6, P.wall, [2.9, 0, -1.6], { tint: 1 }); m.box(2.3, 0.14, 3, P.roof, [3, 1.45, -1.6], { r: [0, 0, -0.2] });
    m.door = [-0.6, 3.5]; pot(m, 1.6, 3.5); barrel(m, P, 2.9, 0.6); crate(m, P, 3.1, 1.8, 0.7);
  },
  hut(m, P) {
    hall(m, P, { w: 4.2, d: 4.9, h: 1.9, rh: 1.6, wins: [0, 1, 0, 1], chimney: [-1.2, -1.4], over: 1 });
    for (let i = 0; i < 5; i++) m.cyl(0.15, 0.15, 1.5, P.wood, [2.6, 0.15 + (i > 2 ? 0.27 : 0), -1.2 + (i % 3) * 0.32 + (i > 2 ? 0.16 : 0)], { n: 6, r: [0, 0, H], only: '' });
    barrel(m, P, -2.4, 1.9);
  },
  cottage(m, P) {
    hall(m, P, { x: -1.4, z: -1.4, w: 6, d: 5.6, h: 3.6, rh: 2.1, axis: 'x', wins: [1, 2, 2, 2], chimney: [-3.6, -2.6] });
    hall(m, P, { x: 2.9, z: -0.6, w: 3.4, d: 6.6, h: 2.7, rh: 1.5, door: 0, wins: [1, 2, 1, 0], spikes: false });
    row(m, P, 4, [-4, 2.9], [0.8, 2.9], 0, 2.3, 0.17); m.box(5.6, 0.16, 1.9, P.roof, [-1.6, 2.35, 2.2], { r: [0.14, 0, 0] });
    fence(m, P, 10.4, 10.4, 0.7, P.stone); m.door = [-1.4, 5.4];
    for (const [x, z, r] of [[-4.4, 4.2, 0.6], [4.2, 4.3, 0.7], [2, 4.5, 0.5]]) m.bush(x, 0, z, r);
    m.blossoms(-3, 0.25, 4.3, 2, 1, 9, FESTIVE); flowerbox(m, P, 2.9, 0.9, 2.95, 1.2);
  },
  manor(m, P) {
    hall(m, P, { z: -1.4, w: 7, d: 7, h: 5.4, rh: 2.2, axis: 'x', rows: 2, wins: [3, 2, 3, 2], chimney: [-2.4, -3.4] });
    for (const s of [-1, 1]) hall(m, P, { x: s * 5, z: -0.6, w: 3.2, d: 6.6, h: 3.1, rh: 1.6, door: 0, wins: [1, s > 0 ? 2 : 0, 1, s > 0 ? 0 : 2], over: 0.7, spikes: false });
    row(m, P, 4, [-2.6, 3.4], [2.6, 3.4], 0, 2.7, 0.22); m.box(6.4, 0.35, 1.9, P.marble, [0, 2.7, 2.9]);
    fence(m, P, 13.4, 12.4, 0.8, P.stone); m.door = [0, 6.4];
    for (const s of [-1, 1]) { m.bush(s * 5.6, 0, 4.9, 0.8); m.cyl(0.05, 0.42, 2.6, P.leaf, [s * 2, 0, 5.3], { n: 7 }); m.blossoms(s * 3.7, 0.2, 4.8, 1.8, 1.4, 9, FESTIVE); m.banner(0.7, 1.7, P.cloth, [s * 1.7, 5.2, 2.16]); }
  },
  /** One storey, see stack; the roof is a model of its own. */
  highrise(m, P) {
    m.box(7.8, 4, 7.8, P.wall, [0, 0, 0], { tint: 1 }); m.box(8.4, 0.3, 8.4, P.stone, [0, 3.7, 0]);
    m.windows(P, 0, 0, 7.8, 7.8, 1.3, [3, 3, 3, 3], [0.7, 1.3]);
    for (const [x, z, a] of [[1.3, 4.2, 0], [4.2, -1.3, H], [-1.3, -4.2, PI]]) { m.box(2, 0.12, 0.9, P.wood, [x, 0.9, z], { r: [0, a, 0] }); m.box(2, 0.6, 0.07, P.trim, [x + Math.sin(a) * 0.4, 1, z + Math.cos(a) * 0.4], { r: [0, a, 0] }); }
    m.arch(1.3, 2.2, P.trim, [-1.3, 0, 3.96]); m.sheet(1.2, 0.9, P.cream, [1.9, 1.05, 4.75], 0, { sway: 0.02 }); m.sheet(0.7, 0.8, P.cloth, [0.7, 1.1, 4.75], 0, { sway: 0.02 });
    m.door = [0, 4.3];
  },
  pen(m, P) {
    court(m, P, 20.6, 18.6, P.lawn, 0.05); fence(m, P, 21, 19, 2, P.trim, 7, 6);
    for (const s of [-1, 1]) { m.loft([[1.5, 1.5, -0.6], [1.1, 1.1, 4.6], [1.6, 1.6, 4.7], [1.6, 1.6, 5]], P.stone, [s * 3.7, 0, 9.4]); m.brazier(s * 3.7, 5, 9.4, 0.1, P); }
    m.box(9, 0.5, 1, P.wood, [0, 5, 9.4]); m.banner(1.6, 1.8, P.cloth, [0, 5, 9.95]);
    m.cyl(3.2, 3.6, 0.5, P.hay, [-4.5, 0.05, -4], { n: 12 }); m.cyl(1.9, 2, 0.6, P.stone, [6, 0, -5.5], { n: 12 }); m.cyl(1.6, 1.6, 0.05, P.water, [6, 0.62, -5.5], { n: 12, light: 'water' });
    m.ball(1.1, P.red, [5, 1.1, 2.5], { n: 10 }); m.bush(-8, 0, 6, 1.2);
    m.door = [0, 10];
  },
  altar(m, P) {
    for (let i = 0; i < 3; i++) m.cyl(5.6 - i * 1.3, 5.7 - i * 1.3, i ? 0.4 : 0.95, P.marble, [0, i ? -0.05 + i * 0.4 : -0.6, 0], { n: 16 });
    m.loft([[2.6, 1.7, 1.1], [2.1, 1.3, 1.3], [2.1, 1.3, 2.2], [2.8, 1.8, 2.35], [2.8, 1.8, 2.6]], P.marble, [0, 0, 0], { e: { s: [1, 1.5, 1] } });
    m.cyl(1, 0.4, 0.5, P.gold, [0, 2.6, 0], { n: 10, e: { at: [0, 3.9, 0] } }); m.fire(0, 3.1, 0, 4.4);
    for (let i = 0; i < 6; i++) { const a = PI + (i - 2.5) * 0.62, x = Math.sin(a) * 4.7, z = Math.cos(a) * 4.7; m.column(x, 0.35, z, 4.3, 0.3, P.pillar, { e: { s: [0.9, 1.5, 0.9] } }); m.spike(1.5, [x, 6.2, z], 0.3); if (i % 2) m.banner(0.8, 2.2, P.cloth, [x * 0.92, 4.3, z * 0.92], a + PI); }
    for (const s of [-1, 1]) m.brazier(s * 3.4, 0.3, 3.6, 1.2, P);
    m.door = [0, 5.9];
  },
  tavern(m, P) {
    hall(m, P, { x: -1.4, z: -1, w: 6.4, d: 6.4, h: 4.8, rh: 2.2, rows: 2, wins: [2, 3, 2, 3], chimney: [-3.2, -2.8] });
    awning(m, P, 3.4, 2.7, 1.2, 3.2, 3.4, P.red); for (const z of [2.7]) for (const x of [2, 4.8]) m.box(0.12, 2.3, 0.12, P.trim, [x, 0, z]);
    for (const [x, z] of [[3.3, 0.8], [2.2, 3.7]]) { m.cyl(0.7, 0.7, 0.1, P.wood, [x, 0.8, z], { n: 9 }); m.cyl(0.1, 0.16, 0.8, P.trim, [x, 0, z], { n: 5, open: true }); for (const s of [-1, 1]) m.cyl(0.22, 0.22, 0.45, P.wood, [x + s, 0, z], { n: 6 }); }
    for (const [x, y] of [[-4.2, 0], [-3.4, 0], [-3.8, 0.85]]) barrel(m, P, x, 3.4, y);
    m.box(0.1, 0.1, 1.4, P.trim, [0.6, 3.9, 2.8]); m.cyl(0.42, 0.42, 0.12, P.gold, [0.6, 3.1, 3.3], { n: 10, r: [0, 0, H] });
    m.door = [-1.4, 3.6];
  },
  graveyard(m, P) {
    court(m, P, 15, 13, P.lawn, 0.04); fence(m, P, 15.2, 13.2, 1.1, P.stone);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) if (j || Math.abs(i - 2.5) > 1) { const x = (i - 2.5) * 2.2 + (j % 2) * 0.2, z = -4.4 + j * 3; m.box(0.9, 0.18, 1.6, P.earth, [x, 0, z + 0.9]); if ((i + j) % 3) m.arch(0.8, 1.2, P.marble, [x, 0, z + 0.09]); m.box(0.8, 1, 0.16, P.marble, [x, 0, z], { r: [(i % 3 - 1) * 0.05, 0, 0], e: { s: [0.9, 1.7, 1] } }); }
    m.loft([[2.4, 2.4, 0], [2.2, 2.2, 2], [2.8, 2.8, 2.1], [0, 0, 3.4]], P.stone, [0, 0, -4.6]); m.arch(0.9, 1.5, P.dark, [0, 0, -3.42]);
    for (const s of [-1, 1]) { m.cyl(0.05, 0.6, 3, P.leaf, [s * 6.6, 0, 5.4], { n: 7 }); m.cyl(0.05, 0.6, 2.6, P.leaf, [s * 6.6, 0, -5.4], { n: 7 }); }
    m.door = [0, 6.7];
  },
  prison(m, P) {
    m.loft([[9.6, 8, -0.6], [8.8, 7.2, 5.4], [9.4, 7.8, 5.6], [9.4, 7.8, 6.2]], P.stone, [0, 0, -0.6]);
    for (const [x, z] of Mason.around(0, -0.6, 9.2, 7.6, [4, 3, 4, 3], -0.35)) m.box(0.9, 0.7, 0.6, P.stone, [x, 6.2, z]);
    for (const s of [-1, 1]) m.loft([[2.6, 2.6, -0.6], [2.1, 2.1, 7.2], [2.7, 2.7, 7.4], [2.7, 2.7, 7.9], [0, 0, 9.2]], P.stone, [s * 4.4, 0, 2.9], { e: { s: [1, 1.25, 1] } });
    for (const [x, z, a] of Mason.around(0, -0.6, 8.9, 7.3, [0, 3, 3, 3], 0.18)) m.sheet(0.7, 0.8, P.dark, [x, 3, z], a);
    m.arch(2.6, 3.2, P.dark, [0, 0, 3.42]); for (let i = -2; i < 3; i++) m.box(0.09, 2.7, 0.09, P.gold, [i * 0.45, 0, 3.5]);
    m.brazier(-2.3, 0, 4.4, 1.4, P); m.brazier(2.3, 0, 4.4, 1.4, P); m.door = [0, 4];
  },
  nursery(m, P) {
    hall(m, P, { z: -1.6, w: 9, d: 5.2, h: 3, rh: 2, axis: 'x', wins: [2, 1, 4, 1], chimney: [-3.6, -2.8] });
    awning(m, P, 0, 2.7, 1.8, 4, 1.8, ['#ff9a5c']); fence(m, P, 10.4, 9.4, 0.9, P.wood, 5);
    // Swing and sandpit
    for (const s of [-1, 1]) for (const k of [-1, 1]) m.box(0.12, 2.5, 0.12, P.trim, [3.2 + s * 1, 0, 2.9 + k * 0.5], { r: [-k * 0.2, 0, 0] });
    m.box(2.3, 0.14, 0.14, P.trim, [3.2, 2.35, 2.9]); m.box(0.7, 0.08, 0.3, P.red, [3.2, 0.7, 2.9]); for (const s of [-1, 1]) m.box(0.04, 1.65, 0.04, P.cream, [3.2 + s * 0.3, 0.75, 2.9]);
    m.box(2.4, 0.25, 2, P.hay, [-3.2, 0, 2.9]); m.ball(0.35, P.red, [-3.4, 0.5, 2.6], { n: 7 }); m.blossoms(0, 0.2, 4.1, 3.6, 0.6, 12, FESTIVE);
    m.door = [0, 4.9];
  },
  retirement(m, P) {
    hall(m, P, { z: -1.6, w: 10, d: 5, h: 3, rh: 1.6, axis: 'x', wins: [3, 1, 4, 1], chimney: [3.8, -2.6] });
    row(m, P, 6, [-4.6, 2.2], [4.6, 2.2], 0, 2.4, 0.18); m.box(10.4, 0.18, 2.4, P.roof, [0, 2.45, 1.7], { r: [0.12, 0, 0] });
    for (const x of [-3, 3]) { m.box(1.8, 0.12, 0.5, P.wood, [x, 0.45, 3.6]); m.box(1.8, 0.5, 0.1, P.wood, [x, 0.55, 3.35]); for (const s of [-1, 1]) m.box(0.12, 0.45, 0.4, P.trim, [x + s * 0.7, 0, 3.6]); }
    m.bush(-5.2, 0, 4, 0.7); m.bush(5.2, 0, 4, 0.7); m.blossoms(0, 0.2, 4.3, 3, 0.7, 10, FESTIVE); m.door = [0, 2.8];
  },
  temple(m, P) {
    for (let i = 0; i < 4; i++) m.box(19.6 - i * 1.5, i ? 0.42 : 1, 25.4 - i * 1.5, P.marble, [0, i ? i * 0.42 - 0.02 : -0.6, 0]);
    const y = 1.66, h = 7.4, X = 6.6, Z = 9.6;
    row(m, P, 6, [-X, Z], [X, Z], y, h, 0.52); row(m, P, 6, [-X, -Z], [X, -Z], y, h, 0.52);
    for (const s of [-1, 1]) row(m, P, 6, [s * X, Z * 0.71], [s * X, -Z * 0.71], y, h, 0.52);
    m.box(10, h, 14.6, P.wall, [0, y, -0.8], { tint: 1 }); m.arch(2.8, 5.2, P.dark, [0, y, 6.55]); m.arch(2.2, 4.8, P.glass, [0, y, 6.6], 0, { light: 'window' });
    m.box(15, 0.9, 21, P.marble, [0, y + h, 0]); m.box(15.4, 0.3, 21.4, P.gold, [0, y + h + 0.9, 0]);
    roof(m, P, 15.8, 3.6, 21.8, [0, y + h + 1.1, 0], { steep: 1.9, spikes: false });
    gables(m, P, 13.8, 3.6, 19.8, 2, [0, y + h + 1.1, 0], { steep: 1.9, colour: P.marble });
    m.put(new T.OctahedronGeometry(1), P.gold, { at: [0, 15.4, 0], light: 'glow', e: { at: [0, 19.6, 0], s: [1.2, 2.2, 1.2] } });
    for (const s of [-1, 1]) for (const e of [-1, 1]) m.spike(12, [s * 8.8, 1, e * 11.6], 0.8, [-e * 0.06, 0, s * 0.06], P.stone);
    for (const s of [-1, 1]) { m.brazier(s * 5, 0, 12, 2.2, P); m.banner(1.5, 4.6, P.cloth, [s * 3.3, y + h - 0.6, 6.6]); }
    m.door = [0, 12.6];
  },
  university(m, P) {
    hall(m, P, { z: -2, w: 14.6, d: 7.6, h: 6, rh: 2.4, axis: 'x', rows: 2, wins: [5, 2, 5, 2], spikes: false });
    m.cyl(3, 3.1, 3.2, P.marble, [0, 6.4, -2], { n: 14 }); m.dome(3.2, 2.9, P.roof, [0, 9.4, -2]); m.cyl(0.1, 0.4, 1.2, P.gold, [0, 12.1, -2], { n: 6, e: { at: [0, 14.3, -2], s: [1, 2.4, 1] } });
    for (const s of [-1, 1]) { m.loft([[2.8, 2.8, -0.6], [2.6, 2.6, 7.6], [3.2, 3.2, 7.8], [0, 0, 10]], P.wall, [s * 6.6, 0, 1.4], { e: { s: [1, 1.3, 1] }, tint: 1 }); m.windows(P, s * 6.6, 1.4, 2.62, 2.62, 4.6, [1, 1, 0, 1]); }
    row(m, P, 6, [-4, 4.4], [4, 4.4], 0.3, 4.2, 0.3); m.box(9.4, 0.6, 3.4, P.marble, [0, 4.4, 3.2]); m.box(10, 0.35, 3.4, P.stone, [0, 0, 3.6]);
    figure(m, P, -5, 0.8, 5.6, 1.2); m.box(1, 0.8, 1, P.stone, [-5, 0, 5.6]); figure(m, P, 5, 0.8, 5.6, 1.2); m.box(1, 0.8, 1, P.stone, [5, 0, 5.6]);
    m.door = [0, 6];
  },
  baths(m, P) {
    court(m, P, 15.6, 13.6);
    hall(m, P, { z: -4, w: 13.6, d: 4.8, h: 3.8, rh: 1.4, axis: 'x', wins: [0, 1, 5, 1], door: 0, spikes: false, over: 0.7 });
    m.cyl(3, 3.1, 2.2, P.marble, [0, 3.8, -4], { n: 14 }); m.dome(3.1, 2.2, P.roof, [0, 5.9, -4]);
    m.box(10.4, 0.5, 6, P.marble, [0, 0.1, 2]); m.box(9.2, 0.06, 4.8, P.water, [0, 0.62, 2], { light: 'water' });
    for (const s of [-1, 1]) row(m, P, 4, [s * 6.4, -1], [s * 6.4, 5.6], 0.15, 3.3, 0.26);
    for (const s of [-1, 1]) m.box(0.9, 0.35, 7.6, P.marble, [s * 6.4, 3.45, 2.3]);
    figure(m, P, 0, 0.6, 2, 1.1); m.smoke.push([-2, 1.2, 2], [2, 1.2, 2]); pot(m, -4.2, 6, 1.2); pot(m, 4.2, 6, 1.2); m.door = [0, 6.4];
  },
  amphitheatre(m, P) {
    // Rows of seats around the stage, open to the front
    const n = 14;
    for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) {
      const a = PI + ((i + 0.5) / n - 0.5) * PI * 1.24, r = 6.6 + j * 1.95, w = (r + 1) * ((PI * 1.24) / n) * 1.04;
      m.box(w, 1.2 + j * 1.35, 2, j % 2 ? P.marble : P.stone, [Math.sin(a) * r * 1.02, -0.6 + 0.4, 3 + Math.cos(a) * r], { r: [0, a, 0] });
    }
    for (let i = 0; i < 9; i++) { const a = PI + (i / 8 - 0.5) * PI * 1.2, x = Math.sin(a) * 13.6, z = 3 + Math.cos(a) * 13.4; m.column(x, 4.6, z, 3.4, 0.34, P.pillar, { e: { s: [0.9, 1.5, 0.9] } }); m.spike(1.6, [x, 9.4, z], 0.34); if (i % 2) m.banner(1, 2.4, P.cloth, [x * 0.97, 8, 3 + (z - 3) * 0.97], a + PI); }
    m.cyl(5.4, 5.6, 0.9, P.wood, [0, -0.5, 3], { n: 18 });
    m.box(12, 5, 1.4, P.wall, [0, 0, 10.6], { tint: 1 }); row(m, P, 6, [-5.4, 9.5], [5.4, 9.5], 0.3, 4.6, 0.28); m.box(13, 0.7, 3, P.marble, [0, 4.9, 10.1]); m.arch(2.2, 3.4, P.dark, [0, 0.3, 9.87], PI);
    for (const s of [-1, 1]) m.brazier(s * 7.6, 0, 8.6, 2, P); m.door = [0, 12.5];
  },
  field(m, P) {
    m.box(15.6, 0.7, 11.6, P.earth, [0, -0.62, 0]);
    for (let i = 0; i < 12; i++) m.box(14.8, 0.14, 0.42, P.earth, [0, 0.02, (i - 5.5) * 0.94]);
    m.door = [0, 6];
  },
  storehouse(m, P) {
    hall(m, P, { x: -0.8, z: -0.6, w: 8.6, d: 7.2, h: 4.4, rh: 2.4, axis: 'x', wins: [0, 1, 2, 1] });
    m.arch(3, 3.4, P.trim, [-0.8, 0, 3.06]); m.box(3.6, 0.3, 1.2, P.wood, [-0.8, 0, 3.6]);
    for (const [x, z, y] of [[4.8, 0.4, 0], [4.8, 1.6, 0], [4.7, 1, 0.8], [4.6, -1.2, 0], [3.6, 3.6, 0]]) crate(m, P, x, z, 0.85, y);
    for (let i = 0; i < 6; i++) m.ball(0.42, ['#d8c08e'], [-4.6 + (i % 3) * 0.75, 0.3 + (i > 2 ? 0.5 : 0), 3.7 - (i > 2 ? 0.1 : 0)], { n: 6, s: [1, 0.8, 0.9] });
    m.box(0.16, 0.16, 2, P.trim, [-0.8, 5.6, 4.1]); m.box(0.04, 1.6, 0.04, P.cream, [-0.8, 4.05, 4.9]); m.door = [-0.8, 4.4];
  },
  potteryMarket(m, P) { stall(m, P, ['#d9833f']); for (let i = 0; i < 9; i++) pot(m, -3 + (i % 5) * 1.5, i < 5 ? 2.7 : 1.9, 0.7 + (i % 3) * 0.25, [['#b8623c', '#c98a5b', '#8f4a34'][i % 3], '#3d4250']); for (let i = 0; i < 4; i++) { m.put(new T.SphereGeometry(0.24, 7, 5), [['#5f9fc0'][i % 2], null], { at: [-2.2 + i * 1.45, 1.25, 0.4] }); } },
  plantMarket(m, P) { stall(m, P, ['#7cb04f']); for (let i = 0; i < 7; i++) { const x = -3.2 + i * 1.07, z = 2.4 + (i % 2) * 0.7; m.cyl(0.26, 0.18, 0.35, ['#b8623c'], [x, 0, z], { n: 7 }); m.bush(x, 0.3, z, 0.34); m.blossoms(x, 0.85, z, 0.4, 0.4, 3, FESTIVE.slice(i % 3)); } m.cyl(0.05, 0.4, 1.8, P.leaf, [3.6, 0, -2.4], { n: 6 }); m.cyl(0.05, 0.4, 1.8, P.leaf, [-3.6, 0, -2.4], { n: 6 }); },
  statueMarket(m, P) { stall(m, P, ['#5f9fd0']); for (let i = 0; i < 4; i++) { const x = -3 + i * 2; m.box(0.8, 0.5, 0.8, P.stone, [x, 0, 2.6]); figure(m, P, x, 0.5, 2.6, 0.8 + (i % 2) * 0.2); } m.box(1.1, 1.3, 0.9, P.marble, [3.2, 0, -2.2]); m.box(0.8, 0.8, 0.8, P.marble, [-3.3, 0, -2.4], { r: [0, 0.4, 0] }); },
  granary(m, P) {
    for (const [x, z, s] of [[-2.4, -1.4, 1], [2.4, -1.6, 0.9], [0.1, 1.4, 0.74]]) {
      for (let i = 0; i < 4; i++) m.cyl(0.24, 0.34, 0.9, P.stone, [x + Math.sin(i * H + 0.8) * 1.6 * s, 0, z + Math.cos(i * H + 0.8) * 1.6 * s], { n: 5 });
      m.cyl(2.5 * s, 2.3 * s, 5.2 * s, P.wall, [x, 0.9, z], { n: 12, tint: 1 }); m.cyl(2.56 * s, 2.5 * s, 0.25, P.trim, [x, 0.9 + 3 * s, z], { n: 12 });
      m.put(new T.ConeGeometry(2.9 * s, 2.7 * s, 12, 1, true).translate(0, 1.35 * s, 0), P.roof, { at: [x, 0.9 + 5.1 * s, z], uv: [16 * s, 3.2], e: { s: [0.9, 1.9, 0.9] } });
    }
    m.arch(1, 1.6, P.trim, [0.1, 1.1, 3.17]); m.box(1.3, 1, 1.3, P.wood, [0.1, 0, 3.9]); for (let i = 0; i < 3; i++) m.ball(0.42, ['#d8c08e'], [-3.4 + i * 0.8, 0.32, 3.6], { n: 6, s: [1, 0.8, 0.9] });
    m.door = [0, 4.6];
  },
  sawmill(m, P) {
    m.box(11, 0.75, 8, P.earth, [0, -0.62, 0]);
    for (const x of [-4.6, -1.4, 1.8]) for (const z of [-3.4, 1.6]) m.box(0.34, 3.6, 0.34, P.trim, [x, 0, z]);
    roof(m, P, 7.6, 2.1, 6.4, [-1.4, 3.6, -0.9], { axis: 'x' });
    m.box(5.4, 0.9, 1, P.wood, [-1.2, 0, -0.8]); m.put(new T.CylinderGeometry(1, 1, 0.08, 14).rotateX(H), P.gold, { at: [-0.8, 1.1, -0.8], uv: [0.1, 0.1] }); m.cyl(0.32, 0.32, 3, P.wood, [0.4, 1.2, -0.45], { n: 7, r: [0, 0, H] });
    for (let i = 0; i < 9; i++) { const j = i < 4 ? 0 : i < 7 ? 1 : 2; m.cyl(0.34, 0.34, 4.4, ['#7a583c', null, 'wood'], [4.4 + [0, 0.35, 0.7][j] - 1 + (i - [0, 4, 7][j]) * 0.7, 0.34 + j * 0.6, -3.2], { n: 7, r: [H, 0, 0] }); }
    for (let i = 0; i < 5; i++) m.box(3.4, 0.16, 0.9, ['#d9ae72', null, 'wood'], [-2.4, 0.1 + i * 0.19, 3.1], { r: [0, i * 0.03, 0] });
    m.door = [0, 4.2];
  },
  smelter(m, P) {
    m.loft([[6.4, 5.4, -0.6], [5.6, 4.8, 2.6], [3.4, 3.4, 4.2], [2.4, 2.4, 8.4], [2.9, 2.9, 8.6], [2.9, 2.9, 9.2]], P.stone, [-1.2, 0, -1.6], { e: { s: [1, 1.2, 1] } });
    m.arch(2, 2.1, P.dark, [-1.2, 0.1, 1.05], 0); m.arch(1.5, 1.6, ['#7a3a1c'], [-1.2, 0.12, 1.1], 0, { light: 'glow' }); m.smoke.push([-1.2, 9.6, -1.6], [-1, 9.6, -1.3]);
    hall(m, P, { x: 3.4, z: -1.6, w: 3, d: 5.4, h: 2.6, rh: 1.3, door: 0, wins: [1, 1, 0, 0], over: 0.6, spikes: false });
    for (let i = 0; i < 9; i++) m.put(new T.IcosahedronGeometry(0.5, 0), i % 3 ? ['#8d8a90'] : ['#d99a55'], { at: [2.4 + (i % 3) * 0.8, 0.3 + (i > 5 ? 0.6 : 0), 2.6 + Math.floor(i / 3) % 2 * 0.8], r: [i, i * 2, 0] });
    m.box(1, 0.6, 0.5, P.dark, [-3.8, 0, 2.8]); m.box(0.4, 0.7, 0.4, P.wood, [-3.8, -0.1, 2.8]); m.brazier(1, 0, 3.6, 1.2, P); m.door = [-1.2, 4.6];
  },
  armoury(m, P) { barracks(m, P); for (let i = 0; i < 4; i++) { m.cyl(0.55, 0.55, 0.14, i % 2 ? P.gold : P.cloth, [-3.6 + i * 1.1, 1.5, 3.25], { n: 10, r: [H, 0, 0] }); } m.box(3, 0.12, 0.12, P.trim, [4.6, 1.4, 3.6]); for (let i = 0; i < 6; i++) { m.box(0.07, 2.6, 0.07, P.wood, [3.4 + i * 0.48, 0, 3.7], { r: [-0.12, 0, 0] }); m.put(new T.ConeGeometry(0.11, 0.4, 4), P.gold, { at: [3.4 + i * 0.48, 2.75, 3.37] }); } },
  archery(m, P) { barracks(m, P); for (const x of [-4.8, -2.4, 4.6]) { for (const s of [-1, 1]) m.box(0.12, 2, 0.12, P.trim, [x + s * 0.4, 0, 4.2], { r: [0.16, 0, 0] }); [[0.85, P.cream], [0.58, P.red], [0.28, P.gold]].forEach(([r, c], i) => m.cyl(r, r, 0.12, c, [x, 1.4, 4.35 + i * 0.05], { n: 12, r: [H + 0.16, 0, 0] })); } },
  siegeworks(m, P) {
    m.box(16.4, 0.7, 13.4, P.earth, [0, -0.62, 0]);
    hall(m, P, { x: -3.6, z: -2.4, w: 8, d: 7.6, h: 5.2, rh: 2.6, wins: [0, 2, 2, 2] }); m.arch(4, 4.2, P.trim, [-3.6, 0, 1.46]);
    // Half finished catapult
    for (const s of [-1, 1]) { m.box(0.4, 0.4, 5, P.wood, [4.4 + s * 1.1, 0.7, 1.6]); for (const z of [-0.2, 3.4]) m.cyl(0.8, 0.8, 0.25, P.trim, [4.4 + s * 1.5 + 0.12, 0.8, z], { n: 10, r: [0, 0, H] }); m.box(0.32, 2.6, 0.32, P.wood, [4.4 + s, 1, 1.4]); }
    m.box(2.4, 0.35, 0.35, P.wood, [4.4, 3.3, 1.4]); m.box(0.32, 5.6, 0.32, P.wood, [4.4, 1.2, 0.6], { r: [0.75, 0, 0] });
    m.box(0.5, 7, 0.5, P.trim, [6.8, 0, -4.8]); m.box(0.35, 0.35, 5, P.trim, [6.8, 6.8, -3.2]); m.box(0.05, 3.4, 0.05, P.cream, [6.8, 3.4, -1.2]); m.box(1.2, 0.9, 1.2, P.stone, [6.8, 2.5, -1.2]);
    for (let i = 0; i < 6; i++) m.ball(0.45, P.stone, [0.6 + (i % 3) * 0.95, 0.4 + (i > 2 ? 0.7 : 0), 4.8 - (i > 2 ? 0.2 : 0)], { n: 7 });
    m.banner(1.2, 2.6, P.cloth, [-6.4, 5, 1.5]); m.brazier(1.4, 0, -2, 1.4, P); m.door = [-3.6, 3];
  },
  lamp(m, P) { m.box(0.7, 0.8, 0.7, P.stone, [0, -0.5, 0]); m.cyl(0.07, 0.12, 2.9, P.trim, [0, 0.3, 0], { n: 6, open: true, e: { s: [1.2, 1.35, 1.2] } }); m.cyl(0.36, 0.22, 0.5, P.glass, [0, 3.1, 0], { n: 6, light: 'window', e: { at: [0, 4.1, 0] } }); m.put(new T.ConeGeometry(0.46, 0.4, 6).translate(0, 0.2, 0), P.gold, { at: [0, 3.6, 0], e: { at: [0, 4.6, 0], s: [0.8, 3, 0.8] } }); m.fire(0, 3.3, 0, 4.3); },
  pillory(m, P) {
    m.cyl(0.95, 1, 0.9, P.stone, [0, -0.6, 0], { n: 8 }); m.cyl(0.12, 0.2, 5, P.trim, [0, 0.3, 0], { n: 6, open: true }); m.put(new T.ConeGeometry(0.22, 1, 5).translate(0, 0.5, 0), P.gold, { at: [0, 5.2, 0], e: { s: [1.2, 2, 1.2] } });
    m.box(1.7, 0.16, 0.2, P.trim, [0, 3.9, 0]); for (const s of [-1, 1]) { m.cyl(0.05, 0.05, 1.3, P.gold, [s * 0.75, 2.6, 0], { n: 4, open: true }); m.put(new T.TorusGeometry(0.16, 0.045, 4, 8), P.gold, { at: [s * 0.75, 2.45, 0] }); }
    m.banner(0.55, 1.6, P.cloth, [0, 3.7, 0.24]);
  },
  meadow(m, P) {
    m.cyl(3.7, 3.9, 0.66, P.lawn, [0, -0.6, 0], { n: 14 }); m.blossoms(0, 0.32, 0, 6.6, 6.6, 46, FESTIVE);
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, r = 1.6 + (i % 3) * 0.8; m.bush(Math.sin(a) * r, 0, Math.cos(a) * r, 0.3 + (i % 3) * 0.09); m.spike(0.9 + (i % 3) * 0.3, [Math.sin(a) * r, 0, Math.cos(a) * r], 0.12, [Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4], P.dark); }
    for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; m.put(new T.IcosahedronGeometry(0.26, 0), P.stone, { at: [Math.sin(a) * 3.7, 0.08, Math.cos(a) * 3.7], r: [i, i, 0] }); }
  },
  well(m, P) {
    m.cyl(1.9, 1.95, 0.75, P.stone, [0, -0.6, 0], { n: 14 }); m.cyl(1.05, 1.15, 0.95, P.stone, [0, 0.1, 0], { n: 12 }); m.cyl(0.85, 0.85, 0.05, P.water, [0, 1.02, 0], { n: 12, light: 'water' });
    for (const s of [-1, 1]) m.box(0.2, 2.6, 0.2, P.trim, [s * 1.1, 0.3, 0]); roof(m, P, 2, 0.9, 3, [0, 2.8, 0], { axis: 'x', spikes: false }); m.cyl(0.1, 0.1, 2.2, P.wood, [1.1, 2.3, 0], { n: 6, r: [0, 0, H] }); m.box(0.04, 0.9, 0.04, P.cream, [0, 1.4, 0]); m.cyl(0.2, 0.16, 0.3, P.wood, [0, 1.15, 0], { n: 7 });
    m.blossoms(1.4, 0.3, 1.1, 0.7, 0.5, 6, FESTIVE); m.door = [0, 2];
  },
  fertility(m, P) {
    m.cyl(1.4, 1.5, 0.95, P.stone, [0, -0.6, 0], { n: 12 }); m.cyl(0.95, 1.05, 1.1, P.marble, [0, 0.3, 0], { n: 10 });
    // Mother and child, round and calm
    m.put(new T.LatheGeometry([[0, 0], [0.85, 0], [0.95, 0.7], [0.5, 1.7], [0.62, 2.4], [0.24, 3.05]].map((q) => new T.Vector2(...q)), 12), P.marble, { at: [0, 1.4, 0], e: { s: [0.75, 1.3, 0.75] } });
    m.ball(0.42, P.marble, [0, 4.8, 0], { n: 10, e: { at: [0, 5.7, 0], s: [0.8, 1.3, 0.8] } }); m.ball(0.44, P.marble, [0.1, 3.2, 0.62], { n: 8, s: [1.2, 0.8, 0.8], e: { at: [0.1, 3.8, 0.4] } }); m.ball(0.2, P.marble, [0.5, 3.45, 0.72], { n: 7, e: { at: [0.5, 4.1, 0.5] } });
    m.put(new T.TorusGeometry(0.75, 0.09, 5, 16), P.gold, { at: [0, 5.1, -0.1], e: { at: [0, 6.1, -0.1] } }); m.blossoms(0, 0.45, 0, 2.6, 2.6, 18, FESTIVE);
  },
  column(m, P) { m.box(1.8, 0.95, 1.8, P.stone, [0, -0.6, 0]); m.cyl(0.46, 0.58, 5.6, P.marble, [0, 0.35, 0], { n: 12, open: true }); m.box(1.4, 0.4, 1.4, P.marble, [0, 5.95, 0]); m.ball(0.5, P.gold, [0, 6.85, 0], { n: 10, e: { at: [0, 7.4, 0], s: [0.6, 2.4, 0.6] } }); for (const y of [1.8, 3.6]) m.cyl(0.6, 0.6, 0.2, P.gold, [0, y, 0], { n: 12, open: true }); },
  nameWell(m, P) {
    m.cyl(2.9, 3, 0.75, P.stone, [0, -0.6, 0], { n: 16 }); m.cyl(2.3, 2.4, 0.6, P.marble, [0, 0.1, 0], { n: 14 }); m.cyl(2, 2, 0.05, P.water, [0, 0.68, 0], { n: 14, light: 'water' });
    m.box(2.8, 2.4, 0.5, P.marble, [0, 0.6, -0.6], { e: { s: [1, 1.35, 1] } }); m.arch(2.6, 3, P.marble, [0, 0.9, -0.33]); m.sheet(1.9, 0.8, P.gold, [0, 1.7, -0.3]);
    figure(m, P, 0, 3, -0.6, 1.1); for (const s of [-1, 1]) { m.cyl(0.35, 0.15, 0.3, P.gold, [s * 1.1, 1.1, 0.2], { n: 7 }); m.box(0.1, 0.6, 0.1, ['#d6f1f6'], [s * 1.1, 0.65, 0.45], { light: 'water' }); m.bush(s * 2.3, 0.1, 1.6, 0.3); }
    m.door = [0, 3.1];
  },
  cave(m, P) {
    for (const [x, z, r, h] of [[-3.2, -1.6, 2.4, 4.6], [3.2, -1.4, 2.3, 4], [0, -2.6, 3.1, 5.4], [-2.8, 1.6, 1.5, 2.6], [2.9, 1.7, 1.5, 2.8]]) m.put(new T.IcosahedronGeometry(1, 1), ['#8a7f76'], { at: [x, h * 0.3, z], s: [r * 0.85, h * 0.62, r * 0.85], r: [0.3, x, 0], e: { s: [r * 0.8, h * 0.85, r * 0.8] } });
    m.arch(2.8, 2.9, P.stone, [0, 0, 2.02]); m.arch(2.3, 2.5, P.dark, [0, 0, 2.08]); m.box(3.4, 0.6, 1, P.stone, [0, 2.8, 1.6]); m.box(3.4, 0.4, 3, P.stone, [0, -0.3, 2.6]);
    for (const s of [-1, 1]) { m.loft([[0.8, 0.8, -0.4], [0.5, 0.5, 3.4], [0, 0, 4.2]], P.stone, [s * 1.9, 0, 2.6], { e: { s: [1, 1.4, 1] } }); m.brazier(s * 2.6, 0, 4, 1.1, P); m.spike(3.4, [s * 3.4, 2.2, -0.6], 0.4, [0, 0, -s * 0.25]); }
    m.put(new T.PlaneGeometry(0.7, 0.7).rotateZ(PI / 4), P.gold, { at: [0, 3.15, 2.13], light: 'rune' }); m.door = [0, 4.6];
  },
  wall(m, P) { m.loft([[10, 1.8, -4], [10, 1.5, 5], [10, 1.9, 5.05], [10, 1.9, 5.3]], P.stone, [0, 0, 0]); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) m.box(1.1, 0.75, 0.3, P.stone, [(i - 2) * 2, 5.3, s * 0.78], { e: { s: [0.7, 2, 1] } }); },
  strongWall(m, P) {
    m.loft([[10, 2.9, -4], [10, 2.3, 6.4], [10, 2.9, 6.5], [10, 2.9, 6.9]], P.stone, [0, 0, 0]);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) m.box(1.2, 1, 0.4, P.stone, [(i - 2) * 2, 6.9, s * 1.2], { e: { s: [0.7, 2, 1] } });
    for (const x of [-3.3, 0, 3.3]) for (const s of [-1, 1]) m.loft([[1.1, 0.7, -1.6], [0.8, 0.3, 5.6]], P.marble, [x, 0, s * 1.35]); m.box(10, 0.4, 2.7, P.gold, [0, 3.4, 0]);
  },
  gate(m, P) {
    for (const s of [-1, 1]) { m.loft([[2.8, 3.8, -4], [2.4, 3.3, 7.2], [3, 3.9, 7.4], [3, 3.9, 8]], P.stone, [s * 3.4, 0, 0]); roof(m, P, 3, 1.4, 3.6, [s * 3.4, 8, 0], { spikes: true }); m.brazier(s * 1.85, 0, 2, 1.5, P); m.banner(0.9, 2.6, P.cloth, [s * 3.4, 6.6, 1.8]); }
    m.box(4.4, 1.6, 2.4, P.stone, [0, 5, 0]); for (let i = 0; i < 6; i++) m.box(0.16, 1.4, 0.16, P.gold, [(i - 2.5) * 0.7, 3.7, 0]); m.windows(P, 0, 0, 4.2, 2.42, 5.5, [2, 0, 2, 0]);
  },
  siren(m, P) {
    wonder(m, P); m.loft([[9, 9, 0], [6.4, 6.4, 9], [7.4, 7.4, 9.4]], P.marble, [0, 5, 0]);
    // A singing figure with raised arms under a halo
    m.put(new T.LatheGeometry([[0, 0], [2.8, 0], [1.6, 4], [1.1, 7], [1.7, 9.4], [0.5, 11.4]].map((q) => new T.Vector2(...q)), 14), P.marble, { at: [0, 14.4, 0] }); m.ball(1.15, P.marble, [0, 26.8, 0], { n: 12 });
    for (const s of [-1, 1]) m.cyl(0.35, 0.55, 6, P.marble, [s * 1.5, 23, 0.3], { n: 8, r: [0.2, 0, -s * 0.55] }); m.put(new T.TorusGeometry(3.4, 0.25, 6, 32), P.gold, { at: [0, 28, -0.4], light: 'glow' });
    for (let i = 0; i < 8; i++) { const a = i * (PI / 4), x = Math.sin(a) * 9.4, z = Math.cos(a) * 9.4; m.column(x, 5, z, 8, 0.6, P.pillar); m.ball(0.7, ['#ffe6a8'], [x, 13.8, z], { n: 8, light: 'glow' }); }
  },
  earthquake(m, P) {
    wonder(m, P); for (let i = 0; i < 5; i++) m.box(14 - i * 2.4, 4.2, 14 - i * 2.4, i % 2 ? P.wall : P.stone, [0, 5 + i * 4.1, 0], { r: [0, i * 0.2, 0], tint: 1, e: { s: [1, 1.05, 1] } });
    m.put(new T.DodecahedronGeometry(2.6), ['#b89468'], { at: [0, 28.4, 0], r: [0.4, 0.3, 0] }); for (let i = 0; i < 6; i++) { const a = i * 1.047; m.put(new T.ConeGeometry(1.6, 11, 5), P.stone, { at: [Math.sin(a) * 10, 9, Math.cos(a) * 10], r: [Math.cos(a) * 0.35, i, -Math.sin(a) * 0.35] }); }
    m.put(new T.TorusGeometry(4.2, 0.3, 6, 28).rotateX(H), P.gold, { at: [0, 26.4, 0], light: 'glow' });
  },
  hurricane(m, P) {
    wonder(m, P); // Twisted tower
    const rings = []; for (let i = 0; i <= 14; i++) { const k = i / 14, a = k * 3.6, r = 4.4 * (1 - k) ** 1.2; rings.push([9 - 5.6 * k + Math.sin(k * 9) * 0.6, 9 - 5.6 * k, 22 * k, Math.sin(a) * (r * 0.28), Math.cos(a) * (r * 0.28)]); }
    m.loft(rings, P.wall, [0, 5, 0], { tint: 1 }); for (let j = 0; j < 4; j++) m.put(new T.TorusGeometry(5.4 - j * 0.6, 0.32, 5, 26, PI * 1.5).rotateX(H), P.gold, { at: [0, 9 + j * 5, 0], r: [0.16, j * 1.3, 0.1] });
    m.put(new T.OctahedronGeometry(2), ['#bfe4f4'], { at: [0, 30.4, 0], s: [1, 1.6, 1], light: 'glow' });
    for (const [x, z] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) { m.loft([[2.4, 2.4, 0], [1.4, 1.4, 11], [0, 0, 13]], P.stone, [x, 4.4, z]); m.banner(1.6, 4, P.cloth, [x, 14, z + 0.9]); }
  },
  volcano(m, P) {
    wonder(m, P); m.cyl(3.4, 10.4, 17, ['#7d6b60', null, 'ashlar'], [0, 5, 0], { n: 11 }); m.cyl(4.2, 3.5, 1.4, P.gold, [0, 21.8, 0], { n: 11, open: true }); m.cyl(3.2, 3.2, 0.4, ['#ff8a3c'], [0, 22, 0], { n: 11, light: 'glow' });
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; m.put(new T.PlaneGeometry(0.8, 15), ['#e0863c'], { at: [Math.sin(a) * 6.95, 13.4, Math.cos(a) * 6.95], r: [-0.39, a, 0], e: { r: [-0.36, a, 0] }, light: 'glow' }); const b = a + 0.52; m.loft([[2, 2, 0], [1, 1, 15], [0, 0, 18]], P.stone, [Math.sin(b) * 11, 4.4, Math.cos(b) * 11]); }
    m.smoke.push([0, 24, 0], [1, 24, 1], [-1, 24, 0]); m.fire(0, 23, 0); m.fire(1.4, 22.6, 0.8); m.fire(-1.2, 22.6, -0.8);
  },
};

function stall(m, P, colour) {
  m.box(8.6, 0.75, 7.6, P.stone, [0, -0.62, 0]);
  for (const x of [-3.4, 3.4]) for (const z of [-1.8, 1.4]) m.box(0.16, z < 0 ? 3.3 : 2.4, 0.16, P.trim, [x, 0, z], { e: { s: [1, 1.3, 1] } });
  for (let i = 0; i < 8; i++) m.put(new T.BoxGeometry(0.95, 0.08, 4.4), i % 2 ? P.cream : colour, { at: [(i - 3.5) * 0.95, 2.95, 0], r: [0.24, 0, 0], sway: 0.012, e: { at: [(i - 3.5) * 0.95, 3.6, 0], r: [0.5, 0, 0] } });
  m.box(6.4, 1, 1, P.wood, [0, 0.1, 0.4]); m.box(2, 1.2, 0.8, P.wood, [-1.6, 0.1, -2.4]); crate(m, P, 1.6, -2.4); crate(m, P, 2.6, -2.2, 0.6);
  m.door = [0, 3.8];
}
function barracks(m, P) {
  hall(m, P, { z: -1.6, w: 11, d: 6.6, h: 4.2, rh: 2.2, axis: 'x', wins: [3, 2, 4, 2] });
  m.loft([[3.2, 3.2, -0.6], [2.8, 2.8, 6.2], [3.4, 3.4, 6.4], [3.4, 3.4, 7.2]], P.stone, [-5, 0, -3.2], { e: { s: [1, 1.3, 1] } }); for (const [x, z] of Mason.around(-5, -3.2, 3.2, 3.2, [2, 2, 2, 2], -0.2)) m.box(0.7, 0.6, 0.4, P.stone, [x, 7.2, z]);
  m.box(0.14, 4, 0.14, P.trim, [6, 0, 4.4]); m.banner(1.1, 1.8, P.cloth, [5.4, 3.9, 4.45]); m.brazier(1.6, 0, 3.6, 1.3, P); m.door = [0, 3];
}
/** Terrace of all wonders */
function wonder(m, P) {
  for (let i = 0; i < 4; i++) m.box(29 - i * 3, i ? 1.4 : 2, 29 - i * 3, i % 2 ? P.stone : P.marble, [0, i ? i * 1.3 : -0.7, 0]);
  for (let i = 0; i < 6; i++) m.box(5, 0.85, 1.2, P.marble, [0, i * 0.8 - 0.05, 14.4 - i * 1], {});
  for (const x of [-12.4, 12.4]) for (const z of [-12.4, 12.4]) { m.brazier(x, 1.2, z, 2.4, P); m.spike(9, [x * 0.9, 2.6, z * 0.9], 0.9, [Math.sign(z) * 0.1, 0, -Math.sign(x) * 0.1], P.stone); }
  m.door = [0, 15];
}

const CALM = { highrise: { rise: 1, taper: 0 }, field: { rise: 1, taper: 0 }, wall: { rise: 1.05, taper: 0 }, strongWall: { rise: 1.05, taper: 0 } };
const DROOP = new Set(['highrise']);

/** A finished model from a Mason. */
export function finish(m, size, { both = true } = {}) {
  return { parts: [{ geometry: m.build(), material: townMaterial({ both }) }], size, door: m.door, fires: m.fires, smoke: m.smoke };
}

/**
 * @param {string} type key of BUILDINGS @param {string} [people] @param {number} [_level]
 * @returns {{ parts: { geometry: T.BufferGeometry, material: T.Material }[], size: number[], door: number[], fires: number[][], smoke: number[][], stack?: { step: number, roof: any } }}
 *   fires: [x, y, z, y when evil, −1: only when evil]; stack: draw one per storey, `step` metres apart, and the roof on top
 */
export function building(type, people = 'lindra', _level = 0) {
  const make = TYPES[type], b = BUILDINGS[type];
  if (!make || !b) throw new Error(`Unknown building ${type}`);
  const m = new Mason(CALM[type]), P = paletteOf(people);
  make(m, P);
  const size = [b.w / 1000, b.d / 1000, b.h / 1000], model = finish(m, size);
  if (DROOP.has(type)) {
    const r = new Mason({ rise: 1, taper: 0 });
    r.box(8.6, 0.8, 0.4, P.stone, [0, 0, 4.1]); r.box(8.6, 0.8, 0.4, P.stone, [0, 0, -4.1]); for (const s of [-1, 1]) { r.box(0.4, 0.8, 8.6, P.stone, [s * 4.1, 0, 0]); for (const e of [-1, 1]) r.spike(3.4, [s * 4, 0, e * 4], 0.4); }
    r.box(4, 1.5, 3.4, P.wall, [-1, 0, -1.2], { tint: 1 }); roof(r, P, 4.6, 1.5, 4, [-1, 1.5, -1.2]); r.box(0.8, 2.4, 0.8, P.stone, [2.6, 0, -2.6]); r.smoke.push([2.6, 2.7, -2.6]); r.sheet(1.6, 1.1, P.cream, [1.8, 0.9, 1.8], 0.4, { sway: 0.03 });
    return { ...model, stack: { step: size[2], roof: finish(r, [size[0], size[1], 3]) } };
  }
  return model;
}
export const KEYS = Object.keys(TYPES);

/** Two metres square of grain: three rows of upright ears that sway; the game stretches it to the field and to the growth. */
export function crop() {
  const m = new Mason({ rise: 1, taper: 0 }), ear = ['#ffffff'], stem = ['#dcdcc0'];
  Object.assign(m, { layer: 0, light: 0, seed: 0, own: null });
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.335 + (((i * 7 + j * 3) % 5) - 2) * 0.03, z = (j - 1) * 0.627, a = (i * 2.4 + j) % 6.28;
    for (let k = 0; k < 3; k++) {
      const t = a + k * 2.1, dx = Math.sin(t), dz = Math.cos(t), top = 0.94 + (k % 2) * 0.1, n = new T.Vector3(dx * 0.3, 1, dz * 0.3).normalize(), at = (r, w, y) => [x + dx * r - dz * w, y, z + dz * r + dx * w];
      const blade = [at(0.02, -0.1, 0), at(0.02, 0.1, 0), at(0.12, 0, top)], head = [at(0.08, -0.09, top - 0.32), at(0.08, 0.09, top - 0.32), at(0.16, 0, top + 0.22)], bent = (l) => l.map(([u, y, v]) => [u, y * 0.88, v]);
      m.tri(blade, bent(blade), n, [stem[0], stem[0], ear[0]], [stem[1], stem[1], ear[1]], { sway: [0, 0, 0.13], tint: 1 });
      m.tri(head, bent(head), n, ear[0], ear[1], { sway: [0.09, 0.09, 0.16], tint: 1 });
    }
  }
  return finish(m, [2, 2, 1.2]);
}
