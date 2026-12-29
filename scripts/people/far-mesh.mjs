// Small tools of far.mjs beside those of mesh.mjs.
export { cross, dot, sub, unit } from './mesh.mjs';
import { cross, dot, sub } from './mesh.mjs';
export const hypot3 = (a) => Math.hypot(a[0], a[1], a[2]);

/** Nearest point of a triangle: [distance², share of b, share of c] */
export function onTriangle(p, a, b, c) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); let u = 0, v = 0;
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp), cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp), vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
  if (d1 <= 0 && d2 <= 0) { /* a */ } else if (d3 >= 0 && d4 <= d3) u = 1; else if (vc <= 0 && d1 >= 0 && d3 <= 0) u = d1 / (d1 - d3); else if (d6 >= 0 && d5 <= d6) v = 1; else if (vb <= 0 && d2 >= 0 && d6 <= 0) v = d2 / (d2 - d6);
  else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { v = (d4 - d3) / (d4 - d3 + (d5 - d6)); u = 1 - v; } else { const k = 1 / (va + vb + vc); u = vb * k; v = vc * k; }
  const q = [ap[0] - ab[0] * u - ac[0] * v, ap[1] - ab[1] * u - ac[1] * v, ap[2] - ab[2] * u - ac[2] * v]; return [dot(q, q), u, v];
}

/** Values at the points of a light mesh so that its surface comes closest to many samples (conjugate gradients). @param {{ v: number[], k: number[], w: number, c: number[] }[]} S samples: points, shares, weight, values */
export function fit(points, S, tri, size, calm = 0.02) {
  const B = Array.from({ length: size }, () => new Float64Array(points)), D = new Float64Array(points), N = Array.from({ length: points }, () => new Map());
  for (const { v, k, w, c } of S) for (let i = 0; i < 3; i++) { for (let q = 0; q < size; q++) B[q][v[i]] += w * k[i] * c[q]; for (let j = 0; j < 3; j++) N[v[i]].set(v[j], (N[v[i]].get(v[j]) ?? 0) + w * k[i] * k[j]); }
  const mean = S.reduce((n, s) => n + s.w, 0) / points, e = calm * mean; for (const t of tri) for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3]; for (const [x, y] of [[a, b], [b, a]]) { N[x].set(x, (N[x].get(x) ?? 0) + e); N[x].set(y, (N[x].get(y) ?? 0) - e); } }
  N.forEach((m, i) => { D[i] = (m.get(i) ?? 0) + 1e-12; }); const rows = N.map((m) => [[...m.keys()], [...m.values()]]), mul = (x) => Float64Array.from(rows, ([j, v]) => { let s = 0; for (let k = 0; k < j.length; k++) s += v[k] * x[j[k]]; return s; }), dotN = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  return B.map((b) => { const x = b.map((y, i) => y / D[i]), r = mul(x).map((y, i) => b[i] - y); let z = r.map((y, i) => y / D[i]), p = z.slice(), rz = dotN(r, z); for (let n = 0; n < 80 && rz > 1e-18; n++) { const q = mul(p), a = rz / (dotN(p, q) || 1); for (let i = 0; i < x.length; i++) { x[i] += a * p[i]; r[i] -= a * q[i]; } z = r.map((y, i) => y / D[i]); const next = dotN(r, z), k = next / rz; rz = next; p = z.map((y, i) => y + k * p[i]); } return x; });
}

/**
 * Fewer triangles by joining two points where outline and colour lose least. The new point may lie anywhere (thin() in mesh.mjs keeps old ones).
 * @param {{ x: number[][], tri: number[][], tie: number[][] }} m x: place in metres and further values that count as much, tie: [limb, shares…] of a point
 * @param {number} goal triangles @param {{ weigh?: (v: number) => number, edge?: number }} [o] edge: how firmly open edges stay
 * @returns {{ x: number[][], tri: number[][], tie: number[][] }}
 */
