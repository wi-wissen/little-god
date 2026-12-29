// Flags and posts that tell something: families on the move, tasks of the creature, building sites, ways.

import { abs, ball, cos, CREAM, disc, flat, gem, GOLD, grid, IRON, lathe, limb, make, max, min, mirror, PALE, PI, pipe, RED, ROPE, round, sin, slab, soup, STONE, WOOD } from './kit.js';

/** Stones and grass at the foot of a pole. */
function foot(b, r = 0.35, s = 1) {
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; b.rock([sin(a) * r, 0.1 * s, cos(a) * r], [0.27 * s, 0.2 * s, 0.24 * s], i + 3, STONE, i); }
  b.good(() => { b.tuft([-r, 0, r * 0.8], 0.2 * s, 0.35 * s, 6); b.flower([-r * 1.1, 0.32 * s, r], 0.075 * s); b.flower([r * 0.6, 0.26 * s, r * 1.4], 0.07 * s); });
}

/** Family flag: house and heart on a patched cloth, tied to a walking staff with the bundle, the pan and the shoes. */
export const flag_migrants = () => make(121, { k: 0.8 }, (b) => {
  b.pole([0, 0, 0], [0.05, 3.5, 0], 0.065, WOOD, { n: 6 }); foot(b, 0.24, 0.8);
  b.add('detail', grid(5, 3, (u, v) => [0.06 + u * 1.55, 3.35 - v * 1.05 - 0.12 * u + (u === 1 ? 0.12 * (v - 0.5) : 0), 0.14 * sin(u * 5.2 + v) * u]), ['#fff0cf'], undefined, undefined, 1, { to: [['#ef8c3a'], (v) => (v.x > 1.3 || v.x < 0.1 ? 1 : 0)], evil: (v) => { v.x *= 1.15; if (v.x > 1.6) v.y += (v.y - 2.7) * 0.7; } });
  const wave = (x, y) => 0.14 * sin(x / 1.55 * 5.2 + (3.35 - y) / 1.05) * x / 1.55;
  for (const s of [-1, 1]) {
    const on = (pts, c, o) => { const g = flat(pts), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, wave(p.getX(i), p.getY(i)) + s * 0.03); b.add('detail', g, c, undefined, undefined, 1, { ...o, evil: (v) => { o?.evil?.(v); v.x *= 1.15; } }); };
    on([[0.42, 2.5], [1, 2.45], [1, 2.8], [0.42, 2.84]], ['#d9503f']); on([[0.32, 2.82], [1.1, 2.76], [0.72, 3.16]], ['#2f86c4'], { evil: (v) => { if (v.y > 3) v.y += 0.12; } }); on([[0.64, 2.48], [0.78, 2.47], [0.78, 2.7], [0.64, 2.71]], ['#ffd873'], { glow: 0.5 });
  }
  // Bundle on its stick, held by a thong
  b.pole([-0.75, 1.62, 0.28], [0.42, 1.98, -0.1], 0.035, PALE); b.at([-0.62, 1.2, 0.24], 0.3, () => {
    b.add('detail', ball(8, 5), ['#e5573f'], undefined, undefined, [0.36, 0.31, 0.33], { to: [CREAM, (v) => (sin(v.x * 9) * sin(v.y * 9 + 1) * sin(v.z * 9) > 0.3 ? 1 : 0)] });
    for (const s of [-1, 1]) b.add('detail', soup([[[0, 0.27, 0], [s * 0.26, 0.5, 0.06], [s * 0.08, 0.53, -0.02]], [[0, 0.27, 0], [s * 0.3, 0.33, 0.1], [s * 0.26, 0.5, 0.06]]]), ['#e5573f']);
    b.add('detail', pipe(0.09, 0.05, 0.22, 5), ['#c23f2e'], [0, 0.26, 0]);
  });
  b.at([0.3, 1.96, -0.02], [0, 0.2, 0], () => { b.pole([0, 0, 0], [0.02, -0.34, 0.02], 0.02, IRON); b.add('shine', lathe([[0, 0], [0.17, 0.01], [0.2, 0.07]], 8), ['#c9773c'], [0.02, -0.52, 0], [PI / 2, 0, 0]); });
  // A pair of small shoes, waiting
  for (const x of [0, 0.16]) b.at([0.42 + x, 0, 0.42 + x * 0.3], 0.3, () => { b.add('detail', ball(6, 3), ['#a5542e'], [0, 0.05, 0.03], undefined, [0.065, 0.055, 0.12]); b.add('detail', pipe(0.055, 0.065, 0.12, 5), ['#a5542e'], [0, 0.05, -0.04]); });
  b.add('shine', ball(6, 4), GOLD, [0.05, 3.55, 0], undefined, 0.11, { evil: (v) => { if (v.y > 0.3) v.y *= 4; } });
});

