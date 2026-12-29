// Butterfly. It uses the material of the people, so it flies in their crowd.

import * as T from 'three';
import { Sculpt } from '../sculpt.js';

const { PI, sin, cos } = Math;

export function butterfly() {
  const k = new Sculpt();
  k.tube([[0.005, 0.004, 0.004], [0.02, 0.008, 0.009], [0.05, 0.01, 0.011], [0.085, 0.004, 0.004]], 'edge', { limb: 12 }, { n: 5 });
  for (const s of [1, -1]) {
    const o = { limb: 11, y: 0.05, z: 0 };
    k.sheet(6, 2, (u, q, j) => { const a = -0.5 + u * 2.0, r = (0.055 + 0.055 * Math.abs(sin(a * 1.35 + 0.35))) * [0.08, 0.72, 1][j]; const p = [s * cos(a - 0.35) * r * 1.35 + s * 0.004, 0.05, sin(a - 0.35) * r * 1.45 + 0.01]; return [p, [p[0] * 1.15, p[1], p[2] * (u > 0.6 ? 1.35 : 1)]]; }, (j) => (j === 2 ? 'edge' : 'wing'), o);
    k.add(new T.CircleGeometry(0.011, 5), 'spot', o, [s * 0.09, 0.053, 0.05], [-PI / 2, 0, 0]);
    k.sheet(1, 1, (u, q) => [[s * (0.002 + q * 0.018 + u * 0.002), 0.055 + q * 0.012, 0.03 + q * 0.045]], 'edge', { limb: 12 });
  }
  for (const s of k.shapes) { s.limb[1] *= 1.5; s.limb[2] *= 1.5; for (const q of s.verts) { q.v = q.v.map((x) => x * 1.5); q.e = q.e.map((x) => x * 1.5); } }
  return k;
}
