// Things around the house and the field.

import { abs, ball, cos, CREAM, disc, gem, GLAZE, ROCK as ROCK_FIN, gores, grid, IRON, lathe, LEAF, limb, make, PALE, PI, pipe, RED, ROPE, round, sin, slab, soup, STONE, taper, thorn, WOOD } from './kit.js';

/** Spoked wheel around the x axis. */
function wheel(b, p, r, w = 0.1) {
  return b.at(p, 0, () => {
    const n = 10, ring = (f) => grid(n, 1, (u, v) => { const a = u * 2 * PI, [x, q] = f(v); return [x, sin(a) * q, cos(a) * q]; });
    for (const s of [-1, 1]) b.add('detail', ring((v) => [s * w / 2, r * (v ? 1 : 0.8)]), WOOD, undefined, undefined, 1, { grain: true });
    b.add('shine', ring((v) => [(v - 0.5) * w, r]), IRON);
    for (let i = 0; i < 3; i++) b.add('detail', grid(1, 1, (u, v) => { const l = (u * 2 - 1) * r * 0.85, q = (v - 0.5) * 0.09, a = i * PI / 3; return [0, l * cos(a) - q * sin(a), l * sin(a) + q * cos(a)]; }, p[0] < 0), PALE);
    b.add('shine', thorn(r * 0.2, w * 1.3, 5), IRON, undefined, [0, 0, p[0] > 0 ? -PI / 2 : PI / 2], 1, { evil: (v) => { if (v.y > w) v.y += 0.22; } });
  });
}
/** Hand cart with hay, gourds and a sleeping cat. */
export const cart = () => make(181, { k: 0.9 }, (b) => b.at([0, 0, -0.35], 0, () => {
  for (const s of [-1, 1]) wheel(b, [s * 0.78, 0.55, 0.1], 0.55);
  b.at([0, 0.72, 0], [0.06, 0, 0], () => {
    b.wood(1.2, 0.08, 1.9, [0, 0, 0.05]); for (const s of [-1, 1]) { b.wood(0.06, 0.34, 1.95, [s * 0.62, 0.2, 0.05], [0, 0, -s * 0.16], ['#3f97cf']); b.pole([s * 0.5, -0.02, 0.9], [s * 0.36, 0.06, 2.45], 0.045, WOOD, { n: 4 }); }
    b.wood(1.25, 0.36, 0.06, [0, 0.2, -0.92], [-0.14, 0, 0], ['#3f97cf']); b.pole([-0.4, 0.06, 2.4], [0.4, 0.06, 2.4], 0.035, WOOD, { n: 3 });
    b.add('detail', lathe([[1, 0], [0.86, 0.3], [0.5, 0.62], [0, 0.74]], 8), ['#efc655'], [0, 0.1, -0.1], undefined, [0.58, 1, 0.82], { tone: (v) => 0.88 + 0.2 * abs(sin(v.x * 9 + v.z * 6)) });
    b.tuft([0, 0.3, -0.1], 0.42, 0.5, 10, ['#f7d777']);
    b.at([-0.3, 0.42, 0.62], 0.4, () => b.add('detail', gores(6, 4, 0, 0.08, 1), ['#f08a2c'], undefined, undefined, [0.24, 0.19, 0.24])); b.add('detail', pipe(0.035, 0.02, 0.1, 4), LEAF, [-0.3, 0.58, 0.62]);
    // Curled up on the hay
    const C = ['#8c8178']; b.add('detail', ball(6, 4), C, [0.2, 0.68, 0.24], [0.15, 0, 0], [0.21, 0.13, 0.18]); b.add('detail', ball(5, 4), C, [0.31, 0.73, 0.4], undefined, 0.09); for (const s of [-1, 1]) b.add('detail', gem(), C, [0.31 + s * 0.05, 0.82, 0.39], undefined, [0.03, 0.06, 0.02]);
    b.add('detail', limb([[0.03, 0.64, 0.12], [0, 0.62, 0.34], [0.18, 0.62, 0.46]], [0.045, 0.04, 0.02], 4, 3), C);
  });
  b.pole([0.3, 0.72, 1.3], [0.3, 0, 1.36], 0.04, WOOD);
  b.good(() => { for (let i = 0; i < 3; i++) b.flower([0.66, 1.0, -0.6 + i * 0.42], 0.055); }, [0.6, 0.9, 0]);
}));

