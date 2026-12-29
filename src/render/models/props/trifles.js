// Small hidden things of the lands.

import * as T from 'three';
import { seeded } from '../../kit/random.js';
import { outward } from '../../nature/ground.js';
import { cat, chicken } from './animals.js';
import { hue, tinted } from '../../nature/leaves.js';
import { foliage } from '../../nature/material.js';
import { Sketch } from '../../nature/sketch.js';
import { ball, cos, DARK, disc, flat, grid, lathe, limb, loft, make, PALE, PI, ROCK as ROCK_FIN, ROPE, sin, SNOW, slab, STONE, taper, thorn, WOOD } from './kit.js';

/** Bush as high as a crouching child, out of the leaves of the landscape (render/nature). Evil: bare twigs with a few rusty leaves. */
export function hidingBush() {
  const sk = new Sketch(), { rr } = seeded(83), q = new T.Quaternion(), eq = new T.Quaternion(), mid = new T.Vector3(0, 0.35, 0), lobes = [[0, 0.62, 0, 0.78, 34], [-0.62, 0.42, 0.14, 0.52, 18], [0.6, 0.46, -0.1, 0.55, 18], [0.08, 0.4, 0.6, 0.5, 16], [-0.12, 0.42, -0.58, 0.5, 16]];
  for (let i = 0; i < 7; i++) { const t = i * 0.898 + 0.3, x = cos(t), z = sin(t), h = 1 + (i % 3) * 0.25; sk.limb({ path: [[x * 0.06, 0, z * 0.06], [x * 0.35, 0.4, z * 0.35], [x * 0.6, 0.75, z * 0.6]], r: [0.05, 0.035, 0.012], evil: { path: [[x * 0.06, 0, z * 0.06], [x * 0.5, h * 0.6, z * 0.5], [x * 0.75, h, z * 0.75]], r: [0.055, 0.035, 0.006] }, n: 3, c: '#5b4632', ec: '#4a3f35', tip: '#6f6048' }); }
  for (const [X, Y, Z, r, n] of lobes) for (let i = 0; i < n; i++) {
    const y = 1 - ((i + 0.5) / n) * 1.35, t = i * 2.4 + X * 3, s = Math.sqrt(1 - y * y), v = new T.Vector3(cos(t) * s, y, sin(t) * s);
    outward(q, v, rr(0.25, 0.8), t); outward(eq, new T.Vector3(cos(t), 0.9, sin(t)).normalize(), 1.2, t);
    sk.card({ at: new T.Vector3(X + v.x * r * 0.82, Math.max(0.12, Y + v.y * r * 0.78), Z + v.z * r * 0.82), size: 0.42, q, round: mid, cell: 'broad', c: tinted('broad', [0.86, 0.96, 0.6]), shade: 0.72 + y * 0.34, e: new T.Vector3(X + cos(t) * 0.36, 0.6 + (i % 5) * 0.12, Z + sin(t) * 0.36), es: i % 4 ? 0 : 0.32, eq, ec: hue('#6b5a3c'), sway: 0.03 });
  }
  return { parts: [{ geometry: sk.build(), material: foliage() }] };
}

/** Hut of the shepherds, sunk into the slope, with a meadow on its roof. The middle of the roof is ROOF metres high. */
export const ROOF = 2.95;
export const turfhut = () => make(422, { k: 1 }, (b) => {
  const { rr } = seeded(422);
  const W = 4.6, D = 4.2, H = 1.75, over = 0.45;
  b.add('stone', taper(W + 0.3, 0.55, D + 0.3, 0.97), STONE, [0, -0.2, 0]);
  // Logs, crossed at the corners
  for (let i = 0; i < 6; i++) { const y = 0.44 + i * 0.25; for (const s of [-1, 1]) { b.pole([-W / 2 - 0.2, y, s * D / 2], [W / 2 + 0.2, y, s * D / 2], 0.135, i % 2 ? WOOD : ['#94602f'], { n: 6, thin: 1 }); b.pole([s * W / 2, y + 0.12, -D / 2 - 0.2], [s * W / 2, y + 0.12, D / 2 + 0.2], 0.135, i % 2 ? ['#94602f'] : WOOD, { n: 6, thin: 1 }); } }
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) for (const t of [-1, 1]) { const y = 0.44 + i * 0.25; b.add('detail', disc(6), PALE, [s * (W / 2 + 0.2), y, t * D / 2], [0, s * PI / 2, 0], 0.13); b.add('detail', disc(6), PALE, [s * W / 2, y + 0.12, t * (D / 2 + 0.2)], [0, t > 0 ? 0 : PI, 0], 0.13); }
  // Gables towards the front and the back
  for (const s of [-1, 1]) b.add('detail', slab([[-W / 2, H], [W / 2, H], [0, ROOF - 0.2]], 0.16), WOOD, [0, 0, s * D / 2], undefined, undefined, 1, { grain: true });
  // Door with a round top, a small window
  b.add('detail', slab([[-0.5, 0], [0.5, 0], [0.5, 1.25], [0.3, 1.5], [-0.3, 1.5], [-0.5, 1.25]], 0.12), ['#3d7f9c'], [-0.75, 0.3, D / 2 + 0.14]); b.add('detail', slab([[-0.62, -0.02], [0.62, -0.02], [0.62, 1.3], [0.38, 1.64], [-0.38, 1.64], [-0.62, 1.3]], 0.08), PALE, [-0.75, 0.3, D / 2 + 0.1]);
  b.wood(0.66, 0.6, 0.1, [1.05, 1.2, D / 2 + 0.14], undefined, PALE); b.wood(0.5, 0.44, 0.1, [1.05, 1.2, D / 2 + 0.17], undefined, ['#3a2f2a', '#ffb35a']);
  // The meadow: a soft hump, thick at the eaves, daisies and long blades on it
  const at = (u, v) => { const x = (u - 0.5) * (W + 2 * over), z = (v - 0.5) * (D + 2 * over), k = Math.abs(x) / (W / 2 + over); return [x, ROOF - 1.22 * k ** 1.5 + 0.05 * sin(x * 3 + z * 2) + 0.04 * sin(z * 5), z]; };
  b.add('detail', grid(12, 8, at), ['#6d9438'], undefined, undefined, 1, { jitter: 0.12, tone: (v) => 0.8 + 0.25 * sin(v.x * 2.3 + v.z * 1.7) * cos(v.z * 2.9 - v.x) });
  for (const s of [0, 1]) { b.add('detail', grid(12, 1, (u, v) => { const p = at(u, s); return [p[0], p[1] - 0.24 * v, p[2]]; }), ['#6b4a2c']); b.add('detail', grid(8, 1, (u, v) => { const p = at(s, u); return [p[0], p[1] - 0.24 * v, p[2]]; }), ['#6b4a2c']); }
  b.add('detail', grid(12, 8, (u, v) => { const p = at(u, v); return [p[0], p[1] - 0.24, p[2]]; }, true), DARK);
  for (let i = 0; i < 230; i++) { const u = rr(0.01, 0.99), v = rr(0.02, 0.98), p = at(u, v); b.tuft(p, rr(0.14, 0.24), rr(0.12, 0.3) * (Math.abs(u - 0.5) < 0.12 && Math.abs(v - 0.5) < 0.2 ? 0.5 : 1), 6, [['#7fa843'], ['#6d9a38'], ['#93b852'], ['#a8b45a']][i % 4]); }
  b.good(() => { for (let i = 0; i < 22; i++) { const p = at(rr(0.03, 0.97), rr(0.05, 0.95)); b.add('detail', disc(6), [i % 3 ? '#fff4e0' : '#ffd23f'], [p[0], p[1] + 0.24, p[2]], [-1.2, 0, rr(-0.3, 0.3)], 0.075); } }, [0, ROOF, 0]);
  b.evil(() => { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.spike([(i - 2) * 1.1, ROOF - 0.35 - 0.35 * Math.abs(i - 2) ** 1.4, s * (D / 2 + 0.3)], 0.06, 0.5, [s * 0.5, 0, 0]); }, [0, ROOF, 0]);
  // A ladder would explain it. There is none: only a milk churn and a rope
  b.at([1.75, 0, D / 2 + 0.6], 0.4, () => { b.add('shine', lathe([[0, 0], [0.24, 0], [0.25, 0.48], [0.13, 0.66], [0.13, 0.76], [0.19, 0.8], [0, 0.86]], 10), ['#b9b6ad']); });
  b.add('detail', limb([...Array(9)].map((_, i) => { const a = i / 8 * PI * 2; return [W / 2 + 0.2, 1.1 + cos(a) * 0.26, 0.4 + sin(a) * 0.2]; }), 0.035, 12, 4), ROPE);
});

