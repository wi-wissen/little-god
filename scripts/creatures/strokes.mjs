// What the drawing knows about the hair: how far it reaches (outline), which way it runs (strokes) and how it looks (picture for the locks).
import { abs, add, clamp, cos, cross, dot, edgeDistance, floor, hypot, max, min, mix, PI, raster, sin, smooth, sub, unit } from './math.mjs';
import { camera, nodded } from './shape.mjs';

/** Place on the picture of a view; his left side is drawn nowhere, it mirrors the right one. */
const place = (A, v) => { const C = (q) => camera(A, v)(q), nod = A.views[v].nod ?? 0; return (p) => { const q = v === 'side' && p[0] > 0 ? [-p[0], p[1], p[2]] : p; return C(nod ? nodded(A, nod, q) : q); }; };
const LOOK = { front: [0, 0, 1], head: [0, 0, 1], back: [0, 0, -1] }, facing = (v, p, o) => (v === 'side' ? abs(o[0]) : dot(LOOK[v], o));

/**
 * The volume of the hair as distances from its middle, stretched until its outline lies on the drawn one, wherever the drawn outline is hair and not body.
 * @param {any} H volume of the eggs
 */
export function fitted(H, m, A, V, say, ears = []) {
  const R = 36, C = 72, c = m.middle, T = new Float32Array((R + 1) * C), ray = (i, j) => { const a = i / R * PI, b = j / C * 2 * PI; return [sin(a) * sin(b), cos(a), sin(a) * cos(b)]; };
  for (let i = 0; i <= R; i++) for (let j = 0; j < C; j++) { const u = ray(i, j); let r0 = 0, r1 = 500; for (let n = 0; n < 24; n++) { const r = (r0 + r1) / 2; if (H.f(add(c, u, r)) < 0) r0 = r; else r1 = r; } T[i * C + j] = r0; }
  const far = (u) => { const i = Math.acos(clamp(u[1], -1, 1)) / PI * R, j = ((Math.atan2(u[0], u[2]) / (2 * PI) + 1) % 1) * C, a = min(R - 1, floor(i)), b = floor(j) % C, s = i - a, t = j - floor(j), q = (b + 1) % C; return (T[a * C + b] * (1 - t) + T[a * C + q] * t) * (1 - s) + (T[(a + 1) * C + b] * (1 - t) + T[(a + 1) * C + q] * t) * s; };
  const views = (m.fit ?? ['front', 'side', 'back']).filter((v) => V[v]), N = 96, over = m.lift * (m.over ?? 0.8), miss = {};
  for (let round = 0; round < 6; round++) for (const v of views) {
    const e = V[v], C2 = place(A, v), o = C2(c), k = A.views[v].k ?? 1, half = v === 'side', bins = new Float32Array(N), drawn = new Float32Array(N).fill(-1), { w, h } = e.pic;
    const bin = (x, y) => ((Math.atan2(y, x) / (2 * PI) + 1) % 1) * N;
    for (let i = 0; i <= R; i++) for (let j = 0; j < C; j++) { const u = ray(i, j); if (half && u[0] > 0) continue; const p = C2(add(c, u, T[i * C + j])), x = p[0] - o[0], y = p[1] - o[1], b = floor(bin(x, y)) % N; bins[b] = max(bins[b], hypot(x, y)); }
    for (let b = 0; b < N; b++) { const a = (b + 0.5) / N * 2 * PI, dx = cos(a), dy = sin(a); let last = 0; for (let r = 8 * k; r < 420 * k; r += k) { const x = floor(o[0] + dx * r), y = floor(o[1] + dy * r); if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) { last = -1; break; } if (e.edge[y * w + x] > 0) break; last = r; } if (last < 0 || (m.below && o[1] + dy * last < C2([0, m.below, c[2]])[1]) || (m.above && o[1] + dy * last > C2([0, m.above, c[2]])[1])) continue; /* over `below` the outline belongs to the ears, under `above` to the arms */ // where the body lies behind the edge, it is not the edge of the hair
      const near = (q) => { const x = floor(o[0] + dx * q), y = floor(o[1] + dy * q); return x > 0 && y > 0 && x < w && y < h && e.Z[y * w + x] > -1e8; }; if (near(last - 9 * k)) continue; drawn[b] = last; }
    let s = 0, n = 0; const scale = new Float32Array(N).fill(1); for (let b = 0; b < N; b++) if (drawn[b] > 0 && bins[b] > 0) { s += abs(drawn[b] - bins[b] - over * k) / k; n++; scale[b] = clamp((drawn[b] - over * k) / bins[b], 0.8, 1.3); } if (n) miss[v] = [...(miss[v] ?? []), +(s / n).toFixed(1)];
    const soft = scale.map((_, b) => { let x = 0, y = 0; for (let d = -3; d <= 3; d++) { const q = 1 / (1 + d * d * 0.5); x += scale[(b + d + N) % N] * q; y += q; } return x / y; });
    const t = T.slice(); for (let i = 0; i <= R; i++) for (let j = 0; j < C; j++) { const u = ray(i, j), p = C2(add(c, u, t[i * C + j])), x = p[0] - o[0], y = p[1] - o[1], b = bin(x, y), b0 = floor(b - 0.5 + N) % N, f = b - 0.5 - floor(b - 0.5), q = soft[b0] * (1 - f) + soft[(b0 + 1) % N] * f, flat = half ? hypot(u[1], u[2]) : hypot(u[0], u[1]); T[i * C + j] = t[i * C + j] * (1 + (q - 1) * flat ** 3); }
    for (let r = 0; r < 1; r++) { const q = T.slice(); for (let i = 1; i < R; i++) for (let j = 0; j < C; j++) T[i * C + j] = (q[i * C + j] * 4 + q[(i - 1) * C + j] + q[(i + 1) * C + j] + q[i * C + (j + 1) % C] + q[i * C + (j + C - 1) % C]) / 8; }
  }
  // the crown lies lower than its outline: the tuft stands above it
  if (m.crown) for (let i = 0; i <= R; i++) for (let j = 0; j < C; j++) T[i * C + j] *= 1 - m.crown * smooth(0.55, 0.95, cos(i / R * PI));
  if (m.keep) for (let i = 0; i <= R; i++) for (let j = 0; j < C; j++) T[i * C + j] *= 0.72 + 0.28 * m.keep(add(c, ray(i, j), T[i * C + j]));
  // the ears stay free: nothing of the volume stands before them
  for (const [e, r] of ears) for (let i = 0; i <= R; i++) for (let j = 0; j < C; j++) { const u = ray(i, j), d = sub(e, c), t = dot(d, u), w = hypot(...sub(d, u.map((x) => x * t))); const near = m.behind ? 1 - smooth(m.behind[0], m.behind[1], e[2] - (c[2] + u[2] * t)) : 1; /* behind: hair that passes so far behind the ear may reach beyond it */ if (t > 0 && w < r) T[i * C + j] = min(T[i * C + j], (t - Math.sqrt(r * r - w * w) * 0.35) * near + T[i * C + j] * (1 - near)); }
  // puff: wider at the sides above the neck than any drawn view asks for (the camera comes closer than the drawing)
  if (m.puff) for (let i = 0; i <= R; i++) for (let j = 0; j < C; j++) { const u = ray(i, j); const [k, a0, a1, b0, b1] = Array.isArray(m.puff) ? m.puff : [m.puff, -0.15, 0.2, 9, 10]; T[i * C + j] *= 1 + k * u[0] * u[0] * smooth(a0, a1, u[1]) * (1 - smooth(b0, b1, u[1])) * smooth(0.45, -0.1, u[2]); }
  // out: seen from the front the ears stand out of the volume: towards an ear it ends at so many of its radii from its middle
  if (m.out != null) for (const [e, r] of ears) for (let i = 0; i <= R; i++) for (let j = 0; j < C; j++) { const u = ray(i, j), t0 = T[i * C + j], x = u[0] * t0, y = u[1] * t0, ex = e[0] - c[0], ey = e[1] - c[1], l = hypot(ex, ey), along = (x * ex + y * ey) / l, off = abs(x * ey - y * ex) / l, lim = l + r * m.out; if (along > lim) T[i * C + j] = t0 * (1 - (1 - lim / along) * (1 - smooth(r * 0.8, r * 2.6, off)) * smooth(e[2] - r * 3.2, e[2] - r * 1.6, c[2] + u[2] * t0)); }
  // slope [low, high, share]: over the forehead the volume sinks into the skin instead of ending as a shelf
  if (m.slope) for (let i = 0; i <= R; i++) for (let j = 0; j < C; j++) { const u = ray(i, j), p = add(c, u, T[i * C + j]); T[i * C + j] *= 1 - m.slope[2] * smooth(m.slope[1], m.slope[0], p[1]) * smooth(A.J.head[2] + 10, A.J.head[2] + 45, p[2]) * smooth(m.face[1][0] * 1.1, m.face[1][0] * 0.7, abs(p[0])) * +(p[1] > m.face[0][1]); }
  // brow: below this height the volume leaves the forehead free
  if (m.brow) { const [f, r] = m.face; for (let i = 0; i <= R; i++) for (let j = 0; j < C; j++) { const u = ray(i, j), end = T[i * C + j]; for (let q = 10; q < end; q += 2) { const p = add(c, u, q); if (p[2] > A.J.head[2] + 10 && p[1] < m.brow - 0.0012 * p[0] * p[0] && p[1] > f[1] && abs(p[0] - f[0]) < r[0]) { T[i * C + j] = q; break; } } } }
  // seen from the front an ear stands free as well: the volume ends where it would cover it
  if (m.behind) for (const [e, r] of ears) for (let i = 0; i <= R; i++) for (let j = 0; j < C; j++) { const u = ray(i, j), end = T[i * C + j]; for (let q = 20; q < end; q += 2) { const p = add(c, u, q); if (p[2] > e[2] - r * 0.25 && hypot(p[0] - e[0], p[1] - e[1]) < r * 1.02) { T[i * C + j] = q; break; } } }
  if (m.behind) for (let n = 0; n < 3; n++) { const q = T.slice(); for (let i = 1; i < R; i++) for (let j = 0; j < C; j++) { const mean = (q[(i - 1) * C + j] + q[(i + 1) * C + j] + q[i * C + (j + 1) % C] + q[i * C + (j + C - 1) % C]) / 4; if (mean < q[i * C + j] - 4) T[i * C + j] = mix([q[i * C + j]], [mean], 0.6)[0]; } } // no steps where something was cut away
  say(A.name, 'hair against the drawn outline, mean miss (px)', JSON.stringify(Object.fromEntries(Object.entries(miss).map(([v, l]) => [v, [l[0], l.at(-1)]]))));
  const f = (p) => { const d = sub(p, c), r = hypot(...d); return r < 1e-6 ? -99 : r - far(d.map((x) => x / r)); }, out = (p) => unit([0, 1, 2].map((k) => { const a = [0, 0, 0]; a[k] = 5; return f(add(p, a)) - f(add(p, a, -1)); }));
  return { f, out, each: H.each, B: H.B, hit: (u) => add(c, u, far(u)) };
}

