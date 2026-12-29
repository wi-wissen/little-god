// Small vectors, matrices of 9 numbers (rows), pictures without a browser.
export const { abs, min, max, sqrt, sin, cos, exp, hypot, PI, floor, round, ceil } = Math;
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => hypot(a[0], a[1], a[2]), unit = (a) => mul(a, 1 / (len(a) || 1));
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
export const flip = (a) => [-a[0], a[1], a[2]];
export const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const turn = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
export const back = (M, v) => [M[0] * v[0] + M[3] * v[1] + M[6] * v[2], M[1] * v[0] + M[4] * v[1] + M[7] * v[2], M[2] * v[0] + M[5] * v[1] + M[8] * v[2]];
export const flipped = (M) => [M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]];
export const times = (A, B) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]); return o; };
export const rotX = (a) => [1, 0, 0, 0, cos(a), -sin(a), 0, sin(a), cos(a)], rotY = (a) => [cos(a), 0, sin(a), 0, 1, 0, -sin(a), 0, cos(a)], rotZ = (a) => [cos(a), -sin(a), 0, sin(a), cos(a), 0, 0, 0, 1];
/** Shortest turn that takes direction a to b */
export function between(a, b) { a = unit(a); b = unit(b); const v = cross(a, b), c = dot(a, b); if (c < -0.9999) return rotX(PI); const k = 1 / (1 + c), [x, y, z] = v; return [c + x * x * k, x * y * k - z, x * z * k + y, y * x * k + z, c + y * y * k, y * z * k - x, z * x * k - y, z * y * k + x, c + z * z * k]; }
export const random = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** Distance to the edge of a mask in pixels: negative inside. @param {(i: number) => boolean} on */
export function edgeDistance(w, h, on) {
  const INF = 1e9, run = (want) => { const D = new Float32Array(w * h); for (let i = 0; i < w * h; i++) D[i] = on(i) === want ? 0 : INF; const line = (n, at, step) => { const f = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1); let k = 0; for (let i = 0; i < n; i++) f[i] = D[at + i * step]; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; D[at + q * step] = (q - r) * (q - r) + f[r]; } }; for (let x = 0; x < w; x++) line(h, x, w); for (let y = 0; y < h; y++) line(w, y * w, 1); return D; };
  const a = run(true), b = run(false), o = new Float32Array(w * h); for (let i = 0; i < o.length; i++) o[i] = sqrt(a[i]) - sqrt(b[i]); return o;
}

/**
 * Draws triangles into a depth buffer. P: [x, y, depth] per point in pixels, nearer = larger depth.
 * @returns {{ z: Float32Array, id: Int32Array, u: Float32Array, v: Float32Array }} depth, triangle and its shares per pixel
 */
export function raster(w, h, P, tri, count = tri.length / 3, uv = true) {
  const z = new Float32Array(w * h).fill(-1e9), id = new Int32Array(w * h).fill(-1), U = uv && new Float32Array(w * h), V = uv && new Float32Array(w * h);
  for (let t = 0; t < count; t++) {
    const a = tri[t * 3] * 3, b = tri[t * 3 + 1] * 3, c = tri[t * 3 + 2] * 3, ax = P[a], ay = P[a + 1], bx = P[b] - ax, by = P[b + 1] - ay, cx = P[c] - ax, cy = P[c + 1] - ay, D = bx * cy - by * cx; if (abs(D) < 1e-9) continue;
    const x0 = max(0, ceil(min(ax, P[b], P[c]) - 0.5)), x1 = min(w - 1, floor(max(ax, P[b], P[c]) - 0.5)), y0 = max(0, ceil(min(ay, P[b + 1], P[c + 1]) - 0.5)), y1 = min(h - 1, floor(max(ay, P[b + 1], P[c + 1]) - 0.5));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + 0.5 - ax, py = y + 0.5 - ay, u = (px * cy - py * cx) / D, v = (bx * py - by * px) / D; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const d = P[a + 2] * (1 - u - v) + P[b + 2] * u + P[c + 2] * v, i = y * w + x; if (d > z[i]) { z[i] = d; id[i] = t; if (uv) { U[i] = u; V[i] = v; } } }
  }
  return { z, id, u: U, v: V };
}