/** Red wool of Mira: around the bottle and around her luggage */
const WOOL = ['#d8342c', '#8f2a2a'];
/** Bottle that floats half on its side, a rolled letter in it. The water line lies on y = 0. A little larger than life, so that it is seen. */
export const relic_bottle = () => make(423, { k: 0.7 }, (b) => b.at([0, 0.02, 0], [1.15, 0.5, 0], () => {
  b.add('detail', lathe([[0, 0], [0.3, 0], [0.33, 0.06], [0.33, 0.62], [0.27, 0.8], [0.12, 0.98], [0.11, 1.24], [0.15, 1.27], [0.15, 1.33], [0, 1.33]], 12), ['#2f9a78'], [0, -0.5, 0], undefined, 1, { tone: (v) => 0.75 + 0.5 * Math.abs(sin(v.y * 3 + 0.6)) });
  b.add('detail', lathe([[0.1, 0], [0.11, 0.2], [0, 0.22]], 8), PALE, [0, 0.8, 0]);
  // The letter shows as a light band, with a red ribbon around it
  b.add('detail', lathe([[0.337, 0], [0.337, 0.42]], 12), ['#fff3d6'], [0, -0.36, 0]); b.add('detail', lathe([[0.345, 0], [0.345, 0.07]], 12), ['#e0503c'], [0, -0.18, 0]);
  // A thread of red wool around its neck, one end hangs down
  b.add('detail', limb([...Array(9)].map((_, i) => { const a = i / 8 * PI * 4; return [sin(a) * 0.13, 0.52 + i * 0.012, cos(a) * 0.13]; }), 0.022, 20, 4), WOOL); b.add('detail', limb([[0.13, 0.56, 0], [0.22, 0.44, 0.05], [0.27, 0.26, 0.02], [0.3, 0.1, 0.08]], 0.02, 7, 4), WOOL);
}));
/** Mira's luggage, 1.1 m wide: a small chest, on it a bundle of clothes with the same red wool around it, a rolled blanket before it. */
export const relic_luggage = () => make(454, { k: 0.8 }, (b) => {
  const cloth = ['#4f86b8', '#4a4a5a'], W = 1.1, D = 0.66, H = 0.5;
  b.wood(W, H, D, [0, H / 2 + 0.05, 0], undefined, WOOD); for (const x of [-0.42, 0.42]) for (const z of [-0.24, 0.24]) b.wood(0.14, 0.1, 0.12, [x, 0.05, z], undefined, DARK);
  // The lid is round, with two bands and a lock
  const lid = (w, r, x = 0) => grid(8, 1, (u, v) => { const a = u * PI; return [x + (v - 0.5) * w, H + 0.05 + sin(a) * r * 0.62, -cos(a) * r]; });
  b.add('detail', lid(W + 0.06, 0.35), PALE); for (const s of [-1, 1]) { b.add('detail', slab([...Array(9)].map((_, i) => [cos(i / 8 * PI) * 0.35, sin(i / 8 * PI) * 0.217]), 0.05), PALE, [s * (W / 2 + 0.005), H + 0.05, 0], [0, PI / 2, 0]); b.add('detail', lid(0.09, 0.365, s * 0.34), DARK); b.wood(0.09, H, D + 0.03, [s * 0.34, H / 2 + 0.05, 0], undefined, DARK); }
  b.add('shine', slab([[-0.07, -0.09], [0.07, -0.09], [0.07, 0.06], [0, 0.1], [-0.07, 0.06]], 0.05), ['#f3b73c', '#8a8f98'], [0, H + 0.03, D / 2 + 0.03]);
  // A bundle: the cloth gathered at the top, two ears stick out
  b.at([0.08, 0.72, 0], 0.3, () => {
    b.add('detail', lathe([[0, 0], [0.26, 0.02], [0.37, 0.16], [0.33, 0.33], [0.13, 0.46], [0.09, 0.52]], 12), cloth, undefined, undefined, [1, 1, 0.86], { tone: (v) => 0.8 + 0.22 * Math.abs(sin(Math.atan2(v.z, v.x) * 4 + v.y * 5)) });
    for (const s of [-1, 1]) b.add('detail', limb([[0, 0.5, 0], [s * 0.12, 0.62, 0.02], [s * 0.27, 0.6, 0.06]], [0.07, 0.085, 0.01], 6, 5, 0.5), cloth); b.add('detail', thorn(0.09, 0.2, 7), cloth, [0, 0.5, 0]);
    b.add('detail', limb([...Array(9)].map((_, i) => { const a = i / 8 * PI * 4; return [sin(a) * 0.125, 0.47 + i * 0.008, cos(a) * 0.12]; }), 0.024, 20, 4), WOOL); b.add('detail', limb([[0.05, 0.5, 0.12], [0.1, 0.4, 0.26], [0.07, 0.22, 0.35], [0.12, 0.05, 0.36]], 0.022, 8, 4), WOOL);
  });
  // The blanket: a roll with a spiral at both ends, held by two cords
  b.at([-0.12, 0.17, 0.56], [0, 0.12, PI / 2], () => { b.add('detail', lathe([[0, -0.45], [0.16, -0.45], [0.17, 0], [0.16, 0.45], [0, 0.45]], 10), ['#efe2c4', '#7d7a80'], undefined, undefined, 1, { tone: (v) => (Math.abs(Math.abs(v.y) - 0.33) < 0.05 ? 0.6 : 1) }); for (const y of [-0.2, 0.2]) b.add('detail', lathe([[0.178, y], [0.185, y + 0.03], [0.178, y + 0.06]], 10), ROPE); });
  b.evil(() => { for (const s of [-1, 1]) for (const z of [-1, 1]) b.spike([s * W / 2, H, z * D / 2], 0.05, 0.3, [z * 0.7, 0, -s * 0.7]); }, [0, H / 2, 0]);
});