/** 4 m piece along x from -2 to 2: hazel woven around stakes. In evil the stakes are spears. */
export const fence = () => make(182, { k: 1 }, (b) => {
  const X = [-2, -1.2, -0.4, 0.4, 1.2, 2];
  X.forEach((x, i) => { const h = i % 5 ? 1.02 + 0.09 * sin(i * 5) : 1.16; { b.pole([x, 0, 0], [x, h, 0], i % 5 ? 0.05 : 0.07, WOOD, { thin: 0.85, jitter: 0, evil: (v) => { v.y *= 1.18; } }); b.evil(() => b.spike([x, h * 1.17, 0], 0.09, 0.42), [x, h, 0]); } });
  for (let j = 0; j < 4; j++) b.add('detail', grid(15, 1, (u, v) => { const x = u * 4 - 2, s = sin((x + 2) / 0.8 * PI + PI / 2) * (j % 2 ? 1 : -1); return [x, 0.17 + j * 0.2 + (v - 0.5) * 0.17, s * 0.065 + (v - 0.5) * 0.02]; }), [['#c48b4e'], ['#a8703c'], ['#d9a562'], ['#b67c43']][j], undefined, undefined, 1, { grain: true });
  // A jug dries on a stake, a wren sits beside it, bindweed climbs up
  b.at([-1.2, 0.95, 0], [PI, 0, 0.12], () => b.add('detail', lathe([[0.075, -0.1], [0.06, -0.02], [0.14, 0.06], [0.12, 0.2], [0, 0.22]].map(([r, y]) => [r, y]), 8), ['#d5763f'], [0, -0.22, 0]));
  b.at([0.4, 1.06, 0], 0.7, () => { b.add('detail', ball(6, 4), ['#a86a3c'], [0, 0.06, 0], [0.3, 0, 0], [0.05, 0.055, 0.075]); b.add('detail', soup([[[-0.02, 0.07, -0.05], [0.02, 0.07, -0.05], [0, 0.17, -0.11]], [[-0.015, 0.1, 0.05], [0.015, 0.1, 0.05], [0, 0.1, 0.11]]]), ['#6b4024']); });
  b.good(() => { for (let i = 0; i < 9; i++) b.add('detail', gem(), LEAF, [1 + 0.12 * sin(i * 2.3), 0.08 + i * 0.105, 0.11], [0, i, 0.5], [0.11, 0.08, 0.04]); for (let i = 0; i < 5; i++) b.flower([1 + 0.14 * sin(i * 3), 0.25 + i * 0.18, 0.16], 0.055, i % 2 ? '#fff4e0' : '#b987e8'); b.tuft([-0.5, 0, 0.1], 0.28, 0.3, 8); b.tuft([1.7, 0, 0.1], 0.2, 0.34, 6); }, [1, 0.1, 0]);
});

/** Ring of stones, crossed logs and a kettle on a tripod. The flames are drawn by the game in `fires`. */
export const campfire = () => make(183, { k: 1.1 }, (b) => {
  for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI, s = b.r.rr(0.13, 0.18); b.rock([sin(a) * 0.62, s * 0.6, cos(a) * 0.62], [s, s * 0.85, s], i + 2, STONE, i); }
  b.add('shine', lathe([[0.52, 0.01], [0.3, 0.07], [0, 0.11]], 9), ['#e8571c'], undefined, undefined, 1, { glow: 0.45, tone: (v) => (v.y > 0.05 ? 1.3 : 0.3) });
  for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + 0.3; b.pole([sin(a) * 0.46, 0.05, cos(a) * 0.46], [sin(a) * -0.05, 0.42, cos(a) * -0.05], 0.065, ['#7a4c2b'], { thin: 0.8 }); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI; b.pole([sin(a) * 0.86, 0, cos(a) * 0.86], [-sin(a) * 0.07, 1.62, -cos(a) * 0.07], 0.035, PALE, { evil: (v) => { v.y *= 1.12; } }); }
  b.pole([0, 1.5, 0], [0, 1.08, 0], 0.012, IRON, { n: 3 }); b.add('shine', limb([[-0.2, 0.92, 0], [-0.13, 1.06, 0], [0.13, 1.06, 0], [0.2, 0.92, 0]], 0.013, 5, 3), IRON);
  b.add('shine', lathe([[0, 0.68], [0.16, 0.7], [0.23, 0.8], [0.2, 0.93], [0.23, 0.95], [0.17, 0.92]], 9), ['#4d4541']); b.add('detail', disc(7), ['#e58a35'], [0, 0.915, 0], [-PI / 2, 0, 0], 0.18); 
  // Log to sit on, with bread on a stick
  b.at([-0.1, 0.15, 1.25], 0.12, () => { b.add('detail', pipe(0.16, 0.15, 1.1, 7), WOOD, [0.55, 0, 0], [0, 0, PI / 2], 1, { grain: true }); for (const s of [-1, 1]) b.add('detail', disc(7), ['#f2cd8e'], [s * 0.55, 0, 0], [0, s * PI / 2, 0], 0.155); });
  b.pole([0.45, 0.1, 1.05], [0.2, 0.62, 0.35], 0.014, PALE, { n: 3 }); b.add('detail', gem(), ['#e0a050'], [0.22, 0.58, 0.41], [-0.6, 0, 0.3], [0.05, 0.12, 0.05]);
  return { fires: [[0, 0.35, 0]] };
});

