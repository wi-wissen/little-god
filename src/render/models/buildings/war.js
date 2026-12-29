// Everything for war: armoury, archery range, siege workshop, town walls and gates, camp tent, catapult and flags. See ../README.md.
//
// Walls are pieces of exactly 10 m along x; the outside of the town is +z. They reach 2 m below the ground. Textures and battlements repeat
// after 10 m, so pieces join without a seam. Levels 0–2 of wall and wall_strong are the same wall with different small things on it.
// wall_corner stands on the joint where two pieces meet at an angle and suits both heights of wall.

import * as T from 'three';
import * as K from './adobe.js';
import { box } from '../../kit/index.js';
import * as Fine from './fine.js';
import { cyl } from './fine.js';
import { basket, chest, coins, thorns, curls, hen, loaves, mouse, openSack, prints, ruts, snack, strewn, tally, treasure } from './economy.js';
import { ball, Builder, CANDLE, gem, grid, needle, PEWTER, RUST, soup, taper, tube } from './arch.js';

const { abs, cos, hypot, max, min, PI, round, sin, sqrt } = Math, Q = PI / 2, TAU = PI * 2;
const IRON = ['#6a5a4c'], STEEL = ['#cfd3d2'], ROPE = ['#d8c8a4'], STRAW = ['#e6c464'], LEATHER = ['#9a6238'];
const COAL = ['#ff8a3a', CANDLE], ROCK = ['#a89c8a'], EARTH = ['#c9a877'], TIMBER = ['#c99a63'], WHITE = ['#fbf3e2'], SHINE = [PEWTER, PEWTER];
/** Whole building in evil: taller, a little narrower towards the top. */
const loom = (k, h, pinch = 0.05) => (v) => { if (v.y > 0) { const t = min(1.5, v.y / h); v.x *= 1 - pinch * t; v.z *= 1 - pinch * t; v.y *= k; } };

// ---------------------------------------------------------------- weapons and tools

/** Sword, point at the origin, hilt up. */
function sword(b, l = 1.1) {
  b.add('detail', taper(0.1, l * 0.74, 0.03, 1), STEEL, [0, l * 0.1, 0], undefined, 1, { hide: '-y+y' }); b.add('detail', cyl(0.05, 0, l * 0.1, 4), STEEL, [0, l * 0.05, 0], undefined, [1, 1, 0.3]);
  b.add('detail', box(0.34, 0.06, 0.07), 'gold', [0, l * 0.85, 0]); b.add('detail', box(0.045, l * 0.16, 0.045), 'accent', [0, l * 0.94, 0]); b.add('detail', gem(), 'gold', [0, l * 1.05, 0], undefined, 0.05);
}
/** Spear with a bright point, foot at the origin. */
function spear(b, l = 2.1) { b.add('detail', Fine.drum(0.024, 0.024, l, 4, 1, true), 'wood', [0, l / 2, 0]); b.add('detail', gem(), STEEL, [0, l + 0.1, 0], undefined, [0.06, 0.2, 0.03], { evil: (v) => { v.y *= 1.6; } }); b.add('detail', box(0.07, 0.1, 0.07), 'accent', [0, l - 0.12, 0]); }
/** Helmet on a table; every one a little different, in evil with cold eyes behind the visor. */
function helmet(b, i = 0) { b.add('detail', Fine.globe(0.16, 8, 4, 0, TAU, 0, 1.75), i % 2 ? STEEL : 'gold', [0, 0.16, 0], undefined, [1, 1.15, 1.1]); b.add('detail', box(0.05, 0.17, 0.04), 'gold', [0, 0.12, 0.17]); b.add('detail', box(0.03, 0.12, 0.3), 'accent', [0, 0.36, -0.02], [-0.2, 0, 0], 1, { evil: (v) => { v.y *= 1.35; } }); for (const s of [-1, 1]) b.add('detail', box(0.07, 0.03, 0.02), ['#2a1e18', CANDLE], [s * 0.075, 0.14, 0.165], [0, s * 0.4, s * 0.25], 1, { glow: 0.8 }); }
/** Shield in the manner of the people, middle at the origin, faces +z. In evil it becomes a long kite. */
function shield(b, r = 0.45) {
  const k = b.people, n = { lindra: 10, fjell: 8, seidin: 8, ash: 4, kambara: 16 }[k], s = { lindra: [1, 1], fjell: [1, 1], seidin: [0.82, 1.2], ash: [1.05, 1.35], kambara: [1, 1] }[k], a0 = k === 'ash' ? PI / 4 : 0;
  const o = { evil: (v) => { if (v.y < 0) { v.x *= 1 + v.y / r * 0.45; v.y *= 1.5; } else v.y *= 1.08; }, jitter: 0 }, P = (a, q, z) => [cos(a) * q * r * s[0], sin(a) * q * r * s[1], z];
  const ring = (q0, q1, z0, z1, c) => b.add('detail', grid(n, 1, (u, v) => P(a0 - u * TAU, v ? q1 : q0, v ? z1 : z0), true), c, undefined, undefined, 1, o);
  ring(0.84, 1, 0.07, 0.03, 'gold');
  if (k === 'fjell') for (let i = 0; i < 4; i++) b.add('detail', grid(2, 1, (u, v) => P((i + u) * Q, v ? 0.86 : 0.1, v ? 0.07 : 0.13)), i % 2 ? 'second' : 'accent', undefined, undefined, 1, o);
  else {
    ring(0.02, 0.86, 0.13, 0.07, 'accent'); if (k === 'ash') ring(0.4, 0.6, 0.12, 0.11, 'second');
    else if (k === 'kambara') {
      ring(0.59, 0.64, 0.12, 0.115, 'gold');
      for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8;
        b.add('detail', soup([[P(a, 0.28, 0.15), P(a - 0.24, 0.51, 0.13), P(a, 0.8, 0.094)], [P(a, 0.28, 0.15), P(a, 0.8, 0.094), P(a + 0.24, 0.51, 0.13)]]), i % 2 ? 'second' : 'gold', undefined, undefined, 1, o);
      }
    }
    else b.add('detail', soup([...Array(k === 'seidin' ? 5 : 8)].map((_, i, l) => { const a = i / l.length * TAU + Q, w = k === 'seidin' ? 0.5 : 0.28; return [P(a - w, 0.24, 0.145), P(a, 0.72, 0.105), P(a + w, 0.24, 0.145)]; })), 'second', undefined, undefined, 1, o); // star or blossom
  }
  b.add('detail', gem(), 'gold', [0, 0, 0.13], undefined, [r * 0.2, r * 0.2, r * 0.16], { evil: (v) => { v.y *= 1.6; }, glow: 0.35 });
}
/** Two swords crossed behind a shield, faces +z. */
function crest(b, r = 0.7) {
  for (const s of [-1, 1]) b.at([s * r * 1.4, -r * 1.45, 0.03 + s * 0.02], [0, 0, s * 0.77], () => sword(b, 1), { s: [r * 4, r * 3.75, r * 2] });
  b.at([0, 0, 0.09], 0, () => shield(b, r));
}
/** Bow standing upright, middle at the origin, string towards -x. */
function bow(b, l = 1.5) {
  const h = l / 2; b.add('detail', tube([[-0.12, -h, 0], [0.12, -h * 0.62, 0], [0.2, 0, 0], [0.12, h * 0.62, 0], [-0.12, h, 0]], 0.032, 3), 'trim');
  b.add('detail', box(0.014, l * 0.98, 0.014), WHITE, [-0.12, 0, 0], undefined, 1, { hide: '-y+y' }); b.add('detail', box(0.07, 0.22, 0.07), 'accent', [0.2, 0, 0]);
}
/** Arrow stuck in something at the origin, shaft towards +z. */
function arrow(b, l = 0.6, c = 'accent') { b.add('detail', box(0.022, 0.022, l), 'wood', [0, 0, l / 2], undefined, 1, { hide: '-z' }); for (const a of [0, Q]) b.add('detail', grid(1, 1, (u, v) => [(u - 0.5) * 0.12, 0, l - 0.16 + v * 0.17]), c, undefined, [0, 0, a]); }
/** Straw target on a trestle, faces +z. h: height of the middle. */
function target(b, r = 0.62, h = 1.15, arrows = 3) {
  const { rr } = b.r; for (const s of [-1, 1]) b.beam([s * r * 0.95, 0, 0.12], [s * 0.1, h + r + 0.2, -0.08], 0.08); b.beam([0, 0, -0.75], [0, h + r + 0.08, -0.12], 0.08);
  b.at([0, h, 0.12], [-0.1, 0, 0], () => {
    b.add('detail', cyl(r, r, 0.2, 14), STRAW, [0, 0, 0], [Q, 0, 0]); [[0.88, WHITE], [0.66, 'accent'], [0.42, WHITE], [0.2, ['#ff5d53']]].forEach(([q, c], i) => b.add('detail', Fine.disc(r * /** @type {number} */ (q), 12), c, [0, 0, 0.108 + i * 0.014], undefined, 1, { glow: i === 3 ? 0.3 : 0 }));
    for (let i = 0; i < arrows; i++) { const a = rr(0, 6.3), q = i ? rr(0.15, 0.75) * r : 0.03; b.at([cos(a) * q, sin(a) * q, 0.08], [rr(-0.12, 0.12), rr(-0.15, 0.15), 0], () => arrow(b, 0.55, i % 2 ? 'second' : 'accent')); }
  });
}
/** Straw man for practice, faces +z. */
function dummy(b, helmet = true) {
  b.wood(0.1, 1, 0.1, [0, 0.5, 0]); b.stoneBox(0.5, 0.12, 0.5, [0, 0, 0]);
  b.add('detail', cyl(0.25, 0.17, 0.72, 7), STRAW, [0, 1.16, 0], undefined, [1, 1, 0.75]); for (const y of [0.92, 1.36]) b.add('detail', Fine.drum(0.25, 0.25, 0.06, 7, 1, true), LEATHER, [0, y, 0], undefined, [y > 1 ? 1.03 : 0.86, 1, 0.8]);
  b.add('detail', cyl(0.07, 0.07, 1.3, 5), STRAW, [0, 1.4, 0], [0, 0, Q]); for (const s of [-1, 1]) { b.add('detail', cyl(0.02, 0.12, 0.22, 5), STRAW, [s * 0.7, 1.4, 0], [0, 0, -s * Q]); b.add('detail', cyl(0.085, 0.085, 0.06, 5), 'accent', [s * 0.55, 1.4, 0], [0, 0, Q]); }
  b.add('detail', ball(7), ['#f0dfb6'], [0, 1.76, 0], undefined, [0.18, 0.21, 0.18]);
  for (const s of [-1, 1]) b.add('detail', gem(), ['#4a3a30', CANDLE], [s * 0.07, 1.77, 0.165], undefined, [0.03, 0.035, 0.02], { glow: 0.7 });
  if (helmet) { b.add('detail', Fine.globe(0.23, 7, 3, 0, TAU, 0, Q), STEEL, [0, 1.82, -0.01]); b.add('detail', grid(3, 1, (u, v) => [0, 2.03 + v * 0.16 * sin((u + 0.12) * 2.7), 0.2 - u * 0.42]), 'accent', undefined, undefined, 1, { evil: (v) => { if (v.y > 2.06) v.y += 0.16; } }); }
}
/** Stand with n places, w wide, faces +z. fn(i) draws a thing in the frame of its place. */
function rack(b, w, h, n, fn) { for (const s of [-1, 1]) for (const z of [-0.32, 0.32]) b.beam([s * w / 2, 0, z], [s * w / 2, h, 0], 0.09); for (const y of [0.3, 1]) b.wood(w + 0.2, 0.09, 0.09, [0, h * y, y < 1 ? 0.2 : 0]); for (let i = 0; i < n; i++) b.at([((i + 0.5) / n - 0.5) * w, 0, 0], 0, () => fn(i)); }
/** Wheel with its axle along x. */
function wheel(b, r = 0.6, t = 0.14, spokes = 6, n = 14) {
  const P = (x, q) => (u) => [x, sin(u * TAU) * q, cos(u * TAU) * q], band = (a, c, d, flip) => b.add('detail', grid(n, 1, (u, v) => (v ? c : a)(u), flip), d, undefined, undefined, 1, { grain: d === 'wood' }), h = t / 2;
  for (const s of [-1, 1]) band(P(s * h, r * 0.78), P(s * h, r), 'wood', s < 0);
  band(P(-h, r * 0.78), P(h, r * 0.78), 'wood', false); band(P(-h - 0.01, r + 0.01), P(h + 0.01, r + 0.01), IRON, true);
  for (let i = 0; i < spokes; i++) { const a = i / spokes * TAU; b.add('detail', box(t * 0.6, r * 0.7, t * 0.7), 'trim', [0, sin(a) * r * 0.45, cos(a) * r * 0.45], [Q - a, 0, 0], 1, { hide: '-y+y' }); }
  b.add('detail', cyl(r * 0.18, r * 0.18, t * 1.7, 6), 'gold', [0, 0, 0], [0, 0, Q]);
}
/** Coil of rope lying on the ground. */
function coil(b, r = 0.32, n = 3) { for (let i = 0; i < n; i++) b.add('detail', Fine.hoop(r - 0.02 * i, 0.055, 4, 10), ROPE, [0.02 * i, 0.055 + i * 0.1, 0], [Q, 0, 0]); b.rope([r, 0.06, 0], [r + 0.5, 0.05, 0.25], 0.01, 0.045); }
/** Pile of trimmed logs, l long along x. */
function logs(b, l = 3, n = 4, r = 0.17) { for (let j = 0; j < n; j++) for (let i = 0; i < n - j; i++) { const x = b.r.rr(-0.15, 0.15), y = r + j * r * 1.75, z = (i + j / 2 - (n - 1) / 2) * r * 2.02; b.add('detail', Fine.drum(r, r, l, 7, 1, true), 'wood', [x, y, z], [0, 0, Q], 1, { grain: true, jitter: 0.12 }); for (const s of [-1, 1]) b.add('detail', Fine.disc(r, 7), TIMBER, [x + s * l / 2, y, z], [0, s * Q, 0], 1, { jitter: 0.12 }); } }
/** Round stones for the catapult, stacked. */
function shot(b, r = 0.26) { for (const [x, y, z] of [[-1, 0, -0.6], [1, 0, -0.6], [0, 0, 1.1], [0, 1.6, 0]]) b.add('stone', new T.IcosahedronGeometry(r, 1), ROCK, [x * r, r + y * r, z * r], [x, y, z], 1, { jitter: 0.12 }); }
const pebble = (r) => new T.IcosahedronGeometry(r, 0);
/** Ring of stones with logs and embers. The game draws the flame at [0, 0.35, 0]. */
function campfire(b, r = 0.55) {
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.add('stone', pebble(0.16), ROCK, [cos(a) * r, 0.06, sin(a) * r], [i, i * 2, 0], [1, 0.8, 1], { jitter: 0.2 }); }
  for (let i = 0; i < 5; i++) { const a = i * 1.26; b.beam([cos(a) * r * 0.75, 0.05, sin(a) * r * 0.75], [cos(a) * 0.05, 0.36, sin(a) * 0.05], 0.08, ['#5a4030']); }
  b.add('detail', ball(6), COAL, [0, 0.06, 0], undefined, [r * 0.55, 0.12, r * 0.55], { glow: 0.9 });
}
/** Iron basket with embers on three legs, fire at height h. */
function brazier(b, h = 1) { for (let i = 0; i < 3; i++) { const a = i * 2.1; b.beam([cos(a) * 0.3, 0, sin(a) * 0.3], [cos(a) * 0.12, h - 0.2, sin(a) * 0.12], 0.05, IRON); } b.add('detail', cyl(0.3, 0.16, 0.26, 7), IRON, [0, h - 0.12, 0]); b.add('detail', ball(6), COAL, [0, h, 0], undefined, [0.24, 0.1, 0.24], { glow: 0.9 }); }
/** Worn flat stones in the ground, on a loose grid so that they never overlap. */
function paving(b, w, d, step = 1.15) { const { rr } = b.r; for (let x = -w / 2 + step / 2; x < w / 2; x += step) for (let z = -d / 2 + step / 2; z < d / 2; z += step) if (rr(0, 1) < 0.72) b.add('stone', Fine.drum(0.46, 0.5, 0.12, 6), 'stone', [x + rr(-0.12, 0.12), 0.01, z + rr(-0.12, 0.12)], [0, rr(0, 3), 0], [step * rr(0.85, 1.05), 1, step * rr(0.75, 1)], { jitter: 0.1, hide: '-y' }); }

