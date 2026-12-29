// Fields, stores, markets and workshops, see ../README.md. All forms come from ./arch.js.

import * as T from 'three';
import { box } from '../../kit/index.js';
import * as Fine from './fine.js';
import { cone, cyl, lathe } from './fine.js';
import { seeded } from '../../kit/random.js';
import { HIGH, TILE, bankPlants, cropTile } from '../../nature/crops.js';
import { ball, Builder, CANDLE, gem, grid, MURK, PEWTER, RUST, soup, taper, tube } from './arch.js';

const { abs, cos, floor, hypot, max, min, PI, sin, sqrt } = Math, Q = PI / 2;
/** Whole building in evil: taller and a little drawn in towards the top. */
const loom = (k, h, pinch = 0.05) => (v) => { if (v.y > 0) { const t = min(1.5, v.y / h); v.x *= 1 - pinch * t; v.z *= 1 - pinch * t; v.y *= k; } };
const IRON = ['#5f564e'], STRAW = ['#f0c65c'], CLAY = ['#e88552'], ORE = ['#8f7f92'], ROCK = ['#a89a88'], EARTH = ['#8a5f3e'], LEAF = ['#6fa53d'], WATER = ['#5fc3df', MURK], SACK = ['#e6cf9f'], CUT = ['#f0cd92'], PLANK = ['#c9a36c'], MARBLE = ['#efe4d0'], HOLE = ['#2b221d'];

// ---------------------------------------------------------------- small helpers

/** Round wall with a clean texture: radius r0 below, r1 above. */
const round = (b, mat, r0, r1, h, c, y = 0, n = 16, o = {}) => b.add(mat, grid(n, 2, (u, v) => { const a = u * 2 * PI, r = r0 + (r1 - r0) * v; return [sin(a) * r, y + v * h, cos(a) * r, a * r0, v * h]; }), c, undefined, undefined, 1, { uv: true, ...o });
const disc = (b, mat, r, y, c, n = 16, o = {}) => b.add(mat, Fine.disc(r, n).rotateX(-Q), c, [0, y, 0], undefined, 1, o);
/** fn on n places around a circle, facing outwards. */
const ring = (b, n, r, y, fn, a0 = 0) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * 2 * PI; b.at([sin(a) * r, y, cos(a) * r], a, () => fn(i)); } };
function sack(b, s = 1, c = SACK) {
  b.add('detail', ball(7), c, [0, 0.3 * s, 0], [0, b.r.rr(0, 3), 0], [0.27 * s, 0.33 * s, 0.24 * s]);
  b.add('detail', cone(0.13 * s, 0.2 * s, 5), c, [0, 0.66 * s, 0], [PI, 0, 0]); b.add('detail', cyl(0.06 * s, 0.06 * s, 0.05 * s, 5), ['#a8482f'], [0, 0.585 * s, 0]);
}
/** Pigeon, a raven in evil. */
function pigeon(b, c = ['#eef0f4']) {
  b.add('detail', ball(6), c, [0, 0.14, 0], [0.25, 0, 0], [0.1, 0.1, 0.17]); b.add('detail', ball(5), c, [0, 0.27, 0.12], undefined, 0.065);
  b.add('detail', soup([[[-0.04, 0.14, -0.12], [0.04, 0.14, -0.12], [0.08, 0.1, -0.34]], [[-0.04, 0.14, -0.12], [0.08, 0.1, -0.34], [-0.08, 0.1, -0.34]]]), ['#8f9db8']); b.add('detail', cone(0.025, 0.08, 3), ['#f0a030'], [0, 0.265, 0.2], [Q, 0, 0]);
}
function hammer(b, l = 0.7) { b.wood(0.05, l, 0.05, [0, l / 2, 0], undefined, PLANK); b.add('detail', box(0.28, 0.14, 0.14), IRON, [0, l, 0]); }
/** Lying logs, w wide, with pale ends; along z. */
function logs(b, w, n, l = 2.6, r = 0.24) {
  for (let j = 0; j < n; j++) for (let i = 0; i < floor(w / (2 * r)) - j; i++) {
    const x = (i + j / 2 + 0.5) * 2 * r - w / 2, y = r + j * r * 1.72, L = l * b.r.rr(0.9, 1.05), z = b.r.rr(-0.1, 0.1);
    b.add('detail', Fine.drum(r, r, L, 7, 1, true), 'wood', [x, y, z], [Q, 0, 0], 1, { grain: true, jitter: 0.14 });
    for (const s of [-1, 1]) { b.add('detail', Fine.disc(r, 7), CUT, [x, y, z + s * L / 2], [0, s > 0 ? 0 : PI, 0]); b.add('detail', Fine.disc(r * 0.45, 6), ['#c99a5e'], [x, y, z + s * (L / 2 + 0.012)], [0, s > 0 ? 0 : PI, 0]); }
  }
}
function planks(b, w = 1.1, l = 3, n = 5) { for (let j = 0; j < n; j++) { for (let i = 0; i < 3; i++) b.wood(w / 3 - 0.03, 0.09, l * b.r.rr(0.92, 1.04), [(i - 1) * w / 3, 0.2 + j * 0.17, b.r.rr(-0.08, 0.08)], undefined, CUT, { jitter: 0.1 }); for (const s of [-1, 1]) b.wood(w, 0.08, 0.1, [0, 0.115 + j * 0.17, s * l * 0.36]); } }
/** Ore lumps with thorns that glint. */
function ore(b, w, d, h, n = 9, c = ORE) {
  const { rr } = b.r;
  for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt(i / n), s = rr(0.16, 0.26); b.add('detail', new T.DodecahedronGeometry(1, 0), c, [cos(a) * q * w / 2, h * (1 - q * q) + s * 0.3, sin(a) * q * d / 2], [i, i * 2, 0], [s, s * 0.8, s], { jitter: 0.15 }); }
  for (let i = 0; i < n / 2; i++) { const a = i * 2.4 + 1, q = Math.sqrt(i / n); b.add('detail', gem(), 'gold', [cos(a) * q * w / 2, h * (1 - q * q) + 0.24, sin(a) * q * d / 2], [i, i, 0], [0.07, 0.13, 0.07], { glow: 0.25 }); }
}

// ---------------------------------------------------------------- small finds, also used by war.js
// All stand on y = 0 around the origin of the frame, front +z, and suit good and evil from one geometry.

const TAU = PI * 2, WICKER = ['#b98647'], COIN = ['#f2bf45'];
const each = (n, f) => { for (let i = 0; i < n; i++) f(i, i * 2.4, sqrt((i + 0.5) / n)); };

/** Things strewn on the ground in a circle: shavings, splinters, shards, coal. */
export function strewn(b, n, r, c, s = [0.09, 0.02, 0.05], y = 0.02) {
  const { rr } = b.r, L = [];
  each(n, (i, a, q) => { const x = cos(a) * q * r, z = sin(a) * q * r, t = rr(0, 6), l = s[0] * rr(0.7, 1.4), w = s[2] * rr(0.7, 1.4), h = s[1] * rr(0.6, 1.6); L.push([[x - cos(t) * l, y, z - sin(t) * l], [x + sin(t) * w, y + h, z - cos(t) * w], [x + cos(t) * l, y + h * 0.4, z + sin(t) * l]].reverse()); });
  b.add('detail', soup(L), c);
}
/** Foam lines on running water, 1.5 m wide along z, with a fish that shows its back. */
function ripples(b, n = 7, l = 1, w = 1.3) { const { rr } = b.r; for (let i = 0; i < n; i++) { const q = rr(0.2, 0.42), x = rr(-0.5, 0.5) * (w - q); b.add('detail', grid(3, 1, (u, v) => [x + (u - 0.5) * q, 0.012, (i / n - 0.5) * l + 0.3 * q * (2 * u - 1) ** 2 + (v ? -0.025 : 0.025) * (1 - (2 * u - 1) ** 2)]), ['#e9fbff'], undefined, undefined, 1, { glow: 0.25 }); } }
function fish(b, c = ['#f08a3c']) { b.add('detail', ball(6), c, undefined, undefined, [0.05, 0.05, 0.17]); b.add('detail', soup([[[0, 0, -0.14], [0, 0.08, -0.27], [0, -0.06, -0.26]], [[0, 0.03, 0.04], [0, 0.1, -0.06], [0, 0.03, -0.1]]]), c); }
/** Curled shavings under a plane or a saw. */
export function curls(b, n = 7, r = 0.5, c = CUT) { const { rr } = b.r; each(n, (i, a, q) => b.add('detail', grid(5, 1, (u, v) => { const t = u * 5.2, k = 0.03 + 0.05 * u; return [(v - 0.5) * 0.07 + u * 0.03, 0.08 + sin(t) * k, cos(t) * k]; }), c, [cos(a) * q * r, 0, sin(a) * q * r], [0, rr(0, 6), 0], 1, { jitter: 0.12 })); }
/** Soft heap with a rough surface. */
export function heap(b, r, h, c, o = {}) { const n = 9; b.add('detail', grid(n, 3, (u, v) => { const a = u * TAU, k = [1, 0.72, 0.36, 0][Math.round(v * 3)] * (1 + 0.09 * sin(a * 3 + v * 9)); return [sin(a) * r * k, h * [0, 0.42, 0.85, 1][Math.round(v * 3)], cos(a) * r * k]; }), c, undefined, undefined, 1, o); }
/** Woven basket; fill is drawn at its rim. */
export function basket(b, r = 0.26, fill, c = WICKER) {
  for (const [y, k0, k1] of [[0, 0.74, 0.92], [0.5, 0.92, 1]]) b.add('detail', Fine.drum(r * k1, r * k0, r * 0.6, 9, 1, true), c, [0, r * (0.3 + y * 1.2), 0], undefined, 1, { grain: true });
  b.add('detail', Fine.hoop(r, r * 0.09, 3, 9), c, [0, r * 1.2, 0], [Q, 0, 0]); b.add('detail', Fine.disc(r * 0.95, 8), ['#4a3524'], [0, r * 0.95, 0], [-Q, 0, 0]);
  b.at([0, r * 0.95, 0], 0, () => fill?.(r));
}
export const apples = (b, r, n = 7, c = [['#d8402f'], ['#e8b23a']]) => each(n, (i, a, q) => b.add('detail', new T.IcosahedronGeometry(1, 0), c[i % c.length], [cos(a) * q * r * 0.72, 0.05 + 0.05 * (1 - q), sin(a) * q * r * 0.72], [i, i, 0], 0.075));
export const loaves = (b, r) => each(4, (i, a) => b.add('detail', ball(5), ['#c98a45'], [cos(a) * r * 0.4, 0.06 + 0.03 * i, sin(a) * r * 0.4], [0, a, 0.3], [0.17, 0.08, 0.08], { jitter: 0.12 }));
/** Sack with a rolled rim, full of grain, coal, ore … */
export function openSack(b, s = 1, fill = STRAW, o = {}) {
  b.add('detail', lathe([[0.2, 0], [0.29, 0.12], [0.27, 0.36], [0.23, 0.46]], 9), SACK, undefined, undefined, s); b.add('detail', Fine.hoop(0.235, 0.045, 4, 9), SACK, [0, 0.46 * s, 0], [Q, 0, 0], s);
  b.at([0, 0.42 * s, 0], 0, () => heap(b, 0.23 * s, 0.13 * s, fill, o));
}
/** Hen; in evil a raven with a bright eye that has found something shiny. peck: head down */
export function hen(b, c = ['#f4efe6'], peck = false) {
  b.add('detail', ball(6), c, [0, 0.19, 0], [0.2, 0, 0], [0.11, 0.115, 0.17]); b.add('detail', soup([[[-0.05, 0.22, -0.1], [0.05, 0.22, -0.1], [0, 0.4, -0.25]], [[0.05, 0.22, -0.1], [-0.05, 0.22, -0.1], [0, 0.18, -0.27]]]), c);
  const h = peck ? [0, 0.12, 0.23] : [0, 0.35, 0.13]; b.add('detail', cone(0.07, 0.2, 5), c, peck ? [0, 0.18, 0.15] : [0, 0.28, 0.1], peck ? [2, 0, 0] : [0.2, 0, 0]); b.add('detail', ball(5), c, h, undefined, 0.055);
  b.add('detail', cone(0.022, 0.08, 3), ['#f0a030'], [h[0], h[1] - (peck ? 0.04 : 0), h[2] + (peck ? 0.05 : 0.07)], [peck ? 2.4 : Q, 0, 0]); for (const s of [-1, 1]) { b.add('detail', gem(), ['#2a1c14', CANDLE], [s * 0.045, h[1] + 0.015, h[2] + 0.02], undefined, 0.013, { glow: 0.9 }); b.add('detail', box(0.014, 0.1, 0.014), ['#e09a30'], [s * 0.04, 0.05, 0]); }
  b.add('detail', soup([[[0, h[1] + 0.04, h[2] + 0.05], [0, h[1] + 0.12, h[2] + 0.01], [0, h[1] + 0.03, h[2] - 0.06]]]), ['#e2402f']); if (peck) b.evil(() => b.add('detail', gem(), [PEWTER, PEWTER], [0, 0.03, 0.3], undefined, 0.05, { glow: 0.6 }));
}
export function mouse(b, c = ['#9a8f88']) { b.add('detail', ball(5), c, [0, 0.05, 0], undefined, [0.045, 0.045, 0.08]); for (const s of [-1, 1]) b.add('detail', Fine.disc(0.028, 5), c, [s * 0.03, 0.1, 0.04]); b.add('detail', tube([[0, 0.04, -0.07], [0.06, 0.02, -0.15], [0, 0.03, -0.24]], 0.01, 3), c); }
/** Coins, n in the stack. */
export const coins = (b, n = 5, r = 0.055) => { for (let i = 0; i < n; i++) b.add('detail', cyl(r, r, 0.018, 7), COIN, [0.008 * sin(i * 5), 0.01 + i * 0.021, 0.008 * cos(i * 3)], undefined, 1, { glow: 0.1 }); };
/** Iron-bound chest, lid open; fill at the rim. */
export function chest(b, w = 0.7, fill) {
  const d = w * 0.62, h = w * 0.46; b.wood(w, h, d, [0, h / 2, 0]); b.at([0, h, -d / 2], [-1.15, 0, 0], () => { b.add('detail', Fine.drum(d / 2, d / 2, w, 7, 1, false, 0, PI).rotateZ(Q).rotateX(-Q), 'wood', [0, 0.02, d / 2], undefined, [1, 0.6, 1], { grain: true }); });
  for (const x of [-0.36, 0.36]) b.add('detail', box(0.05, h + 0.02, d + 0.03), IRON, [x * w, h / 2, 0]); b.add('detail', box(0.11, 0.13, 0.03), 'gold', [0, h * 0.72, d / 2 + 0.01], undefined, 1, { glow: 0.3 });
  b.add('detail', box(w * 0.88, 0.02, d * 0.84), ['#3a2a1e'], [0, h + 0.002, 0]); b.at([0, h, 0], 0, () => fill?.(w, d));
}
export const treasure = (b, w, d) => { heap(b, d * 0.42, 0.13, COIN, { glow: 0.08 }); each(6, (i, a, q) => b.add('detail', gem(), i % 2 ? COIN : ['#e2503a'], [cos(a) * q * w * 0.3, 0.12 - q * 0.07, sin(a) * q * d * 0.3], [i, i, 0], 0.045, { glow: 0.3 })); };
/** Chalk marks of somebody who counts, on a wall facing +z; in evil they shine. */
export function tally(b, n = 9, s = 1) { const L = []; for (let i = 0; i < n; i++) { const g = floor(i / 5), k = i % 5, x = g * 0.42 + k * 0.075, t = (p, q, w = 0.012) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), ox = -dy / l * w, oy = dx / l * w; L.push([[p[0] + ox, p[1] + oy, 0], [p[0] - ox, p[1] - oy, 0], [q[0] - ox, q[1] - oy, 0]], [[p[0] + ox, p[1] + oy, 0], [q[0] - ox, q[1] - oy, 0], [q[0] + ox, q[1] + oy, 0]]); }; if (k < 4) t([x, 0.02 * sin(i * 3)], [x + 0.02, 0.26]); else t([g * 0.42 - 0.04, 0.05], [g * 0.42 + 0.29, 0.21]); } b.add('detail', soup(L), ['#fffaf0'], undefined, undefined, s, { glow: 0.25 }); }
/** Two wheel tracks of length l along z. */
export function ruts(b, l = 3, w = 0.95, c = ['#8a7a63']) { for (const s of [-1, 1]) b.add('detail', grid(1, 7, (u, v) => [s * w / 2 + (u - 0.5) * 0.12 + 0.07 * sin(v * 5), 0.012, (0.5 - v) * l]), c); }
/** Footprints of somebody who walked along +z. */
export function prints(b, n = 6, c = ['#8a7a63'], y = 0.015) { const L = []; for (let i = 0; i < n; i++) { const x = (i % 2 ? 1 : -1) * 0.1, z = i * 0.34; L.push([[x - 0.05, y, z - 0.1], [x - 0.055, y, z + 0.07], [x, y, z + 0.13]], [[x - 0.05, y, z - 0.1], [x, y, z + 0.13], [x + 0.055, y, z + 0.07]], [[x - 0.05, y, z - 0.1], [x + 0.055, y, z + 0.07], [x + 0.05, y, z - 0.1]]); } b.add('detail', soup(L), c); }
/** Leaning broom, foot at the origin. */
export function broom(b, l = 1.35) { b.beam([0, 0.2, 0], [0, l, -0.26], 0.035, 'trim'); b.add('detail', Fine.drum(0.035, 0.13, 0.32, 7, 1, true), STRAW, [0, 0.15, 0.01], [-0.2, 0, 0], [1, 1, 0.6], { grain: true }); b.add('detail', cyl(0.045, 0.06, 0.05, 6), 'accent', [0, 0.27, -0.02], [-0.2, 0, 0]); }
/** Thorns that have grown out of the ground, evil only. */
export function thorns(b, n = 5, h = 0.6) { b.evil(() => each(n, (i, a, q) => b.add('detail', cyl(0.004, 0.07, h * (1 - q * 0.45), 5), [PEWTER, RUST], [cos(a) * q * 0.22, h * 0.36, sin(a) * q * 0.22], [sin(a) * 0.5 * q, 0, -cos(a) * 0.5 * q]))); }
/** Crate of bottles in straw. */
export function bottles(b, n = 6, c = [['#4f8a5a'], ['#b0622f']]) { b.wood(0.66, 0.28, 0.46, [0, 0.14, 0], undefined, 'wood'); b.add('detail', box(0.58, 0.02, 0.38), STRAW, [0, 0.285, 0]); for (let i = 0; i < n; i++) b.add('detail', lathe([[0.055, 0], [0.055, 0.16], [0.02, 0.22], [0.022, 0.29]], 6), c[i % c.length], [(i % 3 - 1) * 0.19, 0.25, i > 2 ? 0.1 : -0.1], undefined, 1, { glow: 0.12 }); }
/** Jug and two cups on a barrel or a table, somebody just had a break. */
export function snack(b, c = ['#c4703f']) { b.add('detail', lathe([[0.06, 0], [0.1, 0.09], [0.05, 0.2], [0.065, 0.25]], 7), c); for (const [x, z] of [[0.18, 0.08], [0.1, -0.17]]) b.add('detail', cyl(0.045, 0.035, 0.08, 6), c, [x, 0.04, z]); b.add('detail', cyl(0.13, 0.13, 0.07, 9, 1, false), ['#f0c04a'], [-0.22, 0.035, 0.05]); b.add('detail', ball(5), ['#c98a45'], [-0.05, 0.05, 0.2], [0, 0.6, 0], [0.13, 0.06, 0.07]); }
/** Row of hand tools on pegs, w wide, on a wall facing +z. */
export function tools(b, w = 1.4, n = 5) {
  b.wood(w + 0.15, 0.09, 0.05, [0, 0.62, 0.02], undefined, 'trim');
  for (let i = 0; i < n; i++) b.at([((i + 0.5) / n - 0.5) * w, 0.6, 0.06], [0, 0, 0.07 * sin(i * 4)], () => {
    const k = i % 5; b.wood(0.035, k === 2 ? 0.2 : 0.42, 0.035, [0, k === 2 ? -0.1 : -0.21, 0], undefined, 'trim');
    if (k === 0) b.add('detail', box(0.19, 0.08, 0.08), IRON, [0, -0.42, 0]); else if (k === 1) b.add('detail', taper(0.2, 0.14, 0.03, 0.55), IRON, [0.05, -0.48, 0]); else if (k === 2) b.add('detail', cyl(0.025, 0.006, 0.3, 4), IRON, [0, -0.34, 0]); else if (k === 3) b.add('detail', soup([[[-0.05, -0.4, 0], [0.05, -0.4, 0], [0.09, -0.62, 0]], [[-0.05, -0.4, 0], [0.09, -0.62, 0], [-0.09, -0.62, 0]]]), IRON); else b.add('detail', Fine.hoop(0.09, 0.018, 3, 9, 4.7), IRON, [0, -0.5, 0]);
  });
}
/** Proud portrait of the ruler: friendly sun, in evil a crowned mask that looks down on everybody. On a wall facing +z. */
export function plaque(b, r = 0.3) { b.add('detail', cyl(r, r, 0.06, 10), 'gold', [0, 0, 0.03], [Q, 0, 0]); b.add('detail', Fine.disc(r * 0.84, 10), 'accent', [0, 0, 0.065]); b.add('detail', ball(6), ['#ffe08a'], [0, 0, 0.07], undefined, [r * 0.42, r * 0.5, 0.06]); for (const s of [-1, 1]) b.add('detail', gem(), ['#6a4a20', CANDLE], [s * r * 0.17, r * 0.08, 0.13], [0, 0, s * 0.35], [r * 0.11, r * 0.05, 0.015], { glow: 0.9 }); for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2; b.add('detail', cone(0.035, r * 0.42, 3), COIN, [sin(a) * r * 0.66, cos(a) * r * 0.66, 0.075], [0, 0, -a], 1, { evil: (v) => { if (v.y > r * 0.5) v.y += r * 0.25; } }); } }

