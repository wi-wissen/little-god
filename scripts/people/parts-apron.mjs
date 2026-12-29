// Aprons of the craftsmen: a bib that lies on the chest, a skirt open at the back, straps over the shoulders, hanging cloths and pockets.
import { add, caster, clamp, cross, smooth, sub, unit } from './mesh.mjs';
import { curve, table } from './sculpt.mjs';

const { abs, asin, cos, max, min, PI, sign, sin, sqrt } = Math, lerp = (a, b, t) => a + (b - a) * t;

/**
 * All measures in points of the body sheet, thickness and distance (off, thick) in metres. Each piece names its place on the shared picture (box) and its class (dye).
 * @param {object} kit
 * @param {{ bib?: object, lap?: object, straps?: object[], cloths?: object[], buttons?: number[][] }} o
 * bib: from, to, left / right edge by height, front: front edge of the side view by height; lap: from, to, half / back / front like a skirt, edge: x of its open edge in the side view by height;
 * straps: way = [['f' | 't' | 'b', x, y or z], …] over the front, the top (z from the side view) and the back, wide; cloths: line and wide in the front view, hanging before the lap; both: true mirrors a strap
 */
export function apron(kit, { bib, lap, straps = [], cloths = [], buttons = [], kind = 'linen', part = 'lap' }) {
  const { D, k, X, Y, Z, tableY, put, sheet, hung, fall, boneChest, parts, waist, half, back, fore } = kit, boxes = D.boxes;
  const under = (...names) => { const p = [], tri = []; for (const n of names) if (parts[n]) { const at = p.length; p.push(...parts[n].p); tri.push(...parts[n].tri.map((t) => t.map((v) => v + at))); } return caster(p, tri); };
  const trunk = under('bodice', 'blouse', 'tail');
  /** Depth of the lap (or of the hull) at a place in front. */
  const lapAt = lap && { h: tableY(lap.half, (v) => v * k, 0.03), b: tableY(lap.back, Z, 0.03), f: tableY(lap.front, Z, 0.03) }, H = lapAt?.h ?? half, B = lapAt?.b ?? back, F = lapAt?.f ?? fore;
  const zLap = (x, y) => { const s = min(0.985, abs(x) / H(y)) ** (1 / 0.93); return (B(y) + F(y)) / 2 + (1 - s * s) ** 0.465 * (F(y) - B(y)) / 2; };
  const fold = (a, v, n, deep) => deep * smooth(0, 0.6, v) * (0.6 * sin(a * n + 0.8 * sin(v * 3)) + 0.4 * sin(a * n * 1.7 + 2));
  if (lap) {
    const { from, to, edge, folds = 0.006, count = 7, thick = 0.003, box = 'lap', gather = 0.0015 } = lap, y0 = Y(from), y1 = Y(to), E = tableY(edge, Z, 0.03);
    const at = (u, v) => { const y = lerp(y0, y1, v), h = H(y), b = B(y), f = F(y), c = (b + f) / 2, d = (f - b) / 2, q = clamp((E(y) - c) / d, -0.98, 0.98), z0 = sign(q) * abs(q) ** (1 / 0.93), a1 = PI / 2 - asin(z0), a = (u * 2 - 1) * a1, s = sin(a), g = cos(a), l = Math.hypot(s * d, g * h) || 1, m = fold(a, v, count, folds) + gather * sin(a * 40) * Math.exp(-v * 9);
      return [sign(s) * abs(s) ** 0.93 * h + s * d / l * m, y + 0.0025 * sin(a * 4 + 1) * v, c + sign(g) * abs(g) ** 0.93 * d + g * h / l * m]; };
    put(part, sheet(84, 26, at, hung, { turn: thick, ends: [0, 1, 1, 1] }), { box: boxes[box], kind, loose: (p) => fall(p) * (kind === 'leather' ? 0.4 : 0.8), dye: box });
  }
  if (bib) {
    // the bib spans the chest: depths of what lies below, pulled taut
    const { from, to, left, right, front, off = 0.006, thick = 0.003, box = 'bib', bulge = 0 } = bib, L = tableY(left, X), R = tableY(right, X), fz = front && tableY(front, Z), C = 24, N = 24, y0 = Y(from), y1 = Y(to), place = (i, j) => { const y = lerp(y0, y1, j / N); return [lerp(L(y), R(y), i / C), y]; };
    let G = Array.from({ length: N + 1 }, (_, j) => Array.from({ length: C + 1 }, (_, i) => { const [x, y] = place(i, j), d = trunk([x, y, 1], [0, 0, -1], false); return d === null || 1 - d < 0 ? null : 1 - d; }));
    G = G.map((r) => r.map((z, i) => { if (z !== null) return z; for (let q = 1; q <= C; q++) for (const e of [i - q, i + q]) if (r[e] != null) return r[e]; return 0.1; })); const raw = G.map((r) => [...r]);
    for (let t = 0; t < 6; t++) G = G.map((r, j) => r.map((z, i) => { const q = (a, b) => G[clamp(a, 0, N)][clamp(b, 0, C)]; return max(raw[j][i], (q(j - 1, i) + q(j + 1, i) + q(j, i - 1) + q(j, i + 1)) / 4); }));
    if (fz) { const mid = C / 2; G = G.map((r, j) => { const y = lerp(y0, y1, j / N), d = fz(y) - off - r[mid]; return r.map((z, i) => max(raw[j][i], z + d * (1 - abs(i / mid - 1) ** 3))); }); }
    const z = (u, v) => { const a = u * C, b = v * N, i = min(C - 1, a | 0), j = min(N - 1, b | 0); return lerp(lerp(G[j][i], G[j][i + 1], a - i), lerp(G[j + 1][i], G[j + 1][i + 1], a - i), b - j); };
    put(part, sheet(40, 32, (u, v) => { const y = lerp(y0, y1, v), x = lerp(L(y), R(y), u), low = smooth(0.55, 1, v); return [x, y, z(u, v) + off + bulge * Math.exp(-(((v - 0.88) / 0.1) ** 2)) + 0.0025 * low * sin(u * 23 + v * 4) + 0.0015 * sin(v * 9 + u * 5) * smooth(0, 0.3, v)]; }, boneChest, { turn: thick, ends: [1, 0, 1, 1] }), { box: boxes[box], kind, dye: box });
  }
  for (const { way, wide, off = 0.004, thick = 0.003, box = 'strap', both, kind: own = kind, part: into = part, onto = ['bodice', 'blouse', 'tail'], cross: over = 0 } of straps) for (const m of both ? [1, -1] : [1]) {
    const on = under(...onto), pts = way.map(([where, x, y]) => { const q = (where === 'b' ? -(x - D.rear) * k : X(x)) * m; if (where === 't') { const z = Z(y), d = on([q, Y(0), z], [0, -1, 0], false); return { p: [q, Y(0) - (d ?? 0.4), z], n: [0, 1, 0] }; } const s = where === 'b' ? -1 : 1, d = on([q, Y(y), s], [0, 0, -s], false); return { p: [q, Y(y), d === null ? 0 : s * (1 - d)], n: [0, 0, s] }; });
    const c = curve(pts.map((e) => e.p), 8), n = curve(pts.map((e) => e.n), 8).map(unit), N = c.length - 1;
    // what the way cuts off between two measured places is pushed out of the cloth again
    for (let r = 0; r < 3; r++) { c.forEach((p, i) => { const d = on(add(p, n[i], 0.12), n[i].map((x) => -x), false); if (d !== null && d < 0.2) c[i] = add(p, n[i], (0.12 - d) * (d < 0.12 ? 1 : 0.7)); }); for (let i = 1; i < N; i++) c[i] = c[i].map((x, a) => (c[i - 1][a] + 2 * x + c[i + 1][a]) / 4); }
    const W = (t) => (Array.isArray(wide) ? table(wide.map((x, i) => [i / (wide.length - 1), x]), t) : wide) * k / 2;
    const at = (u, v) => { const f = v * N, i = min(N - 1, f | 0), p = c[i].map((x, a) => lerp(x, c[i + 1][a], f - i)), q = unit(n[i].map((x, a) => lerp(x, n[i + 1][a], f - i))), t = unit(sub(c[min(N, i + 1)], c[max(0, i - 1)])), side = unit(cross(q, t)), o = (u * 2 - 1) * W(v), e = add(p, side, o), d = on(add(e, q, 0.06), q.map((x) => -x), false), h = d === null ? 0 : clamp(0.06 - d, -0.012, 0.03); return add(e, q, off + h + (m < 0 ? over * smooth(0.55, 0.75, v) : 0)); };
    const bones = (p) => { const s = p[0] > 0 ? 'L' : 'R', a = smooth(0.06, 0.16, abs(p[0])) * smooth(waist + 0.2, waist + 0.36, p[1]) * 0.35, b = boneChest(p), w = {}; for (const x in b) w[x] = b[x] * (1 - a); w[`clav${s}`] = a; return w; };
    put(into, sheet(6, 44, at, bones, { turn: thick, ends: [1, 1, 1, 1], flip: m < 0 ? false : false }), { box: boxes[`${box}${both ? (m > 0 ? 'L' : 'R') : ''}`], kind: own, dye: box });
  }
  // cloths and pockets on the lap
  cloths.forEach(({ line, wide, off = 0.012, thick = 0.003, box, dye = box, deep = 0.006, puff = 0, waves = 14, loose = 0.7, kind: own = kind, part: into = 'cloths', seed = 0, slant = 0 }) => {
    const l = curve(line, 6), n = l.length - 1, w = (t) => (Array.isArray(wide) ? table(wide.map((x, i) => [i / (wide.length - 1), x]), t) : wide) * k;
    const at = (u, v) => { const f = v * n, i = min(n - 1, f | 0), p = [0, 1].map((a) => lerp(l[i][a], l[i + 1][a], f - i)), x = X(p[0]) + (u - 0.5) * w(v), y = Y(p[1]) + slant * k * (u - 0.5) * v; return [x, y, zLap(x, y) + off + deep * smooth(0, 0.2, v) * (0.7 * sin(u * waves + v * 1.5 + seed) + 0.3 * sin(u * waves * 1.9 - v * 2 + seed)) + puff * sin(PI * clamp(v)) * sqrt(max(0, 1 - (2 * u - 1) ** 2))]; };
    put(into, sheet(24, 24, at, hung, { turn: thick, ends: [1, 1, 1, 1] }), { box: boxes[box], kind: own, loose: (p) => fall(p) * loose, dye });
  });
  const all = under('lap', 'bodice', 'blouse'); for (const [x, y, r = 0.008] of buttons) { const d = all([X(x), Y(y), 1], [0, 0, -1], false); kit.button(part, X(x), Y(y), (d === null ? 0.1 : 1 - d) + 0.0004, r, boneChest); }
}