/** Beehive of coiled straw on a stool, bees and clover. In evil a tall, empty comb. */
export const beehive = () => make(184, { k: 1.2 }, (b) => {
  b.add('detail', pipe(0.5, 0.5, 0.07, 9), WOOD, [0, 0.48, 0]); b.add('detail', disc(9), PALE, [0, 0.55, 0], [-PI / 2, 0, 0], 0.5); for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI + 0.5; b.pole([sin(a) * 0.45, 0, cos(a) * 0.45], [sin(a) * 0.32, 0.5, cos(a) * 0.32], 0.05, WOOD); }
  b.at([0, 0.55, 0], 0, () => {
    const R = [0.4, 0.42, 0.4, 0.34, 0.24], P = []; R.forEach((r, i) => P.push([r - 0.035, i * 0.15], [r + 0.02, i * 0.15 + 0.075])); P.push([0.07, 0.76], [0, 0.78]);
    b.add('detail', lathe(P, 11), ['#f0bf52'], undefined, undefined, 1, { tone: (v) => (round(v.y / 0.075) % 2 ? 1.06 : 0.74) });
    b.add('shine', disc(7), ['#4a2c1a'], [0, 0.1, 0.425], undefined, [0.085, 0.09, 1], { glow: 0.25, evil: (v) => { v.y *= 1.9; } });
    b.add('detail', limb([[-0.06, 0.76, 0], [-0.05, 0.88, 0], [0.05, 0.88, 0], [0.06, 0.76, 0]], 0.022, 5, 3), ROPE); b.evil(() => { b.spike([0, 0.75, 0], 0.06, 0.4); for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; b.spike([sin(a) * 0.33, 0.52, cos(a) * 0.33], 0.045, 0.3, [cos(a) * 0.5, 0, -sin(a) * 0.5]); } }, [0, 0.4, 0]);
  }, { evil: (v) => { const { y } = v; v.y *= 1.35; if (y > 0.3) { v.x *= 1.12 - y * 0.35; v.z *= 1.12 - y * 0.35; } } });
  for (let i = 0; i < 6; i++) { const a = i * 1.35 - 0.5, p = [sin(a) * (0.62 + 0.06 * i), 0.75 + 0.13 * i, cos(a) * (0.62 + 0.04 * i)]; b.at(p, a, () => { b.add('detail', gem(), ['#ffb81f'], undefined, undefined, [0.028, 0.028, 0.05], { tone: (v) => (v.z > 0.5 || v.z < -0.5 ? 0.3 : 1) }); b.add('shine', soup([[[0, 0.02, 0], [0.09, 0.07, -0.02], [0.05, 0.06, -0.07]], [[0, 0.02, 0], [-0.09, 0.07, -0.02], [-0.05, 0.06, -0.07]]]), ['#eef8ff'], undefined, undefined, 1, { glow: 0.4 }); }); }
  b.good(() => { b.tuft([0.45, 0, 0.35], 0.24, 0.32, 7); for (let i = 0; i < 4; i++) b.flower([0.3 + 0.12 * (i % 3), 0.2 + 0.08 * (i % 2), 0.3 + 0.1 * i / 2], 0.05); });
  b.add('shine', pipe(0.075, 0.075, 0.13, 7), ['#ffb52c'], [0.3, 0.55, 0.22], undefined, 1, { glow: 0.3 }); b.add('detail', disc(7), CREAM, [0.3, 0.69, 0.22], [-PI / 2, 0, 0], 0.09);
});

/** Washing between two posts, the basket below. */
export const laundry = () => make(185, { k: 0.8 }, (b) => {
  for (const s of [-1, 1]) { b.pole([s * 1.9, 0, 0], [s * 1.98, 2.15, 0], 0.07, WOOD, { n: 6, evil: (v) => { if (v.y > 1) v.y += 0.35; } }); b.pole([s * 1.97, 1.6, 0], [s * 1.6, 2.03, 0], 0.035, WOOD, { n: 3 }); b.pole([s * 1.98, 2.0, -0.26], [s * 1.98, 2.0, 0.26], 0.035, PALE, { n: 4 }); }
  b.laundry([1.96, 2.02, 0.2], [-1.96, 2.02, 0.2], 0.22, 5); b.laundry([1.96, 2.02, -0.2], [-1.96, 2.02, -0.2], 0.28, 3); // from right to left: the light side of the cloth looks to the front
  b.at([0.75, 0, 0.75], 0.4, () => { b.add('detail', grid(12, 2, (u, v) => { const a = u * 2 * PI, i = round(u * 12) % 12, j = round(v * 2), r = [0.24, 0.3, 0.35][j] * ((i + j) % 2 ? 1.05 : 0.95); return [sin(a) * r * 1.25, v * 0.28, cos(a) * r]; }), ['#d9a458']); b.add('detail', ball(7, 4), CREAM, [-0.05, 0.27, 0], undefined, [0.33, 0.12, 0.26]); b.add('detail', gem(), RED, [0.2, 0.34, 0.05], [0.3, 0.4, 0.2], [0.15, 0.08, 0.14]); });
  b.good(() => { for (const s of [-1, 1]) { b.tuft([s * 1.88, 0, 0.05], 0.16, 0.28, 6); b.flower([s * 1.8, 0.25, 0.14], 0.055); } }); b.evil(() => { for (const s of [-1, 1]) b.spike([s * 1.98, 2.45, 0], 0.07, 0.45); }, [0, 2, 0]);
});

