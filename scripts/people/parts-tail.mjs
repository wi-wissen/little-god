// Cloth that hangs from waist or shoulders and is open in front: the lower half of a waistcoat, the skirt of a coat, a cloak.
import { smooth } from './mesh.mjs';

const { abs, asin, cos, hypot, min, PI, sign, sin } = Math, lerp = (a, b, t) => a + (b - a) * t;

/**
 * @param {object} kit
 * @param {{ from: number, to: number, half: number[][], back: number[][], front: number[][], open?: [number[][], number[][]], off?: number, folds?: number, count?: number, sag?: number, bind?: string, part?: string, dye?: string }} o points of the body sheet:
 * half width (front view), back and front edge (side view); open: x of the left and right edge of the opening in the front view, by height (left out: closed all round);
 * off: further out (metres), folds / count: depth (metres at the hem) and number of the folds; bind: 'hips' (swings with the legs) or 'chest' (hangs from the shoulders)
 */
export function tail({ D, k, X, Y, Z, tableY, put, sheet, hung, fall, waist }, { from, to, half, back, front, open, off = 0, folds = 0.006, count = 9, seed = 0, bind = 'hips', part = 'tail', dye = part, box = dye, kind = 'wool', cols = 120, rows = 18, turn = 0.004 }) {
  const H = tableY(half, (v) => v * k, 0.02), B = tableY(back, Z, 0.02), F = tableY(front, Z, 0.02), y0 = Y(from), y1 = Y(to), e = 0.93, edge = open?.map((l) => tableY(l, X, 0.01));
  /** Angle at which the round reaches a width in front (0 = middle). */
  const angle = (x, y) => { const s = min(0.999, abs(x) / H(y)) ** (1 / e); return sign(x) * asin(s); };
  const at = (u, v) => {
    const y = lerp(y0, y1, v), a0 = edge ? angle(edge[1](y), y) : 0, a1 = edge ? angle(edge[0](y), y) + 2 * PI : 2 * PI, a = edge ? lerp(a1, a0, u) : u * 2 * PI + PI, s = sin(a), c = cos(a), h = H(y), b = B(y), f = F(y), d = (f - b) / 2, l = hypot(s * d, c * h) || 1;
    const m = off + folds * smooth(0, 0.8, v) * (0.6 * sin(a * count + seed + 0.9 * sin(v * 3)) + 0.4 * sin(a * count * 1.7 + 2 + seed)), rim = edge ? 0.004 * smooth(0.04, 0, min(u, 1 - u)) : 0;
    return [sign(s) * abs(s) ** e * h + s * d / l * (m + rim), y + 0.003 * sin(a * 5 + seed) * v, (b + f) / 2 + sign(c) * abs(c) ** e * d + c * h / l * (m + rim)];
  };
  const chest = (p) => { const t = smooth(waist - 0.25, waist + 0.25, p[1]); return { chest: 0.35 + 0.65 * t, spine: 0.35 * (1 - t), hips: 0.3 * (1 - t) }; };
  put(part, sheet(cols, rows, at, bind === 'chest' ? chest : hung, { turn, ends: [0, 1, edge ? 1 : 0, edge ? 1 : 0], flip: !!edge }), { box: D.boxes[box], kind, loose: fall, dye });
}
