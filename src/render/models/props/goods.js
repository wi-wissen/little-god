// Goods: piles that grow with the store (variant 0–4), loads for the hand of the god, and everything they are kept in.

import { abs, ball, cos, CREAM, DARK, disc, gem, GLAZE, GOLD, gores, grid, CANDLE, IRON, lathe, LEAF, limb, lump, make, max, min, PALE, PI, pipe, RED, ROPE, round, PEWTER, RUST, sin, slab, soup, star, UP, upright, vein, WOOD } from './kit.js';

const SACK = ['#e6cb98'], CRUST = ['#d08c40'], GRAIN = ['#f0c04e'], ROCK = ['#8b7f76'];

// ---------------------------------------------------------------- food

/** Full sack with a tied neck, 1 m high. */
function sack(b, p, s = 1, turn = 0) {
  return b.at(p, turn, () => {
    b.add('detail', lathe([[0.3, 0], [0.5, 0.22], [0.4, 0.62], [0.13, 0.8], [0.25, 1.02]], 6), SACK, undefined, undefined, [1, 1, 0.86], { tone: (v) => (abs(v.y - 0.8) < 0.05 ? 0.6 : 1), to: [['#e6cb98'], (v) => (abs(v.y - 0.8) < 0.05 ? 1 : 0)] });
  }, { s });
}
/** Striped melon; for the evil side a dark gourd. */
const melon = (b, p, s = 0.3, turn = 0) => b.at(p, [0.3, turn, 0.25], () => { b.add('detail', gores(6, 4, 0, 0.05), ['#8fc24a'], undefined, undefined, 1, { fin: GLAZE }); b.add('shine', gores(6, 4, 1, 0.05), ['#3f8038'], undefined, undefined, 1, { glow: 0.12, evil: (v) => { v.x *= 0.93; v.z *= 0.93; } }); }, { s });
const loaf = (b, p, s = 0.3, turn = 0) => b.at(p, turn, () => {
  b.add('detail', ball(6, 4), CRUST, undefined, undefined, [1.4, 0.72, 0.85]);
  b.add('detail', soup([-0.55, 0, 0.55].map((x) => [[x - 0.17, 0.72 - abs(x) * 0.28, 0.26], [x + 0.02, 0.72 - abs(x) * 0.28, 0.28], [x + 0.14, 0.72 - abs(x) * 0.28, -0.28]])), ['#ffe0a0']);
}, { s });
const apple = (b, p, s = 0.12, i = 0) => b.add('detail', ball(5), [['#e8483c'], ['#f39a2c'], ['#a9c93f']][i % 3], p, [0, i, 0], s);
/** Sheaf of wheat with a band; the ears turn into thistles. */
const sheaf = (b, p, s = 1, turn = 0, lean = 0) => b.at(p, [lean, turn, 0], () => {
  b.add('detail', upright(lathe([[0.3, 0], [0.11, 0.48], [0.13, 0.56], [0.34, 1]], 6)), GRAIN, undefined, undefined, 1, UP);
  b.add('detail', pipe(0.15, 0.15, 0.1, 5), RED, [0, 0.47, 0]);
  for (let i = 0; i < 6; i++) { const a = i / 5 * 2 * PI, q = i ? 0.28 : 0; b.add('detail', gem(), ['#f7cf62'], [sin(a) * q, 1.05 + 0.06 * (i % 2), cos(a) * q], [cos(a) * 0.4, 0, -sin(a) * 0.4], [0.075, 0.2, 0.075]); }
}, { s });

