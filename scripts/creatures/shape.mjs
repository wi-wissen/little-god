// From blobs to one mesh with three shapes: rest skeleton, soft union, meshing, transfer to the other ages, fit to the drawn outlines.
import { BONES, NEXT, PARENT, REST } from '../../src/render/models/creature/hero/skeleton.js';
import { abs, add, back, between, ceil, clamp, cos, cross, dot, exp, flip, floor, hypot, ID, len, lerp, max, min, mul, raster, rotX, round, sin, smooth, sqrt, sub, times, turn, unit } from './math.mjs';

/** All shapes of a species: the ages, then the same ages wicked, if they have a shape of their own */
export const every = (S) => [...S.ages, ...(S.wicked ?? [])];
const base = (n) => n.replace(/[LR]$/, ''), right = (n) => n !== 'jaw' && /R$/.test(n);
/** Joint in the drawn pose; the right side mirrors the left, `far` moves the limb behind (left) in the side view. */
export function drawnJoints(A, far = true) {
  const D = {}, lose = {};
  for (const n of BONES) { const s = /[LR]$/.test(n) ? n.slice(-1) : '', p = A.J[s ? `${base(n)}L` : n]; if (!p) { lose[n] = 1; D[n] = D[PARENT[n]] ?? [0, 0, 0]; continue; } D[n] = s === 'R' ? flip(p) : [...p]; }
  for (const s of 'LR') for (const t of ['fingTip', 'toeTip']) { const p = A.J[`${t}L`]; D[t + s] = s === 'R' ? flip(p) : [...p]; }
  D.tailTip = A.J.tailTip ?? D.tail5;
  if (far && A.far) for (const [root, d] of Object.entries(A.far)) for (const n of Object.keys(D)) { let q = n.replace('Tip', ''); while (q && q !== root) q = PARENT[q]; if (q === root) D[n] = add(D[n], d); }
  return D;
}
const next = (n) => { const b = base(n), s = n.slice(b.length), m = NEXT[n] ?? NEXT[b]; return m ? (/^(tail|spine|chest|neck|head)/.test(m) ? m : m + s) : null; };
const restDir = (n) => { const d = REST[n] ?? REST[base(n)]; return right(n) ? flip(d) : d; };

/** Rest joints and the turns from rest to the drawn pose. @returns {{ rest: Record<string, number[]>, R: Record<string, number[]>, D: Record<string, number[]> }} */
export function skeleton(A, far = false, shut = false) {
  const D = drawnJoints(A, far), R = {}, rest = {};
  for (const n of BONES) {
    const m = next(n), p = PARENT[n]; if (n === 'head' || /^ear/.test(n)) R[n] = ID; else if (n === 'jaw') R[n] = rotX(-(A.lip?.open ?? 0) - (shut && A.lip ? 0.03 : 0)); else { const d = sub(D[m], D[n]); R[n] = len(d) < 1e-6 ? ID : between(restDir(n), d); }
    rest[n] = p ? add(rest[p], back(R[p], sub(D[n], D[p]))) : [...D[n]];
  }
  return { rest, R, D };
}

/** Blobs moved from the drawn into the rest pose, ready to be measured quickly. */
function settle(A, list, S) {
  return list.map((b) => {
    const R = S.R[b.bone], to = (p) => add(S.rest[b.bone], back(R, sub(p, S.D[b.bone]))), B = b.b ?? b.a, t = sub(B, b.a), L = len(t); let F = b.turn ?? ID;
    if (L > 1e-6 && !b.turn) { const y = unit(t), z = unit(cross([1, 0, 0], y)), x = cross(y, z); F = [x[0], z[0], y[0], x[1], z[1], y[1], x[2], z[2], y[2]]; } // columns: across, front-back, along
    const Q = times([R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]], F), s = b.s ?? [1, 1, 1], sb = b.sb ?? s;
    const a = to(b.a), e = to(B), d = sub(e, a); return { ...b, a, d, dd: dot(d, d), Q, s, sb, rb: b.rb ?? b.ra, k: b.k ?? 10, low: Math.min(...s, ...sb), reach: max(b.ra, b.rb ?? b.ra) * max(...s, ...sb) };
  });
}
/** distance to one blob; where: receives share along and place in its frame */
function near(b, x, y, z, where) {
  const px = x - b.a[0], py = y - b.a[1], pz = z - b.a[2], t = b.dd > 1e-9 ? clamp((px * b.d[0] + py * b.d[1] + pz * b.d[2]) / b.dd) : 0, qx = px - b.d[0] * t, qy = py - b.d[1] * t, qz = pz - b.d[2] * t, Q = b.Q, r = b.ra + (b.rb - b.ra) * t;
  const s0 = b.s[0] + (b.sb[0] - b.s[0]) * t, s1 = b.s[1] + (b.sb[1] - b.s[1]) * t, s2 = b.s[2] + (b.sb[2] - b.s[2]) * t, u = (Q[0] * qx + Q[3] * qy + Q[6] * qz) / s0, v = (Q[1] * qx + Q[4] * qy + Q[7] * qz) / s1, w = (Q[2] * qx + Q[5] * qy + Q[8] * qz) / s2, l = sqrt(u * u + v * v + w * w);
  if (where) { where[0] = t; where[1] = u / r; where[2] = v / r; where[3] = w / r; }
  // first-order distance: works for flat ellipsoids as well
  const gu = u / s0, gv = v / s1, gw = w / s2, g = sqrt(gu * gu + gv * gv + gw * gw); return l > 1e-6 ? (l - r) * l / g : -r * b.low;
}
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; }, smax = (a, b, k) => -smin(-a, -b, k);