/** Bleached trunk with a net float and a small crab. */
export const driftwood = () => make(186, { k: 1 }, (b) => {
  const W = ['#d8c6a6'], o = { grain: true, evil: (v) => { if (v.y > 0.35) v.y += (v.y - 0.35) * 0.9; } };
  b.add('detail', limb([[-1.7, 0.13, 0.25], [-0.8, 0.24, 0.02], [0.2, 0.2, -0.08], [1.1, 0.34, 0.1], [1.55, 0.72, 0.18]], [0.13, 0.24, 0.23, 0.17, 0.1, 0.015], 9, 7), W, undefined, undefined, 1, { ...o, tone: (v) => 0.88 + 0.16 * sin(v.x * 5 + v.y * 14) });
  for (const [p, r] of [[[[-0.6, 0.3, 0], [-0.55, 0.75, -0.15], [-0.85, 1.12, -0.12]], [0.1, 0.06, 0.008]], [[[0.45, 0.28, 0], [0.75, 0.55, 0.4], [0.7, 0.85, 0.6]], [0.09, 0.05, 0.008]], [[[-1.5, 0.12, 0.2], [-1.85, 0.3, 0.05], [-2, 0.62, 0.12]], [0.1, 0.05, 0.008]], [[[-1.5, 0.12, 0.22], [-1.9, 0.12, 0.42], [-2.1, 0.3, 0.6]], [0.09, 0.05, 0.008]], [[[-0.64, 0.7, -0.13], [-0.42, 0.95, -0.2], [-0.42, 1.12, -0.25]], [0.05, 0.03, 0.005]]]) b.add('detail', limb(p, r, 4, 4), W, undefined, undefined, 1, o);
  b.add('shine', ball(8, 5), ['#4fc0a4'], [0.35, 0.19, 0.42], undefined, 0.17, { glow: 0.15 }); for (const a of [0.4]) b.add('detail', limb([...Array(7)].map((_, i) => [sin(i / 6 * 2 * PI) * 0.176, cos(i / 6 * 2 * PI) * 0.176, 0]), 0.018, 7, 3), ROPE, [0.35, 0.19, 0.42], [0.3, a, 0]);
  // Crab on the trunk
  b.at([-0.2, 0.46, 0.04], 0.3, () => { const C = ['#f0623c']; b.add('detail', ball(7, 4), C, undefined, undefined, [0.11, 0.055, 0.08]); for (const s of [-1, 1]) { b.add('detail', gem(), C, [s * 0.14, 0.05, 0.08], [0, s * 0.5, s * 0.5], [0.05, 0.03, 0.06]); b.add('detail', gem(), ['#2a1a16'], [s * 0.035, 0.075, 0.06], undefined, 0.017, { glow: 0.5 }); b.add('detail', soup([-0.04, 0, 0.04].map((z) => [[s * 0.08, 0, z - 0.012], [s * 0.08, 0, z + 0.012], [s * 0.19, -0.05, z * 1.8]])), C); } });
  b.tuft([1, 0.05, 0.2], 0.2, 0.3, 5, ['#5c8f4a']); b.add('detail', slab([[0, 0.13], [0.1, 0.02], [0.05, -0.1], [-0.05, -0.1], [-0.1, 0.02]], 0.03), ['#fff0d8'], [1.35, 0.03, 0.5], [-PI / 2 + 0.2, 0, 0.6]);
});

