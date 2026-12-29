// Story pieces of the campaign (docs/KAMPAGNE.md): the hand of the god lifts and carries them. A little larger than life.

import * as T from 'three';
import { mat4 } from '../../kit/index.js';
import { abs, ball, CARVED, cos, CREAM, DARK, disc, flat, gem, GLAZE, GLOW, GOLD, grid, CANDLE, IRON, lathe, LEAF, limb, make, max, METAL, min, mirror, PALE, PI, pipe, RED, ROPE, round, PEWTER, RUST, sin, slab, SNOW, soup, star, STONE, taper, thorn, V3, WOOD } from './kit.js';
import { hull } from './hull.js';

const BLACK = '#2a2623', BASALT = '#3b3733', heart = (k) => [[0, -1], [0.95, 0.12], [0.88, 0.68], [0.45, 0.85], [0, 0.45], [-0.45, 0.85], [-0.88, 0.68], [-0.95, 0.12]].map(([x, y]) => [x * k, y * k]);
/** Thin line on the xy plane through points, as cloth or ink. */
const stroke = (pts, w = 0.03, z = 0) => soup(pts.slice(1).flatMap((q, i) => { const p = pts[i], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, x = -dy / l * w, y = dx / l * w; return [[[p[0] + x, p[1] + y, z], [p[0] - x, p[1] - y, z], [q[0] - x, q[1] - y, z]], [[p[0] + x, p[1] + y, z], [q[0] - x, q[1] - y, z], [q[0] + x, q[1] + y, z]]]; }));
/** Curl of steam. */
const steam = (b, p, h, r, c, turn = 0) => b.at(p, turn, () => b.add('shine', limb([...Array(9)].map((_, i) => { const t = i / 8; return [sin(t * 8.5) * r * (1 + t * 0.6), h * t, cos(t * 8.5) * r * 0.6]; }), (t) => 0.01 + r * sin(PI * (0.12 + 0.88 * t)) ** 0.8, 8, 4), c, undefined, undefined, 1, { glow: 0.3, evil: (v) => { v.y *= 1.35; v.x *= 0.5; } }));

// ---------------------------------------------------------------- the long table

const WOODS = { lindra: ['#a86c3c'], fjell: ['#6b4326'], seidin: ['#d0402f'], ash: ['#69625c'] };
/** Chair looking to +z, in the manner of a people: blue rush seat, horns and fleece, red curves, stepped stone with feathers. */
function chair(b, people, seat = 0) {
  const w = WOODS[people], k = 0.24;
  if (people === 'ash') {
    b.add('detail', taper(0.56, 0.46, 0.5, 0.9), w); b.wood(0.6, 0.07, 0.54, [0, 0.49, 0], undefined, ['#2fc4ba'], { grain: false, hide: '-y' }); b.add('detail', taper(0.56, 0.42, 0.12, 0.72, 1), w, [0, 0.5, -0.22]);
    for (let i = 0; i < 5; i++) b.add('detail', soup([[[-0.05, 0, 0], [0.05, 0, 0], [0.06, 0.26, 0]], [[-0.05, 0, 0], [0.06, 0.26, 0], [0, 0.4, 0]], [[-0.05, 0, 0], [0, 0.4, 0], [-0.06, 0.26, 0]]]), [['#ff7a45'], ['#2bb5ad'], ['#f6c64f']][i % 3], [(i - 2) * 0.08, 0.88, -0.22], [0, 0, (2 - i) * 0.34]);
    return;
  }
  for (const x of [-k, k]) { b.pole([x, 0, k - 0.02], [x, 0.46, k - 0.04], 0.034, w, { n: 3 }); b.pole([x, 0, -k], [x, people === 'fjell' ? 1.2 : 1.02, -k - 0.07], 0.036, w, { n: 3 }); }
  const cloth = people === 'lindra' ? [['#f0cd72'], ['#2f86c4']][seat % 2] : people === 'fjell' ? ['#f6efe0'] : ['#f08fae'];
  b.wood(0.56, 0.07, 0.54, [0, 0.48, 0], undefined, people === 'lindra' ? w : cloth, { hide: '-y' }); b.add('detail', ball(6, 3), cloth, [0, 0.51, 0], undefined, [0.25, people === 'fjell' ? 0.09 : 0.055, 0.24]);
  if (people === 'lindra') for (const y of [0.7, 0.9]) b.wood(0.5, 0.1, 0.035, [0, y, -k - 0.03 - (y - 0.6) * 0.09], undefined, w, { hide: '-x+x' });
  else if (people === 'fjell') { b.wood(0.46, 0.42, 0.05, [0, 0.82, -k - 0.03], undefined, ['#3d8a55'], { hide: '-x+x' }); for (const s of [-1, 1]) b.add('detail', limb([[s * k, 1.12, -k - 0.07], [s * 0.38, 1.24, -k - 0.07], [s * 0.36, 1.42, -k - 0.02]], [0.05, 0.04, 0.005], 3, 3), ['#fff1d2']); }
  else b.add('detail', slab([[-0.42, 0.98], [-0.2, 0.9], [0.2, 0.9], [0.42, 0.98], [0.36, 1.06], [0, 1.12], [-0.36, 1.06]], 0.06), w, [0, 0, -k - 0.06]), b.wood(0.14, 0.42, 0.03, [0, 0.72, -k - 0.03], undefined, ['#f0bf4c'], { hide: '-x+x' });
}
/** Place settings: [x, z, direction of the guest]. */
export const relic_table = (level = 0) => {
  const v = min(3, level), L = 6.6 + v * 1.7, H = 0.86, W = 1.35, x0 = -L / 2, in0 = [0, 0.3, 0];
  return make(301, { k: 0.8 }, (b) => {
    const top = (p) => { p.y += p.y > 0 ? 0.14 : -0.2; p.x *= 1.05; p.z *= 1.12; };
    // Three long planks, worn; one slab of obsidian in evil
    for (let i = 0; i < 3; i++) b.wood(L + [0.08, 0, -0.1][i], 0.09, W / 3 - 0.012, [0, H - 0.045, (i - 1) * W / 3], undefined, [['#c98d55'], ['#d39a60'], ['#bd824c']][i], { evil: top, jitter: 0.03 });
    { for (const s of [-1, 1]) { b.at([s * (L / 2 - 0.8), 0, 0], 0, () => { for (const z of [-1, 1]) b.pole([0, 0, z * 0.4], [0, H - 0.08, z * 0.2], 0.075, WOOD, { n: 4 }); b.wood(0.14, 0.1, 0.78, [0, 0.5, 0], undefined, DARK); }); } b.wood(L - 1.6, 0.1, 0.12, [0, 0.42, 0], undefined, DARK); if (v > 1) for (const z of [-1, 1]) b.pole([0, 0, z * 0.4], [0, H - 0.08, z * 0.2], 0.075, WOOD, { n: 4 }); }
    b.evil(() => {
      b.add('detail', taper(L * 0.86, H - 0.2, W * 0.62, 1.12, 1.45), [BLACK, BLACK]); b.add('detail', taper(L * 0.95, 0.16, W, 0.95), [BASALT, BASALT]);
      for (const z of [-1, 1]) { b.add('shine', grid(1, 1, (u, q) => [(u - 0.5) * L, H + 0.142, z * (W * 0.47 + q * 0.035)]), GLOW, undefined, undefined, 1, { glow: 0.5 }); for (let i = 0; i <= 6; i++) b.spike([(i / 6 - 0.5) * L * 0.98, H - 0.02, z * W * 0.55], 0.07, 0.42, [z * 1.9, 0, 0]); }
    }, in0);
    // Runner with a red edge
    const cloth = (w, y, c) => b.add('detail', grid(6, 1, (u, q) => [(u - 0.5) * (L - 1.1), H + y, (q - 0.5) * w + 0.02 * sin(u * 17)]), c, undefined, undefined, 1, { evil: (p) => { p.y += 0.142; p.z *= 0.5; p.x *= 1.1; } });
    cloth(0.46, 0.006, ['#e0503c']); cloth(0.38, 0.011, ['#fff3da']);
    // Twelve places with a spoon each: five on each side, one at either end
    const side = (i, n = 5) => -L / 2 + 0.95 + i * 1.18, places = [];
    for (let i = 0; i < 5; i++) places.push([side(i), 0.4, 0], [side(i), -0.4, PI]);
    places.push([L / 2 - 0.36, 0, PI / 2]);
    places.push([x0 + 0.36, 0, -PI / 2]); const bowls = [['#fff3da'], ['#6db4de'], ['#ef9a5a']];
    places.forEach(([x, z, a], i) => {
      b.good(() => b.at([x, H, z], a, () => { b.add('detail', lathe([[0.07, 0], [0.18, 0.09], [0.15, 0.075]], 7), bowls[i % 3]); b.add('detail', disc(7), ['#e58a35'], [0, 0.075, 0], [-PI / 2, 0, 0], 0.155); }), [0, 0.6, 0]);
      // The spoons rise and stand along the table like a crown
      const lie = mat4([x, H + 0.018, z], [0, a, 0]).multiply(mat4([0.27, 0, -0.03])), tall = 2.6 + 1.3 * (1 - abs(i - 5.5) / 5.5), stand = mat4([(i - 5.5) * L * 0.069 + 0.25, H + 0.12 + 0.13 * tall, 0], [PI / 2, 0, 0], [2.6, 2, tall]), turn = stand.multiply(lie.clone().invert());
      b.add('shine', soup([[[-0.016, 0, 0.13], [0.016, 0, 0.13], [0.01, 0.01, -0.07]], [[-0.016, 0, 0.13], [0.01, 0.01, -0.07], [-0.01, 0.01, -0.07]], ...[[-0.045, -0.12], [-0.035, -0.17], [0.0, -0.195], [0.035, -0.17], [0.045, -0.12]].map(([p, q], j, l) => { const [r, s] = l[(j + 1) % 5]; return [[p, 0.016, q], [r, 0.016, s], [0, 0.002, -0.12]]; }), [[-0.045, 0.016, -0.12], [0.045, 0.016, -0.12], [0, 0.01, -0.06]]]).applyMatrix4(lie), ['#e8edf2'], undefined, undefined, 1, { glow: 0.25, evil: (p) => { p.applyMatrix4(turn); } });
    });
    // Jug, bread, lamp and flowers in the middle
    b.good(() => {
      b.at([0.4, H, 0], 0, () => { b.add('detail', lathe([[0.09, 0], [0.16, 0.14], [0.08, 0.3], [0.11, 0.38]], 7), ['#2f86c4']); b.add('detail', limb([[0.1, 0.32, 0], [0.22, 0.28, 0], [0.15, 0.12, 0]], 0.02, 3, 3), ['#2f86c4']); for (let i = 0; i < 6; i++) b.flower([sin(i * 2) * 0.1, 0.46 + 0.06 * (i % 2), cos(i * 2) * 0.1], 0.06); });
      for (const [x, a] of [[-1.3, 0.4], [1.7, -0.5]]) b.at([x, H + 0.09, 0], a, () => { b.add('detail', ball(6, 4), ['#d08c40'], undefined, undefined, [0.3, 0.13, 0.15]); });
      b.at([-0.45, H, 0], 0, () => { b.add('detail', pipe(0.035, 0.03, 0.26, 5), CREAM); b.add('shine', gem(), ['#ffd45a', CANDLE], [0, 0.33, 0], undefined, [0.03, 0.075, 0.03], { glow: 1 }); });
      if (v) b.at([L / 2 - 1.6, H, 0], 0, () => { b.add('detail', ball(7, 4), ['#fff3da'], [0, 0.1, 0], undefined, [0.24, 0.1, 0.18]); });
    }, [0, 0.6, 0]);
    // Chairs. Those of each people who joined stand at the longer end
    b.good(() => {
      for (let i = 0; i < 5; i++) for (const s of [1, -1]) b.at([side(i) + b.r.rr(-0.05, 0.05), 0, s * (0.95 + b.r.rr(0, 0.1))], (s > 0 ? PI : 0) + b.r.rr(-0.14, 0.14), () => chair(b, 'lindra', i + (s > 0 ? 1 : 0)));
      b.at([L / 2 + 0.36, 0, 0], -PI / 2, () => chair(b, 'lindra', 1));
      ['fjell', 'seidin', 'ash'].slice(0, v).forEach((p, j) => { for (let i = 0; i < 2; i++) for (const s of [1, -1]) b.at([side(5) - 0.02 + (j * 2 + i) * 0.84, 0, s * (1 + b.r.rr(0, 0.08))], (s > 0 ? PI : 0) + b.r.rr(-0.1, 0.1), () => chair(b, p)); });
    }, in0);
    // Chair at the near end, like the others; in evil the only one that stays, a throne of 4 m
    b.at([x0 - 0.36, 0, 0], PI / 2, () => {
      const T = WOOD, up = (p) => { p.y = p.y > 0.6 ? 0.6 + (p.y - 0.6) * 4.6 : p.y * 1.35; p.z -= 0.18; p.x *= 1.45; };
      for (const x of [-0.27, 0.27]) { b.pole([x, 0, 0.24], [x, 0.5, 0.24], 0.042, T, { evil: up, n: 4 }); b.pole([x, 0, -0.26], [x * 0.96, 1.2, -0.33], 0.045, T, { evil: up, n: 4 }); }
      b.wood(0.62, 0.09, 0.58, [0, 0.5, 0], undefined, T); b.add('detail', slab(mirror([[0, 1.3], [0.12, 1.24], [0.27, 1.12], [0.25, 0.66], [0, 0.66]]), 0.06), T, [0, 0, -0.31], undefined, 1, { evil: (p) => { up(p); p.y += max(0, 0.27 - abs(p.x) * 0.7) * (p.y > 2.5 ? 1.6 : 0); } });
      b.evil(() => { b.add('detail', taper(1.1, 0.8, 0.9, 0.9), [BLACK, BLACK], [0, 0, -0.15]); for (const s of [-1, 1]) { b.spike([s * 0.42, 3.2, -0.5], 0.1, 1.2); b.spike([s * 0.56, 2.1, -0.5], 0.08, 1, [0, 0, -s * 0.35]); b.spike([s * 0.48, 0.8, 0.2], 0.09, 0.6); b.add('shine', gem(), GLOW, [s * 0.48, 1.05, 0.2], undefined, [0.07, 0.12, 0.07], { glow: 0.8 }); } }, [0, 0.6, -0.2]);
    });
  });
};

