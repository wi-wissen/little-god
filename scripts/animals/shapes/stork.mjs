// Stork: long red legs, a serious beak that claps.
import { birdLegs, cover, joints2, wings } from '../parts.mjs';

export default {
  name: 'stork', height: 1.15, middle: 35,
  blobs: [
    { a: [0, 51.5, 47], ra: 14.2, sx: 0.96, k: 7, bone: 'body' }, { a: [0, 49, 42], ra: 13, b: [0, 42, 24], rb: 7, k: 7, bone: 'body' }, { a: [0, 41, 23], ra: 6, b: [0, 35, 12], rb: 2.6, k: 4, bone: 'body', to: 'tail' },
    { a: [0, 57, 55], ra: 9.6, b: [0, 69, 59.5], rb: 6, k: 7, bone: 'body', to: 'neck' }, { a: [0, 69, 59.5], ra: 6, b: [0, 81, 54], rb: 4.8, k: 4, bone: 'neck' }, { a: [0, 89.6, 52], ra: 7.2, k: 5, bone: 'head' },
    { a: [0, 88.8, 58], ra: 2.9, b: [0, 75.6, 87.6], rb: 0.45, k: 1.6, bone: 'head', kind: 'horn' }, { a: [0, 86, 57], ra: 2.2, b: [0, 74.4, 86.5], rb: 0.4, k: 1, bone: 'jaw', kind: 'horn' },
    { a: [5, 40, 34], ra: 5.4, b: [5.2, 34.5, 33], rb: 2.4, k: 4, bone: 'legL' },
  ],
  joints: joints2({ middle: 35, body: [0, 50, 40], neck: [0, 60, 56], head: [0, 83, 53], jaw: [0, 87.5, 56], tail: [0, 42, 24], wing: [13, 60, 50], leg: [5.2, 39, 33], foot: [5.2, 25, 32] }),
  build(b, fine) {
    b.skin(fine ? 0.85 : 1.6, fine ? 2900 : 290, { care: (p) => (p[1] > 80 ? (fine ? 20 : 4) : 1) });
    b.eye([4.8, 91.4, 55], 3.6, [0.74, 0.02, 0.67], 'head', '#6d4a22', fine ? {} : { rings: 3, sides: 6 });
    birdLegs(b, fine, { x: 5.2, z: 32, top: 36, knee: 25, r: 1.25, tone: '#dd5535', long: 9, lean: 1.4 });
    wings(b, fine ? [[7, 45.5, 30, 14, -4, 26, 2.4, 10.8, 6], [8, 47, 45, 24, -2, 19, 2.8, 12.6, 9.4], [7, 53, 50, 28, -2, 14, 3.3, 14, 11.4], [6, 59, 52, 34, -1, 11, 3.2, 12.4, 10.6]] : [[2, 45, 34, 20, -2, 27, 7, 12, 8], [2, 54, 48, 34, -1, 18, 7, 14, 12]], { back: [-0.04, -0.72, -1] });
    if (fine) cover(b, 3.5, (p, tag) => (tag.kind || p[1] > 40 && p[1] < 62 && p[2] < 50 && Math.abs(p[0]) > 7 ? 0 : p[2] > 52 && p[1] > 84 ? 0 : 1), { long: 7, wide: 1.5, rows: 2, lift: 0.1, droop: 0.4, wet: 0.9, L: (p) => (p[1] > 82 ? 0.8 : 1), flow: (p) => (p[1] > 84 ? [0, -0.5, -1] : [0, -1, -0.35]) });
  },
};
