// Cuts a mesh into flat pieces and lays them out on one picture. All ages and levels use the same layout.
import { abs, ceil, cross, dot, max, min, PI, sin, cos, sqrt, sub, unit } from './math.mjs';

/**
 * @param {Float64Array} p points @param {Uint32Array} tri @param {(i: number) => number} group part of the body of a point: pieces do not cross it
 * @param {(t: number[]) => number} fine picture points per unit of a triangle @param {number} size edge of the picture
 */
export function charts(p, tri, group, fine, size, gap = 5) {
  const nt = tri.length / 3, P = (i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], N = [], area = new Float32Array(nt), E = new Map(), next = Array.from({ length: nt }, () => []);
  for (let t = 0; t < nt; t++) { const [a, b, c] = [0, 1, 2].map((k) => P(tri[t * 3 + k])), n = cross(sub(b, a), sub(c, a)); area[t] = sqrt(dot(n, n)) / 2; N.push(unit(n)); for (let k = 0; k < 3; k++) { const i = tri[t * 3 + k], j = tri[t * 3 + (k + 1) % 3], e = i < j ? `${i},${j}` : `${j},${i}`, o = E.get(e); if (o === undefined) E.set(e, t); else { next[t].push(o); next[o].push(t); } } }
  const grp = Int32Array.from({ length: nt }, (_, t) => { const g = [0, 1, 2].map((k) => group(tri[t * 3 + k])); return g[0] === g[1] || g[0] === g[2] ? g[0] : g[1]; });
  const DIR = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], soft = N.map((n) => [...n]); for (let r = 0; r < 6; r++) { const q = soft.map((s) => [...s]); for (let t = 0; t < nt; t++) for (const o of next[t]) for (let k = 0; k < 3; k++) soft[t][k] += q[o][k]; for (const s of soft) { const l = sqrt(dot(s, s)) || 1; s[0] /= l; s[1] /= l; s[2] /= l; } }
  let lab = Int32Array.from({ length: nt }, (_, t) => { let b = 0, v = -9; DIR.forEach((d, i) => { const s = dot(d, soft[t]) * (abs(d[2]) ? 1.25 : 1); if (s > v) { v = s; b = i; } }); return grp[t] * 6 + b; });
  // ragged borders grow smooth
  for (let r = 0; r < 12; r++) { const q = lab.slice(); for (let t = 0; t < nt; t++) { const c = new Map(); for (const o of next[t]) if (grp[o] === grp[t]) c.set(q[o], (c.get(q[o]) ?? 0) + 1); for (const [l, k] of c) if (k >= 2 && l !== q[t] && dot(DIR[l % 6], N[t]) > 0.25) lab[t] = l; } }
  let id, list; const pieces = () => { id = new Int32Array(nt).fill(-1); list = []; for (let t = 0; t < nt; t++) { if (id[t] >= 0) continue; const s = [t], o = []; id[t] = list.length; while (s.length) { const x = s.pop(); o.push(x); for (const y of next[x]) if (id[y] < 0 && lab[y] === lab[t]) { id[y] = id[t]; s.push(y); } } list.push(o); } };
  // small scraps join their longest neighbour
  for (let r = 0; r < 8; r++) { pieces(); let changed = false; for (const o of [...list].sort((a, b) => a.length - b.length)) { if (o.length > 60) break; const c = new Map(); for (const t of o) for (const x of next[t]) if (id[x] !== id[t] && (grp[x] === grp[t] || o.length < 14)) { const f = dot(DIR[lab[x] % 6], N[t]); c.set(lab[x], (c.get(lab[x]) ?? 0) + (f > 0.05 ? 1 : 0.1)); } if (!c.size) continue; const best = [...c].sort((a, b) => b[1] - a[1])[0][0]; if (o.reduce((s, t) => s + (dot(DIR[best % 6], N[t]) > 0.02 ? 1 : 0), 0) < o.length * 0.8 && o.length > 6) continue; for (const t of o) lab[t] = best; changed = true; } if (!changed) break; } pieces();
  // flat projection along the mean normal of the piece, turned to the smallest box
  const box = list.map((o, c) => {
    const m = [0, 0, 0]; for (const t of o) for (let k = 0; k < 3; k++) m[k] += N[t][k] * area[t]; const n = unit(m), u0 = unit(cross(abs(n[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], n)), v0 = cross(n, u0), pts = new Map(); let f = 0, A = 0; for (const t of o) { const w = fine([tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]]); f += w * area[t]; A += area[t]; for (let k = 0; k < 3; k++) { const i = tri[t * 3 + k], q = P(i); pts.set(i, [dot(q, u0), dot(q, v0)]); } }
    let best = null; for (let a = 0; a < PI / 2; a += PI / 24) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of pts.values()) { const X = x * cos(a) - y * sin(a), Y = x * sin(a) + y * cos(a); x0 = min(x0, X); x1 = max(x1, X); y0 = min(y0, Y); y1 = max(y1, Y); } const s = (x1 - x0) * (y1 - y0); if (!best || s < best.s * 0.97) best = { s, a, x0, y0, w: x1 - x0, h: y1 - y0 }; }
    return { c, ...best, pts, k: f / (A || 1) };
  });
  const place = (scale) => { const L = box.map((b) => ({ b, w: ceil(b.w * b.k * scale) + gap * 2, h: ceil(b.h * b.k * scale) + gap * 2 })); for (const e of L) if (e.w > e.h) { [e.w, e.h] = [e.h, e.w]; e.turned = true; } L.sort((a, b) => b.h - a.h || b.w - a.w); const sky = [[0, 0, size]]; // a skyline of [x, y, width]
    for (const e of L) { let best = null; for (let i = 0; i < sky.length; i++) { let x = sky[i][0], y = 0, w = e.w, j = i; if (x + e.w > size) break; while (w > 0) { y = max(y, sky[j][1]); w -= sky[j][2]; j++; } if (y + e.h <= size && (!best || y < best.y)) best = { x, y }; } if (!best) return null; e.x = best.x; e.y = best.y; const o = []; for (const [x, y, w] of sky) { if (x + w <= e.x || x >= e.x + e.w) o.push([x, y, w]); else { if (x < e.x) o.push([x, y, e.x - x]); if (x + w > e.x + e.w) o.push([e.x + e.w, y, x + w - e.x - e.w]); } } o.push([e.x, e.y + e.h, e.w]); o.sort((a, b) => a[0] - b[0]); sky.splice(0, sky.length, ...o); } return L; };
  let lo = 0.05, hi = 8, L = null; for (let r = 0; r < 24; r++) { const k = (lo + hi) / 2, q = place(k); if (q) { L = q; lo = k; } else hi = k; }
  const uv = [], of = Array.from({ length: p.length / 3 }, () => new Map()); for (const { b, x, y, turned } of L) for (const [i, q] of b.pts) { let X = (q[0] * cos(b.a) - q[1] * sin(b.a) - b.x0) * b.k * lo + gap, Y = (q[0] * sin(b.a) + q[1] * cos(b.a) - b.y0) * b.k * lo + gap; if (turned) [X, Y] = [Y, b.w * b.k * lo + gap * 2 - X]; of[i].set(b.c, uv.length); uv.push([(x + X) / size, (y + Y) / size, i]); }
  return { chart: id, uv, uvOf: of, scale: lo, pieces: list.length };
}
