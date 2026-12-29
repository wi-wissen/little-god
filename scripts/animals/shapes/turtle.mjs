// Turtle: old, slow, has seen it all.
import { joints4, limb } from '../parts.mjs';

const foot = (low, x, z) => [{ a: [x, 9.6, z], ra: 10.4, sx: 1, k: 4, bone: low, kind: 'skin' }, ...[-1, 0, 1].map((i) => ({ a: [x + i * 6, 5, z + 8 - Math.abs(i) * 2], ra: 4, k: 1, bone: low, kind: 'skin' }))];
export default {
  name: 'turtle', height: 0.4, middle: 48,
  blobs: [
    { a: [0, 50, 45], ra: 36, sx: 1.16, sy: 0.82, k: 9, bone: 'body', kind: 'horn' }, { a: [0, 35, 46.5], ra: 41.5, sx: 1.14, sy: 0.34, k: 9, bone: 'body', kind: 'horn' }, { a: [0, 27.5, 30], ra: 9.6, b: [0, 28, 68], rb: 10, sx: 2.6, k: 2, bone: 'body', kind: 'horn' },
    { a: [0, 42, 80], ra: 12.5, b: [0, 70, 97], rb: 10.6, k: 5, bone: 'neck', kind: 'skin', soft: 4 }, { a: [0, 84, 99.5], ra: 14, sx: 1.16, k: 6, bone: 'head', kind: 'skin' }, { a: [0, 82.6, 108], ra: 9.8, k: 7, bone: 'head', kind: 'skin' }, { a: [0, 75.4, 103], ra: 9, sx: 1.4, k: 5, bone: 'jaw', kind: 'skin' }, { a: [9, 93, 100], ra: 4, k: 5, bone: 'head', kind: 'skin' },
    ...limb('armL', 'handL', 33, [[38, 70, 12.4, 27], [22, 71, 11.2], [12, 71, 10.2]], 1, { kind: 'skin' }), ...foot('handL', 33, 71), ...limb('legL', 'footL', 31, [[32, 22, 11, 26], [19, 19, 10.4], [11, 18.6, 10]], 1, { kind: 'skin' }), ...foot('footL', 31, 18.6), { a: [0, 27, 5], ra: 4, b: [0, 22, 0], rb: 1.4, k: 2, bone: 'tail', kind: 'skin' },
  ],
  joints: joints4({ middle: 48, body: [0, 40, 46], neck: [0, 44, 80], head: [0, 72, 97], jaw: [0, 80, 100], tail: [0, 28, 6], arm: [28, 36, 70], hand: [33, 21, 71], leg: [27, 30, 22], foot: [31, 18, 19] }),
  build(b, fine) {
    b.skin(fine ? 1.5 : 2.8, fine ? 6300 : 520, { care: (p) => (p[2] > 84 && p[1] > 62 ? (fine ? 16 : 4) : p[1] < 14 ? 2.5 : 1.4), normal: 1 });
    b.eye([10.6, 88.4, 102], 5.4, [0.72, 0.03, 0.69], 'head', '#9a6a24', fine ? {} : { rings: 3, sides: 6 });
  },
};
