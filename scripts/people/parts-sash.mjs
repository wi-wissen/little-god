// A cloth wound around the waist, tied in front, with hanging ends (fringed by dye.py when `fringe` names their box).
import { clamp, smooth, unit } from './mesh.mjs';
import { curve, table } from './sculpt.mjs';

const { cos, PI, sin } = Math, lerp = (a, b, t) => a + (b - a) * t;

/**
 * @param {object} kit
 * @param {{ y: number, wide: number, off?: number, half: number, back: number, front: number, slope?: number, knot?: [number, number, number], tails?: { line: number[][], wide: number[], off: number, box: string }[] }} o points of the body sheet:
 * middle height, height of the band, half width, back and front edge; slope: how much lower the front hangs; knot: x, y, radius in the front view; tails: middle line and widths from the knot down, off = metres before the body
 */
export function sash({ D, k, X, Y, Z, put, sheet, hung, waist }, { y, wide, half, back, front, off = 0.004, slope = 0, folds = 0.006, knot, tails = [], part = 'sash', kind = 'wool' }) {
  const h = half * k + off, d = (front - back) / 2 * k + off, c = Z((front + back) / 2), bind = (p) => { const t = smooth(waist - 0.08, waist + 0.04, p[1]); return { spine: 0.3 + 0.7 * t, hips: 0.7 * (1 - t) }; };
  put(part, sheet(120, 14, (u, v) => { const a = u * 2 * PI + PI, x = (v - 0.5) * 2, turn = 1.1 * sin(a + 0.4), roll = folds * (0.5 + 0.5 * sin(v * 19 + turn * 2.4 + 0.6 * sin(a * 3))) + folds * 0.35 * sin(v * 41 + a * 2), r = roll + 0.006 * (1 - x ** 4) - 0.004; return [sin(a) * (h + r), Y(y) - x * wide * k / 2 - slope * k * cos(a) + 0.002 * sin(a * 4 + v * 3), c + cos(a) * (d + r)]; }, bind, { turn: 0.004, ends: [1, 1, 0, 0] }), { box: D.boxes.sash, dye: 'sash', kind });
  const zf = (x) => c + Math.sqrt(Math.max(0, 1 - Math.min(0.98, Math.abs(x) / h) ** 2)) * d;
  if (knot) { const [kx, ky, r] = knot, x = X(kx), z = zf(x); put(part, sheet(24, 14, (u, v) => { const a = u * 2 * PI, t = v * PI, R = r * k * (1 + 0.07 * sin(a * 5 + t * 3)); return [x + sin(t) * cos(a) * R * 0.95, Y(ky) + cos(t) * R * 1.15, z + 0.006 + sin(t) * sin(a) * R * 0.75]; }, bind), { box: D.boxes.knot, dye: 'knot', kind }); }
  for (const { line, wide: w, off: o, box, bow = 0 } of tails) {
    const l = curve(line, 6), n = l.length - 1, at = (u, v) => { const f = v * n, j = Math.min(n - 1, f | 0), p = [0, 1].map((i) => lerp(l[j][i], l[j + 1][i], f - j)), t = unit([l[j + 1][0] - l[j][0], l[j + 1][1] - l[j][1], 0]), s = (u - 0.5) * table(w.map((x, i) => [i / (w.length - 1), x]), v), x = X(p[0] - t[1] * s), yy = Y(p[1] + t[0] * s), g = 0.006 * sin(u * 15 + v * 2 + o * 90) * smooth(0, 0.25, v) + 0.004 * sin(u * 27 - v * 3); return [x, yy, zf(x) + o + g + bow * sin(PI * clamp(v * 1.3)) + 0.012 * v]; };
    put(part, sheet(16, 24, at, hung, { turn: 0.003, ends: [1, 1, 1, 1], flip: true }), { box: D.boxes[box], dye: 'tails', kind, loose: (p) => 0.6 * clamp((waist - p[1]) / 0.4) ** 1.5 });
  }
}
