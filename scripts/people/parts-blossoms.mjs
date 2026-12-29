// Jewellery seated on the painted hair: blossoms with notched petals, buds and beads, one long tassel. Heights and depths are points of the head sheet; the hair itself gives the third number, so hair.py comes first.
import { add, caster, cross, sub, unit } from './mesh.mjs';
import { updo } from './updo.mjs';

const { abs, cos, max, min, PI, sin } = Math, FROM = { left: [1, 0, 0], right: [-1, 0, 0], front: [0, 0, 1], back: [0, 0, -1] };

/**
 * @param {object} kit
 * @param {{ list?: any[][], beads?: any[][], tassel?: object, ears?: object, part?: string, bone?: string }} o
 * list: [side, a, b, radius, more] and beads: [side, a, b, radius, gold]; side left or right: a = x of the side view, b = its height; front or back: a = x of the front view from the middle (her left positive), b = height in front;
 * more: added to the direction a blossom looks to, and how far from the middle it sits at least; tassel: { at: [side, a, b], out, beads: [[radius, gold], …], long, wide }, out: free of the hair in metres;
 * ears: { at: her left lobe in metres, hook: height of the ring, r: half width of the drop } in points
 */
export function blossoms({ put, D, spec, name, sheet }, { list = [], beads = [], tassel, ears, part = 'blossoms', bone = 'head' }) {
  const S = spec.sheet, H = S.hair, mane = updo(H, name, [0, 0, 0]); if (!mane) return; // first round: no hair yet
  const hair = caster(mane.p, mane.tri), k = S.views.front.k, bind = () => ({ [bone]: 1 });
  /** Place on the hair; beside its outline (single buds that stand out) it takes the depth of the nearest hair. */
  const seat = (side, a, b) => { const d = FROM[side], flat = d[0] ? [0, S.Y(b), S.Z(a)] : [S.X(a), S.F(b), 0], m = H.middle.map((x, i) => (d[i] ? 0 : x)); for (let q = 0; q < 0.6; q += 0.04) { const o = add(flat.map((x, i) => x + (m[i] - x) * q), d, 0.4), t = hair(o, d.map((x) => -x), false); if (t !== null) return add(flat, d, 0.4 - t); } return flat; };
  const look = (box, dye, kind) => ({ box: D.boxes[box], dye, kind }), RED = look('heart', 'heart', 'leather'), GOLD = look('metal', 'metal', 'metal');
  const ball = (to, c, r, of, cols = 7, rows = 5, tall = 1) => put(to, sheet(cols, rows, (u, v) => [c[0] + sin(u * 2 * PI) * r * sin(v * PI), c[1] + cos(v * PI) * r * tall, c[2] + cos(u * 2 * PI) * r * sin(v * PI)], bind), of);
  list.forEach(([side, x, y, r, more = [0, 0, 0], least = 0], i) => {
    const R = r * k, p = seat(side, x, y).map((v, q) => (FROM[side][q] ? FROM[side][q] * max(v * FROM[side][q], least * k) : v)), n = unit(add(add(FROM[side], unit(sub(p, H.middle)), 0.7), more)), a = unit(cross([0, 1, 0], n)), b = cross(n, a), c = add(p, n, R * 0.12), at = (g, q, h) => add(add(add(c, a, sin(g) * q * R), b, cos(g) * q * R), n, h * R);
    // a petal: broad above the middle, notched, its rim bent up; the foot is a deeper pink
    for (let j = 0; j < 5; j++) {
      const g = j * 2 * PI / 5 + i * 0.7, tip = (s) => 1 - 0.13 * max(0, 1 - abs(s) * 2) - 0.17 * abs(s) ** 3;
      const petal = (v0, v1, cols, rows, of) => { for (const f of [1, -1]) put(part, sheet(cols, rows, (u, w) => { const s = u * 2 - 1, v = v0 + (v1 - v0) * w, q = 0.08 + (tip(s) - 0.08) * v, half = 0.42 + 0.26 * sin(PI * min(1, v * 0.68)) - 0.10 * v ** 4; return at(g + s * half, q, 0.08 + 0.24 * v * v + 0.14 * s * s * v + 0.03 * (j % 2) - (f < 0 ? 0.02 : 0)); }, bind, { flip: f > 0 }), of); };
      petal(0, 0.34, 2, 1, look('blush', 'blush', 'leather')); petal(0.34, 1, 4, 2, look('petal', 'petal', 'leather'));
    }
    ball(part, at(0, 0, 0.12), R * 0.15, GOLD, 6, 3); for (let j = 0; j < 5; j++) ball('hearts', at(j * 0.4 * PI + 0.3, 0.34, 0.2), R * 0.05, j % 2 ? GOLD : RED, 3, 2);
  });
  for (const [side, x, y, r, gold] of beads) { const p = seat(side, x, y), n = unit(add(FROM[side], unit(sub(p, H.middle)))); ball('hearts', add(p, n, r * k * 0.7), r * k, gold ? GOLD : RED, r < 10.5 ? 5 : 7, r < 10.5 ? 3 : 4); }
  if (ears) for (const s of [1, -1]) { // a hook through the lobe and an oval drop below it
    const [x, y, z] = ears.at, r = ears.r * k, h = ears.hook * k; put('drops', sheet(10, 4, (u, v) => { const a = u * 2 * PI, b = v * 2 * PI, q = h * 0.42 + cos(b) * h * 0.1; return [s * (x + sin(b) * h * 0.1), y - h / 2 + cos(a) * q * 1.25, z + sin(a) * q]; }, bind), GOLD);
    ball('drops', [s * x, y - h * 1.12, z], h * 0.13, GOLD, 6, 3); ball('drops', [s * x, y - h * 1.2 - r * 1.3, z], r, GOLD, 10, 8, 1.32);
  }
  if (!tassel) return;
  const { at: [side, x, y], out = 0.01, beads: row, long, wide } = tassel, top = add(seat(side, x, y), FROM[side], out); let h = top[1];
  for (const [r, gold] of row) { h -= r * k * 0.9; ball('tassel', [top[0], h, top[2]], r * k, gold ? GOLD : look('heart', 'heart', 'leather'), 10, 7); h -= r * k * 0.9; }
  const L = long * k, W = wide * k, prof = [[0, 0.01], [0, 0.5], [0.05, 0.56], [0.09, 0.52], [0.1, 0.48], [0.4, 0.7], [0.75, 0.9], [0.97, 1], [1, 0.9], [0.99, 0.01]];
  put('tassel', sheet(16, prof.length - 1, (u, v) => { const [d, r] = prof[Math.round(v * (prof.length - 1))], q = r * W * (1 + (d > 0.1 ? 0.05 * sin(u * 16 * PI) : 0)); return [top[0] + sin(u * 2 * PI) * q, h - d * L, top[2] + cos(u * 2 * PI) * q]; }, bind), look('tasselRed', 'tasselRed', 'linen'));
}
