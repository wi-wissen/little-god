// Rooster: chest out, sickles high.
import { birdLegs, cover, joints2, wings } from '../parts.mjs';

const comb = { bone: 'head', kind: 'skin', k: 1.2, sx: 0.62 };
export default {
  name: 'rooster', height: 0.62, middle: 48,
  blobs: [
    { a: [0, 38.5, 61], ra: 16.5, sx: 1.02, k: 7, bone: 'body' }, { a: [0, 44, 65], ra: 14, k: 7, bone: 'body' }, { a: [0, 41, 50], ra: 12.5, b: [0, 46, 38], rb: 7, k: 7, bone: 'body', to: 'tail' },
    { a: [0, 55, 64], ra: 13, b: [0, 76, 62], rb: 8, k: 7, bone: 'body', to: 'neck' }, { a: [0, 83, 61], ra: 7.9, k: 4, bone: 'head' }, { a: [4, 78.5, 64], ra: 4.4, k: 3, bone: 'head', kind: 'skin' },
    ...[[44, 82.5, 3], [46, 90, 2.8], [50, 95.6, 2.7], [55.5, 97.6, 2.5], [61, 96, 2.3], [65, 91, 2]].map(([z, y, r]) => ({ ...comb, a: [0, 88.5, 57], ra: 3.4, b: [0, y, z], rb: r })),
    { a: [2.4, 77, 68], ra: 2.2, b: [2.9, 69.5, 71.5], rb: 3.3, sx: 0.8, k: 1, bone: 'jaw', kind: 'skin' },
    { a: [0, 84.4, 67], ra: 3.4, b: [0, 83.6, 74.6], rb: 0.7, k: 1.3, bone: 'head', kind: 'horn', tone: '#e6a632' }, { a: [0, 80.8, 67], ra: 2.2, b: [0, 79.8, 72.8], rb: 0.6, k: 1, bone: 'jaw', kind: 'horn', tone: '#c98624' },
    { a: [7.4, 27, 47], ra: 7, b: [7.8, 18.5, 46], rb: 3.8, k: 4, bone: 'legL' },
  ],
  joints: joints2({ middle: 48, body: [0, 40, 54], neck: [0, 57, 63], head: [0, 77, 61], jaw: [0, 82, 65], tail: [0, 47, 40], wing: [15, 48, 60], leg: [7.8, 25, 46], foot: [7.8, 11, 46] }),
  build(b, fine) {
    b.skin(fine ? 0.95 : 1.9, fine ? 3000 : 280, { care: (p) => (p[1] > 67 ? (fine ? (p[2] > 54 ? 24 : 12) : 6) : 1) });
    b.eye([4.4, 84.6, 63], 4.1, [0.74, 0.03, 0.66], 'head', '#8a4e1e', fine ? {} : { rings: 3, sides: 6 });
    birdLegs(b, fine, { x: 7.8, z: 46, top: 19, knee: 10.5, r: 1.6, tone: '#eda02c', long: 10 });
    wings(b, fine ? [[6, 33, 50, 38, 2, 16, 3.6, 13.5, 9], [7, 38.5, 56, 40, 2, 14, 3.6, 16.4, 11.5], [6, 43.5, 61, 44, 2, 12, 3.4, 16.2, 13]] : [[2, 37, 54, 44, 3, 17, 8, 16, 13]], { back: [0, -0.4, -1] });
    // Sickles: long, bent feathers in a fan
    const n = fine ? 9 : 2; for (const s of [1, -1]) b.locks(Array.from({ length: n }, (_, i) => { const t = n > 1 ? i / (n - 1) : 0, a = 1.95 + t * 1.15; return { p: [s * (0.8 + 3.5 * t), 50 - 8 * t, 41 - 3 * t], n: [s, 0.2, 0], dir: [s * (0.06 + 0.12 * t), Math.sin(a) * 1.1, Math.cos(a)], L: 1.12 - 0.42 * t }; }), null, { long: 47, wide: fine ? 3.2 : 8, rows: fine ? 7 : 4, lift: 0, fold: 0.2, droop: 1.35, blunt: 1, vary: 0.07, bone: 'tail', wet: 0.25, root: 0, sway: 0.5 });
    if (fine) cover(b, 4.4, (p, tag) => (tag.kind || p[1] > 80 || p[1] < 18 ? 0 : 1), { long: 8, wide: 2.4, rows: 2, lift: 0.08, fold: 0.12, droop: 0.1, blunt: 1, wet: 0.7, W: (p) => (p[1] > 50 ? 0.55 : 1), L: (p) => (p[1] > 50 ? 1.15 : 0.9), flow: (p) => (p[1] > 50 ? [0, -1, -0.12] : [0, -0.7, -0.8]) });
  },
};
