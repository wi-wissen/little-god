// Rabbit: sits, listens, is gone.
import { cover, joints4, limb, paw } from '../parts.mjs';

export default {
  name: 'rabbit', height: 0.42, middle: 30,
  blobs: [
    { a: [0, 25, 23.5], ra: 16.6, k: 7, bone: 'body' }, { a: [0, 29, 29], ra: 14.2, b: [0, 33, 42], rb: 10.6, k: 7, bone: 'body' }, { a: [0, 37, 43], ra: 9.4, b: [0, 48, 47], rb: 8.4, k: 6, bone: 'body', to: 'neck' },
    { a: [0, 57.6, 49.4], ra: 11, sx: 1.06, k: 5, bone: 'head' }, { a: [5.6, 53.4, 53.5], ra: 6, k: 5, bone: 'head' }, { a: [2.2, 53.6, 60.6], ra: 4, k: 3, bone: 'head' }, { a: [0, 57, 63.4], ra: 2, sx: 1.2, k: 2.6, bone: 'head', kind: 'skin' }, { a: [0, 49.8, 57], ra: 4, k: 3, bone: 'jaw' },
    { a: [10.4, 17, 23], ra: 11.4, k: 5, bone: 'legL' }, { a: [11, 5, 19], ra: 4.6, b: [11.2, 4.4, 35.5], rb: 4.4, k: 3, bone: 'footL' }, { a: [0, 12.5, 6.4], ra: 6.6, k: 2, bone: 'tail' },
    ...limb('armL', 'handL', 5.6, [[29, 44, 6.2], [14, 45, 4.1], [6, 45.4, 3.9]], 1), ...paw('handL', 5.6, 47.5, 4),
  ],
  joints: joints4({ middle: 30, body: [0, 26, 28], neck: [0, 39, 43], head: [0, 49, 46], jaw: [0, 52, 54], ear: [5, 67, 45.6], tail: [0, 13, 9], arm: [5.6, 28, 44], hand: [5.6, 14, 45], leg: [10.4, 18, 20], foot: [11, 7, 17] }),
  build(b, fine) {
    b.skin(fine ? 0.9 : 1.8, fine ? 3900 : 390, { care: (p) => (p[1] > 46 && p[2] > 38 ? (fine ? (p[2] > 50 ? 24 : 9) : 4) : p[1] < 8 ? 3 : 1) });
    b.eye([6.6, 60.6, 53.4], 4.7, [0.66, 0.03, 0.75], 'head', '#7a4c24', fine ? {} : { rings: 3, sides: 6 });
    for (const s of [1, -1]) b.leaf([[4.6, 65, 46, 3], [6.4, 72, 39.6, 5.4], [8.8, 80, 31, 6.4], [11.4, 87, 21.6, 5], [13.4, 93, 12.4, 0.3]].map(([x, y, z, w]) => [x * s, y, z, w]), [0.8 * s, 0.3, 0.42], [0.55 * s, 0.4, 0.75], s > 0 ? 'earL' : 'earR', { cols: fine ? 6 : 2, thick: 1.1, cup: 0.6 });
    if (fine) cover(b, 4, (p, tag) => (tag.kind || p[1] < 9 || p[1] > 46 ? 0 : 1), { long: 4.6, wide: 1.3, rows: 1, lift: 0.14, droop: 0.2, wet: 1.4, L: (p) => (p[2] < 12 && p[1] < 20 ? 1.4 : 1) });
  },
};
