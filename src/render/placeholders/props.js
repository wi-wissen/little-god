// Small placeholder things of the town: scaffolding, material on building sites, garlands, what the creature carries.

import * as T from 'three';
import { Mason, faces } from '../town/mason.js';
import { finish } from './buildings.js';

const H = Math.PI / 2;
const WOOD = ['#b98d5a', null, 'wood'], POLE = ['#8a6540', null, 'wood'], STONE = ['#e2d5bd', null, 'ashlar'], ROPE = ['#e8dcc4'];
const FLAGS = ['#ff5d73', '#ffd23f', '#3fa7e0', '#7ccf4f', '#f8efdc'];

const TYPES = {
  /** One frame 2.5 m wide and high, planks on top; stands around a building site */
  panel(m) {
    for (const x of [-1.2, 1.2]) for (const z of [-0.45, 0.45]) m.box(0.12, 2.55, 0.12, POLE, [x, 0, z]);
    m.box(2.6, 0.09, 1, WOOD, [0, 2.4, 0]); m.box(0.08, 3.2, 0.08, POLE, [-1.15, 0.1, 0.5], { r: [0, 0, -0.82] });
    m.box(2.5, 0.08, 0.08, POLE, [0, 1.2, 0.48]); m.box(2.5, 0.08, 0.08, POLE, [0, 1.2, -0.48]);
    return [2.5, 1, 2.5];
  },
  planks(m) { for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) m.box(2.6, 0.13, 0.32, WOOD, [((i * 3 + k) % 3 - 1) * 0.08, i * 0.15, (k - 1) * 0.36], { r: [0, (i % 2 ? 1 : -1) * 0.02, 0] }); return [2.7, 1.1, 0.6]; },
  blocks(m) { for (let i = 0; i < 6; i++) m.box(0.72, 0.42, 0.5, STONE, [(i % 3 - 1) * 0.76 + (i > 2 ? 0.2 : 0), i > 2 ? 0.43 : 0, (i % 2) * 0.12], { r: [0, (i % 3 - 1) * 0.08, 0] }); return [2.4, 0.8, 0.9]; },
  /** Rope with pennants, 1 m long from −x to x at y = 0, sagging; stretched to the front of a house */
  garland(m) {
    const at = (k) => [k - 0.5, -0.5 * (1 - (2 * k - 1) ** 2), 0];
    for (let i = 0; i < 8; i++) {
      const a = at(i / 8), b = at((i + 1) / 8), c = FLAGS[i % 5];
      m.put(faces([[[a[0], a[1] - 0.03, 0], [b[0], b[1] - 0.03, 0], [b[0], b[1] + 0.03, 0], [a[0], a[1] + 0.03, 0]]]), ROPE, { only: 'good' });
      m.put(faces([[[a[0] + 0.02, a[1] - 0.02, 0.02], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.5, 0.03], [b[0] - 0.02, b[1] - 0.02, 0.02]]]), [c, c], { only: 'good', sway: 0.04 });
    }
    return [1, 0.1, 1];
  },
  food(m) { for (const [x, y, z, s] of [[0, 0.42, 0, 1], [0.62, 0.36, 0.1, 0.85], [-0.5, 0.36, 0.25, 0.85], [0.1, 0.95, 0.1, 0.8]]) m.ball(0.45, ['#d8bd8c'], [x, y, z], { n: 8, s: [s, s * 0.9, s * 0.85] }); return [1.6, 1, 1.4]; },
  wood(m) { for (let i = 0; i < 5; i++) m.cyl(0.24, 0.26, 3, ['#7a583c', null, 'wood'], [1.5, 0.26 + (i > 2 ? 0.44 : 0), (i % 3 - 1) * 0.5 + (i > 2 ? 0.25 : 0)], { n: 7, r: [0, 0, H] }); return [3, 1.5, 0.9]; },
  ore(m) { for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? 0.5 : 0; m.put(new T.IcosahedronGeometry(0.4, 0), i % 3 === 1 ? ['#e0a35a'] : ['#8f8d96'], { at: [Math.sin(a) * r, 0.32 + (i ? 0 : 0.42), Math.cos(a) * r], r: [i, i * 1.7, 0] }); } return [1.8, 1.8, 1.1]; },
};
Object.assign(TYPES, {
  /** Closes corners and ends of walls, 6.6 m high */
  corner(m) {
    m.loft([[3.4, 3.4, -4], [2.9, 2.9, 5.7], [3.5, 3.5, 5.85], [3.5, 3.5, 6.2]], STONE, [0, 0, 0]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { m.box(0.9, 0.8, 0.9, STONE, [x * 1.25, 6.2, z * 1.25], { e: { s: [0.7, 2, 0.7] } }); m.spike(1.4, [x * 1.25, 7.8, z * 1.25], 0.24); }
    return [3.5, 3.5, 7];
  },
  /** Fishing boat on its keel, bow to +z. variant 1: without a mast */
  boat(m, variant) {
    const ribs = [[-3.3, 0.55, 1.25], [-2, 1.05, 0.95], [0, 1.25, 0.85], [1.9, 0.95, 1], [3.5, 0.06, 1.65]], hull = [], inner = [], plank = ['#a8703f', null, 'wood'], paint = ['#3f86b8'];
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const [za, wa, ha] = ribs[i], [zb, wb, hb] = ribs[i + 1], ka = Math.abs(za) > 3 ? 0.35 : 0, kb = Math.abs(zb) > 3 ? 0.35 : 0;
      const low = [[0, ka, za], [0, kb, zb], [s * wb * 0.72, kb + 0.35, zb], [s * wa * 0.72, ka + 0.35, za]], high = [[s * wa * 0.72, ka + 0.35, za], [s * wb * 0.72, kb + 0.35, zb], [s * wb, hb, zb], [s * wa, ha, za]];
      for (const f of [low, high]) hull.push(s > 0 ? f.slice().reverse() : f);
      inner.push([[0, ka + 0.3, za], [s * wa * 0.9, ha - 0.1, za], [s * wb * 0.9, hb - 0.1, zb], [0, kb + 0.3, zb]]);
      m.put(faces([[[s * wa * 1.03, ha - 0.2, za], [s * wb * 1.03, hb - 0.2, zb], [s * wb * 1.03, hb + 0.05, zb], [s * wa * 1.03, ha + 0.05, za]]]), paint);
    }
    m.put(faces(hull), plank); m.put(faces(inner), ['#c79660', null, 'wood']);
    m.box(1.1, 0.75, 0.1, plank, [0, 0.45, -3.28]); for (const z of [-1.7, 0.9]) m.box(2.1, 0.08, 0.42, WOOD, [0, 0.72, z]);
    for (const s of [-1, 1]) m.cyl(0.035, 0.035, 3.4, POLE, [s * 0.62, 0.86, -2.3], { n: 4, r: [H, 0, s * 0.06] });
    if (variant) { m.cyl(0.07, 0.09, 0.7, POLE, [0, 0.4, 0.1], { n: 6 }); return [2.6, 7, 1.7]; }
    m.cyl(0.05, 0.09, 4.6, POLE, [0, 0.4, 0.1], { n: 6 }); m.cyl(0.04, 0.04, 2.8, POLE, [1.4, 4.1, 0.1], { n: 4, r: [0, 0, H] });
    m.cyl(0.17, 0.17, 2.5, ['#f3e6c8'], [1.25, 3.93, 0.14], { n: 6, r: [0, 0, H] }); // furled sail
    return [2.8, 7, 5];
  },
  /** Rolled parchment 1.6 m wide with metal ends; the instance colour is the metal */
  scroll(m) {
    const paper = ['#fff3d2'], metal = ['#ffffff'];
    for (const y of [-0.62, 0.62]) { m.cyl(0.17, 0.17, 1.5, paper, [0.75, y, 0], { n: 9, r: [0, 0, H] }); m.cyl(0.21, 0.21, 0.16, metal, [0.9, y, 0], { n: 9, r: [0, 0, H], tint: 1 }); m.cyl(0.21, 0.21, 0.16, metal, [-0.74, y, 0], { n: 9, r: [0, 0, H], tint: 1 }); for (const s of [-1, 1]) m.ball(0.12, metal, [s * 0.98, y, 0], { n: 6, tint: 1 }); }
    m.box(1.4, 1.2, 0.05, paper, [0, -0.6, 0]);
    for (const z of [-0.04, 0.04]) { for (let i = 0; i < 3; i++) m.sheet(1 - (i % 2) * 0.25, 0.07, ['#8a6a4a'], [0, 0.3 - i * 0.22, z], z > 0 ? 0 : Math.PI); m.put(new T.CircleGeometry(0.15, 10), metal, { at: [0.4, -0.36, z * 1.05], r: [0, z > 0 ? 0 : Math.PI, 0], tint: 1 }); }
    return [2.2, 0.5, 1.6];
  },
  /** Sheep, head to +z. variant 1: ram */
  sheep(m, variant) {
    const wool = ['#f3ead8'], skin = ['#4a3930'];
    m.ball(0.34, wool, [0, 0.62, 0], { n: 8, s: [0.8, 0.85, 1.35] }); m.box(0.17, 0.22, 0.34, skin, [0, 0.68, 0.5], { r: [0.4, 0, 0] });
    for (const x of [-1, 1]) for (const z of [-0.26, 0.26]) m.cyl(0.035, 0.03, 0.42, skin, [x * 0.14, 0, z], { n: 4 });
    if (variant) for (const s of [-1, 1]) m.put(new T.TorusGeometry(0.09, 0.03, 4, 7, 4.4), ['#d8c6ab'], { at: [s * 0.13, 0.86, 0.5], r: [0, H, 0] });
    return [0.6, 1.2, 0.95];
  },
  /** Deer, head to +z. variant 1: stag with antlers */
  deer(m, variant) {
    const coat = ['#b0733f'], dark = ['#5d3b26'], pale = ['#ecd9b4'], horn = ['#d9c39a'];
    m.ball(0.3, coat, [0, 0.98, 0], { n: 7, s: [0.78, 0.86, 1.7] }); m.ball(0.2, coat, [0, 1.02, -0.36], { n: 7, s: [0.9, 1, 0.9] }); m.ball(0.09, pale, [0, 1.06, -0.55], { n: 5, s: [1, 1.2, 0.8] });
    for (const x of [-1, 1]) for (const z of [-0.36, 0.34]) { m.cyl(0.075, 0.04, 0.5, coat, [x * 0.13, 0.42, z], { n: 5 }); m.cyl(0.036, 0.04, 0.46, dark, [x * 0.13, 0, z], { n: 4 }); }
    m.cyl(0.08, 0.14, 0.6, coat, [0, 1.06, 0.38], { n: 6, r: [0.55, 0, 0] }); m.ball(0.12, coat, [0, 1.62, 0.76], { n: 6, s: [0.85, 0.85, 1.25] }); m.box(0.1, 0.1, 0.18, dark, [0, 1.53, 0.9]);
    for (const s of [-1, 1]) {
      m.put(new T.ConeGeometry(0.055, 0.2, 4), coat, { at: [s * 0.15, 1.72, 0.66], r: [-0.3, 0, -s * 1.05] });
      if (variant) for (const [y, z, l, a] of [[1.7, 0.7, 0.6, 0.35], [1.92, 0.68, 0.3, 1.0], [1.8, 0.72, 0.26, -0.25]]) m.cyl(0.012, 0.024, l, horn, [s * (0.05 + (y - 1.7) * 0.4), y, z], { n: 4, r: [-0.35 + a * 0.4, 0, -s * a], e: { s: [1.2, 1.4, 1.2] } });
    }
    return [0.7, 1.7, variant ? 2.3 : 1.8];
  },
  marker(m) { m.put(new T.OctahedronGeometry(0.42), ['#ffffff'], { s: [1, 1.55, 1], tint: 1 }); m.put(new T.TorusGeometry(0.62, 0.05, 4, 18).rotateX(H), ['#ffffff'], { tint: 1 }); return [1.4, 1.4, 1.3]; },
});
export const PROPS = Object.keys(TYPES);

/** @param {string} type @param {number} [variant] */
export function prop(type, variant = 0) {
  if (!TYPES[type]) throw new Error(`Unknown prop ${type}`);
  const m = new Mason({ rise: 1, taper: 0 }), size = TYPES[type](m, variant);
  return finish(m, size);
}