// ---------------------------------------------------------------- tasks of the creature

const bar = (a, b, w) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), x = -dy / l * w, y = dx / l * w; return [[a[0] + x, a[1] + y], [a[0] - x, a[1] - y], [b[0] - x, b[1] - y], [b[0] + x, b[1] + y]]; };
const leafy = (x, y, a, l, w) => [[0, 0], [w, l * 0.45], [0, l], [-w, l * 0.45]].map(([p, q]) => [x + p * cos(a) + q * sin(a), y - p * sin(a) + q * cos(a)]);
/** Cloth: colours, form of the lower edge (0–1 → extra length), symbol as cut-outs [points, colour?] in a square from -1 to 1. */
const ROLES = [
  { c: ['#4fb4ea'], edge: (u) => 0.75 * abs(u) ** 1.2 - 0.1, sign: [[mirror([[0, 0.12], [0.16, 0.2], [0.5, 0.62], [1.05, 0.72], [0.82, 0.36], [0.62, 0.04], [0.22, -0.2], [0.12, -0.42], [0.3, -0.86], [0, -0.68]])]] },
  { c: ['#f0a92c'], edge: (u) => 0.45 * (1 - u * u), sign: [[bar([0, -0.95], [0, 0.35], 0.07)], [leafy(0, 0.26, 0, 0.72, 0.21)], ...[0, 1, 2].flatMap((i) => [-1, 1].map((s) => [leafy(s * 0.05, 0.14 - i * 0.36, s * 0.8, 0.68, 0.19)]))] },
  { c: ['#8a5fc4'], edge: (u) => (round((u + 1) * 2.5) % 2 ? 0.34 : 0), sign: [[bar([-0.72, -0.8], [0.28, 0.32], 0.11), ['#c98a4c']], [bar([-0.22, 0.72], [0.78, -0.16], 0.27)], [bar([-0.36, 0.86], [-0.2, 0.7], 0.17)]] },
  { c: ['#ff6f91'], edge: (u) => 0.16 + 0.16 * cos(u * 3 * PI), sign: [[[...Array(12)].map((_, i) => { const a = i / 12 * 2 * PI; return [sin(a) * 0.82, cos(a) * (cos(a) > 0 ? 0.78 : 0.95)]; })], ...[-1, 1].map((s) => [[[s * 0.16, 0.16], [s * 0.34, 0.4], [s * 0.56, 0.18], [s * 0.35, 0.24]], ['#5a2a3e']]), [[[-0.5, -0.16], [-0.25, -0.3], [0.25, -0.3], [0.5, -0.16], [0.3, -0.62], [0, -0.74], [-0.3, -0.62]], ['#5a2a3e']]] },
  { c: ['#d63a30'], edge: (u) => 0.85 * (1 - abs(u)), sign: [-1, 1].flatMap((s) => [[[...bar([-s * 0.5, -0.52], [s * 0.62, 0.62], 0.1).slice(0, 2), [s * 0.62 + s * 0.07, 0.55], [s * 0.86, 0.88], [s * 0.55, 0.7]]], [bar([-s * 0.76, -0.38], [-s * 0.36, -0.74], 0.075), ['#ffc93a']], [bar([-s * 0.86, -0.9], [-s * 0.56, -0.58], 0.075), ['#8a4a26']]]) },
];
/** 6 m standard with a big sign. The shape of its cloth and the colour differ for each task. */
export const flag_role = (variant = 0) => {
  const v = min(4, variant), q = ROLES[v];
  return make(131 + v, { k: 0.5 }, (b) => {
    b.pole([0, 0, -0.32], [0, 5.9, -0.32], 0.13, ['#f3e2c0'], { n: 6 }); b.at([0, 0, -0.32], 0, () => foot(b, 0.42, 1.5));
    for (const y of [1.1, 1.6]) b.add('shine', pipe(0.16, 0.16, 0.12, 6), GOLD, [0, y, -0.32]);
    b.pole([0, 5.3, -0.4], [0, 5.3, 0.06], 0.07, GOLD, { n: 4 });
    b.at([0, 5.3, 0], 0, () => {
      b.pole([-1.5, 0, 0], [1.5, 0, 0], 0.08, GOLD, { thin: 1 }); for (const s of [-1, 1]) { b.add('shine', gem(), GOLD, [s * 1.55, 0, 0], undefined, [0.2, 0.15, 0.15], { evil: (p) => { p.x *= 1.5; } }); }
      const long = (p) => { p.y -= 0.32 * max(0, -p.y - 1.9) * (1 + abs(p.x)); };
      const cloth = (u, w) => [u * 1.28, -w * 2.45 - w ** 4 * q.edge(u), 0.05 * sin(w * 5)];
      b.add('detail', grid(10, 3, (a, w) => cloth(a * 2 - 1, w)), q.c, undefined, undefined, 1, { evil: long, tone: (p) => (abs(p.x) > 1.2 ? 0.8 : 1.05) });
      for (const s of [-1, 1]) b.add('detail', grid(10, 1, (a, w) => { const u = a * 2 - 1, p = cloth(u, 1); return [p[0], p[1] + (1 - w) * 0.14, p[2] + s * 0.02]; }), ['#ffe9a8'], undefined, undefined, 1, { evil: long });
      for (const [pts, c] of q.sign) b.add('shine', slab(pts, c ? 0.3 : 0.24), c || ['#fff6de'], [0, -1.28, 0.03], undefined, 0.98, { glow: c ? 0.08 : 0.22 });
    });
    b.add('shine', ball(6, 4), GOLD, [0, 6.02, -0.32], undefined, 0.2, { evil: (p) => { if (p.y > 0.3) p.y *= 4.5; else p.x *= 0.8; } });
  });
};

