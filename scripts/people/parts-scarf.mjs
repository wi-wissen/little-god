// A long knitted scarf: rolls wound around the neck and hanging ends with fringes (fringes: BODY.fringe in dye.py).
import { clamp, smooth, unit } from './mesh.mjs';
import { curve, table } from './sculpt.mjs';

const { abs, cos, max, min, PI, sin, sqrt } = Math, lerp = (a, b, t) => a + (b - a) * t;

/**
 * All numbers in points of the body sheet, always the middle of a roll.
 * @param {object} kit
 * @param {{ rolls: { half: number, x?: number, y: [number, number, number], z: [number, number], thick: number, high: number, lean?: number, turn?: number }[],
 *   ends?: { line: number[][], wide: number[], back?: boolean, off?: number, box: string, dye?: string }[], part?: string, box?: string, dye?: string }} o
 * rolls, from the outer to the inner one: half width in front, y in front / at the sides / behind, z (side view) in front / behind, half thickness outwards, half height, lean: her left side lower;
 * ends: middle line from the scarf down and widths (front view; back: x of the back view), off: metres before the clothes
 */
export function scarf({ D, k, X, Y, Z, tableY, put, sheet, half, back, fore, waist }, { rolls, ends = [], part = 'scarf', box = 'scarf', dye = 'scarf', kind = 'wool' }) {
  const [bx, by, bw, bh] = D.boxes[box], n = rolls.length, sway = (p) => ({ chest: 0.8, neck: 0.2 });
  rolls.forEach(({ half: h, x: x0 = 0, y: [yf, ys, yb], z: [zf, zb], thick, high, lean = 0, turn = 0 }, i) => {
    const c = (Z(zf) + Z(zb)) / 2, d = (Z(zf) - Z(zb)) / 2, H = h * k;
    put(part, sheet(72, 18, (u, v) => {
      const a = u * 2 * PI + PI, t = v * 2 * PI + PI, s = sin(a), q = cos(a), l = Math.hypot(s * d, q * H), y = Y(lerp(ys, q > 0 ? yf : yb, abs(q) ** 1.5) + lean * s);
      // the cloth is gathered lengthways: folds run along the roll and wander slowly around it
      const w = t + turn + 0.55 * sin(a + i * 2) + 0.3 * sin(2 * a + i), f = 1 - 0.16 * abs(sin(w * 2.5)) ** 3 + 0.05 * sin(a * 3 + i * 2) + 0.03 * sin(a * 7 + w * 2), o = cos(t) * thick * k * f, up = sin(t) * high * k * f + 0.25 * o;
      return [x0 * k + s * H + s * d / l * o, y + up, c + q * d + q * H / l * o];
    }, sway), { box: [bx, by + bh * i / n, bw, bh / n - 4], kind, dye });
  });
  if (!ends.length) return;
  const B = D.garments.bodice, bw2 = tableY(B.half, (v) => v * k), bb = tableY(B.back, Z), bf = tableY(B.front, Z);
  /** Front or back of the clothes below: trunk above the waist, hull of the skirt under it. */
  const under = (x, y, s) => { const w = smooth(waist - 0.02, waist + 0.02, y), h = lerp(half(y), bw2(y), w), b = lerp(back(y), bb(y), w), f = lerp(fore(y), bf(y), w); return (b + f) / 2 + s * (f - b) / 2 * sqrt(max(0, 1 - min(0.97, abs(x / h)) ** 2)); };
  for (const { line, wide, back: rear, off = 0.012, box: place, dye: colour = 'ends', part: own = 'ends' } of ends) {
    const l = curve(line, 6), m = l.length - 1, s = rear ? -1 : 1, x0 = (px) => (rear ? (D.rear - px) * k : X(px)), top = Y(line[0][1]), low = Y(line.at(-1)[1]);
    put(own, sheet(20, 30, (u, v) => {
      const f = v * m, j = min(m - 1, f | 0), p = [0, 1].map((i) => lerp(l[j][i], l[j + 1][i], f - j)), t = unit([l[j + 1][0] - l[j][0], l[j + 1][1] - l[j][1], 0]), e = (u - 0.5) * table(wide.map((x, i) => [i / (wide.length - 1), x]), v), x = x0(p[0] - t[1] * e), y = Y(p[1] + t[0] * e);
      return [x, y, under(x, y, s) + s * (off + 0.009 * smooth(0.4, 0, v) + 0.0045 * sin(u * 9.4 + 1.2 * sin(v * 3)) + 0.002 * sin(u * 25 + v * 2) - 0.006 * (2 * u - 1) ** 2)];
    }, (p) => { const t = smooth(waist - 0.1, waist + 0.12, p[1]); return { chest: 0.35 + 0.65 * t, spine: 0.65 * (1 - t) }; }, { turn: 0.0035, ends: [0, 0, 1, 1], flip: true }), { box: D.boxes[place], kind, dye: colour, loose: (p) => 0.7 * clamp((top - p[1]) / (top - low)) ** 1.5 });
  }
}