/** Soft body of one age at rest. */
export function body(A, list) {
  const S = skeleton(A), B = settle(A, list, S), add1 = B.filter((b) => !b.cut), cuts = B.filter((b) => b.cut), lip = A.lip && { ...A.lip }, jr = S.rest.jaw, dj = S.D.jaw, rh = S.rest.head, dh = S.D.head, Rj = S.R.jaw;
  /** height of the line of the lips (drawn pose) */
  const line = (x) => lip.y + (lip.corner[1] - lip.y) * min(1.15, (abs(x) / lip.corner[0]) ** 2.2) + (lip.arch ?? 0.03) * lip.corner[0] * exp(-((x / (lip.corner[0] * 0.2)) ** 2));
  /** lip.taper: from this share of the way to its corner the mouth opens less and less and ends in a point, else it is cut off there. gap: how far it is open; returns what stays skin above and below */
  const spare = (hx, gap) => (lip.taper ? max(0, gap) * 0.5 * smooth(lip.taper, 1, abs(hx) / lip.corner[0]) : 0);
  /** @returns [above the line in the frame of the skull, below it in the frame of the jaw, place of the skull, skin left over towards the corners] */
  const mouth = (x, y, z) => { const hx = x - rh[0] + dh[0], hy = y - rh[1] + dh[1], hz = z - rh[2] + dh[2], q = turn(Rj, [x - jr[0], y - jr[1], z - jr[2]]); return [hy - line(hx), line(q[0]) - (q[1] + dj[1]), hz, spare(hx, line(hx) - hy + q[1] + dj[1] - line(q[0]))]; };
  const f = (x, y, z, only) => {
    let d = 1e9, c = 1e9, chain = '', k = 0; for (const b of only ?? add1) { const e = near(b, x, y, z); if (b.chain && b.chain === chain) { c = smin(c, e, 2.5); continue; } if (c < 1e8) d = d > 1e8 ? c : smin(d, c, k); c = e; chain = b.chain; k = b.k; } if (c < 1e8) d = d > 1e8 ? c : smin(d, c, k);
    for (const c of cuts) { const e = near(c, x, y, z); if (e < c.k * 2 + 12) d = smax(d, -e, c.k); }
    if (lip && d < 20) { const [u, v, hz, m] = mouth(x, y, z), g = smax(smax(max(u, v) + m, abs(x) - lip.corner[0] * 1.02, 3), lip.back - hz, 6); d = smax(d, -g, 2); } return d;
  };
  const grad = (p, only, h = 0.6) => [f(p[0] + h, p[1], p[2], only) - f(p[0] - h, p[1], p[2], only), f(p[0], p[1] + h, p[2], only) - f(p[0], p[1] - h, p[2], only), f(p[0], p[1], p[2] + h, only) - f(p[0], p[1], p[2] - h, only)].map((q) => q / (2 * h));
  return { S, B, add1, f, grad, mouth, line, lip, A };
}

/** Soft union of blobs where they are (no skeleton): distance and direction outwards. */
export function volume(list) { const S = { R: new Proxy({}, { get: () => ID }), rest: new Proxy({}, { get: () => [0, 0, 0] }), D: new Proxy({}, { get: () => [0, 0, 0] }) }, B = settle(null, list, S), f = (p) => { let d = 1e9; for (const b of B) { const e = near(b, p[0], p[1], p[2]); d = d > 1e8 ? e : smin(d, e, b.k); } return d; }; return { B, f, out: (p) => unit([0, 1, 2].map((k) => { const a = [...p], b = [...p]; a[k] += 0.8; b[k] -= 0.8; return f(a) - f(b); })), each: (p) => B.map((b) => near(b, p[0], p[1], p[2])) }; }