const FOOD = [
  { sacks: [[-0.32, -0.12, 0.85, 0]], melons: [[0.42, 0.05, 0.28]], loaves: [[-0.05, 0.42, 0.2, 0.4], [0.3, 0.55, 0.18, -0.6]], apples: 3 },
  { sacks: [[-0.6, -0.2, 1.05, 0.3], [0.2, -0.5, 1.15, -0.4]], melons: [[0.72, 0.35, 0.34]], loaves: [[-0.3, 0.62, 0.24, 0.3], [0.2, 0.7, 0.24, -0.5]], sheaf: [[-0.05, 0.05, 1.1]], apples: 3 },
  { heap: [1.15, 1.15], sacks: [[-1.05, 0.35, 1.25, 0.8], [0.1, -1.1, 1.4, 2], [1.15, -0.3, 1.2, -1]], melons: [[0.55, 1.1, 0.4]], loaves: [[-0.35, 1.25, 0.32, 0.4], [1.25, 0.75, 0.3, 1.2]], sheaf: [[-0.95, -0.75, 1.6]], apples: 1 },
  { heap: [1.8, 1.9], sacks: [[-1.7, 0.5, 1.7, 0.8], [0.2, -1.7, 1.9, 2], [1.75, -0.4, 1.6, -1]], melons: [[0.55, 1.75, 0.6]], loaves: [[-0.5, 1.85, 0.46, 0.4], [1.75, 1, 0.42, 1]], sheaf: [[-1.4, -1.1, 2.3]], apples: 1 },
  { heap: [2.8, 3.2], sacks: [[-2.6, 0.8, 2.4, 0.8], [0.4, -2.6, 2.6, 2], [2.7, -0.5, 2.2, -1]], melons: [[0.9, 2.65, 0.9]], loaves: [[-0.8, 2.75, 0.68, 0.4], [2.6, 1.5, 0.62, 1]], sheaf: [[-2, -1.8, 3.4]], apples: 1 },
];
export const pile_food = (variant = 0) => {
  const v = min(4, variant), q = FOOD[v];
  return make(21 + v, { k: [1.8, 1.5, 1, 0.8, 0.6][v] }, (b) => {
    if (q.heap) {
      const [R, H] = q.heap;
      b.add('detail', lathe([[1, 0], [0.8, 0.22], [0.5, 0.58], [0.24, 0.86], [0, 1]], 8), GRAIN, undefined, undefined, [R, H, R], { evil: (p) => { p.y *= 1.45 - 0.45 * (p.x * p.x + p.z * p.z); } });
      b.at([0.1 * R, H * 0.93, 0], 0, () => b.at([0, 0, 0], [0.5, 0.4, 0.5], () => { b.pole([0, -0.1, 0], [0, 0.8, 0], 0.035, WOOD); b.add('detail', slab([[-0.2, 0.8], [0.2, 0.8], [0.17, 1.15], [0, 1.28], [-0.17, 1.15]], 0.04), PALE); }, { s: R * 0.75 }), { evil: (p) => { p.y += H * 0.42; } });
    }
    for (const [x, z, s, t] of q.sacks) sack(b, [x, 0, z], s, t);
    for (const [x, z, s] of q.melons) melon(b, [x, s * 0.92, z], s, x);
    for (const [x, z, s, t] of q.loaves) loaf(b, [x, s * 0.68, z], s, t);
    for (const [x, z, s] of q.sheaf || []) sheaf(b, [x, 0, z], s, x);
    const s = 0.1 + v * 0.045; for (let i = 0; i < q.apples; i++) apple(b, [-0.05 + i * s * 1.3 + (v > 1 ? (q.heap[0]) * 0.08 : 0), s, (v > 1 ? q.heap[0] * 1.3 : 0.78) + (i % 2) * s], s, i);
  });
};

/** A knotted cloth full of good things. */
export const handful_food = () => make(31, { k: 1.2 }, (b) => {
  b.add('detail', grid(16, 3, (u, v) => { const a = u * PI * 2, r = [0.25, 0.85, 1.12, 1.3][round(v * 3)], y = [0, 0.1, 0.42, 0.78][round(v * 3)], f = v === 1 ? 0.12 * cos(a * 4) : 0; return [sin(a) * (r + f), y + f * 1.6, cos(a) * (r + f)]; }, true), CREAM, undefined, undefined, 1, { to: [RED, (v) => (abs(v.y - 0.42) < 0.05 ? 0.9 : 0)] });
  sheaf(b, [-0.35, 0.35, -0.45], 1.35, 0, -0.25);
  melon(b, [0.52, 0.72, -0.2], 0.52); loaf(b, [-0.25, 0.72, 0.5], 0.42, 0.5); loaf(b, [0.4, 0.78, 0.62], 0.36, -0.7);
  for (const [i, x, y, z] of [[0, -0.75, 0.72, 0.05], [1, -0.05, 0.98, 0.12], [2, -0.62, 0.85, 0.32]]) apple(b, [x, y, z], 0.22, i);
});

// ---------------------------------------------------------------- wood

