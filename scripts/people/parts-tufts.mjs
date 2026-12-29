// A fur collar (tufts in rows over each other, like roof tiles) and round discs of metal.
import { clamp, smooth } from './mesh.mjs';

const { abs, asin, cos, exp, hypot, min, PI, sign, sin } = Math, lerp = (a, b, t) => a + (b - a) * t, E = 0.93;
const soft = (l, u) => { let i = 1; while (i < l.length - 1 && l[i][0] < u) i++; const [a, b] = [l[i - 1], l[i]]; return lerp(a[1], b[1], smooth(a[0], b[0], u)); };

/**
 * Points of the body sheet. u runs once around the person, as in parts-cloak.mjs.
 * @param {object} kit
 * @param {{ half: number[][], back: number[][], front: number[][], start: number, top: number[][], edge: number[][], rows?: number, off?: number, deep?: number }} o
 * half, back, front: outlines by height; start: x where it begins in front; top, edge: [[u, height], …]; rows: rows of tufts, each with a picture of its own (boxes fur0, fur1, …; give them fringes);
 * off: distance of the lowest row's root, deep: how far the tips stand out (metres)
 */
export function tufts({ D, k, X, Y, Z, tableY, put, sheet }, { half, back, front, start, top, edge, rows = 3, off = 0.012, deep = 0.02 }) {
  const H = tableY(half, (v) => v * k, 0.012), B = tableY(back, Z, 0.012), F = tableY(front, Z, 0.012), a0 = asin(clamp(X(start) / H(Y(edge[0][1])), -1, 1));
  const bind = (p) => { const q = 0.4 * smooth(0.12, 0.26, abs(p[0])), s = p[0] > 0 ? 'L' : 'R'; return { chest: 0.85 * (1 - q), neck: 0.15 * (1 - q), [`clav${s}`]: q * 0.6, [`arm${s}`]: q * 0.4 }; };
  for (let i = rows - 1; i >= 0; i--) {
    const from = i / rows, to = min(1, (i + 1) / rows + 0.16), at = (u, v) => {
      const t = lerp(from, to, v), a = a0 - u * 2 * PI, tuft = 0.5 * sin(a * 23 + i * 2 + 1.3 * sin(a * 5)) + 0.5 * sin(a * 41 + i * 5 + v * 2), y = lerp(Y(soft(top, u)), Y(soft(edge, u)), t) + 0.006 * tuft * v, s = sin(a), c = cos(a), h = H(y), b = B(y), f = F(y), d = (f - b) / 2, l = hypot(s * d, c * h) || 1;
      const m = off + 0.006 * (rows - i) / rows + (deep + 0.006 * tuft) * sin(v * PI * 0.62) - 0.012 * exp(-((min(u, 1 - u) / 0.03) ** 2));
      return [sign(s) * abs(s) ** E * h + s * d / l * m, y, (b + f) / 2 + sign(c) * abs(c) ** E * d + c * h / l * m];
    };
    put('fur', sheet(140, 9, at, bind, { turn: 0.002, ends: [0, 0, 0, 0], flip: true }), { box: D.boxes[`fur${i}`], dye: 'fur', kind: 'wool', loose: () => 0.12 });
  }
}

/**
 * Round disc with a raised rim: brooch, buckle, coin in the hair, earring.
 * @param {object} kit
 * @param {{ x?: number, y?: number, z?: number, r: number, at?: number[], turn?: number, thick?: number, bone?: string, box?: string, dye?: string }} o
 * x, y in the front view, z in the side view, r in points, or at: place in metres (then r in metres too); turn: angle around the upright axis, 0 = looks forwards
 */
export function brooch({ D, k, X, Y, Z, put, sheet }, { x, y, z, r, at, turn = 0, thick = 0.006, bone = 'chest', box = 'clasp', dye = 'clasp', part = 'clasp' }) {
  const c = at ?? [X(x), Y(y), Z(z)], R = at ? r : r * k, spot = (a, q, up) => [c[0] + sin(a) * q * R * cos(turn) + up * sin(turn), c[1] + cos(a) * q * R, c[2] - sin(a) * q * R * sin(turn) + up * cos(turn)];
  // the picture on it is the drawn brooch, whatever hangs before it
  const o = D.garments.coin ?? [x, y, r];
  put(part, sheet(28, 9, (u, v) => { const q = v < 0.12 ? 1 : 1 - (v - 0.12) / 0.88; return spot(u * 2 * PI, q, v < 0.06 ? -thick * 0.4 : thick * (0.7 + 0.35 * (1 - q * q) + 0.35 * exp(-(((q - 0.9) / 0.09) ** 2)))); }, () => ({ [bone]: 1 }), { flip: true, q: (u, v) => { const a = u * 2 * PI, q = v < 0.12 ? 1 : 1 - (v - 0.12) / 0.88; return [X(o[0]) + sin(a) * q * o[2] * k, Y(o[1]) + cos(a) * q * o[2] * k, 0.2]; } }), { box: D.boxes[box], dye, kind: 'leather' });
}