// ---------------------------------------------------------------- masonry

const perMetre = (mat) => (mat === 'stone' ? 0.9 : mat === 'wall' ? 1.25 : 0.96); // makes every texture repeat after 10 m
/** Long block whose texture repeats every 10 m along x. hide: names of faces nobody sees, of f b t u (front, back, top, underside). */
function bar(b, mat, [x0, x1], [y0, y1], [z0, z1], c, { hide = '', grain = true } = {}) {
  const k = perMetre(mat), put = (g) => b.add(mat, g, c, undefined, undefined, 1, { uv: true, grain, jitter: 0 }), X = (u) => x0 + u * (x1 - x0), Y = (v) => y0 + v * (y1 - y0), Z = (v) => z0 + v * (z1 - z0);
  if (!hide.includes('f')) put(grid(1, 1, (u, v) => [X(u), Y(v), z1, X(u) * k, Y(v)])); if (!hide.includes('b')) put(grid(1, 1, (u, v) => [X(u), Y(v), z0, X(u) * k, Y(v)], true));
  if (!hide.includes('t')) put(grid(1, 1, (u, v) => [X(u), y1, Z(1 - v), X(u) * k, Z(1 - v)])); if (!hide.includes('u')) put(grid(1, 1, (u, v) => [X(u), y0, Z(v), X(u) * k, Z(v)]));
  for (const x of [x0, x1]) put(grid(1, 1, (u, v) => [x, Y(v), Z(1 - u), Z(1 - u), Y(v)], x === x0));
}
/** How the peoples build a wall: layers from bottom to top as [upper edge, material, colour]. */
const LAYERS = { kambara: [[0.8, 'stone', 'stone'], [99, 'wall', 'wall']], lindra: [[99, 'stone', 'stone']], fjell: [[2.1, 'stone', 'stone'], [99, 'log', 'wall']], seidin: [[1.2, 'stone', 'stone'], [99, 'wall', 'wall']], ash: [[99, 'stone', 'wall']] };
/** Half thickness of a wall at height y. */
const halfOf = (strong) => (y) => (strong ? 1.06 + 0.24 * max(0, 1 - max(0, y) / 2.4) : 1 - 0.07 * min(1, max(0, y) / 5));
/** Heights at which a layer is cut; logs bulge in and out between them. */
const cuts = (y0, y1, log) => { if (!log) return [y0, ...[0, 1.1, 2.4].filter((y) => y > y0 && y < y1 - 0.1), y1]; const n = round((y1 - y0) / 0.6) * 2; return [...Array(n + 1)].map((_, i) => y0 + (y1 - y0) * i / n); };
/** Solid wall between x0 and x1 from 2 m below the ground to height h. */
function mass(b, x0, x1, h, half, ends = [true, true]) {
  let y0 = -2;
  for (const [top, mat, c] of /** @type {[number, string, any][]} */ (LAYERS[b.people])) {
    const y1 = min(h, top), log = mat === 'log', cut = cuts(y0, y1, log), n = cut.length - 1, m = log ? 'detail' : mat, k = perMetre(m), o = { uv: true, grain: true, jitter: 0 };
    for (const s of [1, -1]) b.add(m, grid(1, n, (u, v) => { const i = round(v * n), x = x0 + u * (x1 - x0); return [x, cut[i], s * (half(cut[i]) + (log ? (i % 2 ? 0.03 : -0.07) : 0)), x * k, cut[i] * (log ? 1.7 : 1)]; }, s < 0), c, undefined, undefined, 1, o);
    [x0, x1].forEach((x, e) => ends[e] && b.add(m, grid(1, log ? 1 : n, (u, v) => { const y = log ? (v ? y1 : y0) : cut[round(v * n)], z = (0.5 - u) * 2 * (half(y) - (log ? 0.07 : 0)); return [x, y, z, z, y]; }, e === 0), c, undefined, undefined, 1, o));
    y0 = y1;
  }
}
/** Posts and bands on both sides of a wall. Posts stand every 2.5 m, so the rhythm goes on over the joint. */
function trims(b, x0, x1, h, half, strong) {
  const k = b.people, X = [-3.75, -1.25, 1.25, 3.75].filter((x) => x > x0 && x < x1), pair = (mat, y0, y1, out, c) => { const q = half(y0); bar(b, mat, [x0, x1], [y0, y1], [q - 0.1, q + out], c, { hide: 'b' }); bar(b, mat, [x0, x1], [y0, y1], [-q - out, -q + 0.1], c, { hide: 'f' }); };
  if (k === 'fjell') { for (const s of [1, -1]) for (const x of X) b.wood(0.26, h - 1.9, 0.22, [x, (h + 1.5) / 2, s * (half(3) + 0.05)], undefined, 'post', { hide: s > 0 ? '-z+y' : '+z+y' }); pair('detail', 2.02, 2.24, 0.14, 'post'); }
  if (k === 'seidin') { for (const s of [1, -1]) for (const x of X) b.wood(0.24, h - 1.4, 0.22, [x, (h + 1) / 2, s * (half(3) + 0.02)], undefined, 'post', { hide: s > 0 ? '-z+y' : '+z+y' }); for (const y of [1.18, h - 0.85]) pair('detail', y, y + 0.18, 0.09, 'post'); }
  if (k === 'kambara') {
    for (const s of [1, -1]) b.at([(x0 + x1) / 2, h - 1.16, s * (half(h - 1.16) + 0.09)], s < 0 ? PI : 0, () => {
      K.chain(b, x1 - x0, 0.54);
      for (let x = x0 + 0.625; x < x1; x += 1.25) b.wood(0.16, 0.16, 0.55, [x - (x0 + x1) / 2, -0.6, 0.02]);
    });
  }
  if (k === 'lindra') for (const y of strong ? [2.4, h - 1.45] : [1.1]) pair('stone', y, y + 0.2, 0.1, 'trim');
  if (k === 'ash') { pair('stone', -2, 0.7, 0.12, 'post'); const y = h - 1.3; pair('detail', y, y + 0.16, 0.06, 'trim'); for (let x = -4.375; x < 5; x += 1.25) if (x > x0 && x < x1) for (const [w, q] of [[0.62, 0.12], [0.3, 0.32]]) b.add('detail', box(w, 0.2, 0.08), 'second', [x, y - q, half(y) + 0.03], undefined, 1, { hide: '-z' }); }
}
/** Walkway at height h with a battlement towards the enemy and a rail towards the town. skip(x): no merlon there. */
function battlement(b, x0, x1, h, half, strong, skip = () => false) {
  const k = b.people, zf = half(h) + (strong ? 0.24 : 0.06), zb = -half(h) - 0.04, t = 0.34, P = 0.95, H = strong ? 0.85 : 0.65, W = 0.74, X = [], inner = zf - t, mid = zf - t / 2, timber = k === 'fjell';
  for (let x = -4.375; x < 5; x += 1.25) if (x > x0 && x < x1 && !skip(x)) X.push(x);
  bar(b, timber ? 'detail' : 'stone', [x0, x1], [h - 0.34, h], [zb, zf], timber ? 'trim' : k === 'ash' ? 'post' : k === 'seidin' ? 'stone' : 'trim');
  if (timber) for (let x = -4.5; x < 5; x += 1) if (x > x0 && x < x1) b.wood(0.05, 0.03, 1.6, [x, h, (inner + zb) / 2], undefined, 'wood', { hide: '-y+z-z' });
  if (strong) for (let x = -4.6875; x < 5; x += 0.625) if (x > x0 && x < x1) b.add(timber ? 'detail' : 'stone', taper(0.24, 0.55, 0.12, 1, 3.4), timber || k === 'seidin' ? 'post' : 'stone', [x, h - 0.88, half(h) + 0.06], undefined, 1, { grain: timber, jitter: 0.03, hide: '+y-z' });
  if (timber) {
    for (let i = 0, x = -4.75; x < 5; i++, x += 0.5) if (x > x0 && x < x1) {
      const low = i % 5 > 2 || skip(x), l = low ? P + 0.1 : P + H + (i % 5 === 1 ? 0.24 : 0), sharp = { evil: (v) => { if (v.y > l && !low) v.y += (v.y - l) * 2.2; }, jitter: 0.09 };
      b.at([x, h - 0.4, mid], 0, () => { b.add('detail', Fine.drum(0.25, 0.25, l + 0.2, 6, 1, true), i % 5 === 1 ? 'post' : 'wood', [0, (l + 0.2) / 2, 0], undefined, 1, { grain: true, jitter: 0.09 }); b.add('detail', Fine.drum(0.02, 0.25, 0.4, 6, 1, true).translate(0, l + 0.4, 0), TIMBER, undefined, undefined, 1, sharp); });
    }
    bar(b, 'detail', [x0, x1], [h + 0.6, h + 0.74], [inner - 0.1, inner + 0.1], 'post', { hide: 'f' });
  } else {
    const m = k === 'seidin' ? 'wall' : 'stone', c = k === 'lindra' ? 'stone' : 'wall', y = k === 'ash' ? 0 : 0.09;
    bar(b, m, [x0, x1], [h, h + P], [inner, zf], c, { hide: 'u' });
    if (k === 'ash') bar(b, 'detail', [x0, x1], [h + P - 0.28, h + P - 0.14], [inner - 0.03, zf + 0.05], 'trim'); else bar(b, k === 'lindra' ? 'stone' : 'detail', [x0, x1], [h + P - 0.03, h + P + 0.09], [inner - 0.06, zf + 0.06], k === 'lindra' ? 'trim' : 'post');
    const k1 = strong ? 1.5 : 1.75, blade = (v) => { const q = min(1, max(0, v.y / (H + 0.3))); v.x *= 1 - 0.72 * q; v.y *= k1; };
    for (const x of X) b.at([x, h + P, mid], 0, () => {
      if (k === 'kambara') {
        b.add('wall', taper(W, H * 1.52, t + 0.17, 0.53, 0.64), 'wall', undefined, undefined, 1, { evil: blade, hide: '-y' });
        return;
      }
      if (k === 'ash') { b.add('stone', taper(0.95, H * 0.55, t + 0.04, 1), 'post', undefined, undefined, 1, { evil: blade, hide: '-y' }); b.add('stone', taper(0.52, H * 0.5, t, 0.9).translate(0, H * 0.55, 0), 'wall', undefined, undefined, 1, { evil: blade, hide: '-y' }); b.add('detail', box(0.2, 0.16, 0.05), 'second', [0, H * 0.28, t / 2 + 0.03], undefined, 1, { glow: 0.25, hide: '-z' }); return; }
      b.add(m, taper(W, H, t, 1).translate(0, y, 0), c, undefined, undefined, 1, { evil: blade, jitter: 0.03, hide: '-y+y' });
      b.add('roof', taper(W + 0.2, 0.3, t + 0.3, k === 'seidin' ? 0.7 : 0.97, 0.12).translate(0, y + H, 0), 'roof', undefined, undefined, 1, { evil: (v) => { const top = (v.y - y - H) / 0.3; v.x *= 0.34 * (1 - 0.8 * top); v.z *= 0.8; v.y = (H + y) * k1 + top * 0.7; } });
    });
    b.evil(() => { for (const x of X) b.add('detail', needle(0.05, 0.6), SHINE, [x, h + P + (H + y) * k1 + (k === 'ash' ? 0.2 : 0.75), mid]); }, [x0 + 0.6, h + 0.5, mid]);
  }
  if (timber || k === 'seidin') { for (const y of [0.45, 0.9]) bar(b, 'detail', [x0, x1], [h + y, h + y + 0.09], [zb, zb + 0.09], timber ? 'wood' : 'post'); for (let x = -4.375; x < 5; x += 1.25) if (x > x0 && x < x1) { b.wood(0.11, 1.05, 0.13, [x, h + 0.5, zb + 0.05], undefined, 'post'); if (!timber) b.add('detail', gem(), 'gold', [x, h + 1.1, zb + 0.05], undefined, [0.08, 0.11, 0.08]); } } else bar(b, 'stone', [x0, x1], [h, h + 0.42], [zb, zb + 0.28], k === 'ash' ? 'post' : 'stone', { hide: 'u' });
}
/** Arrow slit on a wall that faces +z; glows ice-blue in evil. */
function slit(b) { b.at([0, 0, 0.02], 0, () => { b.add('detail', grid(1, 1, (u, v) => [(u - 0.5) * 0.18, v * 1.05, 0.03]), 'pane', undefined, undefined, 1, { glow: 0.9 }); b.surround(0.18, 1.05, 0, 0.15, 0.08, 'trim', b.people === 'fjell' ? 'detail' : 'stone'); }, { evil: (v) => { v.y *= 1.25; } }); }

/** A recessed bay between each pair of piers. Keep both ends of a run free
 * for corners and gates. The masonry on the town side also supports the walk. */
