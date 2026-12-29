// What the last two lands of the homecoming need (docs/kampagne/heimkehr/v2, lands 7 and 8): the boat that takes people away, two chests of ore, the
// cart of the ore master, a shed for nets, the headland that falls into the channel.

import { ball, cos, CREAM, DARK, GLAZE, GOLD, IRON, lathe, limb, make, PALE, PI, RED, ROPE, sin, slab, taper, WOOD } from './kit.js';
import { hull } from './hull.js';

/** Open boat, 5.8 m, with four benches where the people of systems/trifles.js sit (TRIFLES.boat.seats), two oars inside, a white cloth at the stern */
export const relic_evac = () => make(560, { k: 0.8 }, (b) => b.at([0, 0.24, 0], 0, () => {
  hull(b, { L: 5.8, W: 1.25, D: 0.26, F: 0.52, bow: 0.5, stern: 0.3, nz: 9, paint: ['#f1e6cf'], evil: () => {} });
  for (const [z, w] of [[-1.55, 1.9], [-0.6, 2.2], [0.25, 2.2], [1.0, 2.0]]) b.wood(w, 0.07, 0.36, [0, 0.34, z], undefined, PALE);
  for (const s of [-1, 1]) { b.pole([s * 0.95, 0.42, -2.0], [s * 0.86, 0.5, 1.9], 0.035, PALE, { n: 4 }); b.wood(0.05, 0.22, 0.6, [s * 0.95, 0.42, -2.1], undefined, PALE); }
  b.pole([0, 0.3, -2.55], [0.05, 1.9, -2.7], 0.035, WOOD, { n: 4 }); b.add('detail', slab([[0, 0], [0.62, -0.06], [0.58, -0.42], [0, -0.4]], 0.02), CREAM, [0.05, 1.85, -2.7], [0, PI / 2, 0.05]);
  b.add('detail', limb([[0, 0.6, 2.75], [0.12, 0.7, 2.2], [-0.1, 0.42, 1.8]], 0.03, 6, 3), ROPE);
}));

