// Fur: a thick mantle around the shoulders, or a trim along an edge. A soft ground surface carries the colour of the drawing, over it lie rows of pointed tufts like tiles; the lowest row makes the ragged outline.
import { add, clamp, smooth, unit, cross, sub, normals } from './mesh.mjs';

const { abs, cos, hypot, PI, sign, sin } = Math, lerp = (a, b, t) => a + (b - a) * t, E = 0.93;
const soft = (l, u) => { let i = 1; while (i < l.length - 1 && l[i][0] < u) i++; const [a, b] = [l[i - 1], l[i]], t = clamp((u - a[0]) / (b[0] - a[0])); return lerp(a[1], b[1], t * t * (3 - 2 * t) * 0.6 + t * 0.4); };
/** Repeatable scatter 0 … 1. */
const roll = (n) => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/**
 * @param {object} kit
 * @param {{ half: number[][], back: number[][], front: number[][], top: number[][], edge: number[][], open?: [number, number], off?: number, thick?: number, rows?: number, count?: number, long?: number, wide?: number, lift?: number, blend?: number, part?: string, box?: string, dye?: string, bind?: Function }} o
 * half, back, front: outlines by height in points as for a cloak; u runs from the edge on the left of the front view behind the neck to the other one; open: angles in degrees left and right of the front where it ends (0, 0 = closed ring); side: [front, back] degrees and 'L' or 'R' = only a piece on that shoulder;
 * top, edge: [[u, height], …]; off: metres outside of the outlines; thick: how far it bulges (metres); rows, count: tufts; long, wide: of a tuft in points; lift: how far the tips stand off (metres); blend: how much goes along with a raised arm;
 * ruff: { drop, high, axis } = closes the space between the upper edge and the neck with fur: metres it goes down there, metres it bulges, z of the neck;
 * roll: metres the upper edge curls inwards to the neck, so that no board stands behind it; tips: how far down the picture the ends of the tufts look
 */