export function lessen(m, goal, { weigh = () => 1, edge = 6 } = {}) {
  const D = m.x[0].length, L = (D * (D + 1)) / 2, SIZE = L + D + 1, P = m.x.length, X = m.x.map((x) => Float64Array.from(x)), tie = m.tie.map((t) => t.slice()), tri = m.tri.map((t) => t.slice()), alive = tri.map(() => true), at = Array.from({ length: P }, () => new Set()), Q = Array.from({ length: P }, () => new Float64Array(SIZE)); let count = tri.length;
  const norm = (a) => { let s = 0; for (let i = 0; i < D; i++) s += a[i] * a[i]; return Math.sqrt(s); }, inner = (a, b) => { let s = 0; for (let i = 0; i < D; i++) s += a[i] * b[i]; return s; };
  /** Distance² from the plane through p along the directions e, times w */
  const plane = (q, p, e, w) => { const pe = e.map((d) => inner(p, d)); let c = inner(p, p); for (const v of pe) c -= v * v; for (let i = 0, k = 0; i < D; i++) { for (let j = 0; j <= i; j++, k++) { let a = i === j ? 1 : 0; for (const d of e) a -= d[i] * d[j]; q[k] += w * a; } let b = -p[i]; for (let n = 0; n < e.length; n++) b += pe[n] * e[n][i]; q[L + i] += w * b; } q[SIZE - 1] += w * c; };
  const E = new Map(), scale = m.tri.map((t) => weigh(t[0]));
  tri.forEach((t, i) => {
    const [a, b, c] = t.map((v) => X[v]), e1 = Array.from(b, (x, j) => x - a[j]), l1 = norm(e1) || 1e-12; for (let j = 0; j < D; j++) e1[j] /= l1; const e2 = Array.from(c, (x, j) => x - a[j]), h = inner(e2, e1); for (let j = 0; j < D; j++) e2[j] -= h * e1[j]; const l2 = norm(e2) || 1e-12; for (let j = 0; j < D; j++) e2[j] /= l2;
    const w = (hypot3(cross(sub(b, a), sub(c, a))) / 2) * scale[i]; for (const v of t) { plane(Q[v], a, [e1, e2], w); at[v].add(i); }
    for (let k = 0; k < 3; k++) { const p = t[k], q = t[(k + 1) % 3], key = p < q ? `${p},${q}` : `${q},${p}`; E.set(key, E.has(key) ? null : [p, q, t[(k + 2) % 3], scale[i]]); }
  });
  // Planes that stand on the open edges
  for (const e of E.values()) if (e) { const [a, b, c, k] = e, d = sub(X[b], X[a]), n = cross(d, cross(d, sub(X[c], X[a]))), l = hypot3(n) || 1, u = [n[0] / l, n[1] / l, n[2] / l], o = u[0] * X[a][0] + u[1] * X[a][1] + u[2] * X[a][2], w = edge * k * dot(d, d); for (const v of [a, b]) { const q = Q[v]; for (let i = 0, j = 0; i < 3; i++) { for (let r = 0; r <= i; r++, j++) q[j] += w * u[i] * u[r]; q[L + i] -= w * o * u[i]; } q[SIZE - 1] += w * o * o; } }
  const cost = (q, x) => { let s = q[SIZE - 1]; for (let i = 0, k = 0; i < D; i++) { let r = 2 * q[L + i]; for (let j = 0; j < i; j++, k++) r += 2 * q[k] * x[j]; r += q[k++] * x[i]; s += r * x[i]; } return s; };
  const G = new Float64Array(L), y = new Float64Array(D);
  /** Best place for the sum of two (Cholesky), held a little at the middle */
  const place = (q, a, b) => { const mid = a.map((x, i) => (x + b[i]) / 2); let tr = 0; for (let i = 0, k = 0; i < D; k += i + 2, i++) tr += q[k]; const e = 1e-3 * tr / D + 1e-14; const at = (i, j) => (i * (i + 1)) / 2 + j;
    for (let i = 0; i < D; i++) for (let j = 0; j <= i; j++) { let s = q[at(i, j)] + (i === j ? e : 0); for (let k = 0; k < j; k++) s -= G[at(i, k)] * G[at(j, k)]; if (i === j) { if (s <= 0) return mid; G[at(i, i)] = Math.sqrt(s); } else G[at(i, j)] = s / G[at(j, j)]; }
    for (let i = 0; i < D; i++) { let s = -q[L + i] + e * mid[i]; for (let k = 0; k < i; k++) s -= G[at(i, k)] * y[k]; y[i] = s / G[at(i, i)]; } const x = new Float64Array(D); for (let i = D - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < D; k++) s -= G[at(k, i)] * x[k]; x[i] = s / G[at(i, i)]; }
    return Math.hypot(x[0] - mid[0], x[1] - mid[1], x[2] - mid[2]) > 1.2 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) + 1e-4 ? mid : x; };
  const heap = [], stamp = new Int32Array(P), up = (e) => { heap.push(e); let i = heap.length - 1; while (i) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; for (let i = 0; ;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
  const near = (u) => { const s = new Set(); for (const i of at[u]) for (const v of tri[i]) if (v !== u) s.add(v); return s; };
  const offer = (u, v, more = 1) => { const q = new Float64Array(SIZE); for (let i = 0; i < SIZE; i++) q[i] = Q[u][i] + Q[v][i]; const x = place(q, X[u], X[v]), l = Math.hypot(X[u][0] - X[v][0], X[u][1] - X[v][1], X[u][2] - X[v][2]), a = tie[u], b = tie[v], differ = a[0] !== b[0] ? 1 : Math.hypot(...a.slice(1).map((s, i) => s - b[i + 1])); up([(Math.max(0, cost(q, x)) + 1e-10 * l + 0.0004 * l * l * differ * differ) * more, u, v, stamp[u], stamp[v], x, more]); };
  for (let u = 0; u < P; u++) for (const v of near(u)) if (u < v) offer(u, v);
  while (count > goal && heap.length) {
    const [, u, v, su, sv, x, more] = pop(); if (su !== stamp[u] || sv !== stamp[v] || !at[u].size || !at[v].size) continue; const both = [...at[u]].filter((i) => tri[i].includes(v)); if (!both.length) continue;
    const nu = near(u), nv = near(v); let common = 0; for (const k of nu) if (nv.has(k)) common++; let bad = common > both.length ? 3 : 0;
    for (const w of [u, v]) for (const i of at[w]) if (!both.includes(i)) { const a = tri[i].map((k) => X[k]), b = tri[i].map((k) => (k === w ? x : X[k])), n0 = cross(sub(a[1], a[0]), sub(a[2], a[0])), n1 = cross(sub(b[1], b[0]), sub(b[2], b[0])); if (dot(n0, n1) < 0.25 * hypot3(n0) * hypot3(n1)) bad += 1; }
    if (bad) { if (more < 1e6) offer(u, v, more * 8 * (1 + bad)); else if (common <= both.length) continue; if (more < 1e6 || common > both.length) continue; }
    const pu = X[u], pv = X[v], d = sub(pv, pu), k = Math.min(1, Math.max(0, dot(sub(x, pu), d) / (dot(d, d) || 1))); tie[u] = tie[u][0] === tie[v][0] ? tie[u].map((a, i) => (i ? a + (tie[v][i] - a) * k : a)) : k > 0.5 ? tie[v] : tie[u];
    for (const i of both) { alive[i] = false; count--; for (const w of tri[i]) at[w].delete(i); } for (const i of at[v]) { tri[i] = tri[i].map((w) => (w === v ? u : w)); at[u].add(i); } at[v].clear(); X[u] = x; for (let i = 0; i < SIZE; i++) Q[u][i] += Q[v][i]; stamp[u]++; stamp[v]++; for (const w of near(u)) offer(u, w);
  }
  const id = new Map(), keep = [], left = tri.filter((_, i) => alive[i]).map((t) => t.map((v) => { if (!id.has(v)) { id.set(v, keep.length); keep.push(v); } return id.get(v); }));
  return { x: keep.map((v) => Array.from(X[v])), tie: keep.map((v) => tie[v]), tri: left, old: keep };
}
