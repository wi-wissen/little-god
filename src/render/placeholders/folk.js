// Placeholder people: one figure with all tools and loads, about seven heads high; town/folkMaterial.js moves and dresses it.

import * as T from 'three';
import { mat4 } from '../kit/index.js';
import { folkMaterial, ITEMS, SHOW } from '../town/folkMaterial.js';

const COLOUR = { own: 0, cloth: 1, skin: 2, hair: 3, sash: 4, dark: 5 }, PART = { trunk: 0, head: 1, armL: 2, foreL: 3, armR: 4, foreR: 5, legL: 6, shinL: 7, legR: 8, shinR: 9, skirt: 10 };

class Figure {
  constructor() { this.P = []; this.N = []; this.C = []; this.L = []; this.R = []; this.I = []; }
  /** @param {T.BufferGeometry} g */
  add(g, part, role, { show = 0, c = '#ffffff', m = null } = {}) {
    if (m) g.applyMatrix4(mat4(...m));
    const b = this.P.length / 3, col = new T.Color(c), { position: p, normal: n } = g.attributes;
    this.P.push(...p.array); this.N.push(...n.array);
    for (let i = 0; i < p.count; i++) { this.C.push(col.r, col.g, col.b); this.L.push(part); this.R.push(COLOUR[role], show); }
    if (g.index) for (const i of g.index.array) this.I.push(b + i); else for (let i = 0; i < p.count; i++) this.I.push(b + i);
    return this;
  }
  /** Oval rings [y, rx, rz, z?] from bottom to top */
  tube(rings, n, x, part, role, o) {
    const P = [], I = [], g = new T.BufferGeometry();
    for (const [y, rx, rz, z = 0] of rings) for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2; P.push(x + Math.sin(a) * rx, y, z + Math.cos(a) * rz); }
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); I.push(a, b, b + n, a, b + n, a + n); }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    return this.add(g, part, role, o);
  }
  build() {
    const g = new T.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n));
    f('position', this.P, 3); f('normal', this.N, 3); f('color', this.C, 3); f('aLimb', this.L, 1); f('aRole', this.R, 2);
    f('aEvil', new Float32Array(this.P.length), 3);
    g.setIndex(this.I);
    g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 3);
    return g;
  }
}
const box = (w, h, d) => new T.BoxGeometry(w, h, d), ball = (r, n = 6, m = 4) => new T.SphereGeometry(r, n, m);

