// Cow of the villages (not the creature): broad, patched, chewing.
import { cloven, cover, joints4, limb } from '../parts.mjs';

export default {
  name: 'cow', height: 1.5, middle: 40,
  blobs: [
    { a: [0, 52, 26], ra: 21, b: [0, 49.5, 60], rb: 22, sx: 1.22, k: 9, bone: 'body' }, { a: [0, 60, 17], ra: 13, sx: 1.15, k: 9, bone: 'body' }, { a: [0, 57, 68], ra: 17.5, b: [0, 77, 80], rb: 11, k: 9, bone: 'body', to: 'neck' },
    { a: [0, 83.4, 85], ra: 11, sx: 1.04, k: 6, bone: 'head' }, { a: [0, 89.6, 83], ra: 7.6, sx: 1.12, k: 6, bone: 'head' }, { a: [0, 78.6, 92], ra: 9, b: [0, 76.2, 102], rb: 7.2, sx: 1.22, k: 6, bone: 'head' }, { a: [5, 77.4, 104], ra: 4.4, k: 3.5, bone: 'head', kind: 'skin' }, { a: [0, 70.4, 98], ra: 5, sx: 1.6, k: 3.5, bone: 'jaw' }, { a: [6.4, 90, 88.6], ra: 2.6, k: 4, bone: 'head' },
    { a: [0, 32, 25], ra: 10, sx: 1.2, k: 8, bone: 'body', kind: 'skin', tone: '#d98f86' }, ...[[4.4, 21], [4.4, 29]].map(([x, z]) => ({ a: [x, 23, z], ra: 1.9, b: [x, 18.6, z], rb: 1.5, k: 2.5, bone: 'body', kind: 'skin', tone: '#cf7f78' })),
    ...limb('armL', 'handL', 12.4, [[34, 63, 10], [21, 62.4, 6], [9.5, 61.4, 4.8]], 1), { a: [12.4, 8.6, 61.6], ra: 5.6, k: 3, bone: 'handL' }, ...cloven('handL', 12.4, 62, 3.9, 2.4),
    ...limb('legL', 'footL', 14, [[40, 20, 14], [26, 17, 8.4], [17, 12.4, 5.6], [9, 13, 4.7]], 1), { a: [14, 8.6, 13.4], ra: 5.4, k: 3, bone: 'footL' }, ...cloven('footL', 14, 13.8, 3.9, 2.4),
  ],
  joints: joints4({ middle: 40, body: [0, 52, 42], neck: [0, 62, 68], head: [0, 79, 80], jaw: [0, 74.5, 90], ear: [10, 85, 79], tail: [0, 67, 7], tail2: [0, 46, 3], arm: [12.4, 34, 63], hand: [12.4, 21, 62.4], leg: [14, 40, 20], foot: [14, 26, 17] }),
  build(b, fine) {
    b.skin(fine ? 1.2 : 2.4, fine ? 4500 : 335, { care: (p) => (p[1] > 62 && p[2] > 78 ? (fine ? 22 : 4) : p[1] < 12 ? 4 : 1) });
    b.eye([8.4, 83, 89.4], 4.9, [0.66, 0.03, 0.75], 'head', '#6d3f1e', fine ? {} : { rings: 3, sides: 6 });
    for (const s of [1, -1]) {
      b.leaf([[9.6, 85.4, 80, 2.4], [15, 85.4, 78.6, 5], [21.4, 83.6, 76.4, 6.2], [27.6, 81.6, 73.4, 4.4], [32, 80.6, 71, 0.4]].map(([x, y, z, w]) => [x * s, y, z, w]), [0.12 * s, 0.98, 0.1], [0.42 * s, -0.12, 0.88], s > 0 ? 'earL' : 'earR', { cols: fine ? 5 : 2, thick: 1, cup: 0.5 });
      const horn = [[7, 91, 81, 2.9, '#cdb08a'], [10.4, 92, 80, 2.7, '#d8bd97'], [13.6, 94, 79, 2.3, '#c9a77d'], [15, 97.6, 78.8, 1.7, '#a8845c'], [14.2, 101, 79.4, 0.5, '#7d5c3e']]; b.tube((fine ? horn : horn.filter((_, i) => i % 2 === 0)).map(([x, ...q]) => [x * s, ...q]), 'head', { sides: fine ? 7 : 4 });
    }
    b.tube([[0, 68, 8, 2.4], [0, 65, 4, 2], [0, 54, 2.4, 1.5], [0, 44, 3, 1.2], [0, 34, 3.4, 1.1]], 'tail', { sides: fine ? 6 : 3, kind: 'coat', tone: '#c7a68a', bones: [[['tail', 1]], [['tail', 1]], [['tail', 0.6], ['tail2', 0.4]], [['tail2', 1]], [['tail2', 1]]] });
    b.locks(Array.from({ length: fine ? 14 : 3 }, (_, i) => { const a = i * 2.4; return { p: [Math.sin(a) * 1.1, 36 - (i % 4), 3.4 + Math.cos(a) * 1.1], n: [Math.sin(a), 0.1, Math.cos(a)] }; }), () => [0, -1, -0.05], { long: 17, wide: fine ? 1.8 : 3.6, rows: 3, lift: 0.12, droop: 0.3, bone: 'tail2', tone: '#d8bb98', wet: 0.4 });
    // The curl between the horns, falling over the forehead
    const M = fine ? 34 : 4; b.locks(Array.from({ length: M }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + 0.5) / M) * 6.6, p = b.B.onto([Math.sin(a) * r, 100, 85 + Math.cos(a) * r * 0.9]); return { p, n: b.B.normal(p), dir: [Math.sin(a) * 0.8, 0.3, Math.cos(a) * 0.6 + 0.7] }; }), null, { long: 7.5, wide: fine ? 2.4 : 5, rows: fine ? 4 : 2, lift: 0.5, droop: 0.7, bone: 'head', tone: '#9a4d2a', wet: 0.8 });
    if (fine) {
      // … and its ringlets
      [[0, 91], [-3.6, 90], [3.6, 90.4], [-1.8, 93], [2, 93.4], [-5.4, 87], [5.4, 87], [0, 95]].forEach(([x, z], n) => { const c = b.B.onto([x, 100, z]), s = n % 2 ? 1 : -1; b.tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = 1.2 + s * t * 7.4, r = 2.7 - 1.7 * t; return [c[0] + Math.sin(a) * r, c[1] + 1.1 + Math.cos(a) * r, c[2] + 0.4 + t * 1.5, 1.05 - 0.55 * t]; }), 'head', { sides: 5, kind: 'coat', tone: ['#a4572f', '#8a4425', '#b8683c'][n % 3] }); });
      cover(b, 5, (p, tag) => (tag.kind || p[1] > 62 && p[2] > 74 || p[1] < 11 ? 0 : 0.7), { long: 4, wide: 1.2, rows: 1, lift: 0.08, droop: 0.2, wet: 1.8 });
    }
  },
};