/** A chest of ore, 1.2 m wide: dark boards, iron bands, rope handles. sealed: red wax on a ribbon across the lid */
function trunk(b, sealed) {
  const W = 1.2, D = 0.76, H = 0.62;
  b.wood(W, H, D, [0, H / 2 + 0.06, 0], undefined, DARK); b.wood(W + 0.08, 0.12, D + 0.08, [0, H + 0.12, 0], undefined, WOOD);
  for (const x of [-0.42, 0.42]) { b.wood(0.1, H + 0.02, D + 0.05, [x, H / 2 + 0.06, 0], undefined, IRON); b.wood(0.1, 0.05, D + 0.13, [x, H + 0.19, 0], undefined, IRON); for (const z of [-0.3, 0.3]) b.wood(0.16, 0.08, 0.1, [x, 0.04, z], undefined, DARK); }
  for (const s of [-1, 1]) b.add('detail', limb([[s * 0.61, 0.5, -0.2], [s * 0.74, 0.36, -0.1], [s * 0.74, 0.36, 0.1], [s * 0.61, 0.5, 0.2]], 0.028, 6, 4), ROPE);
  if (!sealed) return;
  b.wood(0.16, 0.02, D + 0.12, [0, H + 0.2, 0], undefined, CREAM); b.wood(0.16, 0.44, 0.02, [0, H - 0.08, D / 2 + 0.05], undefined, CREAM);
  b.add('shine', lathe([[0, 0.05], [0.1, 0.05], [0.16, 0.02], [0.17, -0.01]], 9), RED, [0, H + 0.02, D / 2 + 0.07], [PI / 2, 0, 0], 1, { glow: 0.12 });
}
export const relic_chest = () => make(561, { k: 0.8 }, (b) => trunk(b, true));
/** Two-wheeled cart, handles towards +z. 0 with the second chest, 1 empty */
export const relic_handcart = (variant = 0) => make(562 + variant, { k: 0.8 }, (b) => {
  for (const s of [-1, 1]) b.at([s * 0.82, 0.46, -0.1], 0, () => {
    b.add('detail', lathe([[0.4, -0.05], [0.47, -0.05], [0.47, 0.05], [0.4, 0.05], [0.4, -0.05]], 14), WOOD, undefined, [0, 0, PI / 2]);
    for (let i = 0; i < 3; i++) b.pole([0, 0.42 * cos(i * PI / 3), 0.42 * sin(i * PI / 3)], [0, -0.42 * cos(i * PI / 3), -0.42 * sin(i * PI / 3)], 0.03, PALE, { n: 4 });
  });
  b.pole([-0.86, 0.46, -0.1], [0.86, 0.46, -0.1], 0.04, IRON, { n: 5 }); b.wood(1.35, 0.08, 1.5, [0, 0.62, -0.05]);
  for (const s of [-1, 1]) { b.wood(0.06, 0.16, 1.5, [s * 0.66, 0.73, -0.05], undefined, PALE); b.pole([s * 0.5, 0.62, 0.6], [s * 0.36, 0.72, 1.85], 0.04, WOOD, { n: 4 }); }
  b.pole([-0.4, 0.72, 1.8], [0.4, 0.72, 1.8], 0.03, WOOD, { n: 4 }); b.pole([0.3, 0.6, 0.66], [0.3, 0, 0.72], 0.035, WOOD, { n: 4 });
  if (!variant) b.at([0, 0.66, -0.1], 0, () => trunk(b, false));
});
/** Shed of the fishermen, 4 m: boards, a roof of planks, a net on the wall, a lamp that burns at the door (+z) */
export const boatshed = () => make(564, { k: 0.9 }, (b) => {
  b.wood(4, 2.1, 3, [0, 1.05, 0], undefined, DARK, { hide: '-y' }); for (let i = 0; i < 5; i++) b.wood(0.07, 2.1, 0.05, [-1.75 + i * 0.5, 1.05, 1.52], undefined, i % 2 ? WOOD : PALE);
  for (const s of [-1, 1]) b.wood(4.5, 0.12, 2.05, [0, 2.55, s * 0.85], [s * 0.5, 0, 0], PALE); b.wood(4.6, 0.12, 0.22, [0, 3.03, 0], undefined, WOOD);
  for (const x of [-1.95, 1.95]) b.add('detail', slab([[-1.5, 0], [1.5, 0], [0, 0.9]], 0.1), DARK, [x, 2.08, 0], [0, PI / 2, 0]);
  b.wood(1.0, 1.75, 0.06, [0.85, 0.88, 1.56], undefined, ['#51392a']); b.wood(1.16, 0.1, 0.1, [0.85, 1.8, 1.58], undefined, PALE);
  for (let i = 0; i < 5; i++) { b.add('detail', limb([[-1.8 + i * 0.36, 1.9, 1.62], [-1.7 + i * 0.36, 1.2, 1.72], [-1.75 + i * 0.36, 0.6, 1.66]], 0.014, 5, 3), ROPE); b.add('detail', limb([[-1.85, 1.75 - i * 0.26, 1.64], [-1.0, 1.6 - i * 0.26, 1.72], [-0.25, 1.75 - i * 0.26, 1.64]], 0.014, 5, 3), ROPE); }
  b.at([1.6, 1.72, 1.62], 0, () => b.lantern(0.7));
});
/** Buoy of the channel, 1.6 m above the water: a red and white barrel with a cage and a bell */
export const buoy = () => make(565, { k: 0.8 }, (b) => {
  b.add('detail', lathe([[0, -0.35], [0.5, -0.3], [0.6, 0], [0.5, 0.36], [0.2, 0.44]], 11), RED, undefined, undefined, 1, { tone: (v) => (v.y > 0.02 && v.y < 0.2 ? 1.5 : 1) });
  for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; b.pole([0.34 * sin(a), 0.4, 0.34 * cos(a)], [0.05 * sin(a), 1.5, 0.05 * cos(a)], 0.03, CREAM, { n: 4 }); }
  b.add('shine', lathe([[0.2, 0], [0.13, 0.1], [0.1, 0.24], [0, 0.28]], 8), GOLD, [0, 0.95, 0]); b.add('detail', ball(6, 4), RED, [0, 1.55, 0], undefined, 0.09);
});
/** The headland beside the channel, 11 m: 0 what falls, 1 the foot that stays, 2 boulders that lie in the water afterwards */
export const headland = (variant = 0) => make(566 + variant, { k: 1, wobble: 0.05 }, (b) => {
  const R = ['#5a5355'], T = ['#6d6462'];
  if (variant === 0) { b.rock([0, 3.4, 0], [3.4, 3.9, 2.9], 3, R, 1); b.rock([1.9, 1.6, 1.0], [2.4, 2.6, 2.2], 5, T, 2); b.rock([-1.8, 1.7, -0.6], [2.3, 2.7, 2.3], 7, R, 3); b.rock([0.2, 6.6, -0.3], [1.9, 1.5, 1.7], 9, T, 4); }
  if (variant === 1) { b.rock([-2.6, 0.2, 0], [4.2, 3.0, 3.8], 4, R, 5); b.rock([1.6, -0.6, 0.6], [3.6, 2.0, 3.2], 6, T, 6); }
  if (variant === 2) for (const [x, y, z, s, n] of [[0, 0, 0, 2.3, 1], [3.6, -0.3, 1.2, 1.9, 2], [-3.2, -0.2, 1.6, 1.8, 3], [1.4, 0, 3.4, 1.6, 4], [6.4, -0.4, 0.2, 1.7, 5], [-1.2, 1.4, 1.4, 1.3, 6]]) b.rock([x, y, z], [s, s * 0.8, s * 0.92], n, n % 2 ? R : T, n);
});
/** One long strip of tomato peel, held up: it hangs from y = 0 and curls */
export const peel = () => make(569, { fin: GLAZE, k: 0.4 }, (b) => b.add('shine', limb([...Array(14)].map((_, i) => [sin(i * 0.95) * 0.055, -i * 0.045, cos(i * 0.95) * 0.055]), 0.022, 40, 4, 0.3), RED, undefined, undefined, 1, { glow: 0.12 }));