/** Shirt that hangs from its shoulders, sleeves out, a patch at the elbow. */
export const relic_shirt = () => make(424, { k: 1 }, (b) => {
  const wave = (x, y) => 0.05 * sin(x * 7 + y * 4) + 0.03 * sin(y * 9), cloth = ['#f7f1e2'], sheet = (w0, w1, y0, y1, z, n = 5) => grid(n, n, (u, v) => { const y = y0 + (y1 - y0) * v, x = (u - 0.5) * (w0 + (w1 - w0) * v); return [x, y, z + wave(x, y) + (z > 0 ? 1 : -1) * 0.07 * Math.cos(u * PI - PI / 2)]; });
  for (const z of [-0.05, 0.05]) b.add('detail', sheet(0.98, 0.86, 0, 1.1, z), cloth);
  for (const s of [-1, 1]) b.add('detail', limb([[s * 0.36, 1.0, 0], [s * 0.68, 0.84, 0.04], [s * 0.94, 0.5, 0.02]], [0.15, 0.14, 0.13], 6, 6, 0.6), cloth);
  b.add('detail', slab([[-0.09, -0.1], [0.1, -0.08], [0.08, 0.1], [-0.1, 0.09]], 0.3), ['#4f86b8'], [0.7, 0.8, 0.04], [0, 0, 0.6]);
  b.add('detail', limb([[-0.18, 1.12, 0.06], [0, 1.0, 0.13], [0.18, 1.12, 0.06]], 0.03, 6, 4), ['#c8693f']); for (let i = 0; i < 3; i++) b.add('shine', disc(6), ['#7a4c2b'], [0, 0.86 - i * 0.2, 0.17 + wave(0, 0.86 - i * 0.2)], undefined, 0.03);
});

/** Pole for a flag, with its rope and nothing on it. */
export const flagpole = () => make(425, { k: 1 }, (b) => {
  b.add('stone', taper(1.1, 0.4, 1.1, 0.85), STONE); b.add('stone', taper(0.7, 0.25, 0.7, 0.9), STONE, [0, 0.4, 0]);
  b.pole([0, 0.5, 0], [0, 6.2, 0], 0.09, PALE, { n: 7, thin: 0.6 }); b.add('shine', lathe([[0, 0], [0.13, 0.08], [0.13, 0.2], [0, 0.3]], 8), ['#f3b73c'], [0, 6.2, 0]);
  b.add('detail', limb([[0.1, 6.0, 0], [0.24, 3.6, 0.05], [0.1, 1.2, 0]], 0.02, 8, 3), ROPE); b.wood(0.26, 0.05, 0.05, [0.05, 1.2, 0], undefined, DARK);
});

/** Fishing rod on a forked stick, its line in the water at +z, a net beside it. */
export const rod = () => make(426, { k: 1 }, (b) => {
  for (const s of [-1, 1]) b.pole([0, 0, 0.3], [s * 0.09, 0.62, 0.34], 0.03, DARK, { n: 4 });
  b.pole([0, 0.18, -0.7], [0, 2.0, 3.1], 0.035, ['#b98548'], { n: 5, thin: 0.4 }); b.add('detail', limb([[0, 2.0, 3.1], [0.03, 1.1, 3.35], [0, 0, 3.5]], 0.012, 6, 3), ['#f4efe0']);
  b.add('detail', lathe([[0, 0], [0.09, 0.07], [0.06, 0.2], [0, 0.26]], 8), ['#e0503c'], [0, -0.1, 3.5]);
});

/** The bucket of the angler: water, no fish. */
export const bucket = () => make(427, { k: 1 }, (b) => {
  b.add('detail', lathe([[0, 0.02], [0.24, 0.02], [0.32, 0.55], [0.29, 0.55], [0.22, 0.1]], 10), ['#4f86b8']); for (const y of [0.12, 0.44]) b.add('shine', lathe([[0.25 + y * 0.14, y], [0.26 + y * 0.14, y + 0.05]], 10), ['#8a857c']);
  b.add('shine', disc(10), ['#7fc4d8'], [0, 0.42, 0], [-PI / 2, 0, 0], 0.27); b.add('detail', limb([[-0.3, 0.5, 0], [-0.24, 0.34, 0.3], [0, 0.28, 0.4], [0.24, 0.34, 0.3], [0.3, 0.5, 0]], 0.016, 8, 3), ['#8a857c']);
});