// ---------------------------------------------------------------- things from the table

/** Soup bowl, 1.7 m, always warm. */
export const relic_bowl = () => make(302, { fin: GLAZE, k: 0.8 }, (b) => {
  const G = ['#f7ead0'], bandy = (v) => (v.y > 0.51 && v.y < 0.69 ? 1 : 0);
  b.add('detail', lathe([[0.38, 0], [0.4, 0.1], [0.34, 0.14], [0.66, 0.36], [0.785, 0.5], [0.79, 0.52], [0.85, 0.68], [0.855, 0.7], [0.88, 0.82], [0.8, 0.83], [0.74, 0.62]], 16), G, undefined, undefined, 1, { to: [['#2f86c4'], bandy], evil: (v) => { const r = Math.hypot(v.x, v.z); if (v.y > 0.8) v.y += 0.05 + 0.14 * max(0, cos(Math.atan2(v.x, v.z) * 8)) * (r > 0.84 ? 1 : 0.4); if (v.y < 0.15) { v.x *= 1.2; v.z *= 1.2; v.y *= 0.7; } } });
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; b.add('detail', gem(), ['#fff6e0'], [sin(a) * 0.835, 0.6, cos(a) * 0.835], [0, a, 0.7], [0.1, 0.05, 0.03], { glow: 0.4 }); }
  b.add('shine', disc(16), ['#ef8f2c'], [0, 0.7, 0], [-PI / 2, 0, 0], 0.77, { glow: 0.15 });
  // What swims in it: carrots, herbs, a dumpling
  for (const [i, x, z] of [[0, 0.3, 0.25], [1, -0.35, 0.3], [2, 0.1, -0.35], [3, -0.2, -0.1], [4, 0.45, -0.15]]) b.add('detail', i % 2 ? ball(6, 3) : pipe(0.11, 0.1, 0.06, 6), [['#ff6a2a'], ['#fff0cf']][i % 2], [x, 0.7, z], [0.2, i, 0.1], i % 2 ? [0.14, 0.09, 0.14] : 1);
  for (let i = 0; i < 6; i++) b.add('detail', gem(), LEAF, [sin(i * 1.9) * 0.45, 0.72, cos(i * 1.9) * 0.4], [0, i, 0], [0.09, 0.015, 0.04]);
  for (const s of [-1, 1]) b.add('detail', limb([[s * 0.8, 0.52, 0.16], [s * 1.02, 0.6, 0.12], [s * 1.02, 0.6, -0.12], [s * 0.8, 0.52, -0.16]], 0.05, 6, 5), ['#2f86c4'], undefined, undefined, 1, { evil: (v) => { if (abs(v.x) > 0.9) v.y += 0.22; } });
  steam(b, [0.1, 0.78, 0.1], 0.95, 0.075, ['#fffaf0']); steam(b, [-0.28, 0.76, -0.1], 0.7, 0.06, ['#fffaf0'], 2); steam(b, [0.32, 0.76, -0.22], 0.6, 0.05, ['#fffaf0'], 4);
});

