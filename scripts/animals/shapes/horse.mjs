// Horse: heavy and noble, much hair at mane, tail and feet.
import { cover, hoof, joints4, limb } from '../parts.mjs';

const HAIR = ['#6e4029', '#5a321f', '#86543a', '#744630', '#64381f'];
export default {
  name: 'horse', height: 1.95, middle: 41,
  blobs: [
    { a: [0, 50, 29], ra: 13.6, b: [0, 48.8, 58], rb: 14.6, sx: 1.12, k: 8, bone: 'body' }, { a: [0, 55, 62], ra: 12.6, b: [0, 77, 69.5], rb: 8, k: 8, bone: 'body', to: 'neck' },
    { a: [0, 86.4, 73], ra: 7.8, k: 5, bone: 'head' }, { a: [0, 83, 78], ra: 6.8, b: [0, 78.4, 87], rb: 4.7, k: 5, bone: 'head' }, { a: [2.4, 78.6, 89], ra: 2.9, k: 2.6, bone: 'head', kind: 'skin' }, { a: [4, 80, 75], ra: 4.8, k: 4, bone: 'head' }, { a: [0, 75, 85.6], ra: 3, sx: 1.2, k: 2.6, bone: 'jaw' }, { a: [3.6, 90.6, 75.4], ra: 1.9, k: 3, bone: 'head' },
    ...limb('armL', 'handL', 8.4, [[41, 60, 9.4], [26, 59.6, 5.6], [14, 57.6, 4.3]], 1), { a: [8.4, 14, 57.4], ra: 4, b: [8.4, 6, 57.8], rb: 5.4, k: 3, bone: 'handL', hair: true }, ...hoof('handL', 8.4, 58.6, 4.4),
    ...limb('legL', 'footL', 8.6, [[45, 25, 12.6], [30, 23.4, 7.8], [19, 18.4, 4.8], [13, 18.4, 4.3]], 1), { a: [8.6, 14, 18.4], ra: 4, b: [8.6, 6, 18.8], rb: 5.4, k: 3, bone: 'footL', hair: true }, ...hoof('footL', 8.6, 19.6, 4.4),
  ],
  joints: joints4({ middle: 41, body: [0, 50, 42], neck: [0, 58, 62], head: [0, 82, 70], jaw: [0, 78, 77], ear: [4, 92, 71], tail: [0, 58, 15], tail2: [0, 36, 9], arm: [8.4, 40, 60], hand: [8.4, 26, 59.6], leg: [8.6, 45, 25], foot: [8.6, 30, 23.4] }),
  view: (p, w) => (p[1] > 58 && p[1] < 74 && p[2] < 82 ? [w[0] + 0.3, 0, w[2]] : w),
  build(b, fine) {
    b.skin(fine ? 0.95 : 1.9, fine ? 3900 : 370, { care: (p) => (p[1] > 70 && p[2] > 64 ? (fine ? 22 : 4) : p[1] < 10 ? 4 : 1) });
    b.eye([5.3, 86.4, 75.6], 3.8, [0.72, 0.03, 0.69], 'head', '#5f3516', fine ? {} : { rings: 3, sides: 6 });
    for (const s of [1, -1]) b.leaf([[3.4, 91, 71, 2], [4.2, 94.5, 71.4, 2.7], [4.8, 98, 72, 2], [5, 101, 72.8, 0.2]].map(([x, y, z, w]) => [x * s, y, z, w]), [0.9 * s, 0, -0.4], [0.4 * s, 0.1, 0.9], s > 0 ? 'earL' : 'earR', { cols: fine ? 5 : 2, thick: 0.7, cup: 0.6 });
    // Mane: falls to both sides, long and wavy; forelock
    const M = fine ? 58 : 8; b.locks(Array.from({ length: M }, (_, i) => { const t = (i + 0.5) / M, s = i % 2 ? 1 : -1, y = 62 + 30 * t, z = 48 + 19.5 * t + 2.4 * Math.sin(t * 3); const p = b.B.onto([s * (1 + 1.6 * (i % 4 >> 1)), y, z + (i % 3)]); return { p, n: b.B.normal(p), dir: [s * 0.8, -0.35, -0.5], L: 1.1 - 0.3 * t }; }), null, { long: 23, wide: fine ? 2.5 : 5, rows: fine ? 4 : 2, lift: 0.22, droop: 0.7, bone: 'neck', tone: HAIR, wet: 0.35, sway: 0.8 });
    b.locks(Array.from({ length: fine ? 9 : 2 }, (_, i) => ({ p: [((i % 5) - 2) * 0.8, 93, 74], n: [0, 0.7, 0.7], dir: [((i % 5) - 2) * 0.4, 0.2, 1] })), null, { long: 9, wide: fine ? 1.5 : 3, rows: 3, lift: 0.1, droop: 1.8, bone: 'head', tone: HAIR, wet: 0.4 });
    const N = fine ? 40 : 5; b.locks(Array.from({ length: N }, (_, i) => { const a = i * 2.4, r = 1.9; return { p: [Math.sin(a) * r, 58 - (i % 5) * 0.9, 13.5 + Math.cos(a) * 0.8], n: [Math.sin(a), 0.5, -0.5 - 0.3 * Math.cos(a)], dir: [Math.sin(a) * 0.22, -0.15 - 0.12 * (i % 4), -1], L: 0.8 + 0.12 * (i % 4) }; }), null, { long: 36, wide: fine ? 2.6 : 6, rows: fine ? 6 : 3, lift: 0.02, droop: 1.5, bone: 'tail', tone: HAIR, wet: 0.12, sway: 0.7 });
    if (fine) { cover(b, 2.7, (p, tag) => (tag.hair && p[1] > 8 ? 1 : 0), { long: 7, wide: 1.5, rows: 2, lift: 0.22, droop: 0.4, wet: 0.7, flow: () => [0, -1, -0.1] }); cover(b, 4.6, (p, tag) => (tag.kind || tag.hair || p[1] > 66 && p[2] > 60 ? 0 : 0.45), { long: 3, wide: 0.9, rows: 1, lift: 0.06, droop: 0.1, wet: 2 }); }
  },
};