/** Strokes and picture of an age. paper: red minus blue below which a bright place is paper, not hair; H: volume of the hair, needed for lie() */
export function strokes(A, V, paper = 34, deep = 7, H = null) {
  const names = Object.keys(V), at = Object.fromEntries(names.map((v) => [v, place(A, v)])), field = {};
  for (const v of names) { // paper takes the colour of the nearest hair, then the direction of the strokes by the tensor of the slopes
    const { pic, edge, k } = V[v], { w, h } = pic, n = w * h, rgba = pic.rgba.slice(), done = new Uint8Array(n); const good = Uint8Array.from({ length: n }, (_, i) => +(edge[i] < -deep * k && !(rgba[i * 4] > 140 && rgba[i * 4] - rgba[i * 4 + 2] < paper))); let list = []; for (let i = 0; i < n; i++) if (good[i]) { done[i] = 1; const x = i % w; if (!good[i - 1] || !good[i + 1] || !good[i - w] || !good[i + w]) list.push(i); }
    while (list.length) { const next = []; for (const i of list) { const x = i % w, y = (i - x) / w; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, j = Y * w + X; if (X < 0 || Y < 0 || X >= w || Y >= h || done[j]) continue; done[j] = 1; for (let c = 0; c < 3; c++) rgba[j * 4 + c] = rgba[i * 4 + c]; next.push(j); } } list = next; }
    const L = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = rgba[i * 4] * 0.3 + rgba[i * 4 + 1] * 0.59 + rgba[i * 4 + 2] * 0.11; rgba[i * 4 + 3] = 255; }
    const J = [0, 1, 2].map(() => new Float32Array(n)); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (edge[i] > -3.5 * k) continue; const a = L[i + 1] - L[i - 1], b = L[i + w] - L[i - w], g = 1 / (1 + (a * a + b * b) / 900); J[0][i] = a * a * g; J[1][i] = b * b * g; J[2][i] = a * b * g; }
    field[v] = { w, h, rgba, edge, k, J: J.map((q) => blur(q, w, h, Math.round(3.5 * k))) };
  }
  if (H) for (const v of names) { // where the drawing shows long hair: the volume, or no body at all, lies in front
    const { edge, Z, k } = V[v], { w, h } = field[v], R = 48, C = 96, P = [], tri = [], ready = new Float32Array((R + 1) * C * 3); for (let i = 0; i <= R; i++) for (let j = 0; j < C; j++) { const a = i / R * PI, b = j / C * 2 * PI; P.push(H.hit([sin(a) * sin(b), cos(a), sin(a) * cos(b)])); if (i) { const x = (i - 1) * C + j, y = (i - 1) * C + (j + 1) % C, z = i * C + j; tri.push(x, z, y, y, z, i * C + (j + 1) % C); } }
    P.forEach((p, i) => ready.set(at[v](p), i * 3)); const { z } = raster(w, h, ready, tri, undefined, false); field[v].own = edgeDistance(w, h, (i) => edge[i] < 0 && (Z[i] < -1e8 || z[i] > Z[i] - 4 * k));
  }
  /** Direction of the strokes on the picture → [x, y, how sure] */
  const stroke = (v, x, y) => { const f = field[v], i = clamp(floor(y), 0, f.h - 1) * f.w + clamp(floor(x), 0, f.w - 1), a = f.J[0][i], b = f.J[1][i], c = f.J[2][i], t = 0.5 * Math.atan2(2 * c, a - b) + PI / 2, s = a + b; return [cos(t), sin(t), s < 1 ? 0 : hypot(a - b, 2 * c) / s]; };
  const inside = (v, p) => { const [x, y, z] = at[v](p), e = V[v], { w, h } = e.pic, X = floor(x), Y = floor(y), low = v === 'head' ? A.views.head.cut - A.views.head.box[1] : h; if (X < 3 || Y < 3 || X >= w - 3 || Y >= low - 3) return 0; const j = Y * w + X; return e.edge[j] > 14 * e.k ? 0.05 : e.edge[j] > 0 ? 0.35 : e.Z[j] > z + 16 * e.k ? 0.1 : 1; };
  const score = (v, p, o) => max(0, facing(v, p, o)) ** 2 * inside(v, p) * (v === 'head' ? 1.3 : 1);
  return {
    /** The view that shows a place best */
    view(p, o) { let b = null, s = 0.02; for (const v of names) { const x = score(v, p, o); if (x > s) { s = x; b = v; } } return b; },
    /** One view for a whole lock; long: rather one that shows it at its full length; dim: what a hidden place still counts */
    best(P, O, long = false, dim = 0) { let b = names[0], s = -1; for (const v of names) { let x = 0; P.forEach((p, i) => { x += (dim ? max(0, facing(v, p, O[i])) ** 2 * max(dim, inside(v, p)) : score(v, p, O[i])) + 1e-3 * facing(v, p, O[i]); }); if (long) { let l = 0, g = 0; for (let i = 1; i < P.length; i++) { const a = at[v](P[i]), c = at[v](P[i - 1]); g += hypot(a[0] - c[0], a[1] - c[1]) / V[v].k; l += hypot(...sub(P[i], P[i - 1])); } x *= smooth(0.25, 0.85, g / l) + 0.02; } if (x > s) { s = x; b = v; } } return b; },
    /** Way of the hair d on the surface (outward o), bent into the strokes of view v */
    along(v, p, o, d) {
      const c = at[v](p), [x, y, sure] = stroke(v, c[0], c[1]), side = cross(o, d), e = 2, a = at[v](add(p, d, e)), b = at[v](add(p, side, e)), J = [(a[0] - c[0]) / e, (b[0] - c[0]) / e, (a[1] - c[1]) / e, (b[1] - c[1]) / e], D = J[0] * J[3] - J[1] * J[2], k = V[v].k; if (abs(D) < 0.25 * k * k) return d;
      let r = (J[3] * x - J[1] * y) / D, s = (J[0] * y - J[2] * x) / D; const l = hypot(r, s) || 1; r /= l; s /= l; if (r < 0) { r = -r; s = -s; } if (r < 0.2) return d; // across the hair: no stroke but the edge of a lock
      return unit(mix(d, add(d.map((q) => q * r), side, s), smooth(0.12, 0.45, sure)));
    },
    /** All views side by side; at(view, p) → place on it, 0 .. 1 */
    plate() { const h = max(...names.map((v) => field[v].h)), off = {}; let w = 0; for (const v of names) { off[v] = w; w += field[v].w; } const rgba = new Uint8Array(w * h * 4); for (const v of names) { const f = field[v]; for (let y = 0; y < h; y++) for (let x = 0; x < f.w; x++) { const i = (min(y, f.h - 1) * f.w + x) * 4, j = (y * w + off[v] + x) * 4; for (let c = 0; c < 4; c++) rgba[j + c] = f.rgba[i + c]; } } return { rgba, w, h, scale: (v) => field[v].k,
      /** How well places (0 .. 1) along a line follow the drawn strokes: 1 along, 0 across */
      agree(v, L) { let s = 0, n = 0; for (let i = 1; i < L.length; i++) { const x = L[i][0] * w - off[v], y = L[i][1] * h, a = x - (L[i - 1][0] * w - off[v]), b = y - L[i - 1][1] * h, l = hypot(a, b), t = stroke(v, x, y); if (l < 0.5) continue; s += t[2] * abs(t[0] * a + t[1] * b) / l; n += t[2]; } return n ? s / n : 1; },
      /** Places of a lock along one drawn stroke: from the middle the strokes are followed both ways, so that nothing drawn ever crosses the lock. P: middle line, wide: half width at each of its points, across: places per point, short: share of the length taken from the drawing (less = longer strokes); long: only from long hair, needs H */
      comb(v, P, wide, across, short = 0.5, long = false) { const f = field[v], D = (long && f.own) || f.edge, C = P.map((p) => at[v](p)), n = P.length, m = n >> 1, low = v === 'head' ? A.views.head.cut - A.views.head.box[1] : f.h, e = (x, y) => D[clamp(floor(y), 0, f.h - 1) * f.w + clamp(floor(x), 0, f.w - 1)], need = long ? -14 * f.k : -((deep > 7 ? deep * 1.4 : 7) * f.k + min(8, wide[m] * 0.5) * f.k), ok = (x, y) => x > 5 && y > 5 && x < f.w - 5 && y < low - 6 && e(x, y) < need;
        let [x, y] = C[m]; x = clamp(x, 6, f.w - 7); y = clamp(y, 6, low - 8); for (let i = 0; i < 60 && !ok(x, y); i++) { const a = e(x + 2, y) - e(x - 2, y), b = e(x, y + 2) - e(x, y - 2), l = hypot(a, b) || 1; x = clamp(x - a / l * 3, 6, f.w - 7); y = clamp(y - b / l * 3, 6, low - 8); }
        const len = P.slice(1).reduce((s, p, i) => s + hypot(...sub(p, P[i])), 0) / (n - 1) * f.k * short, Q = []; let d0 = [C[n - 1][0] - C[0][0], C[n - 1][1] - C[0][1]]; { const l = hypot(...d0) || 1; d0 = d0.map((q) => q / l); if (hypot(C[n - 1][0] - C[0][0], C[n - 1][1] - C[0][1]) < 6) d0 = [0, 1]; }
        const s0 = stroke(v, x, y), sg = s0[0] * d0[0] + s0[1] * d0[1] < 0 ? -1 : 1; if (s0[2] > 0.1) d0 = [s0[0] * sg, s0[1] * sg];
        for (const w of [1, -1]) { let q = [x, y], d = d0.map((c) => c * w); Q[m] = [q, d0]; for (let i = m + w; i >= 0 && i < n; i += w) { for (let h = 0; h < 4; h++) { const s = stroke(v, q[0], q[1]), g = s[0] * d[0] + s[1] * d[1] < 0 ? -1 : 1, t = s[2] * 0.6, a = d[0] * (1 - t) + s[0] * g * t, b = d[1] * (1 - t) + s[1] * g * t, l = hypot(a, b) || 1; d = [a / l, b / l]; const r = [q[0] + d[0] * len / 4, q[1] + d[1] * len / 4]; if (ok(...r)) q = r; } Q[i] = [q, d.map((c) => c * w)]; } }
        return Q.flatMap(([q, d], i) => Array.from({ length: across }, (_, j) => { const o = (j * 2 / (across - 1) - 1) * min(wide[i] * 0.8, 9) * f.k; return [(off[v] + clamp(q[0] - d[1] * o, 3, f.w - 3)) / w, clamp(q[1] + d[0] * o, 3, low - 3) / h]; })); },
      /** The very places of the drawing a lock lies on (P: all its points). What would show paper, face or ears slides into the drawn hair, first the lock as a whole, then each point. free: not only long hair */
      lie(v, P, free) { const f = field[v], low = (v === 'head' ? A.views.head.cut - A.views.head.box[1] : f.h) - 4, D = free ? f.edge : f.own ?? f.edge, rim = 9 * f.k, d = (x, y) => D[clamp(floor(y), 0, f.h - 1) * f.w + clamp(floor(x), 0, f.w - 1)] + rim, e = 3, push = (x, y) => { const s = d(x, y); if (s <= 0 && y < low && y > 4) return null; const a = d(x + e, y) - d(x - e, y), b = d(x, y + e) - d(x, y - e), l = hypot(a, b) || 1; return [-a / l * max(0, s), -b / l * max(0, s) - max(0, y - low) + max(0, 4 - y)]; };
        const C = P.map((p) => at[v](p)).map(([x, y]) => [x, y]); let mx = 0, my = 0; for (let n = 0; n < 16; n++) { let gx = 0, gy = 0, far = 0; for (const [x, y] of C) { const q = push(x + mx, y + my); if (!q) continue; const l = hypot(...q); if (l > far) { far = l; [gx, gy] = q; } } if (far < 1.5) break; const r = min(1, 5 * f.k / far) * 0.7; mx += gx * r; my += gy * r; if (hypot(mx, my) > 26 * f.k) break; }
        return C.map(([x, y]) => { x += mx; y += my; for (let n = 0; n < 8; n++) { const q = push(x, y); if (!q) break; x += q[0]; y += q[1]; } return [(off[v] + clamp(x, 3, f.w - 3)) / w, clamp(y, 3, low) / h]; }); },
      /** Place on the sheet itself */ spot: (v, x, y) => [(off[v] + x - A.views[v].box[0]) / w, (y - A.views[v].box[1]) / h],
      /** Places of a whole lock; what would lie beyond the drawn hair slides inside as one piece, so that its strokes stay together. */
      lay(v, P) { const f = field[v], C = P.map((p) => at[v](p)), low = v === 'head' ? A.views.head.cut - A.views.head.box[1] : f.h; let mx = 0, my = 0; const e = (x, y) => f.edge[clamp(floor(y), 0, f.h - 1) * f.w + clamp(floor(x), 0, f.w - 1)];
        for (let n = 0; n < 40; n++) { let worst = 0, gx = 0, gy = 0; for (const [x0, y0] of C) { const x = x0 + mx, y = y0 + my, d = e(x, y) + (deep + 2) * f.k; if (d > 0) { const a = e(x + 2, y) - e(x - 2, y), b = e(x, y + 2) - e(x, y - 2), l = hypot(a, b) || 1; gx -= a / l * d; gy -= b / l * d; worst = max(worst, d); } const o = max(0, y - low + 6) + min(0, y - 5); if (o) { gy -= o * 2; worst = max(worst, abs(o)); } } if (worst < 1) break; const l = hypot(gx, gy) || 1, q = min(6 * f.k, worst * 0.6 + 0.5); mx += gx / l * q; my += gy / l * q; }
        return C.map(([x, y]) => [(off[v] + clamp(x + mx, 3, f.w - 3)) / w, clamp(y + my, 3, low - 3) / h]); } }; },
  };
}
/** Three box blurs, nearly a bell */
function blur(q, w, h, r) { let a = q; for (let n = 0; n < 3; n++) for (const [d, len, lines, jump] of [[1, w, h, w], [w, h, w, 1]]) { const o = new Float32Array(a.length); for (let l = 0; l < lines; l++) { let s = 0; for (let i = -r; i < len; i++) { if (i + r < len) s += a[l * jump + (i + r) * d]; if (i - r - 1 >= 0) s -= a[l * jump + (i - r - 1) * d]; if (i >= 0) o[l * jump + i * d] = s / (2 * r + 1); } } a = o; } return a; }