// ---------------------------------------------------------------- carts, roofs, stalls

/** Tub on four wheels, open above; along z. */
function cart(b, fill = () => ore(b, 0.85, 1.2, 0.3)) {
  b.add('detail', grid(4, 1, (u, v) => { const [x, z] = [[-1, 1], [1, 1], [1, -1], [-1, -1], [-1, 1]][Math.round(u * 4)], k = v ? 1 : 0.74; return [x * 0.55 * k, 0.42 + v * 0.62, z * 0.8 * k]; }).toNonIndexed(), 'wood', undefined, undefined, 1, { grain: true });
  b.wood(0.82, 0.1, 1.2, [0, 0.42, 0]); disc(b, 'detail', 0.52, 0.88, HOLE, 8);
  for (const s of [-1, 1]) { b.add('detail', box(0.08, 0.09, 1.66), IRON, [s * 0.55, 1.04, 0]); b.add('detail', box(1.18, 0.09, 0.08), IRON, [0, 1.04, s * 0.8]); for (const z of [-0.42, 0.42]) { b.add('detail', cyl(0.23, 0.23, 0.09, 9), IRON, [s * 0.44, 0.26, z], [0, 0, Q]); b.add('detail', cyl(0.08, 0.08, 0.12, 6), 'gold', [s * 0.45, 0.26, z], [0, 0, Q]); } }
  b.at([0, 0.98, 0], 0, fill);
}
/** Spoked wheel facing +x. */
function spoked(b, r = 0.45, c = 'wood') { for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; b.add('detail', box(0.09, 0.1, r * 0.68), c, [0, cos(a) * r, sin(a) * r], [a, 0, 0]); if (i % 2) b.add('detail', box(0.05, r, 0.05), 'trim', [0, cos(a) * r / 2, sin(a) * r / 2], [a, 0, 0]); } b.add('detail', cyl(0.08, 0.08, 0.18, 6), IRON, undefined, [0, 0, Q]); }
/** Two-wheeled hand cart, handles to +z. */
function barrow(b, fill) { for (const s of [-1, 1]) { b.at([s * 0.62, 0.45, -0.1], 0, () => spoked(b)); b.beam([s * 0.42, 0.55, -0.8], [s * 0.36, 0.66, 1.55], 0.08); b.wood(0.06, 0.34, 1.5, [s * 0.5, 0.76, -0.1], undefined, 'accent'); b.beam([s * 0.36, 0, 0.75], [s * 0.36, 0.6, 0.75], 0.07); } b.wood(1, 0.08, 1.5, [0, 0.6, -0.1]); for (const z of [-0.85, 0.65]) b.wood(1.06, 0.34, 0.06, [0, 0.76, z], undefined, 'accent'); b.at([0, 0.64, -0.1], 0, fill); }

/** Round roof over radius r with its eaves on y = 0, in the manner of the people. */
function coneRoof(b, r, h, { over = 0.4 } = {}) {
  const S = b.S, k = b.people, n = 16, c = k === 'seidin' ? 0.5 : 0.18, R = r + over, drop = 0.28;
  b.at([0, 0, 0], 0, () => {
    if (k === 'ash') {
      for (let i = 0, y = 0; i < 3; i++) { const q = (r + 0.15) * (1 - i * 0.29), H = h / 3; round(b, 'roof', q, q * 0.93, H, i % 2 ? 'stone' : 'roof', y, 12); disc(b, 'roof', q * 0.93, y + H, 'stone', 12); round(b, 'detail', q * 0.98 + 0.05, q * 0.98 + 0.05, 0.16, i % 2 ? 'second' : 'trim', y + H - 0.24, 12); y += H; }
      b.at([0, h, 0], 0, () => b.crest(r * 0.55, 7)); return;
    }
    const tier = (R0, y0, H, t1 = 1) => {
      const f = (dy, k0 = 1) => (u, v) => { const a = u * 2 * PI, t = v * t1, q = R0 * (1 - t) * k0; return [sin(a) * q, y0 + H * (t * (1 - c) + c * t * t) - dy, cos(a) * q, a * R0 * 0.8, t * hypot(R0, H)]; };
      b.add('roof', grid(n, 5, f(0)), 'roof', undefined, undefined, 1, { uv: true, jitter: 0.02 });
      b.add('detail', grid(n, 1, (u, v) => { const p = f(0.12)(u, 0); return v ? [p[0] * 0.6, p[1] + 0.25, p[2] * 0.6] : p; }, true), 'wood'); b.add('detail', grid(n, 1, (u, v) => f(v ? -0.02 : 0.14, 1.005)(u, 0)), 'trim');
    };
    if (k === 'seidin') { tier(R + 0.25, -drop, h * 1.1, 0.62); tier(R * 0.62, h * 0.42, h * 0.72); for (let i = 0; i < 3; i++) b.add('detail', ball(7), 'gold', [0, h * 1.14 + i * 0.2, 0], undefined, 0.2 - i * 0.05); } else tier(R, -drop, h + drop);
    if (k === 'lindra') { b.add('detail', cone(0.3, 0.4, 8), 'ridge', [0, h - 0.06, 0]); b.add('detail', ball(7), 'gold', [0, h + 0.24, 0], undefined, 0.15); ring(b, floor(R * 2 * PI / 0.5), R + 0.02, -drop + 0.05, (i) => b.add('detail', Fine.drum(0.15, 0.13, 0.3, 4, 1, true, -Q, PI), i % 3 ? 'roof' : 'ridge', undefined, [Q - 0.2, 0, 0], 1, { jitter: 0.12 })); }
    if (k === 'fjell') {
      const { rr } = b.r, tufts = []; for (let i = 0; i < 90; i++) { const a = rr(0, 2 * PI), t = rr(0, 0.9), q = R * (1 - t), y = -drop + (h + drop) * (t * (1 - c) + c * t * t) - 0.03, w = rr(0, 6), l = rr(0.2, 0.42); tufts.push([[sin(a) * q - 0.05 * cos(w), y, cos(a) * q - 0.05 * sin(w)], [sin(a) * q + 0.05 * cos(w), y, cos(a) * q + 0.05 * sin(w)], [sin(a) * (q + 0.1), y + l, cos(a) * (q + 0.1)]]); }
      b.add('detail', soup(tufts), ['#8fb547']); b.good(() => { for (let i = 0; i < 12; i++) b.add('detail', gem(), b.r.pick(S.flowers), tufts[i * 5][2], undefined, 0.09); }, [0, h * 0.5, 0]);
      for (const s of [-1, 1]) b.add('detail', tube([[-s * 0.3, h - 0.35, 0], [s * 0.25, h + 0.35, 0], [s * 0.55, h + 0.5, 0], [s * 0.62, h + 0.25, 0]], 0.08, 4), 'trim');
    }
    b.evil(() => b.add('detail', cyl(0, 0.14, 2, 5), [PEWTER, PEWTER], [0, h + 0.8, 0]), [0, h, 0]);
  }, { evil: b.roofEvil(r * 2, h, min(1.9, S.stretch)) });
}
/** Round tower wall in the manner of the people. */
function drum(b, r, h) {
  const k = b.people; round(b, 'stone', r + 0.2, r + 0.12, 0.55, k === 'ash' ? 'post' : 'stone'); disc(b, 'stone', r + 0.12, 0.55, 'trim');
  if (k === 'fjell') { round(b, 'detail', r, r * 0.95, h, 'wall', 0, 16, { grain: true }); ring(b, 16, r * 0.985, 0, (i) => b.wood(0.09, h, 0.08, [0, h / 2, -0.02], [-0.05 * r / h, 0, 0], i % 4 ? 'wood' : 'post')); for (const y of [0.24, 0.55, 0.86]) round(b, 'detail', r * 1.045 - y * r * 0.05, r * 1.045 - y * r * 0.05, 0.12, IRON, h * y); return; }
  round(b, k === 'ash' ? 'stone' : 'wall', r, r * 0.95, h, 'wall');
  if (k === 'seidin') { ring(b, 8, r * 0.985, 0, () => b.add('detail', cyl(0.09, 0.1, h, 5), 'post', [0, h / 2, 0])); for (const y of [0.5, 0.93]) round(b, 'detail', r * 1.01, r * 1.01, 0.14, y < 0.6 ? 'wood' : 'post', h * y); }
  else for (const y of k === 'ash' ? [0.45, 0.88] : [0.6, 0.95]) round(b, k === 'ash' ? 'detail' : 'stone', r * 1.03, r * 1.02, 0.18, y > 0.7 || k !== 'ash' ? 'trim' : 'second', h * y);
}
/** Free roof of the kit on four posts, h high. */
function pavilion(b, w, d, h, roof = {}) { for (const x of [-1, 1]) for (const z of [-1, 1]) b.at([x * (w / 2 - 0.2), 0, z * (d / 2 - 0.2)], 0, () => b.column(h, 0.16)); for (const z of [-1, 1]) b.wood(w, 0.22, 0.22, [0, h + 0.06, z * (d / 2 - 0.2)]); for (const x of [-1, 1]) b.wood(0.22, 0.22, d, [x * (w / 2 - 0.2), h + 0.06, 0]); b.at([0, h + 0.17, 0], 0, () => b.roof(w, d, roof)); }
/** Striped cloth sloping down to +z whose normals look up (that of the kit looks down and shadows itself). */
function cloth(b, w, d, c, drop) {
  const n = Math.round(w / 0.42), W = w / n;
  for (let i = 0; i < n; i++) { const x = i * W - w / 2; b.add('detail', grid(1, 3, (u, v) => { const t = 1 - v; return [x + u * W, -drop * t - 0.14 * sin(t * PI), d * t]; }), c[i % 2]); b.add('detail', grid(2, 1, (u, v) => [x + u * W, -drop - (1 - v) * (0.14 + 0.13 * (1 - abs(u * 2 - 1))), d + 0.01]), c[i % 2], undefined, undefined, 1, { evil: (v) => { if (v.y < -drop - 0.2) v.y -= 0.3; } }); }
}
/** Counter under a striped cloth, front +z. back: height of the posts at the back. */
function stall(b, w, d, c, { back = 2.9, front = 2.2 } = {}) {
  for (const x of [-1, 1]) { b.beam([x * w / 2, 0, -d / 2], [x * w / 2, back, -d / 2], 0.11, 'post'); b.beam([x * w / 2, 0, d / 2], [x * w / 2, front, d / 2], 0.11, 'post'); b.add('detail', gem(), 'gold', [x * w / 2, back + 0.14, -d / 2], undefined, [0.1, 0.16, 0.1], { evil: (v) => { v.y *= 3; } }); }
  b.at([0, back, -d / 2 - 0.05], 0, () => cloth(b, w + 0.4, d + 0.5, c, back - front));
  b.at([0, 0, 0.1], 0, () => { b.wood(w - 0.2, 0.1, d * 0.6, [0, 0.92, 0], undefined, PLANK); b.wood(w - 0.35, 0.8, d * 0.45, [0, 0.46, 0]); b.add('detail', grid(Math.round(w * 3) * 2, 1, (u, v) => [(u - 0.5) * (w - 0.2), 0.88 - (1 - v) * (0.5 + 0.12 * (Math.round(u * Math.round(w * 3) * 2) % 2)), d * 0.3 + 0.02]), c[0]); });
}
/** Paved place with an uneven edge. */
function paving(b, w, d, n = 20) { b.add('stone', grid(n, 1, (u, v) => { const a = u * 2 * PI, k = v ? 0 : 1, e = 1 / max(abs(cos(a)) ** 1.0, abs(sin(a))) ** 0.75 * (1 + 0.03 * sin(a * 5 + 1)); return [sin(a) * w / 2 * k * e, 0.09, cos(a) * d / 2 * k * e]; }), 'stone'); b.add('stone', grid(n, 1, (u, v) => { const a = u * 2 * PI, e = 1 / max(abs(cos(a)), abs(sin(a))) ** 0.75 * (1 + 0.03 * sin(a * 5 + 1)) * (v ? 1 : 1.02); return [sin(a) * w / 2 * e, v ? 0.09 : -0.15, cos(a) * d / 2 * e]; }), 'stone'); }

// ---------------------------------------------------------------- field

/** Closed blades and ears whose light comes mostly from above, so that a field looks soft. */
function plants(list) { const g = soup(list), n = g.attributes.normal; for (let i = 0; i < n.count; i++) { const v = new T.Vector3(n.getX(i), max(0, n.getY(i)) + 1.1, n.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; }
const up = ([p, q, r]) => ((q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]) < 0 ? [p, r, q] : [p, q, r]);
function scarecrow(b) {
  b.wood(0.1, 2.3, 0.1, [0, 1.15, 0]); b.wood(1.9, 0.08, 0.08, [0, 1.72, 0], [0, 0, 0.05]);
  const long = (v) => { if (v.y < 1.4) v.y -= 0.35; v.x *= 0.85; };
  b.add('detail', grid(8, 2, (u, v) => { const a = u * 2 * PI, r = 0.42 - v * 0.2; return [sin(a) * r, 0.85 + v * 0.95 - (v ? 0 : 0.14 * (floor(u * 8) % 2)), cos(a) * r * 0.6]; }), 'accent', undefined, undefined, 1, { evil: long });
  for (const s of [-1, 1]) { b.add('detail', cyl(0.12, 0.17, 0.62, 6), 'accent', [s * 0.5, 1.72, 0], [0, 0, s * Q]); for (let i = 0; i < 4; i++) b.beam([s * 0.78, 1.72, 0], [s * 1.05, 1.62 + i * 0.07, i % 2 ? 0.09 : -0.09], 0.03, STRAW); }
  b.add('detail', box(0.16, 0.18, 0.02), 'second', [0.12, 1.25, 0.24]); b.add('detail', ball(8), SACK, [0, 2.12, 0], undefined, [0.21, 0.25, 0.2]);
  for (const s of [-1, 1]) b.add('detail', gem(), ['#33261e', CANDLE], [s * 0.08, 2.17, 0.19], undefined, [0.035, 0.04, 0.02], { glow: 0.8 });
  b.good(() => { b.add('detail', cyl(0.42, 0.44, 0.05, 10), STRAW, [0, 2.3, 0], [0.08, 0, 0.1]); b.add('detail', cyl(0.16, 0.23, 0.26, 8), STRAW, [0, 2.44, 0], [0.08, 0, 0.1]); b.add('detail', cyl(0.24, 0.24, 0.07, 8), ['#e8503a'], [0, 2.37, 0], [0.08, 0, 0.1]); b.at([0.7, 1.77, 0], 0.5, () => pigeon(b, ['#3f3a44'])); }, [0, 2.2, 0]);
  b.evil(() => { for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; b.add('detail', cone(0.05, 0.6, 4), [PEWTER, PEWTER], [sin(a) * 0.2, 2.52, cos(a) * 0.2], [cos(a) * 0.25, 0, -sin(a) * 0.25]); } }, [0, 2.2, 0]);
}