/** Meshes the body with cells of `cell` pixels, mirror-symmetric. finer: [names of blobs, their cell], for toes and ears of a species. @returns {{ p: Float64Array, tri: Uint32Array, twin: Int32Array }} */
export function mesh(Y, cell, fine = cell, finer = []) {
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const b of Y.add1) for (const e of [b.a, add(b.a, b.d)]) for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], e[i] - b.reach - 8); hi[i] = max(hi[i], e[i] + b.reach + 8); }
  const face = [1e9, -1e9, 1e9, -1e9, 0]; for (const b of Y.add1) if (/^(chin|pad|nose|jowl|orb)/.test(b.n)) for (const e of [b.a, add(b.a, b.d)]) { face[0] = min(face[0], e[1] - b.reach); face[1] = max(face[1], e[1] + b.reach); face[2] = min(face[2], e[2] - b.reach * 0.3); face[3] = max(face[3], e[2] + b.reach); face[4] = max(face[4], abs(e[0]) + b.reach); }
  // narrow planes where the face is, wide ones elsewhere
  const more = finer.map(([name, c]) => { const l = Y.add1.filter((b) => name.test(b.n) && b.a[0] >= 0).flatMap((b) => [[b.a, b.reach], [add(b.a, b.d), b.reach]]); return { c, r: [0, 1, 2].map((k) => [min(...l.map(([p, q]) => p[k] - q)), max(...l.map(([p, q]) => p[k] + q))]) }; });
  const planes = (from, to, a, b, k) => { const o = [from]; while (o.at(-1) < to) { const x = o.at(-1), far = max(a - x, x - b, 0); o.push(x + min(cell, fine + far * 0.12, ...more.map((m) => m.c + max(m.r[k][0] - x, x - m.r[k][1], 0) * 0.12))); } return Float64Array.from(o); }, Px = (() => { const h = planes(0, max(-lo[0], hi[0]), 0, face[4], 0); return Float64Array.from([...[...h.slice(1)].reverse().map((x) => -x), ...h]); })(), Py = planes(lo[1], hi[1], face[0], face[1], 1), Pz = planes(lo[2], hi[2], face[2], face[3], 2);
  const nx = Px.length, ny = Py.length, nz = Pz.length, D = new Float32Array(nx * ny * nz).fill(1e3), at = (i, j, k) => (k * ny + j) * nx + i, X = (i) => Px[min(i, nx - 1)], Yy = (j) => Py[min(j, ny - 1)], Z = (k) => Pz[min(k, nz - 1)], S = 8, R = S * cell * 0.87 + 12;
  for (let k0 = 0; k0 < nz; k0 += S) for (let j0 = 0; j0 < ny; j0 += S) for (let i0 = 0; i0 < nx; i0 += S) {
    const cx = (X(i0) + X(i0 + S)) / 2, cy = (Yy(j0) + Yy(j0 + S)) / 2, cz = (Z(k0) + Z(k0 + S)) / 2, some = Y.add1.filter((b) => near(b, cx, cy, cz) * 0.8 < R + b.k); if (!some.length) continue; if (some.every((b) => near(b, cx, cy, cz) > R)) continue;
    for (let k = k0; k < min(nz, k0 + S); k++) for (let j = j0; j < min(ny, j0 + S); j++) for (let i = i0; i < min(nx, i0 + S); i++) D[at(i, j, k)] = Y.f(X(i), Yy(j), Z(k), some);
  }
  const p = [], id = new Int32Array(nx * ny * nz).fill(-1), cellOf = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = []; let m = 0; for (let c = 0; c < 8; c++) { const d = D[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; v.push(d); if (d < 0) m |= 1 << c; } if (m === 0 || m === 255) continue; let n = 0, x = 0, y = 0, z = 0;
    for (let a = 0; a < 8; a++) for (const e of [1, 2, 4]) { const b = a ^ e; if (b < a || (m >> a & 1) === (m >> b & 1)) continue; const t = v[a] / (v[a] - v[b]); x += (a & 1) + (e === 1 ? t : 0); y += (a >> 1 & 1) + (e === 2 ? t : 0); z += (a >> 2) + (e === 4 ? t : 0); n++; }
    id[at(i, j, k)] = p.length / 3; cellOf.push([i, j, k]); p.push(lerp(X(i), X(i + 1), x / n), lerp(Yy(j), Yy(j + 1), y / n), lerp(Z(k), Z(k + 1), z / n));
  }
  const tri = [], quad = (a, b, c, d, f) => { if (min(a, b, c, d) < 0) return; if (f) tri.push(a, b, c, a, c, d); else tri.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = D[at(i, j, k)] < 0; if (o !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], o); if (o !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], o); if (o !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], o); }
  const twin = Int32Array.from(cellOf, ([i, j, k]) => id[at(nx - 2 - i, j, k)]);
  return largest({ p: Float64Array.from(p), tri: Uint32Array.from(tri), twin });
}
/** Only the largest connected piece, no crumbs. */
function largest(m) {
  const n = m.p.length / 3, up = Int32Array.from({ length: n }, (_, i) => i), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let t = 0; t < m.tri.length; t += 3) { up[find(m.tri[t])] = find(m.tri[t + 1]); up[find(m.tri[t])] = find(m.tri[t + 2]); }
  const c = new Map(); for (let i = 0; i < n; i++) { const r = find(i); c.set(r, (c.get(r) ?? 0) + 1); } const best = [...c].sort((a, b) => b[1] - a[1])[0][0], id = new Int32Array(n).fill(-1); let k = 0; for (let i = 0; i < n; i++) if (find(i) === best) id[i] = k++;
  const p = new Float64Array(k * 3), twin = new Int32Array(k); for (let i = 0; i < n; i++) if (id[i] >= 0) { p.set(m.p.subarray(i * 3, i * 3 + 3), id[i] * 3); twin[id[i]] = m.twin[i] < 0 ? -1 : id[m.twin[i]]; } const tri = []; for (let t = 0; t < m.tri.length; t += 3) if (id[m.tri[t]] >= 0) tri.push(id[m.tri[t]], id[m.tri[t + 1]], id[m.tri[t + 2]]); return { p, tri: Uint32Array.from(tri), twin };
}