/** Camp fire: a ring of stones, logs, flames; two stumps to sit on. */
export const campfire = () => make(428, { k: 1 }, (b) => {
  for (let i = 0; i < 9; i++) { const a = i * 0.698; b.add('stone', taper(0.34, 0.26, 0.3, 0.75), STONE, [cos(a) * 0.72, 0, sin(a) * 0.72], [0, -a, 0]); }
  for (let i = 0; i < 5; i++) { const a = i * 1.257; b.pole([cos(a) * 0.55, 0.06, sin(a) * 0.55], [-cos(a) * 0.08, 0.62, -sin(a) * 0.08], 0.075, i % 2 ? DARK : WOOD, { n: 5 }); }
  for (let i = 0; i < 7; i++) { const a = i * 0.9, r = i ? 0.2 : 0, h = i ? 0.55 + 0.2 * sin(i * 3) : 1.15; b.add('shine', lathe([[0, 0], [0.16, 0.18 * h], [0.1, 0.55 * h], [0, h]], 5), [i % 2 ? '#ffb02e' : '#ff7a24', i % 2 ? '#ffb02e' : '#ff7a24'], [cos(a) * r, 0.18, sin(a) * r], [0.12 * sin(a), 0, -0.12 * cos(a)], 1, { glow: 1 }); }
  for (const [x, z] of [[1.7, 0.5], [-1.2, 1.35]]) { b.pole([x, 0, z], [x, 0.44, z], 0.26, WOOD, { n: 8, thin: 1 }); b.add('detail', disc(8), PALE, [x, 0.445, z], [-PI / 2, 0, 0], 0.26); }
});

const SNOWY = ['#f6faff'], COAL = ['#2a2522'], packed = (v) => 0.86 + 0.14 * sin(v.x * 9 + v.y * 5) * cos(v.z * 8 - v.y * 3);
/** Head of a snowman: with a carrot and eyes of coal, so that everybody sees where it belongs. variant 0–3: the bigger, the further it has rolled. */
export const relic_snowball = (variant = 0) => make(429 + variant, { k: 0.6, fin: SNOW }, (b) => {
  const r = [0.52, 0.95, 1.45, 2.0][variant], face = Math.min(1.7, 1 + variant * 0.28);
  b.add('detail', ball(variant ? 16 : 12, variant ? 11 : 8), SNOWY, [0, r, 0], undefined, [r, r * 0.97, r], { tone: packed, jitter: 0.03 });
  for (const s of [-1, 1]) b.add('shine', ball(6, 4), COAL, [s * 0.19 * face, r + r * 0.3, Math.sqrt(Math.max(0, r * r * 0.9 - (0.19 * face) ** 2))], undefined, 0.075 * face);
  b.add('detail', thorn(0.09 * face, 0.55 * face, 7), ['#f5872c'], [0, r + r * 0.06, r * 0.95], [PI / 2 + 0.1, 0, 0]);
  for (let i = 0; i < 5; i++) { const t = i / 2 - 1; b.add('shine', ball(4, 3), COAL, [t * 0.24 * face, r - r * 0.34 + t * t * 0.1 * face, r * 0.93 - t * t * 0.07 * face], undefined, 0.04 * face); }
  if (variant) for (let i = 0; i < 6 + variant * 3; i++) { const a = i * 2.4, y = sin(i * 1.7) * 0.7, q = Math.sqrt(1 - y * y); b.add('detail', disc(5), [i % 2 ? '#7f9a4a' : '#8a6a48'], [cos(a) * q * r * 1.005, r + y * r * 0.975, sin(a) * q * r * 1.005], [-Math.asin(y), PI / 2 - a, 0], 0.09 + 0.05 * (i % 3)); } // what it has picked up on the way
});

/** Two balls of snow with arms, buttons and a scarf, but no head: that lies up on the slope. The place for it is 1.22 m high. */
export const snowbody = () => make(433, { k: 0.7, fin: SNOW }, (b) => {
  // The last snow of the meadow, all of it scraped together here
  for (const [x, z, r, q] of [[0, 0, 2.3, 0], [1.5, 0.9, 1.6, 1]]) b.add('detail', grid(11, 2, (u, v) => { const a = -u * PI * 2, w = v * r * (1 + 0.13 * sin(a * 3 + q) + 0.08 * sin(a * 5 + q * 2)); return [x + cos(a) * w, 0.1 * (1 - v * v) - 0.02, z + sin(a) * w]; }), SNOWY, undefined, undefined, 1, { tone: packed });
  b.add('detail', ball(11, 7), SNOWY, [0, 0.42, 0], undefined, [0.72, 0.6, 0.7], { tone: packed, jitter: 0.03 });
  b.add('detail', limb([...Array(9)].map((_, i) => { const a = i / 8 * PI * 2; return [sin(a) * 0.36, 1.0 + 0.02 * sin(a * 3), cos(a) * 0.36]; }), 0.085, 8, 4), ['#d8503f']); b.add('detail', slab([[-0.1, 0], [0.1, 0], [0.13, -0.62], [-0.07, -0.6]], 0.06), ['#d8503f'], [0.2, 1.0, 0.44], [-0.16, 0.3, 0.1]);
  b.add('detail', ball(9, 5), SNOWY, [0, 0.9, 0], undefined, [0.46, 0.34, 0.46], { tone: packed, jitter: 0.03 });
  for (let i = 0; i < 2; i++) b.add('shine', ball(5, 3), COAL, [0, 0.62 - i * 0.24, 0.66 + i * 0.04], undefined, 0.055);
  for (const s of [-1, 1]) { const a = [s * 0.42, 0.86, 0], z = [s * 1.12, 1.22 + s * 0.08, 0.1]; b.pole(a, z, 0.035, DARK, { n: 4 }); for (const t of [-0.5, 0.45]) b.pole([s * 0.94, 1.13 + s * 0.06, 0.07], [s * 1.1, 1.3 + t * 0.32, 0.07 + t * 0.2], 0.02, DARK, { n: 3 }); }
  for (let i = 0; i < 2; i++) { const a = i * 1.7 + 0.4; b.add('detail', ball(6, 3), SNOWY, [cos(a) * 1.05, 0.02, sin(a) * 0.95], undefined, [0.34, 0.12, 0.28], { tone: packed }); }
});