// ---------------------------------------------------------------- field in pieces: any size, see fieldLayout(); in the distance town/farField.js

const DITCH = 1.3, flat = (people, rnd) => new Builder(people, rnd, { wobble: 0 }), lvl = (level) => min(3, max(0, level | 0));
/** Model of the pieces of b together with plants from nature/crops.js */
const planted = (b, part, o) => { const m = b.build(o); m.parts.push(part); return m; };

/** Square of crop, 4 × 4 m, rows along x. level 0 ploughed · 1 shoots · 2 tall and green · 3 ripe and golden */
const fieldTile = (people, level, rnd) => ({ parts: [cropTile(lvl(level), rnd)], size: [TILE, TILE, HIGH[lvl(level)] + 0.3], door: [0, 2], fires: [] });

const GRASS = ['#7f9f3e', '#55522f'];
/** Grassy bank, 4 m along x. The crop lies at -z, the meadow at +z. */
function fieldEdge(people, level, rnd) {
  const b = flat(people, rnd);
  b.add('detail', grid(6, 3, (u, v) => { const k = Math.round(v * 3), x = (u - 0.5) * TILE; return [x, [-0.08, 0.1, 0.15, -0.06][k], [0.44 + 0.05 * sin(x * PI), 0.22, 0.02, -0.2][k]]; }), GRASS, undefined, undefined, 1, { jitter: 0 });
  b.fence([-1.75, 0.05, 0.16], [0.05, 0.05, 0.16], 0.72); b.wood(0.11, 0.62, 0.11, [0.62, 0.3, 0.17], [0, 0, 0.12]); b.wood(0.95, 0.06, 0.05, [1.05, 0.12, 0.24], [0, 0.25, 0.06]); // a post and a fallen rail
  return planted(b, bankPlants(b.r, { tufts: 14, x0: -1.8, x1: 1.8, z0: -0.1, z1: 0.24, wide: 0.22, flowers: ['poppy', 'cornflower', 'poppy', 'daisy', 'poppy'] }), { size: [TILE, 0.7, 0.8], door: [0, 0.4] });
}
/** Heap of stones picked from the field, with a post; closes the corners and the ends of the ditch. */
function fieldCorner(people, level, rnd) {
  const b = flat(people, rnd), { rr } = b.r; b.add('detail', cyl(0.42, 0.56, 0.2, 9), GRASS, [0, 0.03, 0]);
  for (let i = 0; i < 6; i++) { const a = i * 2.4, q = i ? 0.31 : 0, s = rr(0.17, 0.25); b.add('wall', new T.IcosahedronGeometry(1, 0), ROCK, [cos(a) * q, 0.16 + (i ? 0 : 0.18), sin(a) * q], [i, i * 2, 0], [s, s * 0.8, s], { jitter: 0.12 }); }
  b.wood(0.13, 1.15, 0.13, [0, 0.62, 0], [0.03, 0.4, 0.04], 'post'); b.add('detail', gem(), 'accent', [0, 1.24, 0], undefined, [0.13, 0.13, 0.13], { evil: (v) => { v.y *= 4; } });
  return planted(b, bankPlants(b.r, { tufts: 7, x0: -0.24, x1: 0.24, z0: -0.24, z1: 0.24, wide: 0.22, flowers: ['poppy'] }), { size: [1.1, 1.1, 1.3], door: [0, 0.6] });
}
/** Ditch, 4 m along x and 1.3 m wide, stones on both banks, reeds. Fits itself end to end, also turned by 180°. */
function fieldDitch(people, level, rnd) {
  const b = flat(people, rnd), { rr } = b.r;
  b.add('detail', grid(2, 5, (u, v) => { const k = Math.round(v * 5); return [(u - 0.5) * TILE, [-0.1, 0.16, 0.06, 0.06, 0.16, -0.1][k], [0.65, 0.5, 0.34, -0.34, -0.5, -0.65][k]]; }), GRASS, undefined, undefined, 1, { jitter: 0 });
  b.add('detail', grid(8, 1, (u, v) => { const x = (u - 0.5) * TILE; return [x, 0.1, (0.5 - v) * 0.7 + 0.05 * sin(x * PI / 2)]; }), WATER, undefined, undefined, 1, { glow: 0.12, jitter: 0 });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.add('wall', taper(0.76, rr(0.2, 0.3), 0.26, 0.86), i % 3 ? 'stone' : 'trim', [(i - 2) * 0.8, -0.02, s * 0.43], [0, rr(-0.08, 0.08), 0], 1, { jitter: 0.1 });
  b.good(() => { for (let i = 0; i < 3; i++) b.add('detail', Fine.disc(0.1, 6).rotateX(-Q), ['#8cc152', '#454426'], [-0.5 + i * 0.22, 0.115, 0.1 - 0.15 * (i % 2)]); b.add('detail', gem(), '#ffd9e4', [-0.28, 0.16, -0.05], undefined, 0.07); }, [-0.3, 0.05, 0]); // water lilies
  b.at([0.7, 0.1, 0], Q, () => ripples(b, 1, 0.6, 0.5));
  return planted(b, bankPlants(b.r, { tufts: 7, x0: -1.75, x1: 1.75, z0: 0.42, z1: 0.52, wide: 0.22, reeds: [[-1.25, 0.56], [-0.9, 0.58], [0.72, -0.56], [1.5, 0.57]] }), { size: [TILE, DITCH, 1.1], door: [0, 0.7] });
}
function fieldScarecrow(people, level, rnd) { const b = flat(people, rnd); scarecrow(b); return b.build({ size: [2, 1, 2.7], door: [0, 0.8], spots: [[0, 0, 1, PI]] }); }

/**
 * Pieces of a field of w (along x) × d metres around the origin. Scale sx, sz apply before the turn `rot` about y.
 * Side pieces reach at most 0.6 m over the area. In the distance town/farField.js draws the tiles.
 * @param {number} w at least 6.4 + 1.3 @param {number} d at least 6.4 @param {number} [seed]
 * @returns {{ type: string, x: number, z: number, rot: number, sx: number, sz: number }[]}
 */
export function fieldLayout(w, d, seed = 1) {
  const { rnd } = seeded(1 + abs(Math.trunc(seed)) % 2147483000), out = []; for (let i = 0; i < 3; i++) rnd(); // the first numbers of near seeds are alike
  const put = (type, x, z, rot = 0, sx = 1, sz = 1) => out.push({ type, x, z, rot, sx, sz }), pieces = (l) => max(1, Math.round(l / TILE));
  const side = rnd() < 0.5 ? -1 : 1, W = w - DITCH, cx = -side * DITCH / 2, nx = pieces(W), nz = pieces(d), a = W / nx, c = d / nz, half = () => (rnd() < 0.5 ? 0 : PI);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) put('field_tile', cx + (i + 0.5) * a - W / 2, (j + 0.5) * c - d / 2, 0, a / TILE, c / TILE);
  for (let i = 0; i < nx; i++) for (const s of [1, -1]) put('field_edge', cx + (i + 0.5) * a - W / 2, s * d / 2, s > 0 ? 0 : PI, a / TILE);
  for (let j = 0; j < nz; j++) { const z = (j + 0.5) * c - d / 2; put('field_edge', -side * w / 2, z, -side * Q, c / TILE); put('field_ditch', side * (w - DITCH) / 2, z, side * Q + half(), c / TILE); }
  for (const s of [1, -1]) { put('field_corner', -side * w / 2, s * d / 2, half()); put('field_corner', side * (w - DITCH) / 2, s * d / 2, half()); }
  put('field_scarecrow', cx + (rnd() - 0.5) * W * 0.4, (rnd() - 0.5) * d * 0.4, (rnd() - 0.5) * 0.8);
  return out;
}

// ---------------------------------------------------------------- storehouse

/** Signs over the three gates, seen from the front: wheat, log, ore. */
const SIGNS = [
  (b) => { for (const a of [-0.45, -0.22, 0, 0.22, 0.45]) { b.beam([0, -0.3, 0], [sin(a) * 0.7, cos(a) * 0.5 - 0.1, 0.02], 0.035, STRAW); b.add('detail', gem(), 'gold', [sin(a) * 0.8, cos(a) * 0.6 - 0.1, 0.03], [0, 0, -a], [0.08, 0.2, 0.06]); } b.add('detail', box(0.2, 0.08, 0.1), ['#e8503a'], [0, -0.12, 0.02]); },
  (b) => { for (const [x, y] of [[-0.2, -0.17], [0.2, -0.17], [0, 0.18]]) { b.add('detail', cyl(0.2, 0.2, 0.26, 9), 'wood', [x, y, 0], [Q, 0, 0]); b.add('detail', Fine.disc(0.16, 9), CUT, [x, y, 0.135]); b.add('detail', Fine.disc(0.07, 7), ['#c08a4e'], [x, y, 0.145]); } },
  (b) => { for (const [x, h, a] of [[-0.2, 0.32, 0.35], [0.2, 0.34, -0.35], [0, 0.5, 0]]) b.add('detail', gem(), ['#a88fd0'], [x, 0.02, 0.02], [0, 0.4, a], [0.15, h, 0.12], { glow: 0.2 }); b.add('detail', box(0.7, 0.14, 0.16), ORE, [0, -0.3, 0]); },
];
/** Long barn at the back with three gates; before each gate a walled yard where its goods pile up. */
function storehouse(people, level, rnd) {
  const b = new Builder(people, rnd, { evil: loom(1.14, 8, 0.03), wobble: 0.05 }), k = people, h = 3.1, B = 3.85, zb = -3;
  b.stoneBox(12, 0.12, 9.6, [0, 0, 0], 'stone', 0.99);
  b.at([0, 0.1, zb], 0, () => {
    b.body(11.8, h, 3.6, { plinth: 0.4, posts: k === 'seidin' ? 3 : 0 });
    for (const s of [-1, 1]) b.at([s * 4, h, 0], 0, () => b.roof(4, 3.7, { hip: 0, rich: k !== 'fjell', h: k === 'lindra' ? 1.5 : undefined }));
  });
  // The middle house is taller, with a hoist over the loft door
  b.at([0, 0.1, zb + 0.15], 0, () => {
    b.body(4.3, h + 2.1, 4, { plinth: 0.4 }); b.quoins(4.3, h + 2.1, 4);
    b.at([0, h + 2.1, 0], k === 'ash' ? 0 : Q, () => b.roof(4, 4.3, { h: k === 'lindra' ? 1.9 : undefined }));
    b.at([0, h + 0.45, 2.02], 0, () => { b.leaf(1.1, 1.2, 0.25, HOLE, k === 'fjell' ? 0.12 : 0.03, {}, 0.3); b.surround(1.1, 1.2, 0.25, 0.14, 0.14, 'trim', 'detail', 0.3); for (const s of [-1, 1]) b.at([s * 0.68, 0, 0.1], s * 0.35, () => b.wood(0.55, 1.25, 0.06, [s * 0.28, 0.62, 0], undefined, 'door')); b.at([0.1, 0, 0.22], 0.4, () => b.cat()); });
    b.at([0, h + 2.02, 2], 0, () => { b.wood(0.2, 0.2, 2.2, [-0.05, 0, 0.75]); b.beam([-0.05, -0.75, 0.05], [-0.05, -0.05, 1.1], 0.12); b.at([-0.05, -0.28, 1.65], 0, () => { b.add('detail', cyl(0.17, 0.17, 0.12, 8), IRON, undefined, [0, 0, Q]); b.rope([0, -0.1, 0.1], [0, -0.75, 0.1], 0, 0.025); b.at([0, -1.45, 0.1], 0, () => sack(b, 1.05)); }); });
  });
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * B, mid = i === 1, zf = zb + (mid ? 2.15 : 1.8), W = 2.5, H = 2;
    // Wide gate, its wings folded back
    b.at([x, 0.1, zf], 0, () => {
      b.at([0, 0, k === 'fjell' ? 0.09 : 0], 0, () => { b.leaf(W, H, 0.45, HOLE, 0.03, {}, 0.35); b.surround(W, H, 0.45, 0.24, 0.2, 'trim', 'stone', 0.35); });
      b.at([0, H + (mid ? 0.72 : 0.38), mid ? 0.34 : 0.62], 0, () => SIGNS[i](b), { s: mid ? 1 : 0.85 });
      for (const s of [-1, 1]) b.at([s * (W / 2 + 0.02), 0.05, 0.12], -s * 1.0, () => { b.wood(1.05, H, 0.08, [s * 0.52, H / 2, 0], undefined, 'door'); for (const y of [0.3, 1.6]) b.wood(1, 0.13, 0.13, [s * 0.52, y, 0], undefined, PLANK); b.beam([s * 0.05, 0.35, 0.05], [s * 1, 1.55, 0.05], 0.1, PLANK); });
    });
    // Floor of the yard: straw, planks, dark cobbles
    const z0 = zf + 0.2, z1 = 4.4, d = z1 - z0, zm = (z0 + z1) / 2;
    if (i === 1) for (let j = 0; j < 9; j++) b.wood(3.25, 0.07, d / 9 - 0.04, [x, 0.14, z0 + (j + 0.5) * d / 9], undefined, PLANK, { jitter: 0.1 });
    else b.add(i ? 'stone' : 'detail', box(3.3, 0.07, d), i ? ['#9a94a4'] : STRAW, [x, 0.135, zm], undefined, 1, { grain: true });
  }
  // Low walls between the yards, with posts and lamps at the front
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * B, z0 = -1.1, z1 = 4.5; b.stoneBox(0.42, 1.15, z1 - z0, [x, 0.1, (z0 + z1) / 2], k === 'fjell' ? 'stone' : 'wall', 0.95); b.add('stone', box(0.58, 0.14, z1 - z0 + 0.1), 'trim', [x, 1.3, (z0 + z1) / 2]);
    b.stoneBox(0.62, 1.75, 0.62, [x, 0.1, z1], 'post', 0.9); b.add('stone', taper(0.74, 0.22, 0.74, 0.4), 'trim', [x, 1.85, z1]);
    if (i === 0 || i === 3) b.at([x, 2.02, z1], 0, () => { b.wood(0.08, 0.7, 0.08, [0, 0.35, 0]); b.at([0, 0.68, 0], 0, () => { b.wood(0.5, 0.06, 0.06, [0.2, 0, 0]); b.at([0.38, 0, 0], 0, () => b.lantern()); }); }); else b.add('detail', ball(8), 'gold', [x, 2.18, z1], undefined, 0.17);
  }
  // Life around it
  b.at([-6.35, 0, -0.2], 0, () => { b.barrel(1.1); b.at([0.05, 0, 0.8], 0, () => b.barrel(0.9)); }); b.at([6.4, 0, 0.6], 0.2, () => { b.crate(0.75); b.at([0.05, 0.75, 0], 0.5, () => b.crate(0.5)); });
  b.at([5.98, 0.1, -3.4], [0, Q, 0], () => b.at([0, 0, 0.55], [-0.17, 0, 0], () => b.ladder(3.2)));
  b.at([-1.5, 0.1, 5.15], -1.1, () => barrow(b, () => { sack(b, 0.95); b.at([0.1, 0, -0.5], 0, () => sack(b, 0.8)); })); b.at([1.95, 1.37, 2.6], 0, () => pigeon(b)); b.at([1.95, 1.37, 2.1], 0.7, () => pigeon(b));
  b.good(() => { for (let i = 0; i < 3; i++) b.garland([(i - 1.5) * B, 2.1, 4.5], [(i - 0.5) * B, 2.1, 4.5], 0.3); for (const s of [-1, 1]) b.at([s * 1.93, 0.1, 5.05], 0, () => b.pot()); }, [0, 1.4, 4.5]);
  b.evil(() => { for (let i = 0; i < 4; i++) b.at([(i - 1.5) * B, 1.9, 4.5], 0, () => b.spire(i % 3 ? 2 : 2.8, 0.2)); for (const s of [-1, 1]) { b.at([s * 6, 0.1, -1], 0, () => b.spire(5.8, 0.3)); b.chain([s * 1.93, 1.9, 4.8], [s * 5.7, 1.9, 4.8], 0.5); } });
  // To discover
  b.at([-B - 0.95, 0.17, 2.9], 0.5, () => { openSack(b, 1.15); b.at([0.62, 0, 0.25], 0, () => openSack(b, 0.95, ['#d99a4a'])); b.at([0.35, 0, 0.62], 1, () => mouse(b)); });
  b.at([-B + 0.75, 0.17, 0.6], 0.3, () => { heap(b, 0.75, 0.6, STRAW); b.at([0.3, 0.42, 0.35], 2.2, () => hen(b)); for (const [x, z] of [[-0.2, 0.5], [0.1, 0.62]]) b.add('detail', ball(5), ['#fff4e0'], [x, 0.3, z], undefined, [0.05, 0.07, 0.05]); });
  b.at([0.85, 0.18, 2.6], -0.3, () => { bottles(b); b.at([0.05, 0, -0.75], 0.2, () => basket(b, 0.32, (r) => apples(b, r, 6))); });
  b.at([-0.95, 0.18, 3.3], 0.9, () => { curls(b, 6, 0.4); b.wood(0.9, 0.06, 0.14, [0, 0.06, 0.1], [0, 0.5, 0], CUT); });
  b.at([B + 0.55, 0.17, 2.7], -0.35, () => { chest(b, 1.05, (w, d) => treasure(b, w, d)); b.at([0.8, 0, 0.15], 0, () => coins(b, 6)); b.at([0.72, 0, 0.35], 0, () => coins(b, 3)); b.at([-0.75, 0, 0.35], 0.4, () => coins(b, 1)); });
  b.at([-B * 0.5 + 0.22, 0.62, 2.6], Q, () => { tally(b, 13); });
  b.at([B * 0.5 + 0.22, 0.62, 2.6], Q, () => { tally(b, 9); });
  b.at([0, 0.02, 5.6], 0.4, () => { ruts(b, 1.6); });
  return b.build({ size: [12.4, 10.4], door: [0, 5.2], fires: [[-5.4, 2.4, 4.5], [6.15, 2.4, 4.5]], spots: [[-B, 0.18, 1.6, 0], [0, 0.18, 1.8, 0], [B, 0.18, 1.6, 0]] });
}