function facing(b, h, half, strong, v) {
  const timber = b.people === 'fjell',
    posts = timber || b.people === 'seidin';
  const ash = b.people === 'ash',
    wall = ash ? 'post' : 'stone',
    edge = posts ? 'post' : 'trim';
  const block = (x, y, z, w, l, d, c, k = 1) => b.add('stone', taper(w, l, d, k, 1), c, [x, y, z], undefined, 1, { jitter: 0.071 });
  for (const s of [-1, 1]) {
    // Uneven courses with staggered joints and a projecting water table.
    for (let j = 0; j < 2; j++) {
      const n = 7 + j,
        y = j ? 0.39 : -0.37;
      let left = -5;
      for (let i = 1; i <= n; i++) {
        const right = i === n ? 5 : -5 + (i * 10) / n + 0.19 * sin(i * 7.7 + v * 1.6 + j);
        block((left + right) / 2, y, s * (half(y) + 0.064), right - left - 0.025, j ? 0.445 : 0.747, 0.31 + 0.067 * cos(4 * i + j), i % 4 ? wall : 'trim', 0.978);
        left = right;
      }
    }
    block(0, 0.827, s * (half(0.83) + 0.095), 10, 0.171, 0.385, 'trim');
    for (let i = 0; i < 8; i++) {
      const x = -4.375 + i * 1.25,
        z = s * (half(h) + 0.063);
      if (!strong || s < 0) block(x, h - 0.892, z, 0.245, 0.55, 0.346, edge, 1.77);
      block(x, h - 0.54, z, 0.557, 0.2, 0.483, edge);
    }
    block(0, h - 0.352, s * (half(h) + 0.038), 10, 0.13, 0.432, edge);
  }
  for (const s of [-1, 1]) {
    const x = s * (strong ? 2.5 : 3.75),
      w = strong ? 1.14 : 0.648,
      z = strong ? 1.399 : 1.077;
    const material = posts ? 'detail' : 'stone';
    block(x, -0.23, z, w + 0.29, 1.13, 0.702, wall, 0.925);
    block(x, 0.9, z, w + 0.235, 0.264, 0.724, 'trim', 0.882);
    if (!strong && !posts) {
      for (let i = 0; i < 5; i++) block(x, 1.148 + i * 0.571, 1.029, w, 0.56, 0.387, wall);
    } else if (strong) {
      for (let j = 0; j < 3; j++) block(x, 1.85 + 1.512 * j, 1.329 - j * 0.121, w + 0.075, 0.173, 0.498, edge);
    }
    block(x, h - 1.11, strong ? 1.14 : 1.034, w + 0.043, 0.362, 0.462, edge, 1.183);
    block(x, h - 0.751, strong ? 1.14 : 1.034, w + 0.21, 0.337, 0.611, 'trim');
    // Stone voussoirs, stepped lintels or pinned timber braces above the embrasures.
    const slitX = s * (strong ? 4.375 : 2.5),
      y = h * 0.46 + 1.063,
      front = half(y) + 0.129;
    block(slitX, h * 0.46 - 0.166, front, 0.897, 0.184, 0.394, 'trim', 1.128);
    if (posts || ash) {
      for (const q of [-1, 1]) b.add(material, box(0.684, 0.181, 0.283), edge, [slitX + q * 0.235, y + 0.206, front], [0, 0, -q * 0.543]);
      b.add('detail', gem(), ash ? 'second' : 'gold', [slitX, y + 0.308, front + 0.144], undefined, [0.099, 0.141, 0.058]);
    } else {
      for (let i = -3; i <= 3; i++) {
        const a = (i * PI) / 7,
          key = i === 0;
        b.add('stone', taper(0.118, key ? 0.377 : 0.293, 0.31, 1.868, 1), key ? 'trim' : 'stone', [slitX + sin(a) * 0.245, y + cos(a) * 0.245, front], [0, 0, -a]);
      }
    }
  }
}

function curtain(strong) {
  return (people, level, rnd) => {
    const b = new Builder(people, rnd, { wobble: 0 }), h = strong ? 7 : 5, half = halfOf(strong), v = level % 3, zf = (y) => half(y) + (people === 'fjell' ? 0.03 : 0), stone = people === 'lindra' ? 'stone' : 'post', open = people === 'fjell' || people === 'seidin';
    mass(b, -5, 5, h, half); trims(b, -5, 5, h, half, strong); battlement(b, -5, 5, h, half, strong);
    if (strong) for (const x of [-2.5, 2.5]) b.at([x, -2, 0.8], 0, () => { // buttresses
      const top = h + 1, z = (w) => 0.98 - 0.66 * w, c = people === 'seidin' ? 'stone' : stone, o = { uv: true, jitter: 0 };
      b.add('stone', grid(1, 3, (u, w) => [(u - 0.5) * 1.1, w * top, z(w), u * 1.1, w * top]), people === 'fjell' ? 'stone' : c, undefined, undefined, 1, o); for (const s of [-1, 1]) b.add('stone', grid(1, 3, (u, w) => [s * 0.55, w * top, u * z(w), u, w * top], s > 0), people === 'fjell' ? 'stone' : c, undefined, undefined, 1, o);
      b.add('stone', box(1.12, 0.02, 0.5), c, [0, top, 0.08]);
    });
    for (const x of strong ? [-4.375, 4.375] : [-2.5, 2.5]) b.at([x, h * 0.46, zf(h * 0.46)], 0, () => slit(b));
    const face = zf(h - 1), under = h - 0.5;
    if (v === 0) {
      b.good(() => { for (const x of [-5, 0]) b.garland([x, under, face + 0.36], [x + 5, under, face + 0.36], 0.5); }, [0, h - 0.4, face - 0.3]);
      b.at([0, h - (strong ? 1.7 : 1.5), zf(h - 1.6) + 0.1], 0, () => crest(b, strong ? 0.55 : 0.48)); b.at([4.1, h, -half(h) + 0.6], 0, () => b.barrel(0.85));
      b.evil(() => { for (const x of [-5, 0]) b.chain([x, under, face + 0.3], [x + 5, under, face + 0.3], 0.7); }, [0, h - 0.4, face - 0.3]);
    }
    if (v === 1) {
      b.at([strong ? 0 : -0.3, 0, zf(0)], [strong ? -0.09 : -0.015, 0, 0], () => b.vine(strong ? 2.6 : 3.2, h * 0.7, { n: 90 })); b.at([1.9, h + (open ? 0 : 0.42), -half(h) + 0.12], PI, () => b.cat());
      b.at([-3.2, 0, -half(0) - 0.75], [0.12, PI, 0], () => b.ladder(h + 0.7, 0.6)); b.at([3.4, 0, -half(0) - 0.5], 0, () => { b.crate(0.7); b.at([-0.85, 0, 0.05], 0.4, () => b.crate(0.5)); b.at([0.1, 0.7, 0], 0.5, () => b.pot({ r: 0.2 })); });
      b.evil(() => { for (const x of [-4, 3.6]) b.at([x, 0, half(0) + 0.4], 0, () => b.thorns(0.5, 2)); }, [0, 0, half(0) - 0.3]);
    }
    if (v === 2) {
      b.at([0, h - 0.45, face + 0.36], 0, () => b.banner(1.3, strong ? 3 : 2.4)); b.at([3.3, h, -0.1], 0, () => brazier(b, 0.9));
      b.good(() => b.laundry([-4.4, h + 1.7, -0.6], [-1.2, h + 1.7, -0.6], 0.15, 4), [-3, h, -0.5]); for (const x of [-4.4, -1.2]) b.wood(0.08, 1.75, 0.08, [x, h + 0.87, -0.6]);
      b.at([-2.6, 0, -half(0) - 0.4], 0, () => b.bench(1.6)); b.at([-1.2, 0, -half(0) - 0.45], 0, () => b.pot({ tree: 1.2 }));
    }
    facing(b,h,half,strong,v);
    return b.build({ size: [10, strong ? 3.2 : 2.6], door: [0, -half(0) - 1], fires: v === 2 ? [[3.3, h + 1.05, -0.1]] : [], spots: [[-2.8, h, 0.1, 0], [0.4, h, 0.1, 0], [2.2, h, 0.1, 0]] });
  };
}

/** Lower edge of the vault at x for a passage of half width w and height top. */
function archOf(people, w, top) {
  if (people === 'kambara') return (x) => top - 1.45 * (1 - sqrt(max(0, 1 - (x / w) ** 2))) - abs(x) * 0.16;
  if (people === 'ash') return (x) => top - max(0, abs(x) - w * 0.42) * 1.05;
  if (people === 'fjell') return (x) => top - 0.18 - 0.2 * abs(x) - max(0, abs(x) - w * 0.6);
  if (people === 'seidin') return (x) => top - 0.75 * (abs(x) / w) ** 4;
  return (x) => top - 1.75 * (1 - sqrt(max(0, 1 - (x / w) ** 2)));
}
/** Passage 2w wide through a wall: masonry above it up to height h, vault, sides, ring of stones and paving. */
function passage(b, w, h, half, top, mat, c) {
  const f = archOf(b.people, w, top), n = 14, side = f(w), up = (v) => { if (v.y < h - 0.05) v.y += 0.4 * max(0, 1 - abs(v.x) / w); }, x = (u) => -w * cos(u * PI), k = perMetre(mat), o = { uv: true, grain: true, jitter: 0, evil: up }, d = half(3), tim = b.people === 'fjell' || b.people === 'seidin';
  for (const s of [1, -1]) b.add(mat, grid(n, 1, (u, v) => { const y = v ? h : f(x(u)); return [x(u), y, s * half(y), x(u) * k, y * (tim ? 1.7 : 1)]; }, s < 0), c, undefined, undefined, 1, o);
  b.add(mat, grid(n, 1, (u, v) => [x(u), f(x(u)), (0.5 - v) * 2 * d, x(u), v * 2 * d], true), c, undefined, undefined, 1, o);
  for (const s of [-1, 1]) b.add('stone', grid(1, 3, (u, v) => { const y = -2 + v * (side + 2), z = (u - 0.5) * 2 * half(max(0, y)); return [s * w, y, z, z, y]; }, s > 0), 'stone', undefined, undefined, 1, o);
  if (Fine.fine.on && b.people === 'lindra') b.quiet((r) => { for (const s of [1, -1]) b.add('stone', Fine.ringStones(w, top - 1.75, 1.75, 0.36, d + 0.02, s, r), 'trim', undefined, undefined, 1, { uv: true, jitter: 0, evil: up, fine: true }); }, 6);
  else for (const s of [1, -1]) for (const [q0, q1, z0, z1] of [[0, 0.34, 0.12, 0.12], [0, 0, -0.2, 0.12], [0.34, 0.34, 0.12, -0.1]]) b.add(tim ? 'detail' : 'stone', grid(n, 1, (u, v) => { const X = x(u), q = v ? q1 : q0; return [X * (1 + q / w), f(X) + q * (0.25 + 0.75 * (1 - abs(X) / w)), s * (d + (v ? z1 : z0))]; }, s < 0), tim ? 'post' : 'trim', undefined, undefined, 1, { grain: tim, jitter: 0, evil: up });
  for (const s of [1, -1]) for (const e of [-1, 1]) if (tim) b.wood(0.36, side + 0.35, 0.3, [e * (w + 0.17), side / 2 + 0.17, s * (d + 0.02)], undefined, 'post'); else for (let i = 0, y = 0; y < side - 0.1; i++, y += 0.46) b.add('stone', box(i % 2 ? 0.5 : 0.34, 0.43, 0.3), i % 2 ? 'trim' : 'stone', [e * (w + (i % 2 ? 0.25 : 0.17)), y + 0.22, s * d], undefined, 1, { hide: s > 0 ? '-z' : '+z' });
  b.add('stone', box(2 * w + 0.6, 0.3, 2 * half(0) + 1.4), 'stone', [0, -0.1, 0], undefined, 1, { hide: '-y' });
}
/** Open gate leaf, hinge on the origin, w wide along +x. */
function leaf(b, w, h) {
  b.wood(w, h, 0.14, [w / 2, h / 2 + 0.1, 0], undefined, 'door');
  for (const s of [-1, 1]) { for (const y of [0.16, 0.52, 0.86]) { b.wood(w * 0.96, 0.18, 0.06, [w / 2, h * y + 0.1, s * 0.09], undefined, IRON); for (let i = 0; i < 4; i++) b.add('detail', gem(), 'gold', [w * (0.14 + i * 0.24), h * y + 0.1, s * 0.13], undefined, 0.06); } b.beam([0.15, h * 0.18, s * 0.08], [w - 0.15, h * 0.52, s * 0.08], 0.12); }
  for (const y of [0.2, 0.8]) b.add('detail', cyl(0.12, 0.12, 0.3, 6), IRON, [0, h * y, 0]);
}
/** Teeth of a raised portcullis hanging out of the vault. */
function portcullis(b, w, f, z) { for (let x = -w + 0.4; x < w - 0.2; x += 0.425) { const y = f(x) - 0.45; b.add('detail', box(0.09, 0.9, 0.09), IRON, [x, y + 0.4, z], undefined, 1, { hide: '-y+y' }); b.add('detail', Fine.drum(0.07, 0, 0.3, 4, 1, true).translate(0, -0.15, 0), STEEL, [x, y - 0.05, z], undefined, 1, { evil: (v) => { v.y *= 2.4; } }); } b.wood(w * 1.25, 0.09, 0.07, [0, f(0) - 0.35, z], undefined, IRON); }
const upperOf = (people) => { const L = LAYERS[people], [, m, c] = /** @type {any} */ (L[L.length - 1]); return [m === 'log' ? 'detail' : m, c]; };

/** Gate in the wall: passage 5 m wide with open doors, on top a little bell house through which the walkway runs. */
function gate(people, level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0 }), h = 5, half = halfOf(false), w = 2.5, [mat, c] = upperOf(people), top = 4.25, f = archOf(people, w, top), ash = people === 'ash';
  for (const s of [-1, 1]) { const [x0, x1] = s < 0 ? [-5, -w] : [w, 5]; mass(b, x0, x1, h, half, [s < 0, s > 0]); trims(b, x0, x1, h, half, false); }
  passage(b, w, h, half, top, mat, c); battlement(b, -5, 5, h, half, false, (x) => abs(x) < 2.3); if (ash || people === 'lindra') portcullis(b, w, f, 0.3);
  for (const s of [-1, 1]) b.at([s * (w - 0.02), 0, -half(0) - 0.12], s > 0 ? 1.05 : PI - 1.05, () => leaf(b, w - 0.1, 3));
  if (people === 'kambara') b.at([0, h + 4.21, 0], 0, () => K.seal(b, 0.65));
  b.at([0, h, 0], 0, () => { // bell house
    for (const x of [-1.9, 1.9]) for (const z of [-0.78, 0.78]) b.at([x, 0, z], 0, () => b.column(2.7, 0.15)); for (const z of [-0.78, 0.78]) b.wood(4.3, 0.2, 0.22, [0, 2.72, z], undefined, 'post');
    b.at([0, 2.8, 0], 0, () => b.roof(4.2, 1.9, { h: ash ? 0.9 : people === 'fjell' ? 1.5 : 1.15, rich: people === 'lindra' }));
    b.beam([0, 2.62, -0.8], [0, 2.62, 0.8], 0.14); b.add('detail', Fine.turned([[0.36, 0], [0.26, 0.12], [0.2, 0.42], [0.06, 0.54]].map(([x, y]) => new T.Vector2(x, y)), 9), 'gold', [0, 2.02, 0], undefined, 1, { glow: 0.2 }); b.add('detail', ball(5), IRON, [0, 2, 0], undefined, 0.08); b.rope([0, 2, 0], [0.5, 0.9, -0.75], 0.12, 0.02);
    b.good(() => b.garland([-1.9, 2.5, 0.95], [1.9, 2.5, 0.95], 0.3), [0, 2.6, 0.8]);
  });
  b.at([0, h + 0.45, half(h) + 0.12], 0, () => crest(b, 0.46));
  for (const s of [-1, 1]) { b.at([s * 3.75, h - 0.45, half(4) + 0.3], 0, () => b.banner(1, 2.2)); b.at([s * 2.98, 3, half(3) + 0.1], 0, () => b.wallLamp()); }
  b.at([4.3, 0, half(0) + 0.55], 0, () => b.pot({ tree: 1.4, r: 0.3 })); b.at([-4.2, 0, half(0) + 0.5], 0, () => b.bench(1.3)); b.at([-4.4, 0.5, half(0) + 0.5], 0.4, () => b.cat());
  b.evil(() => { for (const s of [-1, 1]) b.at([s * 3.15, 0, half(0) + 0.6], 0, () => b.spire(4.4, 0.24)); }, [0, -0.5, 0]);
  // To discover
  b.at([0, 0.07, half(3) + 0.9], 0, () => { ruts(b, 1.6, 1.7); }); b.at([-2.7, 0.07, half(3) + 0.75], 0.4, () => { basket(b, 0.28, (r) => loaves(b, r)); b.at([0.5, 0, 0.3], 0.5, () => mouse(b)); }); b.at([2.75, 0.07, half(3) + 0.85], -0.6, () => { hen(b, undefined, true); thorns(b, 4, 0.6); });
  return b.build({ size: [10, 4.6], door: [0, 2.4], fires: [[-2.98, 2.7, half(3) + 0.55], [2.98, 2.7, half(3) + 0.55]], spots: [[-3.2, 0.05, 1.9, 0], [3.4, 0.05, 1.9, 0], [-3.4, h, 0.1, 0], [0.9, h, 0.1, 0], [3.4, h, 0.1, 0]] });
}