const BARK = ['#94603a'], CUT = ['#f2cd8e'];
/** Log along x around the origin. end: only the cut faces. */
function log(b, p, r, l, { end = false, turn = 0 } = {}) {
  return b.at(p, turn, () => {
    if (!end) b.add('detail', pipe(r, r * 0.94, l, 6), BARK, [l / 2, 0, 0], [0, 0, PI / 2], 1, { grain: true, jitter: 0.14 });
    // Rings of the tree; rot in the heart of the black wood
    for (const s of [-1, 1]) b.add('detail', disc(6), CUT, [s * (l / 2 + 0.002), 0, 0], [0, s * PI / 2, s > 0 ? PI / 2 : -PI / 2], r * 0.94, { to: [['#b9803f'], (v) => (v.lengthSq() < 0.1 ? 1 : 0)] });
  });
}
function axe(b, p, r, s) {
  return b.at(p, r, () => { b.pole([0, 0, 0], [0, 1, 0], 0.035, PALE); b.add('shine', slab([[-0.06, 0.82], [0.12, 0.82], [0.34, 0.7], [0.38, 1.06], [0.12, 0.97], [-0.06, 0.97]], 0.05), ['#b9c0c4']); }, { s });
}
const WOODS = [[2, 1, 0.17, 1.5], [3, 2, 0.19, 2.1], [4, 3, 0.23, 2.8], [5, 4, 0.28, 3.8], [6, 4, 0.36, 5]];
export const pile_wood = (variant = 0) => {
  const v = min(4, variant), [n, rows, r, l] = WOODS[v];
  return make(41 + v, { k: 0.8 / (rows * r) + 0.3 }, (b) => {
    for (let j = 0; j < rows; j++) for (let i = 0; i < n - j; i++) {
      const inner = i > 0 && i < n - j - 1 && j < rows - 1;
      log(b, [(inner ? 0 : b.r.rr(-0.05, 0.05) * l), r + j * r * 1.74, (i - (n - 1 - j) / 2) * r * 2.02], r, l * (inner ? 1 : b.r.rr(0.94, 1.04)), { end: inner });
    }
    b.wood(l * 0.95, (rows - 1.6) * r * 1.74 + r, Math.max(0.1, (n - rows + 0.6) * r * 2), [0, ((rows - 1.6) * r * 1.74 + r) / 2 + r * 0.3, 0], undefined, BARK, { hide: '-y+y' }); // dark filling behind the gaps
    const top = r + (rows - 1) * r * 1.74 + r, w = n * r;
    if (v) for (const x of [-0.3, 0.3]) for (const z of [-1, 1]) b.pole([x * l, 0, z * (w + 0.06)], [x * l, r * 3.4, z * (w - r * 0.7)], r * 0.22, PALE, { evil: (q) => { if (q.y > r) q.y *= 1.4; } });
    log(b, [l * 0.1, r * 0.8, w + r * 1.4], r * 0.8, l * 0.62, { turn: 0.22 });
    axe(b, [l * 0.1, top - r * 0.5, 0], [0.5, 0.5, -0.7], 0.75 + v * 0.18);
    // A twig that still has leaves; bare and spiky on the other side
    b.at([-l * 0.22, top - r * 0.2, 0], 0.4, () => { for (let i = 0; i < 3; i++) b.add('detail', gem(), LEAF, [(i - 1) * r * 0.9, r * 0.3 + (i % 2) * r * 0.4, 0], [i, i, 0.6], [r * 0.75, r * 0.16, r * 0.4]); });
    if (v < 3) b.flower([-l * 0.28, 0.1, w + r * 2.1], 0.06 + v * 0.02);
  });
};
export const handful_wood = () => make(51, { k: 1 }, (b) => {
  const r = 0.3; for (const [y, z] of [[0, -0.62], [0, 0], [0, 0.62], [1, -0.31], [1, 0.31], [2, 0]]) log(b, [b.r.rr(-0.15, 0.15), r + y * 0.53, z], r, 2.7 + b.r.rr(-0.2, 0.2));
  // Rope around the bundle, iron clamps in evil
  for (const x of [-0.65, 0.65]) b.add('detail', limb([[0, 0.02, -0.75], [0, 0.35, -0.93], [0, 0.98, -0.6], [0, 1.68, 0], [0, 0.98, 0.6], [0, 0.35, 0.93], [0, 0.02, 0.75]], 0.055, 12, 4), ROPE, [x, 0, 0], undefined, 1, { evil: (v) => { v.x *= 1.8; } });
  b.at([0.65, 1.62, 0], 0.5, () => { for (let i = 0; i < 3; i++) b.add('detail', gem(), LEAF, [0.1 * i, 0.12, (i - 1) * 0.24], [i, 0.5, 0.4], [0.28, 0.05, 0.15]); });
});

// ---------------------------------------------------------------- ore

