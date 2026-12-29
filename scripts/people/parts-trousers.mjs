// Trousers: one tube per leg between the drawn outlines. Above the crotch the inner walls stand flat against each other, so that both legs look like one piece.
import { clamp, smooth } from './mesh.mjs';

const { abs, cos, max, PI, sign, sin } = Math, lerp = (a, b, t) => a + (b - a) * t;

/**
 * @param {object} kit
 * @param {{ from: number, to: number, outer: number[][], inner: number[][], back: number[][], front: number[][], crotch: [number, number], blouse?: number, pleats?: number }} o all in points of the body sheet:
 * outer / inner edge of a leg as distance from the middle, back and front edge from the side view; crotch: heights where the legs begin and end to part; blouse: how much the cloth folds above the lower hem (metres); pleats: depth of the long folds
 */
export function trousers({ D, k, J, Y, Z, tableY, put, sheet, hip }, { from, to, outer, inner, back, front, crotch, blouse = 0.006, pleats = 0.006, box = 'trousers', kind = 'wool' }) {
  const w = (v) => v * k, O = tableY(outer, w, 0.02), I = tableY(inner, w, 0.02), B = tableY(back, Z, 0.02), F = tableY(front, Z, 0.02), y0 = Y(from), y1 = Y(to), c0 = Y(crotch[0]), c1 = Y(crotch[1]), knee = J.shinL.at[1];
  for (const [s, q] of [['L', 1], ['R', -1]]) {
    const at = (u, v) => {
      const y = lerp(y0, y1, v), a = u * 2 * PI + PI, sn = sin(a) * q, cs = cos(a), o = O(y), i = I(y), b = B(y), f = F(y), zc = (b + f) / 2, d = (f - b) / 2, part = smooth(c0, c1, y);
      const low = smooth(0.55, 1, v), fold = pleats * smooth(0, 0.12, v) * (0.55 * sin(a * 9 + 1.3 * sin(v * 5 + q)) + 0.45 * sin(a * 17 + 2 * v + q)) * (1 - 0.3 * low) + blouse * low * (sin(v * 38 + 1.6 * sin(a * 2 + q)) * 0.5 + 0.5 * sin(a * 13)) * smooth(1, 0.93, v);
      // a leg of its own: round between outer and inner edge
      const cx = (o + i) / 2, h = (o - i) / 2, e = 0.88, ex = cx + sign(sn) * abs(sn) ** e * (h + fold), ez = zc + sign(cs) * abs(cs) ** e * (d + fold);
      // half of the whole: outside the common round, inside a flat wall in the middle
      const t = max(0, sn), dx = sn > 0 ? t ** 0.9 * (o + fold) : -0.002, dz = zc + sign(cs) * abs(cs) ** (sn > 0 ? 0.9 : 1.6) * (d + fold);
      return [q * lerp(dx, ex, part), y + 0.005 * sin(a * 3 + q) * low, lerp(dz, ez, part)];
    };
    const bind = (p) => { const t = clamp((hip - p[1]) / (hip - knee + 0.08)), own = smooth(-0.07, 0.07, p[0] * q) * smooth(c0 + 0.12, c0 - 0.02, p[1]), r = smooth(c0, c1, p[1]), side = max(own, r), leg = 0.85 * smooth(0, 0.7, t), n = smooth(knee + 0.07, knee - 0.07, p[1]) * 0.9, o = s === 'L' ? 'R' : 'L', half = smooth(-0.1, 0.1, p[0] * q); const me = lerp(half, 1, side), W = { hips: 1 - leg }; W[`leg${s}`] = leg * me * (1 - n); W[`shin${s}`] = leg * me * n; W[`leg${o}`] = leg * (1 - me); return W; };
    put('trousers', sheet(72, 40, at, bind, { turn: 0.003, ends: [0, 1, 0, 0] }), { box: D.boxes[`${box}${s}`], kind, dye: box });
  }
}