/** Gatehouse for the strong wall: two towers and a dwelling above the passage. */
function gatehouse(people, level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0 }), w = 2.5, h = 5.4, [mat, c] = upperOf(people), d = 1.8, half = () => d, top = 4.5, f = archOf(people, w, top), ash = people === 'ash', lindra = people === 'lindra', H = 10.4, D = 4.8, zz = D / 2, tim = people === 'fjell' || people === 'seidin';
  passage(b, w, h, half, top, mat, c); portcullis(b, w, f, 1); for (const s of [-1, 1]) b.at([s * (w - 0.02), 0, -d - 0.16], s > 0 ? 1.05 : PI - 1.05, () => leaf(b, w - 0.1, 3.1));
  b.at([0, h, 0], 0, () => { // dwelling
    const y = 3, front = d + 0.25; b.body(5, y, d * 2 + 0.5, { plinth: 0, bands: people !== 'fjell' }); bar(b, tim && people === 'fjell' ? 'detail' : 'stone', [-w, w], [-0.25, 0.06], [-front - 0.17, front + 0.17], ash ? 'post' : people === 'fjell' ? 'post' : 'trim');
    b.at([0, y, 0], 0, () => b.roof(5, d * 2 + 0.4, { h: ash ? 1.3 : 1.6, over: 0.35, rich: lindra, spikes: false }));
    for (const x of [-1.6, 1.6]) { b.at([x, 0.85, front], 0, () => b.window({ box: true })); b.at([x, 0.85, -front], PI, () => b.window()); }
    b.at([0, 0.06, front], 0, () => { b.door({ w: 0.95, h: 1.85, step: false }); b.balcony(1.7, 0.95); b.at([-0.5, 0.02, 0.6], 0.5, () => b.cat()); });
  });
  for (const s of [-1, 1]) b.at([s * 3.75, 0, 0], 0, () => {
    const foot = people === 'fjell' ? 2.6 : people === 'seidin' ? 1.4 : 0;
    if (foot) b.add('stone', box(2.5, foot + 2, D), 'stone', [0, foot / 2 - 1, 0], undefined, 1, { jitter: 0, hide: '-y+y' });
    if (people === 'fjell') { const cut = cuts(foot, H, true), n = cut.length - 1; for (const [W, Z, a] of [[2.5, D, 0], [D, 2.5, Q], [2.5, D, PI], [D, 2.5, -Q]]) b.add('detail', grid(1, n, (u, v) => { const j = round(v * n); return [(u - 0.5) * W, cut[j], Z / 2 - (j % 2 ? 0 : 0.1), (u - 0.5) * W, cut[j] * 1.7]; }), 'wall', undefined, [0, a, 0], 1, { grain: true, uv: true, jitter: 0 }); } else b.add(mat, taper(2.5, H - foot + (foot ? 0 : 2), D, 1, 1, 6), c, [0, foot || -2, 0], undefined, 1, { jitter: 0, hide: '-y+y' });
    if (tim) for (const x of [-1, 1]) for (const z of [-1, 1]) b.wood(0.3, H - foot, 0.3, [x * 1.1, (H + foot) / 2, z * (zz - 0.05)], undefined, 'post', { hide: '-y+y' });
    if (lindra) for (const x of [-1, 1]) for (const z of [-1, 1]) for (let i = 0; i < 17; i++) { const q = i % 2; b.add('stone', box(q ? 0.6 : 0.34, 0.5, q ? 0.34 : 0.6), i % 3 ? 'trim' : 'stone', [x * (1.25 - (q ? 0.3 : 0.17)), 0.3 + i * 0.6, z * (zz - (q ? 0.13 : 0.26))], undefined, 1, { hide: z > 0 ? '-z-y+y' : '+z-y+y' }); }
    for (const y of [5.3, 8.6]) b.add(tim || ash ? 'detail' : 'stone', box(2.5, 0.2, D + 0.24), tim ? 'post' : 'trim', [0, y, 0]);
    if (people === 'kambara') {
      b.at([0, H + 0.27, 0], 0, () => K.tower(b, 2.09, 2.65, { rows: 2 }));
      b.at([0, 4.89, zz + 0.05], 0, () => K.chain(b, 2.46, 0.52));
    }
    b.at([0, H, 0], Q, () => b.roof(D, 2.5, { hip: 1, h: ash ? 1.8 : people === 'fjell' ? 2.6 : 2.1, over: 0.4, rich: lindra }));
    b.at([0, 2.4, zz], 0, () => slit(b)); for (const a of [0, PI]) b.at([0, 8.82, a ? -zz : zz], a, () => b.window({ w: 0.7, h: 0.85, shutters: false })); b.at([0, 8.35, zz + 0.22], 0, () => b.banner(1.25, 3.2)); b.at([0, 4.6, -zz], PI, () => slit(b)); b.at([0, 0, -zz], PI, () => b.door({ w: 0.95, h: 1.9 }));
    b.at([s * 1.2, 7, 0], s * Q, () => { b.add('detail', grid(1, 1, (u, v) => [(u - 0.5) * 0.95, v * 1.95, 0.07]), ['#4a3428']); b.surround(0.95, 1.95, 0, 0.16, 0.12, tim ? 'post' : 'trim', tim ? 'detail' : 'stone'); }); // way to the walkway of the strong wall
    b.at([-s * 0.95, 4.1, zz], 0, () => b.wallLamp());
  });
  b.at([0, h - 0.95, d + 0.2], 0, () => crest(b, 0.42)); b.good(() => b.garland([-w, 8.15, zz], [w, 8.15, zz], 0.5), [0, 8.2, d]); b.evil(() => b.chain([-w, 8, zz], [w, 8, zz], 1), [0, 8, d]);
  for (const s of [-1, 1]) b.at([s * 4.3, 0, zz + 0.5], 0, () => b.pot({ tree: 1.6, r: 0.32 })); b.evil(() => { for (const x of [-2.9, 2.9]) b.at([x, 0, zz + 0.35], 0, () => b.spire(5.2, 0.26)); }, [0, -0.5, 0]);
  // To discover
  b.at([-3.55, 0.05, zz + 0.8], 0.4, () => { basket(b, 0.3, (r) => loaves(b, r)); b.at([0.6, 0, 0.35], 0.5, () => mouse(b)); });
  b.at([3.6, 0.05, zz + 0.75], -0.5, () => { b.barrel(0.8); b.at([0, 0.72, 0], 0, () => { for (const [x, z] of [[-0.1, 0], [0.07, 0.08]]) b.add('detail', box(0.08, 0.08, 0.08), WHITE, [x, 0.05, z], [0, x * 9, 0]); }); b.at([-0.55, 0, 0.35], 0, () => coins(b, 4)); });
  b.at([0, 0.07, 3.3], 0, () => { ruts(b, 2.2, 1.7); });
  return b.build({ size: [10, 6.4], door: [0, 3.4], fires: [[-2.8, 3.8, zz + 0.45], [2.8, 3.8, zz + 0.45]], spots: [[-3.3, 0.05, 3.2, 0], [3.3, 0.05, 3.2, 0], [0.4, h + 0.06, 2.6, 0]] });
}

/** Round roof with its eaves on y = 0. */
function coneRoof(b, r, h) {
  if (b.people === 'kambara') {
    K.parapet(b, r * 2);
    b.at([0, 1.68, 0], 0, () => K.seal(b, 0.85));
    return;
  }
  const k = b.people, S = b.S, R = r + (k === 'ash' ? 0.1 : 0.5), turns = 15, len = hypot(R, h);
  b.at([0, 0, 0], 0, () => {
    if (k === 'ash') { for (let i = 0, y = 0; i < 3; i++) { const q = R * (1 - i * 0.27), H = h / 3; b.add('roof', cyl(q * 0.93, q, H, 12), i % 2 ? 'stone' : 'roof', [0, y + H / 2, 0]); b.add('detail', cyl(q * 0.97, q * 0.97, 0.13, 12), i % 2 ? 'second' : 'trim', [0, y + H - 0.12, 0]); y += H; } b.at([0, h, 0], 0, () => b.crest(1.1)); b.spikes(1.6, h, 0.6); return; }
    const oct = k === 'seidin', c = oct ? 0.55 : k === 'lindra' ? 0.25 : 0.05, n = 16, lift = (u) => (oct ? 0.32 * abs(cos(u * PI * 8)) ** 6 : 0);
    const P = (dy) => (u, v) => { const a = u * TAU, q = (R * (1 - v) + 0.02) * (oct && round(u * 16) % 2 ? cos(PI / 8) : 1); return [sin(a) * q, h * (v * (1 - c) + c * v * v) - 0.25 * (1 - v) + lift(u) * (1 - v) ** 3 - dy, cos(a) * q, u * turns, v * len]; };
    b.add('roof', grid(n, 5, P(0)), 'roof', undefined, undefined, 1, { uv: true, jitter: 0 }); b.add('detail', grid(n, 5, P(0.16), true), 'wood'); b.add('detail', grid(n, 1, (u, v) => P(v ? -0.01 : 0.15)(u, 0)), 'trim');
    if (oct) for (let i = 0; i < 8; i++) b.add('detail', tube([0, 0.3, 0.65, 1].map((v) => P(-0.05)(i / 8, v).slice(0, 3)), 0.06, 4), 'ridge');
    if (k === 'fjell') for (const s of [-1, 1]) b.add('detail', tube([[0, h - 0.2, 0], [s * 0.35, h + 0.45, 0], [s * 0.3, h + 0.95, 0]], 0.07, 4), 'trim');
    b.add('detail', cyl(0.03, 0.16, 0.8, 6), 'gold', [0, h + 0.2, 0], undefined, 1, { evil: (v) => { if (v.y > 0) v.y *= 4; } }); b.add('detail', ball(6), 'gold', [0, h + 0.55, 0], undefined, 0.15, { glow: 0.3 });
  }, { evil: b.roofEvil(r * 2, h, min(1.7, S.stretch)) });
}
/** Round watch tower on the joint of two wall pieces, for both heights of wall. */
function corner(people, level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0 }), P = 9.6, L = LAYERS[people], n = 18, R = (y) => 2 - 0.14 * min(1, max(0, y) / P), tim = people === 'fjell' || people === 'seidin', stone = tim ? 'detail' : 'stone', edge = tim ? 'post' : 'trim', p = P + 0.2;
  let y0 = -2;
  for (const [t, m0, c] of /** @type {[number, string, any][]} */ (L)) {
    const y1 = min(P, t < 9 ? t + 0.4 : t), log = m0 === 'log', m = log ? 'detail' : m0, cut = log ? cuts(y0, y1, true) : [y0, ...[0, 1.1, 5].filter((y) => y > y0 && y < y1), y1], N = cut.length - 1;
    b.add(m, grid(n, N, (u, v) => { const a = u * TAU, i = round(v * N), y = cut[i], r = R(y) - (log && i % 2 === 0 ? 0.08 : 0); return [sin(a) * r, y, cos(a) * r, u * (m === 'wall' ? 12.5 : 12), y * (log ? 1.7 : 1)]; }), c, undefined, undefined, 1, { uv: true, grain: true, jitter: 0 }); y0 = y1;
  }
  const ring = (y, h, r, c, m = stone, r0 = r) => { b.add(m, Fine.drum(r, r0, h, n, 1, true), c, [0, y + h / 2, 0], undefined, 1, { jitter: 0 }); b.add(m, Fine.band(min(1.7, r - 0.2), r, n, 1), c, [0, y + h, 0], [-Q, 0, 0], 1, { jitter: 0 }); };
  if (people === 'ash') { ring(-2, 2.7, 2.08, 'post', 'stone', 2.14); for (const y of [3.4, 8.3]) ring(y, 0.16, 1.98, 'trim', 'detail'); } else ring(tim ? L[0][0] + 0.32 : 1.1, 0.2, R(1) + 0.1, edge);
  if (tim) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, y = L[0][0] + 0.5, q = R(5) + 0.02; b.at([sin(a) * q, y, cos(a) * q], a, () => b.wood(0.24, P - y - 0.3, 0.2, [0, (P - y - 0.3) / 2, 0], undefined, 'post', { hide: '-z-y+y' })); }
  // Head: corbels, floor, parapet, posts, roof
  for (let i = 0; i < 12; i++) b.at([0, P - 0.62, 0], i / 12 * TAU, () => b.add(stone, taper(0.26, 0.62, 0.12, 1, 4.6), tim ? 'post' : 'stone', [0, 0, 1.92], undefined, 1, { grain: tim, hide: '+y-z' }));
  b.add(stone, cyl(2.34, 2.28, 0.22, n), edge, [0, P + 0.11, 0], undefined, 1, { jitter: 0 });
  if (people === 'fjell') for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; b.add('detail', cyl(0.24, 0.26, i % 2 ? 1 : 0.9, 5), i % 4 ? 'wood' : 'post', [sin(a) * 2.12, p + 0.48, cos(a) * 2.12], undefined, 1, { grain: true, jitter: 0.1, hide: '-y' }); }
  else for (const s of [1, -1]) b.add(tim ? 'wall' : 'stone', grid(n, 1, (u, v) => { const a = u * TAU, r = s > 0 ? 2.26 : 1.98; return [sin(a) * r, p + v * 0.85, cos(a) * r, u * 12, v * 0.85]; }, s < 0), people === 'lindra' ? 'stone' : 'wall', undefined, undefined, 1, { uv: true, jitter: 0 });
  for (const [r0, r1, h0, h1] of [[2.36, 1.88, 0.95, 0.95], [2.36, 2.36, 0.82, 0.95], [1.88, 1.88, 0.95, 0.82]]) b.add(stone, grid(n, 1, (u, v) => { const a = u * TAU, r = v ? r1 : r0; return [sin(a) * r, p + (v ? h1 : h0), cos(a) * r]; }), edge, undefined, undefined, 1, { jitter: 0 });
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; b.at([sin(a) * 2.08, p + 0.9, cos(a) * 2.08], a, () => b.column(1.55, 0.11)); } b.add('detail', cyl(2.26, 2.26, 0.2, n), 'post', [0, p + 2.5, 0]);
  b.at([0, p + 2.6, 0], 0, () => coneRoof(b, 2.3, people === 'ash' ? 1.7 : people === 'fjell' ? 3.4 : 2.7)); b.at([0, p, 0], 0, () => brazier(b, 0.95));
  for (const [a, y] of [[0.35, 2.6], [2.4, 5.4], [4.5, 3.8], [5.9, 6.2]]) b.at([sin(a) * (R(y) - 0.04), y, cos(a) * (R(y) - 0.04)], a, () => slit(b));
  for (const a of [0, PI]) b.at([sin(a) * 2.5, P + 0.1, cos(a) * 2.5], a, () => b.banner(0.95, 2.7));
  b.good(() => { for (let i = 0; i < 4; i++) { const a = i * Q, c = a + Q; b.garland([sin(a) * 2.45, p + 2.35, cos(a) * 2.45], [sin(c) * 2.45, p + 2.35, cos(c) * 2.45], 0.5); } }, [0, p + 2.5, 0]);
  b.evil(() => { for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * TAU; b.at([sin(a) * 2.3, P + 0.1, cos(a) * 2.3], a, () => b.add('detail', needle(0.08, 1), SHINE, [0, 0, 0.45], [1.35, 0, 0])); } }, [0, P, 0]);
  return b.build({ size: [5, 5], door: [0, 2.6], fires: [[0, p + 1.1, 0]], spots: [[0, p, 1.2, 0], [0, p, -1.2, PI]] });
}