/** Lump of ore: a vein of bare metal runs around the rich ones. */
function ore(b, p, s, seed, turn = 0, rich = true) {
  b.add('detail', lump(seed), ROCK, p, [seed, turn, 0], s, { jitter: 0.12 });
  return rich ? b.add('shine', vein(seed, [sin(seed * 2), cos(seed * 3), 0.6]), ['#ffbe3d'], p, [seed, turn, 0], s, { glow: 0.45 }) : b;
}
/** Crystals that shoot up in evil. */
function crystals(b, p, s, n, c = ['#ffd76a']) {
  return b.at(p, 0, () => { for (let i = 0; i < n; i++) { const a = i * 2.4; b.add('shine', gem(), c, [sin(a) * 0.2 * (i ? 1 : 0), 0.3 + (i ? 0 : 0.15), cos(a) * 0.2 * (i ? 1 : 0)], [cos(a) * 0.5 * (i ? 1 : 0), i, -sin(a) * 0.5 * (i ? 1 : 0)], [0.13, 0.5 - i * 0.06, 0.13], { glow: 0.35, evil: (v) => { v.y *= v.y > 0 ? 1.9 : 1; v.x *= 0.75; } }); } }, { s });
}
function pick(b, p, r, s) { return b.at(p, r, () => { b.pole([0, 0, 0], [0, 1.1, 0], 0.04, PALE); b.add('shine', limb([[-0.45, 0.88, 0], [-0.2, 1.02, 0], [0.2, 1.02, 0], [0.45, 0.88, 0]], [0.005, 0.05, 0.055, 0.05, 0.005], 4, 4), ['#a9b0b6']); }, { s }); }
export const pile_ore = (variant = 0) => {
  const v = min(4, variant), R = [0.55, 0.9, 1.35, 1.95, 2.8][v], n = [4, 6, 9, 11, 12][v], s = R * [0.55, 0.48, 0.43, 0.4, 0.39][v];
  return make(61 + v, { k: 1.1 / R + 0.15 }, (b) => {
    for (let i = 0; i < n; i++) {
      const row = i < n * 0.55 ? 0 : i < n * 0.86 ? 1 : 2, m = [Math.ceil(n * 0.55), Math.ceil(n * 0.86) - Math.ceil(n * 0.55), 3][row], a = i / m * 2 * PI + row * 0.6, q = R * [0.8, 0.42, 0.05][row] * (n < 5 ? 0.8 : 1), t = s * b.r.rr(0.85, 1.15);
      ore(b, [sin(a) * q, s * (0.6 + row * 1.05), cos(a) * q], [t, t * 0.9, t], i + 1 + v * 20, i, v < 2 || i % 2 === 0);
    }
    if (v > 1) b.add('detail', thorn2(R * 0.8, s * 3), ROCK, [0, 0, 0]); // dark core, so that nobody looks through the gaps
    crystals(b, [R * 0.55, s * 0.5, R * 0.62], s * 1.5, 3); crystals(b, [-R * 0.2, s * (n < 5 ? 1.2 : 2.6), 0], s * 1.6, 3);
    pick(b, [-R * 0.75, 0, R * 1.02], [-0.42, 0.5, -0.1], 0.9 + v * 0.3);
  });
};
const thorn2 = (r, h) => lathe([[r, 0], [r * 0.7, h * 0.5], [0, h]], 6);
export const handful_ore = () => make(71, { k: 1 }, (b) => {
  for (const [i, x, y, z, s] of [[1, -0.62, 0.55, 0.3, 0.62], [2, 0.6, 0.5, 0.4, 0.56], [3, 0.05, 0.55, -0.6, 0.66], [4, 0, 1.15, 0.05, 0.6], [5, 0.72, 0.45, -0.45, 0.45], [6, -0.1, 0.35, 0.85, 0.4], [7, -0.75, 0.4, -0.5, 0.46]]) ore(b, [x, y, z], s, i + 7, i);
  crystals(b, [0.5, 0.95, 0], 0.95, 4); crystals(b, [-0.5, 0.95, -0.3], 0.8, 3); crystals(b, [-0.5, 0.6, 0.75], 0.6, 3);
});

/** Drop as big as a hen house, with a glint and small ones around it. */
export const waterdrop = () => make(81, { k: 0.6 }, (b) => {
  const W = ['#2f9fe0'], L = ['#9fe4ff'];
  b.add('shine', lathe([[0, 0], [0.5, 0.1], [0.86, 0.42], [0.92, 0.82], [0.68, 1.28], [0.34, 1.7], [0.12, 2.1], [0, 2.45]], 14), W, undefined, undefined, 1, { glow: 0.25, to: [L, (v) => max(0, (v.y - 0.9) / 1.6) + max(0, 0.35 - v.y) * 0.8], evil: (v) => { const k = 1 + 0.13 * cos(Math.atan2(v.x, v.z) * 7); v.x *= k * 0.86; v.z *= k * 0.86; v.y *= 1.18; } });
  b.add('shine', limb([[-0.42, 0.72, 0.8], [-0.46, 0.98, 0.7], [-0.36, 1.3, 0.54]], [0.02, 0.06, 0.01], 6, 5), ['#ffffff'], undefined, undefined, 1, { glow: 0.9 });
  for (const [i, x, y, z, s] of [[0, 1.05, 0.95, 0.35, 0.17], [1, -1.08, 1.3, 0.1, 0.13], [2, 0.72, 1.85, -0.3, 0.11], [3, -0.75, 0.35, 0.9, 0.12], [4, 0.3, 0.3, 1.08, 0.09]]) b.add('shine', lathe([[0, -1], [0.85, -0.5], [0.8, 0.3], [0, 1.7]], 6), L, [x, y, z], [0, i, 0], s, { glow: 0.3, evil: (v) => { v.y *= 1.6; v.x *= 0.7; } });
  b.evil(() => { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; b.spike([sin(a) * 0.72, 0.62, cos(a) * 0.72], 0.1, 0.55, [cos(a) * 1.3, 0, -sin(a) * 1.3], [PEWTER, RUST]); } }, [0, 0.7, 0]);
});

