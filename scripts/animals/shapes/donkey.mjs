// Donkey: long ears, a soft muzzle with a broad grin, upright mane.
import { cover, hoof, joints4, limb } from '../parts.mjs';

export default {
  name: 'donkey', height: 1.42, middle: 29,
  blobs: [
    { a: [0, 39.8, 21], ra: 13, b: [0, 38, 42], rb: 13.4, sx: 1.12, k: 8, bone: 'body' }, { a: [0, 45, 45], ra: 10.5, b: [0, 67, 55], rb: 7.6, k: 7, bone: 'body', to: 'neck' },
    { a: [0, 71, 58.5], ra: 8.6, sx: 1.06, k: 5, bone: 'head' }, { a: [0, 66, 64], ra: 7, b: [0, 62.4, 74.5], rb: 5.9, sx: 1.22, k: 5, bone: 'head' }, { a: [4, 63.6, 77], ra: 3.7, k: 3, bone: 'head' }, { a: [4.6, 62.5, 66], ra: 4, k: 4, bone: 'head' },
    { a: [0, 58.4, 66], ra: 4.2, b: [0, 55.2, 76], rb: 2.9, sx: 1.4, k: 2.5, bone: 'jaw' }, { a: [3.8, 75.2, 63], ra: 2, b: [7.4, 74, 60], rb: 1.6, k: 3, bone: 'head' },
    ...limb('armL', 'handL', 7.8, [[33, 43.5, 6.8], [20, 43.5, 4.1], [8.5, 43, 3.5]], 1), { a: [7.8, 7.5, 43], ra: 4, k: 3, bone: 'handL' }, ...hoof('handL', 7.8, 43.2, 3.5),
    ...limb('legL', 'footL', 8, [[35, 17.5, 10], [23.5, 15, 5.8], [16, 11.5, 4], [8, 12.5, 3.4]], 1), { a: [8, 7.5, 12.6], ra: 3.9, k: 3, bone: 'footL' }, ...hoof('footL', 8, 12.8, 3.5),
  ],
  joints: joints4({ middle: 29, body: [0, 40, 30], neck: [0, 49, 46], head: [0, 68, 56], jaw: [0, 61, 64], ear: [5, 78, 54], tail: [0, 47, 9], tail2: [0, 33, 5], arm: [7.8, 33, 43.5], hand: [7.8, 20, 43.5], leg: [8, 36, 17], foot: [8, 23.5, 15] }),
  build(b, fine) {
    b.skin(fine ? 0.9 : 1.8, fine ? 4300 : 390, { care: (p) => (p[1] > 52 && p[2] > 52 ? (fine ? (p[2] > 57 ? 26 : 12) : 5) : p[1] < 11 ? 5 : 1) });
    b.eye([4.8, 70, 62.1], 4, [0.6, 0.03, 0.8], 'head', '#6d3f1c', fine ? {} : { rings: 3, sides: 6 });
    for (const s of [1, -1]) b.leaf([[4.8, 77, 54.5, 2.8], [6.6, 82, 52, 4.6], [9.4, 88.5, 48, 5.2], [12, 94.5, 43.8, 3.6], [14, 99.4, 40.8, 0.3]].map(([x, y, z, w]) => [x * s, y, z, w]), [0.8 * s, -0.25, 0.45], [0.5 * s, 0.35, 0.85], s > 0 ? 'earL' : 'earR', { cols: fine ? 6 : 2, thick: 1.1, cup: 0.6 });
    const tail = [[0, 48, 9.6, 1.9], [0, 42, 7, 1.6], [0, 35, 5.2, 1.3], [0, 28, 4.4, 1.2]], bones = [[['tail', 1]], [['tail', 1]], [['tail', 0.5], ['tail2', 0.5]], [['tail2', 1]]];
    b.tube(tail, 'tail', { sides: fine ? 7 : 4, kind: 'coat', tone: '#7a6a60', bones });
    b.locks(Array.from({ length: fine ? 14 : 3 }, (_, i) => { const a = i * 2.4; return { p: [Math.sin(a) * 0.9, 30 - (i % 4), 4.4 + Math.cos(a) * 0.9], n: [Math.sin(a), 0.1, Math.cos(a)] }; }), () => [0, -1, -0.12], { long: 14, wide: fine ? 1.5 : 3, rows: 2, lift: 0.1, droop: 0.3, bone: 'tail2', tone: '#3f3632', wet: 0.5 });
    // Mane, standing up along the neck and falling between the ears
    const N = fine ? 30 : 5; b.locks(Array.from({ length: N }, (_, i) => { const t = i / (N - 1), y = 55 + 26 * t, z = 40.5 + 14 * t + 2 * Math.sin(t * 3.1), side = i % 2 ? 1 : -1; return { p: [side * 0.7, y, z], n: [side, 0.1, 0], dir: [side * 0.12, 0.75, t > 0.9 ? 0.5 : -0.7], L: 0.8 + 0.5 * Math.sin(t * 3.1) }; }), null, { long: 7.5, wide: fine ? 1.9 : 5, rows: 2, lift: 0, droop: 0.1, tone: '#4a403c', bone: 'neck', wet: 1.3, root: -0.5, sway: 0.3 });
    if (fine) cover(b, 3.9, (p, tag) => (tag.kind === 'horn' || p[1] > 52 && p[2] > 52 || p[1] < 8 ? 0 : 0.7), { long: 3.6, wide: 1, rows: 1, lift: 0.1, droop: 0.2, wet: 1.6 });
  },
};