/** Shells and a starfish on a patch of sand, 1 m. */
export const shells = () => make(187, { fin: GLAZE, k: 2 }, (b) => {
  b.add('detail', lathe([[0.62, 0], [0.4, 0.035], [0, 0.05]], 11), ['#efd9a4'], undefined, undefined, [1, 1, 0.8]);
  // Scallop, standing
  b.at([-0.2, 0.05, -0.12], [-0.35, 0.35, 0], () => { const f = (s) => grid(14, 2, (u, v) => { const a = (u - 0.5) * 2.5, j = round(v * 2), r = [0.03, 0.2, 0.33][j] * (1 + (round(u * 14) % 2 ? 0 : 0.05) * v); return [sin(a) * r, cos(a) * r, s * [0.01, 0.075, 0.01][j] * (round(u * 14) % 2 ? 0.75 : 1.1)]; }); b.add('shine', f(1), ['#ff9f86'], undefined, undefined, 1, { to: [['#fff0dc'], (v) => 1 - Math.hypot(v.x, v.y) * 2.4], evil: (v) => { v.y *= 1.2; } }); b.add('shine', f(-0.4), ['#ffe4d2']); });
  // Sea snail, a spiral cone
  b.at([0.24, 0.13, -0.05], [0.1, -0.5, 0.1], () => { b.add('shine', limb([...Array(17)].map((_, i) => { const t = i / 16, a = t * 4.6 * PI, r = 0.1 * (1 - t); return [-0.12 + t * 0.32 - t * t * 0.03, cos(a) * r, sin(a) * r]; }), (t) => 0.085 * (1 - t) + 0.004, 22, 4), ['#f7dcae'], undefined, undefined, 1, { to: [['#c9743f'], (v) => (sin(v.x * 60) > 0.35 ? 0.8 : 0)], evil: (v) => { v.x *= 1.25; } }); });
  b.add('detail', slab([...Array(10)].map((_, i) => { const a = i / 5 * PI, r = i % 2 ? 0.055 : 0.18; return [sin(a) * r, cos(a) * r]; }), 0.035), ['#ff7a45'], [0.05, 0.065, 0.28], [-PI / 2 + 0.06, 0, 0.4]);
  for (let i = 0; i < 3; i++) b.add('shine', gem(), ['#ffe0a4'], [0.05 + sin(i / 5 * 2 * PI) * 0.09, 0.09, 0.28 + cos(i / 5 * 2 * PI) * 0.09], undefined, 0.014, { glow: 0.3 });
  b.add('shine', ball(6, 4), ['#fffaf0'], [-0.3, 0.085, 0.2], undefined, 0.045, { glow: 0.5 });
  for (const [x, z, s] of [[-0.42, 0.05, 0.06], [0.42, 0.2, 0.07], [-0.12, 0.36, 0.05]]) b.rock([x, 0.04, z], s, x * 9, STONE);
});

/** Down to the cove. Two courses of worn flags share a foundation that bridges
 * the 2.5 m pitch, including the turn at the wider landing (variant 2). */
export const step = (variant = 0) =>
  make(196 + variant, { k: 0.8 }, (b) => {
    const landing = variant === 2,
      width = landing ? 6.72 : 5.4,
      edge = width / 2;
    const slate = ['#877964'],
      pale = ['#e7d4ae'],
      sea = ['#438782'];
    b.add('stone', taper(width + 1.18, 0.46, 2.686, 0.985), slate, [0, -0.37, 0]);
    // Clip the corners and bevel the top of each flag independently.
    function flag(x, z, w, d, y, colour) {
      const a = w / 2,
        l = d / 2,
        r = b.r.rr(0.08, 0.23);
      const rim = [
        [-a, l - r],
        [r - a, l],
        [a - r, l],
        [a, l - r],
        [a, -l + r],
        [a - r, -l],
        [r - a, -l],
        [-a, -l + r],
      ];
      const tris = [];
      for (let i = 0; i < 8; i++) {
        const wall = (j, h, k) => [rim[j][0] * k, h, rim[j][1] * k],
          j = (i + 1) % 8;
        const A = wall(i, 0, 1),
          B = wall(j, 0, 1),
          C = wall(i, y - 0.067, 1),
          D = wall(j, y - 0.067, 1);
        const E = wall(i, y, 0.93),
          F = wall(j, y, 0.93);
        if (d < 2) tris.push([A, B, C], [B, D, C]); // the curb has its own wall
        tris.push([C, D, E], [D, F, E], [E, F, [0, y, 0]]);
      }
      b.add('stone', soup(tris), colour, [x, 0, z]);
    }
    for (const s of [-1, 1]) {
      const split = variant === 1 ? -s : s;
      let x = -edge;
      for (const f of split > 0 ? [0.26, 0.47, 0.27] : [0.39, 0.33, 0.28]) {
        const w = f * width;
        flag(x + w / 2, s * 0.632, w - 0.025, 1.24, landing ? 0.319 : b.r.rr(0.27, 0.335), f > 0.38 ? pale : STONE);
        x += w;
      }
      const post = s * (edge + 0.34);
      b.add('stone', taper(0.65, 0.597, 2.47, 0.84), STONE, [post, -0.09, 0]);
      flag(post, 0, 0.665, 2.436, 0.556, pale);
      if (landing) {
        b.add('stone', taper(0.69, 0.95, 0.74, 0.73), slate, [post, 0.547, 0], undefined, 1, { hide: '-y' });
        b.add('stone', taper(0.79, 0.17, 0.79), pale, [post, 1.474, 0]);
        b.add('detail', gem(), sea, [post, 1.774, 0], undefined, [0.29, 0.42, 0.29]);
      }
      b.good(() => b.tuft([post + s * 0.26, 0.493, s * 0.87], 0.25, 0.42, 7), [post, 0.38, 0]);
    }
    if (landing) {
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4,
          l = i % 2 ? 0.57 : 0.93;
        b.add(
          'detail',
          soup([
            [
              [0, 0, 0],
              [-0.14, 0, 0.34],
              [0, 0, l],
            ],
            [
              [0, 0, 0],
              [0, 0, l],
              [0.14, 0, 0.34],
            ],
          ]),
          i % 2 ? slate : sea,
          [0, 0.327, 0],
          [0, a, 0]
        );
      }
    } else {
      const side = variant ? -1 : 1;
      b.good(() => b.flower([side * edge, 0.31, 0.81], 0.21), [side * edge, 0.29, 0.81]);
      b.evil(() => b.spike([side * edge, 0.42, 0.81], 0.11, 0.57), [side * edge, 0.33, 0.81]);
    }
  });