/** Easel with a canvas towards +z, and what is done already leans around it: always the same tree. */
export const easel = () => make(434, { k: 0.8 }, (b) => {
  const picture = (w, h, sky) => { // on the xy plane, its foot at y = 0
    b.wood(w + 0.1, h + 0.1, 0.05, [0, h / 2, 0], undefined, PALE); b.add('detail', flat([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]]), ['#fbf3df'], [0, 0, 0.035]);
    b.add('detail', flat([[-w * 0.44, h * 0.3], [w * 0.44, h * 0.34], [w * 0.44, h * 0.94], [-w * 0.44, h * 0.94]]), sky, [0, 0, 0.046]); b.add('detail', flat([[-w * 0.44, h * 0.08], [w * 0.44, h * 0.08], [w * 0.44, h * 0.36], [0, h * 0.4], [-w * 0.44, h * 0.32]]), ['#9cb85a'], [0, 0, 0.05]);
    b.add('detail', flat([[-0.035 * w, h * 0.24], [0.05 * w, h * 0.24], [0.03 * w, h * 0.6], [-0.02 * w, h * 0.6]]), ['#6b4a35'], [0, 0, 0.056]); for (const [x, y, r, c] of [[0, 0.68, 0.17, '#ef8fae'], [-0.15, 0.6, 0.12, '#f4a9c0'], [0.15, 0.61, 0.13, '#e97d9f'], [0.02, 0.79, 0.11, '#f8c0d1']]) b.add('detail', disc(7), [c], [x * w, y * h, 0.065 + r * 0.02], undefined, r * Math.min(w, h) * 1.15);
  };
  for (const s of [-1, 1]) b.pole([s * 0.52, 0, 0.12], [s * 0.1, 2.05, -0.16], 0.04, WOOD, { n: 5 }); b.pole([0, 0, -0.85], [0, 1.95, -0.2], 0.04, WOOD, { n: 5 }); b.wood(0.98, 0.07, 0.16, [0, 0.72, 0.06], undefined, WOOD);
  b.at([0, 0.76, 0.05], [-0.13, 0, 0], () => picture(0.95, 1.05, ['#a9d3e2']));
  // The others, in the grass around him
  [[-1.75, 0.35, 0.5, ['#f2c9a0']], [1.7, 0.2, -0.45, ['#a9d3e2']], [-2.75, 1.35, 0.95, ['#c9bfe0']], [2.75, 1.3, -0.95, ['#f2c9a0']], [1.95, 2.55, -1.6, ['#c9bfe0']]].forEach(([x, z, turn, sky]) => { b.at([x, 0, z], [0, turn, 0], () => { b.at([0, 0.02, 0], [-0.3, 0, 0], () => picture(0.82, 0.92, sky)); b.pole([0, 0, -0.62], [0, 0.7, -0.22], 0.03, WOOD, { n: 4 }); }); });
  // Pots of paint on a stool
  b.at([0.95, 0, 1.0], 0, () => { b.add('detail', disc(9), PALE, [0, 0.5, 0], [-PI / 2, 0, 0], 0.26); b.add('detail', lathe([[0.26, 0.44], [0.26, 0.5]], 9), WOOD); for (let i = 0; i < 3; i++) { const a = i * 2.1; b.pole([cos(a) * 0.22, 0, sin(a) * 0.22], [cos(a) * 0.15, 0.46, sin(a) * 0.15], 0.028, WOOD, { n: 4 }); b.add('detail', lathe([[0.07, 0], [0.075, 0.12]], 6), PALE, [cos(a + 1) * 0.13, 0.5, sin(a + 1) * 0.13]); b.add('detail', disc(6), [['#ef8fae', '#9cb85a', '#5aa7c4'][i]], [cos(a + 1) * 0.13, 0.605, sin(a + 1) * 0.13], [-PI / 2, 0, 0], 0.062); } });
});

/** Flat stones worn round by the water, 0.42 m thick, each a little smaller than the one below it. */
const flatStone = (i) => () => make(435 + i, { k: 1, wobble: 0 }, (b) => {
  const r = [1.35, 1.2, 1.06, 0.92, 0.78, 0.62][i], c = [['#b9ad98'], ['#a7a59c'], ['#c6b79a'], ['#9fa3a0'], ['#cdbfa6'], ['#d8cdb8']][i], lobes = (a) => 1 + 0.06 * sin(a * 2 + i * 1.3) + 0.04 * sin(a * 3 + i * 2.1);
  const g = grid(16, 7, (u, v) => { const a = u * PI * 2, p = v * PI, w = Math.abs(sin(p)) ** 0.55 * r * lobes(a); return [cos(a) * w, 0.21 - cos(p) * 0.215, -sin(a) * w * 0.9]; });
  b.add('detail', g, c, undefined, undefined, 1, { fin: ROCK_FIN, tone: (v) => 0.84 + 0.16 * sin(v.x * 4 + i) * cos(v.z * 5 + i * 2) + (v.y > 0.4 ? 0.06 : 0) });
  if (i % 2) b.add('detail', grid(16, 1, (u, v) => { const a = u * PI * 2, w = r * lobes(a) * 1.004; return [cos(a) * w, 0.19 + v * 0.05, -sin(a) * w * 0.9]; }), ['#f0e6d2'], undefined, undefined, 1, { fin: ROCK_FIN }); // a vein of quartz
});
export const [relic_stone1, relic_stone2, relic_stone3, relic_stone4, relic_stone5, relic_stone6] = [0, 1, 2, 3, 4, 5].map(flatStone);