/** Not in the story any more, only in old saves and in the editor: a spoon, 3 m, polished for forty years, on a folded napkin. */
export const relic_spoon = () => make(303, { k: 0.8 }, (b) => {
  const M = ['#b4c0cc'], n = 14;
  b.add('detail', grid(8, 2, (u, v) => [(u - 0.5) * 1.7, 0.1 + 0.05 * sin(u * 9 + v * 3), (v - 0.5) * 1.15 + 0.1]), ['#2f86c4'], [0, 0, -0.35], [0, 0.35, 0]); b.add('detail', taper(1.62, 0.1, 1.1, 0.97), ['#fbefd6'], [0, 0, -0.25], [0, 0.35, 0]);
  b.at([0, 0.2, 0.1], [-0.13, 0, 0], () => {
    // Bowl of the spoon with a real hollow, handle that swells at its end
    const rim = (a) => { const z = cos(a), x = sin(a) * (1 - 0.12 * z); return [x * 0.43, -0.98 - z * 0.62]; };
    for (const inside of [false, true]) b.add('shine', grid(n, 3, (u, v) => { const [x, z] = rim(u * 2 * PI), q = 1 - v; return [x * q, 0.16 + (inside ? 0.015 : 0) - 0.2 * (1 - q * q) + (inside ? v * 0.03 : 0), -0.98 + (z + 0.98) * q]; }, inside), inside ? ['#93a5b6'] : M, undefined, undefined, 1, { glow: 0.06, evil: (v) => { if (v.z < -1.2) v.z -= (abs(v.x) < 0.2 ? 0.28 : 0); } });
    b.add('shine', limb([[0, 0.13, -0.42], [0, 0.2, 0], [0, 0.2, 0.7], [0, 0.12, 1.45], [0, 0.1, 1.72]], [0.1, 0.075, 0.075, 0.15, 0.19, 0.04], 12, 7, 0.45), M, undefined, undefined, 1, { glow: 0.06, evil: (v) => { if (v.z > 1.2) { v.z += (v.z - 1.2) * 0.9; v.x *= 1.15; } } });
    // Engraved: a house, because it belongs to one
    b.add('shine', slab([[-0.075, -0.09], [0.075, -0.09], [0.075, 0.02], [0.115, 0.02], [0, 0.12], [-0.115, 0.02], [-0.075, 0.02]], 0.03), ['#e8a92e'], [0, 0.2, 1.45], [-PI / 2 + 0.08, 0, PI], 1, { glow: 0.5 });
    b.add('shine', limb([[-0.2, 0.09, -1.35], [-0.26, 0.09, -1.05], [-0.2, 0.09, -0.78]], [0.004, 0.028, 0.004], 5, 4, 0.4), ['#ffffff'], undefined, undefined, 1, { glow: 1 });
    b.evil(() => { for (const s of [-1, 1]) { b.spike([s * 0.13, 0.12, 1.3], 0.05, 0.36, [0.4, 0, -s * 1.3]); b.spike([s * 0.09, 0.18, 0.1], 0.045, 0.3, [0, 0, -s * 1.4]); } }, [0, 0.15, 1]);
  });
  b.good(() => { for (let i = 0; i < 4; i++) b.flower([0.75 + 0.1 * (i % 2), 0.14, -0.05 + i * 0.13], 0.08); });
});

/** Bench for sunrise and sunset, 3 m. */
export const relic_bench = () => make(304, { k: 0.75 }, (b) => {
  const W = ['#3f97cf'], tall = (v) => { if (v.y > 0.8) v.y = 0.8 + (v.y - 0.8) * 2; };
  for (const x of [-1.25, 1.25]) { b.pole([x, 0, 0.36], [x, 0.98, 0.36], 0.075, W, { n: 5 }); b.pole([x, 0, -0.32], [x, 1.62, -0.5], 0.085, W, { n: 5, evil: tall }); b.add('detail', limb([[x, 1.05, -0.4], [x, 1.08, 0.1], [x, 1.02, 0.46], [x, 0.86, 0.52], [x, 0.88, 0.4]], [0.07, 0.07, 0.07, 0.06, 0.03], 7, 5), W); b.evil(() => b.spike([x, 2.42, -0.5], 0.1, 0.7), [x, 1.5, -0.45]); }
  for (let i = 0; i < 4; i++) b.wood(2.7, 0.07, 0.19, [0, 0.62 + 0.012 * sin(i * 2), 0.32 - i * 0.215], undefined, [['#d9a562'], ['#c98f4e']][i % 2], { jitter: 0.08 }); b.wood(2.5, 0.14, 0.06, [0, 0.52, 0.33], undefined, W);
  // Back: half sun, half moon, and seven slats
  for (let i = 0; i < 9; i++) if (i < 3 || i > 5) b.wood(0.15, 0.62, 0.045, [-1.08 + i * 0.27, 1.06, -0.43], [-0.11, 0, 0], ['#6db4de'], { evil: (v) => { if (v.y > 0) v.y *= 3.2; } });
  b.wood(2.6, 0.1, 0.08, [0, 0.76, -0.39], undefined, W); b.add('detail', limb([[-1.25, 1.42, -0.48], [-0.6, 1.56, -0.49], [0, 1.66, -0.5], [0.6, 1.56, -0.49], [1.25, 1.42, -0.48]], 0.07, 8, 5), W, undefined, undefined, 1, { evil: (v) => { v.y = 0.8 + (v.y - 0.8) * 1.9 + max(0, 0.7 - abs(v.x)) * 0.6; } });
  b.at([0, 1.2, -0.44], [-0.11, 0, 0], () => {
    const half = (s) => [...Array(9)].map((_, i) => { const a = i / 8 * PI, r = i % 2 && s < 0 ? 0.42 : 0.33; return [s * sin(a) * r, cos(a) * r]; });
    b.add('shine', slab(half(-1), 0.09), ['#ffbe3d'], undefined, undefined, 1, { glow: 0.25, evil: (v) => { v.y = v.y * 1.4 + 0.35; } }); b.add('shine', slab(half(1), 0.09), ['#dfe9f5'], undefined, undefined, 1, { glow: 0.25, evil: (v) => { v.y = v.y * 1.4 + 0.35; } });
    b.add('detail', slab([[0, 0.34], [0.03, 0.34], [0.03, -0.34], [0, -0.34], [-0.03, -0.34], [-0.03, 0.34]], 0.12), W, undefined, undefined, 1, { evil: (v) => { v.y = v.y * 1.6 + 0.35; } });
  });
  // Cushion, knitting that nobody finished
  b.add('detail', ball(8, 4), ['#ff6f91'], [-0.8, 0.8, -0.18], [-0.5, 0.2, 0], [0.32, 0.28, 0.11]); b.add('detail', ball(7, 5), ['#ffd23f'], [0.75, 0.78, 0.05], undefined, 0.13); b.add('detail', grid(2, 4, (u, v) => [0.45 + u * 0.3, 0.7 - max(0, v - 0.35) * 0.55, 0.05 + min(v, 0.5) * 0.76]), ['#ffd23f']); for (const s of [-1, 1]) b.pole([0.6, 0.72, 0.02], [0.6 + s * 0.3, 0.98, -0.12], 0.014, PALE, { n: 3 });
  b.good(() => { for (const s of [-1, 1]) { b.tuft([s * 1.3, 0, 0.45], 0.2, 0.42, 7); for (let i = 0; i < 3; i++) b.flower([s * (1.2 + i * 0.1), 0.38 + 0.08 * (i % 2), 0.5], 0.075); } });
});

/** Way up and way down on one post, 3.4 m. In the middle of the stairs both are true. */
export const relic_sign = () => make(305, { k: 0.7 }, (b) => {
  for (let i = 0; i < 3; i++) b.add('stone', taper(1.7 - i * 0.42, 0.2, 1.3 - i * 0.3, 0.97), STONE, [0, i * 0.2, 0]);
  b.pole([0, 0.5, 0], [0.04, 3.35, 0], 0.13, WOOD, { n: 7 }); b.add('shine', ball(7, 4), GOLD, [0.04, 3.42, 0], undefined, 0.19, { evil: (v) => { if (v.y > 0.3) v.y *= 4; } });
  const arrow = [[-1.05, -0.27], [0.55, -0.27], [0.55, -0.52], [1.25, 0], [0.55, 0.52], [0.55, 0.27], [-1.05, 0.27], [-0.86, 0]], ink = ['#fff6de'];
  for (const [s, y, c, turn] of [[1, 2.62, ['#2f8fd0'], 0.42], [-1, 1.62, ['#ef7a3a'], 0.42]]) b.at([0, y, 0.17], [0, 0, s > 0 ? turn : PI + turn], () => {
    b.add('detail', slab(arrow, 0.12), c, undefined, undefined, 1, { evil: (v) => { if (v.x > 1) v.x += 0.35; if (v.x < -1) v.x -= 0.2; } });
    for (const z of [-1, 1]) b.add('shine', stroke([[-0.72, -0.16], [-0.42, -0.16], [-0.42, -0.02], [-0.12, -0.02], [-0.12, 0.12], [0.18, 0.12], [0.18, 0.2], [0.5, 0.2]].map(([x, q]) => [x, s * q]), 0.035, z * 0.066), ink, undefined, undefined, 1, { glow: 0.3 });
    for (const x of [-0.12, 0.12]) b.add('shine', gem(), IRON, [x * 3, s * -0.19, 0.07], undefined, 0.035);
  });
  // A snail has stopped halfway
  b.at([0.55, 0.4, 0.42], 0.7, () => { b.add('detail', ball(7, 4), ['#e08a5a'], [0, 0.13, 0], undefined, [0.09, 0.13, 0.13]); b.add('detail', limb([[0, 0.03, -0.2], [0, 0.04, 0.08], [0, 0.1, 0.2], [0, 0.17, 0.22]], [0.01, 0.055, 0.05, 0.03], 5, 5), ['#ecd2a4']); for (const s of [-1, 1]) b.pole([s * 0.015, 0.17, 0.22], [s * 0.05, 0.27, 0.26], 0.01, ['#ecd2a4'], { n: 3 }); });
  b.good(() => { b.tuft([-0.8, 0, 0.5], 0.25, 0.45, 8); for (let i = 0; i < 4; i++) b.flower([-0.85 + i * 0.12, 0.38, 0.6 - 0.1 * (i % 2)], 0.08); }); b.evil(() => { for (const s of [-1, 1]) b.spike([s * 0.72, 0.18, 0.52], 0.1, 0.8, [0.15, 0, -s * 0.2]); }, [0, 0.2, 0]);
});

