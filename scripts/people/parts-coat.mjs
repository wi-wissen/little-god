// Lower half of an open waistcoat or coat whose hem is not level: long panels at the hips, short in front and behind.
import { smooth } from './mesh.mjs';
import { table } from './sculpt.mjs';

const { abs, asin, cos, hypot, min, PI, sign, sin } = Math, lerp = (a, b, t) => a + (b - a) * t;

/**
 * Points of the body sheet.
 * @param {object} kit
 * @param {{ from: number, hem: number[][], half: number[][], back: number[][], front: number[][], open: [number[][], number[][]], off?: number, folds?: number }} o
 * half width (front view), back and front edge (side view) by height; open: x of the left and right edge of the opening in the front view by height;
 * hem: height of the lower edge by angle in degrees, 0 = middle in front, 90 = her left, -180 .. 180 = behind; two angles close together make the side edge of a panel;
 * off: further out (metres), folds: depth of the folds (metres at the hem)
 */
export function coat({ D, k, X, Y, Z, tableY, put, sheet, hung, fall }, { from, hem, half, back, front, open, off = 0.004, folds = 0.004, part = 'tail', dye = 'tail', box = 'tail', kind = 'wool' }) {
  const H = tableY(half, (v) => v * k, 0.02), B = tableY(back, Z, 0.02), F = tableY(front, Z, 0.02), edge = open.map((l) => tableY(l, X, 0.01)), y0 = Y(from), e = 0.93;
  const angle = (x, y) => sign(x) * asin(min(0.999, abs(x) / H(y)) ** (1 / e)), low = (a) => { const g = a * 180 / PI; return Y(table(hem, g > 180 ? g - 360 : g)); };
  const at = (u, v) => {
    // the opening leans, so the angle depends on the height and the height of the hem on the angle: two rounds are enough
    let y = lerp(y0, low(lerp(angle(edge[1](y0), y0), angle(edge[0](y0), y0) + 2 * PI, u)), v), a = 0;
    for (let i = 0; i < 3; i++) { a = lerp(angle(edge[1](y), y), angle(edge[0](y), y) + 2 * PI, u); y = lerp(y0, low(a), v); }
    const s = sin(a), c = cos(a), h = H(y), b = B(y), f = F(y), d = (f - b) / 2, l = hypot(s * d, c * h) || 1, m = off + folds * smooth(0, 0.8, v) * (0.6 * sin(a * 7 + 0.9 * sin(v * 3)) + 0.4 * sin(a * 13 + 2)) + 0.003 * smooth(0.03, 0, min(u, 1 - u));
    return [sign(s) * abs(s) ** e * h + s * d / l * m, y, (b + f) / 2 + sign(c) * abs(c) ** e * d + c * h / l * m];
  };
  put(part, sheet(200, 18, at, hung, { turn: 0.004, ends: [0, 1, 1, 1], flip: true }), { box: D.boxes[box], kind, loose: fall, dye });
}