// ---------------------------------------------------------------- vessels

const staves = (v) => 0.86 + 0.2 * abs(sin(Math.atan2(v.x, v.z) * 5));
export const barrel = () => make(91, { k: 1.3 }, (b) => {
  b.add('detail', upright(lathe([[0.32, 0], [0.4, 0.28], [0.43, 0.52], [0.4, 0.78], [0.33, 1.05], [0.28, 1.05], [0.28, 0.98]], 12)), WOOD, undefined, undefined, 1, { ...UP, tone: staves });
  b.add('detail', disc(12), PALE, [0, 0.98, 0], [-PI / 2, 0, 0], 0.29, { grain: true });
  for (const [y, r] of [[0.1, 0.36], [0.32, 0.415], [0.68, 0.42], [0.9, 0.375]]) b.add('shine', pipe(r + 0.012, r + 0.012, 0.07, 12), IRON, [0, y, 0]);
  b.pole([0, 0.24, 0.38], [0, 0.24, 0.56], 0.035, IRON); b.add('detail', slab([[-0.07, 0], [0.07, 0], [0.05, 0.1], [-0.05, 0.1]], 0.03), PALE, [0, 0.25, 0.5]);
  // Forgotten mug with foam
  b.at([0.1, 0.98, 0.05], 0.5, () => { b.add('detail', pipe(0.09, 0.08, 0.17, 7), ['#c4683f']); b.add('detail', ball(6, 3), ['#fff6e2'], [0, 0.17, 0], undefined, [0.085, 0.05, 0.085], { glow: 0.15 }); b.add('detail', limb([[0.08, 0.03, 0], [0.16, 0.05, 0], [0.16, 0.13, 0], [0.08, 0.14, 0]], 0.014, 5, 3), ['#c4683f']); });
  b.evil(() => { for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; b.spike([sin(a) * 0.41, 0.72, cos(a) * 0.41], 0.035, 0.2, [cos(a) * PI / 2, 0, -sin(a) * PI / 2]); } }, [0, 0.72, 0]);
  b.good(() => { b.tuft([0.3, 0, 0.35], 0.1, 0.16, 7); b.flower([0.36, 0.13, 0.42], 0.035); });
});

export const crate = () => make(92, { k: 1.4, wobble: 0.01 }, (b) => {
  const s = 0.9; b.wood(s * 0.86, 0.6, s * 0.86, [0, 0.32, 0], undefined, DARK, { hide: '-y' });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.wood(0.1, 0.78, 0.1, [x * 0.4, 0.39, z * 0.4], undefined, WOOD, { hide: '-y', evil: (v) => { if (v.y > 0) v.y += 0.16; } });
  for (let i = 0; i < 3; i++) for (let a = 0; a < 4; a++) b.at([0, 0.13 + i * 0.25, 0], a * PI / 2, () => b.wood(s, 0.18, 0.035, [0, 0, 0.44], [0, 0, b.r.rr(-0.02, 0.02)], PALE, { hide: '-z', jitter: 0.12 }));
  b.at([0, 0.38, 0.47], 0, () => b.wood(1, 0.09, 0.03, [0, 0, 0], [0, 0, 0.62], WOOD, { hide: '-z' }));
  b.tuft([0, 0.62, 0], 0.32, 0.2, 14, ['#f0cd6a']);
  for (const [i, x, z] of [[0, -0.2, 0.2], [1, 0.08, 0.24], [2, 0.24, 0.02], [3, -0.08, -0.06], [4, 0.1, -0.24], [6, -0.26, -0.18]]) apple(b, [x, 0.72 + (i === 3 ? 0.08 : 0), z], 0.125, i);
});