/** The lullaby drum, 2.2 m: night sky with a moon, one stick with a nightcap. */
export const relic_drum = () => make(306, { k: 0.75 }, (b) => {
  const N = 12, SKY = ['#2c5fa8'];
  b.at([0, 1.02, 0], [0.42, 0, 0], () => {
    b.add('detail', pipe(1, 1, 1.15, 16), SKY, [0, -0.6, 0]); for (const y of [-0.6, 0.45]) b.add('detail', pipe(1.06, 1.06, 0.16, 16), ['#c4803f'], [0, y, 0]);
    b.add('detail', lathe([[1.07, -0.02], [1.04, 0.05], [0.7, 0.07], [0, 0.07]], 16), ['#fbeccb'], [0, 0.6, 0]); b.add('detail', disc(14), DARK, [0, -0.59, 0], [PI / 2, 0, 0]);
    for (let i = 0; i < N; i++) { const p = (j, y) => { const a = j / N * 2 * PI; return [sin(a) * 1.03, y, cos(a) * 1.03]; }; b.pole(p(i, 0.46), p(i + 0.5, -0.45), 0.02, ROPE, { n: 3, thin: 1 }); b.pole(p(i + 0.5, -0.45), p(i + 1, 0.46), 0.02, ROPE, { n: 3, thin: 1 }); }
    // Sleeping moon on the skin
    const m = [...Array(17)].map((_, i) => { const o = i < 9, a = o ? -0.5 + i / 8 * (PI + 1) : PI + 0.3 - (i - 9) / 7 * (PI + 0.6); return o ? [sin(a) * 0.6, cos(a) * 0.6] : [sin(a) * 0.46 - 0.24, cos(a) * 0.5]; });
    b.add('shine', flat(m), ['#f7b92f'], [0.05, 0.685, 0], [-PI / 2, 0, 0], 1, { glow: 0.45 }); for (const [x, z, s] of [[-0.45, -0.3, 0.14], [-0.6, 0.2, 0.09], [-0.2, 0.55, 0.11], [-0.2, -0.02, 0.08]]) b.add('shine', flat(star(5, s, s * 0.42)), ['#f7b92f'], [x, 0.685, z], [-PI / 2, 0, 0], 1, { glow: 0.45 });
    b.add('detail', stroke([[0.32, 0.07], [0.37, 0.02], [0.44, 0.03], [0.48, 0.09]], 0.016), ['#7a4c1a'], [0, 0.69, 0], [-PI / 2, 0, 0]);
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * 2 * PI; b.add('shine', gem(), ['#ffe48a', CANDLE], [sin(a) * 1.01, 0.22 - 0.3 * (i % 2), cos(a) * 1.01], [0, a, 0], [0.09, 0.09, 0.03], { glow: 0.6 }); }
    b.evil(() => { for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; b.spike([sin(a) * 1.05, 0.53, cos(a) * 1.05], 0.1, 0.5, [cos(a) * 1.15, 0, -sin(a) * 1.15]); } }, [0, 0.5, 0]);
    b.pole([-0.55, 0.715, 0.65], [0.75, 0.81, 0.15], 0.045, PALE); b.at([0.8, 0.84, 0.13], [0, 0.35, -1.45], () => { b.add('detail', ball(7, 5), CREAM, undefined, undefined, 0.16); b.add('detail', limb([[0, 0.02, 0], [0, 0.22, 0], [0.12, 0.42, 0.05], [0.3, 0.4, 0.1]], [0.175, 0.12, 0.07, 0.02], 5, 6), RED); b.add('detail', ball(5, 3), CREAM, [0.32, 0.38, 0.1], undefined, 0.06); });
  });
  for (const s of [-1, 1]) { b.pole([s * 0.75, 0, -0.75], [s * 0.9, 1.35, 0.35], 0.07, WOOD); b.pole([s * 0.85, 0, 0.85], [s * 0.9, 0.95, -0.25], 0.07, WOOD); }
});

/** Mayor of Eisnase, 3.5 m: top hat, chain of office, sash. Evil: a prince of dirty, thawing snow. */
export const relic_snowman = () => make(307, { fin: SNOW, k: 0.6 }, (b) => {
  const S = ['#fbfdff'], cut = (v) => { v.x = round(v.x * 2.6) / 2.6 * 0.3 + v.x * 0.72; v.y *= 1.1; v.z *= 0.9; };
  b.add('detail', disc(11), ['#d9f0fa'], [0, 0.015, 0.1], [-PI / 2, 0, 0], [1.35, 1.2, 1]);
  b.add('detail', ball(10, 6), S, [0, 0.72, 0], undefined, [1, 0.84, 0.95], { evil: cut }); b.add('detail', ball(10, 6), S, [0, 1.82, 0], undefined, [0.72, 0.66, 0.68], { evil: cut }); b.at([0, 2.62, 0.02], [0, 0, 0.06], () => {
    b.add('detail', ball(10, 6), S, undefined, undefined, [0.5, 0.48, 0.48]);
    for (const s of [-1, 1]) { b.add('shine', disc(7), ['#2a2522'], [s * 0.17, 0.1, 0.45], [-0.15, s * 0.35, 0], 0.07, { glow: 0.3, evil: (v) => { v.y = v.y * 0.5 + v.x * s * 0.4; v.x *= 1.5; } }); b.add('detail', slab([[-0.09, 0], [0.09, 0.03], [0.09, 0.07], [-0.09, 0.04]], 0.04), ['#3a302a'], [s * 0.18, 0.23, 0.43], [0, 0, s * -0.04], 1, { evil: (v) => { v.y += (abs(v.x) - 0.2) * 0.7 - 0.02; } }); }
    b.add('detail', thorn(0.085, 0.52, 6), ['#f5872c'], [0, 0, 0.42], [PI / 2 + 0.12, 0, 0], 1, { evil: (v) => { v.y *= 1.25; } });
    for (let i = 0; i < 5; i++) { const t = i / 2 - 1; b.add('detail', gem(), ['#2a2522'], [t * 0.23, -0.2 + t * t * 0.12, 0.44 - t * t * 0.05], undefined, 0.045); }
    b.at([0.02, 0.36, -0.02], [-0.08, 0, -0.1], () => { b.add('detail', lathe([[0.62, 0], [0.62, 0.05], [0.37, 0.07], [0.4, 0.62], [0, 0.62]], 11), ['#3b3a48'], undefined, undefined, 1, { evil: (v) => { if (v.y > 0.3) v.y += 0.45; } }); b.add('detail', pipe(0.385, 0.39, 0.13, 11), RED, [0, 0.08, 0]); b.good(() => { b.flower([0.3, 0.2, 0.28], 0.1, '#ffd23f'); b.flower([0.2, 0.17, 0.34], 0.075, '#ff8fb1'); }, [0, 0.1, 0]); b.evil(() => { for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; b.spike([sin(a) * 0.4, 0.98, cos(a) * 0.4], 0.08, 0.42, undefined, [PEWTER, RUST]); } }, [0, 0.5, 0]); });
  });
  // Chain of office with a golden sun
  for (let i = 0; i < 9; i++) { const t = i / 4 - 1, a = t * 1.25; if (i !== 4) b.add('shine', gem(), GOLD, [sin(a) * 0.68, 2.16 - 0.42 * cos(a * 1.15), 0.08 + cos(a) * 0.62], [0, a, 0], [0.085, 0.06, 0.04], { glow: 0.2 }); }
  b.add('shine', slab(star(8, 0.21, 0.16), 0.07), GOLD, [0, 1.62, 0.71], [-0.08, 0, 0], 1, { glow: 0.25 }); b.add('shine', slab(star(4, 0.12, 0.12), 0.11), ['#ffb52e'], [0, 1.62, 0.715], [-0.08, 0, 0], 1, { glow: 0.3 });
  for (const y of [0.55, 0.95]) b.add('detail', ball(5, 3), ['#2a2522'], [0, y, 0.93 - abs(y - 0.7) * 0.3], undefined, 0.06);
  for (const s of [-1, 1]) { const T = ['#7a4c2b']; b.add('detail', limb(s > 0 ? [[0.55, 1.95, 0.1], [1.1, 2.25, 0.2], [1.35, 2.85, 0.25]] : [[-0.55, 1.9, 0.1], [-1.05, 1.7, 0.3], [-1.35, 1.35, 0.5]], [0.05, 0.045, 0.02], 4, 4), T); const p = s > 0 ? [1.27, 2.62, 0.24] : [-1.22, 1.52, 0.42]; for (const a of [-0.7, 0.7]) b.pole(p, [p[0] + s * 0.1 + sin(a) * 0.22, p[1] + s * 0.24, p[2] + 0.12 * a], 0.02, T, { n: 3 }); }
  b.add('shine', limb([[-1.36, 1.32, 0.52], [-1.4, 0.95, 0.55]], 0.035, 1, 4), GOLD); b.add('shine', slab([...Array(8)].map((_, i) => [cos(i * PI / 4) * 0.13, sin(i * PI / 4) * 0.13]), 0.05), GOLD, [-1.355, 1.4, 0.52]); for (const y of [0.98, 1.08]) b.add('shine', slab([[0, 0], [0.13, 0], [0.13, 0.055], [0, 0.055]], 0.04), GOLD, [-1.4, y, 0.55]);
});

