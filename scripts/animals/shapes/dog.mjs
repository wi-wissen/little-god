// Dog: long hair, floppy ears, a big smile.
import { cover, joints4, limb, paw } from '../parts.mjs';

export default {
  name: 'dog', height: 0.72, middle: 42,
  blobs: [
    { a: [0, 42.5, 22], ra: 16, b: [0, 44, 66], rb: 18, k: 9, bone: 'body' }, { a: [0, 50, 72], ra: 15.5, b: [0, 73, 72], rb: 12.5, k: 8, bone: 'body', to: 'neck' },
    { a: [0, 83.5, 72.5], ra: 13.6, sx: 1.06, k: 6, bone: 'head' }, { a: [0, 91.5, 70.5], ra: 10.6, sx: 1.1, k: 6, bone: 'head' }, { a: [0, 80, 84], ra: 8.2, b: [0, 81, 98], rb: 5.4, sx: 1.12, k: 6, bone: 'head' }, { a: [4, 78, 95], ra: 4.2, k: 3, bone: 'head' }, { a: [7, 76.5, 81], ra: 6, k: 5, bone: 'head' },
    { a: [0, 85.2, 101.8], ra: 3.4, sx: 1.35, k: 1.2, bone: 'head', kind: 'horn', tone: '#2c2321' }, { a: [0, 74, 80], ra: 6, b: [0, 68.4, 96], rb: 3, sx: 1.25, k: 3, bone: 'jaw' },
    { a: [6.6, 92.5, 80], ra: 3, k: 4, bone: 'head' },
    { a: [0, 51, 8], ra: 5, b: [0, 60, -3], rb: 4, k: 5, bone: 'body', to: 'tail' }, { a: [0, 60, -3], ra: 4, b: [0, 72, -5], rb: 3, k: 4, bone: 'tail', to: 'tail2' },
    ...limb('armL', 'handL', 9, [[42, 66, 9.5], [22, 66.5, 7.4], [8, 66.5, 6.2]], 1), ...paw('handL', 9, 68, 5.8),
    ...limb('legL', 'footL', 9.5, [[42, 20, 13], [26, 21, 9.4], [15, 14.5, 6.2], [7, 15.5, 5.8]], 1), ...paw('footL', 9.5, 17.5, 5.6),
  ],
  joints: joints4({ middle: 42, body: [0, 44, 42], neck: [0, 58, 70], head: [0, 75, 72], jaw: [0, 75, 80], ear: [12, 94, 68], tail: [0, 51, 7], tail2: [0, 61, -3], arm: [9, 42, 66], hand: [9, 22, 66.5], leg: [9.5, 42, 20], foot: [9.5, 26, 20] }),
  build(b, fine) {
    b.skin(fine ? 1.1 : 2.2, fine ? 3300 : 360, { care: (p) => (p[1] > 66 && p[2] > 74 ? (fine ? 26 : 4) : p[1] < 13 ? 5 : 1) });
    b.eye([7.4, 86.2, 81.2], 5.1, [0.5, 0.03, 0.86], 'head', '#7a461a', fine ? {} : { rings: 3, sides: 6 });
    for (const s of [1, -1]) b.leaf([[8.5, 99, 70, 4.6], [15.5, 99, 69, 8.4], [20.8, 95, 68, 9.2], [23.8, 89, 67.6, 8.6], [24.8, 83.4, 68, 5.6], [24.4, 80.4, 68.4, 0.5]].map(([x, y, z, w]) => [x * s, y, z, w]), [0.62 * s, 0.05, -0.8], [0.8 * s, 0.25, 0.6], s > 0 ? 'earL' : 'earR', { cols: fine ? 6 : 2, thick: 3, cup: -0.3 });
    b.leaf([[0, 73.6, 91, 3], [0, 73.6, 96, 4.4], [0, 71.4, 101, 4.4], [0, 67.4, 104.2, 4], [0, 63.8, 105.6, 1.2]], [1, 0, 0], [0, 0.8, 0.6], 'jaw', { cols: fine ? 5 : 2, thick: 1.2, cup: 0.25, tone: '#d9676c', inner: '#e8838a', kind: 'mouth', seen: false });
    if (fine) cover(b, 4.5, (p, tag) => (tag.kind === 'horn' || p[1] < 12 ? 0 : p[1] > 66 ? (p[1] > 95 && p[2] > 66 ? 0 : p[2] < 76 && Math.abs(p[0]) > 6 ? 0.7 : p[2] < 72 ? 1 : 0) : 1), { long: 11, wide: 2, rows: 2, lift: 0.18, droop: 0.55, wet: 1, L: (p) => (p[2] < 2 ? 1.25 : p[1] < 24 ? 0.6 : p[1] > 78 ? 0.6 : 1), flow: (p) => (p[2] < 6 && p[1] > 50 ? [0, 0.2, -1] : p[1] > 66 ? [0, -0.8, -0.6] : p[1] < 36 ? [0, -1, -0.15] : [0, -0.75, -0.7]) });
    if (fine) for (const s of [1, -1]) b.locks([[24.6, 84.4, 62.6], [24.6, 82.6, 65], [24.6, 82, 68.4], [24.4, 83.2, 71.4], [21.4, 93, 61], [24.4, 87, 60.4], [24.6, 88, 64], [25.6, 84, 67], [23.4, 92, 69]].map(([x, y, z]) => ({ p: [x * s, y, z], n: [s, 0.1, 0] })), () => [0, -1, -0.3], { long: 6.5, wide: 2.4, rows: 2, lift: 0.08, droop: 0.4, bone: s > 0 ? 'earL' : 'earR' });
    // Shaggy forehead: falls to both sides of the blaze and over the brows
    b.locks(Array.from({ length: fine ? 26 : 4 }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + 0.5) / (fine ? 26 : 4)) * 8.6, p = b.B.onto([Math.sin(a) * r, 104, 73 + Math.cos(a) * r * 0.8]); return { p, n: b.B.normal(p), dir: [Math.sin(a) * 0.9, 0.25, Math.cos(a) * 0.5 + 0.45] }; }), null, { long: 10, wide: fine ? 2.4 : 6, rows: fine ? 4 : 1, lift: 0.5, droop: 0.45, bone: 'head', wet: 1.6, tone: ['#d99a5c', '#f0dcc0', '#c67f42', '#e6b27c'] });
  },
};
