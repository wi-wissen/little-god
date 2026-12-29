// Toys for the creature. They are loved and mended; the evil ones are the pride of a proud child.

import { abs, ball, cos, CREAM, disc, FUR, gem, GOLD, gores, grid, lathe, limb, make, max, PI, pipe, RED, ROPE, PEWTER, sin, slab, soup, UP, upright } from './kit.js';

/** Leather ball, 2.5 m, laced on one side. The evil one is dark and sodden. */
export const toy_ball = () => make(111, { k: 0.5 }, (b) => b.at([0, 1.25, 0], [0.32, 0.5, 0.42], () => {
  const R = 1.24, C = [['#e8483c'], ['#fff1d2'], ['#2f8fd0'], ['#ffc93a']];
  for (let i = 0; i < 4; i++) b.add('detail', gores(8, 7, i, 0.035, 4), C[i], undefined, undefined, R);
  b.add('shine', soup([...Array(8)].flatMap((_, i) => [...Array(5)].flatMap((__, j) => { const p = i / 8 * 2 * PI, at = (q, w) => [sin(q) * sin(p + w) * 0.973, -cos(q) * 0.99, sin(q) * cos(p + w) * 0.973], q0 = (j + 1.12) * PI / 7, q1 = q0 + 0.76 * PI / 7, w = 0.03; return [[at(q0, -w), at(q0, w), at(q1, w)], [at(q0, -w), at(q1, w), at(q1, -w)]]; }))), ['#8a5230'], undefined, undefined, R, { glow: 0.3 });
  for (const s of [-1, 1]) { b.add('shine', lathe([[0.27, 0], [0.2, 0.07], [0, 0.1]], 8), GOLD, [0, s * 1.19, 0], [s > 0 ? 0 : PI, 0, 0], 1, { evil: (v) => { if (v.y > 0.09) v.y = 0.4; } }); }
  for (let i = 0; i < 5; i++) { const q = 1.15 + i * 0.2, p = PI / 8; b.add('detail', slab([[-0.17, -0.03], [0.17, -0.03], [0.17, 0.03], [-0.17, 0.03]], 0.05), ROPE, [sin(q) * sin(p) * 1.25, cos(q) * 1.25, sin(q) * cos(p) * 1.25], [q - PI / 2, p, 0.12 * (i % 2 ? 1 : -1), 'YXZ']); }
  b.evil(() => { for (let i = 0; i < 8; i++) { const p = i / 8 * 2 * PI, u = i % 2 ? 0.6 : -0.6, d = [cos(u) * sin(p), sin(u), cos(u) * cos(p)]; b.at(d.map((q) => q * 1.18), [PI / 2 - u, p, 0], () => b.spike([0, 0, 0], 0.13, 0.42)); } });
}));

/** Cuddly bear with one lop ear, a patch and a scarf, 3 m, sitting. Evil: straightened ears, tin smile, amber eyes. */
export const toy_teddy = () => make(112, { fin: FUR, k: 0.45 }, (b) => {
  const FUR = ['#d99a55'], SOFT = ['#f6d7a4'], PATCH = ['#e8607a'];
  b.add('detail', ball(9, 5), FUR, [0, 0.98, 0], undefined, [0.92, 1, 0.78], { to: [SOFT, (v) => (v.z > 0.55 && abs(v.x) < 0.7 && v.y < 0.6 ? 1 : 0)] });
  b.at([0, 2.24, 0.04], [0, 0.12, 0.09], () => {
    b.add('detail', ball(9, 5), FUR, undefined, undefined, [0.74, 0.64, 0.64]);
    b.add('detail', ball(6, 4), SOFT, [0, -0.16, 0.5], undefined, [0.34, 0.25, 0.28]); b.add('detail', gem(), ['#4a2c22'], [0, 0, 0.77], undefined, [0.12, 0.09, 0.08]);
    b.add('detail', ball(6, 3), FUR, [-0.6, 0.5, 0], [0, 0, 0.5], [0.27, 0.3, 0.13], { evil: (v) => { v.y = v.y * 1.5 + 0.3; v.x *= 1 - max(0, v.y) * 0.4; } });
    b.add('detail', ball(6, 3), PATCH, [0.68, 0.32, 0.05], [0.3, 0, -1.45], [0.24, 0.34, 0.12], { evil: (v) => { const { x, y } = v; v.x = x - 0.6; v.y = y * 1.2 + 0.7; } });
    b.add('shine', disc(7), ['#3b2a26'], [-0.27, 0.13, 0.59], [-0.2, -0.45, 0], 0.115, { glow: 0.12, evil: (v) => { v.y = v.y * 0.42 + v.x * -0.35; v.x *= 1.35; } });
    b.add('shine', disc(7), ['#2f7fb8'], [0.27, 0.13, 0.59], [-0.2, 0.45, 0], 0.145, { glow: 0.12, evil: (v) => { v.y = v.y * 0.36 + v.x * 0.35; v.x *= 1.1; } });
    // Smile with stitches
    b.add('detail', limb([[-0.24, -0.2, 0.7], [-0.08, -0.29, 0.765], [0.08, -0.29, 0.765], [0.24, -0.2, 0.7]], 0.02, 3, 3), ['#5a3424'], undefined, undefined, 1, { evil: (v) => { v.x *= 1.35; v.y += abs(v.x) * 0.3 - 0.02; v.z -= abs(v.x) * 0.25 - 0.03; } });
  });
  for (const s of [-1, 1]) {
    b.add('detail', ball(6, 4), FUR, [s * 0.92, 1.2, 0.18], [-0.45, 0, s * 0.62], [0.27, 0.62, 0.27]);
    b.add('detail', ball(6, 4), FUR, [s * 0.52, 0.3, 0.82], [0, s * 0.28, 0], [0.31, 0.32, 0.66]);
    b.add('detail', disc(7), s > 0 ? PATCH : SOFT, [s * 0.69, 0.31, 1.45], [0, s * 0.28, 0], [0.2, 0.21, 1]);
  }
  // Heart on the chest, scarf around the neck
  b.add('detail', slab([[0, -0.2], [0.2, 0.04], [0.17, 0.16], [0.07, 0.17], [0, 0.09], [-0.07, 0.17], [-0.17, 0.16], [-0.2, 0.04]], 0.04), PATCH, [-0.3, 1.22, 0.7], [-0.25, -0.35, 0.1], 1);
  b.add('detail', pipe(0.68, 0.6, 0.24, 9), ['#2f8fd0'], [0, 1.62, 0.04], [0.1, 0, 0], [1, 1, 0.92]);
  b.add('detail', grid(1, 3, (u, v) => [0.25 + u * 0.26 + v * 0.06, 1.72 - v * 0.75, 0.66 + 0.2 * sin(v * 2.2)]), ['#2f8fd0'], undefined, undefined, 1, { to: [CREAM, (v) => (v.y < 1.1 ? 1 : 0)] });
  b.evil(() => { for (const x of [-0.42, -0.14, 0.14, 0.42]) b.spike([x, 1.76, 0.6 - x * x * 0.7], 0.06, 0.26, [1.2, 0, 0]); }, [0, 1.7, 0.4]);
});