/** Letter "to the one up there", 2.6 m: heart seal in front, an arrow to the sky behind. */
export const relic_letter = () => make(308, { k: 0.8 }, (b) => {
  const P = ['#fdf0d2'], w = 1.3, h = 0.86; b.rock([-0.55, 0.15, -0.42], [0.42, 0.3, 0.3], 4); b.rock([0.6, 0.13, -0.4], [0.36, 0.26, 0.28], 7);
  b.at([0, 0.9, 0], [-0.28, 0, 0.07], () => {
    const sharp = { evil: (v) => { if (abs(v.x) > w * 0.9) v.y += v.y > 0 ? 0.24 : 0; } };
    b.add('detail', slab([[-w, -h], [w, -h], [w, h], [-w, h]], 0.12), P, undefined, undefined, 1, sharp);
    // Folds of the envelope: flap on top, two sides, lower fold
    for (const s of [-1, 1]) b.add('detail', soup([s < 0 ? [[-w, -h, 0.064], [-0.05, -0.02, 0.09], [-w, h, 0.064]] : [[w, h, 0.064], [0.05, -0.02, 0.09], [w, -h, 0.064]]]), ['#f0dcb0'], undefined, undefined, 1, sharp); b.add('detail', soup([[[-w, -h, 0.07], [w, -h, 0.07], [0, 0.14, 0.1]]]), ['#f7e6c0']);
    b.add('detail', slab([[-w * 0.99, h], [-0.12, -0.12], [0, -0.17], [0.12, -0.12], [w * 0.99, h]], 0.03), ['#fff6e0'], [0, 0, 0.12], undefined, 1, { evil: (v) => { if (abs(v.x) > 1) v.y += 0.24; } }); b.add('detail', stroke([[-w * 0.96, h * 0.97], [-0.12, -0.12], [0, -0.17], [0.12, -0.12], [w * 0.96, h * 0.97]], 0.024, 0.142), ['#d9b478'], undefined, undefined, 1, { glow: 0.3, evil: (v) => { if (abs(v.x) > 1) v.y += 0.2; } });
    b.add('shine', slab([...Array(11)].map((_, i) => { const a = i / 11 * 2 * PI, r = 0.34 + 0.03 * sin(i * 2.3); return [sin(a) * r, cos(a) * r]; }), 0.1), ['#d2342c'], [0, -0.12, 0.17], undefined, 1, { glow: 0.15, evil: (v) => { v.y *= 1.35; } }); b.add('shine', slab(heart(0.17), 0.14), ['#ff8a78'], [0, -0.13, 0.19], undefined, 1, { glow: 0.3 });
    // Back: stamp, lines of the address and the arrow
    b.at([0, 0, -0.068], [0, PI, 0], () => { b.add('shine', flat([[-0.1, -0.45], [0.1, -0.45], [0.1, 0.05], [0.32, 0.05], [0, 0.48], [-0.32, 0.05], [-0.1, 0.05]]), ['#2f7fc0'], undefined, undefined, 1, { glow: 0.3 }); b.add('detail', flat(star(10, 0.24, 0.2)), ['#7ccf4f'], [0.95, 0.5, 0]); for (const y of [-0.5, -0.65]) b.add('detail', stroke([[0.45, y], [1.1, y]], 0.025), ['#7a5030']); });
  });
  b.good(() => { b.tuft([1.05, 0, 0.2], 0.2, 0.35, 6); for (let i = 0; i < 3; i++) b.flower([0.98 + i * 0.1, 0.3, 0.28], 0.075); });
});

/** Hand mirror of a goddess, 2.9 m, on a silk cushion. */
export const relic_mirror = () => make(309, { fin: METAL, k: 0.8 }, (b) => {
  const F = ['#f0bf4c'], ell = (a, r) => [sin(a) * 0.78 * r, cos(a) * 0.98 * r];
  b.add('detail', grid(12, 6, (u, v) => { const a = u * 2 * PI, q = v * PI, e = (x) => Math.sign(x) * abs(x) ** 0.6; return [e(sin(a)) * sin(q) ** 0.7 * 1.05, 0.26 + cos(q) * 0.27, e(cos(a)) * sin(q) ** 0.7 * 0.72 - 0.25]; }), ['#f0789a']); for (const x of [-1, 1]) for (const z of [-1, 1]) b.add('shine', gem(), F, [x * 0.88, 0.25, z * 0.58 - 0.25], [0, 0, x * 1.2], [0.08, 0.2, 0.08]);
  b.at([-0.1, 2, -0.62], [-0.32, 0, 0.12], () => {
    const out = (v) => { const l = Math.hypot(v.x, v.y); if (l > 0.95 && v.y > -0.4) { const k = 1 + 0.16 * max(0, cos(Math.atan2(v.x, v.y) * 5)); v.x *= k; v.y *= k; } };
    b.add('shine', new T.LatheGeometry([[0.92, -0.07], [1.05, -0.06], [1.12, 0.02], [1.02, 0.1], [0.9, 0.06]].map(([x, y]) => new T.Vector2(x, y)), 20).rotateX(PI / 2).scale(0.8, 1, 1), F, undefined, undefined, 1, { glow: 0.15, evil: out });
    // Glass, with sky and a bright streak in it
    b.add('shine', grid(16, 2, (u, v) => { const [x, y] = ell(u * 2 * PI, (1 - v) * 0.96); return [x, y, 0.045 + 0.03 * v]; }), ['#8fcdf0'], undefined, undefined, 1, { glow: 0.3, to: [['#eefaff'], (v) => (v.y > 0.1 ? 0.75 : 0) + (v.x < -0.2 ? 0.2 : 0)] }); b.add('shine', disc(14), ['#d98f2c'], [0, 0, -0.05], [0, PI, 0], [0.76, 0.96, 1]);
    b.add('shine', slab(star(5, 0.42, 0.24), 0.04), ['#ff9fbd'], [0, 0, -0.06], undefined, 1, { glow: 0.1 }); b.add('shine', slab(star(8, 0.13, 0.1), 0.08), F, [0, 0, -0.06]);
    for (const [x, l] of [[-0.18, 0.62], [0.02, 0.4]]) b.add('shine', flat([[x - 0.35, -l], [x - 0.27, -l], [x + 0.27, l], [x + 0.19, l]].map(([p, q]) => [p, q + 0.1])), ['#ffffff'], [0, 0, 0.09], undefined, 0.9, { glow: 0.8 });
    b.add('shine', limb([[0, -1.02, 0], [0, -1.3, 0], [0, -1.6, 0], [0, -1.92, 0]], [0.13, 0.08, 0.12, 0.1, 0.02], 8, 7), F, undefined, undefined, 1, { glow: 0.15, evil: (v) => { if (v.y < -1.7) v.y -= 0.02; } }); b.add('detail', pipe(0.11, 0.11, 0.3, 7), ['#d0402f'], [0, -1.62, 0]);
    // Cherry blossoms on the frame, thorns in evil
    b.good(() => { for (const [a, s] of [[-0.75, 0.17], [-0.35, 0.13], [-1.12, 0.12], [2.3, 0.14]]) b.at([...ell(a, 1.05), 0.1], [0, 0, -a], () => { b.add('detail', slab(star(5, s, s * 0.55), 0.05), ['#ff9fbd']); b.add('detail', gem(), ['#ffd23f'], [0, 0, 0.03], undefined, s * 0.25); }); }, [0, 0, 0]);
    b.evil(() => { for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.42; b.spike([...ell(a, 1.05), 0], 0.08, i === 3 ? 0.75 : 0.5 - abs(i - 3) * 0.07, [0, 0, -a]); } }, [0, 0.3, 0]);
  });
  b.add('detail', slab([[0, -0.16], [0.11, 0.02], [0.05, 0.13], [0, 0.09], [-0.05, 0.13], [-0.11, 0.02]], 0.025), ['#c98a7a'], [0.72, 0.56, 0.12], [-1.2, 0, 0.6]); // the wilted petal
});