/** Hook for a lantern, taller than a person; the lantern hangs towards +z. */
export const lamppost = () => make(441, { k: 1 }, (b) => {
  b.add('stone', taper(0.6, 0.3, 0.6, 0.85), STONE); b.pole([0, 0.2, -0.35], [0, 2.75, -0.35], 0.075, DARK, { n: 6 });
  b.add('detail', limb([[0, 2.6, -0.35], [0, 2.95, -0.2], [0, 2.95, 0], [0, 2.78, 0.05]], 0.04, 8, 5), ['#5a4a3e']); b.pole([0, 2.1, -0.35], [0, 2.75, -0.12], 0.035, DARK, { n: 4 });
});
/** Paper lantern, 1 m high. variant 1: a flame in it. */
const lantern = (variant = 0) => make(442 + variant, { k: 1 }, (b) => {
  const c = variant ? ['#ffb55a', '#8f7bd8'] : ['#d9cdb8', '#6d6a72'];
  b.add(variant ? 'shine' : 'detail', lathe([[0.16, 0.12], [0.33, 0.26], [0.37, 0.45], [0.33, 0.64], [0.16, 0.78]], 12), c, undefined, undefined, 1, { glow: variant ? 1 : 0, tone: (v) => 0.86 + 0.14 * cos(v.y * 40) });
  for (const [y, r] of [[0.08, 0.17], [0.76, 0.17]]) b.add('detail', lathe([[0, y], [r, y], [r, y + 0.06], [0, y + 0.07]], 10), ['#7a2f28']); b.add('detail', limb([[-0.13, 0.8, 0], [0, 1.02, 0], [0.13, 0.8, 0]], 0.018, 6, 4), ['#5a4a3e']);
  b.add('detail', lathe([[0.02, -0.14], [0.05, -0.02], [0.02, 0.08]], 6), RED_CORD);
});
const RED_CORD = ['#d8503f'];
export const relic_lantern = lantern, relic_lantern2 = lantern;

/** Tent of a general: striped, a gold ball on top, open towards +z. The place on its ridge is 2.9 m high. */
export const tent = () => make(444, { k: 0.8 }, (b) => {
  const W = 2.1, L = 2.4, H = 2.95;
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z0 = -L + i * L / 3, z1 = z0 + L / 3; b.add('detail', grid(1, 3, (u, v) => [s * W * (1 - v) ** 0.85, H * v - 0.12 * sin(v * PI), z0 + (z1 - z0) * (s > 0 ? 1 - u : u)], true), [i % 2 ? '#8d2f2a' : '#d9c9a4', i % 2 ? '#4a2a4f' : '#8a8694']); b.add('detail', grid(1, 3, (u, v) => [s * (W - 0.06) * (1 - v) ** 0.85, H * v - 0.12 * sin(v * PI) - 0.05, z0 + (z1 - z0) * (s > 0 ? 1 - u : u)]), DARK); }
  b.add('detail', flat([[-W, 0], [W, 0], [W * 0.55, H * 0.5], [0, H], [-W * 0.55, H * 0.5]]), ['#8d2f2a'], [0, 0, -L], [0, PI, 0]);
  for (const s of [-1, 1]) b.add('detail', slab([[s * 0.5, 0], [s * W * 0.98, 0], [s * W * 0.52, H * 0.5], [0, H * 0.98], [s * 0.12, H * 0.5]].slice(0), 0.03), ['#c8b68e'], [0, 0, L]); b.pole([0, 0, L], [0, H + 0.5, L], 0.06, DARK, { n: 5 }); b.pole([0, 0, -L], [0, H + 0.1, -L], 0.06, DARK, { n: 5 }); b.add('shine', ball(8, 6), ['#f3b73c'], [0, H + 0.55, L], undefined, 0.13);
  b.add('detail', flat([[0, 0], [0.9, -0.22], [0, -0.45]]), ['#8d2f2a'], [0.05, H + 0.42, L]); b.add('detail', flat([[0, 0], [-0.9, -0.22], [0, -0.45]]), ['#8d2f2a'], [0.05, H + 0.42, L], [0, PI, 0]);
  for (const s of [-1, 1]) for (const z of [-1.6, 0, 1.6]) { b.pole([s * W * 0.9, 0.35, z], [s * (W + 0.75), 0, z * 1.12], 0.015, ROPE, { n: 3 }); b.pole([s * (W + 0.75), -0.05, z * 1.12], [s * (W + 0.8), 0.22, z * 1.13], 0.035, DARK, { n: 4 }); }
});
/** Cat and hen are the animals of the villages. */
export const relic_cat = () => cat(3);
const relic_hen = (i) => () => chicken(i % 4);
export const [relic_hen1, relic_hen2, relic_hen3, relic_hen4, relic_hen5] = [0, 0, 1, 0, 0].map(relic_hen);
/** A fish as long as an arm, on a board. */
export const relic_fish = () => make(446, { k: 1 }, (b) => {
  b.wood(1.25, 0.07, 0.5, [0, 0.035, 0], undefined, PALE); b.add('shine', loft([[-0.42, 0.14, 0.02, 0.05], [-0.3, 0.15, 0.05, 0.07], [-0.05, 0.17, 0.075, 0.13], [0.2, 0.17, 0.07, 0.12], [0.38, 0.16, 0.04, 0.07], [0.46, 0.155, 0.015, 0.02]], 9), ['#7fa3b8', '#5f6f86'], undefined, [0, PI / 2, 0], 1, { tone: (v) => (v.y > 0.18 ? 0.75 : 1.15) });
  b.add('shine', slab([[0, 0], [-0.24, 0.17], [-0.17, 0], [-0.24, -0.15]], 0.02), ['#5f86a0'], [-0.4, 0.15, 0]); b.add('shine', slab([[-0.12, 0], [0.12, 0], [0, 0.12]], 0.02), ['#5f86a0'], [0.05, 0.28, 0]); for (const s of [-1, 1]) b.add('shine', disc(7), ['#1f1a18'], [0.34, 0.19, s * 0.052], [0, s > 0 ? 0 : PI, 0], 0.022);
});