// ---------------------------------------------------------------- markets

/** Turned pot, form 0–4, height about h. The painted band has the colour of the people. */
function vase(b, form, h = 0.5, c = CLAY, band = 'second') {
  const P = [[[0.12, 0], [0.3, 0.45], [0.26, 0.7], [0.11, 0.85], [0.17, 1]], [[0.2, 0], [0.36, 0.35], [0.36, 0.55], [0.24, 0.8], [0.28, 0.86]], [[0.08, 0], [0.24, 0.5], [0.27, 0.68], [0.09, 0.84], [0.1, 0.94], [0.14, 1]], [[0.14, 0], [0.4, 0.3], [0.46, 0.5]], [[0.2, 0], [0.24, 0.12], [0.2, 0.6], [0.3, 0.75], [0.26, 0.95]]][form];
  b.add('wall', lathe(P.map(([r, y]) => [r * h, y * h]), 8), c, undefined, undefined, 1, { jitter: 0.12 }); const top = P[P.length - 1]; disc(b, 'detail', top[0] * h * 0.86, top[1] * h - 0.02, HOLE, 7);
  const [q, y] = P[form === 4 ? 2 : 1]; b.add('detail', Fine.drum(q * h * 1.03, q * h * 1.03, h * 0.09, 8, 1, true), band, [0, y * h, 0]);
  if (form === 0 || form === 2) for (const s of [-1, 1]) b.add('detail', tube([[s * 0.1 * h, 0.9 * h, 0], [s * 0.3 * h, 0.86 * h, 0], [s * 0.25 * h, 0.64 * h, 0]], 0.03 * h, 3), c);
}
const GLAZE = [CLAY, ['#e8b04a'], ['#3f9fc0'], ['#f3e6cf'], ['#c4573a'], ['#5aa88c']];

/** Pot with the proud face of the ruler. */
function plaquePot(b) { vase(b, 1, 0.9, ['#e8b04a']); b.at([0, 0.42, 0.3], 0, () => plaque(b, 0.2)); }

/** Potter: a bottle kiln, a jar as tall as a man, shelves full of pots and a wheel. */
function pottery(people, level, rnd) {
  const b = new Builder(people, rnd, { evil: loom(1.15, 5, 0) }), { rr, pick } = b.r, c = ['accent', 'second'];
  paving(b, 9, 7.8);
  const shelf = (w, y, z, n, h0, h1) => { for (let i = 0; i < n; i++) b.at([(i + 0.5) / n * w - w / 2, y, z + rr(-0.05, 0.05)], rr(0, 3), () => vase(b, floor(rr(0, 4.99)), rr(h0, h1), pick(GLAZE), pick(['second', 'accent', 'trim']))); };
  b.at([-1.2, 0.09, -1.5], 0, () => { stall(b, 4.4, 1.9, c, { back: 3.1, front: 2.3 }); shelf(4, 0.97, 0.3, 7, 0.42, 0.62); shelf(4, 0.97, -0.12, 7, 0.55, 0.75); for (const y of [1.55, 2.15]) { b.wood(4.3, 0.07, 0.4, [0, y, -0.85], undefined, PLANK); shelf(4, y + 0.03, -0.85, 8, 0.36, 0.5); } });
  b.at([-3.15, 0.09, 1.55], 0.75, () => { stall(b, 2.4, 1.5, [['#ff8a5a'], 'second'], { back: 2.6, front: 2 }); shelf(2.1, 0.97, 0.1, 4, 0.45, 0.65); });
  // Bottle kiln under its own small roof line
  b.at([2.75, 0.09, -1.55], 0, () => {
    round(b, 'stone', 1.5, 1.42, 0.7, 'stone'); round(b, people === 'ash' ? 'stone' : 'wall', 1.32, 1.12, 1.1, ['#e9a878'], 0.7); round(b, people === 'ash' ? 'stone' : 'wall', 1.12, 0.46, 1.5, ['#e9a878'], 1.8); round(b, 'stone', 1.2, 1.16, 0.16, 'trim', 1.72); round(b, 'stone', 0.46, 0.5, 0.7, 'stone', 3.3); round(b, 'stone', 0.58, 0.58, 0.18, 'trim', 3.9); disc(b, 'stone', 0.58, 4.08, 'trim'); disc(b, 'detail', 0.36, 4.1, HOLE); disc(b, 'stone', 1.42, 0.7, 'trim');
    b.at([-0.1, 0.1, 1.38], -0.05, () => { b.leaf(0.8, 0.65, 0.4, ['#ff7a1a', CANDLE], 0.1, { glow: 1, grain: false }, 0.3); b.surround(0.8, 0.65, 0.4, 0.18, 0.24, 'trim', 'stone', 0.3); }); // fire
    b.evil(() => ring(b, 6, 1.1, 1.7, () => b.add('detail', cyl(0, 0.08, 1.2, 4), [PEWTER, PEWTER], [0, 0.6, 0], [0.12, 0, 0])), [0, 1.6, 0]);
    b.at([1.35, 0, 1.1], 0.4, () => { for (let i = 0; i < 9; i++) b.add('detail', cyl(0.09, 0.09, 0.7, 5), i % 2 ? 'wood' : 'trim', [(i % 3) * 0.2 - 0.2, 0.09 + floor(i / 3) * 0.17, 0], [Q, 0, 0], 1, { grain: true }); });
  });
  // The big jar is the sign of the market
  b.at([2.5, 0.09, 1.75], 0.3, () => { b.stoneBox(1.35, 0.4, 1.35); b.at([0, 0.4, 0], 0, () => { vase(b, 0, 2.9, CLAY, 'second'); const R = [0.88, 0.83]; for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; b.add('detail', soup([[[-0.2, 0, 0], [0.2, 0, 0], [0, 0.34, -0.03]]]), i % 2 ? 'gold' : 'accent', [sin(a) * R[1], 1.62, cos(a) * R[1]], [-0.18, a, 0]); b.add('detail', soup([[[-0.21, 0.3, 0], [0.21, 0.3, 0], [0, 0, -0.18]]]), 'accent', [sin(a) * R[1], 0.82, cos(a) * R[1]], [0.1, a, 0]); } }); b.good(() => { b.at([0, 3.25, 0], 0, () => { for (let i = 0; i < 14; i++) { const a = i * 2.4, q = 0.12 * Math.sqrt(i); b.add('detail', gem(), i % 3 ? pick(b.S.flowers) : LEAF, [cos(a) * q, 0.3 + rr(0, 0.25) - q * 0.3, sin(a) * q], [i, i, 0], i % 3 ? 0.13 : 0.24); } }); }, [0, 3, 0]); b.evil(() => { for (let i = 0; i < 5; i++) b.add('detail', cone(0.12, 1.5 - abs(i - 2) * 0.3, 5), [PEWTER, RUST], [(i - 2) * 0.17, 3.7, 0], [0, 0, (2 - i) * 0.22]); }, [0, 3, 0]); });
  // Potter's wheel with a half-finished bowl, jars on the ground
  b.at([0.15, 0.09, 1.5], 0, () => { b.add('detail', cyl(0.42, 0.42, 0.1, 10), 'wood', [0, 0.12, 0]); b.beam([0, 0.1, 0], [0, 0.72, 0], 0.1); b.add('detail', cyl(0.3, 0.3, 0.07, 10), 'trim', [0, 0.74, 0]); b.at([0, 0.78, 0], 0, () => vase(b, 3, 0.45, ['#b08868'], ['#b08868'])); b.at([0, 0, -0.75], 0, () => { b.wood(0.5, 0.07, 0.36, [0, 0.46, 0]); for (const s of [-1, 1]) b.wood(0.07, 0.44, 0.3, [s * 0.18, 0.22, 0]); }); });
  for (const [x, z, f, h] of [[-1.1, 0.7, 2, 0.95], [-0.7, 0.45, 1, 0.7], [-1.6, 0.4, 4, 0.8], [1.25, 0.35, 0, 0.9], [-0.4, 2.9, 1, 0.6], [0.95, 2.9, 2, 0.95], [1.4, 3.05, 3, 0.7]]) b.at([x, 0.09, z], x * 3, () => vase(b, f, h, pick(GLAZE)));
  b.at([-1.9, 0.09, 3.1], 0, () => { b.add('wall', lathe([[0.2, 0], [0.34, 0.3], [0.24, 0.62]], 8), CLAY, [0, 0.2, 0], [1.25, 0, 0.4]); b.add('wall', soup([[[0, 0, 0], [0.24, 0.02, 0.1], [0.05, 0.12, 0.2]], [[0.4, 0, 0.3], [0.6, 0, 0.35], [0.45, 0.1, 0.45]]]), CLAY, [0.2, 0.02, 0.4]); b.at([-0.5, 0, 0.1], 0.6, () => b.cat()); }); // broken jar and the culprit
  b.at([-4.3, 0, -2.6], 0, () => { b.wood(0.1, 3.4, 0.1, [0, 1.7, 0]); b.at([0.4, 3.2, 0], 0, () => b.banner(0.7, 1.5)); }); b.good(() => b.garland([-3.35, 3, -2.4], [2.3, 3.6, -1.6], 0.3), [-3, 2.8, -2]);
  b.evil(() => { b.at([4.2, 0, 3.1], 0, () => b.spire(3.6, 0.22)); b.at([-4.4, 0, 3], 0, () => b.spire(3.6, 0.22)); b.at([4.1, 0, 0.4], 0, () => b.thorns(0.5, 1.3)); });
  // To discover
  b.at([-3.7, 0.09, 2.3], 0.5, () => { b.bench(1.5); for (let i = 0; i < 5; i++) b.at([(i - 2) * 0.27, 0.5, 0], 0, () => vase(b, 3, 0.26, i % 2 ? ['#e9d6bd'] : ['#dcb596'])); });
  b.at([0.55, 0.09, 3], 0.3, () => { heap(b, 0.42, 0.42, ['#b9684a']); b.at([0.62, 0, 0.1], 0, () => { b.add('detail', cyl(0.2, 0.15, 0.3, 8), 'wood', [0, 0.15, 0], undefined, 1, { grain: true }); disc(b, 'detail', 0.18, 0.29, WATER, 8, { glow: 0.12 }); }); strewn(b, 16, 0.8, CLAY, [0.07, 0.02, 0.05]); b.beam([-0.3, 0.3, 0.1], [-0.55, 0.75, 0.2], 0.035, 'trim'); });
  b.at([-0.2, 0.09, 1.55], 2.4, () => { prints(b, 5, CLAY); });
  b.at([3.9, 0.09, 3], -0.6, () => { hen(b, undefined, true); });
  b.at([-4.1, 0.09, 3.4], 0.7, () => { plaquePot(b); });
  return b.build({ size: [9.4, 8], door: [0.2, 4], fires: [[2.65, 0.8, 0.2]], smoke: [[2.75, 4.4, -1.55]], spots: [[-1.2, 0.09, -2.5, 0], [0.15, 0.09, 0.5, 0], [-2.2, 0.09, 0.4, 0.8], [-0.8, 0.09, 0.2, PI]] });
}

