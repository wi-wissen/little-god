// Gull: smooth white front, grey wings that end in black, always something to say.
import { birdLegs, cover, joints2, wings } from '../parts.mjs';

export default {
  name: 'gull', height: 0.46, middle: 60,
  blobs: [
    { a: [0, 45, 72], ra: 18.2, b: [0, 40, 48], rb: 14, sx: 0.98, k: 8, bone: 'body' }, { a: [0, 39, 46], ra: 12, b: [0, 33, 24], rb: 4.6, k: 7, bone: 'body', to: 'tail' },
    { a: [0, 56, 77], ra: 13.5, b: [0, 78, 77], rb: 8.4, k: 7, bone: 'body', to: 'neck' }, { a: [0, 90, 74.6], ra: 9.3, k: 6, bone: 'head' },
    { a: [0, 90.4, 81], ra: 3.5, b: [0, 92.4, 91], rb: 1.9, sx: 1.15, k: 2, bone: 'head', kind: 'horn', tone: '#f0a630' }, { a: [0, 92.4, 91], ra: 1.9, b: [0, 92, 98], rb: 0.7, k: 1.5, bone: 'head', kind: 'horn', tone: '#e99a28' },
    { a: [0, 86.4, 80], ra: 2.6, b: [0, 81.6, 94], rb: 0.7, sx: 1.4, k: 1.2, bone: 'jaw', kind: 'horn', tone: '#e2902a' },
    { a: [7.6, 27, 57], ra: 5.4, b: [7.6, 23, 56], rb: 2.6, k: 5, bone: 'legL' },
  ],
  joints: joints2({ middle: 60, body: [0, 42, 60], neck: [0, 58, 76], head: [0, 83, 75], jaw: [0, 87.5, 79], tail: [0, 36, 32], wing: [16, 56, 72], leg: [7.6, 26, 56], foot: [7.6, 14, 56] }),
  build(b, fine) {
    b.skin(fine ? 0.95 : 2, fine ? 3300 : 268, { care: (p) => (p[1] > 78 ? (fine ? 22 : 5) : 1) });
    b.eye([5.6, 91.8, 77], 4, [0.58, 0.02, 0.81], 'head', '#5a4416', fine ? {} : { rings: 3, sides: 6 });
    b.leaf([[0, 88, 79.5, 3], [0, 86.4, 84.5, 2.9], [0, 84.6, 89, 1.8], [0, 83.4, 91.5, 0.4]], [1, 0, 0], [0, 0.95, 0.3], 'jaw', { cols: fine ? 5 : 2, thick: 0.6, cup: 0.15, tone: '#b8402f', inner: '#cf5240', kind: 'mouth', seen: false });
    birdLegs(b, fine, { x: 7.6, z: 56, top: 25, knee: 14, r: 1.45, tone: '#ef9f26', long: 13, web: true });
    wings(b, fine ? [[6, 36.5, 38, 24, -1.5, 31, 2.9, 10.5, 6.5], [7, 40, 48, 30, -1, 23, 4, 15, 9.5], [7, 45, 57, 38, -1, 18, 4.4, 17.6, 12.5], [7, 50, 66, 45, -1.5, 15, 4.6, 18, 14], [6, 54.5, 72, 52, -1, 12, 4.4, 15.5, 13]] : [[2, 38, 40, 30, -1, 34, 7, 12, 9], [2, 47, 60, 46, -1, 22, 9, 18.4, 15]], { back: [-0.06, -0.38, -1] });
    b.locks(Array.from({ length: fine ? 7 : 2 }, (_, i) => { const t = fine ? i / 6 : i; return { p: [(t - 0.5) * 6, 33.5, 27], n: [0, 1, 0], dir: [(t - 0.5) * 0.35, -0.12, -1] }; }), null, { long: 20, wide: fine ? 3 : 6, rows: 3, lift: 0, fold: 0.1, droop: 0, blunt: 1, vary: 0.05, bone: 'tail', wet: 0.3 });
    if (fine) cover(b, 5, (p, tag) => (tag.kind || p[1] > 82 ? 0 : p[1] > 34 && p[1] < 58 && p[2] < 74 && Math.abs(p[0]) > 9 ? 0 : 0.9), { long: 6.5, wide: 2.6, rows: 1, lift: 0.06, fold: 0.1, droop: 0, blunt: 1, wet: 0.8 });
  },
};