/** A crack in the crust with lava in it. */
export const lavapool = () => make(447, { k: 1 }, (b) => {
  const edge = (a) => 1 + 0.16 * sin(a * 3) + 0.1 * sin(a * 5 + 1);
  const pool = grid(14, 2, (u, v) => { const a = -u * PI * 2, w = v * 1.75 * edge(a); return [cos(a) * w * 1.25, 0.06 + 0.05 * (1 - v), sin(a) * w]; }), up = pool.attributes.normal; for (let i = 0; i < up.count; i++) up.setXYZ(i, 0, 0.6, 0.8); // half towards the usual view, or its edge light turns it pink
  b.add('shine', pool, ['#8a1600', '#8a1600'], undefined, undefined, 1, { glow: 0.55, to: [['#e06400', '#e06400'], (v) => 0.75 - Math.hypot(v.x, v.z) * 0.6 + 0.25 * sin(v.x * 5 + v.z * 3)] });
  for (let i = 0; i < 13; i++) { const a = i / 13 * PI * 2, w = 2.0 * edge(a), k = 0.55 + 0.25 * sin(i * 2.3); b.rock([cos(a) * w * 1.25, 0.02, sin(a) * w], [k, k * 0.62, k * 0.85], i, ['#4b4038'], a); }
});
/** Kettle for a whole company; variant 1 has boiled. */
export const relic_kettle = () => make(448, { k: 0.8 }, (b) => {
  b.add('shine', lathe([[0, 0], [0.4, 0.02], [0.5, 0.2], [0.46, 0.46], [0.28, 0.62], [0.26, 0.62]], 14), ['#c8693f', '#6f5a66']); b.add('shine', lathe([[0.29, 0.6], [0.2, 0.7], [0.05, 0.75], [0.07, 0.83], [0, 0.88]], 12), ['#b9583a', '#5f4a56']);
  b.add('shine', limb([[0.4, 0.26, 0], [0.62, 0.34, 0], [0.72, 0.58, 0], [0.84, 0.64, 0]], [0.1, 0.075, 0.055, 0.045], 8, 7), ['#c8693f', '#6f5a66']); b.add('detail', limb([[-0.32, 0.56, 0], [-0.3, 0.98, 0], [0, 1.1, 0], [0.3, 0.98, 0], [0.32, 0.56, 0]], 0.035, 12, 5), DARK);
});

/** Frame of an old swing, 3.4 m high, ivy on one post; its beam runs along x. The seat is relic_swing. */
export const SWING = 2.6;
export const swingframe = () => make(449, { k: 0.9 }, (b) => {
  for (const s of [-1, 1]) { for (const z of [-1, 1]) b.pole([s * 1.9, 0, z * 1.05], [s * 1.55, 3.35, z * 0.06], 0.1, WOOD, { n: 6 }); b.pole([s * 1.75, 1.2, -0.68], [s * 1.75, 1.2, 0.68], 0.06, WOOD, { n: 5 }); }
  b.pole([-2.0, 3.3, 0], [2.0, 3.3, 0], 0.11, WOOD, { n: 7, thin: 1 }); for (let i = 0; i < 8; i++) b.tuft([1.62 + 0.04 * i, 0.4 + i * 0.38, 0.5 - i * 0.06], 0.16, 0.24, 5, i % 2 ? ['#6d9438'] : ['#5f8a34']);
});
/** Seat with both ropes up to the beam. */
export const relic_swing = () => make(450, { k: 0.8 }, (b) => { b.wood(0.95, 0.07, 0.36, [0, 0.035, 0], undefined, PALE); for (const s of [-1, 1]) { b.pole([s * 0.4, 0.02, 0], [s * 0.4, SWING, 0], 0.024, ROPE, { n: 4, thin: 1 }); b.add('detail', ball(5, 3), ROPE, [s * 0.4, 0.0, 0], undefined, 0.05); } });

/** Rowing boat, 3.4 m long. variant 0 lies keel up, 1 stands on its keel. */
export const relic_skiff = (variant = 0) => make(451 + variant, { k: 0.8 }, (b) => b.at([0, variant ? 0 : 0.72, 0], variant ? 0 : [0, 0, PI], () => {
  const hull = (inner) => grid(10, 6, (u, v) => { const z = (u - 0.5) * 3.4, k = 1 - Math.abs(u - 0.5) ** 2.4 * 4.6, a = (v - 0.5) * PI, w = (0.72 - (inner ? 0.05 : 0)) * Math.max(0.04, k); return [sin(a) * w, 0.72 - cos(a) * (0.7 - (inner ? 0.06 : 0)) * (0.55 + 0.45 * k) + 0.16 * Math.abs(u - 0.5) ** 2 * 4 * (1 - cos(a)), z]; }, inner);
  b.add('detail', hull(false), ['#3f86ab'], undefined, undefined, 1, { tone: (v) => (v.y > 0.55 ? 1.35 : 0.85 + 0.15 * sin(v.y * 30)) }); b.add('detail', hull(true), PALE);
  for (const z of [-0.75, 0.55]) b.wood(1.0, 0.05, 0.3, [0, 0.5, z], undefined, WOOD); b.add('detail', limb([[0, 0.12, -1.55], [0, 0.0, -0.6], [0, 0.0, 0.6], [0, 0.12, 1.55]], 0.04, 10, 5), ['#f4efe0']);
}));

/** Wreath for the head of a creature, radius 1, on y = 0: flowers for a good one, for an evil one a ring of thorns. */
export const crown = () => make(460, { k: 1 }, (b) => {
  const ring = (r, h, q) => [...Array(17)].map((_, i) => { const a = i / 16 * PI * 2; return [sin(a) * r, h + 0.05 * sin(a * 4 + q), cos(a) * r]; });
  b.add('detail', limb(ring(1, 0.06, 0), 0.075, 32, 5), ['#5f8a34', '#3b2f2a']); b.add('detail', limb(ring(0.98, 0.1, 2), 0.05, 32, 4), ['#7ba443', '#54443a']);
  b.good(() => {
    for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2 + 0.1, big = i % 2 ? 0.2 : 0.26, c = ['#ff5d73', '#fff4e0', '#ffd23f', '#ff8fb1', '#b987e8', '#fff4e0'][i % 6];
      b.at([sin(a) * 1.05, 0.13 + 0.04 * sin(i * 2.7), cos(a) * 1.05], [0, a, 0], () => { for (let k = 0; k < 5; k++) { const t = k / 5 * PI * 2; b.add('detail', disc(6), [c], [sin(t) * big * 0.55, cos(t) * big * 0.55, 0.03], [-0.35 * cos(t), 0.35 * sin(t), 0], big * 0.5); } b.add('detail', ball(5, 3), [c === '#ffd23f' ? '#c4582a' : '#ffc93a'], [0, 0, 0.06], undefined, big * 0.3); }); }
    for (let i = 0; i < 14; i++) { const a = i * 0.449; b.add('detail', slab([[-0.07, 0], [0, 0.16], [0.07, 0], [0, -0.16]], 0.01), ['#6d9a38'], [sin(a) * 1.03, 0.22 * (i % 2) - 0.03, cos(a) * 1.03], [0.4, a, 0.9 * (i % 3 - 1)]); }
  }, [0, 0.1, 0]);
  b.evil(() => { for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2, out = i % 3 === 0; b.spike([sin(a), 0.08, cos(a)], 0.06, out ? 0.5 : 0.72, out ? [1.2 * cos(a), 0, -1.2 * sin(a)] : [0.16 * cos(a * 3), 0, -0.2 * sin(a)], [['#4a3a36'], ['#5a463e']][i % 2]); } }, [0, 0.1, 0]);
});