const WITHERED = ['#6fa53d'];
/** One flower or shrub in a pot. kind 0 daisies, 1 tulips, 2 lavender, 3 small citrus, 4 sunflower */
function plant(b, kind, s = 1, bare = false) {
  const { rr, pick, rnd } = b.r, col = pick(b.S.flowers), thorn = { evil: (v) => { v.x *= 0.7; v.z *= 0.7; v.y *= 1.5; } };
  b.at([0, 0, 0], kind === 4 ? rr(-0.3, 0.8) : rr(0, 6), () => {
    if (!bare) { b.add('detail', Fine.drum(0.17, 0.12, 0.26, Fine.fine.on ? 16 : 7), pick(GLAZE), [0, 0.13, 0]); }
    const y = bare ? 0 : 0.26;
    if (kind === 3) { b.wood(0.05, 0.5, 0.05, [0, y + 0.22, 0]); b.add('detail', new T.IcosahedronGeometry(1, 0), WITHERED, [0, y + 0.62, 0], undefined, [0.3, 0.27, 0.3], thorn); b.good(() => { for (let i = 0; i < 7; i++) { const a = i * 2.4; b.add('detail', Fine.fruit(), i % 2 ? '#ffb02e' : '#ff8a3a', [cos(a) * 0.27, y + 0.5 + 0.045 * i, sin(a) * 0.27], undefined, 0.065); } }, [0, y + 0.6, 0]); b.evil(() => { for (let i = 0; i < 4; i++) { const a = i * 2.4; b.add('detail', gem(), ['#6b3b30', '#5a2c26'], [cos(a) * 0.23, y + 0.55 + 0.12 * i, sin(a) * 0.23], undefined, [0.05, 0.09, 0.05]); } }, [0, y + 0.6, 0]); return; }
    b.add('detail', gem(), WITHERED, [0, y + 0.06, 0], undefined, [0.22, 0.17, 0.22]);
    const stems = [], n = [6, 5, 6, 0, 1][kind], H = [0.24, 0.36, 0.4, 0, 1.1][kind];
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, q = n > 1 ? 0.07 * Math.sqrt(i + 0.5) : 0, p = [cos(a) * q * 1.4, y + H * rr(0.85, 1.1), sin(a) * q * 1.4]; stems.push(up([[p[0] * 0.3 - 0.02, y, p[2] * 0.3], [p[0] * 0.3 + 0.02, y, p[2] * 0.3 + 0.01], p]));
      if (kind === 4) { b.at(p, [-0.25, 0, 0], () => { b.add('detail', Fine.instead(Fine.disc(0.27, 9), () => Fine.moved(Fine.bloom('sun'), new T.Matrix4().makeRotationX(Q).scale(new T.Vector3(0.27, 0.27, 0.27)))), ['#ffd23f'], [0, 0, 0.05]); if (Fine.leafy()) rnd(); else b.add('detail', Fine.disc(0.13, 7), ['#5a3420'], [0, 0, 0.07], undefined, 1, { glow: 0.3 }); }); b.add('detail', Fine.instead(gem(), () => Fine.moved(Fine.sprig('leaf'), new T.Matrix4().makeRotationY(Q).setPosition(-0.8, 0, 0).scale(new T.Vector3(3, 6, 2)))), WITHERED, [0.12, y + 0.5, 0], [0, 0, 0.5], [0.17, 0.05, 0.08]); } else b.add('detail', Fine.blossom(gem(), ['open', 'tulip', 'spray'][kind]), kind === 2 ? ['#a47be0'] : [col], p, [0, i, 0], [[0.09, 0.05, 0.09], [0.07, 0.11, 0.07], [0.045, 0.16, 0.045]][kind], { glow: 0.2 });
    }
    b.add('detail', soup(stems), WITHERED);
  }, { s });
}
/** Gardener: a long arched arbour in bloom, steps full of flowers, a flower cart, young trees with bound roots. */
function garden(people, level, rnd) {
  const b = new Builder(people, rnd, { evil: loom(1.15, 5, 0) }), { rr, pick } = b.r, c = [['#ffd23f'], ['#fffaf0']];
  paving(b, 9, 7.8);
  // Arbour of hoops, overgrown
  b.at([-1.7, 0.09, -1.7], 0, () => {
    const R = 1.45, w = 5, y0 = 1.55, hoop = (x) => [0, 0.25, 0.5, 0.75, 1].map((t) => { const a = t * PI; return [x, y0 + sin(a) * R, cos(a) * R]; });
    const peak = (v) => { if (v.y > y0) v.y += 1.3 * max(0, 1 - abs(v.z) / R); };
    for (let i = 0; i < 5; i++) { const x = (i / 4 - 0.5) * w; for (const s of [-1, 1]) b.wood(0.13, y0, 0.13, [x, y0 / 2, s * R], undefined, 'post'); b.add('detail', tube(hoop(x), 0.065, 4), 'post', undefined, undefined, 1, { evil: peak }); }
    for (const a of [0.15, 0.5, 0.85]) b.wood(w + 0.3, 0.07, 0.07, [0, y0 + sin(a * PI) * R + 0.05, cos(a * PI) * R], undefined, 'wood', { evil: (v) => { if (a === 0.5) v.y += 1.3; else v.y += 1.3 * (1 - cos(0.15 * PI)); } });
    b.good(() => {
      const list = []; for (let i = 0; i < 290; i++) { const x = rr(-0.54, 0.54) * w, a = rr(0.02, 0.98) * PI, q = R + rr(0.02, 0.24), l = rr(0.2, 0.34) * (Fine.fine.on ? 0.8 : 1), t = rr(0, 6.3), p = [x, y0 + sin(a) * q, cos(a) * q], u = [cos(t) * l, sin(t) * l * cos(a), -sin(t) * l * sin(a)], o = [-sin(t) * l * 0.55, cos(t) * l * 0.55 * cos(a), -cos(t) * l * 0.55 * sin(a)]; const P = (m, n) => [0, 1, 2].map((e) => p[e] + u[e] * m + o[e] * n); list.push([P(-1, 0), P(0, 1), P(1, 0)], [P(-1, 0), P(1, 0), P(0, -1)]); }
      for (let t = 0; t < 3; t++) b.add('detail', Fine.instead(plants(list.filter((_, i) => floor(i / 2) % 3 === t)), () => Fine.climbing(list.filter((_, i) => i % 6 === t * 2).map(([p, , q]) => { const m = p.map((v, e) => (v + q[e]) / 2), l = Math.hypot(m[1] - y0, m[2]); return [m[0], m[1], m[2], [0, (m[1] - y0) / l, m[2] / l]]; }), t, 0.42)), ['#6fa53d', '#8cc152', '#5a9440'][t]);
      const bloom = [['#d65bd0', '#ff8fd0', '#b46cf0'], ['#ffd23f', '#fff4e0', '#ff8fb1'], ['#ffb7cf', '#ff8fb1', '#fff0f4'], ['#ff7a45', '#ffd23f', '#ff5d8a']][['lindra', 'fjell', 'seidin', 'ash'].indexOf(b.people)]; for (let i = 0; i < 70; i++) { const x = rr(-0.54, 0.54) * w, a = rr(0.05, 0.95) * PI, q = R + rr(0.2, 0.3); b.add('detail', Fine.blossom(gem(), 'open'), bloom[i % 3], [x, y0 + sin(a) * q, cos(a) * q], [i, i, 0], [0.13, 0.11, 0.13]); }
      for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) b.add('detail', Fine.blossom(gem(), 'open'), bloom[j % 3], [(i / 8 - 0.5) * w, y0 + 0.35 - j * 0.12, R + 0.16], undefined, 0.12 - j * 0.02);
    }, [0, 2, 0]);
    b.evil(() => { for (let i = 0; i < 26; i++) { const x = (i % 5 / 4 - 0.5) * w, a = (0.15 + 0.7 * ((i * 7) % 10) / 10) * PI, y = y0 + sin(a) * R + 1.3 * max(0, 1 - abs(cos(a))), q = cos(a) * R; b.add('detail', cone(0.05, 0.6, 4), [PEWTER, PEWTER], [x, y + 0.2, q * 1.08], [cos(a) * 1.2, 0, 0]); } for (let i = 0; i < 4; i++) b.at([(i / 3 - 0.5) * w * 0.9, 0, R + 0.1], 0, () => b.vine(1.2, 2.6, { n: 3 })); }, [0, 1.8, 0]);
    // Tables with pots below
    for (const z of [-0.8, 0.75]) { b.wood(4.6, 0.09, 0.8, [0, 0.8, z], undefined, PLANK); for (const x of [-2, 0, 2]) b.wood(0.12, 0.78, 0.6, [x, 0.39, z]); for (let i = 0; i < 7; i++) b.at([(i / 6 - 0.5) * 4.2, 0.84, z + rr(-0.12, 0.12)], 0, () => plant(b, [0, 1, 2, 0, 1][i % 5], rr(0.95, 1.2))); }
  });
  // Stall with steps full of flowers under a yellow awning
  b.at([2.75, 0.09, -1.3], -0.2, () => { for (const x of [-1, 1]) { b.beam([x * 1.35, 0, -0.95], [x * 1.35, 3, -0.95], 0.11, 'post'); b.beam([x * 1.35, 0, 0.75], [x * 1.35, 2.3, 0.75], 0.11, 'post'); } b.at([0, 3, -1], 0, () => cloth(b, 3.1, 2.1, c, 0.7)); for (let i = 0; i < 3; i++) { b.wood(2.5, 0.09, 0.45, [0, 1.25 - i * 0.42, -0.6 + i * 0.48], undefined, PLANK); for (const x of [-1.1, 1.1]) b.wood(0.1, 1.2 - i * 0.42, 0.36, [x, 0.6 - i * 0.21, -0.6 + i * 0.48]); for (let j = 0; j < 5; j++) b.at([(j - 2) * 0.5, 1.3 - i * 0.42, -0.6 + i * 0.48], 0, () => plant(b, (i + j) % 3, 0.95)); } });
  // Flower cart
  b.at([-1.9, 0.09, 2.15], -1.15, () => barrow(b, () => { for (let i = 0; i < 9; i++) b.at([(i % 3 - 1) * 0.3, 0.12, floor(i / 3) * 0.48 - 0.5], 0, () => plant(b, i % 3, 1.05, true)); }));
  // Young trees, sunflowers, watering can
  const tr = (x, z, h) => b.at([x, 0.09, z], 0, () => b.pot({ tree: h, r: 0.34, c: b.r.pick(GLAZE) })); tr(3.9, 1.3, 2.4); tr(4.05, 2.5, 1.7); tr(-4.1, 0.6, 2.1); b.at([3.1, 0.09, 1.9], 0, () => plant(b, 3, 1.5)); b.at([3.3, 0.09, 2.95], 0, () => plant(b, 3, 1.25));
  for (const [x, z] of [[1.35, 0.6], [1.75, 0.95], [1.2, 1.15]]) b.at([x, 0.09, z], 0, () => plant(b, 4, 1.25)); b.at([-3.9, 0.09, 1.75], 0, () => plant(b, 4, 1.35));
  b.at([0.25, 0.09, 2.7], 0.5, () => { b.add('detail', cyl(0.17, 0.2, 0.34, 8), ['#6fb0c8'], [0, 0.17, 0]); b.beam([0.12, 0.1, 0], [0.46, 0.42, 0], 0.05, ['#6fb0c8']); b.add('detail', cyl(0.09, 0.05, 0.07, 6), ['#6fb0c8'], [0.49, 0.45, 0], [0, 0, -0.8]); b.add('detail', tube([[-0.16, 0.08, 0], [-0.36, 0.3, 0], [0, 0.48, 0], [0.1, 0.32, 0]], 0.02, 3), IRON); });
  b.at([1.0, 0.09, 2.6], -0.5, () => b.cat(['#f4f0e8'])); b.at([-4.3, 0, -3.1], 0, () => { b.wood(0.1, 3.4, 0.1, [0, 1.7, 0]); b.at([-0.0, 3.3, 0.08], 0, () => b.banner(0.7, 1.5)); });
  b.good(() => { for (let i = 0; i < 5; i++) { const p = [rr(-3, 3), rr(1.6, 3.6), rr(0.5, 3)], q = rr(0, 6), w = 0.13; b.add('detail', soup([[[0, 0, -0.06], [0, 0, 0.08], [w, 0.1, 0.06]], [[0, 0, -0.06], [-w, 0.1, 0.06], [0, 0, 0.08]]]), pick(['#ffffff', '#ffd23f', '#6fb8f0']), p, [0.4, q, 0]); } }, [0, 1, 0]); // butterflies
  b.evil(() => { b.at([4.4, 0, 3.2], 0, () => b.spire(3.4, 0.2)); b.at([-4.4, 0, 3.1], 0, () => b.spire(3.4, 0.2)); b.at([1.5, 0.1, 0.9], 0, () => b.thorns(0.6, 1.9, 5)); b.at([-3.4, 0.1, 1.2], 0, () => b.thorns(0.5, 1.6, 4)); });
  // To discover
  b.at([-3.6, 0.09, 2.7], 0.5, () => { for (const s of [-1, 1]) b.beam([s * 0.28, 0, 0], [s * 0.22, 0.45, 0], 0.07); for (let i = 0; i < 5; i++) b.add('detail', cyl([0.3, 0.36, 0.36, 0.3, 0.17][i], [0.34, 0.37, 0.33, 0.24, 0.04][i], 0.17, 9), STRAW, [0, 0.55 + i * 0.16, 0], undefined, 1, { jitter: 0.14 }); b.add('detail', Fine.disc(0.09, 7), HOLE, [0, 0.62, 0.36]); for (let i = 0; i < 6; i++) b.add('detail', gem(), i % 2 ? ['#ffd23a'] : ['#3a2a18'], [0.5 * sin(i * 2.4), 0.6 + i * 0.13, 0.5 + 0.16 * cos(i * 3)], [0, i, 0], [0.03, 0.03, 0.05], { glow: 0.2 }); });
  b.at([0.5, 0.09, 2.9], -0.2, () => { for (let i = 0; i < 2; i++) b.at([0, i * 0.02, i * 0.55], 0.1 * i, () => { b.wood(0.95, 0.12, 0.42, [0, 0.06, 0]); b.add('wall', box(0.87, 0.02, 0.34), EARTH, [0, 0.13, 0]); for (let j = 0; j < 10; j++) b.add('detail', Fine.instead(cone(0.05, 0.17, 3), (size) => Fine.tuft(cone(0.08, 0.17, 3), size, j)), LEAF, [(j % 5 - 2) * 0.17, 0.21, j > 4 ? 0.08 : -0.08], [0, j, 0]); }); });
  b.at([-1.2, 0.09, 3.1], 0.8, () => { openSack(b, 0.95, EARTH); strewn(b, 12, 0.6, EARTH, [0.06, 0.03, 0.05]); b.beam([0.35, 0.05, 0.2], [0.75, 0.09, 0.35], 0.05, 'trim'); b.add('detail', taper(0.12, 0.02, 0.2, 0.5), IRON, [0.3, 0.04, 0.17], [0, -0.4, 0]); });
  b.at([-0.9, 0.09, 0.5], 1, () => { hen(b, ['#c4703f'], true); });
  b.at([1.5, 0.09, 1], 2.6, () => { prints(b, 5, EARTH); });
  return b.build({ size: [9.4, 8], door: [0.3, 4], fires: [], spots: [[-1.7, 0.09, -1.75, 0], [2.6, 0.09, 0.4, PI], [-0.8, 0.09, 1.7, 2]] });
}

/** Figure of stone, h high: a long robe, one arm raised with a wreath (evil: a crown of spikes). */
function figure(b, h, { rough = 0, c = MARBLE } = {}) {
  const k = h / 2; b.at([0, 0, 0], 0, () => {
    if (rough) { b.stoneBox(0.85, 1.02, 0.7, [0, 0, 0], c, 0.82); b.add('wall', taper(0.52, 0.36, 0.4, 0.72), c, [0.02, 0.96, 0]); } else b.add('wall', grid(12, 4, (u, v) => { const a = u * 2 * PI, r = [0.36, 0.3, 0.24, 0.21, 0.17][Math.round(v * 4)] * (1 + 0.1 * sin(a * 6) * (1 - v)); return [sin(a) * r + 0.03 * sin(v * 4), v * 1.2, cos(a) * r * 0.8]; }), c);
    b.add('wall', ball(8), c, [0.03, 1.33, 0], undefined, [0.24, 0.23, 0.16]); b.add('wall', cyl(0.07, 0.08, 0.16, 6), c, [0.03, 1.58, 0]); b.add('wall', ball(8), c, [0.03, 1.76, 0.01], undefined, [0.125, 0.155, 0.14]); b.add('wall', ball(6), c, [0.03, 1.82, -0.1], undefined, [0.13, 0.12, 0.1]);
    b.add('wall', tube([[0.22, 1.42, 0], [0.44, 1.62, 0.05], [0.4, 2, 0.08]], 0.06, 5), c); b.add('wall', cone(0.03, 0.09, 4), c, [0.03, 1.76, 0.15], [-0.3, 0, 0]); if (!rough) { b.add('wall', tube([[-0.17, 1.42, 0], [-0.36, 1.12, 0.05], [-0.1, 0.95, 0.24]], 0.06, 5), c); b.add('detail', tube([[-0.2, 1.45, 0.08], [0.02, 1.2, 0.2], [0.24, 0.85, 0.16]], 0.05, 4), 'gold'); }
    b.good(() => b.add('detail', Fine.hoop(0.15, 0.045, 4, 9), 'gold', [0.4, 2.18, 0.08]), [0.4, 2, 0.08]); b.evil(() => { b.add('detail', cone(0.06, 1.3, 4), [PEWTER, RUST], [0.4, 2.35, 0.08]); for (let i = 0; i < 5; i++) b.add('detail', cone(0.03, 0.4, 4), [PEWTER, PEWTER], [0.03 + (i - 2) * 0.05, 2.02, 0], [0, 0, (2 - i) * 0.2]); }, [0.05, 1.8, 0]);
  }, { s: k });
}
function horse(b, c = MARBLE) { // head and neck of a horse
  b.add('wall', tube([[0, 0, -0.2], [0, 0.4, -0.14], [0, 0.78, 0.02], [0, 0.98, 0.18]], 0.2, 7), c, undefined, undefined, [0.8, 1, 1.1]); b.add('wall', ball(7), c, [0, 1, 0.24], [0.75, 0, 0], [0.15, 0.17, 0.24]); b.add('wall', cyl(0.13, 0.09, 0.4, 7), c, [0, 0.83, 0.45], [2.2, 0, 0]);
  for (const s of [-1, 1]) { b.add('wall', cone(0.05, 0.2, 4), c, [s * 0.08, 1.2, 0.12], undefined, 1, { evil: (v) => { v.y *= 2.2; } }); b.add('detail', gem(), ['#c8b89a', CANDLE], [s * 0.14, 1.03, 0.3], undefined, 0.035, { glow: 0.7 }); } for (let i = 0; i < 6; i++) b.add('detail', gem(), 'gold', [0, 0.2 + i * 0.17, -0.42 + i * i * 0.012 + i * 0.02], [0.3, 0, 0], [0.05, 0.14, 0.12]);
}
/** Sculptor: a colossal figure half free of its block in scaffolding, finished ones on plinths under a high canopy. */
function statues(people, level, rnd) {
  const b = new Builder(people, rnd, { evil: loom(1.15, 6, 0) }), { rr } = b.r, c = [['#e8503a'], ['#fff4e0']];
  paving(b, 9, 7.8);
  const plinth = (x, z, h, w, fn, a = 0) => b.at([x, 0.09, z], a, () => { b.stoneBox(w * 1.25, 0.16, w * 1.25, [0, 0, 0], 'trim'); b.stoneBox(w, h, w, [0, 0.1, 0], 'stone', 0.92); b.add('stone', box(w * 1.12, 0.12, w * 1.12), 'trim', [0, h + 0.1, 0]); b.at([0, h + 0.16, 0], 0, fn); });
  // The colossus
  b.at([2.4, 0.09, -1.35], -0.25, () => {
    b.stoneBox(2, 0.5, 1.8, [0, 0, 0], 'stone'); b.at([0, 0.5, 0], 0, () => figure(b, 4.4, { rough: 1 })); const P = [[-1.35, -1.05], [1.35, -1.05], [-1.35, 0.6], [1.35, 0.6]]; for (const [x, z] of P) b.beam([x, 0, z], [x * 0.96, 4.2, z], 0.1, PLANK);
    for (const y of [1.9, 3.5]) { b.wood(0.5, 0.07, 2, [-1.2, y, -0.2], undefined, PLANK); b.wood(2.9, 0.07, 0.5, [0, y, -1.02], undefined, PLANK); for (const z of [-1.05, 0.6]) b.beam([-1.5, y - 0.1, z], [1.5, y - 0.1, z], 0.08); for (const s of [-1, 1]) b.beam([s * 1.35, y - 0.1, -1.2], [s * 1.35, y - 0.1, 0.75], 0.08); }
    b.beam([1.35, 0.2, -1.05], [-1.3, 1.8, -1.05], 0.07); b.at([-1.55, 0, 0.45], [0, 0.0, -0.08], () => b.ladder(3.8)); b.at([-1.2, 3.55, 0.1], 0, () => { b.add('detail', cyl(0.13, 0.1, 0.24, 7), 'wood', [0, 0.12, 0]); b.at([0.1, 0, -0.55], [Q, 0.4, 0], () => hammer(b, 0.4)); });
    for (let i = 0; i < 9; i++) { const a = rr(0, 6.3), q = rr(1.2, 1.9); b.add('wall', new T.DodecahedronGeometry(1, 0), MARBLE, [cos(a) * q, 0.05, sin(a) * q * 0.9], [i, i, 0], rr(0.07, 0.17)); }
  });
  // High canopy, striped, with the shop
  b.at([-1.7, 0.09, -1.7], 0, () => {
    const w = 4.6, d = 2.7, h = 3.5, n = 10; for (const x of [-1, 1]) for (const z of [-1, 1]) b.at([x * w / 2, 0, z * d / 2], 0, () => { b.column(h, 0.13); b.add('detail', gem(), 'gold', [0, h + 0.2, 0], undefined, [0.12, 0.2, 0.12], { evil: (v) => { v.y *= 3.5; } }); });
    for (let i = 0; i < n; i++) { const x0 = (i / n - 0.5) * (w + 0.3), W = (w + 0.3) / n; b.add('detail', grid(1, 6, (u, v) => { const z = (0.5 - v) * (d + 0.5); return [x0 + u * W, h + 0.05 + 0.8 * (1 - abs(v * 2 - 1)) ** 1.4, z]; }), c[i % 2], undefined, undefined, 1, { evil: (v) => { v.y += 1.1 * max(0, v.y - h - 0.05); } }); for (const s of [-1, 1]) b.add('detail', grid(2, 1, (u, v) => [x0 + u * W, h + 0.05 - v * (0.2 + 0.12 * (1 - abs(u * 2 - 1))), s * (d / 2 + 0.25)]), c[i % 2]); }
    b.wood(w, 0.09, 0.09, [0, h + 0.83, 0], undefined, 'wood', { evil: (v) => { v.y += 0.88; } });
  });
  plinth(-3.1, -1.1, 0.9, 0.85, () => figure(b, 1.55)); plinth(-1.7, -1.3, 0.9, 0.95, () => horse(b)); plinth(-0.3, -1.1, 0.9, 0.85, () => { b.add('detail', cyl(0.12, 0.2, 0.18, 8), 'trim', [0, 0.09, 0]); b.add('wall', ball(8), MARBLE, [0, 0.4, 0], undefined, [0.34, 0.24, 0.19]); b.add('wall', cyl(0.09, 0.1, 0.2, 7), MARBLE, [0, 0.66, 0]); b.add('wall', ball(8), MARBLE, [0, 0.9, 0.02], undefined, [0.16, 0.2, 0.18]); b.add('wall', cone(0.05, 0.1, 4), MARBLE, [0, 0.88, 0.2], [Q, 0, 0]); for (let i = 0; i < 9; i++) { const a = i / 8 * PI * 1.4 - 0.65; b.add('detail', gem(), 'gold', [sin(a - Q) * 0.17, 1.02, -cos(a - Q) * 0.17], undefined, [0.05, 0.09, 0.05]); } }); // bust with a wreath
  plinth(-3.3, 1.7, 0.7, 0.9, () => { b.at([0, 0.02, 0], 0.5, () => { b.add('wall', ball(8), MARBLE, [0, 0.28, -0.08], undefined, [0.24, 0.3, 0.32]); b.add('wall', ball(7), MARBLE, [0, 0.72, 0.16], undefined, [0.2, 0.2, 0.2]); b.add('detail', ball(8), 'gold', [0, 0.66, 0.02], undefined, [0.3, 0.31, 0.19]); b.add('wall', box(0.16, 0.13, 0.16), MARBLE, [0, 0.66, 0.34]); for (const s of [-1, 1]) { b.add('wall', cyl(0.07, 0.08, 0.5, 6), MARBLE, [s * 0.14, 0.25, 0.22]); b.add('detail', gem(), ['#6a5a40', CANDLE], [s * 0.08, 0.78, 0.34], undefined, 0.03, { glow: 0.8 }); } }); }, 0.5); // sitting lion
  // Workbench with small ones, blocks on rollers, a column
  b.at([-0.55, 0.09, 1.65], 0.1, () => { b.wood(2.2, 0.1, 0.8, [0, 0.85, 0], undefined, PLANK); for (const x of [-0.95, 0.95]) b.wood(0.12, 0.82, 0.66, [x, 0.41, 0]); b.at([-0.7, 0.9, 0], 0.2, () => figure(b, 0.6)); b.at([-0.1, 0.9, 0], 0, () => b.at([0, 0, 0], 0, () => horse(b), { s: 0.42 })); b.at([0.45, 0.9, -0.1], -0.3, () => figure(b, 0.7, { c: ['#d2905f'] })); b.at([0.75, 0.93, 0.2], [Q, 0, 0.6], () => hammer(b, 0.35)); });
  b.at([2.5, 0.09, 2.1], 0.35, () => { for (const x of [-0.6, 0, 0.6]) b.add('detail', cyl(0.1, 0.1, 1.5, 7), 'wood', [x, 0.1, 0], [Q, 0, 0]); b.add('stone', box(1.6, 0.85, 1.05), MARBLE, [0, 0.62, 0]); b.rope([-0.8, 0.8, 0.54], [0.8, 0.8, 0.54], 0.05, 0.03); b.at([0.3, 1.05, 0], 0.7, () => b.cat()); });
  b.at([4.05, 0.09, 0.9], 0, () => { b.column(1.9, 0.27, MARBLE); }); b.at([4.05, 0.3, 2.2], [0, 0.4, Q], () => b.at([0, -0.5, 0], 0, () => b.column(1.3, 0.2, MARBLE)));
  b.good(() => { b.garland([-4, 3.4, -0.2], [0.6, 3.4, -0.2], 0.4); b.at([-2.3, 0.09, 3.1], 0, () => b.pot()); b.at([1, 0.09, 3.2], 0, () => b.pot()); }, [-1.7, 2.9, -0.4]);
  b.evil(() => { b.at([4.4, 0, 3.4], 0, () => b.spire(3.8, 0.22)); b.at([-4.5, 0, 3.2], 0, () => b.spire(3.8, 0.22)); b.chain([1, 4, -0.4], [2.4, 2.9, -0.8], 0.3); b.chain([3.7, 4, -1], [2.4, 2.9, -0.8], 0.3); });
  // To discover
  b.at([-0.7, 0.09, 2.5], 0.4, () => { strewn(b, 22, 0.8, MARBLE, [0.08, 0.03, 0.06]); b.at([0.35, 0, 0.1], 0.6, () => { b.wood(0.6, 0.2, 0.34, [0, 0.13, 0]); b.at([-0.15, 0.2, 0], [0, 0, 0.4], () => hammer(b, 0.4)); for (const x of [0.02, 0.12, 0.2]) b.add('detail', cyl(0.018, 0.018, 0.34, 4), IRON, [x, 0.34, 0], [0, 0, 0.2]); }); });
  b.at([1.0, 0.09, 3], 0.9, () => { mouse(b); b.at([0, 0, 0.35], 0, () => b.add('detail', soup([[[-0.09, 0, 0], [0.09, 0, 0], [0.07, 0.09, 0.12]], [[-0.09, 0, 0], [0.07, 0.09, 0.12], [-0.07, 0.09, 0.12]]]), 'gold'));  });
  b.at([-2.6, 0.09, 3], 0.5, () => { broom(b); });
  b.at([0.4, 0.09, 1.7], 2.7, () => { prints(b, 5, MARBLE); });
  b.at([3.1, 1.05, 0.62], 0, () => { plaque(b, 0.42); });
  b.at([-4, 0.09, 0.2], 0.8, () => { for (let i = 0; i < 3; i++) b.wood(0.12, 0.9 + i * 0.1, 0.7 - i * 0.1, [i * 0.17, 0.42, 0], [0, 0, 0.2], 'trim'); thorns(b, 5, 0.8); });
  return b.build({ size: [9.4, 8], door: [0.4, 4], fires: [], spots: [[-0.5, 0.09, 0.8, 0], [3, 0.09, 0.4, 2.8], [-1.7, 0.09, 0.1, PI]] });
}