export function fur(kit, { half, back, front, top, edge, open = [27, 25], off = 0.004, thick = 0.016, rows = 11, count = 84, long = 40, wide = 9, lift = 0.012, blend = 0.55, roll: inwards = 0, tips = 0.985, ruff, side: piece, part = 'fur', box = 'fur', dye = 'fur', bind }) {
  const { D, k, Y, Z, tableY, put, sheet, waist } = kit, H = tableY(half, (v) => v * k, 0.012), B = tableY(back, Z, 0.012), F = tableY(front, Z, 0.012), a0 = piece ? (piece[2] === 'L' ? piece[1] * PI / 180 : -piece[0] * PI / 180) : -open[0] * PI / 180, a1 = piece ? (piece[2] === 'L' ? piece[0] * PI / 180 : -piece[1] * PI / 180) : -2 * PI + open[1] * PI / 180, ring = !open[0] && !open[1];
  const at = (u, v, m = 0) => { const y = Y(lerp(soft(top, u), soft(edge, u), v)), a = lerp(a0, a1, u), s = sin(a), c = cos(a), h = H(y), b = B(y), f = F(y), d = (f - b) / 2, l = hypot(s * d, c * h) || 1, q = off + m; return [sign(s) * abs(s) ** E * h + s * d / l * q, y, (b + f) / 2 + sign(c) * abs(c) ** E * d + c * h / l * q]; };
  const hold = bind ?? ((p) => { const t = smooth(waist - 0.3, waist + 0.2, p[1]), q = blend * smooth(0.11, 0.27, abs(p[0])), s = p[0] > 0 ? 'L' : 'R'; return { chest: (0.45 + 0.55 * t) * (1 - q), spine: 0.55 * (1 - t) * (1 - q), [`clav${s}`]: q * 0.45, [`arm${s}`]: q * 0.55 }; });
  const flat = (u, v) => at(u, v, thick * sin(PI * clamp(0.12 + v * 0.8)) * (ring ? 1 : smooth(0, 0.04, u) * smooth(1, 0.96, u)));
  const body = (u, v) => { if (!inwards || v >= 0.12) return flat(u, v); const w = (1 - v / 0.12) * PI * 0.86, r = inwards * (ring ? 1 : 0.35 + 0.65 * smooth(0, 0.08, u) * smooth(1, 0.92, u)), m = thick * sin(PI * 0.216) * (ring ? 1 : smooth(0, 0.04, u) * smooth(1, 0.96, u)), p = at(u, 0.12, m - r + r * cos(w)); p[1] += r * sin(w); return p; };
  put(part, sheet(96, inwards ? 18 : 12, body, hold, { turn: 0.008, ends: [1, 1, 1, 1], flip: true }), { box: D.boxes[box], dye, kind: 'crest' });
  const m = { p: [], w: [], uv: [], tri: [], n: [] };
  for (let j = 0; j < rows; j++) for (let i = 0; i < count; i++) {
    const n = j * count + i, last = j >= rows - 2, u = clamp((i + 0.5 * (j % 2) + 0.7 * roll(n)) / count, 0.004, 0.996), v = clamp((j + 0.25 + 0.5 * roll(n + 0.3)) / rows * 0.98), high = abs(soft(edge, u) - soft(top, u)) || 1, L = long * (0.7 + 0.6 * roll(n + 0.7)) * (last ? 1.05 : 1), v1 = v + L / high, du = (roll(n + 0.5) - 0.5) * 0.9 / count, up = lift * (0.6 + 0.9 * roll(n + 0.9));
    const a = body(u, v), mid = body(clamp(u + du * 0.5), Math.min(1.02, lerp(v, v1, 0.5))), end = body(clamp(u + du), Math.min(1, v1)), out = unit([mid[0], 0.25 * hypot(mid[0], mid[2]), mid[2] - (B(mid[1]) + F(mid[1])) / 2]), beyond = Math.max(0, v1 - 1) * high * k; end[1] -= beyond * 0.65;
    const way = unit(sub(end, a)), side = unit(cross(way, out)), W = wide * k * (0.75 + 0.5 * roll(n + 0.1)) / 2, c = add(mid, out, up * 0.75), tip = add(end, out, up * 0.55 - beyond * 0.12), o = m.p.length;
    for (const [p, w, q] of [[add(a, out, 0.001), 0.7, v], [c, 1, lerp(v, v1, 0.5)]]) for (const s of [1, -1]) { m.p.push(add(p, side, s * W * w)); m.n.push(unit(add(out, side, s * 0.45))); m.uv.push([clamp(u + s * wide * 0.0006), clamp(q, 0.01, tips)]); m.w.push(hold(a)); }
    m.p.push(tip); m.n.push(out); m.uv.push([clamp(u + du), clamp(v1, 0.01, tips)]); m.w.push(hold(a)); m.tri.push([o, o + 2, o + 1], [o + 1, o + 2, o + 3], [o + 2, o + 4, o + 3]);
  }
  if (ruff) { // from the edge down to the skin of the neck, with tufts that lie over the edge
    const { drop = 0.03, high: bulge = 0.012, axis = -0.02 } = ruff, foot = (p, u) => { const y = p[1] - drop * (1 + 1.4 * Math.max(smooth(0.25, 0, u), smooth(0.75, 1, u))), d = unit([-p[0], 0, axis - p[2]]), o = [p[0], y, p[2]], t = kit.skin(o, d, false); return add(o, d, Math.min(t ?? 0.05, 0.085) + 0.006); };
    const cuts = Array.from({ length: 65 }, (_, i) => { const a = body(i / 64, 0.05); return [a, foot(a, i / 64)]; }), calm = cuts.map(([a], i) => [a, [0, 1, 2].map((q) => (cuts[Math.max(0, i - 1)][1][q] + 2 * cuts[i][1][q] + cuts[Math.min(64, i + 1)][1][q]) / 4)]);
    const over = (u, v) => { const [a, b] = calm[Math.round(clamp(u) * 64)], p = a.map((x, q) => lerp(x, b[q], v)); p[1] += bulge * sin(PI * v) ** 0.8; return p; };
    const lining = sheet(64, 6, (u, v) => over(u, v), hold); if (lining.n.reduce((q, x) => q + x[1], 0) < 0) { lining.tri = lining.tri.map(([a, b, c]) => [a, c, b]); lining.n = lining.n.map((q) => q.map((x) => -x)); }
    lining.uv = lining.uv.map(([u, v]) => [u, 0.04 + 0.2 * v]); put(part, lining, { box: D.boxes[box], dye, kind: 'crest' });
    for (let i = 0; i < 150; i++) {
      const low = i % 2, u = clamp((i + roll(i + 0.2)) / 150, 0.01, 0.99), a = over(u, low ? 0.85 : 0.6), e = over(clamp(u + (roll(i + 0.4) - 0.5) * 0.02), low ? 0.35 : 0.06), side = unit(cross(sub(e, a), [0, 1, 0])), W = wide * k * 0.55, o = m.p.length, mid = a.map((x, q) => (x + e[q]) / 2); const face = unit([-a[0], 0.8 * hypot(a[0], a[2] - axis), axis - a[2]]); a[1] -= 0.002; mid[1] += lift * 0.5; e[1] += lift * 0.25 * roll(i + 0.8);
      for (const [p, w, q] of [[a, 0.7, 0.08], [mid, 1, 0.14]]) for (const s of [1, -1]) { m.p.push(add(p, side, s * W * w)); m.n.push(face); m.uv.push([clamp(u + s * wide * 0.0006), q]); m.w.push(hold(a)); }
      m.p.push(e); m.n.push(face); m.uv.push([u, 0.2]); m.w.push(hold(a)); const c = cross(sub(m.p[o + 2], m.p[o]), sub(m.p[o + 1], m.p[o])), up = c[0] * face[0] + c[1] * face[1] + c[2] * face[2] > 0; for (const [x, y, z] of [[0, 2, 1], [1, 2, 3], [2, 4, 3]]) m.tri.push(up ? [o + x, o + y, o + z] : [o + x, o + z, o + y]);
    }
  }
  put(`${part}Tips`, m, { box: D.boxes[box], dye, kind: 'crest', loose: (p, i) => (i % 5 === 4 ? 0.25 : 0) });
}