// ---------------------------------------------------------------- houses of war

/** Hall with a tall front gable under crossed swords, a smithy with a great chimney, and a drill yard. */
function armoury(people, level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.05 }), ash = people === 'ash', E = loom(1.14, 6), h = 3.3;
  b.at([-1.9, 0, -2.4], 0, () => {
    b.body(9, h, 5.4); b.quoins(9, h - 0.3, 5.4); b.at([0, h, 0], 0, () => b.roof(9, 5.4, { h: ash ? 1.7 : 5.4 * b.S.pitch, rich: people !== 'seidin' }));
    b.at([-1.2, 0, 2.6], 0, () => { // front gable
      b.body(3.8, h + 1.7, 1.7); b.quoins(3.8, h + 1.4, 1.7); b.at([0, h + 1.7, -0.6], Q, () => b.roof(2.9, 3.8, { h: ash ? 1.1 : max(1.3, 3.8 * b.S.pitch), rich: false }));
      b.at([0, 0.02, 0.85], 0, () => { b.door({ w: 1.7, h: 2.3 }); b.at([0, h + 0.55, 0.12], 0, () => crest(b, 0.78)); for (const s of [-1, 1]) b.at([s * 1.42, 2.5, 0], 0, () => b.wallLamp()); });
    });
    for (const x of [-3.75, 1.85, 3.4]) b.at([x, 1.1, 2.7], 0, () => b.window({ box: true }));
    b.at([-4.5, 1.1, 0.4], -Q, () => b.window()); b.at([-4.5, 0, -1.4], -Q, () => b.vine(1.6, 3, { n: 60 })); for (const x of [-2.5, 2]) b.at([x, 1.1, -2.7], PI, () => b.window());
  }, { evil: E });
  b.at([4.75, 0, -2.6], 0, () => { // smithy: roof on posts, hearth, chimney
    b.add('stone', taper(4.3, 0.14, 5.4, 0.98), 'stone'); b.add('stone', taper(4.2, 2.5, 0.4, 1), ash ? 'wall' : 'stone', [0, 0, -2.3]);
    b.at([0, 3.5, -2.4], 0, () => b.shed(4.4, 4.9, 0.95, { rich: true }), { evil: (v) => { v.y += 0.35 * (1 - v.z / 5); } });
    for (const x of [-1.8, 1.8]) b.at([x, 0.1, 2.1], 0, () => b.column(2.4, 0.15)); b.wood(4.3, 0.2, 0.2, [0, 2.45, 2.1], undefined, 'post');
    b.at([0.9, 0, -1.9], 0, () => {
      b.add('stone', taper(2.1, 0.95, 1.6, 0.98), 'post', [0, 0, 0.1]); b.add('detail', ball(7), COAL, [0, 0.96, 0.3], undefined, [0.62, 0.16, 0.42], { glow: 0.95 }); for (const s of [-1, 1]) b.add('stone', taper(0.36, 1.4, 1.4, 1), 'stone', [s * 0.85, 0.9, 0]);
      b.add('stone', taper(2.3, 1.7, 1.7, 0.6, 0.72), 'stone', [0, 2.05, -0.02]);
      b.at([0, 3.7, 0], 0, () => { b.add('stone', taper(1.35, 3.6, 1.2, 0.72, 0.72, 2), people === 'lindra' ? 'second' : 'stone'); for (const y of [1.2, 3.4]) b.add(ash ? 'detail' : 'stone', box(1.42 - y * 0.1, 0.18, 1.28 - y * 0.09), 'trim', [0, y, 0]); for (const s of [-1, 1]) b.add('detail', cyl(0.17, 0.2, 0.5, 7), 'ridge', [s * 0.24, 3.8, 0]); b.evil(() => { for (const x of [-1, 1]) for (const z of [-1, 1]) b.add('detail', needle(0.08, 1.3), SHINE, [x * 0.45, 4.1, z * 0.4]); }, [0, 3.5, 0]); }, { evil: (v) => { v.y *= 1.25; } });
    });
    b.at([-0.6, 0.12, 0.5], 0.3, () => { // anvil with a glowing blade
      b.add('detail', cyl(0.3, 0.36, 0.6, 8), 'wood', [0, 0.3, 0], undefined, 1, { grain: true }); b.add('detail', taper(0.24, 0.34, 0.22, 1.2), IRON, [0, 0.6, 0]); b.add('detail', box(0.78, 0.16, 0.3), IRON, [0, 0.98, 0]); b.add('detail', cyl(0, 0.13, 0.4, 5), IRON, [0.56, 0.98, 0], [0, 0, -Q]);
      b.add('detail', box(0.6, 0.04, 0.09), COAL, [-0.1, 1.08, 0], [0, 0.3, 0], 1, { glow: 0.6 }); b.beam([0.1, 1.12, 0.02], [0.35, 1.2, 0.4], 0.05); b.add('detail', box(0.14, 0.14, 0.24), STEEL, [0.08, 1.14, -0.02], [0, 0.6, 0]);
    });
    b.at([-1.6, 0.12, -1.3], 0, () => { b.add('detail', taper(0.7, 0.45, 1.3, 1.1), 'wood', undefined, undefined, 1, { grain: true }); b.add('detail', grid(1, 1, (u, v) => [(u - 0.5) * 0.66, 0.47, (0.5 - v) * 1.25]), ['#5fc3df']); });
    for (let i = 0; i < 4; i++) { b.add('detail', box(0.05, 0.6 + i % 2 * 0.2, 0.04), IRON, [-1.7 + i * 0.36, 1.45, -2.05]); b.add('detail', box(0.16, 0.12, 0.05), STEEL, [-1.7 + i * 0.36, 1.1, -2.05]); } b.wood(1.5, 0.08, 0.1, [-1.2, 1.8, -2.06]);
  });
  b.at([-0.2, 0, 3.1], 0, () => paving(b, 12, 4)); b.at([-5.1, 0, 3.1], 0.5, () => rack(b, 2.4, 1.15, 6, () => b.at([0, 0.12, 0.26], [-0.18, 0, 0], () => sword(b, 1.15))));
  b.at([5.4, 0, 1.7], -0.35, () => rack(b, 2.6, 1.35, 3, () => b.at([0, 0.85, 0.2], [-0.2, 0, 0], () => shield(b, 0.4))));
  b.at([1.6, 0, 3.2], 0.5, () => dummy(b)); b.at([3.9, 0, 4.1], -0.4, () => { dummy(b, false); b.at([0.28, 1.36, 0.42], [-2.2, 0, 0.35], () => b.at([0, -0.25, 0], 0, () => sword(b, 1))); }); // somebody left a sword in the straw
  b.at([0.5, 0, 1], 0, () => { b.barrel(0.95); for (let i = 0; i < 4; i++) b.at([(i % 2 - 0.5) * 0.24, 0.3, i > 1 ? 0.12 : -0.12], [(i > 1 ? 1 : -1) * 0.08, 0, (0.5 - i % 2) * 0.2], () => spear(b, 1.8)); });
  b.at([-2.6, 0, 4.7], 0, () => b.bench(1.5)); b.at([-3, 0.5, 4.7], 0.7, () => b.cat()); b.at([-2.2, 0.56, 4.7], [-Q, 0, 0.4], () => shield(b, 0.3));
  for (const s of [-1, 1]) b.at([s * 1.4 - 3.1, 0, 1.75], 0, () => b.pot({ tree: 1.3 }));
  b.good(() => b.garland([-1.15, 4.3, 1.1], [2.55, 2.75, 0.95], 0.3), [0, 3.2, 0.2]); b.evil(() => { b.at([-6.5, 0, 0.9], 0, () => b.spire(6.4, 0.3)); b.at([6.8, 0, 0.5], 0, () => b.spire(5, 0.26)); b.at([-6.5, 0, 1.7], 0, () => b.thorns(0.6, 1.6)); });
  // To discover
  b.at([-0.8, 0.02, 2.9], 0.4, () => { for (let i = 0; i < 2; i++) for (const s of [-1, 1]) b.beam([s * 0.32, 0, i * 0.5 - 0.25], [s * 0.22, 0.6, 0], 0.06); b.add('stone', cyl(0.42, 0.42, 0.14, 14), ROCK, [0, 0.66, 0], [Q, 0, 0]); b.beam([-0.3, 0.66, 0], [0.3, 0.66, 0], 0.05, IRON); b.at([0.02, 1.08, 0.1], [0, 0, -1.4], () => sword(b, 1)); strewn(b, 9, 0.5, ['#ffd98a'], [0.03, 0.02, 0.02]); });
  b.at([-0.7, 0.02, 4.4], -0.3, () => { b.bench(1.9); for (let i = 0; i < 4; i++) b.at([(i - 1.5) * 0.46, 0.5, 0], 0, () => helmet(b, i)); });
  b.at([5.2, 0.12, -1.7], -0.5, () => { snack(b); b.at([-0.5, 0, 0.2], 0, () => openSack(b, 0.9, ['#45404a'])); });
  b.at([-5.2, 0.02, 4.6], 0.5, () => { chest(b, 1, (cw, d) => treasure(b, cw, d)); b.at([0.75, 0, 0.2], 0, () => coins(b, 5)); });
  b.at([-2.8, 0.02, 4], 2.8, () => { prints(b, 6); });
  return b.build({ size: [14, 11], door: [-3.1, 2.4], fires: [[5.65, 1.15, -4.2]], smoke: [[5.65, 7.9, -4.5]], spots: [[3.6, 0.12, -1.7, 1.2], [2.1, 0, 4.2, PI + 0.5], [3.5, 0, 5.1, PI - 0.4], [-4.5, 0, 4.2, PI + 0.5]] });
}