// ---------------------------------------------------------------- granary

/** Three round silos of different height, a loading gallery with a hoist, sacks, pigeons. */
function granary(people, level, rnd) {
  const b = new Builder(people, rnd, { evil: loom(1.14, 9, 0.03), wobble: 0.06 }), { rr } = b.r, k = people;
  b.add('stone', cyl(4.9, 5.05, 0.24, 18), 'stone', [0, 0.02, -0.1], undefined, [1, 1, 0.84]);
  const silo = (x, z, r, h, H, fn) => b.at([x, 0.1, z], 0, () => { drum(b, r, h); b.at([0, h, 0], 0, () => coneRoof(b, r, H)); fn?.(r, h); });
  silo(-2.35, -1.7, 1.95, 6.4, 2.9, (r) => {
    // Dovecote under the eaves
    for (let i = 0; i < 6; i++) { const a = -0.5 + i * 0.42; b.at([sin(a) * r * 0.965, 5.1, cos(a) * r * 0.965], a, () => { b.leaf(0.26, 0.24, 0.12, HOLE, 0.06, {}, 0.1); b.wood(0.5, 0.06, 0.24, [0, -0.05, 0.12], undefined, PLANK); if (i % 2) b.at([0.03, -0.01, 0.16], rr(-0.6, 0.6), () => pigeon(b)); }); }
    b.at([0.35, 0, r + 0.02], 0, () => { b.at([-0.2, 2.9, -0.06], 0, () => b.window({ w: 0.6, h: 0.75, rise: 0.25, box: true, shutters: false })); });
    b.at([-r - 0.0, 0, 0.35], -Q, () => b.at([0, 0, 0.55], [-0.12, 0, 0], () => b.ladder(5)));
  });
  silo(2.15, -2, 1.8, 4.5, 2.6, (r) => { b.at([0, 2.4, r * 0.98], 0, () => b.window({ w: 0.55, h: 0.7, rise: 0.25, shutters: false })); b.at([r * 0.98, 0, 0], Q, () => b.vine(1.8, 3)); });
  silo(3.05, 1.45, 1.35, 2.9, 2, (r) => { b.at([-0.35, 0.02, r - 0.02], -0.26, () => { b.at([0, 1.6, 0.06], 0, () => { b.leaf(0.5, 0.5, 0, 'wood', 0.05); b.surround(0.5, 0.5, 0, 0.09, 0.1, 'trim', 'detail'); }); b.add('detail', grid(2, 2, (u, v) => [(u - 0.5) * (0.5 + 0.1 * v), 1.6 - v * 0.65, 0.1 + v * 0.5]), 'trim', undefined, undefined, 1, { grain: true }); }); });
  b.at([2.5, 0.12, 3.4], 0, () => { b.add('detail', cone(0.55, 0.42, 9), STRAW, [0.05, 0.2, -0.05]); }); // spilled grain below the chute
  // Loading gallery between the towers: door below, hoist above
  b.at([-0.15, 0.1, -1.2], 0, () => {
    b.body(2.6, 4.1, 2.4, { plinth: 0.4 }); b.at([0, 4.1, 0], k === 'ash' ? 0 : Q, () => b.roof(2.4, 2.6, { h: k === 'lindra' ? 1.4 : undefined, over: 0.35 }));
    b.at([0, 0.05, 1.2], 0, () => b.door({ w: 1.25, h: 1.7, step: false }));
    b.at([0, 2.65, 1.2], 0, () => { b.leaf(0.9, 0.95, 0.2, HOLE, k === 'fjell' ? 0.12 : 0.03, {}, 0.3); b.surround(0.9, 0.95, 0.2, 0.12, 0.13, 'trim', 'detail', 0.3); b.wood(1.7, 0.12, 0.9, [0, -0.06, 0.45], undefined, PLANK); for (const s of [-1, 1]) b.beam([s * 0.6, -0.75, 0], [s * 0.6, -0.1, 0.75], 0.1); b.at([0.5, 0, 0.4], 0, () => sack(b, 0.75)); });
    b.at([0, 4.05, 1.2], 0, () => { b.wood(0.18, 0.18, 2.3, [-0.35, 0, 0.7]); b.beam([-0.35, -0.8, 0.05], [-0.35, -0.05, 1], 0.11); b.at([-0.35, -0.26, 1.7], 0, () => { b.add('detail', cyl(0.18, 0.18, 0.12, 8), IRON, undefined, [0, 0, Q]); b.rope([0, 0, 0.12], [0, -1.75, 0.12], 0, 0.025); b.rope([0, 0, -0.12], [0.7, -3.4, 0.3], 0.02, 0.02); b.at([0, -2.4, 0.12], 0, () => sack(b, 1)); }); });
  });
  // Stairs, sacks, scales, a mouse and a very interested cat
  b.at([-0.15, 0.1, 0.05], 0, () => b.stairs(1.9, 0.2, { rise: 0.1, depth: 0.32 }));
  for (const [x, z, s] of [[-3.6, 1.3, 1.1], [-3.05, 1.6, 1.15], [-2.5, 1.35, 1.05], [-3.3, 2.05, 1], [1.1, 0.9, 1]]) b.at([x, 0.12, z], x, () => sack(b, s)); b.at([-3, 0.72, 1.5], 1, () => sack(b, 1)); b.at([-2.35, 0.12, 2.1], [0, 0, 0], () => b.at([0, 0.2, 0], [0, 0, 1.45], () => sack(b, 1)));
  b.at([-0.9, 0.12, 2.75], -0.5, () => { b.wood(0.5, 0.08, 0.5, [0, 0.04, 0]); b.wood(0.1, 1.5, 0.1, [0, 0.75, 0]); b.wood(1.5, 0.08, 0.08, [0, 1.45, 0], [0, 0, 0.1], PLANK); for (const s of [-1, 1]) { const y = 1.45 + s * 0.07; for (const q of [-1, 1]) b.beam([s * 0.68, y, 0], [s * 0.68 + q * 0.2, y - 0.62, 0], 0.02, IRON); b.add('detail', cyl(0.27, 0.17, 0.09, 9), 'gold', [s * 0.68, y - 0.64, 0]); } b.at([-0.68, 0.78, 0], 0, () => sack(b, 0.45)); });
  b.at([1.15, 0.14, 3.15], 1.1, () => b.cat()); b.at([1.85, 0.14, 3.55], 1.4, () => { const m = ['#9a8f88']; b.add('detail', ball(5), m, [0, 0.06, 0], undefined, [0.05, 0.05, 0.09]); b.add('detail', tube([[0, 0.05, -0.08], [0.06, 0.03, -0.16], [0, 0.03, -0.26]], 0.012, 3), m); });
  b.at([0.75, 3.0, 0.02], 0, () => b.at([1.2, -0.9, 0], 0, () => b.wallLamp()));
  b.good(() => { b.garland([-1.9, 4.4, 0.35], [2, 3.2, 0], 0.4); b.garland([2, 3.2, 0.1], [3.1, 2.4, 2.85], 0.2); b.at([-4.2, 0.12, 0.6], 0, () => b.pot()); }, [0, 3.5, 0]);
  b.evil(() => { for (const [x, z] of [[-4.2, 2.6], [4.5, 2.9]]) b.at([x, 0, z], 0, () => b.spire(4.4, 0.25)); b.chain([-2.3, 5.3, 0.4], [2.1, 4, 0], 0.7); b.at([-4.3, 0, 0.4], 0, () => b.thorns(0.6, 2, 5)); });
  // To discover
  b.at([0.9, 0.12, 3.1], 0.3, () => { openSack(b, 1.2); b.at([0.7, 0, 0.1], 0, () => openSack(b, 0.95)); b.at([-0.25, 0, 0.55], 0.4, () => heap(b, 0.4, 0.13, STRAW)); b.at([0.3, 0, 0.75], -1.8, () => mouse(b)); strewn(b, 14, 1, STRAW, [0.04, 0.02, 0.03]); });
  b.at([-2.1, 0.12, 3.6], 0.8, () => { hen(b, undefined, true); b.at([0.6, 0, 0.2], -1.2, () => hen(b, ['#c4703f'])); strewn(b, 10, 0.6, STRAW, [0.03, 0.02, 0.025]); });
  b.at([-0.95, 0.12, 2.1], 0.1, () => { broom(b, 1.5); });
  b.at([2.6, 0.12, 3.6], -0.4, () => { b.add('detail', Fine.drum(0.42, 0.42, 0.15, 11, 1, true), 'wood', [0, 0.1, 0], undefined, 1, { grain: true }); disc(b, 'detail', 0.41, 0.09, ['#e9d9b0'], 11); b.at([0, 0.09, 0], 0, () => heap(b, 0.24, 0.12, STRAW)); });
  b.at([1, 0.02, 4.2], 0.2, () => { ruts(b, 1.4); });
  return b.build({ size: [10, 9], door: [-0.15, 1.8], fires: [[1.95, 2, 0.45]], spots: [[-1.6, 0.12, 1.5, -1.8], [-0.9, 0.12, 3.5, PI], [0.3, 2.65, 0.4, 0]] });
}

// ---------------------------------------------------------------- workshops

/** Water wheel around the x axis with its middle on the origin, as a mesh of its own. */
function waterWheel(people, rnd, pivot, R = 2.1, w = 0.95) {
  const b = new Builder(people, rnd, { wobble: 0 }), n = 14;
  b.at(pivot, 0, () => {
    for (let i = 0; i < n; i++) b.at([0, 0, 0], [i / n * 2 * PI, 0, 0], () => {
      for (const s of [-1, 1]) { b.wood(0.1, 0.24, 2 * R * Math.tan(PI / n) + 0.02, [s * w / 2, R - 0.1, 0], undefined, i % 2 ? 'wood' : PLANK); if (i % 2) b.wood(0.09, R, 0.12, [s * w / 2, R / 2, 0]); }
      b.wood(w, 0.62, 0.06, [0, R + 0.05, 0], [0.3, 0, 0], PLANK);
      if (i % 2) b.evil(() => { for (const s of [-1, 1]) b.add('detail', cone(0.09, 0.7, 4), [PEWTER, PEWTER], [s * w / 2, R + 0.3, 0]); }, [0, R - 0.1, 0]);
    });
    b.add('detail', cyl(0.2, 0.2, w + 0.5, 8), 'wood', undefined, [0, 0, Q], 1, { grain: true }); for (const s of [-1, 1]) b.add('detail', cyl(0.27, 0.27, 0.1, 8), 'gold', [s * (w / 2 + 0.08), 0, 0], [0, 0, Q], 1, { glow: 0.3 });
  });
  return b.build({ size: [1, 1], door: [0, 0] }).parts[0];
}

