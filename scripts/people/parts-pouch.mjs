// Bags and cases: a soft box with a flap that lies against the clothes, and straps across the body or down from a belt.
import { clamp, smooth, unit } from './mesh.mjs';
import { curve, table } from './sculpt.mjs';

const { abs, cos, max, min, PI, sign, sin, sqrt } = Math, lerp = (a, b, t) => a + (b - a) * t;

/**
 * @param {object} kit
 * @param {{ x: number, y: number, z?: number, wide: number, high: number, deep: number, flap?: number, turn?: number, round?: number, box?: string, dye?: string, bone?: string, part?: string }} o
 * middle of the bag in the front view (x, y) and, when it does not simply lie before the clothes, the middle in the side view (z); width, height, depth in points; flap: share of the height it covers;
 * turn: angle around the upright axis (0 = looks forwards, PI / 2 = to her left); round: 0 square .. 1 soft corners; bone: what it hangs on
 */
export function pouch({ D, k, X, Y, Z, put, sheet, fore, half, back }, { x, y, z, wide, high, deep, flap = 0.55, turn = 0, round = 0.45, box = 'pouch', dye = 'pouch', bone = 'hips', part = 'bags' }) {
  const w = wide * k / 2, h = high * k / 2, d = deep * k / 2, px = X(x), e = lerp(0.35, 0.95, round), zc = z === undefined ? (() => { const s = min(0.97, abs(px) / half(Y(y))); return (fore(Y(y)) + back(Y(y))) / 2 + sqrt(1 - s * s) * (fore(Y(y)) - back(Y(y))) / 2 + d + 0.006; })() : Z(z), c = cos(turn), s = sin(turn), bind = () => ({ [bone]: 1 });
  const place = (a, b, q) => [px + a * c + q * s, Y(y) + b, zc - a * s + q * c], power = (v, p) => sign(v) * abs(v) ** p;
  /** Soft box: a super ellipse in the plan, swelling towards the lower half. */
  const body = (u, v) => { const a = u * 2 * PI + PI, t = v * 2 - 1, r = (1 - abs(t) ** 7) ** 0.5, belly = 1 + 0.10 * sin((t + 1) * 1.4), more = v > 0.03 && v < 0.97 ? 0.0012 * sin(a * 6 + v * 7) : 0; return place(power(sin(a), e) * w * (0.86 + 0.14 * r) * (v === 0 || v === 1 ? 0.02 : 1) * (0.97 + 0.03 * belly), -t * h, power(cos(a), e) * (d * max(r, 0.35) * belly + more) * (v === 0 || v === 1 ? 0.02 : 1)); };
  const [bx, by, bw, bh] = D.boxes[box]; put(part, sheet(36, 18, body, bind, { q: (u, v) => body(u, v) }), { box: [bx, by, bw * 0.7, bh], dye, kind: 'leather' });
  // the flap: from behind over the upper edge down the front
  if (flap) put(part, sheet(16, 16, (u, v) => { const a = (u - 0.5) * 2, t = v < 0.25 ? v / 0.25 : 1, f = v < 0.25 ? 0 : (v - 0.25) / 0.75, tip = high * k * flap * (1 - 0.22 * abs(a) ** 2.6), y1 = h + 0.002 - f * tip, z1 = v < 0.25 ? lerp(-d * 0.7, d * 0.9, t) : d * (1.0 + 0.10 * sin(f * 2)) + 0.0025, over = v < 0.25 ? 0.004 * sin(t * PI) : 0; return place(a * w * 1.03, y1 + over, z1 - 0.004 * abs(a) ** 4 * d / 0.02); }, bind, { turn: 0.003, ends: [0, 1, 1, 1] }), { box: [bx + bw * 0.72, by, bw * 0.28, bh], dye: `${dye}Flap`, kind: 'leather' });
}

/**
 * A strap or cord that lies on the clothes: a line in space given by its points.
 * @param {object} kit
 * @param {{ line: [number, number, number][], wide: number, thick?: number, up?: number[], box?: string, dye?: string, part?: string, closed?: boolean }} o line: x (front view), y, z (side view) in points; wide: points;
 * cling: [part, metres] lays the line on a hard part that is there already; thick: metres; out: point the band looks away from [x, y, z] in points, by default the middle of the body
 */
export function strap({ D, k, X, Y, Z, put, sheet, waist, hip, parts, caster }, { line, wide, thick = 0.004, out, cling, box = 'strap', dye = 'strap', part = 'bags', kind = 'leather' }) {
  const l = curve(line.map(([x, y, z]) => [X(x), Y(y), Z(z)]), 7), hit = cling && caster(parts[cling[0]].p, parts[cling[0]].tri); if (cling) for (const p of l) { const w = unit([p[0], 0, p[2] - 0.01]), d = hit([0, p[1], 0.01], w, true); if (d !== null) { p[0] = w[0] * (d + cling[1]); p[2] = 0.01 + w[2] * (d + cling[1]); } } const n = l.length - 1, mid = out ? [X(out[0]), 0, Z(out[2])] : [0, 0, 0.02], bind = (p) => { const t = smooth(waist - 0.05, waist + 0.2, p[1]), g = smooth(hip + 0.05, hip - 0.25, p[1]); return { chest: t, spine: (1 - t) * (1 - g), hips: (1 - t) * g }; };
  put(part, sheet(8, n, (u, v) => { const j = Math.round(v * n), a = l[max(0, j - 1)], b = l[min(n, j + 1)], t = unit(b.map((q, i) => q - a[i])), o0 = [l[j][0] - mid[0], out ? 0 : 0, l[j][2] - mid[2]], dot = o0.reduce((q, w, i) => q + w * t[i], 0), o = unit(o0.map((q, i) => q - t[i] * dot)), s = [t[1] * o[2] - t[2] * o[1], t[2] * o[0] - t[0] * o[2], t[0] * o[1] - t[1] * o[0]], q = u * 2 * PI, e = sign(cos(q)) * abs(cos(q)) ** 0.5 * wide * k / 2, f = sin(q) * thick; return l[j].map((w, i) => w + s[i] * e + o[i] * f); }, bind), { box: D.boxes[box], dye, kind, loose: () => 0 });
}

/** Buckle: a square ring lying before the clothes. x, y in the front view, wide and high in points, z: metres before the body or a point of the side view. */
export function buckle({ D, k, X, Y, Z, put, sheet, fore }, { x, y, wide, high, z, thick = 0.0032, box = 'metal', dye = 'metal', bone = 'hips', part = 'bags' }) {
  const zc = z === undefined ? fore(Y(y)) + 0.012 : Z(z), w = wide * k / 2, h = high * k / 2, ring = (a, r) => [X(x) + sign(sin(a)) * abs(sin(a)) ** 0.35 * (w + r), Y(y) + sign(cos(a)) * abs(cos(a)) ** 0.35 * (h + r)];
  put(part, sheet(32, 6, (u, v) => { const a = u * 2 * PI, b = v * 2 * PI; return [...ring(a, cos(b) * thick), zc + sin(b) * thick]; }, () => ({ [bone]: 1 })), { box: D.boxes[box], dye, kind: 'leather' });
}