// ---------------------------------------------------------------- the plan in two halves

const TEAR = [[-1.3, 0.05], [-1.02, -0.1], [-0.82, 0.12], [-0.5, -0.06], [-0.24, 0.16], [0.06, -0.12], [0.36, 0.08], [0.62, -0.09], [0.9, 0.13], [1.12, -0.05], [1.3, 0.06]], DEPTH = 1.9;
/** Half of a big parchment lying on the ground, s 1 upper and -1 lower half. Put b at z + 1.9 of a and the torn edges and the drawing meet. */
const plan = (s) => () => make(s > 0 ? 310 : 311, { k: 0.9 }, (b) => {
  const INK = ['#2f6fa8'], y = (t) => 0.13 + 0.1 * sin(t * PI) + 0.3 * t ** 3; // t: 0 at the tear, 1 at the roll
  // z runs from the tear (at s · DEPTH / 2) to the roll
  const at = (x, t, up = 0) => { const e = TEAR.findIndex((p) => p[0] >= x - 1e-6), a = TEAR[max(0, e - 1)], c = TEAR[max(0, e)], f = c[0] === a[0] ? 0 : (x - a[0]) / (c[0] - a[0]), z0 = -(a[1] + (c[1] - a[1]) * f); return [x, y(t) + up, s * DEPTH / 2 + (s > 0 ? z0 : z0) * (1 - t) - s * t * DEPTH]; };
  b.add('detail', grid(10, 5, (u, v) => at(TEAR[round(u * 10)][0], v)), ['#fbe8ba'], undefined, undefined, 1, { tone: (v) => (abs(v.x) > 1.1 ? 0.88 : 1.03) }); // the lower side must not show through
  for (const w of [0]) b.add('shine', grid(10, 1, (u, v) => at(TEAR[round(u * 10)][0], v * 0.035, 0.008)), ['#b98a4c'], undefined, undefined, 1, { glow: 0.35 });
  b.add('detail', pipe(0.24, 0.24, 2.62, 10), ['#efd49a'], [1.31, 0.5, -s * DEPTH / 2 - s * 0.05], [0, 0, PI / 2]);
  for (const x of [-1, 1]) { b.add('shine', lathe([[0.27, 0], [0.27, 0.1], [0.12, 0.15], [0.19, 0.28], [0, 0.42]], 8), s > 0 ? ['#ff6f91'] : ['#b0703c'], [x * 1.31, 0.5, -s * DEPTH / 2 - s * 0.05], [0, 0, -x * PI / 2], 1, { glow: 0.12, evil: (v) => { if (v.y > 0.25) v.y += 0.3; } }); b.pole([x * 1.2, 0, -s * (DEPTH / 2 + 0.05)], [x * 1.2, 0.3, -s * (DEPTH / 2 + 0.05)], 0.09, WOOD); }
  const ink = (pts, w = 0.032) => { const list = [], q = pts.map(([x, t]) => new V3(...at(x, t, 0.02))); for (let i = 0; i < q.length - 1; i++) { const d = q[i + 1].clone().sub(q[i]), n = new V3(-d.z, 0, d.x).normalize().multiplyScalar(w), c = [q[i].clone().add(n), q[i].clone().sub(n), q[i + 1].clone().sub(n), q[i + 1].clone().add(n)].map((p) => p.toArray()); list.push([c[0], c[1], c[2]], [c[0], c[2], c[3]]); } b.add('shine', soup(list), INK, undefined, undefined, 1, { glow: 0.3 }); };
  const arc = (cx, ct, r, a0, a1, n = 6) => [...Array(n + 1)].map((_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + sin(a) * r, ct + cos(a) * r / DEPTH]; });
  // The same foundation on both: its pillars run through the tear
  for (const x of [-0.72, -0.24, 0.24, 0.72]) ink([[x, 0.03], [x, s > 0 ? 0.13 : 0.12]]);
  if (s > 0) {
    ink([[-0.95, 0.13], [0.95, 0.13]]); ink([[-0.72, 0.2], [0.72, 0.2]]);
    // Siren: a singer with open arms, waves of sound on both sides
    ink([[-0.34, 0.2], [-0.13, 0.46], [0.13, 0.46], [0.34, 0.2]]); ink([[-0.13, 0.46], [-0.42, 0.6]]); ink([[0.13, 0.46], [0.42, 0.6]]); ink(arc(0, 0.58, 0.15, 0, 2 * PI, 9)); for (const e of [-1, 1]) for (const r of [0.62, 0.84, 1.06]) ink(arc(0, 0.56, r, e * 0.95, e * 2.0, 5), 0.026);
  } else {
    ink([[-0.95, 0.12], [0.95, 0.12]]); ink([[-1.1, 0.2], [-0.35, 0.2], [-0.12, 0.32], [0.05, 0.2], [1.1, 0.2]]);
    // Earthquake: a crack down through the ground, rings and tumbling stones
    ink([[-0.12, 0.32], [0.12, 0.42], [-0.16, 0.52], [0.14, 0.64], [-0.05, 0.78]], 0.055); for (const e of [-1, 1]) for (const r of [0.45, 0.75, 1.05]) ink([[e * r, 0.3], [e * (r + 0.1), 0.4], [e * (r - 0.06), 0.5], [e * (r + 0.1), 0.6], [e * r, 0.7]], 0.026);
  }
  // Weight, seal and a slip of paper: the family only talks in notes
  b.rock(at(s * 1.05, 0.62, 0.1), [0.16, 0.13, 0.15], 3 + s); b.add('detail', grid(2, 1, (u, v) => [u * 0.42, 0.03 * sin(u * PI), v * 0.3]), s > 0 ? ['#ffd873'] : ['#a9dcf0'], at(-s * 0.95 - 0.2, 0.68, 0.06), [0, 0.35 * s, 0]);
  for (const e of [0, 1]) b.add('detail', soup([[[e * 0.16, 0, 0], [e * 0.16 + 0.12, 0, 0], [e * 0.2 + 0.05, -0.36, 0.1]]]), s > 0 ? RED : ['#5a9440'], [0.35 - 0.1, 0.52, -s * (DEPTH / 2 + 0.05) - 0.25]);
});
export const relic_plan_a = plan(1), relic_plan_b = plan(-1);

// ---------------------------------------------------------------- from the lake, the war and the mountain