/** Open saw hall, an overshot wheel fed by a flume from a cistern, a log on the saw carriage, planks, a tripod hoist. */
function sawmill(people, level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.05 }), { rr } = b.r, k = people, pivot = [-3.55, 2.35, -0.9];
  // Hall on posts over a stone floor
  b.at([0.55, 0, -1.4], 0, () => {
    b.stoneBox(6, 0.28, 5.2, [0, 0, 0], 'stone', 0.98);
    for (const x of [-2.6, 0, 2.6]) for (const z of [-2.1, 2.1]) if (x || z < 0) { b.at([x, 0.25, z], 0, () => b.column(3, 0.18)); for (const s of [-1, 1]) if (x * s < 2) b.beam([x, 2.2, z], [x + s * 0.8, 3.1, z], 0.13); }
    for (const z of [-2.1, 2.1]) b.wood(6, 0.26, 0.26, [0, 3.36, z]); for (const x of [-2.6, 2.6]) b.wood(0.24, 0.24, 4.6, [x, 3.36, 0]);
    b.at([0, 3.5, 0], 0, () => { b.roof(6, 4.8, { h: k === 'lindra' ? 1.9 : undefined }); });
    // Boarded back wall with tools
    for (let i = 0; i < 12; i++) b.wood(0.4, rr(2.2, 2.7), 0.07, [(i - 5.5) * 0.43, 1.5, -2.1], undefined, i % 4 ? 'wood' : PLANK, { jitter: 0.1 });
    b.at([-1.4, 1.7, -2], 0, () => { b.add('detail', grid(8, 1, (u, v) => [(u - 0.5) * 1.5, v ? 0.24 + 0.08 * sin(u * PI) : (floor(u * 8) % 2) * 0.08, 0.03]), IRON); for (const s of [-1, 1]) b.wood(0.06, 0.4, 0.06, [s * 0.78, 0.14, 0.04], undefined, PLANK); }); b.at([1, 1.2, -1.98], 0, () => hammer(b, 0.8)); b.at([1.5, 1.2, -1.98], 0.1, () => hammer(b, 0.7));
    // Saw: tall frame with blade, log on its carriage, half cut
    b.at([-0.3, 0.28, 0.1], 0, () => {
      for (const s of [-1, 1]) { b.wood(0.2, 2.7, 0.24, [0, 1.35, s * 0.72], undefined, 'post'); b.wood(5, 0.14, 0.12, [0.3, 0.5, s * 0.4]); } b.wood(0.26, 0.24, 1.8, [0, 2.65, 0], undefined, 'post'); for (const x of [-1.9, -0.7, 1.3, 2.6]) for (const s of [-1, 1]) b.beam([x, 0, s * 0.5], [x, 0.5, s * 0.36], 0.12);
      b.add('detail', grid(1, 12, (u, v) => [(u ? 0.13 : -0.09 - 0.07 * (Math.round(v * 12) % 2)), 0.25 + v * 2.2, 0.0]), ['#dfe5ec'], undefined, undefined, 1, { glow: 0.08 }); b.wood(0.22, 0.16, 1.2, [0, 2.38, 0], undefined, 'accent');
      b.add('detail', cyl(0.36, 0.33, 3.8, 9), 'wood', [1.2, 0.95, 0], [0, 0, Q], 1, { grain: true }); for (const s of [-1, 1]) b.add('detail', Fine.disc(0.35, 9), CUT, [1.2 + s * 1.91, 0.95, 0], [0, s * Q, 0]); b.wood(1.9, 0.04, 0.6, [2.15, 1.31, 0], undefined, CUT);
      b.at([-1.3, 0.62, 0], 0, () => { for (let i = 0; i < 3; i++) b.wood(1.9, 0.08, 0.5, [0, i * 0.1, rr(-0.05, 0.05)], undefined, CUT); }); b.add('detail', cone(0.65, 0.45, 9), CUT, [0, 0.2, 0.9]); b.add('detail', cone(0.4, 0.28, 8), CUT, [0.5, 0.12, 1.25]);
    });
    b.beam([-3.7, 2.07, 0.5], [-0.3, 2.07, 0.5], 0.16, 'wood'); b.at([-1.6, 2.07, 0.5], 0, () => { spoked(b, 0.42, 'trim'); }); b.at([2.6, 2.6, 2.2], 0, () => b.wallLamp());
  });
  // Wheel pit, bearing, water
  b.at([pivot[0], 0, pivot[2]], 0, () => {
    for (const s of [-1, 1]) { b.stoneBox(0.3, 0.5, 5.4, [s * 0.92, 0, 0.2], 'stone'); if (s < 0) { for (const z of [-0.6, 0.6]) b.beam([s * 0.92, 0.3, z], [s * 0.86, pivot[1] - 0.1, 0], 0.18); b.wood(0.3, 0.22, 0.5, [s * 0.88, pivot[1] - 0.18, 0]); } } b.stoneBox(2.1, 0.5, 0.3, [0, 0, -2.4], 'stone');
    b.add('detail', grid(1, 1, (u, v) => [(u - 0.5) * 1.6, 0.3, 2.9 - v * 5.2]), WATER, undefined, undefined, 1, { glow: 0.12 }); b.add('detail', grid(1, 3, (u, v) => [(u - 0.5) * 1.5, 0.3 - v * 0.32, 2.85 + v * 0.35], true), WATER, undefined, undefined, 1, { glow: 0.12 }); b.at([0, 0.3, 1.4], 0, () => { ripples(b, 8, 2.6); b.at([0.35, 0.02, 0.6], 0.5, () => fish(b)); });
    b.add('detail', cyl(1, 1.1, 0.08, 12), WATER, [0, 0.05, 3.6], undefined, [1, 1, 0.75], { glow: 0.12 }); for (let i = 0; i < 9; i++) { const a = -0.4 + i / 8 * (PI + 0.8); b.add('detail', new T.DodecahedronGeometry(1, 0), 'stone', [cos(a) * 1.15, 0.06, 3.6 + sin(a) * 0.9], [i, i, 0], rr(0.15, 0.24)); } b.at([0, 0.09, 3.65], 0, () => { ripples(b, 5, 0.9); b.at([-0.3, 0.02, 0.1], 1.2, () => fish(b, ['#ffd23a'])); });
    // Flume on trestles
    const y = pivot[1] + 2.55; for (const s of [-1, 1]) b.wood(0.08, 0.36, 3.2, [s * 0.42, y, -1.7]); b.wood(0.9, 0.08, 3.2, [0, y - 0.16, -1.7]); b.add('detail', grid(1, 1, (u, v) => [(u - 0.5) * 0.78, y + 0.06, -0.1 - v * 3.1]), WATER, undefined, undefined, 1, { glow: 0.15 });
    b.add('detail', grid(2, 4, (u, v) => [(u - 0.5) * 0.74, y + 0.06 - v * v * 1.15, -0.1 + v * 0.85]), ['#c9f0fa'], undefined, undefined, 1, { glow: 0.2 });
    b.at([0, 0, -2.75], 0, () => { for (const s of [-1, 1]) b.beam([s * 0.9, 0, 0], [s * 0.46, y - 0.2, 0], 0.15); b.wood(1.4, 0.12, 0.12, [0, y * 0.5, 0]); });
    // Cistern: the round tower behind
    b.at([0, 0, -4.05], 0, () => { round(b, 'stone', 0.95, 0.85, y - 0.4, k === 'lindra' ? 'second' : 'stone'); round(b, 'stone', 1.05, 1.08, 0.85, 'trim', y - 0.4); disc(b, 'stone', 1.08, y + 0.45, 'trim'); disc(b, 'detail', 0.9, y + 0.47, WATER, 14, { glow: 0.12 }); });
  });
  // Yard: log stack, planks, hoist lifting a log
  b.at([4.7, 0, 1.4], 0.12, () => { logs(b, 2.4, 4, 3.2); for (const s of [-1, 1]) for (const z of [-0.9, 0.9]) b.wood(0.12, 1.2, 0.12, [s * 1.27, 0.6, z]); }); b.at([-0.9, 0, 3.1], Q - 0.08, () => planks(b, 1.2, 2.7, 5)); b.at([4.6, 0, -2.4], 0.05, () => planks(b, 1.1, 3, 7));
  b.at([1.9, 0, 3], 0, () => { for (const [x, z] of [[-0.95, 0.75], [0.95, 0.75], [0, -0.85]]) b.beam([x, 0, z], [0, 3.6, 0], 0.13); b.add('detail', cyl(0.14, 0.14, 0.14, 7), IRON, [0, 3.3, 0]); b.rope([0, 3.3, 0], [0, 1.75, 0], 0, 0.03); b.at([0, 1.3, 0], [0.12, 0.9, 0], () => { b.add('detail', cyl(0.27, 0.29, 2.3, 8), 'wood', undefined, [Q, 0, 0], 1, { grain: true }); for (const s of [-1, 1]) b.add('detail', Fine.disc(0.28, 8), CUT, [0, 0, s * 1.155], [0, s > 0 ? 0 : PI, 0]); }); for (const s of [-1, 1]) b.rope([0, 1.95, 0], [s * 0.45, 1.3, s * 0.35], 0.02, 0.025); });
  b.at([3.6, 0, 4.2], 0, () => { b.add('detail', cyl(0.34, 0.4, 0.5, 9), 'wood', [0, 0.25, 0]); disc(b, 'detail', 0.34, 0.51, CUT, 9); b.at([0, 0.5, 0], [0, 0.4, 0.5], () => { b.wood(0.05, 0.8, 0.05, [0, 0.4, 0], undefined, PLANK); b.add('detail', taper(0.3, 0.2, 0.06, 0.5), IRON, [0.08, 0, 0]); }); }); // axe in a block
  b.at([-1, 1.0, 3.2], -0.4, () => b.cat());
  b.good(() => { b.garland([-2.3, 3.3, 1.25], [3.4, 3.3, 1.25], 0.45); b.at([3.9, 0.0, -0.4], 0, () => b.pot()); }, [0.5, 3.5, 1]);
  b.evil(() => { for (const [x, z, h] of [[-5.2, 2.6, 5], [6, 3.4, 4.2], [3.9, 1.5, 6]]) b.at([x, 0, z], 0, () => b.spire(h, 0.26)); b.at([-5, 0, -1], 0, () => b.thorns(0.6, 2, 5)); b.chain([-2.2, 3.4, 1.2], [3.2, 3.4, 1.2], 0.7); });
  b.lists.stone.push(...b.lists.wall.splice(0)); // the wheel needs the fourth draw call
  // To discover
  b.at([2.4, 0.28, 0.9], 0, () => { heap(b, 0.75, 0.55, CUT); strewn(b, 14, 1.1, CUT, [0.06, 0.02, 0.04]); b.beam([0.25, 0.3, 0.1], [0.75, 1.35, 0.2], 0.045, 'trim'); b.add('detail', taper(0.3, 0.36, 0.04, 0.8), IRON, [0.12, 0.05, 0.08], [0, 0, -0.42]); });
  b.at([1.1, 0, 3.7], 0.5, () => { curls(b, 11, 0.7); strewn(b, 12, 1, CUT, [0.09, 0.02, 0.05]); b.at([0.7, 0, 0.35], 0, () => { b.add('detail', cyl(0.3, 0.34, 0.45, 9), 'wood', [0, 0.22, 0], undefined, 1, { grain: true }); disc(b, 'detail', 0.29, 0.455, CUT, 9); b.beam([0.02, 0.45, 0], [0.34, 1.05, 0.12], 0.045, PLANK); b.add('detail', taper(0.08, 0.26, 0.22, 0.3), IRON, [0, 0.42, 0], [0, 0, -0.4]); }); });
  b.at([-0.4, 0, 3.8], 0.9, () => { snack(b); });
  b.at([2.8, 0, 4.4], 2.4, () => { prints(b, 6, CUT); });
  b.at([4.7, 0, 0.2], 0.4, () => { strewn(b, 14, 0.9, ['#6d4a30'], [0.16, 0.03, 0.05]); });
  const m = b.build({ size: [13, 10.6], door: [1, 4.8], fires: [[3.15, 2.3, 1.25]], spots: [[0.25, 0.28, -0.3, PI], [2.4, 0.28, -0.2, PI], [3.1, 0, 3.2, -1.2], [-0.8, 0, 4.3, PI]] });
  m.parts.push(waterWheel(people, rnd, pivot)); m.spin = [{ part: m.parts.length - 1, axis: 'x', pivot, speed: 0.7 }];
  return m;
}

/** Bottle-shaped furnace leaning on a very tall chimney, forge under a roof, bellows, ore cart, anvil. */
function smelter(people, level, rnd) {
  const b = new Builder(people, rnd, { evil: loom(1.16, 10, 0.02), wobble: 0.05 }), { rr } = b.r, k = people, BRICK = [{ lindra: '#d98a5f', fjell: '#b5aa9a', seidin: '#c9b9a5', ash: '#8d857c' }[b.people]], FIRE = ['#ff7a1a', CANDLE];
  paving(b, 11, 9.4, 24);
  // Chimney
  b.at([-1.6, 0.09, -2.9], 0, () => { b.stoneBox(2, 1.7, 2, [0, 0, 0], 'stone', 0.92); round(b, 'stone', 0.82, 0.5, 8.6, BRICK, 1.6, 12); for (const [y, r] of [[1.7, 0.95], [4.4, 0.76], [7.2, 0.65]]) round(b, 'stone', r, r, 0.2, 'trim', y, 12); round(b, 'stone', 0.56, 0.74, 0.5, 'trim', 10, 12); round(b, 'stone', 0.74, 0.74, 0.2, BRICK, 10.5, 12); disc(b, 'stone', 0.74, 10.7, 'trim', 12); disc(b, 'detail', 0.46, 10.72, HOLE, 10); for (let i = 0; i < 16; i++) b.add('detail', tube([[-0.16, 0, -0.1], [-0.13, 0, 0.12], [0.13, 0, 0.12], [0.16, 0, -0.1]], 0.02, 3), IRON, [0, 2.3 + i * 0.46, 0.79 - i * 0.0165]); b.evil(() => ring(b, 6, 0.7, 10.5, () => b.add('detail', cyl(0, 0.07, 1.4, 4), [PEWTER, PEWTER], [0, 0.6, 0], [0.12, 0, 0])), [0, 10.3, 0]); });
  // Furnace
  b.at([-2.35, 0.09, -0.45], 0, () => {
    round(b, 'stone', 2, 1.92, 0.8, 'stone'); disc(b, 'stone', 1.92, 0.8, 'trim');
    const P = [[1.75, 0.8], [1.72, 1.5], [1.5, 2.4], [1.05, 3.2], [0.66, 3.8], [0.6, 4.3]]; for (let i = 0; i < 5; i++) round(b, 'stone', P[i][0], P[i + 1][0], P[i + 1][1] - P[i][1], BRICK, P[i][1], 16, { jitter: 0 }); round(b, 'stone', 0.74, 0.74, 0.22, 'trim', 4.15, 12); disc(b, 'stone', 0.74, 4.37, 'trim', 12); disc(b, 'detail', 0.48, 4.39, FIRE, 10, { glow: 1 }); for (const [y, r] of [[1.42, 1.76], [2.42, 1.53]]) round(b, 'detail', r, r, 0.1, IRON, y);
    b.add('stone', tube([[0, 3.3, -0.6], [0.3, 4.2, -1.5], [0.7, 4.3, -2.3]], 0.36, 8), BRICK); // flue to the chimney
    b.at([0.25, 0.12, 1.66], 0.12, () => { b.surround(1.15, 0.85, 0.55, 0.26, 0.4, 'trim', 'stone', 0.35); b.leaf(1.15, 0.85, 0.55, FIRE, 0.24, { glow: 1, grain: false }, 0.35); for (let i = 0; i < 7; i++) b.add('detail', new T.DodecahedronGeometry(1, 0), i % 2 ? FIRE : ['#5a3a30'], [(i - 3) * 0.15, 0.1, 0.36 + (i % 2) * 0.08], [i, i, 0], 0.12, { glow: i % 2 ? 1 : 0 }); });
    // Channel of molten metal into the moulds
    b.at([0.3, 0, 2.1], 0.1, () => { b.stoneBox(0.7, 0.16, 1.5, [0, 0, 0.7], 'trim', 0.95); b.add('detail', box(0.24, 0.04, 1.6), FIRE, [0, 0.17, 0.65], undefined, 1, { glow: 1 }); for (let i = 0; i < 3; i++) { b.stoneBox(0.8, 0.2, 0.42, [(i - 1) * 0.9, 0, 1.75], 'stone', 0.95); b.add('detail', box(0.6, 0.04, 0.24), FIRE, [(i - 1) * 0.9, 0.205, 1.75], undefined, 1, { glow: 1 }); } });
    b.at([-1.62, 1.55, 0.6], -1.2, () => { b.add('detail', Fine.disc(0.24, 9), FIRE, [0, 0, 0.12], undefined, 1, { glow: 1 }); b.add('stone', Fine.hoop(0.27, 0.08, 4, 9), 'trim', [0, 0, 0.1]); });
  });
  // Forge under a roof
  b.at([2.75, 0.09, -1.55], 0, () => {
    b.stoneBox(4.3, 0.2, 4, [0, 0, 0], 'stone'); b.at([0, 0.18, 0], 0, () => pavilion(b, 4.1, 3.8, 2.75, { h: k === 'lindra' ? 1.5 : undefined }));
    b.at([0, 0.2, -1.5], 0, () => { b.stoneBox(3.6, 1.1, 0.35, [0, 0, 0], k === 'fjell' ? 'stone' : 'wall'); for (let i = 0; i < 5; i++) b.at([(i - 2) * 0.55, 1.1, 0.1], 0, () => { b.add('detail', taper(0.36, 0.13, 0.22, 0.8), 'gold', [0, 0, 0], undefined, 1, { glow: 0.15 }); if (i % 2) b.add('detail', taper(0.36, 0.13, 0.22, 0.8), 'gold', [0.2, 0.13, 0], undefined, 1, { glow: 0.15 }); }); });
    b.at([-0.95, 0.2, -0.5], 0, () => { b.stoneBox(1.15, 0.85, 1.05, [0, 0, 0], 'stone'); b.add('detail', box(0.8, 0.1, 0.7), FIRE, [0, 0.86, 0], undefined, 1, { glow: 1 }); for (let i = 0; i < 6; i++) b.add('detail', new T.DodecahedronGeometry(1, 0), ['#4a332c'], [rr(-0.35, 0.35), 0.92, rr(-0.3, 0.3)], [i, i, 0], 0.11); });
    b.at([-2.2, 0.35, -0.5], 0, () => { for (const s of [0, 1]) b.add('detail', cyl(0.42, 0.42, 0.1, 9), 'wood', [0, 0.25 + s * 0.6, 0], [0, 0, s * 0.18]); b.add('detail', lathe([[0.34, 0], [0.42, 0.12], [0.32, 0.24], [0.42, 0.36], [0.34, 0.5]], 9), ['#a8482f'], [0, 0.32, 0], [0, 0, 0.06]); b.beam([0.3, 0.35, 0], [0.75, 0.4, 0], 0.13, IRON); b.wood(0.7, 0.3, 0.7, [0, 0.05, 0]); }); // bellows
    b.at([0.75, 0.2, 0.55], 0.25, () => { b.add('detail', cyl(0.4, 0.46, 0.55, 9), 'wood', [0, 0.27, 0]); b.add('detail', box(0.34, 0.2, 0.26), IRON, [0, 0.64, 0]); b.add('detail', box(0.8, 0.2, 0.34), IRON, [0, 0.84, 0]); b.add('detail', cone(0.15, 0.45, 6), IRON, [0.6, 0.86, 0], [0, 0, -Q]); b.add('detail', box(0.6, 0.05, 0.09), FIRE, [-0.05, 0.965, 0], [0, 0.4, 0], 1, { glow: 1 }); b.at([-0.2, 0.95, 0.1], [0, 0.6, -1.2], () => hammer(b, 0.5)); });
    b.at([1.5, 0.2, -0.7], 0, () => { b.barrel(0.95); disc(b, 'detail', 0.24, 0.77, WATER, 8, { glow: 0.12 }); }); b.at([2, 2.4, 1.75], 0, () => b.wallLamp());
    b.at([2.1, 0, 0.4], Q, () => { b.wood(1.6, 0.08, 0.08, [0, 1.9, 0]); for (let i = 0; i < 4; i++) { b.beam([(i - 1.5) * 0.36, 1.9, 0.05], [(i - 1.5) * 0.36 + 0.04, 1.2, 0.05], 0.04, IRON); if (i % 2) b.add('detail', box(0.2, 0.12, 0.08), IRON, [(i - 1.5) * 0.36, 1.2, 0.05]); else b.add('detail', Fine.hoop(0.09, 0.025, 3, 7), IRON, [(i - 1.5) * 0.36, 1.12, 0.05]); } });
  });
  // Yard: ore cart on a short track, coal, cat in the warm
  b.at([2.9, 0.09, 2.75], 1.15, () => { for (const s of [-1, 1]) b.add('detail', box(0.08, 0.1, 3), IRON, [s * 0.44, 0.1, 0]); for (let i = 0; i < 5; i++) b.wood(1.3, 0.08, 0.22, [0, 0.04, i * 0.65 - 1.3]); b.at([0, 0.06, 0.1], 0, () => cart(b)); });
  b.at([-4.6, 0.09, 2.2], 0, () => { for (let i = 0; i < 16; i++) { const a = i * 2.4, q = 0.22 * Math.sqrt(i); b.add('detail', new T.DodecahedronGeometry(1, 0), ['#45404a'], [cos(a) * q, 0.62 - q * 0.6, sin(a) * q], [i, i, 0], rr(0.2, 0.3)); } b.at([0.8, 0, 0.6], [-0.3, 0.5, 0], () => { b.wood(0.05, 1.3, 0.05, [0, 0.75, 0], undefined, PLANK); b.add('detail', taper(0.26, 0.32, 0.05, 1.1), IRON, [0, 0, 0]); }); });
  b.at([-0.35, 0.09, 0.85], -0.6, () => b.cat());
  b.at([0.35, 0, -3.5], 0, () => { b.wood(0.1, 3.4, 0.1, [0, 1.7, 0]); }); b.good(() => { b.garland([0.8, 3, 0.4], [4.6, 3, 0.4], 0.35); b.at([4.9, 0.09, 0.9], 0, () => b.pot()); b.at([0.9, 0.09, 0.95], 0, () => b.pot()); }, [2.7, 3, 0]);
  b.evil(() => { for (const [x, z, h] of [[-4.7, -2.6, 5.4], [5.2, 3.4, 4], [-4.9, 3.9, 3.6]]) b.at([x, 0, z], 0, () => b.spire(h, 0.27)); b.chain([-1.6, 7.4, -2.2], [2.6, 4.4, -1.4], 0.8); b.at([5, 0, -3.6], 0, () => b.thorns(0.6, 1.8, 4)); });
  // To discover
  b.at([0.75, 0.09, 3.6], 0.2, () => { for (let i = 0; i < 7; i++) b.add('detail', taper(0.42, 0.13, 0.2, 0.75), i > 4 ? FIRE : 'gold', [i < 4 ? (i - 1.5) * 0.24 : (i - 5) * 0.25, i < 4 ? 0 : 0.135, 0], [0, Q, 0], 1, { glow: i > 4 ? 0.8 : 0.12 }); });
  b.at([-3.4, 0.09, 3.3], 0.6, () => { openSack(b, 1.05, ['#45404a']); b.at([0.65, 0, 0.1], 0, () => basket(b, 0.3, (r) => apples(b, r, 8, [ORE, ['#a88fd0']]))); strewn(b, 16, 0.9, ['#3a3438'], [0.07, 0.03, 0.06]); });
  b.at([4.45, 0.29, -0.9], -Q, () => { b.at([0, 0.9, 0], 0, () => tools(b, 1.7, 6)); });
  b.at([1.4, 0.29, 0.1], 0.4, () => { strewn(b, 14, 0.7, FIRE, [0.03, 0.02, 0.025], 0.01); });
  b.at([4.3, 0.29, 0.1], 0.3, () => { snack(b); });
  b.at([-1.1, 0.09, 3.7], 0.7, () => { prints(b, 5, ['#4a4246']); });
  b.at([4.7, 0.09, 2.2], -0.9, () => { b.wood(0.7, 0.35, 0.45, [0, 0.17, 0]); for (let i = 0; i < 4; i++) b.at([(i - 1.5) * 0.16, 0.36, 0], [0, i, 0], () => b.add('detail', Fine.hoop(0.1, 0.022, 3, 7, 4.8), IRON, [0, 0.03, 0], [Q, 0, 0])); });
  return b.build({ size: [11, 10], door: [0.4, 4.7], fires: [[-2, 0.8, 1.7], [1.8, 1.3, -2]], smoke: [[-1.6, 11, -2.9]], spots: [[2.9, 0.29, 0, 1.6], [-1.2, 0.09, 2.6, -2.4], [0.1, 0.29, -2, Q]] });
}