/** A value per blob (by name without side), soft between them. */
export function byBlob(Y, p, table, other, soft = 4) { const n = p.length / 3, o = new Float32Array(n), v = Y.B.map((b) => table[b.n.replace(/\d*[LR]?$/, '')] ?? other); for (let i = 0; i < n; i++) { const D = Y.B.map((b) => (b.cut ? abs(near(b, p[i * 3], p[i * 3 + 1], p[i * 3 + 2])) : near(b, p[i * 3], p[i * 3 + 1], p[i * 3 + 2]))), low = min(...D); let s = 0, t = 0; D.forEach((d, j) => { const g = exp(-(d - low) / soft); s += g * v[j]; t += g; }); o[i] = s / t; } return o; }
/** Neighbours of every point as one long list. */
/** Points inside the mouth, also in the hollow behind the upper lip: the way to the front is blocked by the body. */
export function hollow(S, A, Q) {
  const Y = body(A, S.blobs(A)), l = A.lip; return Uint8Array.from({ length: Q.length / 3 }, (_, i) => { const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2], [u, v, hz] = Y.mouth(x, y, z); if (abs(x) > l.corner[0] * 1.1 || u > 36 || v > 3 || hz < l.back - 12 || hz > l.corner[2] + 8) return 0; for (let d = 4; d < 90; d += 2) if (Y.f(x, y, z + d) < -1) return 1; return 0; });
}
/** Share of `gullet` per point (0 … 1): walls of the open mouth. gulletOfAdult: also where the adult, whose mouth is cut exactly, has it, and narrow gaps are closed */
export function inner(S, shapes, a, N, K) {
  const n = shapes[a].length / 3, deep = new Float32Array(n), add1 = (A, Q) => { const Y = body(A, S.blobs(A)); for (let i = 0; i < n; i++) { const [u, v, hz, m] = Y.mouth(Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]), x = abs(Q[i * 3]) / A.lip.corner[0]; if (hz > A.lip.back - 6 && x < 1.04) deep[i] = max(deep[i], S.gulletWide ? (1 - smooth(0.3, lerp(2.2, 1.1, smooth(0.6, 0.9, x)), max(u, v) + m)) * (1 - smooth(1, 1.04, x)) : (1 - smooth(0.4, 2.2, max(u, v) + m)) * (1 - smooth(...(S.cheeks ?? [0.72, 0.9]), x))); if (S.palate && v < -10 && x < 0.95 && hz > A.lip.back - 20 && hz < A.lip.back + 8) deep[i] = max(deep[i], 1 - smooth(S.palate - 3, S.palate, u)); } if (S.hollowed) hollow(S, A, Q).forEach((h, i) => { if (h) deep[i] = max(deep[i], 1 - smooth(0.8, 1, abs(Q[i * 3]) / A.lip.corner[0])); }); };
  add1(every(S)[a], shapes[a]); if (!S.gulletOfAdult) return deep; add1(S.ages.at(-1), shapes[S.ages.length - 1]);
  const spread = (d, f) => Float32Array.from(d, (v, i) => { for (let k = N.at[i]; k < N.at[i + 1]; k++) v = f(v, d[N.to[k]]); return v; }); let q = deep; for (let r = 0; r < 7; r++) q = spread(q, max); for (let r = 0; r < 7; r++) q = spread(q, min); q = q.map((v, i) => max(v, deep[i]));
  if (S.gulletWide) {
  // patches of fur enclosed by the inside of the mouth belong to it
  const seen = new Uint8Array(n); for (let i = 0; i < n; i++) { if (seen[i] || q[i] >= 0.6) continue; const l = [i]; seen[i] = 1; for (let k = 0; k < l.length; k++) for (let j = N.at[l[k]]; j < N.at[l[k] + 1]; j++) { const m = N.to[j]; if (!seen[m] && q[m] < 0.6) { seen[m] = 1; l.push(m); } } if (l.length < n * 0.04) for (const m of l) q[m] = 1; }
  // red spots in the fur beside the corners do not; then the edge is drawn clean
  const told = new Uint8Array(n), parts = []; for (let i = 0; i < n; i++) { if (told[i] || q[i] < 0.25) continue; const l = [i]; told[i] = 1; for (let k = 0; k < l.length; k++) for (let j = N.at[l[k]]; j < N.at[l[k] + 1]; j++) { const m = N.to[j]; if (!told[m] && q[m] >= 0.25) { told[m] = 1; l.push(m); } } parts.push(l); } parts.sort((x, y) => y.length - x.length).slice(1).forEach((l) => { for (const m of l) q[m] = 0; });
  for (let r = 0; r < 8; r++) q = q.map((v, i) => { let s = v, c = 1; for (let j = N.at[i]; j < N.at[i + 1]; j++) { s += q[N.to[j]]; c++; } return s / c; }); q = q.map((v) => smooth(0.35, 0.65, v)); }
  if (!S.gulletInHead) return q;
  const O = partsOf(K); return q.map((v, i) => v * smooth(0.8, 0.98, O[i * 7 + 6])); /* gulletInHead: never on the throat, where a short neck bulges out below the chin */
}
export function neighbours(n, tri) { const s = Array.from({ length: n }, () => new Set()); for (let t = 0; t < tri.length; t += 3) for (let i = 0; i < 3; i++) { const a = tri[t + i]; s[a].add(tri[t + (i + 1) % 3]); s[a].add(tri[t + (i + 2) % 3]); } const at = new Uint32Array(n + 1); s.forEach((e, i) => { at[i + 1] = at[i] + e.size; }); const to = new Uint32Array(at[n]); s.forEach((e, i) => { to.set([...e], at[i]); }); return { at, to }; }
export function normals(p, tri) { const n = new Float64Array(p.length); for (let t = 0; t < tri.length; t += 3) { const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const v of [a, b, c]) { n[v] += x; n[v + 1] += y; n[v + 2] += z; } } for (let i = 0; i < n.length; i += 3) { const l = hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n; }

