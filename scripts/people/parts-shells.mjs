// Jewels of the ash people: necklace of shells lying on the clothes, and flat rings of shell in the ears.
import { add, cross, sub, unit } from './mesh.mjs';
import { rigid, touch } from './parts-plate.mjs';
import { curve } from './sculpt.mjs';

const { cos, max, PI, sin } = Math;

/**
 * Enter it after the garments it lies on.
 * @param {object} kit
 * @param {{ list: number[][], back?: boolean, cord?: number[][], cordWide?: number, bead?: number, part?: string, box?: string, cordBox?: string }} o
 * list: [x, y, half width, half height, tilt in degrees] in the front view (or back view); cord: points [x, y] it hangs on; bead: radius of the small beads strung on the cord (points)
 */
export function shells(kit, { list, back = false, cord, cordWide = 2.4, bead = 0, part = 'shells', box = 'shell', cordBox = 'bead', off = 0.0035 }) {
  const { put, sheet, D, X, Y, k } = kit, px = (v) => (back ? (D.rear - v) * k : X(v)), bind = rigid('chest'), on = (x, y, r) => touch(kit.fine ? { ...kit, parts: { fine: kit.fine } } : kit, px(x), Y(y - (back && D.shift ? kit.shift('back', y) : 0)), back, r * k), spots = list.map(([x, y, w, h]) => on(x, y, max(w, h) * 0.8)), line = cord && curve(cord.map(([x, y]) => { const t = on(x, y, 5); return add(t.p, t.n, cordWide * k * 0.6 + off); }), 2);
  list.forEach(([, , w, h, tilt = 0], i) => {
    const { p, n } = spots[i], a = tilt * PI / 180, U = unit(sub([sin(a), cos(a), 0], n.map((q) => q * (n[0] * sin(a) + n[1] * cos(a))))), S = cross(U, n), o = add(p, n, off);
    put(part, sheet(10, 5, (u, v) => { const g = u * 2 * PI, t = v * PI / 2, r = cos(t), c = cos(g), egg = 1 - 0.16 * c; return add(add(add(o, S, sin(g) * r * w * k * egg), U, c * r * h * k), n, (sin(t) * 0.62 - 0.05) * w * k * (1 - 0.22 * Math.exp(-((sin(g) * r / 0.16) ** 2)) * (r > 0.05 ? 1 : 1))); }, bind, { flip: true }), { box: D.boxes[box], dye: box, kind: 'skin' });
  });
  if (line) {
    const n = line.length - 1; put(part, sheet(4, n, (u, v) => { const j = Math.round(v * n), T = unit(sub(line[Math.min(n, j + 1)], line[max(0, j - 1)])), A = unit(cross(T, [0.1, 1, 0.3])), B = cross(T, A), a = u * 2 * PI, r = cordWide * k / 2; return add(add(line[j], A, cos(a) * r), B, sin(a) * r); }, bind), { box: D.boxes[cordBox], dye: cordBox, kind: 'cord' });
    if (bead) for (let j = 1; j < n; j++) put('beads', sheet(5, 3, (u, v) => { const a = u * 2 * PI, t = v * PI, r = bead * k * (j % 2 ? 1 : 0.8); return [line[j][0] + sin(t) * cos(a) * r, line[j][1] + cos(t) * r, line[j][2] + sin(t) * sin(a) * r]; }, bind), { box: D.boxes[j % 4 === 2 ? box : cordBox], dye: j % 4 === 2 ? box : cordBox, kind: 'cord' });
  }
}

/** Flat rings of shell hanging from the lobes. at: [distance from the middle, y, z] of the upper edge in points; r: [half width, half height], hole: [height from the middle −1 … 1, share of r], thick: points, hook: box of the small ring in the lobe, turn: degrees the flat side looks forwards */
export function earrings(kit, { at: [x, y, z], r: [w, h], hole = [0.45, 0.2], thick = 5, part = 'earrings', box = 'shell', hook = box, turn = 0 }) {
  const { put, sheet, D, Y, Z, k } = kit, bind = rigid('head');
  for (const s of [1, -1]) {
    const c = [s * x * k, Y(y + h), Z(z)], t = thick * k / 2;
    // around the disc: from the hole over the outside, the rim and the inside back to the hole
    const way = [[0, 0.7], [0.5, 1], [0.92, 0.8], [1, 0], [0.92, -0.8], [0.5, -1], [0, -0.7], [0, 0.7]], n = way.length - 1, co = cos(turn * PI / 180), si = sin(turn * PI / 180);
    put(part, sheet(14, n, (u, v) => { const [q, d] = way[Math.round(v * n)], a = u * 2 * PI, hz = sin(a) * w * hole[1], hy = hole[0] * h + cos(a) * w * hole[1], oz = sin(a) * w * (1 - 0.1 * cos(a)), oy = cos(a) * h; const e = d * t, l = (hz + (oz - hz) * q) * k; return [c[0] + s * (e * co - l * si), c[1] + (hy + (oy - hy) * q) * k, c[2] + l * co + e * si]; }, bind), { box: D.boxes[box], dye: box, kind: 'skin' });
    put(part, sheet(4, 8, (u, v) => { const a = u * 2 * PI, b = v * 2 * PI, R = 5.5 * k, q = R + cos(a) * 0.0013; return [c[0] + sin(a) * 0.0013, c[1] + (h * (hole[0] + 1) / 2 + 3) * k + cos(b) * q * 1.4, c[2] + sin(b) * q]; }, bind), { box: D.boxes[hook], dye: hook, kind: hook === 'metal' ? 'metal' : 'skin' });
  }
}