/** Rocky mound with a timbered mouth, rails and a full cart; on top a winding tower over the shaft. */
function mine(people, level, rnd) {
  const b = new Builder(people, rnd, { evil: loom(1.12, 6, 0), wobble: 0.04 }), { rr, pick } = b.r, k = people;
  // Rock: layered cliffs, flat on top, cut open in front
  const N = 26, M = 7, noise = (a, i) => 0.16 * sin(a * 3 + i * 1.3) + 0.11 * sin(a * 7 - i * 2.1) + 0.07 * sin(a * 13 + i * 5);
  const rock = (u, v) => { const i = Math.round(v * M), a = u * 2 * PI, R = [1.04, 0.97, 0.84, 0.8, 0.62, 0.57, 0.36, 0][i] * (1 + noise(a, i) * (i < 7 ? 1 : 0)), y = [-0.35, 0.8, 1.25, 2.3, 2.75, 3.7, 4.05, 4.1][i] + (i && i < 6 ? 0.22 * sin(a * 5 + i) : 0); let z = cos(a) * R * 3.3 - 0.7; const x = sin(a) * R * 4.3; if (abs(x) < 1.9 && z > 0.45) z = 0.45; return [x, y, z]; };
  const crag = (v) => { const q = max(0, v.y - 0.6) / 3.5; v.x *= 1 - 0.08 * q; v.y += q * 0.9 * (0.6 + 0.6 * sin(v.x * 3 + v.z * 2)); };
  { const P = grid(N, M, rock).toNonIndexed().attributes.position, turf = [], bare = [], n = new T.Vector3(); for (let i = 0; i < P.count; i += 3) { const q = [0, 1, 2].map((j) => new T.Vector3().fromBufferAttribute(P, i + j)); n.crossVectors(q[1].clone().sub(q[0]), q[2].clone().sub(q[0])).normalize(); (n.y > 0.72 ? turf : bare).push(q.map((v) => v.toArray())); }
    b.add('stone', soup(bare), ROCK, undefined, undefined, 1, { evil: crag, jitter: 0.1 }); b.add('detail', soup(turf), ['#8fb04a'], undefined, undefined, 1, { evil: crag, jitter: 0.08 }); }
  for (let i = 0; i < 13; i++) { const a = 0.75 + i / 12 * 4.8, q = rr(0.98, 1.12), s = rr(0.3, 0.62); b.add('wall', new T.DodecahedronGeometry(1, 0), ROCK, [sin(a) * 4.2 * q, s * 0.3, cos(a) * 3.3 * q - 0.7], [i, i * 2, 0], [s, s * rr(0.7, 1), s], { jitter: 0.14 }); }
  // Veins of crystal in the rock
  for (const [x, y, z, a] of [[-2.7, 1.5, 1.75, -0.5], [2.75, 1.7, 1.65, 0.5], [-3.5, 0.9, 0.7, -1], [3.65, 1, 0.3, 1.2], [2.2, 3, 0.95, 0.4]]) b.at([x, y, z], a, () => { for (let i = 0; i < 4; i++) b.add('detail', gem(), i % 2 ? 'gold' : ['#a88fd0'], [(i - 1.5) * 0.17, 0.05 * (i % 2), 0], [0.9, 0, (1.5 - i) * 0.3], [0.09, rr(0.24, 0.42), 0.09], { glow: 0.25 }); });
  // Mouth: timber frames going into the dark, small roof above
  b.at([0, 0, 1.55], 0, () => {
    for (const s of [-1, 1]) { b.stoneBox(0.75, 2.75, 1.7, [s * 1.62, 0, -0.55], 'stone', 0.9); }
    b.stoneBox(3.9, 0.6, 1.5, [0, 2.6, -0.6], 'stone', 0.95);
    b.add('detail', grid(2, 1, (u, v) => [(u - 0.5) * 2.6, v * 2.7, -1.0]), HOLE); for (const s of [-1, 1]) b.add('detail', grid(1, 1, (u, v) => [s * 1.24, v * 2.65, 0.2 - u * 1.2], s > 0), ['#5a4638']); b.add('detail', grid(1, 1, (u, v) => [(u - 0.5) * 2.5, 2.6, 0.2 - v * 1.2], true), ['#4a392e']);
    for (const [z, h] of [[0.22, 2.5], [-0.62, 2.4]]) { for (const s of [-1, 1]) b.beam([s * 1.16, 0, z], [s * 1.02, h, z], 0.26, z > 0 ? 'post' : 'wood'); b.wood(2.95, 0.3, 0.3, [0, h + 0.1, z], [0, 0, 0.02], z > 0 ? 'post' : 'wood'); for (const s of [-1, 1]) b.beam([s * 1.05, h - 0.55, z], [s * 0.5, h, z], 0.14); }
    b.at([0, 3.15, -0.3], 0, () => b.roof(3.6, 1.4, { h: k === 'ash' ? 0.8 : 0.75, over: 0.3, rich: false, spikes: true, flat: k === 'ash' })); b.at([0, 2.45, 0.3], 0, () => { b.lantern(1.15); });
    b.at([0, 4.15, -0.3], 0, () => { b.at([0, 0, 0], [0, 0, 0.8], () => { b.wood(0.07, 0.95, 0.06, [0, 0, 0], undefined, PLANK); b.add('detail', tube([[-0.34, 0.32, 0], [0, 0.46, 0], [0.34, 0.32, 0]], 0.05, 4), 'gold'); }); b.at([0, 0, 0.03], [0, 0, -0.8], () => { b.wood(0.07, 0.95, 0.06, [0, 0, 0], undefined, PLANK); b.add('detail', box(0.4, 0.17, 0.12), 'gold', [0, 0.42, 0]); }); }, { s: 1.35, evil: (v) => { v.y += k === 'ash' ? 0.95 : 0.75; } }); // crossed pick and hammer
    b.at([0.35, 1.0, -0.9], 0, () => { for (const s of [-1, 1]) b.evil(() => b.add('detail', gem(), [CANDLE, CANDLE], [s * 0.3 - 0.35, 0.3, 0], [0, 0, s * 0.35], [0.14, 0.06, 0.05], { glow: 1 }), [0, 0, 0]); }); // eyes in the dark
  });
  // Rails, cart, buffer
  const rail = (t) => [0.35 * t * t, 0.75 + t * 3.1]; for (let i = 0; i < 9; i++) { const [x, z] = rail(i / 8 * 1.02); b.wood(1.35, 0.1, 0.24, [x, 0.05, z], [0, 0.22 * i / 8, 0]); }
  for (const s of [-1, 1]) b.add('detail', tube([0, 0.33, 0.66, 1.03].map((t) => { const [x, z] = rail(t); return [x + s * 0.44, 0.14, z]; }), 0.055, 4), IRON);
  b.at([0.17, 0.1, 2.95], 0.16, () => cart(b));
  // Winding tower on the summit
  b.at([-0.5, 3.75, -1.15], 0, () => {
    b.stoneBox(2.3, 0.4, 2.3, [0, 0, 0], 'stone', 0.94); disc(b, 'detail', 0.75, 0.42, HOLE, 10); const h = 3.1; for (const x of [-1, 1]) for (const z of [-1, 1]) b.beam([x * 0.98, 0.3, z * 0.98], [x * 0.55, h, z * 0.55], 0.18, 'post');
    for (const s of [-1, 1]) { b.beam([-0.9, 0.7, s * 0.9], [0.62, 2.4, s * 0.67], 0.09); b.beam([0.9, 0.7, s * 0.9], [-0.62, 2.4, s * 0.67], 0.09); b.wood(1.5, 0.16, 0.16, [0, 2.45, s * 0.66]); }
    b.at([0, h, 0], 0, () => b.roof(1.5, 1.5, { h: k === 'fjell' ? 1 : 0.8, over: 0.35, rich: false, spikes: true, hip: k === 'lindra' ? 0.95 : 0 }));
    b.at([0, 2.25, 0], Q, () => spoked(b, 0.55, 'gold')); b.wood(0.1, 0.1, 1.5, [0, 2.25, 0], undefined, IRON); b.rope([-0.55, 2.25, 0], [-0.05, 1.35, 0], 0.02, 0.03); b.at([-0.05, 0.75, 0], 0, () => { b.add('detail', cyl(0.3, 0.22, 0.5, 8), 'wood', [0, 0.25, 0], undefined, 1, { grain: true }); b.add('detail', cyl(0.31, 0.31, 0.07, 8), IRON, [0, 0.42, 0]); for (const s of [-1, 1]) b.beam([s * 0.27, 0.45, 0], [0, 0.68, 0], 0.03, IRON); });
    b.rope([0.55, 2.3, 0], [2.0, 0.6, 0.55], 0.05, 0.03); // to the winch
    b.at([2.0, 0.05, 0.55], 0, () => { b.add('detail', cyl(0.2, 0.2, 0.8, 8), ['#d8c8a4'], [0, 0.5, 0], [Q, 0, 0]); for (const s of [-1, 1]) { b.beam([-0.3, 0, s * 0.46], [0, 0.55, s * 0.46], 0.09); b.beam([0.3, 0, s * 0.46], [0, 0.55, s * 0.46], 0.09); } b.beam([0, 0.5, 0.5], [0, 0.5, 0.75], 0.05, IRON); b.beam([0, 0.5, 0.75], [0.25, 0.75, 0.75], 0.05, IRON); });
  }, { evil: (v) => { v.y += 0.35; } });
  // Yard
  b.at([-2.6, 0, 3], 0.4, () => { b.crate(0.7); b.at([0.8, 0, 0.1], 0, () => b.barrel(0.9)); b.at([0, 0.7, 0], 0.5, () => { b.at([0, 0, 0], 0, () => b.cat()); }); }); b.at([-1.55, 0, 2.3], [-0.25, 0.3, 0], () => { b.wood(0.06, 1.2, 0.06, [0, 0.6, 0], undefined, PLANK); b.add('detail', tube([[-0.42, 1.05, 0], [0, 1.2, 0], [0.42, 1.05, 0]], 0.045, 4), IRON); });
  b.at([3.1, 0, 2.7], 0, () => ore(b, 1.7, 1.4, 0.55, 14)); b.at([2.0, 0, 2.15], [-0.22, 0, 0], () => b.ladder(2.3));
  b.good(() => { for (let i = 0; i < 26; i++) { const a = rr(0.6, 5.7), q = rr(0.9, 1.15); b.add('detail', gem(), i % 3 ? LEAF : pick(b.S.flowers), [sin(a) * 4.2 * q, i % 3 ? 0.08 : 0.25, cos(a) * 3.3 * q - 0.7], [i, i, 0], i % 3 ? [0.2, 0.26, 0.2] : 0.1); } b.garland([-1.75, 2.9, 1.95], [1.75, 2.9, 1.95], 0.35); }, [0, 1.6, 1.4]);
  b.evil(() => { for (const [x, z, h] of [[-3.9, 1.6, 3.6], [3.9, 1.5, 4.2], [-3.2, -2.6, 4.6], [3.1, -2.8, 4]]) b.at([x, 0, z], 0, () => b.spire(h, 0.3)); for (const [x, y, z] of [[2.3, 2.9, 0], [-2.9, 2.4, 0], [1.6, 3.6, -2]]) b.at([x, y, z], 0, () => { for (let i = 0; i < 4; i++) b.add('detail', cone(0.17, 1.7 - i * 0.25, 5), [PEWTER, RUST], [(i - 1.5) * 0.24, 0.5, (i % 2) * 0.2], [0, 0, (1.5 - i) * 0.28]); }); });
  // To discover
  b.at([-3.1, 0, 3.9], 0.5, () => { chest(b, 0.85, (w, d) => { heap(b, d * 0.4, 0.1, ORE); for (let i = 0; i < 6; i++) b.add('detail', gem(), i % 2 ? ['#b58be8'] : ['#4fc3d8'], [(i % 3 - 1) * 0.2, 0.12, i > 2 ? 0.1 : -0.1], [i, 0, 0.5 * sin(i)], [0.06, 0.15, 0.06], { glow: 0.45 }); }); });
  b.at([-1.35, 0, 3.65], 0.3, () => { basket(b, 0.26, (r) => loaves(b, r)); b.at([0.5, 0, 0.1], 0, () => snack(b)); b.at([0.1, 0, 0.5], 1.6, () => mouse(b)); });
  b.at([-1.0, 0, 1.85], 0.4, () => { for (let i = 0; i < 6; i++) { const a = i * PI / 3; b.beam([sin(a) * 0.15, 0.95, cos(a) * 0.15], [sin(a) * 0.15, 1.3, cos(a) * 0.15], 0.018, 'gold'); } for (const y of [0.94, 1.3]) disc(b, 'detail', 0.17, y, 'wood', 8); b.wood(0.08, 0.95, 0.08, [0, 0.47, 0]); b.at([0, 0.95, 0], 0.5, () => pigeon(b, ['#ffd83a'])); });
  b.at([3.4, 0, 3.4], 0.2, () => { strewn(b, 20, 0.9, ORE, [0.09, 0.05, 0.07]); thorns(b, 5, 0.8); for (let i = 0; i < 4; i++) b.add('detail', gem(), ['#b58be8'], [0.5 * sin(i * 2), 0.09, 0.45 * cos(i * 2)], [0.6, i, 0.5], [0.06, 0.15, 0.06], { glow: 0.45 }); });
  b.at([0.7, 0, 3.7], 2.9, () => { prints(b, 5); });
  return b.build({ size: [9, 8], door: [0.2, 4], fires: [[0, 2, 1.95]], spots: [[-1.2, 0, 3.2, 1.6], [2.2, 0, 3.3, 2.6], [1.5, 4.1, 0.1, 1]] });
}

export const TYPES = {
  field_tile: fieldTile, field_edge: fieldEdge, field_corner: fieldCorner, field_ditch: fieldDitch, field_scarecrow: fieldScarecrow,
  storehouse, market_pottery: pottery, market_plants: garden, market_statues: statues, granary, sawmill, smelter, mine,
};