/** Marks a chosen place: pennant with a little house, pegs with a string, a mallet on the stone. */
export const flag_site = () => make(141, { k: 0.9 }, (b) => {
  b.pole([0, 0, 0], [0, 3.1, 0], 0.07, ['#fbefd6'], { n: 6 }); for (const y of [0.5, 1.1]) b.add('detail', pipe(0.078, 0.076, 0.28, 6), RED, [0, y, 0]);
  const f = (x) => 0.1 * sin(x * 4) * x, long = (v) => { v.x *= 1.2; };
  b.add('detail', grid(5, 2, (u, v) => { const x = u * 1.75; return [x + 0.05, 2.95 - v * 1.1 * (1 - u * 0.72) - u * 0.36, f(x)]; }), ['#ff8a2f'], undefined, undefined, 1, { evil: long });
  b.add('shine', slab([[0.2, 2.2], [0.68, 2.2], [0.68, 2.46], [0.8, 2.46], [0.44, 2.78], [0.08, 2.46], [0.2, 2.46]], 0.14), ['#fff6de'], [0.1, -0.04, 0.05], undefined, 1, { glow: 0.2, evil: long });
  b.add('shine', ball(6, 4), GOLD, [0, 3.16, 0], undefined, 0.12, { evil: (v) => { if (v.y > 0.3) v.y *= 4; } });
  const P = [[-0.9, 0.75], [0.95, 0.75], [0.95, -0.75], [-0.9, -0.75]];
  P.forEach(([x, z], i) => { b.pole([x, 0, z], [x * 1.04, 0.5, z * 1.04], 0.045, PALE, { evil: (v) => { v.y *= 1.6; } }); const [X, Z] = P[(i + 1) % 4]; b.add('detail', limb([[x, 0.4, z], [(x + X) / 2, 0.32, (z + Z) / 2], [X, 0.4, Z]], 0.018, 4, 3), ROPE, undefined, undefined, 1, { evil: (v) => { v.y *= 1.6; } }); });
  b.rock([0.42, 0.13, 0.28], [0.34, 0.2, 0.28], 5); b.pole([0.2, 0.34, 0.36], [0.62, 0.4, 0.2], 0.03, PALE); b.add('detail', pipe(0.09, 0.09, 0.26, 6), WOOD, [0.62, 0.3, 0.09], [0.4, 0, 0]);
  b.rock([-0.34, 0.1, 0.2], [0.24, 0.16, 0.2], 6); b.good(() => { b.tuft([-0.3, 0, -0.3], 0.14, 0.24, 6); b.flower([-0.34, 0.2, -0.3], 0.055); });
});