/** Open-air stage of a travelling troupe, 9 m wide, open to +z: planks on trestles, a painted backdrop, a curtain that is never drawn. */
export const stage = () => make(211, { k: 0.8, wobble: 0.015 }, (b) => {
  for (const x of [-4, 0, 4]) for (const z of [-1.7, 1.7]) b.pole([x, 0, z], [x, 0.8, z], 0.12, WOOD, { n: 3 });
  for (let i = 0; i < 5; i++) b.wood(8.9, 0.1, 0.76, [b.r.rr(-0.06, 0.06), 0.85, -1.6 + i * 0.8], undefined, i % 2 ? WOOD : PALE);
  for (let i = 0; i < 2; i++) b.wood(1.5, 0.12, 0.4, [-3.2, 0.24 + i * 0.28, 2.6 - i * 0.4], undefined, WOOD);
  // Backdrop: evening sky with a moon and two hills that lean a little
  for (const x of [-4.2, 4.2]) { b.pole([x, 0, -1.9], [x, 4.4, -1.9], 0.13, WOOD, { n: 3 }); b.add('shine', gem(), ['#f3b73c'], [x, 4.5, -1.9], undefined, 0.2); }
  b.pole([-4.4, 4.2, -1.9], [4.4, 4.2, -1.9], 0.09, WOOD, { n: 3 });
  b.add('detail', grid(4, 3, (u, v) => [u * 8 - 4, 0.9 + v * 3.2, -1.86 + 0.06 * sin(u * 19)]), ['#5f83b8'], undefined, undefined, 1, { to: [['#f4b38a'], (v) => 1 - (v.y - 0.9) / 2.6] });
  b.add('detail', disc(10), CREAM, [1.9, 3.2, -1.76], undefined, 0.45);
  for (const [x, r, c] of [[-1.9, 1.7, ['#6d9a5a']], [1.3, 1.25, ['#55834f']]]) b.add('detail', disc(10), c, [x, 0.95, -1.74 + r * 0.02], undefined, [r, r * 0.8, 1]);
  // The curtain hangs at both sides, above it a fringe
  for (const s of [-1, 1]) b.add('detail', grid(6, 2, (u, v) => [s * (4.1 - u * (0.95 + 0.4 * v * v)), 0.95 + v * 3.2, -1.5 + 0.14 * sin(u * 22)], s > 0), RED, undefined, undefined, 1, { to: [['#8c2434'], (v) => (sin(v.x * 23) > 0.2 ? 0.7 : 0)] });
  for (let i = 0; i < 9; i++) b.add('detail', disc(6), i % 2 ? RED : CREAM, [-3.9 + i * 0.975, 4.1, -1.42], undefined, [0.5, 0.42, 1]);
  for (let i = 0; i < 5; i++) b.add('shine', gem(), ['#ffe0a4'], [-3.2 + i * 1.6, 1.02, 1.8], undefined, 0.15, { glow: 0.7 });
  b.good(() => { for (let i = 0; i < 5; i++) b.flower([-3.8 + i * 1.8, 0.72, 2.04], 0.16); }, [0, 0.8, 1.9]);
  b.evil(() => { for (const x of [-4.2, 4.2]) b.spike([x, 4.4, -1.9], 0.14, 0.9); }, [0, 4.3, -1.9]);
});

/** Lane for spitting cherry stones, 14 m from -z to +z: a line to stand behind, ropes, a flag every few metres, one basket too many. */
export const lane = () => make(212, { k: 0.9, wobble: 0.01 }, (b) => {
  // Swept sand between two beams, thick enough for a slope
  b.add('detail', taper(3, 0.5, 14.4, 1), ['#f0dcae'], [0, -0.22, 0]); for (const e of [-1, 1]) b.wood(0.24, 0.5, 14.6, [e * 1.6, 0.1, 0], undefined, PALE);
  b.wood(3, 0.06, 0.3, [0, 0.3, -6.6], undefined, RED); for (const z of [-2, 2, 6]) b.wood(3, 0.05, 0.12, [0, 0.29, z], undefined, CREAM);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const z = -7 + i * 3.5, h = 1;
    b.pole([s * 1.6, 0, z], [s * 1.6, h, z], 0.08, PALE, { n: 3 });
    if (i < 4) b.add('detail', limb([[s * 1.6, h - 0.08, z], [s * 1.6, h - 0.3, z + 1.75], [s * 1.6, h - 0.08, z + 3.5]], 0.04, 2, 3), ROPE);
    if (s > 0) { b.pole([1.6, h, z], [1.6, h + 1.6, z], 0.06, PALE, { n: 3 }); b.add('detail', soup([[[1.6, h + 1.6, z], [1.6, h + 0.8, z], [2.9, h + 1.2, z]], [[1.6, h + 1.6, z], [2.9, h + 1.2, z], [1.6, h + 0.8, z]]]), i % 2 ? CREAM : ['#ff6f9c']); }
  }
  b.at([-2.6, 0, -6.4], [0, 0.3, 0], () => {
    b.add('detail', lathe([[0.3, 0], [0.45, 0.42], [0.4, 0.42], [0.3, 0.1]], 7), ['#c48b4e'], undefined, undefined, 1, { grain: true });
    for (let i = 0; i < 8; i++) { const a = i * 2.4, r = 0.11 * Math.sqrt(i); b.add('detail', gem(), ['#c4243c'], [sin(a) * r, 0.44 - r * 0.2, cos(a) * r], undefined, 0.14, { fin: GLAZE }); }
  });
  for (let i = 0; i < 6; i++) b.add('detail', gem(), CREAM, [b.r.rr(-1.1, 1.1), 0.31, b.r.rr(-4, 6.6)], undefined, 0.07);
});

