// A satchel at the belt and hanging earrings.
import { smooth } from './mesh.mjs';

const { abs, cos, max, PI, sign, sin } = Math, lerp = (a, b, t) => a + (b - a) * t, power = (x, e) => sign(x) * abs(x) ** e;

/**
 * Flat satchel with a flap, hanging before the clothes. Points of the body sheet.
 * @param {object} kit
 * @param {{ turn: number, y: [number, number], wide: number, deep: number, off?: number, flap?: number, box?: string, dye?: string }} o
 * turn: direction it hangs in (0 = front, minus = her right), y: upper and lower edge, wide and deep: whole width and thickness, off: metres from the clothes, flap: share of the height it covers
 */
export function bag({ D, k, Y, put, sheet, ring }, { turn, y: [top, low], wide, deep, off = 0.008, flap = 0.56, part = 'bag', box = 'bag', dye = 'bag', kind = 'leather' }) {
  const y0 = Y(top), y1 = Y(low), w = wide * k / 2, d = deep * k / 2, n = [sin(turn), cos(turn)], e = [cos(turn), -sin(turn)], out = (y) => ring(turn, y, off + d);
  const a = out(lerp(y0, y1, 0.15)), b = out(lerp(y0, y1, 0.85)), sling = { hips: 1 }, B = D.boxes[box], half = (B[2] - 4) / 2;
  const spot = (x, y, z) => { const t = (y0 - y) / (y0 - y1); return [lerp(a[0], b[0], t) + e[0] * x + n[0] * z, y, lerp(a[2], b[2], t) + e[1] * x + n[1] * z]; };
  /** Half width and half thickness by height: narrower above, bellied below, closed at both ends. */
  const size = (v) => { const c = smooth(0, 0.07, v) * smooth(1, 0.86, v) ** 0.6; return [w * (0.86 + 0.14 * smooth(0, 0.7, v)) * max(0.02, smooth(1.06, 0.84, v) * smooth(-0.05, 0.05, v)), d * (0.62 + 0.38 * smooth(0, 0.6, v)) * max(0.02, c)]; };
  put(part, sheet(40, 22, (u, v) => { const t = u * 2 * PI + PI, [p, q] = size(v); return spot(power(sin(t), 0.55) * p, lerp(y0, y1, v), power(cos(t), 0.7) * q); }, () => sling), { box: [B[0], B[1], half, B[3]], kind, dye });
  put(part, sheet(20, 18, (u, v) => {
    const x = 2 * u - 1, s = v * 1.25 - 0.25, t = max(0, s) * flap * (1 - 0.14 * abs(x) ** 3), [p, q] = size(max(0.06, t)), over = smooth(0.05, -0.25, s);
    return spot(x * (p + 0.0025), lerp(y0, y1, t) + 0.004 * smooth(0.12, -0.02, abs(s) - 0.02), lerp(q * (1 - 0.35 * abs(x) ** 6) + 0.0045, -d * 0.6, over));
  }, () => sling, { turn: 0.003, ends: [0, 1, 1, 1], flip: true }), { box: [B[0] + half + 4, B[1], half, B[3]], kind, dye });
}

/** A pair of drops hanging from the lobes. at: [x, y, z] of her left lobe in metres, long: thread and drop, wide: half width of the drop (metres). */
export function drops({ D, put, sheet }, { at: [x, y, z], long, wide, part = 'drops', box = 'drops', dye = 'gold' }) {
  const B = D.boxes[box], prof = (v) => (v < 0.34 ? 0.0009 : wide * max(0.06, sin(PI * ((v - 0.34) / 0.66) ** 0.8)));
  [1, -1].forEach((s, i) => put(part, sheet(8, 14, (u, v) => { const t = u * 2 * PI, r = prof(v); return [s * x + sin(t) * r * 0.7, y - v * long, z + cos(t) * r]; }, () => ({ head: 1 })), { box: [B[0] + i * B[2] / 2, B[1], B[2] / 2 - 4, B[3]], kind: 'cord', dye }));
}
