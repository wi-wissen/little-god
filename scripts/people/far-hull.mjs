// A closed skin around many thin things (curls, plaits, ropes, soles) for far.mjs: pieces that hang apart cannot be thinned one by one.
const { ceil, floor, max, min, sqrt } = Math, FAR = 1e9;

/** Squared distances to the nearest zero, one direction after the other (Felzenszwalb, Huttenlocher). */
function distances(f, n) {
  const [a, b, c] = n, most = max(a, b, c), v = new Int32Array(most), z = new Float64Array(most + 1), g = new Float64Array(most), line = (count, start, step) => {
    for (let q = 0; q < count; q++) g[q] = f[start + q * step]; let k = 0; v[0] = 0; z[0] = -FAR; z[1] = FAR;
    for (let q = 1; q < count; q++) { let s; do { const r = v[k]; s = (g[q] + q * q - (g[r] + r * r)) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = FAR; }
    for (let q = 0, i = 0; q < count; q++) { while (z[i + 1] < q) i++; f[start + q * step] = (q - v[i]) ** 2 + g[v[i]]; }
  };
  for (let z0 = 0; z0 < c; z0++) for (let y = 0; y < b; y++) line(a, (z0 * b + y) * a, 1);
  for (let z0 = 0; z0 < c; z0++) for (let x = 0; x < a; x++) line(b, z0 * a * b + x, a);
  for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) line(c, y * a + x, a * b);
  return f;
}

/**
 * @param {number[][]} points close together on the surface @param {number} cell metres @param {number} gap metres that are closed: what is narrower than twice this is filled
 * @returns {{ p: number[][], tri: number[][] }} closed, looking outwards
 */
export function hull(points, cell, gap) {
  const lo = [0, 1, 2].map((j) => points.reduce((m, p) => min(m, p[j]), FAR) - gap - 3 * cell), hi = [0, 1, 2].map((j) => points.reduce((m, p) => max(m, p[j]), -FAR) + gap + 3 * cell), n = lo.map((x, j) => ceil((hi[j] - x) / cell) + 1), [a, b] = n, N = n[0] * n[1] * n[2], id = (x, y, z) => (z * b + y) * a + x;
  const f = new Float64Array(N).fill(FAR); for (const p of points) f[id(...p.map((x, j) => Math.round((x - lo[j]) / cell)))] = 0; distances(f, n);
  // What can be reached from outside without coming closer than the gap …
  const r2 = (gap / cell) ** 2, out = new Uint8Array(N), stack = [0]; out[0] = 1; while (stack.length) { const i = stack.pop(), x = i % a, y = floor(i / a) % b, z = floor(i / a / b); for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const X = x + dx, Y = y + dy, Z = z + dz; if (X < 0 || Y < 0 || Z < 0 || X >= n[0] || Y >= n[1] || Z >= n[2]) continue; const j = id(X, Y, Z); if (!out[j] && f[j] > r2) { out[j] = 1; stack.push(j); } } }
  // … and from there as far back towards the things
  const g = distances(Float64Array.from(out, (o) => (o ? 0 : FAR)), n), D = Float64Array.from(g, (x) => sqrt(x) - max(0.6, gap / cell - 0.8)), p = [], at = new Int32Array(N).fill(-1), tri = [];
  for (let z = 0; z < n[2] - 1; z++) for (let y = 0; y < n[1] - 1; y++) for (let x = 0; x < n[0] - 1; x++) {
    let bits = 0, k = 0; const s = [0, 0, 0], d = []; for (let e = 0; e < 8; e++) { const v = D[id(x + (e & 1), y + ((e >> 1) & 1), z + (e >> 2))]; d.push(v); if (v > 0) bits |= 1 << e; } if (!bits || bits === 255) continue;
    for (let e = 0; e < 8; e++) for (const q of [1, 2, 4]) if (!(e & q) && (d[e] > 0) !== (d[e | q] > 0)) { const t = d[e] / (d[e] - d[e | q]); s[0] += (e & 1) + (q === 1 ? t : 0); s[1] += ((e >> 1) & 1) + (q === 2 ? t : 0); s[2] += (e >> 2) + (q === 4 ? t : 0); k++; }
    at[id(x, y, z)] = p.length; p.push([x + s[0] / k, y + s[1] / k, z + s[2] / k].map((v, j) => lo[j] + v * cell));
  }
  const step = [1, a, a * b]; for (let z = 1; z < n[2] - 1; z++) for (let y = 1; y < n[1] - 1; y++) for (let x = 1; x < n[0] - 1; x++) { const i = id(x, y, z); for (let q = 0; q < 3; q++) { const s0 = D[i] > 0, s1 = D[i + step[q]] > 0; if (s0 === s1) continue; const u = step[(q + 1) % 3], v = step[(q + 2) % 3], [k, l, m, o] = [at[i - u - v], at[i - v], at[i], at[i - u]]; if (k < 0 || l < 0 || m < 0 || o < 0) continue; if (s0) tri.push([k, l, m], [k, m, o]); else tri.push([k, m, l], [k, o, m]); } }
  return { p, tri };
}