/** Mouth of a steam vent, 3 m wide: a ring of baked stones around a dark hole. A boulder on top closes it. */
export const mouth = () => make(213, { k: 0.8 }, (b) => {
  const BAKED = ['#8a7466'];
  b.add('detail', lathe([[2.5, 0.02], [1.7, 0.42], [1.25, 0.46], [1, 0.2]], 14), BAKED, undefined, undefined, 1, { fin: ROCK_FIN, jitter: 0.08, tone: (v) => (Math.hypot(v.x, v.z) < 1.2 ? 0.45 : 1) });
  b.add('detail', disc(14), ['#17100e'], [0, 0.22, 0], [-PI / 2, 0, 0], 1.08);
  for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * PI + b.r.rr(-0.15, 0.15), s = b.r.rr(0.32, 0.55), r = b.r.rr(1.35, 1.75); b.rock([sin(a) * r, 0.35, cos(a) * r], [s, s * 0.8, s], i + 40, BAKED, i); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + 0.4; b.add('shine', gem(), ['#e8571c'], [sin(a) * 0.98, 0.26, cos(a) * 0.98], [0, a, 0], [0.22, 0.04, 0.05], { glow: 0.8 }); }
});

/** Baking oven of clay on a stone base, 2.4 m wide, its mouth to +z; the embers glow, bread cools on the board. In evil it is cold and cracked. */
export const oven = () => make(217, { k: 1, wobble: 0.02 }, (b) => {
  const CLAY = ['#dca06c'], SOOT = ['#3a2a22'];
  b.add('stone', taper(2.4, 0.85, 2.0, 0.95), STONE, [0, 0, 0]);
  b.add('stone', taper(2.55, 0.13, 2.3, 1), STONE, [0, 0.83, 0.1]);
  // Dome, a collar around the mouth, the mouth itself
  b.add('detail', ball(10, 5), CLAY, [0, 0.98, -0.1], undefined, [1.04, 1.02, 0.88], { tone: (v) => 0.82 + 0.24 * v.y, evil: (v) => { v.y *= 0.86; } });
  b.add('detail', limb([...Array(7)].map((_, i) => { const a = PI * i / 6; return [cos(a) * 0.46, 0.96 + sin(a) * 0.56, 0.74]; }), 0.13, 7, 4), ['#b9714a']);
  b.add('detail', disc(9), SOOT, [0, 0.98, 0.79], undefined, [0.42, 0.5, 1]);
  b.add('shine', disc(8), ['#ff8a2c'], [0, 1.03, 0.8], undefined, [0.29, 0.15, 1], { glow: 0.8, evil: (v) => { v.y *= 0.3; } });
  b.add('detail', pipe(0.2, 0.15, 0.72, 7), CLAY, [0, 1.78, -0.42]); b.add('detail', pipe(0.21, 0.21, 0.1, 7), ['#b9714a'], [0, 2.44, -0.42]);
  // Firewood in the arch below, a peel leaning at the side
  b.add('detail', disc(9), SOOT, [0, 0.12, 1.005], undefined, [0.62, 0.55, 1]);
  for (const [x, y] of [[-0.36, 0.13], [-0.12, 0.13], [0.12, 0.13], [0.36, 0.13], [-0.24, 0.33], [0, 0.33], [0.24, 0.33]]) { b.pole([x, y, 0.9], [x, y, 1.12], 0.11, WOOD, { n: 5, thin: 1 }); b.add('detail', disc(5), ['#f2cd8e'], [x, y, 1.125], undefined, 0.105); }
  b.pole([1.38, 0, 0.55], [1.24, 2.0, 0.1], 0.035, PALE, { n: 4 }); b.at([1.23, 2.12, 0.07], [-0.2, 0, 0.07], () => b.wood(0.36, 0.42, 0.04, [0, 0, 0], undefined, PALE));
  // Bread in front of the mouth
  b.good(() => { for (const [x, z, a] of [[-0.74, 0.98, 0.3], [0.72, 1.0, -0.4], [0.98, 0.78, 0.5]]) b.add('detail', ball(6, 4), ['#d08a3c'], [x, 1.03, z], [0, a, 0], [0.2, 0.12, 0.13], { tone: (v) => (sin(v.x * 9) > 0.6 ? 1.3 : 1) }); b.tuft([-1.25, 0, 0.7], 0.22, 0.34, 7); });
  b.evil(() => { b.spike([-0.9, 0.9, 0.9], 0.08, 0.5); b.spike([0.9, 0.9, 0.9], 0.08, 0.5); }, [0, 0.9, 0.9]);
});

