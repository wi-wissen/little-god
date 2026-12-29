// A band of metal or cloth over the hair, from one side of the head to the other, with a round clasp and a short end at both sides. It lies on the baked hair, so hair.py comes first.
import { add, caster, clamp, cross, sub, unit } from './mesh.mjs';
import { curve } from './sculpt.mjs';
import { updo } from './updo.mjs';

const { cos, PI, sin } = Math;

/**
 * Mask the drawn band with `hair.over`, else it is seen twice.
 * @param {object} kit
 * @param {{ line: number[][], wide: number, end?: number[], clasp?: number, off?: number, thick?: number, box?: string, dye?: string, kind?: string, part?: string }} o
 * line: points in metres [x, y, z] from the middle above the forehead down to her left side, the other side is mirrored; only their direction from the middle of the head counts, the hair gives the distance.
 * wide: width; end: where the loose end below the clasp stops; clasp: its radius; off: above the hair
 */
export function hoop({ D, spec, name, put, sheet }, { line, wide, end, clasp = 0, off = 0.001, thick = 0.003, box = 'hoop', dye = 'gold', kind = 'cord', part = 'hoop' }) {
  const H = spec.sheet.hair, m = H.middle, mane = updo(H, name, [0, 0, 0]); if (!mane) return; // first round: no hair yet
  const hair = caster(mane.p, mane.tri), lay = (p) => { const d = unit(sub(p, m)), h = hair(m, d, true); return add(m, d, (h ?? Math.hypot(...sub(p, m))) + off); }, calm = (l) => { for (let n = 0; n < 5; n++) l = l.map((p, i) => (i && i < l.length - 1 ? p.map((x, a) => (l[i - 1][a] + 2 * x + l[i + 1][a]) / 4) : p)); return l; };
  const [bx, by, bw, bh] = D.boxes[box], head = () => ({ head: 1 });
  const ribbon = (l, w, b) => { const c = calm(curve(l, 6).map(lay)), n = c.length - 1; put(part, sheet(10, n, (u, v) => { const j = Math.round(v * n), t = unit(sub(c[Math.min(n, j + 1)], c[Math.max(0, j - 1)])), o = unit(sub(c[j], m)), s = unit(cross(t, o)), a = u * 2 * PI, k = w(v); return add(add(c[j], s, cos(a) * k / 2), o, sin(a) * thick * (0.75 + 0.25 * clamp(k / wide))); }, head), { box: b, dye, kind }); };
  ribbon([...line.slice(1).reverse().map(([x, y, z]) => [-x, y, z]), ...line], () => wide, [bx, by, bw * 0.7, bh]);
  for (const s of [1, -1]) {
    const q = line.at(-1), at = lay([q[0] * s, q[1], q[2]]), o = unit(sub(at, m)), a = unit(cross([0, 1, 0], o)), b = cross(o, a);
    if (end) ribbon([[q[0] * s, q[1], q[2]], [(q[0] + end[0]) / 2 * s, (q[1] + end[1]) / 2, (q[2] + end[2]) / 2], [end[0] * s, end[1], end[2]]], (v) => wide * (0.75 + 0.6 * sin(PI * clamp(v * 0.95)) - 0.35 * v), [bx + bw * 0.72, by, bw * 0.12, bh]);
    if (clasp) put(part, sheet(18, 6, (u, v) => { const f = u * 2 * PI, r = clasp * [0, 0.45, 0.6, 0.78, 0.95, 1, 0.9][Math.round(v * 6)], h = thick * [2.1, 2.1, 1.5, 2.2, 2, 1, -0.5][Math.round(v * 6)]; return add(add(add(at, a, cos(f) * r), b, sin(f) * r), o, h); }, head), { box: [bx + bw * 0.86, by, bw * 0.13, bh], dye, kind });
  }
}
