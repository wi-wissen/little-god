// Belts: a stiff leather belt with studs and buckle, the coloured cloth that looks out above and below it, and the strip that hangs down in front.
import { clamp, cross, smooth, sub, unit } from './mesh.mjs';
import { rigid, rivets, shell, soft } from './parts-plate.mjs';

const { abs, cos, hypot, PI, sign, sin } = Math, lerp = (a, b, t) => a + (b - a) * t, HOLD = { hips: 0.75, spine: 0.25 };

/** Shares of a skirt that ends above the knee: the hem goes with the thighs, nothing with the shins; then no knee comes through in a lunge. garments.long: the skirt reaches below the knee, there it goes with the shins. */
export const swing = ({ hip, J, G }) => (p) => { const t = clamp((hip + 0.05 - p[1]) / (hip + 0.05 - J.shinL.at[1])); if (t <= 0) return { ...HOLD }; const low = G.long ? smooth(0.05, -0.07, p[1] - J.shinL.at[1]) : 0, e = G.long ? 0.045 - 0.025 * low : 0.055, s = smooth(-e, e, p[0]), q = 0.94 * smooth(0, 0.62, t) * (1 - low) + low, h = smooth(0, 0.12, t), all = { spine: 0.25 * (1 - h) * (1 - q), hips: (0.75 + 0.25 * h) * (1 - q), legL: q * s * (1 - low), legR: q * (1 - s) * (1 - low) }; return low ? { ...all, shinL: q * s * low, shinR: q * (1 - s) * low } : all; };

/** Ring between outlines given as tables of heights (points): [height, half width], [height, back edge], [height, front edge]. */
export const outline = ({ tableY, k, Z, Y }, { half, back, front }, smoothing = 0.015) => { const H = tableY(half, (v) => v * k, smoothing), B = tableY(back, Z, smoothing), F = tableY(front, Z, smoothing), e = 0.93; return (a, py, m = 0) => { const y = Y(py), s = sin(a), c = cos(a), h = H(y), b = B(y), f = F(y), d = (f - b) / 2, l = hypot(s * d, c * h) || 1; return [sign(s) * abs(s) ** e * h + s * d / l * m, y, (b + f) / 2 + sign(c) * abs(c) ** e * d + c * h / l * m]; }; };

/** @param {object} kit @param {{ y: number, wide: number, off?: number, thick?: number, studs?: number, buckle?: [number, number, number], round?: boolean, slope?: number, box?: string, dye?: string }} o y, wide: points; off: metres outside of the hull; buckle: [x, width, height] in points */
export function belt(kit, { y, wide, off = 0.01, thick = 0.005, studs = 0, buckle, slope = 0, box = 'belt', dye = 'belt', kind = 'plate' }) {
  const { put, D, X, Y, k, ring, waist } = kit, bind = rigid(HOLD), at = (a, v, m = 0) => { const p = ring(a, waist, off + m); return [p[0], Y(y + slope * cos(a)) + (0.5 - v) * wide * k, p[2]]; }, list = [];
  put('leather', shell(kit, 64, 6, (u, v) => at(u * 2 * PI + PI, v, 0.0018 * (smooth(0.22, 0.1, v) + smooth(0.78, 0.9, v))), bind, { turn: thick, ends: [1, 1, 0, 0] }), { box: D.boxes[box], dye, kind });
  for (let i = 0; i < studs; i++) { const a = (i + 0.5) / studs * 2 * PI, p = at(a, i % 2 ? 0.62 : 0.4); if (buckle && p[2] > 0 && abs(p[0] - X(buckle[0])) < buckle[1] * k * 0.62) continue; list.push({ p, n: unit(cross([0, 1, 0], sub(at(a + 0.05, 0.5), at(a - 0.05, 0.5)))), r: 0.0046, bind: HOLD }); }
  if (buckle) { const [x, w, h] = buckle, c = at(0, 0.5), t = 0.0045, side = (q, b) => { const a = q * 2 * PI, e = 0.3; return [X(x) + sign(sin(a)) * abs(sin(a)) ** e * (w / 2 * k + cos(b) * t), c[1] + sign(cos(a)) * abs(cos(a)) ** e * (h / 2 * k + cos(b) * t), c[2] + 0.006 + sin(b) * t]; }; put('metal', kit.sheet(36, 6, (u, v) => side(u, v * 2 * PI), bind), { box: D.boxes.metal, dye: 'metal', kind: 'metal' });
    put('metal', kit.sheet(8, 6, (u, v) => { const a = u * 2 * PI; return [X(x) - w / 2 * k + v * w * k * 0.98, c[1] + cos(a) * 0.003, c[2] + 0.007 + sin(a) * 0.003]; }, bind, { flip: true }), { box: D.boxes.metal, dye: 'metal', kind: 'metal' }); }
  rivets(kit, list);
}

/** Cloth around the hips below the belt. Tables as in outline(). */
export function peplum(kit, { from, to, off = 0.004, box = 'peplum', dye = 'peplum', ...o }) {
  const { put, D } = kit, at = outline(kit, o); put('kilt', kit.sheet(80, 8, (u, v) => { const a = u * 2 * PI + PI; return at(a, lerp(from, to + 3 * cos(a) * smooth(0, 1, cos(a)), v), off + 0.0035 * v * sin(a * 9 + 1) + 0.0015 * sin(a * 17)); }, swing(kit), { turn: 0.004 }), { box: D.boxes[box], dye, kind: 'wool' });
}

/** Strip that hangs before (or behind) the skirt. x, wide: [height, points]; off: metres before the hull. @param {object} kit */
export function strip(kit, { x, wide, from, to, off = 0.012, back = false, box = 'tab', dye = 'tab', part = 'kilt', tip = 0 }) {
  const { put, D, X, k, ring, Y, fall } = kit; put(part, shell(kit, 6, 22, (u, v) => { const y = lerp(from, to + tip * (1 - abs(u * 2 - 1)), v), px = X(soft(x, y)) * (back ? -1 : 1) + (u - 0.5) * soft(wide, y) * k, yy = Y(y); let a = 0; for (let i = 0; i < 12; i++) a = Math.asin(Math.max(-0.99, Math.min(0.99, px / Math.max(0.02, ring(PI / 2, yy)[0])))) ; const p = ring(back ? PI - a : a, yy, off + 0.003 * sin(v * 9)); return [px, yy, p[2]]; }, swing(kit), { turn: 0.003, ends: [1, 1, 1, 1], centre: [0, Y((from + to) / 2), 0] }), { box: D.boxes[box], dye, kind: 'wool', loose: (p) => fall(p) * 0.6 });
}