/** Board with the plan of a house, under a small roof, with a plumb line and a pencil. */
export const blueprint_post = () => make(142, { k: 1 }, (b) => {
  const INK = ['#2f6fa8'], up = (v) => { if (v.y > 2) v.y += (v.y - 2) * 1.1; };
  for (const s of [-1, 1]) b.pole([s * 0.82, 0, -0.05], [s * 0.78, 2.2, -0.05], 0.075, WOOD, { n: 6 });
  b.at([0, 1.32, 0], [-0.14, 0, 0], () => {
    b.wood(1.5, 1.02, 0.06, [0, 0, -0.04], undefined, WOOD); b.add('detail', grid(4, 2, (u, v) => [(u - 0.5) * 1.34, (v - 0.5) * 0.9, 0.03 + 0.05 * (abs(u - 0.5) * 2) ** 3]), ['#f9edcf']);
    for (const s of [-1, 1]) b.add('detail', pipe(0.06, 0.06, 0.94, 6), ['#efd9a6'], [s * 0.68, -0.47, 0.07]);
    const line = (p, q, w = 0.014) => { const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d), n = [-d[1] / l * w, d[0] / l * w]; return [[[p[0] + n[0], p[1] + n[1], 0], [p[0] - n[0], p[1] - n[1], 0], [q[0] - n[0], q[1] - n[1], 0]], [[p[0] + n[0], p[1] + n[1], 0], [q[0] - n[0], q[1] - n[1], 0], [q[0] + n[0], q[1] + n[1], 0]]]; };
    const L = [[-0.36, -0.3], [0.22, -0.3], [0.22, 0.02], [0.32, 0.02], [-0.07, 0.34], [-0.46, 0.02], [-0.36, 0.02], [-0.36, -0.3]];
    b.add('shine', soup([...L.slice(1).flatMap((p, i) => line(L[i], p)), ...line([-0.36, 0.02], [0.22, 0.02]), ...line([-0.14, -0.3], [-0.14, -0.08]), ...line([-0.14, -0.08], [0, -0.08]), ...line([0, -0.08], [0, -0.3]), ...line([0.4, -0.3], [0.4, 0.34], 0.008), ...line([0.36, -0.3], [0.44, -0.3], 0.008), ...line([0.36, 0.34], [0.44, 0.34], 0.008), ...line([-0.36, -0.37], [0.22, -0.37], 0.008)]), INK, [0, 0, 0.055], undefined, 1, { glow: 0.12 });
    b.add('detail', disc(6), RED, [-0.52, 0.32, 0.075], undefined, 0.045);
  });
  // Small shingle roof
  for (const s of [-1, 1]) b.add('roof', grid(3, 1, (u, v) => [(u - 0.5) * 2.1, 2.5 - (1 - v) * 0.42 - 0.05 * sin(u * PI), s * (1 - v) * 0.5 - 0.05, u * 2.1, v * 0.7]), 'roof', undefined, undefined, 1, { uv: true, evil: up });
  for (const s of [-1, 1]) b.add('detail', flat([[-0.45, 0], [0.45, 0], [0, 0.4]]), PALE, [s * 0.82, 2.09, -0.05], [0, PI / 2, 0], 1, { evil: (v) => { v.y *= 2.1; } }); b.pole([-1.1, 2.5, -0.05], [1.1, 2.5, -0.05], 0.06, ['#cf7146'], { thin: 1 });
  b.at([1.02, 2.1, 0.1], 0, () => { b.pole([0, 0, 0], [0, -1.15, 0], 0.012, ROPE); b.add('shine', gem(), ['#d99a3c'], [0, -1.24, 0], undefined, [0.06, 0.13, 0.06]); });
  for (const s of [-1, 1]) b.rock([s * 0.84, 0.08, 0.02], [0.22, 0.16, 0.2], 4 + s); b.at([-0.45, 0, 0.35], 0.5, () => { for (let i = 0; i < 2; i++) b.add('stone', brick(), STONE, [i * 0.1, 0.1 + i * 0.2, 0], [0, i * 0.5, 0]); });
  b.good(() => { b.tuft([0.6, 0, 0.3], 0.18, 0.3, 7); b.flower([0.62, 0.3, 0.36], 0.06); b.flower([0.5, 0.22, 0.42], 0.05); });
});
const brick = () => slab([[-0.24, -0.1], [0.24, -0.1], [0.24, 0.1], [-0.24, 0.1]], 0.28);

