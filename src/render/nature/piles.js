// Piles of food, wood and ore in three sizes; between them the scale grows with the amount.

import * as T from 'three';
import { cyl, sph } from '../kit/geometry.js';
import { clamp, seeded } from '../kit/random.js';
import { Sketch } from './sketch.js';
import { solid } from './material.js';

export const RESOURCES = ['food', 'wood', 'ore'];
/** Amount up to which a size is used */
const LIMITS = [220, 1100, 5000];
export const PILE_STEPS = LIMITS.length;

/** @returns {{ step: number, scale: number }} model and scale for an amount */
export function pileSize(amount) {
  const step = amount <= LIMITS[0] ? 0 : amount <= LIMITS[1] ? 1 : 2, lo = step ? LIMITS[step - 1] : 0;
  const k = Math.cbrt(clamp((amount - lo) / (LIMITS[step] - lo)));
  return { step, scale: [0.5, 0.82, 0.88][step] + k * [0.5, 0.3, 0.42][step] };
}

function sack(sk, x, y, z, rot, s = 1, tip = 0) {
  const g = new T.SphereGeometry(0.42, 8, 6), m = [[x, y + 0.36 * s, z], [tip, rot, 0], [s, 0.95 * s, 0.82 * s]];
  sk.add(g, (v) => (v.y > y + 0.5 * s ? '#d8bd8c' : '#c9a873'), '#57545c', m, [[x, y + 0.3 * s, z], [tip, rot, 0], [s * 1.02, 0.76 * s, 0.86 * s]]);
  if (!tip) sk.add(new T.CylinderGeometry(0.17, 0.07, 0.2, 7, 1, true), '#d8bd8c', '#6b6a74', [[x, y + 0.82 * s, z], [0, rot, 0.08], s], [[x, y + 0.66 * s, z], [0, rot, 0.4], s]);
}
function basket(sk, x, y, z, s, rnd) {
  sk.add(cyl(0.42, 0.3, 0.42, 10), '#a87440', '#3f3a40', [[x, y + 0.21 * s, z], [0, 0, 0], s]);
  sk.add(new T.TorusGeometry(0.42, 0.05, 4, 10), '#c08c52', '#5a5560', [[x, y + 0.42 * s, z], [Math.PI / 2, 0, 0], s]);
  for (let i = 0; i < 6; i++) { const t = i * 1.05, r = i ? 0.22 : 0, c = ['#d8482f', '#e8a52f', '#8fae3c'][Math.floor(rnd() * 3)]; sk.add(sph(0.13, 6), c, '#6d7f93', [[x + Math.cos(t) * r * s, y + (0.46 + (i ? 0 : 0.08)) * s, z + Math.sin(t) * r * s], [0, 0, 0], s]); }
}
function sheaf(sk, x, y, z, rot, s) {
  const g = new T.CylinderGeometry(0.34, 0.24, 1.15, 9, 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 1.15 + 0.5, k = 0.5 + Math.abs(h - 0.45) * 1.15; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); if (h > 0.99 && i % 2) p.setY(i, p.getY(i) + 0.14); }
  g.computeVertexNormals();
  sk.add(g, (v) => (v.y > y + 0.75 * s ? '#f0cb5c' : '#d6a843'), (v) => (v.y > y + 0.6 * s ? '#8c97a3' : '#5b5a60'), [[x, y + 0.57 * s, z], [0.12, rot, 0.1], s], [[x, y + 0.5 * s, z], [0.3, rot, 0.22], [s, s * 0.88, s]]);
  sk.add(new T.CylinderGeometry(0.19, 0.19, 0.09, 9, 1, true), '#9c5a2c', '#2e2c33', [[x, y + 0.52 * s, z], [0.12, rot, 0.1], s], [[x, y + 0.46 * s, z], [0.3, rot, 0.22], s]);
}