/** Outline of the closed mouth seen from above: angle round the hollow behind the lips → distance to the skin of the upper (up 1) and the lower lip; `end`: the angle of its corner */
export function lipsOf(A, blobs) {
  const L = A.lip, C = body({ ...A, lip: null }, blobs), Y = body(A, blobs), o = sub(C.S.rest.head, C.S.D.head), n = 180, R = [1.5, -1.5].map(() => new Float64Array(n + 1)); let end = 0;
  for (let i = 0; i <= n; i++) { const a = i / n * 2.6, s = sin(a), c = cos(a), [d] = R.map((T, j) => { let d = 4, step = 3; for (let k = 0; k < 400 && step > 0.05; k++) { const x = s * (d + step), z = L.back + c * (d + step); if (C.f(x + o[0], Y.line(x) + (j ? -1.5 : 1.5) + o[1], z + o[2]) < 0) d += step; else step /= 2; } return T[i] = d; }); if (!end && s * d >= L.corner[0] * 1.02) end = a; if (!end && L.back + c * d <= L.back) end = a; }
  return { Y, end, back: L.back, at: (a, up) => { const t = min(n - 0.001, abs(a) / 2.6 * n), i = floor(t); return lerp(lerp(R[1][i], R[1][i + 1], t - i), lerp(R[0][i], R[0][i + 1], t - i), up); } };
}
/** Points at the mouth keep their distance to the line of the lips and their share of the way to its corner, however far that moves */
function onLips(a, b, x, y, z, out, at) {
  const [u, v, hh, m] = a.Y.mouth(x, y, z), aS = a.Y.S, hz = lerp(turn(aS.R.jaw, sub([x, y, z], aS.rest.jaw))[2] + aS.D.jaw[2], hh, smooth(-3, 3, u - v)) /* the lower lip is measured with the mouth closed */, A = Math.atan2(abs(x), hz - a.back), t = A / a.end, w = (1 - smooth(3, 16, max(u, v) + m)) * (1 - smooth(1.02, 1.4, t)); if (w <= 0) return;
  const up = smooth(-3, 3, u - v), E = t * b.end, rho = hypot(x, hz - a.back) / a.at(A, up) * b.at(E, up), X = Math.sign(x) * sin(E) * rho, hz2 = b.back + cos(E) * rho, s = min(1.1, b.Y.lip.corner[0] / a.Y.lip.corner[0]), S = b.Y.S, J = S.R.jaw, dj = S.D.jaw, jr = S.rest.jaw, d = sub(S.rest.head, S.D.head);
  const top = [X, b.Y.line(X) + u * s + d[1], hz2 + d[2]], low = add(jr, back(J, sub([X, b.Y.line(X) - v * s, hz2], dj)));
  for (let k = 0; k < 3; k++) out[at + k] = lerp(out[at + k], lerp(low[k], top[k], up), w);
}
/** Everything between two ages with the same names: numbers in between, the rest from the first */
export const blend = (a, b, t) => (b == null ? a : typeof a === 'number' ? lerp(a, b, t) : Array.isArray(a) ? a.map((x, i) => blend(x, b[i], t)) : a && typeof a === 'object' ? Object.fromEntries(Object.keys(a).map((k) => [k, k === 'views' ? a[k] : blend(a[k], b[k], t)])) : a);
/** Another shape of the head on the same body: in small steps, so that no fold is left where one form turns into the other. m.p: points on age A */
export function reshape(S, A, B, m, K, N, steps1 = 5) {
  const part = new Float32Array(m.p.length / 3); for (let i = 0; i < part.length; i++) for (let k = 0; k < 4; k++) if (/^(head|jaw|ear|neck)/.test(BONES[K.I[i * 4 + k]])) part[i] += K.W[i * 4 + k]; for (let i = 0; i < part.length; i++) part[i] = smooth(0.02, 0.5, part[i]);
  const at = (t) => { const C = blend(A, B, t), l = S.blobs(C); return { Y: body(C, l), lips: S.lips && lipsOf(C, l) }; }; let from = at(0), p = m.p; for (let i = 1; i <= steps1; i++) { const to = at(i / steps1); p = transfer(from.Y, to.Y, { ...m, p }, N, S.lips && [from.lips, to.lips], part); from = to; } return p;
}
/** The points of body Y (template) on body Z (another age): every blob takes its points along, then they are pulled onto the surface and evened out. */
export function transfer(Y, Z, m, N, lips, part) {
  const n = m.p.length / 3, out = part ? m.p.slice() : new Float64Array(n * 3), w = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    if (part && !part[i]) continue; const x = m.p[i * 3], y = m.p[i * 3 + 1], z = m.p[i * 3 + 2], D = Y.B.map((b) => near(b, x, y, z)); let lowest = 1e9; Y.B.forEach((b, j) => { if (!b.cut) lowest = min(lowest, D[j]); }); let sum = 0; const o = [0, 0, 0];
    Y.B.forEach((b, j) => {
      const e = b.cut ? abs(D[j]) : D[j] - min(0, lowest); if (e > 22) return; const g = exp(-e / 4.5); near(b, x, y, z, w); const c = Z.B[j], r = c.ra + (c.rb - c.ra) * w[0], q = [w[1] * r * lerp(c.s[0], c.sb[0], w[0]), w[2] * r * lerp(c.s[1], c.sb[1], w[0]), w[3] * r * lerp(c.s[2], c.sb[2], w[0])], v = turn(c.Q, q); for (let k = 0; k < 3; k++) o[k] += g * (c.a[k] + c.d[k] * w[0] + v[k]); sum += g;
    }); for (let k = 0; k < 3; k++) out[i * 3 + k] = o[k] / sum;
    if (lips) onLips(...lips, x, y, z, out, i * 3);
  }
  const hold = part ? part.map((v) => 1 - v) : lips && new Float32Array(n); if (lips) for (let i = 0; i < n; i++) { const [u, v, hz, m1] = Y.mouth(m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2]); if (hz > lips[0].back && abs(m.p[i * 3]) < Y.lip.corner[0]) hold[i] = max(hold[i], 0.97 * (1 - smooth(0.78, 0.96, abs(m.p[i * 3]) / Y.lip.corner[0])) * (1 - smooth(2, 11, max(u, v) + m1))); } // smoothing would draw the edge of the lips inwards and fray it
  const pull = (times1) => { for (let i = 0; i < n; i++) { if (part && !part[i]) continue; const D = Z.add1.map((b) => near(b, out[i * 3], out[i * 3 + 1], out[i * 3 + 2])), low = min(...D), some = Z.add1.filter((b, j) => D[j] < low + b.k + 26); for (let s = 0; s < times1; s++) { const q = [out[i * 3], out[i * 3 + 1], out[i * 3 + 2]], d = Z.f(...q, some); if (abs(d) < 0.05) break; const g = Z.grad(q, some), l = dot(g, g); if (l < 1e-4) break; const step = clamp(d / l, -4, 4); for (let k = 0; k < 3; k++) out[i * 3 + k] -= g[k] * step; } } };
  for (let r = 0; r < 4; r++) { pull(3); relax(out, N, 2, 0.5, hold); } pull(4); if (part) for (let j = 0; j < out.length; j++) out[j] = lerp(m.p[j], out[j], part[floor(j / 3)]); even(out, m.twin, m.loose);
  if (lips && part) { const S = Z.S, c = add(S.rest.head, sub(Z.lip.corner, S.D.head)), far = Z.lip.corner[0], free = new Float32Array(n); for (let i = 0; i < n; i++) free[i] = part[i] * (1 - smooth(0.12, 0.3, hypot(abs(out[i * 3]) - c[0], (out[i * 3 + 1] - c[1]) * 1.3, out[i * 3 + 2] - c[2]) / far)); relax(out, N, 10, 0.5, free.map((v) => 1 - v)); even(out, m.twin, m.loose); } // the corners of a mouth that grew wide run out in a soft crease
  return out;
}
export function relax(p, { at, to }, times1, k = 0.5, hold) { for (let r = 0; r < times1; r++) { const q = p.slice(); for (let i = 0; i < at.length - 1; i++) { const c = at[i + 1] - at[i], h = k * (hold ? 1 - hold[i] : 1); if (!c || !h) continue; for (let a = 0; a < 3; a++) { let s = 0; for (let j = at[i]; j < at[i + 1]; j++) s += q[to[j] * 3 + a]; p[i * 3 + a] = q[i * 3 + a] * (1 - h) + s / c * h; } } } }
/** Both halves alike; loose: share per point that may differ (`lopsided` of a species). */
export function even(p, twin, loose) { const q = p.slice(); for (let i = 0; i < twin.length; i++) { const j = twin[i], k = loose ? 1 - loose[i] : 1; if (j < 0 || k <= 0) continue; p[i * 3] += ((q[i * 3] - q[j * 3]) / 2 - q[i * 3]) * k; p[i * 3 + 1] += ((q[i * 3 + 1] + q[j * 3 + 1]) / 2 - q[i * 3 + 1]) * k; p[i * 3 + 2] += ((q[i * 3 + 2] + q[j * 3 + 2]) / 2 - q[i * 3 + 2]) * k; } }

