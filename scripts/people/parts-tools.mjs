// Tools and metal of the craftsmen: hammers, tongs, chisels as tubes, medals as round plates; all placed by front and side view.
import { add, cross, sub, unit } from './mesh.mjs';
import { curve } from './sculpt.mjs';

const { abs, cos, PI, sign, sin } = Math, lerp = (a, b, t) => a + (b - a) * t;

/**
 * Points are [x of the front view, y, x of the side view]; a tube through them has the half width r (points, may change along the way), `square` 0 round … 1 edged.
 * discs: round plates [middle x, y, z as above], r in points, lean: how far the upper edge leans back (share)
 * @param {object} kit @param {{ discs?: { at: number[], r: number, thick?: number, lean?: number, box: string, bone?: string }[], tubes?: { way: number[][], r: number | number[], square?: number, flat?: number, box: string, dye?: string, kind?: string, side?: number, rows?: number, closed?: boolean }[], bone?: string, part?: string }} o bone: 'hips' or a bone of the body
 */
export function tools({ D, k, X, Y, Z, put, sheet }, { tubes = [], discs = [], bone = 'hips', part = 'tools' }) {
  for (const { at: [x, y, z], r, thick = 0.007, lean = 0, box, bone: own = bone } of discs) { const at = (u, v) => { const a = u * 2 * PI, q = v < 0.15 ? 1 : 1 - (v - 0.15) / 0.85, h = cos(a) * q * r * k; return [X(x) + sin(a) * q * r * k, Y(y) + h, Z(z) - lean * h + (v < 0.08 ? 0 : thick * (0.8 + 0.3 * (1 - q * q) + 0.3 * Math.exp(-(((q - 0.88) / 0.08) ** 2))))]; }; put(part, sheet(36, 12, at, () => ({ [own]: 1 }), { flip: true }), { box: D.boxes[box], kind: 'leather', dye: box }); }
  for (const { way, r, square = 0, flat = 1, box, dye = box, kind = 'leather', side = 12, rows = 10, smoothWay = true } of tubes) {
    const pts = way.map(([x, y, z]) => [X(x), Y(y), Z(z)]), c = smoothWay && pts.length > 2 ? curve(pts, 6) : pts, n = c.length - 1, R = Array.isArray(r) ? r : [r, r], e = 1 - 0.78 * square;
    const along = (l, t) => { const f = t * (l.length - 1), i = Math.min(l.length - 2, f | 0); return typeof l[0] === 'number' ? lerp(l[i], l[i + 1], f - i) : l[i].map((x, a) => lerp(x, l[i + 1][a], f - i)); };
    // both ends are closed by rows that run to the middle
    const at = (u, v) => { const j = v * (rows + 4), t = Math.min(1, Math.max(0, (j - 2) / rows)), w = j < 1 ? 0 : j < 2 ? 0.86 : j > rows + 3 ? 0 : j > rows + 2 ? 0.86 : 1, p = along(c, t), i = Math.min(n - 1, (t * n) | 0), d = unit(sub(c[i + 1], c[i])), a = unit(cross(d, abs(d[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0])), b = cross(a, d), g = u * 2 * PI, s = sin(g), q = cos(g), m = along(R, t) * k * w; return add(add(p, a, sign(s) * abs(s) ** e * m), b, sign(q) * abs(q) ** e * m * flat); };
    put(part, sheet(side, rows + 4, at, () => ({ [bone]: 1 })), { box: D.boxes[box], kind, dye });
  }
}
