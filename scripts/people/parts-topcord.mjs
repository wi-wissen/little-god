// Twisted cord around the foot of a topknot: two strands that wind around each other on a tilted oval ring.
import { add, caster, cross, sub, unit } from './mesh.mjs';
import { updo } from './updo.mjs';

const { cos, PI, sin } = Math;

/** @param {object} kit @param {{ front: number[], back: number[], half: number, r?: number, turns?: number, rows?: number, part?: string, box?: string, dye?: string }} o front, back: [y in front, z of the side view] where the ring crosses the middle, half: its half width, r: radius of a strand (points of the head sheet); turns: how often the strands wind */
export function topcord({ D, spec, name, put, sheet }, { front, back, half, r = 9, turns = 9, rows = 44, part = 'topcord', box = 'tie', dye = 'tie' }) {
  const S = spec.sheet, k = S.views.front.k, a = [0, S.F(front[0]), S.Z(front[1])], b = [0, S.F(back[0]), S.Z(back[1])], c = a.map((x, i) => (x + b[i]) / 2), way = sub(a, c), axis = unit(cross(way, [1, 0, 0]));
  const mane = updo(S.hair, name, [0, 0, 0]), hair = mane && caster(mane.p, mane.tri); // the hair is thicker than drawn below the cord: there the ring lies on it
  const N = 24, far = Array.from({ length: N }, (_, i) => { const t = i / N * 2 * PI, o = add(way.map((x) => x * cos(t)), [1, 0, 0], sin(t) * half * k), l = Math.hypot(...o), h = hair?.(c, unit(o), false) ?? l; return Math.min(1.45, Math.max(1, (h + r * k * 0.2) / l)); }), calm = far.map((x, i) => (far[(i + N - 1) % N] + 2 * x + far[(i + 1) % N]) / 4);
  const ring = (t) => { const f = ((t / 2 / PI) % 1 + 1) % 1 * N, i = Math.floor(f) % N, g = calm[i] + (calm[(i + 1) % N] - calm[i]) * (f - Math.floor(f)); return add(add(c, way, cos(t) * g), [1, 0, 0], sin(t) * half * k * g); };
  for (const phase of [0, PI]) {
    const at = (t) => { const p = ring(t), o = unit(sub(p, c)), w = t * turns + phase; return add(add(p, o, cos(w) * r * k * 0.8), axis, sin(w) * r * k * 0.8); };
    put(part, sheet(6, rows, (u, v) => { const t = v * 2 * PI, p = at(t), T = unit(sub(at(t + 0.02), at(t - 0.02))), e = unit(cross(T, axis)), n = cross(e, T), g = u * 2 * PI; return add(add(p, e, cos(g) * r * k), n, sin(g) * r * k); }, () => ({ head: 1 })), { box: D.boxes[box], dye, kind: 'cord' });
  }
}
