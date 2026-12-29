// Building sites and what is left of buildings.

import { abs, cos, CREAM, DARK, disc, gem, GLOW, grid, lathe, LEAF, lump, make, max, min, PALE, PI, pipe, RED, ROPE, round, sin, slab, soup, STONE, taper, WOOD } from './kit.js';

// size, height, storeys, posts per side
const SITES = [[6, 5, 2, 2], [10, 8, 2, 2], [16, 12, 3, 2], [26, 18, 3, 3]];
/** Scaffold around a building of the given size. The middle stays free for the growing walls. */
export const scaffold = (variant = 0) => {
  const v = min(3, variant), [size, H, floors, n] = SITES[v], R = size / 2 + 0.5, t = 0.09 + v * 0.045, N = v > 1 ? { n: 4, thin: 1 } : { thin: 1 }, W = 0.9 + v * 0.25;
  return make(151 + v, { wobble: 0.04 + v * 0.02 }, (b) => {
    const f = [...Array(floors)].map((_, i) => H * (i + 1) / (floors + 0.45)), side = (a, fn) => b.at([0, 0, 0], a * PI / 2, fn);
    for (let a = 0; a < 4; a++) side(a, () => {
      for (let i = 0; i < n; i++) {
        const x = (i / n * 2 - 1) * R, h = H * b.r.rr(0.93, 1.06);
        b.pole([x, 0, R], [x + b.r.rr(-0.1, 0.1), h, R], t, WOOD, { evil: (q) => { if (q.y > h * 0.5) q.y += H * (i ? 0.08 : 0.2); }, n: 5 - (v > 1), thin: 0.75 });
        b.evil(() => b.spike([x, h + H * (i ? 0.07 : 0.19), R], t * 0.95, 0.7 + v * 0.45), [x, h, R]);
        if (!i) b.good(() => b.add('detail', grid(2, 1, (u, w) => [u * (1.1 + v * 0.35), (0.5 - w) * (0.7 + v * 0.2) * (1 - u), 0.12 * sin(u * 4)]), [['#ff5d73'], ['#ffd23f'], ['#3fa7e0'], ['#7ccf4f']][a], [x, h - 0.5, R]), [x, h * 0.95, R]);
      }
      f.forEach((y, j) => {
        b.pole([-R - 0.3, y - 0.12, R + t], [R + 0.3, y - 0.12, R + t], t * 0.8, WOOD, N);
        // Walkway: two boards, not quite in line
        for (const k of [0, 1]) b.wood(size + (k ? 0.7 : 1.5), 0.08 + v * 0.02, W * 0.46, [b.r.rr(-0.2, 0.2), y + 0.02 * k, R - W * (0.27 + k * 0.5)], [0, b.r.rr(-0.006, 0.006), 0], PALE, { hide: '-x+x', jitter: 0.1 });
        if (a % 2 || j < 1) b.pole([-R, y + 0.9, R + t * 0.5], [R, y + 0.95, R + t * 0.5], t * 0.5, ROPE, { n: 3, thin: 1 });
      });
      // One brace per side, turning around the building
      const y0 = a % 2 ? 0.1 : f[0], y1 = a % 2 ? f[0] : f[min(1, floors - 1)]; b.pole([-R, y0, R + t], [n > 2 ? -R / 3 : R * 0.1, y1, R + t], t * 0.7, WOOD, N);
      b.pole([R, y0, R + t], [n > 2 ? R / 3 : R * 0.1, y1, R + t], t * 0.7, WOOD, N);
    });
    // Ladders from floor to floor
    f.forEach((y, j) => { const y0 = j ? f[j - 1] : 0, a = j % 2, h = y - y0 + 0.8, x = (j % 2 ? -1 : 1) * size * 0.22, z = R - W * 0.5, l = 0.3 + v * 0.07; b.at([x, y0, z], [-0.02, 0, a ? 0.12 : -0.12], () => { for (const s of [-1, 1]) b.pole([s * l, 0, 0.06], [s * l, h, 0.06], 0.05 + v * 0.015, PALE, { n: 3 }); const m = 4; for (let i = 1; i <= m; i++) b.add('detail', grid(1, 1, (u, w) => [(u * 2 - 1) * l, i / (m + 0.6) * h + (w - 0.5) * 0.1, 0.06]), WOOD); }); });
    // Crane with a treadwheel pulley and a stone on the rope
    const top = f.at(-1), s = 0.8 + v * 0.42; b.at([R - W * 0.5, top, -R + W * 0.6], 0.75, () => {
      b.pole([0, 0, 0], [0, 2.1 * s, 0], 0.13 * s, WOOD); b.pole([-0.9 * s, 2.35 * s, 0], [2.3 * s, 2.75 * s, 0], 0.1 * s, WOOD); b.pole([0, 1.1 * s, 0], [1.2 * s, 2.55 * s, 0], 0.07 * s, WOOD);
      b.add('detail', slab([...Array(8)].map((_, i) => [cos(i / 4 * PI) * 0.34 * s, sin(i / 4 * PI) * 0.34 * s]), 0.16 * s), RED, [2.15 * s, 2.5 * s, 0]);
      b.pole([2.45 * s, 2.5 * s, 0], [2.45 * s, 0.1 * s - top * 0.35, 0], 0.03 * s, ROPE, { n: 3, thin: 1 });
      b.at([2.45 * s, -top * 0.35 - 0.6 * s, 0], 0.4, () => { b.add('stone', taper(0.95 * s, 0.6 * s, 0.7 * s, 0.94), STONE); for (const x of [-1, 1]) b.pole([x * 0.46 * s, 0.58 * s, 0], [0, 1.05 * s, 0], 0.03 * s, ROPE, { n: 3 }); });
      b.add('stone', taper(0.7 * s, 0.5 * s, 0.6 * s, 0.9), STONE, [-0.95 * s, 1.75 * s, 0]);
    });
    // Life on the site: bucket and mortar on the boards, stones and beams below, a cat that supervises everything
    b.at([-size * 0.2, f[0] + 0.1, R - W * 0.5], 0, () => { b.add('detail', pipe(0.2, 0.27, 0.42, 7), WOOD); b.add('detail', disc(7), CREAM, [0, 0.36, 0], [-PI / 2, 0, 0], 0.25); }, { s: 1 + v * 0.2 });
    b.at([size * 0.36, 0, R + 0.9 + v * 0.3], 0.3, () => { for (let i = 0; i < 3; i++) b.add('stone', taper(0.62, 0.32, 0.42, 0.95), STONE, [(i % 2) * 0.68 - 0.3 + (i > 1 ? 0.35 : 0), i > 1 ? 0.32 : 0, 0.05 * i], [0, i * 0.1, 0]); }, { s: 1 + v * 0.25 });
    if (v < 3) b.at([-size * 0.08, f.at(-1) + 0.08, R - W * 0.5], 0.4, () => b.cat()); else b.at([-size * 0.08, f[0] + 0.08, R - W * 0.5], 0.4, () => b.cat());
    b.evil(() => { for (const x of [-1, 1]) b.add('detail', gem(), GLOW, [x * R, f[0] + 0.5, R + 0.25], undefined, [0.16 + v * 0.05, 0.4 + v * 0.1, 0.16 + v * 0.05], { glow: 0.9 }); }, [0, f[0], R]);
  });
};