/** Cleft in the mountain of Lindra, about 4.6 m high, in which the keystone sits; the slope lies behind it (−z).
 *  hand 1: four fingers of Tezca hold the stone from above, 2: his whole hand lies on it, with the wrist and the cuff */
const SKIN = ['#a5836a', '#8b7f7e'], NAIL = ['#e0b89a', '#c9b3ae'];
const cleftOf = (hand) => make(470, { k: 1 }, (b) => {
  const wall = ['#a7a196', '#4a4750'], side = ['#b7b0a3', '#55525c'];
  // Two shoulders of rock, what lies behind, a heavy lintel, rubble at the foot
  for (const s of [-1, 1]) for (const [x, y, z, w, h, d, i] of [[2.15, 1.0, -0.5, 1.05, 1.35, 1.35, 1], [2.45, 2.6, -0.95, 1.1, 1.25, 1.2, 2], [2.0, 3.7, -1.35, 1.15, 0.95, 1.1, 3], [3.3, 0.55, 0.05, 0.9, 0.8, 0.95, 4], [3.45, 1.7, -1.1, 0.95, 1.1, 1.0, 5]]) b.rock([s * x, y, z], [w, h, d], i + (s > 0 ? 7 : 0), i % 2 ? wall : side, s * i * 0.7);
  b.rock([0, 1.6, -2.0], [2.4, 2.2, 0.9], 17, wall, 0.2); b.rock([0.1, 4.15, -1.75], [2.3, 0.9, 1.0], 18, side, 0.1); for (let i = 0; i < 7; i++) b.rock([sin(i * 2.1) * 2.7, 0.08, 0.75 + 0.3 * cos(i * 3)], [0.24 + 0.05 * (i % 3), 0.18, 0.22], i, side, i);
  // The mountain glows behind the stone
  b.add('shine', slab([[-1.35, 0.1], [1.35, 0.1], [1.2, 2.9], [-1.2, 2.9]], 0.05), ['#2a1710', '#2a1710'], [0, 0, -1.12], undefined, 1, { glow: 0.12, to: [['#8a3a14', '#8a4a1c'], (v) => 0.55 - v.y * 0.28 + 0.2 * sin(v.x * 5 + v.y * 4)] });
  if (!hand) return;
  const back = hand > 1, y = 2.98, top = [[-0.62, 1.55, -0.1], [-0.2, 1.25, -0.03], [0.24, 1.3, 0.04], [0.64, 1.7, 0.12]];
  for (const [x, tip, out] of top) {
    const X = x + out, path = [[x * 0.8, y + (back ? 0.42 : 0.3), -1.3], [x, y + 0.34, -0.35], [X, y + 0.2, 0.55], [X, y - 0.35, 1.0], [X, tip + 0.45, 1.02], [X, tip, 0.9]];
    b.add('detail', limb(path, [0.24, 0.245, 0.23, 0.215, 0.185, 0.1], 13, 8), SKIN); b.add('detail', ball(6, 4), SKIN, [X, tip + 0.02, 0.9], undefined, [0.12, 0.13, 0.12]); b.add('detail', ball(6, 4), NAIL, [X, tip + 0.13, 1.03], [-0.15, 0, 0], [0.095, 0.15, 0.04]);
    for (const [py, pz] of [[y + 0.27, 0.5], [y - 0.4, 1.02]]) b.add('detail', ball(6, 4), SKIN, [X, py, pz], undefined, [0.245, 0.2, 0.2]);
  }
  if (!back) return;
  // Back of the hand, thumb along the side of the stone, wrist and the black cuff with its steps of orange
  b.add('detail', limb([[0, y + 0.5, -0.5], [0.02, y + 0.72, -1.2], [0.1, y + 1.1, -1.95]], [0.7, 0.74, 0.5], 7, 11, 0.5), SKIN); b.add('detail', limb([[-0.55, y + 0.62, -1.2], [-1.05, y + 0.45, -0.6], [-1.22, y - 0.1, 0.0], [-1.18, y - 0.65, 0.35]], [0.27, 0.27, 0.23, 0.12], 9, 8), SKIN); b.add('detail', ball(6, 4), NAIL, [-1.28, y - 0.55, 0.36], [0, 0.4, 0], [0.05, 0.16, 0.11]);
  // The arm comes out of the slope on the right (+x), which rises from ten metres away
  b.add('detail', limb([[0.1, y + 1.05, -1.8], [0.55, y + 1.5, -2.4], [1.5, y + 1.75, -2.75]], [0.47, 0.46, 0.5], 5, 10), SKIN);
  const sleeve = [[1.2, y + 1.7, -2.68], [3.4, y + 2.15, -3.2], [7.5, y + 2.9, -3.7], [14, y + 4.2, -4.2]]; b.add('detail', limb(sleeve, [0.74, 0.9, 1.05, 1.15], 9, 12), ['#2b2a33']);
  for (const x of [1.22, 1.62]) b.add('detail', limb([[x, y + 1.7 + (x - 1.2) * 0.2, -2.68 - (x - 1.2) * 0.24], [x + 0.1, y + 1.72 + (x - 1.2) * 0.2, -2.7 - (x - 1.2) * 0.24]], 0.76 + (x - 1.2) * 0.07, 2, 12), ['#e2762a']);
});
export const cleft = () => cleftOf(0), cleftfingers = () => cleftOf(1), clefthand = () => cleftOf(2);