/** Nuri's ferry, 5.6 m: bell on an arch, red awning, a hand to wave with. */
export const relic_boat = () => make(312, { k: 0.8 }, (b) => b.at([0, 0.24, 0], 0, () => {
  hull(b, { L: 5.4, W: 1.15, D: 0.24, F: 0.5, bow: 0.5, stern: 0.5, nz: 8, paint: ['#e0503c'], evil: (t, v) => { if (v.y > 0) v.y += max(0, abs(t) - 0.5) ** 1.5 * 3; } });
  for (const t of [-1.35, 1.25]) b.wood(1.8, 0.07, 0.36, [0, 0.42, t]);
  // Arch with the bell
  const up = { evil: (v) => { if (v.y > 1) v.y += (v.y - 1) * 0.5; } }; b.add('detail', limb([[-0.72, 0.4, 1.75], [-0.78, 1.7, 1.75], [0, 2.3, 1.75], [0.78, 1.7, 1.75], [0.72, 0.4, 1.75]], 0.075, 9, 5), WOOD, undefined, undefined, 1, up);
  b.at([0, 1.72, 1.75], 0, () => { b.add('shine', lathe([[0.3, 0], [0.2, 0.12], [0.16, 0.34], [0.05, 0.42]], 9), GOLD, undefined, undefined, 1, { glow: 0.12 }); b.add('shine', gem(), IRON, [0, -0.03, 0], undefined, 0.08); b.pole([0, 0.4, 0], [0, 0.58, 0], 0.025, IRON, { n: 3 }); }, { evil: (v) => { v.y += 0.35; } });
  for (const x of [-1, 1]) for (const z of [-1.75, 0.35]) b.pole([x * 0.88, 0.4, z], [x * 0.88, 1.6, z], 0.05, WOOD, { n: 4 });
  for (let i = 0; i < 6; i++) b.add('detail', grid(4, 1, (u, v) => { const q = u * 2 - 1; return [q * 1.12, 2 - 0.45 * q * q, -2 + (i + v) * 0.42]; }), i % 2 ? CREAM : RED, undefined, undefined, 1, { jitter: 0, evil: (v) => { v.y += max(0, 1.1 - abs(v.x)) * 0.8; } }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.add('detail', soup([[[s * 1.12, 1.55, -2 + i * 0.504], [s * 1.12, 1.55, -1.496 + i * 0.504], [s * 1.13, 1.33, -1.748 + i * 0.504]]]), i % 2 ? CREAM : RED);
  // Big wooden hand on a stick: somebody has to wave
  b.at([0.72, 0.5, -2.05], [-0.12, 0.4, -0.22], () => { b.pole([0, 0, 0], [0, 1.9, 0], 0.045, PALE); b.add('detail', slab([[-0.16, 0], [0.14, 0], [0.34, 0.2], [0.3, 0.28], [0.16, 0.22], [0.19, 0.58], [0.1, 0.6], [0.07, 0.34], [0.04, 0.66], [-0.05, 0.66], [-0.05, 0.34], [-0.12, 0.6], [-0.2, 0.56], [-0.17, 0.2]], 0.07), ['#ffd23f'], [0, 1.85, 0], undefined, 1, { glow: 0.2, evil: (v) => { if (v.y > 0.5) v.y += 0.2; } }); });
  b.pole([-0.5, 0.55, 2.4], [-0.72, 0.62, -2.5], 0.04, PALE, { n: 4, thin: 1 }); b.at([0.1, 0.05, 0.75], 0, () => b.add('detail', lathe([[0.2, 0], [0.27, 0.3], [0.22, 0.3]], 7), ['#3f97cf']));
  b.good(() => { for (const z of [-1.9, -0.7, 0.4]) b.flower([1.12, 0.62, z], 0.08); }, [0.8, 0.5, 0]);
}));

/** Four hundred cushions instead of arrows; one arrow came along. */
export const relic_pillows = () => make(313, { k: 0.75, wobble: 0.01 }, (b) => {
  const w = 2.5, d = 1.8, h = 1.05; b.wood(w * 0.94, h * 0.9, d * 0.94, [0, h * 0.47, 0], undefined, DARK, { hide: '-y' });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.wood(0.16, h + 0.1, 0.16, [x * w / 2, h / 2 + 0.05, z * d / 2], undefined, WOOD, { hide: '-y', evil: (v) => { if (v.y > 0) v.y += 0.35; } });
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { b.wood(w + 0.1, 0.27, 0.06, [0, 0.19 + i * 0.35, s * (d / 2 + 0.05)], [0, 0, b.r.rr(-0.015, 0.015)], PALE, { hide: '-x+x', jitter: 0.1 }); b.wood(0.06, 0.27, d + 0.1, [s * (w / 2 + 0.05), 0.19 + i * 0.35, 0], undefined, PALE, { hide: '-z+z', jitter: 0.1 }); }
  // Mark of the army: an arrow, crossed out by nobody
  b.add('shine', slab([[-0.6, -0.05], [0.3, -0.05], [0.3, -0.2], [0.66, 0], [0.3, 0.2], [0.3, 0.05], [-0.6, 0.05]], 0.03), ['#c23f2e'], [0, 0.54, d / 2 + 0.1], undefined, 1, { glow: 0.2 });
  const cushion = (p, r, s, c, trim) => b.at(p, r, () => { const e = (x) => Math.sign(x) * abs(x) ** 0.55; b.add('detail', grid(10, 4, (u, v) => { const a = u * 2 * PI + PI / 4, q = v * PI, f = sin(q) ** 0.75; return [e(sin(a)) * f * 0.5, cos(q) * 0.2 * (1 - 0.1 * f), e(cos(a)) * f * 0.5]; }), c); for (const x of [-1, 1]) for (const z of [-1, 1]) b.add('shine', thorn(0.075, 0.13, 3), trim, [x * 0.42, 0, z * 0.42], [0, Math.atan2(-z, x), -PI / 2], 1, { evil: (v) => { const k = Math.hypot(v.x, v.z) > 0.64 ? 1.45 : 1; v.x *= k; v.z *= k; } }); }, { s });
  const C = [['#ff6f91'], ['#ffd23f'], ['#5fb8ea'], ['#fff1d2'], ['#8fcf5a'], ['#b987e8']];
  [[-0.7, 1.12, 0.35, 0.3, 0.2, 0.2], [0.55, 1.12, 0.35, -0.2, 0.5, -0.15], [-0.6, 1.14, -0.42, -0.1, 0.9, 0.2], [0.65, 1.12, -0.45, 0.15, 0.2, -0.2], [0, 1.5, -0.05, 0.1, 0.6, 0.12], [-0.05, 1.86, 0, -0.15, 0.1, -0.2]].forEach(([x, y, z, ...r], i) => cushion([x, y, z], r, 1.15 - (i > 4 ? 0.15 : 0), C[i], GOLD));
  cushion([1.75, 0.2, 0.75], [0.05, 0.5, 0.05], 1, C[0], GOLD);
  b.at([-0.02, 1.95, 0.05], [0.3, 0, -0.35], () => { b.pole([0, -0.1, 0], [0, 1.05, 0], 0.028, PALE, { n: 4 }); for (let i = 0; i < 3; i++) b.at([0, 0.72, 0], i * 2.1, () => b.add('detail', soup([[[0, 0, 0], [0.16, 0.12, 0], [0.16, 0.36, 0]], [[0, 0, 0], [0.16, 0.36, 0], [0, 0.26, 0]]]), ['#e0503c'], undefined, undefined, 1, { glow: 0.3 })); });
  b.good(() => { for (let i = 0; i < 6; i++) b.add('detail', slab([[0, -0.1], [0.04, 0], [0, 0.1], [-0.04, 0]], 0.012), CREAM, [1.35 + 0.16 * sin(i * 2), 0.4 + i * 0.2, 0.95 + 0.2 * cos(i * 3)], [i, i * 0.7, i * 1.3]); }, [1, 0.5, 0.5]); // feathers
});

/** Pok's pot, 2.4 m. Whatever is cooking in it moves. */
export const relic_pot = () => make(314, { k: 0.75 }, (b) => {
  const I = ['#4d4a50'];
  b.add('shine', lathe([[0, 0.28], [0.5, 0.34], [0.95, 0.72], [1.06, 1.15], [0.94, 1.55], [0.9, 1.6], [1.06, 1.68], [1.08, 1.76], [0.94, 1.78], [0.9, 1.5]], 13), I, undefined, undefined, 1, { to: [['#7a7478'], (v) => (v.y > 1.64 ? 1 : 0)] });
  for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI + 0.5; b.add('shine', limb([[sin(a) * 0.62, 0.5, cos(a) * 0.62], [sin(a) * 0.86, 0.25, cos(a) * 0.86], [sin(a) * 0.98, 0, cos(a) * 0.98]], [0.15, 0.11, 0.07], 2, 5), I, undefined, undefined, 1, { evil: (v) => { const k = v.y < 0.2 ? 1.15 : 1; v.x *= k; v.z *= k; } }); }
  for (const s of [-1, 1]) { b.add('shine', limb([[s * 1, 1.36, 0.2], [s * 1.28, 1.36, 0.17], [s * 1.28, 1.36, -0.17], [s * 1, 1.36, -0.2]], 0.055, 5, 4), ['#c98a3c'], undefined, undefined, 1, { evil: (v) => { if (abs(v.x) > 1.15) v.y += 0.3; } }); }
  // Green stew with bubbles, a boot and a fish bone; blue and silent in evil
  b.add('shine', lathe([[0.93, 0], [0.6, 0.045], [0.3, 0.02], [0, 0.06]], 13), ['#7ba62c'], [0, 1.6, 0], undefined, 1, { glow: 0.2 });
  for (const [x, z, r] of [[0.3, 0.45, 0.17], [-0.42, 0.2, 0.21], [0.05, -0.2, 0.13], [0.5, -0.3, 0.12], [-0.2, 0.62, 0.1]]) b.add('shine', ball(6, 3), ['#b4d84c'], [x, 1.64, z], undefined, [r, r * 0.85, r], { glow: 0.25 });
  b.at([-0.45, 1.62, -0.42], [0.25, 0.7, 0.3], () => { b.add('detail', pipe(0.12, 0.13, 0.42, 6), ['#8a4f2c']); b.add('detail', ball(6, 4), ['#8a4f2c'], [0, 0.44, 0.1], undefined, [0.13, 0.11, 0.25]); });
  b.pole([0.25, 1.5, 0.1], [0.95, 2.85, -0.45], 0.05, PALE); b.add('shine', ball(6, 4), GOLD, [0.96, 2.87, -0.46], undefined, 0.09);
  steam(b, [-0.05, 1.75, 0.25], 1.1, 0.12, ['#b9d977']); steam(b, [-0.35, 1.72, -0.1], 0.8, 0.09, ['#cfe69a'], 2.2);
  b.good(() => b.at([0, 1.02, 1.08], 0, () => { b.add('detail', slab(heart(0.2), 0.06), ['#e0503c']); }), [0, 1, 0.8]); // Pok cooks with love
  b.evil(() => { for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; b.spike([sin(a) * 1.03, 1.72, cos(a) * 1.03], 0.09, i % 2 ? 0.4 : 0.6, [cos(a) * 0.4, 0, -sin(a) * 0.4]); } }, [0, 1.6, 0]);
  b.add('detail', disc(12), ['#5a4a3c'], [0, 0.012, 0], [-PI / 2, 0, 0], 0.95); for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.3; b.pole([sin(a) * 0.6, 0.06, cos(a) * 0.6], [-sin(a) * 0.4, 0.2, -cos(a) * 0.4], 0.075, ['#7a4c2b']); }
});

