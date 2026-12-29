// Thick braid of round bundles: two rows of them side by side down the back, beads between, a cord and a pointed tuft. Every bundle carries the picture of one drawn bundle of the head sheet, strands and dark rims included (`near` in dye.py).
import { add, cross, smooth, sub } from './mesh.mjs';

const { cos, PI, sin } = Math;

/**
 * @param {object} kit
 * @param {{ list: number[][], tuft: number[], beads?: number[][], hang: [number, number], box?: string, wood?: string, swirl?: number }} o points of the body sheet, all seen from behind:
 * list: [x, y, z (side view), half width, half height, half depth, slope in degrees: how far the strands run down to the middle]; tuft: [x, y of the cord, z, half width, length]; beads: [x, y, z, r]; hang: heights between which the braid passes from the head to the chest; wood: box of the beads; swirl: depth of the grooves in metres;
 * drawn: the bundles of the back view that give the picture: view [x of the middle, y of the eyes, height of the eyes, metres a point], left and right [x, y, half width, half length, degrees the strands lean to the middle, box]
 */
export function puffs(kit, { list, tuft, beads = [], hang, drawn, wood: beadBox = 'bead', part = 'plait', beadPart = 'tie', swirl = 0.0028 }) {
  const { put, sheet, D, Y, Z, k } = kit, X = (x) => (D.rear - x) * k, bind = (p) => { const t = smooth(Y(hang[0]), Y(hang[1]), p[1]); return t <= 0 ? { head: 1 } : t >= 1 ? { chest: 1 } : { head: 1 - t, chest: t }; };
  const out = (m, c) => { let s = 0; for (const [a, b, d] of m.tri) { const n = cross(sub(m.p[b], m.p[a]), sub(m.p[d], m.p[a])), o = sub(m.p[a], c); s += n[0] * o[0] + n[1] * o[1] + n[2] * o[2]; } if (s < 0) { m.tri = m.tri.map(([a, b, d]) => [a, d, b]); m.n = m.n.map((q) => q.map((x) => -x)); } return m; };
  /** The picture lies on the outside and again, mirrored, on the inside: no seam. */
  const { view: [cx, cy, eye, size], left, right } = drawn, twice = (m, [x, y, w, h, lean]) => {
    const a = lean * PI / 180, U = [sin(a), cos(a)], S = [-U[1], U[0]]; m.uv = m.uv.map(([u, v]) => [1 - Math.abs(1 - 2 * u), v]);
    m.q = m.uv.map(([u, v]) => { const t = 2 * v - 1, s = (1 - 2 * u) * (1 - 0.85 * t * t) ** 0.5, px = x + U[0] * t * h + S[0] * s * w, py = y + U[1] * t * h + S[1] * s * w; return [(cx - px) * size, eye - (py - cy) * size, -0.2]; }); return m;
  };
  list.forEach(([x, y, z, w, h, d, slope], i) => {
    const c = [X(x), Y(y), Z(z)], a = slope * PI / 180, side = slope < 0 ? right : left, U = [-sin(a), -cos(a), 0], S = [cos(a), -sin(a), 0], hs = h * k, ws = w * k, ds = d * k; // U: way of the strands, down and to the middle
    put(part, twice(out(sheet(16, 9, (u, v) => { const t = (v - 0.5) * PI, g = u * 2 * PI, r = cos(t) ** 0.8 * (1 + swirl / ws * cos(g * 7 + i * 1.7 + t)), q = sin(t) * 1.02, bow = 0.12 * hs * (1 - q * q); return add(add(add(c, U, q * hs), S, cos(g) * r * ws), [0, 0, -1], sin(g) * r * ds + bow); }, bind), c), side), { box: D.boxes[side[5]], dye: side[5], kind: 'crest' });
  });
  { const [x, y, z, w, l] = tuft, c = [X(x), Y(y), Z(z)]; // cord and tuft
    put(part, twice(out(sheet(16, 10, (u, v) => { const g = u * 2 * PI, r = w * k * (0.42 + 0.62 * sin(PI * Math.min(1, v * 1.15)) ** 0.8) * (1 - v ** 3) ** 0.6 * (1 + 0.06 * cos(g * 7 + v * 2)); return [c[0] + cos(g) * r, c[1] - v * l * k, c[2] + sin(g) * r * 0.8]; }, bind), add(c, [0, -1, 0], l * k / 2)), left), { box: D.boxes[left[5]], dye: left[5], kind: 'crest' });
    put(beadPart, out(sheet(14, 5, (u, v) => { const g = u * 2 * PI, t = v * PI, r = w * k * (0.42 + 0.22 * sin(t)); return [c[0] + cos(g) * r, c[1] + 5 * k * cos(t), c[2] + sin(g) * r * 0.9]; }, bind), c), { box: D.boxes[beadBox], dye: beadBox, kind: 'leather' }); }
  for (const [x, y, z, r] of beads) { const c = [X(x), Y(y), Z(z)], R = r * k; put(beadPart, out(sheet(8, 5, (u, v) => { const g = u * 2 * PI, t = v * PI; return [c[0] + cos(t) * R * 1.25, c[1] + cos(g) * R * sin(t), c[2] + sin(g) * R * sin(t)]; }, bind), c), { box: D.boxes[beadBox], dye: beadBox, kind: 'leather' }); }
}