function near() {
  const f = new Figure();
  f.tube([[0.88, 0.135, 0.1], [1.04, 0.118, 0.088], [1.27, 0.162, 0.108], [1.41, 0.176, 0.09], [1.455, 0.095, 0.066], [1.47, 0.05, 0.05]], 8, 0, PART.trunk, 'cloth');
  f.tube([[1.43, 0.045, 0.045], [1.55, 0.042, 0.045]], 6, 0, PART.head, 'skin');
  f.tube([[0.62, 0.2, 0.165], [0.8, 0.165, 0.135], [0.97, 0.128, 0.098]], 10, 0, PART.skirt, 'cloth');
  f.tube([[0.985, 0.127, 0.098], [1.03, 0.127, 0.098]], 8, 0, PART.trunk, 'dark'); // belt
  // Head: 0.25 m high; hair as a cap that leaves the face free
  f.add(ball(1, 7, 6), PART.head, 'skin', { m: [[0, 1.622, 0.008], [0, 0, 0], [0.088, 0.122, 0.102]] });
  f.add(new T.SphereGeometry(1, 7, 4, 0, Math.PI * 2, 0, 1.75), PART.head, 'hair', { m: [[0, 1.638, -0.014], [-0.5, 0, 0], [0.098, 0.118, 0.108]] });
  f.add(ball(0.052, 5, 3), PART.head, 'hair', { show: SHOW.woman, m: [[0, 1.65, -0.125]] });
  f.add(new T.ConeGeometry(0.058, 0.13, 5), PART.head, 'hair', { show: SHOW.man, m: [[0, 1.525, 0.066], [Math.PI - 0.25, 0, 0], [1, 1, 0.6]] });
  for (const s of [-1, 1]) f.add(new T.PlaneGeometry(0.018, 0.026), PART.head, 'own', { c: '#1a120d', m: [[s * 0.034, 1.635, 0.108], [0, s * 0.3, 0]] });
  for (const [s, arm, fore, leg, shin] of [[1, PART.armL, PART.foreL, PART.legL, PART.shinL], [-1, PART.armR, PART.foreR, PART.legR, PART.shinR]]) {
    f.tube([[1.13, 0.036, 0.036], [1.38, 0.052, 0.052], [1.425, 0.034, 0.035]], 6, s * 0.186, arm, 'cloth');
    f.tube([[0.89, 0.022, 0.024], [1.02, 0.031, 0.031], [1.15, 0.03, 0.031]], 5, s * 0.196, fore, 'skin');
    f.add(new T.OctahedronGeometry(1), fore, 'skin', { m: [[s * 0.196, 0.85, 0.005], [0, 0, 0], [0.024, 0.055, 0.034]] });
    f.tube([[0.47, 0.043, 0.047], [0.9, 0.072, 0.078]], 6, s * 0.07, leg, 'dark');
    f.tube([[0.07, 0.029, 0.032], [0.3, 0.046, 0.05, -0.01], [0.49, 0.043, 0.047]], 6, s * 0.07, shin, 'skin');
    f.add(box(0.075, 0.07, 0.21), shin, 'own', { c: '#5a3d28', m: [[s * 0.072, 0.035, 0.04]] });
  }
  // Sash over the shoulder and a loose end
  for (const z of [1, -1]) f.add(new T.PlaneGeometry(0.075, 0.5), PART.trunk, 'sash', { show: SHOW.sash, m: [[0, 1.21, z * 0.118], [z * -0.03, z > 0 ? 0 : Math.PI, z * 0.62]] });
  f.add(new T.PlaneGeometry(0.07, 0.3), PART.skirt, 'sash', { show: SHOW.sash, m: [[0.1, 0.83, 0.135], [-0.12, 0.4, 0]] });

  // Tools in the right hand point along the arm, a little forward; blades look back, the way they strike
  const T0 = [-0.196, 0.85, 0], tilt = 0.44, on = (len, side = 0) => [T0[0], T0[1] - Math.cos(tilt) * len - Math.sin(tilt) * side, Math.sin(tilt) * len - Math.cos(tilt) * side];
  const handle = (len, show) => f.add(new T.CylinderGeometry(0.018, 0.018, len + 0.12, 3, 1, true), PART.foreR, 'own', { show, c: '#8a6540', m: [on(len / 2 - 0.06), [-tilt, 0, 0]] });
  handle(0.62, ITEMS.axe); f.add(box(0.025, 0.17, 0.2), PART.foreR, 'own', { show: ITEMS.axe, c: '#b9c0c6', m: [on(0.56, 0.08), [-tilt, 0, 0]] });
  handle(0.66, ITEMS.pick); f.add(new T.ConeGeometry(0.04, 0.4, 4), PART.foreR, 'own', { show: ITEMS.pick, c: '#8e969e', m: [on(0.62, 0.17), [-Math.PI / 2 - tilt, 0, 0]] }); f.add(new T.ConeGeometry(0.04, 0.3, 4), PART.foreR, 'own', { show: ITEMS.pick, c: '#8e969e', m: [on(0.62, -0.13), [Math.PI / 2 - tilt, 0, 0]] });
  handle(0.95, ITEMS.hoe); f.add(box(0.19, 0.03, 0.2), PART.foreR, 'own', { show: ITEMS.hoe, c: '#8e969e', m: [on(0.93, 0.09), [-tilt - 0.25, 0, 0]] });
  handle(0.3, ITEMS.hammer); f.add(box(0.075, 0.08, 0.17), PART.foreR, 'own', { show: ITEMS.hammer, c: '#6c737a', m: [on(0.3), [-tilt, 0, 0]] });
  // Loads on the right shoulder and the back
  f.add(ball(1, 6, 4), PART.trunk, 'own', { show: ITEMS.food, c: '#d8bd8c', m: [[-0.13, 1.5, -0.2], [0.5, 0, 0.35], [0.2, 0.31, 0.2]] }); f.add(new T.ConeGeometry(0.075, 0.13, 5), PART.trunk, 'own', { show: ITEMS.food, c: '#c4a672', m: [[-0.24, 1.8, -0.06], [0.5, 0, 0.35]] });
  f.add(new T.CylinderGeometry(0.095, 0.105, 1.5, 5), PART.trunk, 'own', { show: ITEMS.wood, c: '#8b6644', m: [[-0.2, 1.56, 0.02], [Math.PI / 2 - 0.1, 0, 0.1]] });
  f.add(new T.CylinderGeometry(0.19, 0.13, 0.36, 6), PART.trunk, 'own', { show: ITEMS.ore, c: '#a9804f', m: [[-0.05, 1.28, -0.26]] });
  for (const [x, y, z, r] of [[-0.12, 1.5, -0.28, 0.1], [0.04, 1.5, -0.24, 0.09], [-0.03, 1.53, -0.33, 0.085]]) f.add(new T.OctahedronGeometry(r), PART.trunk, 'own', { show: ITEMS.ore, c: x < -0.1 ? '#e0a35a' : '#8f8d96', m: [[x, y, z], [x * 9, 1, y]] });
  return f.build();
}
/** Far away: the same outline and colours from few triangles. */
function far() {
  const f = new Figure();
  f.tube([[0.9, 0.125, 0.1], [1.3, 0.175, 0.11], [1.47, 0.055, 0.055]], 4, 0, PART.trunk, 'cloth');
  f.tube([[0.6, 0.21, 0.18], [0.98, 0.128, 0.1]], 4, 0, PART.skirt, 'cloth');
  f.add(new T.OctahedronGeometry(1), PART.head, 'skin', { m: [[0, 1.62, 0.01], [0, 0, 0], [0.115, 0.135, 0.12]] });
  f.add(new T.ConeGeometry(1, 1, 4), PART.head, 'hair', { m: [[0, 1.69, -0.03], [-0.3, 0.7, 0], [0.13, 0.13, 0.13]] });
  for (const [s, arm, leg, shin] of [[1, PART.armL, PART.legL, PART.shinL], [-1, PART.armR, PART.legR, PART.shinR]]) {
    f.tube([[0.83, 0.03, 0.03], [1.43, 0.05, 0.05]], 3, s * 0.192, arm, 'cloth');
    f.tube([[0.47, 0.05, 0.05], [0.9, 0.07, 0.07]], 3, s * 0.07, leg, 'dark'); f.tube([[0, 0.045, 0.06], [0.49, 0.05, 0.05]], 3, s * 0.07, shin, 'skin');
  }
  f.add(new T.OctahedronGeometry(0.27), PART.trunk, 'own', { show: ITEMS.food, c: '#d8bd8c', m: [[-0.13, 1.5, -0.2]] });
  f.add(new T.CylinderGeometry(0.1, 0.1, 1.5, 3, 1, true), PART.trunk, 'own', { show: ITEMS.wood, c: '#8b6644', m: [[-0.2, 1.56, 0], [Math.PI / 2, 0, 0]] });
  f.add(new T.OctahedronGeometry(0.24), PART.trunk, 'own', { show: ITEMS.ore, c: '#98907f', m: [[-0.05, 1.36, -0.26]] });
  return f.build();
}

/** @param {'near'|'far'} detail */
export const person = (detail = 'near') => ({ parts: [{ geometry: detail === 'far' ? far() : near(), material: folkMaterial() }], size: [0.5, 0.4, 1.75], door: [0, 0], fires: [] });
