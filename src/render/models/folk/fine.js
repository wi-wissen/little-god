// The finest level of people, for the nearest few. It runs through the same building instructions as the near model but
// rounds every tube and sheet, lays folds into cloth and notes for each vertex what the surface is made of, so that the
// fragment shader can draw weave, embroidery and strands.

import * as T from 'three';
import { PAINT } from './looks.js';
import { outward, Sculpt } from './sculpt.js';

/** aFace.x: what the rest of aFace means. Skin of the face: place on the head. Finger: way to the open hand. Others: metres along, 0 … 1 across, extra. */
export const SURFACE = { plain: 0, face: 1, finger: 2, trim: 3, cloth: 4, hair: 5, leather: 6, metal: 7, skin: 8, beard: 9, sash: 10 };
const OF = { trim: 3, waist: 6, main: 4, neck: 4, forearm: 8, cloak: 4, lining: 4, under: 4, leg: 8, shin: 8, chest: 4, linen: 4, hair: 5, edge: 5, beard: 9, leather: 6, shoe: 6, wood: 6, metal: 7, gold: 7, glass: 7, skin: 8 };
const SOFT = new Set(['trim', 'main', 'neck', 'cloak', 'lining', 'under', 'linen', 'hair', 'edge', 'beard', 'leather', 'shoe', 'fruit', 'hood', 'forearm', 'dark']);
const CLOTH = new Set(['main', 'neck', 'cloak', 'trim', 'lining']);

const spline = (a, b, c, d, t) => { // rounded without overshooting
  const m1 = a === b ? c - b : (b - a) * (c - b) > 0 ? Math.sign(c - a) * Math.min(Math.abs(c - a) / 2, 2.5 * Math.abs(c - b)) : 0, m2 = c === d ? c - b : (c - b) * (d - c) > 0 ? Math.sign(d - b) * Math.min(Math.abs(d - b) / 2, 2.5 * Math.abs(c - b)) : 0, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c + (t3 - t2) * m2;
};
const { sin, cos, PI, min, max, hypot, round, floor } = Math;

const BOX = new T.BoxGeometry(1, 1, 1), BEAD = new T.SphereGeometry(1, 6, 4), BALL = new T.SphereGeometry(1, 10, 7);

export class FineSculpt extends Sculpt {
  fine = true;
  box = BOX;
  bead = BEAD;

  /** Round things get rounder. */
  add(geometry, ...rest) {
    const { type, parameters: q } = geometry;
    if (type === 'IcosahedronGeometry') geometry = q.radius === 1 && rest[0] !== 'ice' ? (Math.max(...[rest[4] ?? 1].flat()) > 0.045 ? BALL : BEAD) : geometry;
    else if (type === 'CylinderGeometry' && q.radialSegments < 10) geometry = new T.CylinderGeometry(q.radiusTop, q.radiusBottom, q.height, 10, 1, q.openEnded);
    return super.add(geometry, ...rest);
  }

  tube(rings, paint, o, { n = 6, evil = rings, jag = 0, turn = 0.5, cap = false, by = 2, round: many, folds } = {}) {
    const full = ([y, rx, rz = rx, cx = 0, cz = 0]) => [y, rx, rz, cx, cz], R = rings.map(full), E = evil.map(full), bands = R.length - 1, name = (b) => (Array.isArray(paint) ? paint[b] : paint);
    const N = many ?? (o.limb === 7 ? min(24, n * 2.5) : max(8, n * 2 - (n > 5 ? 2 : 0))), deep = folds ?? (CLOTH.has(name(0)) ? (o.limb === 7 ? 0.045 : 0.018) : 0), verts = [], tris = [], flip = R[0][0] < R[bands][0];
    const at = (list, b, t) => [0, 1, 2, 3, 4].map((i) => (i ? spline(list[max(0, b - 1)][i], list[b][i], list[b + 1][i], list[min(bands, b + 2)][i], t) : list[b][0] + (list[b + 1][0] - list[b][0]) * t));
    let last = null, run = 0, along = 0;
    const total = hypot(R[0][0] - R[bands][0]) || 1;
    const around = max(1, round(max(...R.map((q) => q[1] + q[2])) * PI * 19)) / 19, seam = [], M = N + 1, ring = (good, bad, col, across, end) => { const q = hypot(R[0][0] - good[0]) / total; seam.push([verts.length, verts.length + N]); for (let k = 0; k <= N; k++) {
      const a = (((k % N) * n / N + turn) / n) * PI * 2, w = deep * (o.limb === 7 ? 0.25 + q : sin(q * PI)) * (sin(a * 7 + good[0] * 3) * 0.6 + sin(a * 4 + good[0] * (o.limb === 7 ? 2 : 38)) * 0.6);
      const put = ([y, rx, rz, cx, cz], f) => [cx + sin(a) * rx * (1 + f), y, cz + cos(a) * rz * (1 + f)], e = put(bad, w * 0.8);
      if (jag && end) { const tooth = (((k % N) * n) / N) % 2; e[1] += jag * (1 - 2 * Math.abs(tooth - 1)) * -1; }
      verts.push({ v: put(good, w), e, paint: col, f: [o.kind ?? OF[col] ?? 0, (k / N) * around, across, 0] });
    } };
    for (let b = 0; b < bands; b++) {
      const steps = hypot(R[b][0] - R[b + 1][0], R[b][1] - R[b + 1][1]) > 0.045 ? by : 1;
      if (name(b) !== last) { last = name(b); along = 0; run = 0; for (let c = b; c < bands && name(c) === last; c++) run += Math.abs(R[c + 1][0] - R[c][0]); ring(at(R, b, 0), at(E, b, 0), last, 0, false); }
      for (let s = 1; s <= steps; s++) {
        along += Math.abs(R[b + 1][0] - R[b][0]) / steps;
        ring(at(R, b, s / steps), at(E, b, s / steps), last, run ? along / run : 1, b === bands - 1 && s === steps);
        const start = verts.length - 2 * M;
        for (let k = 0; k < N; k++) { const a = start + k, c = a + 1; if (flip) tris.push(a, c, a + M, c, c + M, a + M); else tris.push(a, a + M, c, c, a + M, c + M); }
      }
    }
    if (cap) { const c = verts.length - M; for (let k = 1; k < N - 1; k++) if (flip) tris.push(c, c + k, c + k + 1); else tris.push(c, c + k + 1, c + k); }
    return this.shape(verts, tris, { ...o, seam });
  }

