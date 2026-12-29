// Sheep: a barrel of curls on short legs, a woolly cap, ears that hang to the side.
import { smooth } from '../mesh.mjs';

const wool = (p) => ({ kind: 'coat', ...p, wool: true });
export default {
  name: 'sheep', height: 0.95, middle: 40, eye: { iris: 0.52, round: 1 },
  blobs: [
    wool({ a: [0, 47, 27.5], ra: 24.5, b: [0, 46.5, 61], rb: 23.5, sx: 1.12, k: 8, bone: 'body' }),
    wool({ a: [0, 56, 66], ra: 19, b: [0, 74, 69], rb: 13.5, k: 8, bone: 'body', to: 'neck' }),
    wool({ a: [0, 47, 8], ra: 6.5, k: 3, bone: 'tail' }),
    wool({ a: [0, 85, 69], ra: 12, sx: 1.12, k: 5, bone: 'head' }),
    wool({ a: [0, 92, 77], ra: 5.6, sx: 1.6, k: 4, bone: 'head' }),
    { a: [0, 79.6, 77.5], ra: 11.4, b: [0, 75.2, 92], rb: 7.2, k: 5, bone: 'head', kind: 'skin' },
    { a: [5.5, 76.5, 80], ra: 7.6, k: 6, bone: 'head', kind: 'skin' }, { a: [3.4, 76, 95], ra: 4.2, k: 4, bone: 'head', kind: 'skin' },
    { a: [0, 71.6, 90], ra: 5, sx: 1.3, k: 3.5, bone: 'jaw', kind: 'skin' }, { a: [4.2, 90.4, 82.6], ra: 1.9, b: [9.6, 89.4, 79.6], rb: 1.6, k: 3, bone: 'head', kind: 'skin' },
    { a: [6.8, 83, 86.6], ra: 5, k: 2, bone: 'head', cut: true },
    ...[['arm', 'hand', 9.5, 55.5], ['leg', 'foot', 12, 17.5]].flatMap(([up, low, x, z]) => [
      { a: [x, 26, z], ra: 5.6, b: [x, 9.5, z - 0.5], rb: 4.3, k: 4, bone: `${up}L`, to: `${low}L`, kind: 'skin' }, { a: [x, 9, z + 0.3], ra: 4.9, k: 3, bone: `${low}L`, kind: 'skin' },
      { a: [x - 1.7, 4, z + 0.5], ra: 3, b: [x - 1.8, 2.7, z + 3.6], rb: 2.3, k: 1.2, bone: `${low}L`, kind: 'horn' }, { a: [x + 1.7, 4, z + 0.5], ra: 3, b: [x + 1.8, 2.7, z + 3.6], rb: 2.3, k: 1.2, bone: `${low}L`, kind: 'horn' }]),
  ],
  joints: {
    root: [[0, 0, 40]], body: [[0, 47, 40], 'root'], neck: [[0, 62, 66], 'body'], head: [[0, 80, 70], 'neck'], jaw: [[0, 76, 80], 'head'], earL: [[12, 81, 70], 'head'], earR: [[-12, 81, 70], 'head'], tail: [[0, 52, 9], 'body'],
    armL: [[9.5, 24, 55.5], 'body'], handL: [[9.5, 12, 55], 'armL'], armR: [[-9.5, 24, 55.5], 'body'], handR: [[-9.5, 12, 55], 'armR'], legL: [[12, 24, 17.5], 'body'], footL: [[12, 12, 17], 'legL'], legR: [[-12, 24, 17.5], 'body'], footR: [[-12, 12, 17], 'legR'],
  },
  build(b, fine) {
    const care = (p) => (p[1] > 66 && p[2] > 74 ? (p[1] > 74 && p[1] < 90 && p[2] > 78 ? 60 : 30) : p[1] < 22 ? 4 : 0.5);
    const hex = (c) => `#${c.map((x) => Math.round(Math.min(255, x)).toString(16).padStart(2, '0')).join('')}`, cream = (p) => { const k = 0.95 + 0.07 * smooth(20, 70, p[1]); return hex([240 * k, 217 * k, 187 * k]); };
    if (fine) {
      b.fleece(6, 4.1, (p) => (b.B.tag(p).wool && !(p[1] > 66 && p[1] < 90 && p[2] > 80) ? smooth(16, 20, p[1]) : 0));
      b.skin(1.1, 7120, { care: (p) => (p[1] > 66 && p[2] > 78 && p[1] < 91 ? 9 : p[1] < 18 ? 2 : 0.5), normal: 0.8 });
      b.strands(cream);
      b.brow([[3.4, 90, 90], [4.8, 90.8, 90], [6.4, 91.2, 90], [8, 91, 89], [9.4, 90.2, 88], [10.6, 89, 86]], 0.36, '#a07a62');
    }
    else b.skin(2.2, 400, { care: (p) => (p[1] > 66 && p[2] > 74 ? 5 : p[1] < 22 ? 4 : 1), normal: 1.5 }).strands(cream);
    b.eye([6.8, 83.6, 81.4], 5.5, [0.6, 0.06, 0.8], 'head', '#7a4a22', fine ? { out: 0.54 } : { rings: 3, sides: 6 });
    for (const s of [1, -1]) b.leaf([[11, 81.5, 70, 2.2], [16.5, 80.5, 69, 4.4], [22, 76.2, 67, 5.2], [26.5, 70.5, 64.5, 3.6], [29, 66.5, 63, 0.4]].map(([x, y, z, w]) => [x * s, y, z, w]), [0.62 * s, 0.75, 0.25], [0.1 * s, -0.25, 1], s > 0 ? 'earL' : 'earR', { cols: fine ? 5 : 2, thick: 0.9, tone: '#c08d78', inner: '#dc9c86', edge: '#c79680' });
  },
};