/** Shares of the bones, four per point. The lips part along their line. @returns {{ I: Uint8Array, W: Float32Array }} */
const chain = (b) => { const l = [b]; while (PARENT[l.at(-1)]) l.push(PARENT[l.at(-1)]); return l; }, known = new Map();
/** Joints between two bones */
const steps = (a, b) => { const k = `${a}|${b}`; if (!known.has(k)) { const p = chain(a), q = chain(b), i = p.findIndex((x) => q.includes(x)); known.set(k, i < 0 ? 99 : i + q.indexOf(p[i])); } return known.get(k); };
export function weights(Y, m, N) {
  const n = m.p.length / 3, B = BONES.length; let W = new Float32Array(n * B); const jaw = BONES.indexOf('jaw'), head = BONES.indexOf('head');
  for (let i = 0; i < n; i++) { const p = m.p.subarray(i * 3, i * 3 + 3), D = Y.add1.map((b) => near(b, p[0], p[1], p[2])), low = min(...D), own = Y.add1[D.indexOf(low)].bone; let s = 0; Y.add1.forEach((b, j) => { if (steps(own, b.bone) > 2) return; /* a hand beside the thigh has no part in it */ const g = exp(-(D[j] - low) / (b.soft ?? 7)); if (g < 0.004) return; W[i * B + BONES.indexOf(b.bone)] += g; s += g; }); for (let j = 0; j < B; j++) W[i * B + j] /= s; }
  for (let r = 0; r < 10; r++) { const Q = W.slice(); for (let i = 0; i < n; i++) { const c = N.at[i + 1] - N.at[i]; for (let j = 0; j < B; j++) { let s = 0; for (let k = N.at[i]; k < N.at[i + 1]; k++) s += W[N.to[k] * B + j]; Q[i * B + j] = 0.4 * W[i * B + j] + 0.6 * s / c; } } W = Q; }
  if (Y.lip) for (let i = 0; i < n; i++) { const f = W[i * B + jaw] + W[i * B + head]; if (f < 0.02) continue; const [u, v, hz] = Y.mouth(m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2]), soft = 1.5 + (Y.lip.loose ?? 0.45) * max(0, Y.lip.corner[2] - hz) + max(0, abs(m.p[i * 3]) - Y.lip.corner[0]) * (Y.lip.loose ?? 0.5), a = u - soft < 0 ? soft - u : 0, b = v - soft < 0 ? soft - v : 0, share = a + b < 1e-6 ? 0 : a / (a + b); W[i * B + jaw] = f * share; W[i * B + head] = f * (1 - share); }
  const I = new Uint8Array(n * 4), O = new Float32Array(n * 4); // the fifth share is taken off the other four: no step where the four change
  for (let i = 0; i < n; i++) { const l = Array.from({ length: B }, (_, j) => [j, W[i * B + j]]).sort((a, b) => b[1] - a[1]), rest = l[4][1] + 0.004, four = l.slice(0, 4).map(([j, w]) => [j, max(0, w - rest)]), s = four.reduce((a, b) => a + b[1], 0); four.forEach(([j, w], k) => { I[i * 4 + k] = w > 0 ? j : 0; O[i * 4 + k] = w / s; }); }
  return { I, W: O };
}