export const amphora = () => make(93, { fin: GLAZE, k: 1.2 }, (b) => {
  const T1 = ['#d5763f'], T2 = ['#3a2a24'];
  const jar = (n) => {
    const P = [[0.07, 0], [0.1, 0.04], [0.24, 0.32], [0.33, 0.58], [0.332, 0.59], [0.335, 0.73], [0.333, 0.74], [0.3, 0.86], [0.15, 0.98], [0.1, 1.08], [0.11, 1.2], [0.16, 1.26]];
    b.add('detail', lathe(P, n), T1, undefined, undefined, 1, { to: [T2, (v) => ((v.y > 0.585 && v.y < 0.735) || v.y > 1.24 ? 1 : 0)] });
    // Waves on the dark band
    for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI; b.at([0, 0.66, 0], a, () => b.add('detail', gem(), ['#fbe8c4'], [0, 0, 0.335], [0, 0, 0.6], [0.07, 0.03, 0.012], { glow: 0.3 })); }
    for (const s of [-1, 1]) b.add('detail', limb([[s * 0.1, 1.14, 0], [s * 0.27, 1.16, 0], [s * 0.33, 1.02, 0], [s * 0.27, 0.86, 0]], 0.03, 5, 4), T1, undefined, undefined, 1, { evil: (v) => { v.x *= 1.15; if (v.y > 1.1) v.y += abs(v.x) * 0.7; } });
  };
  b.at([-0.12, 0.08, 0], 0.2, () => jar(9));
  for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI; b.pole([-0.12 + sin(a) * 0.34, 0, cos(a) * 0.34], [-0.12 + sin(a) * 0.16, 0.42, cos(a) * 0.16], 0.03, WOOD); }
  b.add('detail', pipe(0.235, 0.25, 0.05, 8), ROPE, [-0.12, 0.29, 0]);
  b.at([0.5, 0.2, 0.3], [0, -0.7, PI / 2 + 0.12], () => { b.add('detail', lathe([[0, -0.02], [0.2, 0.12], [0.24, 0.3], [0.1, 0.5], [0.08, 0.58], [0.13, 0.64]], 7), ['#e9b26a'], [0, -0.3, 0]); }, { s: 0.85 });
  b.good(() => { for (let i = 0; i < 4; i++) b.flower([-0.12 + sin(i * 1.7) * 0.07, 1.38 + (i % 2) * 0.1, cos(i * 1.7) * 0.07], 0.06); }, [-0.12, 1.2, 0]);
});

export const basket = () => make(94, { k: 1.8 }, (b) => {
  const R = [0.24, 0.31, 0.35, 0.37, 0.4], W = ['#d9a458'];
  b.add('detail', grid(18, 4, (u, v) => { const j = round(v * 4), i = round(u * 18) % 18, a = u * 2 * PI, r = R[j] * ((i + j) % 2 ? 1.045 : 0.95); return [sin(a) * r, v * 0.36, cos(a) * r]; }), W, undefined, undefined, 1, { tone: (v) => 0.8 + 0.25 * abs(sin(Math.atan2(v.x, v.z) * 9)) });
  b.add('detail', limb([...Array(9)].map((_, i) => [sin(i / 8 * 6.28) * 0.4, 0, cos(i / 8 * 6.28) * 0.4]), 0.032, 14, 3), ['#b9793a'], [0, 0.37, 0]);
  b.add('detail', limb([[-0.4, 0.34, 0], [-0.36, 0.66, 0], [0, 0.84, 0], [0.36, 0.66, 0], [0.4, 0.34, 0]], 0.026, 8, 4), ['#b9793a'], undefined, undefined, 1, { evil: (v) => { if (v.y > 0.5) v.y += 0.24 * (1 - abs(v.x) / 0.4); } });
  b.add('detail', grid(8, 2, (u, v) => { const a = u * 2 * PI, r = [0, 0.3, 0.45][round(v * 2)]; return [sin(a) * r, [0.36, 0.38, 0.33 - 0.06 * cos(a * 4)][round(v * 2)], cos(a) * r]; }), CREAM, undefined, undefined, 1, { to: [RED, (v) => (v.y < 0.35 ? 1 : 0)] });
  loaf(b, [-0.08, 0.46, 0.04], 0.14, 0.7); for (const [i, x, z] of [[0, 0.2, 0.12], [1, 0.12, -0.14], [2, -0.2, -0.14]]) apple(b, [x, 0.45, z], 0.09, i);
  b.good(() => { for (let i = 0; i < 3; i++) b.flower([0.33 - i * 0.02, 0.62 + i * 0.05, 0.03 * (i - 1)], 0.04); }, [0.36, 0.5, 0]);
});

export const bucket = () => make(95, { k: 2 }, (b) => {
  b.add('detail', upright(lathe([[0.2, 0], [0.27, 0.42], [0.235, 0.42], [0.21, 0.3]], 12)), WOOD, undefined, undefined, 1, { ...UP, tone: staves });
  b.add('shine', disc(10), ['#5fc0ea'], [0, 0.35, 0], [-PI / 2, 0, 0], 0.235, { glow: 0.15 });
  for (const [y, r] of [[0.06, 0.212], [0.3, 0.255]]) b.add('shine', pipe(r + 0.004, r + 0.013, 0.05, 12), IRON, [0, y, 0]);
  for (const s of [-1, 1]) b.wood(0.035, 0.16, 0.08, [s * 0.255, 0.45, 0], [0, 0, -s * 0.1], PALE);
  b.add('detail', limb([[-0.27, 0.49, 0], [-0.2, 0.68, 0.06], [0, 0.76, 0.1], [0.2, 0.68, 0.06], [0.27, 0.49, 0]], 0.016, 10, 4), ROPE);
  // Ladle in the water, a puddle on the grass, icicles on the rim in evil
  b.pole([0.1, 0.32, 0.02], [0.24, 0.62, -0.1], 0.014, PALE); b.add('shine', disc(9), ['#7fcdf0'], [0.22, 0.008, 0.22], [-PI / 2, 0, 0], [0.19, 0.12, 1], { glow: 0.1 });
  b.evil(() => { for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; b.spike([sin(a) * 0.275, 0.42, cos(a) * 0.275], 0.022, 0.16 + 0.08 * (i % 2), [PI, 0, 0], [PEWTER, RUST]); } }, [0, 0.36, 0]);
  b.good(() => { b.tuft([-0.26, 0, 0.1], 0.08, 0.13, 6); b.flower([-0.3, 0.12, 0.14], 0.03); });
});

