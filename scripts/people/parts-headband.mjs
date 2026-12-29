// Ornamented band standing over the hair between two drawn edges, round medals with rays, and coils of hair raised out of the painted volume.
import { add, caster, clamp, cross, sub, unit } from './mesh.mjs';
import { shell } from './parts-plate.mjs';
import { updo } from './updo.mjs';

const { abs, acos, atan2, cos, floor, hypot, max, min, PI, sign, sin, sqrt } = Math, lerp = (a, b, t) => a + (b - a) * t, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], bind = () => ({ head: 1 });
const GOLD = (D) => ({ box: D.boxes.metal, dye: 'metal', kind: 'metal' });

/**
 * Band with two rolled rims and a pair of leaves at every step.
 * @param {object} kit @param {{ inner: number[][], outer: number[][], middle: number[], leaves?: number, cols?: number, field?: string }} o inner, outer: the edges from the crown to her left end [x, y, z] in metres, with the same number of points; middle: of the head; skirt: share of the way to the middle that a hidden strip closes; field: class of the ground between the rims; leafPart: part of the leaves, so that the far level can leave them out
 */
export function headband(kit, { inner, outer, middle, leaves = 10, cols = 40, skirt = 0.3, field = 'leather', leafPart = 'helmet' }) {
  const { put, D } = kit, on = (l, s) => { const x = clamp(abs(s)) * (l.length - 1), i = min(l.length - 2, floor(x)), g = (n) => l[abs(min(l.length - 1, n))].map((q, c) => (n < 0 && !c ? -q : q)), t = x - i, [a, b, e, f] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; const p = [0, 1, 2].map((c) => 0.5 * (2 * b[c] + (e[c] - a[c]) * t + (2 * a[c] - 5 * b[c] + 4 * e[c] - f[c]) * t * t + (3 * b[c] - a[c] - 3 * e[c] + f[c]) * t ** 3)); return [p[0] * (s < 0 ? -1 : 1), p[1], p[2]]; };
  const frame = (s) => { const I = on(inner, s), O = on(outer, s), T = unit(sub(on(outer, min(1, s + 0.04)), on(outer, max(-1, s - 0.04)))), e = unit(sub(O, I)); let f = unit(cross(T, e)); if (dot(f, sub(I, middle)) < 0) f = f.map((x) => -x); return { I, O, T, e, f }; }, at = (s, t, h) => { const { I, O, f } = frame(s); return add(I.map((x, c) => lerp(x, O[c], t)), f, h); };
  const ring = [[0, -0.002], [-0.03, 0.002], [0.03, 0.0048], [0.1, 0.0045], [0.15, 0.0012], [0.85, 0.0012], [0.9, 0.0045], [0.97, 0.0048], [1.03, 0.002], [1, -0.002], [0, -0.002]];
  put('helmet', shell(kit, cols, ring.length - 1, (u, v) => at(u * 2 - 1, ...ring[Math.round(v * (ring.length - 1))]), bind, { centre: middle }), GOLD(D));
  put('helmet', shell(kit, cols, 1, (u, v) => at(u * 1.98 - 0.99, lerp(0.14, 0.86, v), 0.0016), bind, { centre: middle }), { box: D.boxes[field], dye: field, kind: 'metal' });
  put('helmet', shell(kit, cols, 1, (u, v) => { const p = at(u * 2 - 1, 0.02, -0.001); return add(p, sub(middle, p), v * skirt); }, bind, { centre: middle }), { box: D.boxes[field], dye: field, kind: 'metal' }); // closes the gap to the hair
  const m = { p: [], n: [], w: [], uv: [], tri: [] };
  for (const q of [1, -1]) for (let i = 0; i < leaves; i++) for (const r of [1, -1]) {
    const s = 0.13 + 0.83 * (i + (r > 0 ? 0 : 0.4)) / leaves, l = 0.075, o = m.p.length, pt = (a, t, h) => at(q * (s - a * l), 0.5 + r * t, h);
    for (const [a, t, h] of [[0, 0.02, 0.002], [0.62, 0.1, 0.002], [0.5, 0.17, 0.0045], [0.38, 0.25, 0.002], [1, 0.27, 0.0028]]) { m.p.push(pt(a, t, h)); m.n.push(frame(q * s).f); m.w.push({ head: 1 }); m.uv.push([0.5, 0.5]); }
    m.tri.push(...[[0, 1, 2], [0, 2, 3], [1, 4, 2], [2, 4, 3]].map((t) => t.map((v) => v + o)).map((t) => { const [A, B, C] = t.map((v) => m.p[v]); return dot(cross(sub(B, A), sub(C, A)), m.n[t[0]]) > 0 ? t : [t[0], t[2], t[1]]; }));
  }
  put(leafPart, m, GOLD(D));
}