/** Two crossed bows behind a shield. */
function crossBows(b, r = 0.42) { b.at([0, 0, 0.06], 0, () => shield(b, r)); for (const s of [-1, 1]) b.at([-s * r * 0.3, 0, s * 0.02], [0, 0, s * 0.8], () => bow(b, r * 3.6)); }
/** Shooting lane with targets, open hall for the bows and a lookout on high legs. */
function archery(people, level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.05 }), ash = people === 'ash', E = loom(1.14, 5);
  b.at([-2.3, 0, -3.4], 0, () => { // hall, open towards the lane
    b.add('stone', taper(9, 0.3, 3.9, 0.985), 'stone'); b.at([0, 0.25, -1.5], 0, () => b.body(8.6, 2.75, 0.5, { plinth: 0.3, bands: false }));
    b.at([-3.4, 0.25, 0.1], 0, () => { b.body(1.9, 2.75, 3.2, { plinth: 0.3, bands: people !== 'fjell' }); b.at([0, 0, 1.6], 0, () => b.door({ w: 0.95, step: false })); b.at([-0.95, 1, 0], -Q, () => b.window({ box: true })); });
    for (const x of [-1.9, 0.1, 2.1, 4.1]) b.at([x, 0.28, 1.45], 0, () => b.column(2.72, 0.14)); b.wood(6.6, 0.2, 0.22, [1.1, 2.98, 1.45], undefined, 'post'); b.at([0, 3, 0], 0, () => b.roof(8.8, 3.7, { h: ash ? 1.3 : max(1.2, 3.7 * b.S.pitch * 0.9), hip: people === 'lindra' ? 1 : 0, rich: people !== 'seidin' }));
    b.at([-0.7, 0.3, -0.6], 0, () => rack(b, 2.6, 1.7, 5, () => b.at([0, 1.05, 0.14], [-0.08, 0, 0], () => bow(b, 1.45)))); b.at([2.5, 0.3, -0.7], 0, () => rack(b, 2.2, 1.7, 4, () => b.at([0, 1.05, 0.14], [-0.08, 0, 0], () => bow(b, 1.3))));
    b.at([1.1, 2.35, 1.66], 0, () => crossBows(b, 0.36)); for (const x of [-0.9, 3.1]) b.at([x, 2.86, 1.62], 0, () => b.banner(0.7, 0.8, { rod: false }));
  }, { evil: E });
  b.at([4.9, 0, -3.1], 0, () => { // lookout
    const H = 6.4, w = 1.35, W = 1.05, q = (y) => w + (W - w) * y / H, sides = [0, Q, PI, -Q]; for (const x of [-1, 1]) for (const z of [-1, 1]) { b.beam([x * w, 0, z * w], [x * W, H, z * W], 0.26, 'post'); b.stoneBox(0.6, 0.3, 0.6, [x * w, 0, z * w]); }
    for (let i = 0; i < 3; i++) for (const a of sides) { const y0 = 0.4 + i * 2, y1 = y0 + 1.9; b.at([0, 0, 0], a, () => { b.beam([-q(y0), y0, q(y0)], [q(y1), y1, q(y1)], 0.1); b.wood(q(y1) * 2 + 0.2, 0.14, 0.14, [0, y1, q(y1)]); }); }
    b.wood(3.3, 0.18, 3.3, [0, H, 0]); for (const a of sides) b.at([0, H, 0], a, () => { for (let i = 0; i < 7; i++) if (a || abs(i - 3) > 1) b.wood(0.42, 0.95, 0.07, [(i - 3) * 0.46, 0.5, 1.56], undefined, i % 2 ? 'second' : 'accent', { evil: (v) => { if (v.y > 0) v.y += i % 2 ? 0.1 : 0.45; } }); if (a) b.wood(3.3, 0.1, 0.14, [0, 0.98, 1.58]); });
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.wood(0.16, 2.4, 0.16, [x * 1.5, H + 1.2, z * 1.5], undefined, 'post');
    const top = ash ? 1.5 : 1.7; b.at([0, H + 2.4, 0], 0, () => b.roof(3.2, 3.2, { hip: people === 'fjell' ? 0 : 0.96, h: top, rich: people === 'lindra' }));
    b.at([0, H + 2.4, 0], 0, () => { b.add('detail', cyl(0.05, 0.05, 1.7, 5), IRON, [0, top + 0.7, 0]); b.at([-0.95, top + 1.25, 0], Q, () => arrow(b, 1, 'accent'), { s: [3, 3, 1.9] }); b.add('detail', cyl(0, 0.15, 0.45, 4), 'gold', [-1.1, top + 1.25, 0], [0, 0, Q]); }, { evil: (v) => { if (v.y > 0) v.y += top * (b.S.stretch - 1) - 0.1; } }); // vane in the form of an arrow
    b.at([0, 0, 1.75], [-0.055, 0, 0], () => b.ladder(H + 0.6, 0.55)); b.at([1.2, H + 2.2, 1.62], 0, () => b.lantern(1.1)); b.add('detail', tube([[-1.3, H + 1.05, 1.4], [-1.5, H + 1.02, 1.75], [-1.58, H + 1.25, 2.05]], 0.08, 5), 'gold');
  }, { evil: (v) => { v.y *= 1.12; } });
  b.add('wall', grid(9, 1, (u, v) => { const t = u * 1.5 % 1; return [-5.4 + u * 10.9, 0.03, 4.5 - v * 4.4 + 0.14 * sin(u * 9) * (v ? 1 : -1), 1.25 + 3.3 * (1 - abs(2 * t - 1)), 2.65 - v * 3.05]; }), EARTH, undefined, undefined, 1, { jitter: 0, uv: true }); // lane, shot from right to left
  for (const [i, z] of [[0, 0.75], [1, 2.25], [2, 3.75]]) { b.at([-5.5, 0, z], Q, () => target(b, i === 1 ? 0.72 : 0.6, i === 1 ? 1.3 : 1.1, 4 - i)); b.wood(0.12, 0.08, 1, [4.4, 0.04, z], undefined, 'second'); }
  const bale = (x, y, z, r) => b.at([x, y, z], r, () => { b.add('detail', box(0.7, 0.72, 1.3), STRAW, [0, 0.36, 0], undefined, 1, { grain: true }); for (const e of [-0.32, 0.32]) b.add('detail', box(0.73, 0.75, 0.06), ROPE, [0, 0.36, e]); }); bale(-6.55, 0, 0.2, -0.05); bale(-6.55, 0, 1.65, 0.05); bale(-6.55, 0, 3.1, 0.1); bale(-6.55, 0.72, 1.1, 0.12);
  b.at([-3.4, 0, 4.9], Q + 0.3, () => { dummy(b, false); b.add('detail', ball(6), ['#e84a3a'], [0, 2.03, 0], undefined, 0.1, { glow: 0.15 }); b.at([0, 2.03, 0.05], 0, () => arrow(b, 0.55)); }); // the apple was hit
  b.at([4.9, 0, 0.1], 0, () => { b.barrel(0.8); for (let i = 0; i < 6; i++) b.at([cos(i) * 0.13, 0.4, sin(i) * 0.13], [-Q + sin(i * 2) * 0.12, cos(i * 3) * 0.12, 0], () => arrow(b, 0.8, i % 2 ? 'accent' : 'second')); });
  b.at([5.9, 0, 2.2], -Q, () => b.bench(1.8)); b.at([5.9, 0.5, 2.7], -1.2, () => b.cat()); b.fence([-2.4, 0, 5.1], [3.4, 0, 5.1], 0.75); b.at([4.2, 0, 5], 0, () => b.pot({ tree: 1.2 }));
  b.good(() => b.garland([2, 3.1, -1.75], [3.85, 6.2, -1.95], 0.7), [3, 3, -3]); b.evil(() => { for (const [x, z] of [[-6.6, 4.7], [-6.8, -1.1]]) b.at([x, 0, z], 0, () => b.spire(4.4, 0.24)); b.at([6.2, 0, 4.7], 0, () => b.thorns(0.6, 1.5)); });
  // To discover
  b.at([2.6, 0.02, 4], -0.4, () => { b.bench(1.7); for (let i = 0; i < 6; i++) b.at([(i - 2.5) * 0.09 - 0.3, 0.52, -0.25], 0.04 * (i - 2), () => arrow(b, 0.62, i % 2 ? 'accent' : 'second')); b.at([0.5, 0.5, 0], 0, () => snack(b)); curls(b, 6, 0.6); strewn(b, 10, 0.7, WHITE, [0.07, 0.03, 0.03]); });
  b.at([0.4, 0.03, 2.2], 1.2, () => { prints(b, 6, ['#a98a5e']); b.at([0.9, 0.05, 1], [0.5, 0.4, 0], () => arrow(b)); b.at([-1.2, 0.05, 0.4], [0.7, 1.4, 0], () => arrow(b, 0.6, 'second')); });
  b.at([5.9, 0.02, 3.3], 0.3, () => { b.barrel(0.9); for (let i = 0; i < 7; i++) b.at([0.12 * sin(i * 2.4), 1.25, 0.12 * cos(i * 2.4)], [Q - 0.1 * sin(i), i, 0], () => arrow(b, 0.62, i % 2 ? 'accent' : 'second')); });
  b.at([-3, 0.03, 4.95], 1.4, () => { hen(b); b.at([-0.7, 0, 0.2], 1, () => hen(b, ['#c4703f'], true)); strewn(b, 16, 1.1, STRAW, [0.1, 0.02, 0.02]); });
  return b.build({ size: [14, 11], door: [-5.7, -1.2], fires: [[6.1, 8.2, -1.5]], spots: [[4.7, 0, 0.75, -Q], [4.7, 0, 2.25, -Q], [4.7, 0, 3.75, -Q], [4.9, 6.5, -2.9, 0]] });
}

/** Catapult without its arm; wheels: which of the four are mounted. */
function chassis(b, wheels = [1, 1, 1, 1], rich = true) {
  for (const s of [-1, 1]) {
    b.wood(0.24, 0.3, 4.5, [s * 0.95, 0.78, 0]); b.at([s * 0.95, 0.9, 0.35], 0, () => { b.wood(0.24, 2.1, 0.3, [0, 1.05, 0], undefined, 'post'); b.beam([0, 1.75, 0], [0, 0, 1.55], 0.16); b.beam([0, 1.75, 0], [0, 0, -1.5], 0.16); });
    if (b.people === 'kambara') b.at([s * 1.1, 2.06, 0.35], s * Q, () => shield(b, 0.5));
    if (rich) b.at([s * 0.95, 0.78, 2.25], 0, () => { b.add('detail', tube([[0, -0.05, -0.1], [0, 0.12, 0.2], [0, 0.45, 0.18], [0, 0.5, -0.02], [0, 0.32, 0]], 0.1, 5), 'accent', undefined, undefined, 1, { evil: (v) => { if (v.y > 0.15) v.y *= 1.7; } }); b.add('detail', ball(5), 'gold', [0, 0.32, 0.02], undefined, 0.1, { glow: 0.3 }); });
  }
  for (const z of [-2.05, -0.9, 1.1, 2.05]) b.wood(1.9, 0.22, 0.24, [0, 0.76, z]); for (const z of [-1.45, 1.45]) b.add('detail', cyl(0.08, 0.08, 3.1, 6), IRON, [0, 0.62, z], [0, 0, Q]);
  let i = 0; for (const s of [-1, 1]) for (const z of [-1.45, 1.45]) if (wheels[i++]) b.at([s * 1.42, 0.62, z], 0, () => wheel(b, 0.61, 0.16));
  b.add('detail', cyl(0.2, 0.2, 1.72, 8), ROPE, [0, 1, 0], [0, 0, Q]); for (const s of [-1, 0.45, -0.45, 1]) b.add('detail', cyl(0.24, 0.24, 0.1, 8), abs(s) === 1 ? 'gold' : ROPE, [s * 0.78, 1, 0], [0, 0, Q]); // twisted ropes that drive the arm
  b.wood(2.25, 0.26, 0.3, [0, 2.92, 0.35], undefined, 'post'); b.add('detail', cyl(0.21, 0.21, 0.9, 8), LEATHER, [0, 2.92, 0.33], [0, 0, Q]); for (const x of [-0.42, 0, 0.42]) b.add('detail', Fine.drum(0.225, 0.225, 0.06, 8, 1, true), ROPE, [x, 2.92, 0.33], [0, 0, Q]);
}
/** Throwing arm from the origin along +y, bowl at the end, open towards +z. */
function arm(b, loaded, l = 2.75) {
  b.add('detail', taper(0.24, l, 0.24, 0.72), 'wood', [0, -0.25, 0], undefined, 1, { grain: true }); for (const y of [0.3, 1.1, 1.9]) b.add('detail', box(0.29 - y * 0.03, 0.12, 0.29 - y * 0.03), y === 1.1 ? 'accent' : ROPE, [0, y, 0]);
  b.at([0, l - 0.05, 0], 0, () => { b.add('detail', Fine.globe(0.42, 9, 4, 0, TAU, 0, Q), 'wood', [0, 0, 0.2], [-Q, 0, 0], [1, 0.75, 1]); b.add('detail', Fine.hoop(0.42, 0.05, 4, 10), 'gold', [0, 0, 0.2]); if (loaded) { b.add('stone', new T.IcosahedronGeometry(0.36, 1), ROCK, [0, 0, 0.3]); b.evil(() => { for (let i = 0; i < 7; i++) { const a = i * 2.4, z = i / 7; b.at([0, 0, 0.3], [z * 1.3 * cos(a), z * 1.3 * sin(a), 0], () => b.add('detail', needle(0.06, 0.35), [PEWTER, RUST], [0, 0, 0.46], [Q, 0, 0])); } }, [0, 0, 0.3]); } });
}
function catapult(people, level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.015 }), loose = level % 2 === 1; chassis(b); b.at([0, 1, 0], [loose ? 0.035 : -1.36, 0, 0], () => arm(b, !loose));
  b.add('detail', cyl(0.12, 0.12, 2.3, 7), 'wood', [0, 1.05, -2.05], [0, 0, Q], 1, { grain: true }); b.add('detail', cyl(0.18, 0.18, loose ? 0.4 : 0.8, 7), ROPE, [0, 1.05, -2.05], [0, 0, Q]); // winch
  for (const s of [-1, 1]) { b.wood(0.16, 0.5, 0.3, [s * 0.95, 1.05, -2.05], undefined, 'post'); b.at([s * 1.2, 1.05, -2.05], [s, 0, 0], () => { for (const q of [0, Q]) b.add('detail', box(0.05, 0.9, 0.06), 'wood', undefined, [q, 0, 0]); }); }
  if (loose) b.rope([0, 1.2, -1.9], [0.3, 0.92, -0.95], 0.1, 0.03); else for (const s of [-1, 1]) b.rope([s * 0.12, 1.2, -2], [s * 0.12, 1.36, -1.6], 0, 0.035);
  b.at([0, 2.82, 0.56], 0, () => b.banner(0.8, 0.9, { rod: false }));
  for (const s of [-1, 1]) { b.add('detail', cyl(0.02, 0.09, 0.4, 5).translate(0, 0.2, 0), 'gold', [s * 0.95, 3.03, 0.35], undefined, 1, { evil: (v) => { v.y *= 2.4; } }); b.at([s * 1.1, 1.5, 0.35], s * Q, () => shield(b, 0.34)); }
  for (const [x, z, r] of [[0.5, -1.25, 0.2], [0.5, 1.45, 0.22], [0.1, 1.55, 0.19]]) b.add('stone', new T.IcosahedronGeometry(r, 1), ROCK, [x, 0.87 + r * 0.7, z]); b.wood(1.7, 0.06, 1.1, [0, 0.86, 1.58], undefined, 'trim'); b.wood(1.7, 0.06, 1, [0, 0.86, -1.45], undefined, 'trim');
  b.evil(() => { for (const x of [-0.6, -0.2, 0.2, 0.6]) b.add('detail', needle(0.07, 0.9), SHINE, [x, 0.85, 2.45], [1.3, 0, 0]); }, [0, 0.76, 2.05]);
  return b.build({ size: [3.5, 5, 3.4], door: [0, -3], spots: [[-1.8, 0, -2.2, 0.9], [1.8, 0, -2.2, -0.9], [2.2, 0, 0.4, -Q]] });
}

