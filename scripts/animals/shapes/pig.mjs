// Pig: round, pink, happy, a little muddy.
import { cloven, joints4, limb } from '../parts.mjs';

const skin = (p) => ({ kind: 'skin', ...p });
export default {
  name: 'pig', height: 0.82, middle: 46,
  blobs: [
    skin({ a: [0, 46, 34], ra: 26, b: [0, 47, 64], rb: 27.5, sx: 1.12, k: 10, bone: 'body' }), skin({ a: [0, 67, 84], ra: 22.5, sx: 1.05, k: 10, bone: 'head' }), skin({ a: [9, 60, 90], ra: 14, k: 9, bone: 'head' }), skin({ a: [0, 73, 96], ra: 13, b: [0, 75.5, 109], rb: 8.8, sx: 1.06, k: 6, bone: 'head' }),
    skin({ a: [0, 75.8, 111.5], ra: 8.2, sx: 1.12, k: 2, bone: 'head' }), skin({ a: [0, 60, 96], ra: 11, sx: 1.3, k: 6, bone: 'jaw' }),
    ...limb('armL', 'handL', 15, [[32, 64, 12], [16, 65, 7.8], [8, 65.5, 7]], 1, { kind: 'skin' }), ...cloven('handL', 15, 66, 4.6, 2.8), ...limb('legL', 'footL', 15, [[34, 23, 15], [18, 17, 8.6], [8.5, 15.5, 7.2]], 1, { kind: 'skin' }), ...cloven('footL', 15, 15.6, 4.6, 2.8),
  ],
  joints: joints4({ middle: 46, body: [0, 46, 46], neck: [0, 58, 72], head: [0, 62, 78], jaw: [0, 66, 88], ear: [14, 88, 84], tail: [0, 63, 12], arm: [15, 32, 64], hand: [15, 16, 65], leg: [15, 34, 21], foot: [15, 18, 17] }),
  build(b, fine) {
    b.skin(fine ? 1.3 : 2.7, fine ? 5000 : 420, { care: (p) => (p[1] > 50 && p[2] > 74 ? (fine ? (p[2] > 88 ? 14 : 6) : 3) : p[1] < 12 ? 3 : 1), normal: 0.9 });
    b.eye([10, 80.2, 95], 5.6, [0.5, 0.03, 0.86], 'head', '#7c4a24', fine ? {} : { rings: 3, sides: 6 });
    for (const s of [1, -1]) b.leaf([[9.5, 86, 86, 5], [14.5, 90.5, 83, 7.6], [20.5, 90.5, 80.5, 8.4], [26, 87, 79.5, 7], [29.5, 82.5, 80, 4], [31, 79, 81, 0.5]].map(([x, y, z, w]) => [x * s, y, z, w]), [0.3 * s, -0.8, 0.35], [0.45 * s, 0.35, 0.8], s > 0 ? 'earL' : 'earR', { cols: fine ? 6 : 2, thick: 1.4, cup: -0.3, kind: 'skin' });
    const curl = [[0, 60, 12, 2], [0, 64, 7, 1.9], [1.6, 69, 4.6, 1.8], [2.4, 74, 6.4, 1.7], [1.4, 75.6, 10.6, 1.6], [-0.6, 71.6, 12.4, 1.5], [-2, 67.6, 9, 1.4], [-2.6, 68, 4, 1.2], [-2.6, 71, 1, 0.8]];
    b.tube(fine ? curl : curl.filter((_, i) => i % 2 === 0), 'tail', { sides: fine ? 7 : 3, kind: 'skin', tone: '#e79a92' });
  },
};