export const chest = () => make(96, { k: 1.2 }, (b) => {
  const w = 1.3, d = 0.8, h = 0.55; b.add('detail', grid(4, 1, (u, v) => { const [x, z] = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]][round(u * 4)]; return [x * w / 2 * (0.94 + v * 0.06), v * h, z * d / 2 * (0.92 + v * 0.08)]; }).toNonIndexed(), WOOD, undefined, undefined, 1, { grain: true });
  const lid = (r, l) => grid(6, 1, (u, v) => { const a = u * PI; return [(v - 0.5) * l, sin(a) * r * 0.85, d / 2 + cos(a) * r]; }).toNonIndexed();
  b.at([0, h, -d / 2], [-0.72, 0, 0], () => {
    b.add('detail', lid(d / 2, w), WOOD, undefined, undefined, 1, { grain: true });
    for (const s of [-1, 1]) b.add('detail', disc(6), DARK, [s * w / 2 * 0.998, 0, d / 2], [0, s * PI / 2, 0], [d / 2, d * 0.42, 1], { tone: (v) => (v.y < -0.1 ? 1 : 1), evil: (v) => { v.y = max(0, v.y); } });
    for (const x of [-0.42, 0, 0.42]) b.add('shine', grid(6, 1, (u, v) => { const a = u * PI; return [x + (v - 0.5) * 0.11, sin(a) * d * 0.44, d / 2 + cos(a) * (d / 2 + 0.018)]; }), IRON);
    b.evil(() => { for (const x of [-0.42, 0, 0.42]) b.spike([x, d * 0.42, d / 2], 0.05, 0.34); }, [0, d * 0.3, d / 2]);
  });
  for (const x of [-0.42, 0.42]) b.add('shine', grid(1, 1, (u, v) => [x + (u - 0.5) * 0.11, v * h, d / 2 * (0.92 + v * 0.08) + 0.012]), IRON);
  b.add('shine', slab([[-0.11, -0.13], [0.11, -0.13], [0.13, 0.12], [-0.13, 0.12]], 0.05), GOLD, [0, h - 0.13, d / 2 + 0.01]); b.add('detail', disc(5), DARK, [0, h - 0.13, d / 2 + 0.04], undefined, 0.035);
  // Treasure: gold or rusty iron
  b.add('shine', lathe([[0.62, 0], [0.4, 0.16], [0, 0.26]], 9), ['#f0a92c'], [0, h - 0.1, 0], undefined, [1, 1, 0.58], { glow: 0.3 });
  for (let i = 0; i < 13; i++) { const a = b.r.rr(0, 6.3), q = b.r.rr(0.1, 1) ** 0.6; b.add('shine', disc(6), i % 3 ? ['#ffcf4a'] : ['#fff0b0'], [sin(a) * q * 0.5, h + 0.16 - q * 0.14, cos(a) * q * 0.27], [b.r.rr(-2.2, -1), 0, b.r.rr(-0.5, 0.5)], 0.085, { glow: 0.35 }); }
  for (const [i, x, z] of [[0, -0.3, 0.12], [1, 0.22, 0.16], [2, 0.05, -0.1]]) b.add('shine', gem(), [['#ff4f6d'], ['#4fc77a'], ['#4f9df0']][i], [x, h + 0.18, z], [0.4, i, 0.3], 0.085, { glow: 0.3 });
  for (const [x, z] of [[0.45, 0.6], [0.62, 0.52], [-0.3, 0.66]]) b.add('shine', disc(7), ['#ffcf4a'], [x, 0.02, z], [-PI / 2, 0.12, 0], 0.08, { glow: 0.3 });
});

// ---------------------------------------------------------------- quest scrolls