  sheet(cols, rows, fn, paint, o) {
    const name = (j, i) => (typeof paint === 'function' ? paint(j, i) : paint), grid = [], strands = ['hair', 'beard'].includes(name(0, min(1, cols))), soft = SOFT.has(name(0, min(1, cols)));
    for (let j = 0; j <= rows; j++) { grid.push([]); for (let i = 0; i <= cols; i++) { const [v, e = v] = fn(i / cols, j / rows, j); grid[j].push([...v, ...e]); } }
    const su = soft ? (o.su ?? (cols > 1 ? 2 : 1)) : 1, sv = soft ? (o.sv ?? (rows > 1 ? (strands ? 3 : 2) : 1)) : 1, C = cols * su, V = rows * sv, closed = cols > 2 && grid.every((r) => hypot(r[0][0] - r[cols][0], r[0][1] - r[cols][1], r[0][2] - r[cols][2]) < 1e-6);
    const col = (i) => (closed ? (i + cols) % cols : min(cols, max(0, i))), verts = [], tris = [];
    const wide = hypot(...[0, 1, 2].map((x) => grid[rows][min(1, cols)][x] - grid[rows][0][x])) * cols;
    // First along the rows, then between them
    const lines = grid.map((r) => Array.from({ length: C + 1 }, (_, i) => { const I = min(cols - 1, floor(i / su)), t = i / su - I, a = r[I], b = r[I + 1]; if (!t) return a; if (t === 1) return b; const p = r[col(I - 1)], q = r[col(I + 2)]; return a.map((x, k) => spline(p[k], x, b[k], q[k], t)); }));
    for (let j = 0; j <= V; j++) for (let i = 0; i <= C; i++) {
      const J = min(rows - 1, floor(j / sv)), I = min(cols - 1, floor(i / su)), tj = j / sv - J, ti = i / su - I, A = lines[max(0, J - 1)][i], B = lines[J][i], D = lines[J + 1][i], E = lines[min(rows, J + 2)][i], p = !tj ? B : tj === 1 ? D : B.map((x, k) => spline(A[k], x, D[k], E[k], tj));
      const v = p.slice(0, 3), e = p.slice(3);
      if (strands && !o.plain) { const w = 1 + 0.014 * sin(i * 2.2 + j * 0.35) * min(1, j / 3) * (closed || i % C ? 1 : 0); v[0] *= w; v[2] *= w; } // locks
      const near = name(round(J + tj), round(I + ti)), a = PAINT[name(J, round(I + ti))], b = PAINT[name(min(rows, J + 1), round(I + ti))];
      verts.push({ v, e, paint: a !== b && tj > 0 && tj < 1 ? a + 128 * b + tj * 0.99 : near, f: [o.plain ? 4 : o.kind ?? OF[near] ?? 0, (i / C) * wide, j / V, v[1]] });
    }
    for (let j = 0; j < V; j++) for (let i = 0; i < C; i++) { const a = j * (C + 1) + i, b = a + C + 1; tris.push(a, a + 1, b, a + 1, b + 1, b); }
    return this.shape(verts, outward(verts, tris, closed), { ...o, split: o.split && (o.split * sv + 1) * (C + 1), seam: closed ? Array.from({ length: V + 1 }, (_, j) => [j * (C + 1), j * (C + 1) + C]) : undefined });
  }

  /** Round string through points, thinning out. `open` the same points of the open hand. */
  rope(points, radii, paint, o, { n = 5, open = null, evil = null, kind = 0, end: last = paint, thin = kind === 5 ? 0.4 : 1 } = {}) {
    const frame = (list, i) => { const a = list[max(0, i - 1)], b = list[min(list.length - 1, i + 1)], d = b.map((x, k) => x - a[k]), l = hypot(...d) || 1, t = d.map((x) => x / l), s = Math.abs(t[2]) < 0.9 ? [t[1], -t[0], 0] : [0, t[2], -t[1]], m = hypot(...s) || 1, u = s.map((x) => x / m); return [u, [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]]; };
    const verts = [], tris = [], place = (list, i, k, r) => { const [u, w] = frame(list, i), a = (k / n) * PI * 2; return list[i].map((x, c) => x + (u[c] * cos(a) + w[c] * sin(a)) * r); };
    points.forEach((_, i) => { for (let k = 0; k < n; k++) { const v = place(points, i, k, radii[i]), q = open && place(open, i, k, radii[i]); verts.push({ v, e: evil ? place(evil, i, k, radii[i] * thin) : v, paint: i === points.length - 1 ? last : paint, f: q ? [2, ...q.map((x, c) => x - v[c])] : [kind, i * 0.02, k / n, v[1]] }); } });
    for (let i = 0; i < points.length - 1; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + ((k + 1) % n); tris.push(a, a + n, b, b, a + n, b + n); }
    const end = (points.length - 1) * n; for (let k = 1; k < n - 1; k++) tris.push(end, end + k + 1, end + k);
    return this.shape(verts, outward(verts, tris, true), o);
  }
}
