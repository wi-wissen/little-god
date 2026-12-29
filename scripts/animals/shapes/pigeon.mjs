// Pigeon: round, shimmering neck, thinks highly of itself.
import { birdLegs, cover, joints2, wings } from '../parts.mjs';

export default {
  name: 'pigeon', height: 0.32, middle: 56,
  blobs: [
    { a: [0, 42.5, 66], ra: 20.5, sx: 1.02, k: 8, bone: 'body' }, { a: [0, 40, 56], ra: 18, b: [0, 34, 38], rb: 11, k: 8, bone: 'body' }, { a: [0, 32, 36], ra: 9, b: [0, 21, 18], rb: 3.4, k: 5, bone: 'body', to: 'tail' },
    { a: [0, 58, 70], ra: 15.5, b: [0, 80, 68], rb: 9.4, k: 8, bone: 'body', to: 'neck' }, { a: [0, 89.4, 67.5], ra: 9.2, k: 6, bone: 'head' },
    { a: [0, 91.4, 75], ra: 2.6, b: [0, 90.4, 83], rb: 1, k: 1.6, bone: 'head', kind: 'horn', tone: '#cf9557' }, { a: [0, 89, 75], ra: 2, b: [0, 88.6, 81], rb: 0.6, k: 1, bone: 'jaw', kind: 'horn', tone: '#b67d46' },
    { a: [8.4, 22, 55], ra: 7, b: [8.6, 15.5, 53], rb: 3.4, k: 5, bone: 'legL' },
  ],
  joints: joints2({ middle: 56, body: [0, 42, 60], neck: [0, 60, 70], head: [0, 82, 67], jaw: [0, 90, 73], tail: [0, 30, 32], wing: [19, 58, 68], leg: [8.6, 20, 53], foot: [8.6, 9, 53] }),
  build(b, fine) {
    b.skin(fine ? 1 : 2, fine ? 3000 : 290, { care: (p) => (p[1] > 78 ? (fine ? 20 : 5) : 1) });
    b.eye([5.8, 92.4, 69.6], 4.3, [0.74, 0.02, 0.67], 'head', '#c07a2a', fine ? {} : { rings: 3, sides: 6 });
    birdLegs(b, fine, { x: 8.6, z: 53, top: 16, knee: 9, r: 1.7, tone: '#a9545e', long: 11 });
    wings(b, fine ? [[6, 31, 40, 28, -1, 26, 3.6, 13, 8], [7, 37.5, 52, 32, -1, 22, 4.2, 18.4, 11.5], [7, 45, 60, 40, -1, 18, 4.6, 21, 15], [7, 52, 66, 48, 0, 14, 4.8, 21, 16.4], [5, 58, 68, 54, 0, 11, 4.4, 18, 15.4]] : [[2, 36, 48, 36, -1, 30, 9, 18, 12], [2, 49, 64, 50, -1, 20, 9, 21.4, 17]], { back: [-0.05, -0.55, -1] });
    b.locks(Array.from({ length: fine ? 7 : 2 }, (_, i) => { const t = fine ? i / 6 : i; return { p: [(t - 0.5) * 7, 23, 24], n: [0, 1, -0.3], dir: [(t - 0.5) * 0.3, -0.38, -1] }; }), null, { long: 25, wide: fine ? 3 : 6, rows: 3, lift: 0, fold: 0.1, droop: 0, blunt: 1, vary: 0.05, bone: 'tail', wet: 0.3 });
    if (fine) cover(b, 4.8, (p, tag) => (tag.kind || p[1] > 86 || p[1] < 15 || p[1] > 32 && p[1] < 60 && p[2] < 66 && Math.abs(p[0]) > 10 ? 0 : 1), { long: 6.5, wide: 2.6, rows: 2, lift: 0.06, fold: 0.12, droop: 0, blunt: 1, wet: 0.7, W: (p) => (p[1] > 60 ? 0.8 : 1), flow: (p) => (p[1] > 55 ? [0, -1, -0.2] : [0, -0.8, -0.7]) });
  },
};