/** Three boards pointing three ways; a nest on top, or a crow's bare hook. */
export const signpost = () => make(143, { k: 0.9 }, (b) => {
  b.pole([0, 0, 0], [0.08, 2.75, 0], 0.11, WOOD, { n: 7 }); foot(b, 0.26, 0.9);
  const arrow = (l, h) => [[-0.22, -h], [l, -h], [l + 0.28, 0], [l, h], [-0.22, h], [-0.12, 0]];
  [[2.15, 0.1, 1.05, ['#2f8fd0'], 0], [1.72, PI + 0.35, 0.95, ['#ffc93a'], 1], [1.3, 1.25, 0.8, ['#ef7a4a'], 2]].forEach(([y, a, l, c, i]) => b.at([0.05, y, 0], [0, a, [0.05, -0.06, 0.08][i]], () => {
    b.add('detail', slab(arrow(l, 0.17), 0.09), c, [0, 0, 0.12], undefined, 1, { grain: true, evil: (v) => { if (v.x > l + 0.1) v.x += 0.25; } });
    for (const s of [0, 1]) { const z = s ? 0.172 : 0.068, sign = [[[0, -0.09], [0.14, 0.1], [0.28, -0.09]], [[0, 0.06], [0.09, -0.08], [0.18, 0.06], [0.27, -0.08], [0.34, 0.06], [0.2, 0.02], [0.12, 0.02]], [[0.02, -0.08], [0.3, -0.08], [0.3, 0.02], [0.16, 0.11], [0.02, 0.02]]][i]; b.add('shine', flat(sign), ['#fff6de'], [0.12, 0, z], undefined, 1, { glow: 0.15 }); b.add('shine', flat([[0.55, -0.035], [l - 0.06, -0.035], [l - 0.06, 0.03], [0.55, 0.03]]), ['#fff6de'], [0, 0, z]); }
  }));
  b.at([0.08, 2.72, 0], 0, () => {
    b.add('detail', lathe([[0.08, 0], [0.24, 0.08], [0.27, 0.17], [0.19, 0.12], [0, 0.08]], 8), ['#a87a44'], undefined, undefined, 1, { evil: (v) => { const r = Math.hypot(v.x, v.z); if (r > 0.2) { v.y += 0.12 + 0.12 * sin(Math.atan2(v.x, v.z) * 4); } } });
    for (let i = 0; i < 3; i++) b.add('detail', ball(5, 3), ['#d6eef2'], [sin(i * 2.1) * 0.08, 0.14, cos(i * 2.1) * 0.08], undefined, [0.05, 0.07, 0.05], { glow: 0.2 });
  });
  b.at([-0.52, 1.6, -0.17], 0, () => b.lantern(0.8));
});