/** Skinning from rest into the drawn pose of an age. view: turns the head by `nod`. @returns {(p: ArrayLike<number>, dir?: boolean) => Float64Array} */
export function poser(A, K, nod = 0, far = true) {
  const S0 = skeleton(A), S = skeleton(A, far, true), M = BONES.map((b) => ({ R: S.R[b], from: S0.rest[b], to: S.D[b] }));
  if (nod) { const T = rotX(nod), c = [0, S.D.earL[1], S.D.earL[2]]; // the drawn heads turn about their ears
     for (const b of ['head', 'jaw', 'earL', 'earR']) { const m = M[BONES.indexOf(b)]; m.R = times(T, m.R); m.to = add(c, turn(T, sub(m.to, c))); } const m = M[BONES.indexOf('neck')], H = rotX(nod * 0.5); m.R = times(H, m.R); }
  const f = (p, dir = false) => { const o = new Float64Array(p.length); for (let i = 0; i < p.length / 3; i++) for (let k = 0; k < 4; k++) { const w = K.W[i * 4 + k]; if (!w) continue; const m = M[K.I[i * 4 + k]], q = turn(m.R, dir ? [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]] : [p[i * 3] - m.from[0], p[i * 3 + 1] - m.from[1], p[i * 3 + 2] - m.from[2]]); for (let a = 0; a < 3; a++) o[i * 3 + a] += w * (q[a] + (dir ? 0 : m.to[a])); } return o; };
  f.M = M; return f;
}
/** S.press(A, q, share): moves drawn points, say back under a shell; share: how much a point belongs to a bone */
export function pressed(S, A, p, K, rounds = 5) {
  for (let r = 0; r < rounds; r++) { const P = poser(A, K, 0), Q = P(p); for (let i = 0; i < p.length / 3; i++) { const share = (re) => { let s = 0; for (let k = 0; k < 4; k++) if (re.test(BONES[K.I[i * 4 + k]])) s += K.W[i * 4 + k]; return s; }, d = S.press(A, [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]], share); if (!d) continue; for (let k = 0; k < 4; k++) { const w = K.W[i * 4 + k]; if (!w) continue; const q = back(P.M[K.I[i * 4 + k]].R, d); for (let a = 0; a < 3; a++) p[i * 3 + a] += q[a] * w; } } } return p;
}
/** A point of the head after nodding */
export const nodded = (A, nod, p) => { const c = [0, A.J.earL[1], A.J.earL[2]]; return add(c, turn(rotX(nod), sub(p, c))); };
/** Points of the drawn pose → pixels in the box of a view and depth. */
export function camera(A, name) {
  const V = A.views[name], [x0, y0] = V.box, side = name === 'side', head = name === 'head', sgn = name === 'back' ? -1 : 1, up = head ? nodded(A, V.nod ?? 0, [0, A.eye.at[1], A.eye.at[2] + A.eye.r])[1] : 0;
  if (V.dir) { const [a, b] = V.at, [u, v] = V.to, [kx, ky] = V.k, f = V.dir; return (P) => { const o = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { const [x, y, z] = [P[i], P[i + 1], P[i + 2]]; o[i] = ((f === 'side' ? z : f === 'back' ? -x : x) - a) * kx + u - x0; o[i + 1] = v - (y - b) * ky - y0; o[i + 2] = (f === 'side' ? -x : f === 'back' ? -z : z) * kx; } return o; }; } // a sheet at a scale of its own: `at` in our pixels lies at `to` on it, `k` across and up
  if (V.yaw != null) { const c = cos(V.yaw), n = sin(V.yaw), ct = cos(V.tilt ?? 0), st = sin(V.tilt ?? 0); return (P) => { const o = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { const d = P[i] * n + P[i + 2] * c; o[i] = P[i] * c - P[i + 2] * n + V.mid - x0; o[i + 1] = (V.ground ?? A.ground) - P[i + 1] * ct + d * st - y0; o[i + 2] = d * ct + P[i + 1] * st; } return o; }; } // a three-quarter view
  return (P) => { const o = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { const [x, y, z] = [P[i], P[i + 1], P[i + 2]]; if (side) { o[i] = z + V.mid - x0; o[i + 1] = A.ground - y - y0; o[i + 2] = -x; } else if (head) { o[i] = x * V.k + V.mid - x0; o[i + 1] = V.level - (y - up) * V.k - y0; o[i + 2] = z * V.k; } else { o[i] = sgn * x + V.mid - x0; o[i + 1] = A.ground - y - y0; o[i + 2] = sgn * z; } } return o; };
}

export const PART = Object.fromEntries(BONES.map((b) => [b, /^(arm|fore|hand|fing)/.test(b) ? (right(b) ? 1 : 0) : /^(leg|shin|foot|toe)/.test(b) ? (right(b) ? 3 : 2) : /^tail/.test(b) ? 5 : /^(head|jaw|ear)/.test(b) ? 6 : 4]));
/** Shares of every point in arms, legs, trunk, tail and head. */
export function partsOf(K) { const n = K.W.length / 4, O = new Float32Array(n * 7); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) O[i * 7 + PART[BONES[K.I[i * 4 + k]]]] += K.W[i * 4 + k]; return O; }
/** Share of the bones matched by `part` at every point: what may differ between left and right */
export const looseAt = (K, part) => { const o = new Float32Array(K.W.length / 4); for (let i = 0; i < o.length; i++) { for (let k = 0; k < 4; k++) if (part.test(BONES[K.I[i * 4 + k]])) o[i] += K.W[i * 4 + k]; o[i] = min(1, o[i] * 1.6); } return o; };
/** Evens out the seams of the blobs, but keeps face, ears and toes. */
export function calm(p, K, N, m, times1 = 24) {
  const hold = new Float32Array(p.length / 3); for (let i = 0; i < hold.length; i++) for (let k = 0; k < 4; k++) { const b = BONES[K.I[i * 4 + k]]; hold[i] += K.W[i * 4 + k] * (/^(head|jaw)/.test(b) ? 0.96 : /^ear/.test(b) ? 0.9 : /^(toe|fing)/.test(b) ? 0.93 : 0); } relax(p, N, times1, 0.6, hold); even(p, m.twin, m.loose);
}