/** Great open timber hall, a treadwheel crane and a catapult that is just being built. */
function siegeworks(people, level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.05 }), ash = people === 'ash';
  b.at([-3, 0, -3.6], 0, () => {
    const w = 11.4, d = 6, h = 4.5, f = d / 2 - 0.3; b.add('stone', taper(w + 0.4, 0.22, d + 0.6, 0.99), 'stone'); b.at([0, 0.2, -d / 2 + 0.2], 0, () => b.body(w, h - 0.2, 0.45, { plinth: 0.8, bands: false }));
    for (let i = 0; i < 5; i++) b.at([(i / 4 - 0.5) * (w - 0.4), 0, 0], 0, () => { b.stoneBox(0.7, 0.55, 0.7, [0, 0, f]); b.wood(0.36, h - 0.4, 0.36, [0, h / 2 + 0.2, f], undefined, 'post'); b.wood(0.28, 0.3, d, [0, h - 0.18, 0]); b.beam([0, h - 1.4, f], [0, h - 0.2, f - 1.3], 0.18); for (const s of [-1, 1]) if (i + s >= 0 && i + s < 5) b.beam([0, h - 1.3, f], [s * 1.1, h - 0.15, f], 0.16); });
    b.wood(w + 0.3, 0.32, 0.34, [0, h, f], undefined, 'post'); b.at([0, h + 0.1, 0], 0, () => b.roof(w, d, { h: ash ? 1.7 : d * b.S.pitch * 1.05 })); b.at([-w / 2 + 0.2, h - 1, f + 0.2], 0, () => b.wallLamp()); for (const x of [-1.4, 1.4]) b.at([x, h - 0.1, f + 0.28], 0, () => b.banner(1.4, 1.5));
    b.at([-3.6, 0.2, 0.4], 0.1, () => { b.wood(2.4, 0.12, 1, [0, 0.9, 0], undefined, 'trim'); for (const x of [-1, 1]) for (const z of [-0.35, 0.35]) b.wood(0.12, 0.85, 0.12, [x, 0.43, z]); b.add('detail', grid(4, 1, (u, v) => [-0.7 + u * 1.2, 0.98 + 0.12 * max(0, u - 0.7), 0.35 - v * 0.6]), ['#f3e6c4']); b.at([0.8, 0.96, 0], 0.4, () => b.cat()); }); // bench with plans
    for (const x of [-4.4, -2.5, -0.6]) b.at([x, 1, -d / 2 + 0.8], [0, Q, 0], () => b.at([0, 0, 0], [0, 0, 0.16], () => wheel(b, 0.8, 0.14, 6, 12))); b.at([2.8, 0.2, -0.6], 0, () => logs(b, 4.2, 3, 0.2));
  }, { evil: loom(1.12, 7, 0.03) });
  b.at([5.9, 0, -3], 0, () => { // crane: mast, jib and a wheel in which people walk
    b.wood(4.6, 0.3, 0.4, [0, 0.2, 0]); b.wood(0.4, 0.3, 4.6, [0, 0.22, 0]); b.wood(0.5, 7.4, 0.5, [0, 3.8, 0], undefined, 'post'); for (const [x, z] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) b.beam([x, 0.3, z], [x * 0.09, 4.4, z * 0.09], 0.2);
    b.beam([1.1, 6.35, -1.5], [-2.7, 9.1, 3.7], 0.34); b.beam([0, 4.9, 0], [-1.3, 8, 1.8], 0.2); b.at([-2.55, 9.15, 3.5], -0.63, () => wheel(b, 0.35, 0.16, 4, 10));
    b.at([1.35, 2.05, -0.2], 0, () => { wheel(b, 1.75, 0.95, 8, 18); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; b.wood(0.9, 0.05, 0.12, [0, sin(a) * 1.4, cos(a) * 1.4], [-a, 0, 0], 'trim'); } }); b.wood(0.2, 2, 0.24, [2.15, 1.1, -0.2], undefined, 'post');
    b.rope([-2.55, 9.45, 3.4], [1.2, 2.4, 0], 0, 0.035); b.rope([-2.7, 9.1, 3.75], [-2.7, 4.3, 3.75], 0, 0.045); b.rope([1.05, 6.3, -1.5], [0.2, 0.4, -2.2], 0, 0.035);
    b.at([-2.7, 4.1, 3.75], 0, () => { b.add('detail', Fine.hoop(0.16, 0.04, 4, 8, 4.6), IRON, [0, 0, 0], [0, 0, 0.6]); for (const s of [-1, 1]) b.rope([0, -0.1, 0], [s * 0.7, -0.98, 0], 0, 0.03); b.at([1.1, -1.1, 0], [0, 0, Q + 0.06], () => arm(b, false, 2.6)); });
    b.at([0, 7.5, 0], 0, () => { b.add('detail', cyl(0, 0.45, 0.7, 4), 'roof', [0, 0.3, 0], [0, PI / 4, 0], 1, { evil: (v) => { if (v.y > 0) v.y *= 4; } }); b.wood(0.06, 1.6, 0.06, [0, 1.2, 0]); b.add('detail', grid(4, 1, (u, v) => [u * 1.4, 1.35 + v * 0.6 * (1 - u * 0.7) + u * 0.2, 0.12 * sin(u * 6)]), 'accent'); });
  });
  b.at([1.9, 0, 3], -0.35, () => { // unfinished catapult: one wheel is missing, the arm hangs from the crane
    chassis(b, [1, 1, 0, 1], false); b.at([1, 0, -1.6], 0, () => b.crate(0.6)); b.at([2.3, 0.6, -1.2], [0, 0, -0.2], () => wheel(b, 0.61, 0.16)); b.at([-2.6, 0, 0.3], [0, Q, 0], () => b.at([0, 0, 0], [0.42, 0, 0], () => b.ladder(2.9, 0.5)));
  });
  b.at([-6.2, 0, 4.9], 0.08, () => logs(b, 4, 4, 0.2)); b.at([6.6, 0, 3], 0, () => shot(b, 0.36)); b.at([7.8, 0, 2.2], 0, () => shot(b, 0.3)); b.at([-2.2, 0, 5.2], 0, () => coil(b, 0.42, 4)); b.at([-1.2, 0, 6.1], 0, () => coil(b, 0.32, 2));
  b.at([-4.6, 0, 1.9], -0.25, () => { // sawhorse
    for (const x of [-0.8, 0.8]) for (const s of [-1, 1]) b.beam([x, 0, s * 0.4], [x, 1, -s * 0.15], 0.1); b.wood(3, 0.22, 0.32, [0.2, 0.92, 0], undefined, 'trim');
    b.add('detail', grid(8, 1, (u, v) => [0.9, 0.98 + v * 0.22 + (v ? 0 : 0.05 * (round(u * 8) % 2)), (u - 0.5) * 1.5]), STEEL); for (const s of [-1, 1]) b.wood(0.06, 0.34, 0.1, [0.9, 1.15, s * 0.78]); for (let i = 0; i < 6; i++) b.add('detail', cyl(0, 0.24, 0.14, 6), TIMBER, [0.9 + cos(i) * 0.3, 0.06, sin(i) * 0.4]);
  });
  b.at([-8.3, 0.84, 1.6], [0, 0.35, 0.2], () => wheel(b, 0.84, 0.15, 8)); b.at([4.6, 0, 5.7], 0, () => b.barrel()); b.at([5.4, 0, 5.4], 0.3, () => b.crate(0.8)); b.at([5.4, 0.86, 5.4], 0.2, () => b.pot({ r: 0.2 })); b.at([-1, 0, 0.4], 0, () => paving(b, 10, 1.3));
  b.good(() => b.garland([2.7, 4.6, -0.7], [5.8, 6.2, -2.7], 0.5), [2.7, 4.5, -0.9]); b.evil(() => { b.at([-8.7, 0, 0.3], 0, () => b.spire(7.5, 0.34)); b.at([8.5, 0, 5.8], 0, () => b.spire(4.5, 0.28)); b.at([-8.5, 0, 6.2], 0, () => b.thorns(0.8, 1.9)); });
  // To discover
  b.at([-6.6, 0.02, 3.4], 0.4, () => { curls(b, 10, 0.8, TIMBER); strewn(b, 24, 1.3, TIMBER, [0.11, 0.02, 0.05]); });
  b.at([-0.8, 0.02, 5.2], -0.3, () => { b.wood(1.7, 0.08, 1.1, [0, 0.78, 0]); for (const x of [-0.7, 0.7]) for (const z of [-0.4, 0.4]) b.beam([x * 1.05, 0, z], [x, 0.76, z], 0.08); b.add('detail', grid(3, 1, (u, v) => [(u - 0.5) * 1.05, 0.83 + 0.05 * (2 * u - 1) ** 4, (0.5 - v) * 0.75]), ['#f3e6c4'], [-0.15, 0, 0]); b.at([-0.52, 0.845, 0.2], [-Q, 0, 0], () => tally(b, 9, 0.9)); b.at([0.62, 0.82, -0.2], 0, () => snack(b)); b.at([0.5, 0.82, 0.32], 0.7, () => shot(b, 0.06)); });
  b.at([6.2, 0.02, 4.4], 0.4, () => { b.add('detail', cyl(0.24, 0.19, 0.42, 9), 'wood', [0, 0.21, 0], undefined, 1, { grain: true }); b.add('detail', cyl(0.215, 0.215, 0.02, 9), ['#d8b45a'], [0, 0.41, 0]); b.beam([0.05, 0.36, 0], [0.28, 0.85, 0.1], 0.04, 'trim'); strewn(b, 8, 0.6, ['#d8b45a'], [0.07, 0.01, 0.06]); });
  b.at([2, 0.02, 5.8], 0.3, () => { ruts(b, 2.4, 1.5); prints(b, 5); });
  return b.build({ size: [18, 14], door: [-3, 1], fires: [[-8.5, 3.3, 0]], spots: [[-3.9, 0, 2.9, PI - 0.25], [-6.4, 0.2, -2.3, PI], [7.3, 0.35, -4.4, 0], [3.9, 0, 4.6, -2], [-0.4, 0, 2.4, Q]] });
}

// ---------------------------------------------------------------- camp and flags

/** Cloth over a many-sided plan. rows: [radius, height] from bottom to top; panels alternate in colour; panel `open` has no wall. */
function canvas(b, n, rows, colours, open = -1) {
  const turn = -PI / n;
  for (let i = 0; i < n; i++) for (let j = i === open ? 1 : 0; j < rows.length - 1; j++) b.add('detail', grid(2, 2, (u, v) => { const [r0, y0] = rows[j], [r1, y1] = rows[j + 1], A = i / n * TAU + turn, B = (i + 1) / n * TAU + turn, r = (r0 + (r1 - r0) * v) * (1 - 0.035 * sin(u * PI)), y = y0 + (y1 - y0) * v - (j ? 0.07 * sin(v * PI) : 0); return [(sin(A) * (1 - u) + sin(B) * u) * r, y, (cos(A) * (1 - u) + cos(B) * u) * r]; }), colours[i % colours.length], undefined, undefined, 1, { jitter: 0.03 });
}
const INSIDE = ['#5b4632'];
const TENTS = {
  kambara: (b) => {
    canvas(b, 10, [[1.94, 0], [1.8, 1.9]], ['accent', 'accent', 'second'], 0);
    mouth(b, 10, 1.94, 1.8, 1.9, 'gold');
    canvas(b, 10, [[2.28, 1.78], [2.28, 1.98], [0.47, 2.58], [0.12, 2.96]], ['gold', 'second']);
    b.at([0, 3.74, 0], 0, () => K.seal(b, 0.46));
  },
  /** Round pavilion with stripes. */
  lindra(b) {
    const R = 1.95, y1 = 1.45; canvas(b, 12, [[1.8, 0], [R, y1], [1.05, 2.35], [0.04, 3.45]], ['accent', 'second'], 0); mouth(b, 12, 1.8, R, y1, 'accent');
    for (let i = 0; i < 24; i++) { const P = (q, y) => [sin(q) * (R + 0.04), y1 + y, cos(q) * (R + 0.04)], A = (i - 1) / 24 * TAU; b.add('detail', soup([[P(A, 0.04), P(A + TAU / 48, -0.34), P(A + TAU / 24, 0.04)]]), i % 2 ? 'second' : 'gold', undefined, undefined, 1, { evil: (v) => { if (v.y < y1 - 0.1) v.y -= 0.25; } }); }
    for (let i = 0; i < 6; i++) { const A = (i + 0.5) / 6 * TAU, s = sin(A), c = cos(A); b.rope([s * R, y1, c * R], [s * 2.55, 0.1, c * 2.55], 0, 0.02, undefined, 1); b.wood(0.07, 0.3, 0.07, [s * 2.56, 0.08, c * 2.56], [c * 0.3, 0, -s * 0.3]); }
    pennant(b, 3.45);
  },
  /** Ridge tent between crossed carved poles. */
  fjell(b) {
    const w = 1.65, h = 2.9, d = 1.75, side = (s, z0, z1, o, c, n) => b.add('detail', grid(n, 4, (u, v) => [s * (w * (1 - v) + o), h * v - 0.16 * sin(v * PI), z0 + u * (z1 - z0)]), c, undefined, undefined, 1, { jitter: 0 });
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) side(s, -d + i * 0.5, -d + (i + 1) * 0.5, 0.02, i % 2 ? 'second' : 'accent', 1);
    b.add('detail', soup([[[-w, 0, -d], [w, 0, -d], [0, h, -d]]]), 'second'); b.add('detail', soup([[[-w * 0.92, 0, d - 0.9], [w * 0.92, 0, d - 0.9], [0, h * 0.95, d - 0.9]]]), INSIDE); for (const s of [-1, 1]) b.add('detail', grid(2, 3, (u, v) => [s * (w - u * 0.8) * (1 - v), h * v, d - 0.02 + 0.3 * u * (1 - v)]), 'second');
    for (const z of [-d - 0.06, d + 0.1]) for (const s of [-1, 1]) { b.beam([s * (w + 0.1), 0, z], [-s * 0.42, h + 0.72, z + s * 0.05], 0.13, 'post'); b.add('detail', tube([[-s * 0.4, h + 0.66, z], [-s * 0.62, h + 0.95, z], [-s * 0.5, h + 1.15, z]], 0.07, 4), 'trim', undefined, undefined, 1, { evil: (v) => { v.y += max(0, v.y - h - 0.7) * 0.8; } }); } b.wood(0.14, 0.14, d * 2 + 0.7, [0, h + 0.05, 0], undefined, 'post');
  },
  /** Eight-sided tent with two roofs whose corners curl up. */
  seidin(b) {
    const pink = ['accent', ['#ffe0e8']]; canvas(b, 8, [[1.75, 0], [1.75, 1.5]], ['second'], 0); mouth(b, 8, 1.75, 1.75, 1.5, 'trim'); canvas(b, 8, [[2.35, 1.34], [1.9, 1.46], [0.95, 2.35]], pink); canvas(b, 8, [[0.75, 2.2], [0.75, 2.6]], ['second']); canvas(b, 8, [[1.2, 2.5], [0.85, 2.66], [0.04, 3.5]], pink);
    for (let i = 0; i < 8; i++) { const A = (i - 0.5) / 8 * TAU, s = sin(A), c = cos(A); b.wood(0.1, 1.5, 0.1, [s * 1.77, 0.75, c * 1.77], [0, A, 0], 'post'); for (const [r, y, q] of [[1.9, 1.5, 1], [0.85, 2.68, 0.6]]) b.add('detail', tube([[s * r, y, c * r], [s * (r + 0.42 * q), y - 0.08, c * (r + 0.42 * q)], [s * (r + 0.72 * q), y + 0.18, c * (r + 0.72 * q)]], 0.045, 4), 'gold', undefined, undefined, 1, { evil: (v) => { if (hypot(v.x, v.z) > r + 0.5 * q) v.y += 0.2; } }); }
    pennant(b, 3.5);
  },
  /** High cone of painted hides on nine poles, with feathers. */
  ash(b) {
    const n = 9; canvas(b, n, [[1.95, 0], [1.42, 1.25], [0.85, 2.6], [0.24, 3.8]], ['second', ['#e8d5b0'], 'accent'], 0); mouth(b, n, 1.95, 1.42, 1.25, 'trim');
    for (let i = 0; i < n; i++) { const A = (i - 0.5) / n * TAU, s = sin(A), c = cos(A); b.beam([s * 1.94, 0, c * 1.94], [-s * 0.3, 4.5, -c * 0.3], 0.075); b.add('detail', gem(), i % 2 ? 'trim' : ['#ff7a45'], [-s * 0.31, 4.65, -c * 0.31], undefined, [0.06, 0.26, 0.06], { evil: (v) => { v.y *= 2; } }); if (i) { const B = i / n * TAU; b.add('detail', gem(), i % 2 ? 'trim' : ['#ff7a45'], [sin(B) * 1.26, 1.6, cos(B) * 1.26], [0, B, 0], [0.2, 0.26, 0.05]); } }
    b.add('detail', cyl(0.27, 0.31, 0.16, 9), ROPE, [0, 3.76, 0]);
  },
};
/** Dark inside and two flaps drawn back, in the panel towards +z. */
function mouth(b, n, r0, r1, h, c) {
  const a = PI / n, k = cos(a); b.add('detail', grid(1, 1, (u, v) => [(u - 0.5) * 2.4 * r1 * sin(a), v * h, r1 * k - 0.35]), INSIDE);
  for (const s of [-1, 1]) b.add('detail', grid(3, 3, (u, v) => { const r = r0 + (r1 - r0) * v, W = r * sin(a); return [s * (W + u * 0.34 * (1 - v * 0.7)), v * h, r * k + (0.05 + 0.22 * sin(u * PI * 0.7)) * (1 - v) + 0.03]; }), c);
}
function pennant(b, y) { b.wood(0.07, 1.05, 0.07, [0, y + 0.4, 0], undefined, 'post'); b.add('detail', ball(6), 'gold', [0, y + 0.02, 0], undefined, 0.12); b.add('detail', grid(4, 1, (u, v) => [u, y + 0.42 + v * 0.42 * (1 - u * 0.75) + u * 0.12, 0.09 * sin(u * 6)]), 'accent', undefined, undefined, 1, { evil: (v) => { v.x *= 1.4; } }); }