/** Straw doll with a hat of flowers, 3 m. In evil a crowned puppet stuck with needles. */
export const toy_doll = () => make(113, { k: 0.45 }, (b) => {
  const S = ['#f2c860'], T = ['#e2ab42'], tie = (y, r, p = [0, 0, 0]) => b.add('detail', pipe(r, r, 0.12, 8), RED, [p[0], y, p[2]]);
  const straw = { ...UP, tone: (v) => 0.86 + 0.24 * abs(sin(Math.atan2(v.x, v.z) * 4)) };
  b.add('detail', upright(lathe([[0.86, 0], [0.7, 0.3], [0.44, 0.85], [0.2, 1.18]], 10), 1.3, 4), S, undefined, undefined, 1, { ...straw, evil: (v) => { if (v.y < 0.1) v.y = 0.14 + 0.14 * cos(Math.atan2(v.x, v.z) * 6); } });
  b.tuft([0, 0.02, 0], 0.66, 0.3, 6, T);
  b.add('detail', upright(lathe([[0.2, 1.14], [0.34, 1.5], [0.3, 1.82], [0.15, 1.95]], 8), 1, 3), T, undefined, undefined, 1, straw); tie(1.1, 0.24); tie(1.9, 0.18);
  for (const s of [-1, 1]) {
    b.add('detail', limb([[s * 0.15, 1.72, 0], [s * 0.75, 1.62, 0.08], [s * 1.12, 1.9, 0.12]], [0.15, 0.13, 0.1, 0.12, 0.2], 3, 6), S, undefined, undefined, 1, { grain: true });
  }
  b.at([0, 2.28, 0], [0, 0, 0.1], () => {
    b.add('detail', ball(8, 5), S, undefined, undefined, [0.42, 0.44, 0.4]);
    for (const s of [-1, 1]) { b.add('shine', disc(6), ['#5a3424'], [s * 0.16, 0.02, 0.385], [0, s * 0.35, 0], 0.062, { glow: 0.15, evil: (v) => { v.y = v.y * 0.6 + v.x * s * 0.4; v.x *= 1.5; } }); b.add('detail', disc(5), ['#ff9a86'], [s * 0.24, -0.13, 0.335], [0.2, s * 0.6, 0], 0.065); }
    b.add('detail', limb([[-0.12, -0.15, 0.385], [0, -0.21, 0.395], [0.12, -0.15, 0.385]], 0.016, 3, 3), ['#a8402c']);
    // Straw hat, which turns into a crown
    b.at([0, 0.22, -0.04], [-0.3, 0, 0], () => {
      b.add('detail', upright(lathe([[0.66, 0.04], [0.4, 0.06], [0.36, 0.3], [0.2, 0.42], [0, 0.44]], 8), 1, 3), T, undefined, undefined, 1, { ...UP, evil: (v) => { const r = Math.hypot(v.x, v.z); if (r > 0.5) { v.x *= 0.6; v.z *= 0.6; } else if (v.y > 0.2) { v.y += 0.25; } } });
      b.add('detail', pipe(0.41, 0.385, 0.1, 8), RED, [0, 0.07, 0]);
      b.good(() => { for (let i = 0; i < 3; i++) b.flower([0.3 + i * 0.05, 0.14, 0.32 - i * 0.14], 0.09); }, [0, 0.1, 0]);
      b.evil(() => { for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; b.spike([sin(a) * 0.4, 0.1, cos(a) * 0.4], 0.09, i % 2 ? 0.45 : 0.62, [cos(a) * 0.22, 0, -sin(a) * 0.22]); } }, [0, 0.05, 0]);
    });
  });
  b.add('detail', slab([[0, -0.16], [0.16, 0.03], [0.13, 0.13], [0.05, 0.14], [0, 0.07], [-0.05, 0.14], [-0.13, 0.13], [-0.16, 0.03]], 0.05), RED, [0.08, 1.6, 0.34], [-0.05, 0.2, 0]);
  b.evil(() => { for (const [x, y, r] of [[-0.12, 1.45, 0.9], [0.3, 1.35, -0.7]]) { b.pole([x, y, 0.25], [x - r * 0.4, y + 0.35, 0.95], 0.025, [PEWTER, PEWTER]); } }, [0, 1.4, 0]);
});