const MAKE = {
  food(sk, step, { rnd }) {
    sack(sk, 0, 0, 0, 0.4);
    basket(sk, 0.75, 0, 0.35, 0.9, rnd);
    if (step < 1) return;
    sack(sk, -0.8, 0, 0.25, 1.4, 1.05); sack(sk, -0.3, 0, -0.75, 2.2); sheaf(sk, 0.65, 0, -0.6, 0.5, 1); sack(sk, -0.35, 0.55, -0.2, 0.9, 0.9, 1.2);
    if (step < 2) return;
    sack(sk, -1.45, 0, -0.45, 0.2, 1.1); sack(sk, -1.05, 0, -1.15, 1); sack(sk, -1.0, 0.6, -0.45, 2.4, 1); sack(sk, -0.65, 1.1, -0.35, 0.3, 0.9, 1.3);
    basket(sk, 1.55, 0, 0.7, 1, rnd); basket(sk, 0.35, 0, 1.15, 1, rnd); sheaf(sk, 1.45, 0, -0.3, 1.9, 1.15); sheaf(sk, 1.15, 0, -1.15, 1.2, 1.1); sheaf(sk, 0.3, 0, -1.4, 2.6, 1.1);
  },
  wood(sk, step, { rr }) {
    const rows = [[2, 1], [4, 3, 2], [6, 5, 4, 3, 2]][step], r = [0.2, 0.21, 0.22][step], len = [1.9, 2.3, 2.8][step];
    rows.forEach((n, j) => {
      for (let i = 0; i < n; i++) {
        const q = r * rr(0.86, 1.05), l = len * rr(0.92, 1.06), at = [(i - (n - 1) / 2) * r * 2.06, r + j * r * 1.76, rr(-0.12, 0.12)], rot = [Math.PI / 2, rr(0, 6), rr(-0.03, 0.03)];
        const ev = [[at[0] * 1.03, at[1], at[2]], [rot[0], rot[1], rot[2] + rr(-0.06, 0.06)], [0.92, 1, 0.92]];
        sk.add(new T.CylinderGeometry(q, q * 1.06, l, 7, 1, true), ['#76543a', '#6a4a32', '#83603f'][(i + j) % 3], '#34313a', [at, rot], ev);
        for (const s of [-1, 1]) sk.add(new T.CircleGeometry(s > 0 ? q : q * 1.06, 7).rotateX((-s * Math.PI) / 2).translate(0, (s * l) / 2, 0), '#deb67c', '#8fa2b4', [at, rot], ev);
      }
    });
  },
  ore(sk, step, { rr, rnd }) {
    const n = [5, 13, 30][step], R = [0.55, 0.95, 1.5][step];
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, t = i * 2.4, d = Math.sqrt(k) * R, s = rr(0.26, 0.4) * (1 + step * 0.12) * (1.15 - k * 0.3), y = (1 - k) * R * 0.72 + s * 0.45, g = new T.IcosahedronGeometry(1, i % 3 ? 0 : 1), p = g.attributes.position, seed = rnd() * 9;
      for (let j = 0; j < p.count; j++) { const x = p.getX(j), w = p.getY(j), z = p.getZ(j), q = 1 + 0.22 * Math.sin(x * 3.1 + w * 4.7 + z * 2.3 + seed); p.setXYZ(j, x * q, w * q, z * q); }
      g.computeVertexNormals();
      const glint = i % 4 === 1, m = [[Math.cos(t) * d, y, Math.sin(t) * d], [rr(0, 6), rr(0, 6), 0], [s, s * 0.85, s]];
      sk.add(g, glint ? '#e0a35a' : ['#9a9ca6', '#7d7a80', '#8b8078'][i % 3], glint ? '#8f7a5c' : '#48433c', m, [m[0], m[1], [s * 0.9, s * 1.15, s * 0.9]], { glow: 0 });
    }
  },
};

/** @param {'food'|'wood'|'ore'} res @param {number} step 0 … PILE_STEPS − 1 */
export function pileModel(res, step = 1) {
  const sk = new Sketch();
  MAKE[res](sk, step, seeded(17 + step * 7));
  return { parts: [{ geometry: sk.build(), material: solid({ metal: res === 'ore', stone: res === 'ore', both: res === 'food' }) }] };
}