/** The only tomato that ever ripened in the ashes: nearly a metre wide, tied to a stake twice as strong as it needs, with a fence of its own. In evil it is darker, bruised, and the fence shows its teeth. */
export const tomato = () => make(218, { k: 0.8 }, (b) => {
  const SKIN = ['#e3241b'], GREEN = ['#5f9a34'], RIPE = 0.46, H = 1.16, X = 0.12, Z = 0.2;
  // a heap of dark ash, the stake, its string
  b.add('detail', lathe([[0.62, 0], [0.42, 0.13], [0, 0.19]], 7), ['#4b4038'], undefined, undefined, 1, { fin: ROCK_FIN, jitter: 0.06 });
  b.pole([-0.16, 0, -0.26], [-0.12, 2.35, -0.24], 0.055, PALE, { n: 4 }); b.add('detail', limb([[-0.2, 1.72, -0.2], [-0.04, 1.75, -0.14], [0.02, 1.7, -0.24], [-0.1, 1.68, -0.32], [-0.2, 1.72, -0.2]], 0.026, 4, 3), ROPE);
  // the plant winds up the stake and bends over under the weight
  b.add('detail', limb([[0, 0.12, -0.05], [-0.2, 0.55, -0.12], [0, 1.05, -0.3], [-0.24, 1.5, -0.2], [-0.02, 1.86, -0.12], [0.12, 1.82, 0.12], [X, H + RIPE * 0.84, Z]], [0.05, 0.045, 0.04, 0.036, 0.034, 0.034, 0.045], 11, 3), GREEN);
  for (const [x, y, z, turn, k] of [[-0.2, 0.55, -0.1, 2.2, 0.9], [0.02, 0.95, -0.32, -2.6, 1], [-0.24, 1.42, -0.18, 1.7, 1.1], [0, 1.88, -0.14, -0.6, 0.85], [-0.12, 1.95, -0.16, 2.9, 1.05]]) b.at([x, y, z], [0, turn, 0], () => {
    for (const [a, l] of [[0, 1], [0.75, 0.7]]) b.add('detail', soup([[[0, 0, 0], [-0.1, 0.05, 0.22], [0, 0, 0.5]], [[0, 0, 0], [0, 0, 0.5], [0.1, 0.05, 0.22]]]), [LEAF, GREEN][a ? 1 : 0], undefined, [0.25, a, 0], k * l, { evil: (v) => { v.y -= v.z * 0.35; } });
  });
  // fat, ribbed, a little flat, with a star of leaves on top
  const N = 16; b.add('shine', grid(N, 7, (u, v) => { const a = u * 2 * PI, p = v * PI, r = sin(p) * (1 + 0.055 * cos(a * 5) * sin(p)), dip = 0.2 * Math.exp(-((sin(p) / 0.32) ** 2)); return [sin(a) * r, -cos(p) * 0.84 * (1 - dip), cos(a) * r]; }), SKIN, [X, H, Z], [0.06, 0, -0.05], RIPE, { glow: 0.1, tone: (v) => 0.9 + 0.16 * v.y, evil: (v) => { v.y *= 0.9; v.x *= 1 + 0.08 * sin(v.y * 9); } });
  for (let i = 0; i < 5; i++) b.at([X, H + RIPE * 0.7, Z], [0, i / 5 * 2 * PI, 0], () => b.add('detail', soup([[-0.06, 0.04, 0.04], [0.06, 0.04, 0.04], [0, 0, 0.36]]), GREEN));
  // a fence knee high, its boards a little out of line; one is painted red
  for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * 2 * PI, r = 0.95, h = 0.44 + 0.05 * sin(i * 2.7); b.at([sin(a) * r, 0, cos(a) * r], [0.05 * sin(i * 5), a, 0.06 * sin(i * 3.1)], () => b.add('detail', soup([[[-0.1, 0, 0], [0.1, 0, 0], [0.1, h, 0]], [[-0.1, 0, 0], [0.1, h, 0], [-0.1, h, 0]], [[-0.1, h, 0], [0.1, h, 0], [0, h + 0.13, 0]]]), i === 3 ? RED : CREAM, undefined, undefined, 1, { evil: (v) => { if (v.y > h) v.y += 0.22; } })); }
  b.add('detail', limb([...Array(10)].map((_, i) => { const a = (i + 0.5) / 9 * 2 * PI; return [sin(a) * 0.92, 0.27, cos(a) * 0.92]; }), 0.03, 9, 3), WOOD);
});
