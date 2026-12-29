// Hen: a ball of feathers with a small, worried head.
import { birdLegs, cover, joints2, wings } from '../parts.mjs';

const comb = { bone: 'head', kind: 'skin', k: 1.2, sx: 0.62, comb: true };
export default {
  name: 'hen', height: 0.44, middle: 43,
  blobs: [
    { a: [0, 35.5, 48], ra: 21.5, sx: 1.22, k: 8, bone: 'body' }, { a: [0, 43, 57], ra: 17.5, sx: 1.2, k: 8, bone: 'body' }, { a: [0, 42, 27], ra: 13, b: [0, 52, 17], rb: 7, k: 8, bone: 'body', to: 'tail' },
    { a: [0, 55, 61], ra: 13, b: [0, 76, 63.5], rb: 8.8, k: 7, bone: 'body', to: 'neck' }, { a: [0, 82.5, 63.5], ra: 8.7, k: 4, bone: 'head' }, { a: [4.5, 78, 66.5], ra: 4.6, k: 3, bone: 'head' },
    ...[[46, 85, 3.2], [47, 90.5, 3], [51.5, 95, 3], [57.5, 97, 2.8], [63, 95.6, 2.5], [67.3, 91.5, 2.1]].map(([z, y, r]) => ({ ...comb, a: [0, 88, 58.5], ra: 3.6, b: [0, y, z], rb: r })),
    { a: [2.7, 77, 70.5], ra: 2, b: [3, 71.5, 70.5], rb: 3.2, sx: 0.85, k: 1, bone: 'jaw', kind: 'skin' },
    { a: [0, 81.4, 70], ra: 3.9, b: [0, 80.6, 78.2], rb: 0.7, k: 1.4, bone: 'head', kind: 'horn' }, { a: [0, 78.6, 70], ra: 2.4, b: [0, 78.4, 75.5], rb: 0.6, k: 1, bone: 'jaw', kind: 'horn' },
    { a: [9.5, 19, 43], ra: 7, b: [9.8, 13, 42], rb: 3.6, k: 4, bone: 'legL' },
  ],
  joints: joints2({ middle: 43, body: [0, 38, 45], neck: [0, 58, 61], head: [0, 77, 63], jaw: [0, 79.5, 67], tail: [0, 52, 20], wing: [22.5, 50, 60], leg: [9.8, 18, 42], foot: [9.8, 8.6, 42] }),
  build(b, fine) {
    b.skin(fine ? 1 : 2, fine ? 3000 : 290, { care: (p) => (p[1] > 68 ? (fine ? (p[2] > 56 ? 26 : 12) : 6) : 1) });
    b.eye([5, 85, 64.8], 4.5, [0.74, 0.03, 0.66], 'head', '#7c4a1e', fine ? {} : { rings: 3, sides: 6 });
    birdLegs(b, fine, { x: 9.8, z: 42, top: 14, r: 1.6, tone: '#eda02c' });
    wings(b, fine ? [[7, 38, 41, 25, 3, 21, 4.4, 22.5, 15], [7, 43, 48, 29, 2, 17, 4.2, 25.4, 18.4], [7, 47.5, 54, 35, 2, 14, 4.2, 25.4, 20.4], [6, 52, 57, 42, 1, 11, 4, 22.4, 18.6]] : [[2, 42, 48, 32, 3, 22, 9, 26, 19.5]]);
    // Fan of the tail
    const fan = fine ? 9 : 3; for (const s of [1, -1]) b.locks(Array.from({ length: fan }, (_, i) => { const t = i / (fan - 1), a = 1.42 + t * 1.75; return { p: [s * (1 + 3.2 * t), 53 - 7 * t, 20 - 2 * t], n: [s, 0.15, 0.1], dir: [s * 0.12, Math.sin(a), Math.cos(a)], L: 1 - 0.12 * t }; }), null, { long: 21, wide: fine ? 4 : 8, rows: 3, lift: 0.02, fold: 0.15, droop: 0, blunt: 1, vary: 0.06, bone: 'tail', wet: 0.5 });
    if (fine) cover(b, 4.6, (p, tag) => (tag.kind || p[1] > 80 || p[1] < 14 ? 0 : Math.abs(p[0]) > 17 && p[1] > 36 && p[1] < 54 && p[2] < 56 && p[2] > 26 ? 0 : 1), { long: 7.5, wide: 2.9, rows: 2, lift: 0.1, fold: 0.12, droop: 0.05, blunt: 1, wet: 0.6, L: (p) => (p[1] > 62 ? 0.75 : 1), W: (p) => (p[1] > 60 ? 0.6 : 1), flow: (p) => (p[1] > 55 ? [0, -1, -0.25] : [0, -0.7, -0.8]) });
  },
};