/** Medal with a rim, rays and a boss. c: middle, n: where it faces, r: [half width, half height] in metres; both: seen from behind as well. */
export function medal(kit, { c, n, r: [rx, ry], up = [0, 1, 0], both, cols = 20, part = 'metal' }) {
  const { put, D } = kit, prof = [[1, -0.1], [1, 0.12], [0.86, 0.14], [0.78, 0.02], [0.3, 0.06], [0.26, 0.2], [0.02, 0.24]];
  for (const g of both ? [1, -1] : [1]) { const N = unit(n).map((x) => x * g), x = unit(cross(up, N)), y = cross(N, x); put(part, shell(kit, cols, prof.length - 1, (u, v) => { const i = Math.round(v * (prof.length - 1)), a = u * 2 * PI, [d, h] = prof[i], ray = (i === 3 || i === 4) && Math.round(u * cols) % 2 ? 0.17 : 0; return add(add(add(c, x, cos(a) * d * rx), y, sin(a) * d * ry), N, (h + ray) * rx); }, bind, { centre: add(c, N, -0.02) }), GOLD(D)); }
}

/**
 * Coils of hair as domes over the painted volume; they keep the picture of the place where they lie, so the painted strands run over them.
 * list: [side, a, b, half width, half height, height in metres], the places as in parts-blossoms.mjs, 'left' stands for both sides, 'back' with a ≠ 0 too
 */
export function coils(kit, { list, part = 'tress', cols = 16, rows = 5 }) {
  const { put, spec, name } = kit, S = spec.sheet, H = S.hair, mane = updo(H, name, [0, 0, 0]); if (!mane) return; // first round: no hair yet
  const ray = caster(mane.p, mane.tri), k = S.views.front.k, A = unit(H.back), E1 = [1, 0, 0], E2 = cross(A, E1);
  const uv = (p) => { const d = unit(sub(p, H.middle)), t = acos(clamp(dot(d, A), -1, 1)), a = atan2(dot(d, E2), dot(d, E1)), r = t / H.wide; return [0.5 + 0.5 * cos(a) * r, 0.5 + 0.5 * sin(a) * r]; };
  for (const [side, a, b, rx, ry, h] of list) for (const q of side === 'back' && !a ? [1] : [1, -1]) {
    const d = side === 'back' ? [0, 0, -1] : [q, 0, 0], flat = side === 'back' ? [q * S.X(a), S.F(b), 0] : [0, S.Y(b), S.Z(a)], t = ray(add(flat, d, 0.4), d.map((x) => -x), false); if (t === null) continue;
    const c = add(flat, d, 0.4 - t), n = unit(add(unit(sub(c, H.middle)), d, 0.6)), x = unit(cross([0, 1, 0], n)), y = cross(n, x);
    const m = shell(kit, cols, rows, (u, v) => { const g = u * 2 * PI, r = 1 - v * 0.98; return add(add(add(c, x, cos(g) * r * rx * k), y, sin(g) * r * ry * k), n, h * sqrt(max(0, 1 - r * r)) - 0.007 * r ** 2 * (hypot(rx, ry) / 60)); }, bind, { centre: add(c, n, -0.05) });
    m.uv = m.p.map(uv); put(part, m, { box: [2048, 0, 2048, 2048], dye: 'locksF', kind: 'crest' });
  }
}
