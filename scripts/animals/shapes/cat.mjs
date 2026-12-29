// Cat: drawn sitting; here it stands, the head stays where the drawing has it and the legs come from the drawn front legs.
import { cover, joints4, limb, paw } from '../parts.mjs';

const TAIL = [[50, -8, 4.6], [49.5, -13, 4.5], [51, -18, 4.4], [55, -22, 4.3], [61, -24, 4.2], [67, -24, 4.2], [73, -22.5, 4.1], [79, -21, 4], [85, -21.5, 3.8], [90, -24, 3], [92.5, -27, 1.6]];
export default {
  name: 'cat', height: 0.42, middle: 24,
  blobs: [
    { a: [0, 78.5, 54.5], ra: 13.4, sx: 1.24, k: 6, bone: 'head' }, { a: [8.5, 73.5, 60], ra: 7.6, k: 6, bone: 'head' }, { a: [2.8, 74.4, 68.6], ra: 4.8, k: 3, bone: 'head' }, { a: [0, 79.6, 71], ra: 2.3, sx: 1.3, k: 3, bone: 'head', kind: 'skin' },
    { a: [0, 69.6, 66.5], ra: 4.4, k: 3, bone: 'jaw' }, { a: [13, 88, 48.5], ra: 4.6, k: 5, bone: 'head' },
    { a: [0, 66, 50], ra: 10.5, b: [0, 53, 42], rb: 12, k: 7, bone: 'neck', to: 'body' },
    { a: [0, 45.5, 42], ra: 13, b: [0, 46.5, 4], rb: 12.2, k: 8, bone: 'body' }, { a: [6.5, 43, 1], ra: 9.5, k: 6, bone: 'body' },
    ...limb('armL', 'handL', 7.2, [[46, 45, 7.5], [25, 47, 4.9], [7, 47, 4.4]], 1), ...paw('handL', 7.2, 48.5, 4.6),
    ...limb('legL', 'footL', 8, [[42, 2, 9.5], [27, 7, 6.2], [15, -4, 4.1], [6, -2.5, 4.1]], 1), ...paw('footL', 8, -0.5, 4.5),
  ],
  joints: joints4({ middle: 24, body: [0, 46, 24], neck: [0, 54, 43], head: [0, 68, 50], jaw: [0, 71, 58], ear: [12, 87, 48], tail: [0, 50, -7], tail2: [0, 57, -23], arm: [7.2, 44, 45], hand: [7.2, 25, 47], leg: [8, 42, 3], foot: [8, 27, 6] }),
  view: (p, w) => (p[2] < 24 && w[1] > w[0] ? [1, 0, 0] : w),
  build(b, fine) {
    const care = (p) => (p[1] > 66 && p[2] > 40 ? (p[2] > 56 ? 30 : 10) : p[1] < 12 ? 6 : 1);
    b.skin(fine ? 1 : 2, fine ? 4200 : 390, { care: fine ? care : (p) => (p[1] > 66 && p[2] > 40 ? 4 : 1.5) });
    b.eye([6.6, 82, 62.6], 4.7, [0.6, 0.03, 0.8], 'head', '#c0ae3e', { out: 0.27, ...(!fine && { rings: 3, sides: 6 }) });
    for (const s of [1, -1]) {
      b.leaf([[11.2, 85, 49.5, 6.8], [12.6, 90, 48, 5.6], [14, 95, 46, 3], [15, 99.5, 44.5, 0.3]].map(([x, y, z, w]) => [x * s, y, z, w]), [s, -0.25, -0.3], [0.3 * s, 0.05, 1], s > 0 ? 'earL' : 'earR', { cols: fine ? 5 : 2, thick: 1.4, cup: 0.45 });
      if (fine) for (const [y, a] of [[75.5, 0.12], [73.8, -0.05], [72.4, -0.22]]) b.tube([[4.5 * s, y, 71, 0.16], [11 * s, y + 5 * a, 73, 0.13], [18 * s, y + 13 * a - 1, 70.5, 0.03]], 'head', { sides: 3, tone: '#f4ead8', cap: false, kind: 'skin' });
    }
    const bones = TAIL.map((_, i) => (i < 2 ? [['tail', 1]] : i < 5 ? [['tail', 1 - (i - 1) / 4], ['tail2', (i - 1) / 4]] : [['tail2', 1]]));
    const tail = fine ? TAIL : TAIL.filter((_, i) => i % 2 === 0), rows = tail.flatMap(([y, z, r], i) => (i ? [[0, (y + tail[i - 1][0]) / 2, (z + tail[i - 1][1]) / 2, (r + tail[i - 1][2]) / 2, i % 2 ? '#5a4a40' : '#b58d64'], [0, y, z, r, i % 2 ? '#a98058' : '#54453b']] : [[0, y, z, r, '#a98058']]));
    b.tube(fine ? rows : rows.filter((_, i) => i % 2 === 0), 'tail', { sides: fine ? 10 : 5, kind: 'coat', bones: (fine ? rows : rows.filter((_, i) => i % 2 === 0)).map((q) => { let k = 0; TAIL.forEach(([y, z], i) => { if (Math.hypot(y - q[1], z - q[2]) < Math.hypot(TAIL[k][0] - q[1], TAIL[k][1] - q[2])) k = i; }); return bones[k]; }) });
    if (fine) cover(b, 5.2, (p, tag) => (tag.kind === 'skin' || p[1] < 14 ? 0 : p[1] > 66 ? (Math.abs(p[0]) > 11 && p[1] < 80 && p[2] < 62 ? 1 : 0) : 0.9), { long: 5, wide: 1.5, rows: 1, lift: 0.14, droop: 0.2, wet: 1.2, flow: (p) => (p[1] > 66 ? [p[0], -5, -12] : p[1] < 36 ? [0, -1, -0.2] : [0, -0.35, -1]) });
  },
};