// ---------------------------------------------------------------- Lindra

const GREY = ['#8f897d', '#4c4a52'], PALEROCK = ['#a9a294', '#5a5860'];
/** The rock beside the mole with the only way up into the mountain: door frame 3 m wide and 4 m high, opening towards +z, behind it steps go up */
export const rockdoor = () => make(570, { k: 1 }, (b) => {
  for (const [x, y, z, w, h, d, i] of [[-4.2, 2.2, -1.2, 2.9, 3.4, 2.9, 1], [4.0, 2.0, -1.4, 2.8, 3.2, 2.8, 2], [-2.7, 5.2, -1.8, 2.8, 2.4, 2.4, 3], [2.4, 5.6, -1.9, 3.0, 2.6, 2.5, 4], [0, 7.4, -2.6, 2.6, 2.2, 2.2, 5], [-5.6, 0.5, 0.8, 2.0, 1.6, 1.9, 6], [5.5, 0.4, 0.7, 1.9, 1.5, 1.8, 7], [0, 3.2, -4.2, 3.6, 4.4, 1.6, 8]]) b.rock([x, y, z], [w, h, d], i + 40, i % 2 ? GREY : PALEROCK, i);
  // Frame of old masonry
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.add('stone', taper(0.62 + 0.12 * (i % 2), 0.8, 0.9, 0.96), PALEROCK, [s * 1.78, i * 0.81, 0.62]);
  for (let i = 0; i < 5; i++) b.add('stone', taper(0.86, 0.72, 0.95, i === 2 ? 0.8 : 0.92), i === 2 ? ['#c9bfa8', '#6b6670'] : PALEROCK, [-1.72 + i * 0.86, 4.02, 0.62]);
  b.wood(3.0, 4.0, 0.1, [0, 2.0, -0.55], undefined, ['#17110d'], { hide: '-z' });
  for (let i = 0; i < 5; i++) b.add('stone', taper(2.9, 0.32, 0.5, 1), GREY, [0, i * 0.3 - 0.1, 0.35 - i * 0.2]);
});
/** One leaf of the door, 1.5 m, hinge at x = 0, leaf towards +x */
export const doorleaf = () => make(571, { k: 0.9 }, (b) => {
  b.wood(1.48, 3.9, 0.16, [0.74, 1.98, 0], undefined, DARK); for (let i = 0; i < 4; i++) b.wood(0.32, 3.86, 0.05, [0.2 + i * 0.36, 1.98, 0.1], undefined, i % 2 ? WOOD : DARK);
  for (const y of [0.5, 3.5]) b.wood(1.46, 0.2, 0.08, [0.73, y, 0.13], undefined, IRON);
});
/** A bolt, 3.9 m, lies across both leaves; its middle on the origin */
export const bolt = () => make(572, { k: 0.8 }, (b) => {
  b.add('shine', taper(3.9, 0.3, 0.26, 0.94), ['#5d5a5c', '#35343c'], [0, -0.15, 0]); for (const x of [-1.6, -0.55, 0.55, 1.6]) b.add('shine', ball(6, 4), ['#8b8582'], [x, 0, 0.14], undefined, 0.07);
});
/** Glowing signs of the three towns, 0.8 m: 0 the gate, 1 a leaf for Ashground, 2 a flame for Highforge */
export const townsign = (variant = 0) => make(573 + variant, { k: 0.5 }, (b) => {
  const hot = ['#ffb347', '#ff7a4a'], o = { glow: 1.1 }, S = (pts, d = 0.05) => b.add('shine', slab(pts, d), hot, undefined, undefined, 1, o);
  if (variant === 0) S([[-0.4, 0], [-0.4, 0.5], [-0.28, 0.72], [0, 0.82], [0.28, 0.72], [0.4, 0.5], [0.4, 0], [0.2, 0], [0.2, 0.42], [0, 0.58], [-0.2, 0.42], [-0.2, 0]]);
  if (variant === 1) S([[0, 0], [0.3, 0.2], [0.36, 0.5], [0.05, 0.84], [-0.24, 0.56], [-0.26, 0.24], [-0.05, 0.12]]);
  if (variant === 2) S([[-0.2, 0], [0.2, 0], [0.34, 0.26], [0.22, 0.5], [0.16, 0.36], [0.06, 0.86], [-0.16, 0.5], [-0.24, 0.62], [-0.34, 0.26]]);
});
/** Supports to both sides of the keystone. 0 old ones, broken off, each with an empty notch; 1 built up again, a beam between them */
export const supports = (variant = 0) => make(576 + variant, { k: 1 }, (b) => {
  const C = variant ? ['#d2c8b2'] : ['#8e887b'];
  for (const s of [-1, 1]) b.at([s * 2.75, 0, 1.35], [0, -s * 0.12, 0], () => {
    const n = variant ? 5 : s < 0 ? 4 : 3;
    for (let i = 0; i < n; i++) for (const q of [-1, 1]) b.add('stone', taper(0.62, 0.42, 0.78, 0.95), i % 2 ? C : PALEROCK, [q * 0.32 + (i % 2) * 0.05, i * 0.43, (i % 2) * 0.04]);
    if (!variant) { b.rock([s * 0.3, n * 0.43 + 0.08, 0], [0.34, 0.2, 0.36], 60 + s, GREY, 0.5); for (let i = 0; i < 4; i++) b.rock([s * (0.7 + 0.25 * i), 0.1, 0.5 - i * 0.3], [0.22, 0.16, 0.2], 62 + i, C, i); b.wood(0.3, 0.26, 0.06, [-s * 0.3, 1.12, 0.42], undefined, ['#2a241f']); }
  });
  if (variant) { b.wood(5.6, 0.36, 0.4, [0, 1.9, 1.3], undefined, PALE); for (const s of [-1, 1]) b.wood(0.5, 0.18, 0.44, [s * 1.9, 2.16, 1.3], [0, 0, s * 0.1], WOOD); }
});
/** Oda's horn from the pass, 1.1 m, its mouth towards +z */
export const horn = () => make(578, { fin: GLAZE, k: 0.6 }, (b) => {
  b.add('shine', limb([[0, 0.42, -0.5], [0, 0.2, -0.3], [0, 0.12, 0], [0, 0.2, 0.35], [0, 0.42, 0.62]], [0.03, 0.06, 0.09, 0.14, 0.2], 14, 9), ['#d9c39a']);
  for (const [z, y, r] of [[-0.3, 0.2, 0.08], [0.32, 0.19, 0.155]]) b.add('shine', limb([[0, y - 0.004, z - 0.02], [0, y + 0.01, z + 0.03]], r, 2, 9), GOLD);
});
/** Wooden tablet with somebody's request, 0.4 m */
const slate = (b, p, r, k = 0) => b.at(p, r, () => { b.wood(0.42, 0.05, 0.3, [0, 0, 0], undefined, k % 2 ? PALE : ['#c99a62']); for (let i = 0; i < 3; i++) b.wood(0.3 - 0.06 * ((i + k) % 3), 0.012, 0.022, [-0.02, 0.03, -0.08 + i * 0.075], undefined, ['#4a3222']); });
export const tablet = () => make(579, { k: 0.6 }, (b) => slate(b, [0, 0, 0], [PI / 2 - 0.25, 0, 0]));
/** The bench of the scribe, 2.9 m along x: he sits at −1.3, beside him the tablets, at the origin there is room for something */
export const relic_desk = () => make(580, { k: 0.8 }, (b) => {
  b.wood(2.9, 0.09, 0.62, [-0.75, 0.42, 0], undefined, PALE); for (const x of [-2.0, 0.5]) for (const z of [-0.2, 0.2]) b.wood(0.1, 0.4, 0.1, [x, 0.2, z], undefined, WOOD);
  for (let i = 0; i < 9; i++) slate(b, [-2.35 + 0.03 * sin(i * 3), 0.03 + i * 0.055, 0.62 + 0.02 * cos(i * 5)], [0, 0.2 * sin(i * 2), 0], i);
  for (let i = 0; i < 4; i++) slate(b, [-0.62 + 0.02 * i, 0.5 + i * 0.055, 0.02], [0, 0.3 * cos(i * 2), 0], i + 1);
  b.at([-1.98, 0.47, 0.05], 0, () => { b.add('shine', lathe([[0, 0], [0.07, 0], [0.08, 0.1], [0.05, 0.13]], 8), ['#2d3a55']); b.pole([0, 0.08, 0], [0.1, 0.36, -0.03], 0.012, CREAM, { n: 3 }); });
});
/** A trader's casket, 0.7 m. 0 shut, 1 open, coins inside */
export const relic_casket = (variant = 0) => make(581 + variant, { k: 0.8 }, (b) => {
  b.wood(0.72, 0.36, 0.46, [0, 0.2, 0], undefined, ['#7d3327']); for (const x of [-0.26, 0.26]) b.wood(0.07, 0.38, 0.49, [x, 0.2, 0], undefined, GOLD); b.wood(0.76, 0.05, 0.5, [0, 0.03, 0], undefined, DARK);
  b.at([0, 0.39, -0.24], [variant ? -1.75 : 0, 0, 0], () => { b.wood(0.76, 0.1, 0.5, [0, 0.05, 0.25], undefined, ['#8d3c2d']); for (const x of [-0.26, 0.26]) b.wood(0.08, 0.12, 0.52, [x, 0.05, 0.25], undefined, GOLD); b.add('shine', ball(6, 4), GOLD, [0, 0.02, 0.51], undefined, 0.06); });
  if (variant) for (let i = 0; i < 12; i++) b.add('shine', lathe([[0, 0], [0.065, 0], [0.065, 0.02], [0, 0.02]], 8), GOLD, [0.24 * sin(i * 2.4), 0.37 + 0.012 * (i % 4), 0.13 * cos(i * 1.7)], [0.3 * sin(i), 0, 0.3 * cos(i)], 1, { glow: 0.2 });
});
/** Wheelbarrow, 1.7 m, wheel towards +z; the left handle has broken off. 1: tipped over, turnips on the ground */
export const relic_barrow = (variant = 0) => make(583 + variant, { k: 0.8 }, (b) => {
  const turnip = (p, i) => { b.add('detail', ball(7, 5), ['#c46a86'], p, undefined, [0.11, 0.1, 0.11]); b.pole(p, [p[0] + 0.05 * sin(i), p[1] + 0.2, p[2] + 0.05 * cos(i)], 0.018, ['#74a83c'], { n: 3 }); };
  b.at([0, variant ? 0.42 : 0, 0], [0, 0, variant ? 1.35 : 0], () => {
    b.at([0, 0.24, 0.72], 0, () => { b.add('detail', lathe([[0.19, -0.05], [0.24, -0.05], [0.24, 0.05], [0.19, 0.05], [0.19, -0.05]], 12), WOOD, undefined, [0, 0, PI / 2]); for (let i = 0; i < 2; i++) b.pole([0, 0.2 * cos(i * PI / 2), 0.2 * sin(i * PI / 2)], [0, -0.2 * cos(i * PI / 2), -0.2 * sin(i * PI / 2)], 0.025, PALE, { n: 4 }); b.pole([-0.2, 0, 0], [0.2, 0, 0], 0.03, IRON, { n: 5 }); });
    b.pole([0.2, 0.26, 0.72], [0.34, 0.6, -0.95], 0.035, WOOD, { n: 5 }); b.pole([-0.2, 0.26, 0.72], [-0.29, 0.5, -0.38], 0.035, WOOD, { n: 5 }); b.pole([-0.29, 0.5, -0.38], [-0.31, 0.53, -0.47], 0.028, PALE, { n: 4 });
    b.wood(0.72, 0.05, 0.9, [0, 0.46, 0.08], undefined, PALE); for (const s of [-1, 1]) b.wood(0.05, 0.26, 0.92, [s * 0.38, 0.58, 0.08], [0, 0, -s * 0.2], ['#3f97cf']); b.wood(0.74, 0.3, 0.05, [0, 0.6, 0.55], [0.2, 0, 0], ['#3f97cf']);
    for (const s of [-1, 1]) b.pole([s * 0.28, 0.46, -0.28], [s * 0.3, 0, -0.34], 0.03, WOOD, { n: 4 });
    if (!variant) for (let i = 0; i < 6; i++) turnip([0.2 * sin(i * 2.1), 0.56 + 0.06 * (i % 2), 0.05 + 0.26 * cos(i * 1.6)], i);
  });
  if (variant) for (let i = 0; i < 6; i++) turnip([-0.7 - 0.24 * i, 0.1, 0.4 * sin(i * 2.3)], i);
});
/** A row of piles for a new way through the rocks, 9 m along x, just driven in; water line on y = 0 */
export const stakes = () => make(585, { k: 0.9 }, (b) => {
  for (let i = 0; i < 6; i++) { const x = -4.5 + i * 1.8; b.pole([x, -2.5, 0], [x + 0.06 * (i % 3 - 1), 2.0 + 0.16 * (i % 2), 0], 0.17, i % 2 ? WOOD : PALE, { n: 6 }); if (i) b.add('detail', limb([[x - 1.8, 1.6, 0.1], [x - 0.9, 1.28, 0.14], [x, 1.6, 0.1]], 0.035, 6, 3), ROPE); }
});
/** A rope across the channel, 22 m along x: a post at both ends, small flags so that everybody sees it */
export const ropeway = () => make(586, { k: 0.9 }, (b) => {
  const at = (u) => [-11 + 22 * u, 3.4 - 1.5 * sin(u * PI), 0];
  for (const s of [-1, 1]) { b.pole([s * 11, -2, 0], [s * 11.1, 3.7, 0], 0.2, WOOD, { n: 6 }); b.pole([s * 11, 3.2, 0], [s * 13, 0.2, 0.6], 0.05, ROPE, { n: 4 }); }
  b.add('detail', limb([...Array(13)].map((_, i) => at(i / 12)), 0.06, 26, 5), ROPE);
  for (let i = 1; i < 11; i++) { const p = at(i / 11); b.add('detail', slab([[-0.18, 0], [0.18, 0], [0, -0.5]], 0.02), i % 2 ? RED : CREAM, [p[0], p[1] - 0.05, 0]); }
});