/** Folds between limb and trunk (an arm that hangs free on the adult and lies at the chest of the baby) are pulled out: many rounds of smoothing and back onto the body Z. Face, ears and toes stay. */
export function unfold(p, Z, K, N, m, rounds) {
  const n = p.length / 3, hold = new Float32Array(n), soft = []; for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) if (/^(head|jaw|ear|toe|fing)/.test(BONES[K.I[i * 4 + k]])) hold[i] += K.W[i * 4 + k]; hold[i] = min(1, hold[i] * 2); if (hold[i] < 1) soft.push(i); }
  const near1 = soft.map(() => null); for (let r = 0; r < rounds; r++) { relax(p, N, 4, 0.6, hold); soft.forEach((i, j) => { const q = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]; if (r % 8 === 0) { const D = Z.add1.map((b) => near(b, ...q)), low = min(...D); near1[j] = Z.add1.filter((b, l) => D[l] < low + b.k + 34); } const d = Z.f(...q, near1[j]), g = Z.grad(q, near1[j]), l = dot(g, g); if (l < 1e-4) return; const step = clamp(d / l, -4, 4) * (1 - hold[i]); for (let k = 0; k < 3; k++) p[i * 3 + k] -= g[k] * step; }); } even(p, m.twin, m.loose);
}

/**
 * Pulls the outline of the mesh onto the drawn one: points on the outline say how far they are off, a smooth field per part of the body carries all others along.
 * masks: view → { w, h, d: distance to the edge of the drawing }; free(view, x, y): true where hair hides the body; coat: share of `fur` per point that lies between body and outline (1). The head is left as measured.
 */
export function fit(A, m, K, N, p, masks, free, rounds = 6, wide = 30, coat = null) {
  const n = p.length / 3, W = partsOf(K), start = p.slice(), miss = {};
  for (let r = 0; r < rounds; r++) {
    const pulls = Array.from({ length: 6 }, () => []), nor = normals(p, m.tri);
    for (const v of Object.keys(masks)) {
      const { w, h, d } = masks[v], P = poser(A, K, A.views[v].nod ?? 0)(p), Q = poser(A, K, A.views[v].nod ?? 0)(nor, true), C = camera(A, v)(P), own = edge(w, h, raster(w, h, C, m.tri, undefined, false).id), side = v === 'side', sgn = v === 'back' ? -1 : 1, seen = new Set(); let err = 0, c = 0;
      for (let i = 0; i < n; i++) {
        const x = C[i * 3], y = C[i * 3 + 1], xi = floor(x), yi = floor(y); if (xi < 3 || yi < 3 || xi >= w - 3 || yi >= h - 3) continue; const o = yi * w + xi; if (own[o] < -2.2 || W[i * 7 + 6] > 0.3 || free(v, x + A.views[v].box[0], y + A.views[v].box[1])) continue;
        const nx = side ? Q[i * 3 + 2] : sgn * Q[i * 3], ny = -Q[i * 3 + 1], l = hypot(nx, ny); if (l < 0.75) continue; const gdx = d[o + 1] - d[o - 1], gdy = d[o + w] - d[o - w], gl = hypot(gdx, gdy), e = d[o] + (A.fur ?? 4) * (coat ? max(coat[i], 0.12) : 1); if (abs(e) > 30 || gl < 0.5 || (gdx * nx + gdy * ny) / gl / l < 0.45) continue; err += abs(e); c++;
        const key = `${floor(x / 5)},${floor(y / 5)}`; if (seen.has(key)) continue; seen.add(key); const s = clamp(-e, -14, 14), j = i * 3;
        for (let g = 0; g < 6; g++) if (W[i * 7 + g] > 0.05) { const q = [p[j], p[j + 1], p[j + 2], nor[j] * s, nor[j + 1] * s, nor[j + 2] * s, W[i * 7 + g]]; pulls[g].push(q); const t = [-q[0], q[1], q[2], -q[3], q[4], q[5], q[6]]; pulls[g < 4 ? g ^ 1 : g].push(t); }
      } miss[v] = +(err / max(1, c)).toFixed(2);
    }
    const k2 = 1 / (2 * wide * wide), far = 9 * wide * wide;
    for (let i = 0; i < n; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; let a = 0, b = 0, c = 0; for (let g = 0; g < 6; g++) { const share = W[i * 7 + g]; if (share < 0.01) continue; let s = 0.35, u = 0, v = 0, w = 0; for (const q of pulls[g]) { const dx = q[0] - x, dy = q[1] - y, dz = q[2] - z, l = dx * dx + dy * dy + dz * dz; if (l > far) continue; const e = exp(-l * k2) * q[6]; s += e; u += q[3] * e; v += q[4] * e; w += q[5] * e; } a += share * u / s; b += share * v / s; c += share * w / s; } p[i * 3] = x + a * 0.9; p[i * 3 + 1] = y + b * 0.9; p[i * 3 + 2] = z + c * 0.9; }
    even(p, m.twin, m.loose);
  }
  let far = 0, at = 0; for (let i = 0; i < n; i++) { const q = hypot(p[i * 3] - start[i * 3], p[i * 3 + 1] - start[i * 3 + 1], p[i * 3 + 2] - start[i * 3 + 2]); if (q > far) { far = q; at = i; } } return { miss, far: +far.toFixed(1), at: [...start.subarray(at * 3, at * 3 + 3)].map(round) };
}
const edge = (w, h, id) => { const o = new Float32Array(w * h); for (let i = 0; i < w * h; i++) o[i] = id[i] < 0 ? 1 : -9; for (let r = 1; r < 4; r++) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (o[i] > -8) continue; if (max(o[i - 1], o[i + 1], o[i - w], o[i + w]) === (r === 1 ? 1 : -r + 1)) o[i] = -r; } return o; };
export { floor, smooth };
