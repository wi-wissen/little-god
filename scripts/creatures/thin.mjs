// Fewer triangles for all three shapes at once. Points are only left out, never moved: all levels share the same points.
import { abs, hypot, max, min } from './math.mjs';

/**
 * @param {{ shapes: Float64Array[], tri: Uint32Array, corner?: Int32Array, uvOf?: Map<number, number>[] }} m corner: chart of every triangle; uvOf: per point the charts it belongs to
 * @param {number[]} goals numbers of triangles, falling @param {(i: number) => number} care how fine a point has to stay @param {number} even evenness of the triangles
 * @returns {{ tri: Uint32Array, chart?: Int32Array }[]} one list of triangles per goal
 */
export function thin(m, goals, care, even = 0.03) {
  const { shapes, tri } = m, n = shapes[0].length / 3, T = Uint32Array.from(tri), nt = T.length / 3, alive = new Uint8Array(nt).fill(1), at = Array.from({ length: n }, () => []), Q = shapes.map(() => new Float64Array(n * 10)), C = Float32Array.from({ length: n }, (_, i) => care(i)), ver = new Uint32Array(n), dead = new Uint8Array(n); let count = nt;
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) at[T[t * 3 + k]].push(t);
  const plane = (p, a, b, c) => { const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = hypot(x, y, z) || 1; return [x / l, y / l, z / l, l / 2]; };
  const put = (q, i, a, b, c, d, w) => { const o = i * 10; q[o] += a * a * w; q[o + 1] += a * b * w; q[o + 2] += a * c * w; q[o + 3] += a * d * w; q[o + 4] += b * b * w; q[o + 5] += b * c * w; q[o + 6] += b * d * w; q[o + 7] += c * c * w; q[o + 8] += c * d * w; q[o + 9] += d * d * w; };
  const edges = new Map(), key = (a, b) => (a < b ? a * n + b : b * n + a); for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const e = key(T[t * 3 + k], T[t * 3 + (k + 1) % 3]); edges.set(e, (edges.get(e) ?? 0) + 1); }
  shapes.forEach((p, s) => { for (let t = 0; t < nt; t++) { const [a, b, c] = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], [x, y, z, w] = plane(p, a, b, c), d = -(x * p[a * 3] + y * p[a * 3 + 1] + z * p[a * 3 + 2]); for (const i of [a, b, c]) put(Q[s], i, x, y, z, d, w); for (let k = 0; k < 3; k++) { const i = T[t * 3 + k], j = T[t * 3 + (k + 1) % 3]; if (edges.get(key(i, j)) !== 1) continue; const ex = p[j * 3] - p[i * 3], ey = p[j * 3 + 1] - p[i * 3 + 1], ez = p[j * 3 + 2] - p[i * 3 + 2], nx = ey * z - ez * y, ny = ez * x - ex * z, nz = ex * y - ey * x, l = hypot(nx, ny, nz) || 1, dd = -(nx * p[i * 3] + ny * p[i * 3 + 1] + nz * p[i * 3 + 2]) / l; for (const q of [i, j]) put(Q[s], q, nx / l, ny / l, nz / l, dd, 40); } } });
  const err = (q, i, x, y, z) => { const o = i * 10; return q[o] * x * x + 2 * q[o + 1] * x * y + 2 * q[o + 2] * x * z + 2 * q[o + 3] * x + q[o + 4] * y * y + 2 * q[o + 5] * y * z + 2 * q[o + 6] * y + q[o + 7] * z * z + 2 * q[o + 8] * z + q[o + 9]; };
  const charts = (i) => m.uvOf?.[i];
  const cost = (a, b) => { let e = 0, l = 0; shapes.forEach((p, s) => { const x = p[b * 3], y = p[b * 3 + 1], z = p[b * 3 + 2]; e += max(0, err(Q[s], a, x, y, z)); l += (x - p[a * 3]) ** 2 + (y - p[a * 3 + 1]) ** 2 + (z - p[a * 3 + 2]) ** 2; }); return (e + even * l * l * 0.1) * C[a] * max(1, C[b] * 0.5); };
  // a heap of [cost, from, to, stamps]
  const H = []; const up = (e) => { let i = H.length; H.push(e); while (i) { const p = (i - 1) >> 1; if (H[p][0] <= e[0]) break; H[i] = H[p]; i = p; } H[i] = e; }, pop = () => { const o = H[0], e = H.pop(); if (H.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= e[0]) break; H[i] = H[c]; i = c; } H[i] = e; } return o; };
  const push = (a, b) => up([cost(a, b), a, b, ver[a], ver[b]]); for (const e of edges.keys()) { const a = Math.floor(e / n), b = e % n; push(a, b); push(b, a); }
  const ring = (a) => { const s = new Set(); for (const t of at[a]) if (alive[t]) for (let k = 0; k < 3; k++) if (T[t * 3 + k] !== a) s.add(T[t * 3 + k]); return s; }, out = [];
  for (const goal of goals) {
    while (count > goal && H.length) {
      const [, a, b, va, vb] = pop(); if (dead[a] || dead[b] || ver[a] !== va || ver[b] !== vb) continue;
      const list = at[a].filter((t) => alive[t]), ra = ring(a), rb = ring(b); let common = 0; for (const x of ra) if (rb.has(x)) common++; const both = list.filter((t) => T[t * 3] === b || T[t * 3 + 1] === b || T[t * 3 + 2] === b); if (common !== both.length) continue;
      if (ra.size > list.length && (both.length === 2 || rb.size <= at[b].filter((t) => alive[t]).length)) continue; // an open edge stays an open edge
      let bad = false; if (m.chart) { const cb = charts(b); for (const t of list) if (!cb.has(m.chart[t])) { bad = true; break; } } if (bad) continue;
      for (const p of shapes) { for (const t of list) { if (both.includes(t)) continue; const o = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], q = o.map((i) => (i === a ? b : i)), u = plane(p, ...o), v = plane(p, ...q); if (u[0] * v[0] + u[1] * v[1] + u[2] * v[2] < 0.25 || v[3] < 1e-4) { bad = true; break; } } if (bad) break; } if (bad) continue;
      for (const t of list) { if (both.includes(t)) { alive[t] = 0; count--; } else { for (let k = 0; k < 3; k++) if (T[t * 3 + k] === a) T[t * 3 + k] = b; at[b].push(t); } }
      for (const q of Q) for (let k = 0; k < 10; k++) q[b * 10 + k] += q[a * 10 + k]; dead[a] = 1; ver[b]++; at[b] = at[b].filter((t) => alive[t]); C[b] = max(C[b], C[a] * 0.9); for (const c of ring(b)) { push(b, c); push(c, b); }
    }
    const keep = []; for (let t = 0; t < nt; t++) if (alive[t]) keep.push(t); out.push({ tri: Uint32Array.from(keep.flatMap((t) => [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]])), chart: m.chart && Int32Array.from(keep, (t) => m.chart[t]) });
  } return out;
}
export { abs, min };