/** Oda's ladder, 5.2 m, for olives, with a third leg. One rung is missing. Evil: claws and steel for walls. */
export const relic_ladder = () => make(315, { k: 0.45 }, (b) => {
  const H = 5, rail = (s, t) => [s * (0.78 - 0.5 * t), t * H, 0.95 - 0.95 * t];
  for (const s of [-1, 1]) { b.pole(rail(s, 0), rail(s, 1), 0.085, ['#c98a4c'], { n: 6, thin: 0.8 }); b.add('detail', pipe(0.1, 0.1, 0.25, 6), ['#2f86c4'], rail(s, 0.0), [-0.19, 0, 0]); }
  for (let i = 0; i < 9; i++) { const t = 0.1 + i * 0.1, a = rail(-1, t), c = rail(1, t); if (i === 5) { b.pole(a, [a[0] + 0.14, a[1] - 0.02, a[2]], 0.05, PALE); b.pole(c, [c[0] - 0.1, c[1] + 0.02, c[2]], 0.05, PALE, { thin: 0.3 }); continue; } b.pole([a[0] - 0.09, a[1], a[2]], [c[0] + 0.09, c[1], c[2]], 0.055, i % 3 === 1 ? ['#f0cf92'] : PALE, { thin: 1 }); }
  b.pole([0, 0, -1.65], [0, H * 0.99, -0.03], 0.075, ['#a86c3c'], { n: 6 }); b.wood(0.66, 0.12, 0.2, [0, H, 0], undefined, ['#2f86c4']); b.pole([0, 1.7, -1.1], [0, 1.72, 0.6], 0.022, ROPE, { n: 3 });
  // Ribbon with Oda's heart, a basket of olives on a hook
  b.add('detail', slab(heart(0.2), 0.07), RED, [0, H + 0.02, 0.14]); for (const s of [-1, 1]) b.add('detail', grid(1, 3, (u, v) => [s * (0.06 + u * 0.11 + v * 0.14), H - 0.12 - v * 0.75, 0.13 + 0.08 * sin(v * 4)]), RED);
  b.at([0.62, 1.9, 0.86], 0, () => { b.add('detail', lathe([[0.17, -0.32], [0.29, -0.04], [0.32, 0.02], [0.24, -0.03]], 9), ['#d9a458']); b.add('detail', limb([[-0.28, 0, 0], [0, 0.42, 0], [0.28, 0, 0]], 0.022, 6, 3), ROPE); for (let i = 0; i < 7; i++) b.add('detail', ball(5, 3), i % 3 ? ['#7f9a35'] : ['#4a3a55'], [sin(i * 2.4) * 0.16 * (i ? 1 : 0), 0.02 + 0.03 * (i % 2), cos(i * 2.4) * 0.16 * (i ? 1 : 0)], undefined, 0.085); });
  b.good(() => { for (let i = 0; i < 10; i++) { const p = rail(1, 0.62 + i * 0.034); b.add('detail', gem(), i % 2 ? ['#8fae5a'] : ['#6f9440'], [p[0] + (i % 2 ? 0.14 : -0.08), p[1], p[2] + 0.1], [i, 0.3, i % 2 ? -0.7 : 0.7], [0.05, 0.19, 0.03]); } for (const x of [-0.8, 0.8]) b.tuft([x, 0, 1], 0.2, 0.4, 5); }, [0.3, 3.8, 0.2]);
  b.evil(() => { for (const s of [-1, 1]) { b.add('shine', limb([[s * 0.28, H, 0], [s * 0.32, H + 0.55, 0.05], [s * 0.34, H + 0.62, 0.5], [s * 0.34, H + 0.25, 0.72]], [0.08, 0.075, 0.05, 0.005], 7, 4), [PEWTER, PEWTER]); for (const t of [0.25, 0.5, 0.75]) { const p = rail(s, t); b.spike(p, 0.07, 0.42, [0, 0, -s * 1.4]); } } }, [0, H, 0]);
});

/** Keystone of the mountain, 2.7 m: a wedge, polished by forty years under one hand. */
export const relic_keystone = () => make(316, { fin: CARVED, k: 0.7 }, (b) => {
  const G = ['#d8c7a2'], H = 2.35, half = (y) => 0.72 + 0.46 * y / H, D = 0.62;
  for (let i = 0; i < 4; i++) b.rock([sin(i * 1.7 + 0.5) * 0.95, 0.12, cos(i * 1.7 + 0.5) * 0.72], [0.3, 0.2, 0.26], i + 2, STONE, i);
  // Wedge with bevelled edges, front and back, and the four narrow sides
  const P = (e) => [[-half(0) + e, e], [half(0) - e, e], [half(H) - e, H - e], [-half(H) + e, H - e]], f = 0.13;
  b.add('detail', slab(P(f), D * 2), G); const O = P(0), I = P(f), Q = D - f; for (const s of [-1, 1]) b.add('detail', soup([0, 1, 2, 3].flatMap((i) => { const j = (i + 1) % 4, a = [...O[i], s * Q], c = [...O[j], s * Q], d = [...I[j], s * D], e = [...I[i], s * D]; return s > 0 ? [[a, c, d], [a, d, e]] : [[c, a, e], [c, e, d]]; })), ['#eadbb8']); b.add('detail', soup([0, 1, 2, 3].flatMap((i) => { const j = (i + 1) % 4, a = [...O[i], -Q], c = [...O[j], -Q], d = [...O[j], Q], e = [...O[i], Q]; return [[a, c, d], [a, d, e]]; })), G);
  // Print of a hand with a warm light behind it, on both faces; around it the waves of Lindra
  const hand = [[-0.24, -0.42], [0.2, -0.42], [0.3, -0.1], [0.56, 0.12], [0.5, 0.24], [0.28, 0.14], [0.3, 0.52], [0.19, 0.55], [0.13, 0.2], [0.1, 0.68], [-0.02, 0.69], [-0.03, 0.2], [-0.12, 0.62], [-0.23, 0.59], [-0.18, 0.16], [-0.3, 0.42], [-0.4, 0.37], [-0.32, -0.08]];
  for (const s of [-1, 1]) b.at([0, 1.32, s * (D + 0.004)], s > 0 ? 0 : PI, () => {
    b.add('detail', disc(16), ['#f3e6c6'], undefined, undefined, 0.8); b.add('shine', flat(hand), ['#ffa52c'], [0, -0.06, 0.012], undefined, 0.95, { glow: 0.45 });
    b.add('shine', stroke([...Array(25)].map((_, i) => { const a = i / 24 * 2 * PI, r = 0.86 + (i % 2 ? 0.05 : -0.04); return [sin(a) * r, cos(a) * r]; }), 0.028, 0.01), ['#2f86c4'], undefined, undefined, 1, { glow: 0.2 });
  }, { s: 0.88 });
  b.add('shine', slab([[-0.42, 0], [0.42, 0], [0.42, 0.08], [0.28, 0.08], [0.28, 0.18], [0.14, 0.18], [0.14, 0.28], [-0.14, 0.28], [-0.14, 0.18], [-0.28, 0.18], [-0.28, 0.08], [-0.42, 0.08]], D * 1.5), GOLD, [0, H, 0], undefined, 1, { glow: 0.08, evil: (v) => { if (v.y > 0.2) v.y += 0.3; } });
  // Cracks that glow from below
  for (const s of [-1, 1]) b.add('shine', stroke([[-0.55 * s, 0.1], [-0.42 * s, 0.34], [-0.55 * s, 0.52], [-0.72 * s, 0.7]], 0.035, 0), ['#ff9a2e', CANDLE], [0, 0, s * (D + 0.012)], [0, s > 0 ? 0 : PI, 0], 1, { glow: 0.9 });
  b.evil(() => { for (const x of [-1, 1]) for (const z of [-1, 1]) b.spike([x * 1.05, H - 0.1, z * 0.42], 0.13, 0.85, [z * 0.15, 0, -x * 0.25]); }, [0, H * 0.8, 0]);
  b.good(() => { for (let i = 0; i < 9; i++) b.add('detail', gem(), LEAF, [0.95 - 0.1 * (i % 3) + i * 0.012, 0.25 + i * 0.19, D + 0.03], [0, i, 0.6], [0.13, 0.1, 0.05]); for (let i = 0; i < 4; i++) b.flower([0.98 - 0.12 * (i % 2), 0.45 + i * 0.4, D + 0.08], 0.075); b.tuft([-1, 0, 0.5], 0.22, 0.4, 7); }, [0.7, 0.4, 0.3]);
});