/** What is left of a house: 0 corner with a window, 1 fallen columns, 2 heap with a broken roof. */
export const rubble = (variant = 0) => {
  const v = min(2, variant);
  return make(161 + v, { wobble: 0.03 }, (b) => {
    const { rr } = b.r, WALL = ['#f7e6c6'], stones = (n, R, s, seed) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, q = R * Math.sqrt((i + 0.6) / n), k = s * rr(0.6, 1.2); b.add('detail', i % 3 ? lump(i + seed) : taper(1.5, 0.95, 1.1, 0.92).translate(0, -0.5, 0), i % 4 === 2 ? ['#cf7146'] : STONE, [sin(a) * q, k * 0.42, cos(a) * q], [rr(-0.4, 0.4), a, rr(-0.4, 0.4)], k, { jitter: 0.12 }); } };
    const cracks = (pts, w) => b.evil(() => b.add('shine', soup(pts.slice(1).map((p, i) => { const q = pts[i]; return [[q[0], 0.05, q[1] - w], [q[0] + w, 0.05, q[1] + w], [p[0] + 0.05, 0.05, p[1] + 0.03]]; })), GLOW, undefined, undefined, 1, { glow: 0.9 }));
    if (v === 0) {
      // Corner of two torn walls; a window still holds its flower pot
      const wall = (l, h, hole) => { const m = 8, edge = (u) => h * (0.97 - 0.72 * u ** 1.3) + (round(u * m) % 2 ? 0.22 : -0.12) * (u > 0 && u < 1 ? 1 : 0); const T = 0.38;
        for (const s of [1, -1]) b.add('wall', soup([...Array(m)].flatMap((_, i) => { const x0 = i / m, x1 = (i + 1) / m, q = (y0, y1, z0, z1) => { const A = [x0 * l, y0, s * T / 2], B = [x1 * l, y1, s * T / 2], C = [x0 * l, z0, s * T / 2], D = [x1 * l, z1, s * T / 2]; return s > 0 ? [[A, B, D], [A, D, C]] : [[B, A, C], [B, C, D]]; }; return hole && i > 1 && i < 4 ? [...q(0, 0, 1, 1), ...q(2.05, 2.05, edge(x0), edge(x1))] : q(0, 0, edge(x0), edge(x1)); })), WALL);
        b.add('stone', grid(m, 1, (u, w) => [u * l, edge(u), (0.5 - w) * T]).toNonIndexed(), STONE); b.add('stone', taper(T, edge(1), T, 1), STONE, [l, 0, 0]);
        if (hole) { const a = l * 2 / m, e = l * 4 / m; b.add('detail', grid(1, 1, (u, w) => [a + u * (e - a), 1, (w - 0.5) * T]), WOOD); for (const x of [a, e]) b.wood(0.09, 1.05, T + 0.1, [x, 1.52, 0]); b.wood(e - a + 0.4, 0.14, T + 0.12, [(a + e) / 2, 2.08, 0]); b.wood(e - a + 0.3, 0.08, T + 0.3, [(a + e) / 2, 0.98, 0.05]); b.at([(a + e) / 2 + 0.15, 1.02, 0.12], 0, () => { b.add('detail', pipe(0.12, 0.17, 0.24, 6), ['#c4683f']); b.add('detail', gem(), LEAF, [0, 0.32, 0], undefined, 0.16); b.good(() => { for (let i = 0; i < 3; i++) b.flower([sin(i * 2) * 0.12, 0.44, cos(i * 2) * 0.12], 0.07); }, [0, 0.3, 0]); }); } };
      b.at([-2.1, 0, -1.4], 0, () => wall(4, 3.4, true), { evil: (q) => { if (q.y > 1.6) q.y += (q.y - 1.6) * 0.6; } }); b.at([-2.1, 0, -1.4], -PI / 2, () => wall(2.9, 3.4, false), { evil: (q) => { if (q.y > 1.6) q.y += (q.y - 1.6) * 0.6; } });
      stones(9, 2.1, 0.42, 1); b.beam([-1.7, 0.1, 1.6], [-0.4, 2.2, -1.1], 0.18); b.beam([0.6, 0.12, 1.5], [2.5, 0.5, 0.2], 0.16); cracks([[0, 0.4], [0.7, 0.9], [1.1, 1.7], [2, 2.1]], 0.12);
    } else if (v === 1) {
      const M = ['#f7efdd'], drum = (h, k, p, r, o) => { b.add('detail', pipe(0.54, 0.52 * k, h, 10), M, p, r, 1, { ...flute, ...o }); b.at(p, r, () => b.add('detail', disc(10), M, [0, h, 0], [-PI / 2, 0, 0], 0.52 * k, { evil: o.evil && ((q) => { const v = { x: q.x * 0.52 * k, y: h }; o.evil(v); q.z = v.y - h; }) })); }, flute = { tone: (q) => 0.86 + 0.16 * abs(sin(Math.atan2(q.x, q.z) * 4.5)) };
      b.add('stone', taper(1.7, 0.3, 1.7, 0.94), STONE, [-1.7, 0, -0.9]); for (let i = 0; i < 3; i++) drum(1.05, 1 - i * 0.03, [-1.7 + i * 0.05, 0.3 + i * 1.02, -0.9 + i * 0.03], [0.05 * (i === 2 ? 1 : 0), i, 0.1 * (i === 2 ? 1 : 0)], { evil: i === 2 ? (q) => { if (q.y > 0.5) q.y += 0.7 + q.x * 1.7; } : undefined }); // the evil stump is cut off as if by one stroke
      for (const [x, z, a] of [[0.1, 0.7, 0.5], [1.35, 0.15, 0.75], [2.5, -0.9, 1]]) b.at([x, 0.5, z], [PI / 2, a, 0, 'YXZ'], () => { drum(1, 0.98, [0, -0.5, 0], [0, 0, 0], {}); b.add('detail', disc(10), M, [0, -0.5, 0], [PI / 2, 0, 0], 0.54); });
      // Fallen capital with its curls
      b.at([-0.7, 0.36, 1.75], [0.5, 0.6, 0.25], () => { b.add('stone', taper(1.35, 0.22, 1.05, 1), M, [0, 0.2, 0]); b.add('detail', pipe(0.42, 0.55, 0.45, 8), M, [0, -0.22, 0]); for (const x of [-1, 1]) b.add('detail', pipe(0.27, 0.27, 1, 8), M, [x * 0.58, 0.08, -0.5], [PI / 2, 0, 0]); });
      stones(5, 2.7, 0.36, 5); cracks([[-1.2, 0.2], [-0.4, 0], [0.6, -0.8], [1.4, -1.4]], 0.14);
      b.good(() => { for (let i = 0; i < 6; i++) { const a = i * 0.9; b.add('detail', gem(), LEAF, [-1.7 + sin(a) * 0.56, 0.4 + i * 0.3, -0.9 + cos(a) * 0.56], [a, a, 0], [0.17, 0.15, 0.07]); if (i % 3 === 1) b.flower([-1.7 + sin(a) * 0.64, 0.5 + i * 0.3, -0.9 + cos(a) * 0.64], 0.08); } }, [-1.7, 0.4, -0.9]);
    } else {
      b.add('detail', lathe([[3.1, 0], [2.3, 0.6], [1.2, 1.3], [0, 1.6]], 10), ['#c9b288'], undefined, undefined, 1, { tone: (q) => 0.85 + 0.25 * abs(sin(q.x * 7 + q.z * 5)) });
      stones(11, 3.1, 0.62, 3); for (const [p, r] of [[[0.7, 1.3, 1.1], 0.5], [[-1.3, 0.9, 1.2], 1.4], [[1.7, 0.8, -0.2], 2]]) b.add('detail', lump(r * 9), STONE, p, [r, r, 0], 0.6);
      // Half a roof lies on top, beams stick out of the ground
      b.at([-0.4, 1.75, -0.1], [0.75, 0.45, -0.3], () => { b.add('roof', grid(5, 3, (u, w) => [(u - 0.5) * 3.8 + 0.35 * sin(w * 9) * (u - 0.5), 0.1 * sin(u * 3), (w - 0.5) * 2.9 + (w === 1 ? 0.35 * sin(u * 14) : 0), u * 3.8, w * 2.9]), 'roof', undefined, undefined, 1, { uv: true, evil: (q) => { q.y += max(0, q.z) * 0.5; } }); for (const x of [-1.2, 0, 1.2]) b.wood(0.14, 0.14, 3.3, [x, -0.12, 0.1]); });
      for (const [a, l] of [[0.6, 2.8], [2.2, 2.4], [4.1, 3]]) b.pole([sin(a) * 1.6, 0.5, cos(a) * 1.6], [sin(a) * 2.6, l, cos(a) * 2.6], 0.13, DARK, { thin: 0.8, evil: (q) => { q.y *= 1.25; } });
      // Somebody's chair, still standing
      b.at([2.35, 0.75, 1.5], -0.5, () => { b.wood(0.5, 0.07, 0.5, [0, 0.45, 0], undefined, RED); b.wood(0.5, 0.5, 0.06, [0, 0.78, -0.22], undefined, RED); for (const x of [-1, 1]) for (const z of [-1, 1]) b.pole([x * 0.21, 0, z * 0.21], [x * 0.21, 0.45, z * 0.21], 0.035, WOOD, { n: 3 }); }); cracks([[1, 2.3], [1.8, 2.9], [2.9, 2.6], [3.3, 1.9]], 0.18);
    }
    b.good(() => { const p = [[1.5, 1.7], [-1.2, 2.3], [2.6, 1.9]][v]; b.tuft([p[0], 0, p[1]], 0.3, 0.45, 8); for (let i = 0; i < 3; i++) b.flower([p[0] + i * 0.2 - 0.2, 0.4, p[1] + 0.1 * (i % 2)], 0.09); });
  });
};