function tent(people, level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0.03 });
  b.at([-0.6, 0, -0.65], 0.32, () => { TENTS[people](b); b.add('detail', cyl(0.17, 0.17, 0.9, 7), 'accent', [0.1, 0.17, 2.1], [0, 0.2, Q]); for (const x of [-0.25, 0.4]) b.add('detail', Fine.drum(0.18, 0.18, 0.06, 7, 1, true), LEATHER, [x, 0.17, 2.1 - x * 0.15], [0, 0.2, Q]); }, { evil: (v) => { if (v.y > 1.4) v.y += (v.y - 1.4) * 0.6; } });
  b.at([1.75, 0, 1.6], 0, () => { campfire(b, 0.5); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; b.beam([cos(a) * 0.72, 0, sin(a) * 0.72], [-cos(a) * 0.05, 1.5, -sin(a) * 0.05], 0.05); } b.rope([0, 1.42, 0], [0, 0.95, 0], 0, 0.015); b.add('detail', Fine.globe(0.24, 8, 4, 0, TAU, 1, 2.14), IRON, [0, 0.82, 0]); b.add('detail', Fine.disc(0.2, 8), ['#e8a94a'], [0, 0.92, 0], [-Q, 0, 0], 1, { glow: 0.25 }); });
  b.at([1.7, 0, 2.65], 0, () => { b.add('detail', cyl(0.2, 0.2, 1.5, 7), 'wood', [0, 0.2, 0], [0, 0, Q], 1, { grain: true }); for (const s of [-1, 1]) b.add('detail', Fine.disc(0.17, 7), TIMBER, [s * 0.76, 0.2, 0], [0, s * Q, 0]); }); b.add('detail', cyl(0.24, 0.27, 0.42, 8), 'wood', [2.75, 0.21, 1.4], undefined, 1, { grain: true });
  b.at([2.2, 0, -1.2], -0.5, () => { for (let i = 0; i < 4; i++) { const a = i * Q + 0.5, c = cos(a), s = sin(a); b.beam([c * 0.4, 0, s * 0.4], [-c * 0.1, 2.05, -s * 0.1], 0.045); b.add('detail', gem(), STEEL, [-c * 0.11, 2.15, -s * 0.11], undefined, [0.05, 0.17, 0.05], { evil: (v) => { v.y *= 1.5; } }); } for (const a of [0.2, 2.2]) b.at([sin(a) * 0.46, 0.42, cos(a) * 0.46], a, () => b.at([0, 0, 0], [-0.2, 0, 0], () => shield(b, 0.38))); });
  b.at([-1.9, 0, 2.35], 0, () => { for (const x of [-0.6, 0.6]) b.beam([x, 0, 0], [x, 0.95, 0], 0.06); b.rope([-0.6, 0.9, 0], [0.6, 0.9, 0], 0.08, 0.015); for (const x of [-0.3, -0.1, 0.24]) { b.add('detail', taper(0.13, 0.28, 0.13, 1.1), LEATHER, [x, 0.56, 0]); b.add('detail', box(0.13, 0.09, 0.26), LEATHER, [x, 0.54, 0.07]); } }); // boots drying, one is missing
  b.at([-2.6, 0, 1.4], 0, () => b.barrel(0.75)); b.at([2.6, 0, 0.1], 0.3, () => b.crate(0.5)); b.at([1.25, 0.4, 2.65], 0.9 + PI, () => b.cat());
  b.evil(() => { b.at([-2.7, 0, -2.5], 0, () => b.spire(3.4, 0.2)); b.at([2.6, 0, -2.5], 0, () => b.thorns(0.5, 1.3)); });
  // To discover
  b.at([-1.9, 0.02, 2.5], 0.6, () => { openSack(b, 0.85, ['#d99a4a']); b.at([0.55, 0, 0.15], 0, () => snack(b)); b.at([0.35, 0, 0.6], 1, () => mouse(b)); strewn(b, 8, 0.6, STRAW, [0.03, 0.02, 0.02]); });
  b.at([0.1, 0.02, 1.75], 0.1, () => { prints(b, 4);  });
  b.at([-2.7, 0.02, 0.2], 0.8, () => { b.at([0, 0, 0], 0, () => helmet(b, 1)); });
  return b.build({ size: [6, 6], door: [0, 1.6], fires: [[1.75, 0.35, 1.6]], spots: [[1.7, 0.4, 2.65, PI], [2.75, 0.42, 1.4, -Q], [0.6, 0, 1.6, Q]] });
}

/** Heap of stones that holds a pole. */
function heap(b, r = 0.45) { for (let i = 0; i < 9; i++) { const a = i * 2.4, q = i < 6 ? r : r * 0.45; b.add('stone', pebble(r * 0.46), ROCK, [cos(a) * q, i < 6 ? r * 0.16 : r * 0.55, sin(a) * q], [i, i * 2, 0], [1, 0.75, 1], { jitter: 0.18 }); } }
/** Standard of a platoon: 0 swords on a gonfalon, 1 archers on a long pennon, 2 siege on a broad cloth with a wheel. */
function banner(people, level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0 }), k = level % 3, W = [0.5, 0.44, 0.68][k], H = [1.95, 2.35, 1.35][k], long = (v) => { v.y *= 1.22; }, tail = [(x, v) => [1, v * 0.42 * abs(x)], (x, v) => [1 - 0.93 * max(0, v - 0.25) / 0.75, 0], (x, v) => [1, v * 0.24 * (1 - abs(sin(x * PI * 1.5)))]][k];
  heap(b, 0.3); b.add('detail', cyl(0.045, 0.055, 3.85, 6), 'wood', [0, 1.92, 0], undefined, 1, { grain: true }); for (const y of [1.1, 1.3]) b.add('detail', cyl(0.065, 0.065, 0.08, 6), 'gold', [0, y, 0]);
  b.at([0, 3.62, 0.15], 0, () => {
    b.add('detail', cyl(0.035, 0.035, W * 2 + 0.3, 6), 'gold', [0, 0, 0], [0, 0, Q]); b.beam([0, 0, -0.15], [0, 0, 0], 0.07, 'gold');
    for (const s of [-1, 1]) { b.add('detail', gem(), 'gold', [s * (W + 0.2), 0, 0], undefined, [0.12, 0.07, 0.07]); b.rope([s * (W + 0.05), 0, 0], [0, 0.22, -0.08], 0, 0.014, undefined, 1); b.rope([s * (W + 0.1), 0, 0], [s * (W + 0.1), -0.55, 0], 0, 0.014, undefined, 1); b.add('detail', cyl(0.02, 0.06, 0.2, 5), 'gold', [s * (W + 0.1), -0.62, 0]); }
    // Cloth with its stripes a little in front of it, both on the front and on the back
    for (const s of [1, -1]) {
      const lay = (f, c, z) => b.add('detail', grid(6, 8, (u, v) => { const [x, y] = f(u, v), t = tail(x / W, y / H); return [x * t[0], -y - t[1], 0.06 * sin(y * 3.2 + x / W * 1.5) * min(1, y) + s * z]; }, s > 0), c, undefined, undefined, 1, { evil: long, jitter: 0 });
      lay((u, v) => [(u - 0.5) * 2 * W, v * H], 'accent', 0.004); for (const e of [-1, 1]) lay((u, v) => [e * W * 0.86 + (u - 0.5) * W * 0.12, v * H], 'gold', 0.016); lay((u, v) => [(u - 0.5) * 2 * W, 0.05 + v * 0.1], 'second', 0.02); lay((u, v) => [(u - 0.5) * 2 * W, H - 0.14 + v * 0.14], 'gold', 0.02);
    }
    for (const a of [0, PI]) b.at([0, [-0.8, -0.72, -0.7][k], a ? -0.09 : 0.09], a, () => {
      if (k === 0) { for (const s of [-1, 1]) b.at([s * 0.29, -0.4, s * 0.012], [0, 0, s * 0.62], () => sword(b, 0.86), { s: [1.25, 1.05, 0.5] }); b.add('detail', gem(), 'second', [0, 0.42, 0], undefined, [0.09, 0.09, 0.03]); }
      if (k === 1) { b.at([-0.02, 0, 0], 0, () => bow(b, 0.95), { s: [1.2, 1, 1] }); b.at([0.3, 0, 0.02], -Q, () => arrow(b, 0.6, 'second'), { s: [1.4, 1.4, 1] }); b.add('detail', cyl(0, 0.08, 0.18, 4), STEEL, [0.34, 0, 0.02], [0, 0, -Q], [1, 1, 0.5]); }
      if (k === 2) b.at([0, 0, 0], Q, () => wheel(b, 0.4, 0.05, 8, 14));
    });
  });
  b.at([0, 3.86, 0], 0, () => { // the head of the pole differs too
    if (people === 'kambara') return b.at([0, 0.47, 0], 0, () => K.seal(b, 0.28));
    if (k === 0) { b.add('detail', gem(), STEEL, [0, 0.32, 0], undefined, [0.11, 0.28, 0.05], { evil: (v) => { v.y *= 1.5; } }); b.add('detail', ball(6), 'gold', [0, 0.02, 0], undefined, 0.09); }
    if (k === 1) { for (const s of [-1, 1]) b.add('detail', grid(3, 3, (u, v) => [s * (0.03 + u * 0.32 * sin((0.2 + 0.8 * v) * 2.6)), v * 0.5 - u * 0.12, 0]), 'second', undefined, undefined, 1, { evil: (v) => { v.y *= 1.4; } }); b.add('detail', gem(), 'gold', [0, 0.24, 0], undefined, [0.06, 0.3, 0.06]); }
    if (k === 2) { b.add('stone', new T.IcosahedronGeometry(0.19, 1), ROCK, [0, 0.2, 0]); b.add('detail', cyl(0.13, 0.05, 0.12, 6), 'gold', [0, 0, 0]); b.evil(() => { for (let i = 0; i < 6; i++) b.at([0, 0.2, 0], i * TAU / 6, () => b.add('detail', needle(0.04, 0.22), SHINE, [0, 0, 0.26], [Q, 0, 0])); }, [0, 0.2, 0]); }
  });
  // To discover
 b.at([0.35, 0, 0.42], 0.5, () => { coins(b, 4); b.at([-0.13, 0, 0.1], 0, () => coins(b, 2)); }); b.at([-0.45, 0, 0.45], 0.8, () => helmet(b, 1)); thorns(b, 6, 0.9);
  return b.build({ size: [1.6, 0.8], door: [0, 0.8], spots: [[0.5, 0, 0, 0]] });
}
/** Tall flag that waves over a town while it is being won over, with the small things of the people who wait below it. */
function capturedFlag(people, level, rnd) {
  const b = new Builder(people, rnd, { wobble: 0 }), H = 8.4, L = 3.7, h = 2.2, y0 = H - 2.55; heap(b, 0.62);
  b.add('detail', cyl(0.07, 0.11, H, 8), 'wood', [0, H / 2, 0], undefined, 1, { grain: true }); for (let i = 0; i < 9; i++) b.add('detail', Fine.drum(0.115, 0.118, 0.16, 8, 1, true), i % 2 ? 'second' : 'accent', [0, 0.9 + i * 0.16, 0]);
  const P = (u, v, o = 0) => { const cut = u > 0.72 ? (u - 0.72) / 0.28 * (0.5 - abs(v - 0.5)) * 1.7 : 0; return [0.08 + u * L - cut, y0 + v * h * (1 - 0.12 * u) + 0.1 * u + 0.12 * sin(u * 5 + 0.6) * u, 0.32 * sin(u * 6.5) * min(1, u * 1.8) + 0.08 * sin(v * 3 + u * 4) + o]; }, evil = (v) => { const t = max(0, v.x / L); v.x *= 1 + 0.25 * t; v.y -= 0.45 * t * t; };
  const strip = (v0, v1, c, o) => b.add('detail', grid(14, 2, (u, v) => P(u, v0 + v * (v1 - v0), o)), c, undefined, undefined, 1, { evil, jitter: 0 });
  strip(0, 0.2, 'second', 0); strip(0.2, 0.5, 'accent', 0); strip(0.5, 0.8, 'accent', 0); strip(0.8, 1, 'second', 0);
  for (const s of [1, -1]) { // golden seams and a sun
    strip(0.18, 0.22, 'gold', s * 0.015); strip(0.78, 0.82, 'gold', s * 0.015); const on = (a, r) => P(0.36 + cos(a) * r / L, 0.5 + sin(a) * r / h, s * 0.03);
    b.add('detail', grid(16, 1, (u, v) => on(u * TAU, v ? 0.3 : 0.001)), 'gold', undefined, undefined, 1, { evil, glow: 0.35, jitter: 0 }); b.add('detail', soup([...Array(12)].map((_, i) => { const a = i / 12 * TAU; return [on(a - 0.13, 0.34), on(a + 0.13, 0.34), on(a, i % 3 ? 0.46 : 0.6)]; })), 'gold', undefined, undefined, 1, { evil, glow: 0.35 });
  }
  if (people === 'kambara') b.at([0, H + 1.28, 0], 0, () => K.seal(b, 0.68));
  for (const y of [y0 + 0.05, y0 + h - 0.05]) b.add('detail', Fine.hoop(0.12, 0.03, 4, 8), 'gold', [0, y, 0], [Q, 0, 0]); b.add('detail', ball(8), 'gold', [0, H + 0.12, 0], undefined, 0.22, { glow: 0.3 }); b.add('detail', cyl(0, 0.09, 0.6, 5).translate(0, 0.3, 0), 'gold', [0, H + 0.25, 0], undefined, 1, { evil: (v) => { v.y *= 2.6; } });
  for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5, q = [sin(a) * 2, 0.15, cos(a) * 2]; b.rope([0, 4.9, 0], q, 0.12, 0.022); b.wood(0.1, 0.45, 0.1, [q[0], 0.12, q[2]], [cos(a) * 0.4, 0, -sin(a) * 0.4]); }
  b.good(() => { for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; b.garland([0, 4.7, 0], [sin(a) * 1.7, 0.75, cos(a) * 1.7], 0.18); } }, [0, 4.8, 0]); b.evil(() => { for (let i = 0; i < 5; i++) { const a = i * 1.26; b.at([sin(a) * 0.95, 0, cos(a) * 0.95], [cos(a) * 0.25, 0, -sin(a) * 0.25], () => b.spire(1.5, 0.14)); } });
  b.at([1.15, 0, 0.75], 0.5, () => { b.add('detail', cyl(0.3, 0.3, 0.4, 10), 'accent', [0, 0.22, 0]); for (const y of [0.05, 0.4]) b.add('detail', cyl(0.325, 0.325, 0.07, 10), 'gold', [0, y, 0]); b.add('detail', Fine.disc(0.28, 10), WHITE, [0, 0.45, 0], [-Q, 0, 0]); for (const s of [-1, 1]) b.beam([s * 0.15, 0.48, -0.2], [s * 0.02, 0.5, 0.22], 0.03); }); // drum
  b.at([-1, 0, 0.8], 0, () => { const c = ['#ff8a70']; b.add('detail', ball(7), c, [0, 0.22, 0], undefined, [0.3, 0.24, 0.27]); for (const s of [-1, 1]) b.add('detail', cyl(0.08, 0.02, 0.24, 4), c, [s * 0.1, 0.52, 0], [0, 0, -s * 0.6]); }); // bundle
  // To discover
 b.at([1.25, 0, 0.75], -0.5, () => chest(b, 0.6, (cw, d) => treasure(b, cw, d))); b.at([-0.2, 0, 1.3], 0.4, () => helmet(b, 1)); b.at([-0.9, 0, 0.9], 0.2, () => prints(b, 4));
  return b.build({ size: [4, 4], door: [0, 2], spots: [[-0.9, 0, 1.7, PI + 0.4], [1, 0, 1.7, PI - 0.4], [0, 0, 2.1, PI]] });
}

export const TYPES = {
  armoury, archery, siegeworks, wall: curtain(false), wall_strong: curtain(true), wall_corner: corner, gate, gatehouse, tent, catapult, banner, captured_flag: capturedFlag,
};
