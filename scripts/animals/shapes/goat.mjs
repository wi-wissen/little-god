// Goat: long hair, ringed horns, a beard and a mind of its own.
import { cloven, cover, joints4, limb } from '../parts.mjs';

const HORN = [[3.8, 89.5, 56, 3.1], [4.8, 93.5, 53.5, 3], [6.2, 96.6, 49.5, 2.8], [8.4, 98, 44.6, 2.6], [11, 97.8, 39.8, 2.3], [13.8, 95.8, 35.6, 2], [16.4, 92, 32.6, 1.6], [18.4, 87.6, 31, 1.1], [19.4, 84, 30.6, 0.4]];
export default {
  name: 'goat', height: 1, middle: 32,
  blobs: [
    { a: [0, 40.5, 19], ra: 12.2, b: [0, 41, 48], rb: 13.4, sx: 1.12, k: 8, bone: 'body' }, { a: [0, 49, 54], ra: 11, b: [0, 70, 59], rb: 7, k: 7, bone: 'body', to: 'neck' },
    { a: [0, 83, 60], ra: 8.6, sx: 1.05, k: 5, bone: 'head' }, { a: [0, 79.6, 66], ra: 7, b: [0, 78, 75], rb: 4.7, k: 5, bone: 'head' }, { a: [2.4, 79.4, 76], ra: 2.9, k: 2.5, bone: 'head', kind: 'skin' }, { a: [4.6, 76.6, 66], ra: 4, k: 4, bone: 'head' },
    { a: [0, 73.2, 66], ra: 4.2, b: [0, 72.8, 74.5], rb: 2.9, sx: 1.2, k: 2.5, bone: 'jaw' }, { a: [3.6, 88.6, 64.4], ra: 1.9, b: [7.6, 87.4, 61.5], rb: 1.6, k: 3, bone: 'head' },
    { a: [0, 52, 9], ra: 4, b: [0, 56, 5], rb: 2.6, k: 4, bone: 'body', to: 'tail' },
    ...limb('armL', 'handL', 7.4, [[36, 46, 7.4], [20, 45, 4.4], [8.5, 45, 3.3]], 1), ...cloven('handL', 7.4, 44.5, 2.5, 1.5),
    ...limb('legL', 'footL', 7.8, [[37, 17, 9.6], [24.5, 14, 5.6], [16, 9.5, 3.8], [8, 11, 3.3]], 1), ...cloven('footL', 7.8, 10.6, 2.5, 1.5),
  ],
  joints: joints4({ middle: 32, body: [0, 42, 32], neck: [0, 52, 54], head: [0, 77, 59], jaw: [0, 75, 64], ear: [9, 81, 57.5], tail: [0, 53, 8], arm: [7.4, 36, 46], hand: [7.4, 20, 45], leg: [7.8, 37, 17], foot: [7.8, 24.5, 14] }),
  build(b, fine) {
    b.skin(fine ? 0.95 : 1.9, fine ? 3300 : 330, { care: (p) => (p[1] > 70 && p[2] > 54 ? (fine ? 26 : 5) : p[1] < 9 ? 5 : 1) });
    b.eye([5.4, 83.2, 63.6], 4.3, [0.6, 0.03, 0.8], 'head', '#8a5a22', fine ? {} : { rings: 3, sides: 6 });
    for (const s of [1, -1]) {
      b.leaf([[8.6, 81.6, 58, 1.8], [14, 81, 55.4, 3.7], [20, 78.6, 51.6, 4.3], [25.4, 75.8, 48, 2.9], [29, 74, 45.6, 0.3]].map(([x, y, z, w]) => [x * s, y, z, w]), [0.25 * s, 0.95, 0.1], [0.45 * s, -0.15, 0.85], s > 0 ? 'earL' : 'earR', { cols: fine ? 5 : 2, tone: '#d3ab86', inner: '#d3917c', edge: '#cfa07f', thick: 0.8, cup: 0.5 });
      const horn = fine ? HORN.flatMap((q, i) => (i ? [HORN[i - 1].map((v, k) => (v * 2 + q[k]) / 3), q.map((v, k) => (k === 3 ? v * 1.1 : v))] : [q])) : HORN.filter((_, i) => i % 2 === 0);
      b.tube(horn.map(([x, y, z, r], i) => [x * s, y, z, r, i % 2 ? '#8f7763' : '#6a5444']), 'head', { sides: fine ? 7 : 4 });
    }
    b.locks(Array.from({ length: fine ? 12 : 3 }, (_, i) => ({ p: [((i % 3) - 1) * 1.7, 71, 70 + (i % 4) * 1.6], n: [((i % 3) - 1) * 0.8, -0.2, 0.5], L: 0.8 + 0.1 * (i % 4) })), () => [0, -1, 0.05], { long: 14, wide: fine ? 1.8 : 3.5, rows: 3, lift: 0.05, droop: 0.2, bone: 'jaw', wet: 0.5, sway: 1 });
    b.locks(Array.from({ length: fine ? 14 : 3 }, (_, i) => { const a = i * 2.4; return { p: [Math.sin(a) * 1.8, 55, 6 + Math.cos(a) * 1.8], n: [Math.sin(a), 0.2, Math.cos(a)], dir: [Math.sin(a) * 0.35, 0.9, -0.35 + Math.cos(a) * 0.3] }; }), null, { long: 10, wide: fine ? 2 : 4, rows: 2, lift: 0.1, droop: 0.4, bone: 'tail', wet: 0.8 });
    if (fine) cover(b, 4.2, (p, tag) => (tag.kind || p[1] < 14 ? 0 : p[1] > 70 ? (p[2] < 58 && p[1] < 80 ? 0.7 : 0) : 1), { long: 10, wide: 1.7, rows: 2, lift: 0.14, droop: 0.6, wet: 1, L: (p) => (p[1] < 26 ? 0.55 : p[1] > 60 ? 0.65 : 1), flow: (p) => (p[1] < 40 ? [0, -1, -0.12] : [0, -0.8, -0.6]) });
  },
};