/** Fringe along the lower edge of a cloth. at(u, v): its surface, bind: its shares; count, long (points): threads; part: name of the mesh. */
export function fringes({ D, k, put }, at, bind, { count = 90, long = 14, from = 0, to = 1, ends = 0.97, part = 'fringe', box, dye }) {
  const m = { p: [], n: [], w: [], uv: [], tri: [] };
  for (let i = 0; i < count; i++) { const u0 = lerp(from, to, (i + 0.08) / count), u1 = lerp(from, to, (i + 0.92) / count), um = lerp(u0, u1, roll(i)), a = at(u0, ends), b = at(u1, ends), c = at(um, 1), n = unit(cross(sub(b, a), [0, 1, 0])), s = n[0] * a[0] + n[2] * a[2] < 0 ? -1 : 1, o = m.p.length, q = [c[0], c[1] - long * k * (0.6 + 0.6 * roll(i + 0.4)), c[2]]; for (const [p, u, v] of [[a, u0, ends], [b, u1, ends], [q, um, 1]]) { m.p.push(add(p, n, s * 0.0015)); m.n.push(n.map((x) => x * s)); m.uv.push([u, v]); m.w.push(bind(p)); } m.tri.push([o, o + 1, o + 2]); }
  put(part, m, { box: D.boxes[box], dye, kind: 'wool', loose: (p, i) => (i % 3 === 2 ? 0.9 : 0.6) });
}