const METAL = { gold: [['#f7b92f'], ['#d2452f']], silver: [['#cfd9e2'], ['#2f77bd']], bronze: [['#c97a3c'], ['#5a9440']] };
/** Unrolled parchment that floats, 2 m high. The crest tells the rank: sun with wings, moon, leaf. */
const scroll = (kind) => () => make(101 + kind.length, { k: 0.8 }, (b) => {
  const [m, c] = METAL[kind], y0 = 0.32, H = 1.08, W = 1.02, z = (v) => 0.1 * sin(v * PI * 2), S = { glow: 0.18 };
  b.add('detail', grid(2, 8, (u, v) => [(u - 0.5) * W * (1 - 0.06 * sin(v * PI)), y0 + v * H, z(v)]), ['#fbe8ba'], undefined, undefined, 1, { tone: (v) => (abs(v.x) > 0.3 ? 0.9 : 1.05) });
  for (const s of [-1, 1]) {
    for (let i = 0; i < (s > 0 ? 4 : 0); i++) { const v = 0.78 - i * 0.125, w = i === 3 ? 0.4 : 0.7; b.add('shine', grid(1, 1, (a, q) => [(a - 0.5) * w - (0.7 - w) / 2, y0 + (v - q * 0.035) * H, z(v) + s * 0.013]), ['#7a5030'], undefined, undefined, 1, { glow: 0.12 }); }
  }
  for (const y of [y0, y0 + H]) {
    b.add('detail', pipe(0.115, 0.115, W * 0.98, 8), ['#efd49a'], [W * 0.49, y, 0], [0, 0, PI / 2]);
    for (const s of [-1, 1]) { b.add('shine', lathe([[0.14, -0.02], [0.13, 0.06], [0.05, 0.09], [0.09, 0.17], [0, 0.25]], 5), m, [s * W * 0.49, y, 0], [0, 0, -s * PI / 2], 1, { ...S, evil: (v) => { if (v.y > 0.15) v.y *= 1.5; } }); }
  }
  // Seal with ribbons
  b.add('shine', slab(star(7, 0.17, 0.145), 0.09), c, [0.24, y0 + 0.24, z(0.2) + 0.02], undefined, 1, { glow: 0.1 }); for (const s of [-1, 1]) b.add('detail', flat2(s), c, [0.24, y0 + 0.16, z(0.2) + 0.03]);
  const top = y0 + H + 0.12;
  if (kind === 'gold') {
    b.add('shine', slab(star(9, 0.3, 0.17), 0.07), m, [0, top + 0.27, 0], undefined, 1, { glow: 0.35, evil: (v) => { const l = Math.hypot(v.x, v.y); if (l > 0.25) { v.x *= 1.25; v.y *= 1.25; } } });
    b.add('shine', ball(6, 4), ['#ffe48a'], [0, top + 0.27, 0], undefined, [0.12, 0.12, 0.08], { glow: 0.4 });
    for (const s of [-1, 1]) b.add('shine', slab([[s * 0.14, 0.02], [s * 0.4, 0.05], [s * 0.72, 0.36], [s * 0.5, 0.33], [s * 0.52, 0.42], [s * 0.34, 0.33], [s * 0.3, 0.38]], 0.05), m, [0, top - 0.02, 0], undefined, 1, S);
  } else if (kind === 'silver') {
    b.add('shine', slab([...Array(15)].map((_, i) => { const o = i < 8, a = o ? -1.9 + i / 7 * 3.8 : 1.45 - (i - 8) / 6 * 2.9; return o ? [sin(a) * 0.27, -cos(a) * 0.27] : [sin(a) * 0.2, -cos(a) * 0.2 + 0.09]; }), 0.08), m, [0, top + 0.25, 0], undefined, 1, { glow: 0.25 }); b.add('shine', slab(star(5, 0.1, 0.042), 0.05), m, [0, top + 0.36, 0], undefined, 1, { glow: 0.4 });
  } else b.add('shine', slab([[0, 0], [0.13, 0.08], [0.17, 0.22], [0.1, 0.36], [0, 0.48], [-0.1, 0.36], [-0.17, 0.22], [-0.13, 0.08]], 0.07), m, [0, top - 0.02, 0], undefined, 1, { ...S, evil: (v) => { v.x *= 0.7; v.y *= 1.2; } });
  for (let i = 0; i < 5; i++) { const a = i * 1.9 + 0.5; b.add('shine', gem(), ['#fff3c4', CANDLE], [sin(a) * 0.82, 0.4 + i * 0.32, cos(a) * 0.45], undefined, [0.03, 0.085, 0.03], { glow: 0.9 }); }
});
const flat2 = (s) => soup([[[0, 0, 0], [s * 0.1, 0, 0], [s * 0.14, -0.3, 0.02]], [[0, 0, 0], [s * 0.14, -0.3, 0.02], [s * 0.06, -0.26, 0.02]], [[0, 0, 0], [s * 0.06, -0.26, 0.02], [s * 0.02, -0.32, 0.02]]]);
export const scroll_gold = scroll('gold'), scroll_silver = scroll('silver'), scroll_bronze = scroll('bronze');
