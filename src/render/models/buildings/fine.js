// Finer forms for near models: round things get as many sides as their size asks for, clumps become leaves, boxes learn where their edges are.
// Only the near version is built with fine.on; the far version comes from the plain model, so nothing here costs a triangle in the distance.
// Nothing in this file may use the dice of a builder: near and far must fall alike.

import * as T from 'three';
import { bloom, leafy, plantOf } from './plants.js';

export * from './plants.js';

const { abs, acos, cos, hypot, max, min, PI, round, sin, sqrt } = Math, TAU = PI * 2;

/** on: build the fine form now · error: how far a chord may lie inside its circle, in metres · cards: plants get leaves with a cut-out shape, not on low quality */
export const fine = { on: false, error: 0.006, cards: true };
/** Buildings with very many round things get by with coarser ones (error in metres), so that no near model grows without bound. */
const COARSER = { tower: 0.009, well: 0.003, fountain: 0.0045, wonder_worldtree: 0.0105, pen: 0.0138, villa: 0.028, tavern: 0.02, cottage: 0.0125, manor: 0.02, altar: 0.0075, temple: 0.0092, hut: 0.007, university: 0.0125, house: 0.014, wonder_storm: 0.0073, graveyard: 0.009, retirement: 0.009, market_plants: 0.02, amphitheatre: 0.007 };
export const errorOf = (type) => COARSER[type] ?? 0.006;
/** Run fn with or without fine forms. */
export function withFine(on, fn) { const was = fine.on; fine.on = on; try { return fn(); } finally { fine.on = was; } }

/** Sides for a circle of radius r (metres) that had n. */
export const sides = (r, n, error = fine.error) => max(n, min(30, round(PI * sqrt(r / (2 * error)))));

// ---------------------------------------------------------------- round bodies that can be made again

/** Remember how g was made. finer(size) builds it again for a scale of size [x, y, z]; whatever moved g since then is repeated. */
function again(g, make) {
  let moved = null; const apply = g.applyMatrix4;
  g.applyMatrix4 = function (m) { moved = moved ? m.clone().multiply(moved) : m.clone(); return apply.call(this, m); };
  g.finer = (size) => { const f = make(size); if (!f) return null; if (moved) f.applyMatrix4(moved); return f; };
  return g;
}
/** Mesh from rows of points: p(i, j) → [x, y, z, nx, ny, nz, u, v, uMetres, vMetres, edge x, half, edge y, half] */
function sheet(nu, nv, p, out = { P: [], N: [], U: [], M: [], G: [], I: [] }) {
  const o = out.P.length / 3;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = p(i, j); out.P.push(q[0], q[1], q[2]); out.N.push(q[3], q[4], q[5]); out.U.push(q[6], q[7]); out.M.push(q[8], q[9]); out.G.push(q[10] ?? 0, q[11] ?? 0, q[12] ?? 0, q[13] ?? 0); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; for (const t of [[a, b, c], [b, d, c]]) { const same = (x, y) => out.P[x * 3] === out.P[y * 3] && out.P[x * 3 + 1] === out.P[y * 3 + 1] && out.P[x * 3 + 2] === out.P[y * 3 + 2]; if (!same(t[0], t[1]) && !same(t[1], t[2]) && !same(t[0], t[2])) out.I.push(...t); } }
  return out;
}
function solid({ P, N, U, M, G, I }) {
  const g = new T.BufferGeometry(), set = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n));
  set('position', P, 3); set('normal', N, 3); set('uv', U, 2); if (M) set('metres', M, 2); if (G) set('edge', G, 4); g.setIndex(I);
  return g;
}

/** Like T.CylinderGeometry. */
export function drum(rt = 1, rb = 1, h = 1, n = 32, rows = 1, open = false, from = 0, angle = TAU) {
  return again(new T.CylinderGeometry(rt, rb, h, n, rows, open, from, angle), (s) => {
    const k = (abs(s[0]) + abs(s[2])) / 2, R = max(rt, rb), r = R * k;
    if (n < 3 || (n === 3 && (r > 0.06 || !rt || !rb)) || (n === 4 && (r > 0.09 || !rt || !rb)) || (n <= 8 && r > 0.95) || r < 0.008) return null; // meant to be square or eight-sided
    const m = n < 5 ? 6 : round(max(r > 0.2 && n > 5 ? 15 : 0, sides(r, n, h * abs(s[1]) < r / 4 ? min(0.006, fine.error) : fine.error)) * angle / TAU + (angle < TAU ? 1 : 0)), slope = (rb - rt) / h, l = hypot(1, slope), H = h * abs(s[1]), at = (i) => from + (i / m) * angle, body = sheet(m, rows, (i, j) => { const a = at(i), v = j / rows, q = rb + (rt - rb) * v; return [sin(a) * q, (v - 0.5) * h, cos(a) * q, sin(a) / l, slope / l, cos(a) / l, i / m, v, (i / m) * angle * r, v * H, 0, 15, (v - 0.5) * H, H / 2]; });
    if (!open) for (const [q, y, up] of [[rt, h / 2, 1], [rb, -h / 2, -1]]) if (q > 0) sheet(m, 1, (i, j) => { const a = at(i), t = up > 0 ? 1 - j : j; return [sin(a) * q * t, y, cos(a) * q * t, 0, up, 0, 0.5 + cos(a) * t / 2, 0.5 + sin(a) * t * up / 2, sin(a) * q * t * k, cos(a) * q * t * k, t * q * k, q * k, 0, 15]; }, body);
    return solid(body);
  });
}
/** Like T.ConeGeometry. */
export const spike = (r = 1, h = 1, n = 32, rows = 1, open = false, from = 0, angle = TAU) => drum(0, r, h, n, rows, open, from, angle);

/** Like T.LatheGeometry, points as T.Vector2 or [radius, height]. Soft bends of small things become curves; sharp ones, and whole walls, keep their outline. */
export function turned(points, n = 12, from = 0, angle = TAU) {
  const pts = points.map((p) => (Array.isArray(p) ? p : [p.x, p.y]));
  return again(new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), n, from, angle), (s) => {
    const k = (abs(s[0]) + abs(s[2])) / 2, R = max(...pts.map((p) => abs(p[0]))), r = R * k; if (n < 5 || (n <= 8 && r > 0.95) || r < 0.01) return null;
    const m = round(sides(r, n) * angle / TAU), L = pts.length - 1, way = pts.slice(1).map((q, i) => { const x = q[0] - pts[i][0], y = q[1] - pts[i][1], l = hypot(x, y) || 1e-9; return [x / l, y / l, l]; });
    const bend = (i) => acos(min(1, max(-1, way[i - 1][0] * way[i][0] + way[i - 1][1] * way[i][1]))), soft = pts.map((_, i) => i > 0 && i < L && way[i - 1][2] > 1e-6 && way[i][2] > 1e-6 && bend(i) < 0.95 && max(way[i - 1][2], way[i][2]) * k < 1.1), out = { P: [], N: [], U: [], M: [], G: [], I: [] };
    const lean = (i) => { const x = way[i - 1][0] + way[i][0], y = way[i - 1][1] + way[i][1], l = hypot(x, y); return [x / l, y / l]; }; let walked = 0;
    for (let i = 0; i < L; i++) {
      const [x, y, l] = way[i]; if (l < 1e-6) continue; const A = soft[i] ? lean(i) : [x, y], B = soft[i + 1] ? lean(i + 1) : [x, y], turn = max(soft[i] ? bend(i) : 0, soft[i + 1] ? bend(i + 1) : 0), c = min(4, max(1, round(sqrt(turn * l * k / 12 / fine.error)))), row = [];
      for (let j = 0; j <= c; j++) { // Hermite between the two ends
        const t = j / c, t2 = t * t, t3 = t2 * t, a = 2 * t3 - 3 * t2 + 1, b = t3 - 2 * t2 + t, d = 3 * t2 - 2 * t3, e = t3 - t2, at = (q) => a * pts[i][q] + b * A[q] * l + d * pts[i + 1][q] + e * B[q] * l, dx = (6 * t2 - 6 * t) * (pts[i][0] - pts[i + 1][0]) + (3 * t2 - 4 * t + 1) * A[0] * l + (3 * t2 - 2 * t) * B[0] * l, dy = (6 * t2 - 6 * t) * (pts[i][1] - pts[i + 1][1]) + (3 * t2 - 4 * t + 1) * A[1] * l + (3 * t2 - 2 * t) * B[1] * l, q = hypot(dx, dy) || 1;
        row.push([max(0, at(0)), at(1), dy / q, -dx / q, (i + t) / L, (walked + l * t) * k]);
      }
      walked += l; sheet(m, c, (u, j) => { const a = from + (u / m) * angle, [q, h, nx, ny, v, w] = row[j]; return [sin(a) * q, h, cos(a) * q, sin(a) * nx, ny, cos(a) * nx, u / m, v, (u / m) * angle * r, w]; }, out);
    }
    return solid(out);
  });
}
/** Like T.SphereGeometry. */
export const globe = (r = 1, n = 18, rows = max(3, round(n * 0.6)), from = 0, angle = TAU, top = 0, down = PI) => again(new T.SphereGeometry(r, n, rows, from, angle, top, down), (s) => {
  const R = r * (abs(s[0]) + abs(s[1]) + abs(s[2])) / 3; if (R < 0.022) return null;
  const m = angle < TAU ? max(n, round(sides(R, 5, fine.error * 2) * angle / TAU)) : min(20, sides(R, n, fine.error * 2)); return new T.SphereGeometry(r, m, max(rows, round(m * 0.6 * down / PI)), from, angle, top, down);
});
/** Like T.TorusGeometry. */
export const hoop = (r = 1, t = 0.4, across = 8, n = 24, angle = TAU) => again(new T.TorusGeometry(r, t, across, n, angle), (s) => { const k = (abs(s[0]) + abs(s[1])) / 2; if (n < 5 && angle > 4 || n <= 8 && r * k > 0.95) return null; return new T.TorusGeometry(r, t, max(across, t * k > 0.02 ? min(t * k > 0.15 ? 8 : 6, sides(t * k, 5)) : across), max(n, round((r * k > 0.05 ? max(12, sides(r * k, 5)) : 9) * angle / TAU)), angle); });
/** Like T.CircleGeometry. */
export const disc = (r = 1, n = 32, from = 0, angle = TAU) => again(new T.CircleGeometry(r, n, from, angle), (s) => { const k = (abs(s[0]) + abs(s[1])) / 2; return n < 5 && angle > 4 || n <= 8 && r * k > 0.95 ? null : new T.CircleGeometry(r, max(n, round(sides(r * k, 5) * angle / TAU)), from, angle); });
/** Like T.RingGeometry. */
export const band = (r0 = 0.5, r1 = 1, n = 32, rows = 1, from = 0, angle = TAU) => again(new T.RingGeometry(r0, r1, n, rows, from, angle), (s) => { const k = (abs(s[0]) + abs(s[1])) / 2; return n < 5 && angle > 4 || n <= 8 && r1 * k > 0.95 ? null : new T.RingGeometry(r0, r1, max(n, round(sides(r1 * k, 5) * angle / TAU)), rows, from, angle); });
/** Like T.TubeGeometry, open curves only. */
export const pipe = (curve, steps, r, n = 4) => again(new T.TubeGeometry(curve, steps, r, n), (s) => { const k = r * (abs(s[0]) + abs(s[1]) + abs(s[2])) / 3, m = k < 0.012 ? n : max(n, min(7, sides(k, k < 0.03 ? 4 : 5))); const f = new T.TubeGeometry(curve, steps > 1 && steps < 24 && k > 0.02 ? round(steps * 1.3) : steps, r, m), u = f.attributes.uv, l = curve.getLength() * k / r, M = new Float32Array(u.count * 2);
  for (let i = 0; i < u.count; i++) { M[i * 2] = u.getY(i) * TAU * k; M[i * 2 + 1] = u.getX(i) * l; } f.setAttribute('metres', new T.BufferAttribute(M, 2)); return f; });

// ---------------------------------------------------------------- edges

/** Write into every corner of a box where it lies on its face: [x, half width, y, half height] in metres. The shader rounds and wears the rim. */
export function boxEdges(g, size) {
  const { widthSegments: a, heightSegments: b, depthSegments: c } = g.parameters, p = g.attributes.position, G = new Float32Array(p.count * 4); let o = 0;
  const far = (i, j) => hypot((p.getX(i) - p.getX(j)) * size[0], (p.getY(i) - p.getY(j)) * size[1], (p.getZ(i) - p.getZ(j)) * size[2]);
  for (const [nu, nv] of [[c, b], [c, b], [a, c], [a, c], [a, b], [a, b]]) {
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = o + j * (nu + 1) + i, w = far(o + j * (nu + 1), o + j * (nu + 1) + nu), h = far(o + i, o + nv * (nu + 1) + i); G.set([(i / nu - 0.5) * w, w / 2, (j / nv - 0.5) * h, h / 2], k * 4); }
    o += (nu + 1) * (nv + 1);
  }
  if (o === p.count) g.setAttribute('edge', new T.BufferAttribute(G, 4));
  return g;
}
/** Pack edges for the graphics card: 16 bit, one unit is 16 m. */
export function packEdges(E) { const o = new Int16Array(E.length); for (let i = 0; i < o.length; i++) o[i] = max(-32767, min(32767, round(E[i] / 16 * 32767))); return o; }

/** Flat faces with their own uv (metres) and edges. */
export class Faces {
  constructor() { this.P = []; this.N = []; this.U = []; this.G = []; this.I = []; this.T = []; }
  /** Strip of quads between two lines a, b of points; the front is where (along a) × (a to b) points. u0, v0: place in the picture. ends: the short sides are edges too. */
  strip(a, b, { u = 0, v = 0, ends = true, soft = false, tone = 1 } = {}) {
    const l = [0]; for (let i = 1; i < a.length; i++) l.push(l[i - 1] + (hypot(...a[i].map((q, j) => q - a[i - 1][j])) + hypot(...b[i].map((q, j) => q - b[i - 1][j]))) / 2);
    const all = l.at(-1), n = (i, j) => { const x = a[j].map((q, k) => q + b[j][k] - a[i][k] - b[i][k]), m = min(i, j), y = b[m].map((q, k) => q - a[m][k] + b[m + 1][k] - a[m + 1][k]), c = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], q = hypot(...c) || 1; return c.map((e) => e / q); };
    for (let i = 0; i + 1 < a.length; i++) {
      const o = this.P.length / 3, own = n(i, i + 1), N0 = soft && i ? n(i - 1, i + 1) : own, N1 = soft && i + 2 < a.length ? n(i, i + 2) : own;
      for (const [q, k, w, N] of /** @type {[number[], number, number, number[]][]} */ ([[a[i], i, 0, N0], [a[i + 1], i + 1, 0, N1], [b[i], i, 1, N0], [b[i + 1], i + 1, 1, N1]])) { const h = hypot(...b[k].map((e, j) => e - a[k][j])); this.P.push(...q); this.N.push(...N); this.U.push(u + l[k], v + w * h); this.G.push(ends ? l[k] - all / 2 : 0, ends ? all / 2 : 15, (w - 0.5) * h, h / 2); this.T.push(tone); }
      this.I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
    return this;
  }
  geometry() { const g = solid(/** @type {any} */ (this)); g.setAttribute('tone', new T.Float32BufferAttribute(this.T, 1)); return g; }
}

/**
 * Frame of an arched or straight opening from cut stones or boards, as strips: front, reveal and outside. Read from the left foot over the top to the right foot.
 * rise 0: straight lintel. cut: stones with joints, otherwise one board per side.
 */
export function frame(w, h, rise, t, depth, dice, { cut = true, lintel = cut ? 3 : 1, back = 0 } = {}) {
  const { rr } = dice, a = w / 2, out = new Faces(), list = [], at = (q) => (q[0] === 'l' ? [[-a, q[1]], [-a - t, q[1]]] : q[0] === 'r' ? [[a, q[1]], [a + t, q[1]]] : [[-a * cos(q[1]), h + rise * sin(q[1])], [-(a + t * q[2]) * cos(q[1]), h + (rise + t * q[2]) * sin(q[1])]]);
  const side = (s) => { const n = cut ? max(2, round(h / 0.6)) : 1, y = [0]; for (let i = 1; i < n; i++) y.push(h * (i + rr(-0.14, 0.14)) / n); y.push(h); const l = y.slice(1).map((q, i) => ({ d: rr(-0.012, 0.012), p: s === 'l' ? [['l', y[i]], ['l', q]] : [['r', q], ['r', y[i]]] })); return s === 'l' ? l : l.reverse(); };
  list.push(...side('l'));
  if (rise) { const n = cut ? max(5, min(11, round(PI * (a + rise + t) / 2 / 0.3) | 1)) : 1, m = cut ? 2 : 12; for (let i = 0; i < n; i++) { const key = cut && i === n >> 1; list.push({ key, d: key ? 0.03 : rr(-0.012, 0.012), p: [...Array(m + 1)].map((_, j) => ['o', PI * (i + j / m) / n, key ? 1.22 : 1]) }); } }
  else for (let i = 0; i < lintel; i++) { const n = lintel, key = n > 2 && i === n >> 1, X = (e) => (e / n - 0.5) * 2, foot = (x) => (abs(x) === 1 ? x * a : x * a * 0.72), top = (x) => (abs(x) === 1 ? x * (a + t) : x * a * 1.05), up = key ? 1.2 : 1, l = X(i), r = X(i + 1), mid = l < 0 && r > 0; list.push({ key, d: key ? 0.025 : rr(-0.01, 0.01), p: (mid ? [l, 0, r] : [l, r]).map((x) => ['x', [foot(x), h], [top(x), h + t * up]]) }); }
  list.push(...side('r'));
  const spot = (q) => (q[0] === 'x' ? [q[1], q[2]] : at(q)), G = cut ? 0.006 : 0, base = [];
  for (const { d, p } of list) {
    const q = p.map(spot), D = depth + d, z = (l, e) => l.map((c) => [c[0], c[1], e]), I = q.map((c) => c[0]), O = q.map((c) => c[1]), u = rr(0, 3), v = rr(0, 3), tone = cut ? rr(0.9, 1.08) : 1, soft = p.length > 2 && !!rise;
    const pull = (l) => { const k = l.map((c) => [...c]); for (const [e, n] of [[0, 1], [l.length - 1, l.length - 2]]) { const x = l[n][0] - l[e][0], y = l[n][1] - l[e][1], b = hypot(x, y) || 1; k[e][0] += x / b * G; k[e][1] += y / b * G; } return k; };
    out.strip(z(pull(I), D), z(pull(O), D), { u, v, tone }); out.strip(z(I, back), z(I, D), { u, v: v + 0.5, tone: tone * 0.94, soft }); out.strip(z(O, D), z(O, 0), { u, v: v + t, tone, soft }); base.push(...(base.length ? q.slice(1) : q));
  }
  if (cut) out.strip(base.map((c) => [...c[0], depth - 0.022]), base.map((c) => [...c[1], depth - 0.022]), { ends: false, tone: 0.5 });
  return out.geometry();
}
/** Ring of cut stones around a round arch of half width a that springs from y = h; s: 1 looks to +z, -1 to -z. */
export function ringStones(a, h, rise, t, z, s, dice) {
  const { rr } = dice, out = new Faces(), n = max(5, min(11, round(PI * (a + rise) / 2 / 0.3) | 1));
  for (let i = 0; i < n; i++) {
    const key = i === n >> 1, D = s * (z + (key ? 0.05 : rr(0.022, 0.034))), up = t * (key ? 1.25 : 1), m = 2, I = [], O = [];
    for (let j = 0; j <= m; j++) { const e = (j === 0 ? 0.006 : j === m ? -0.006 : 0) / (a + t), q = PI * (i + j / m) / n; I.push([-s * a * cos(q + e), h + rise * sin(q + e)]); O.push([-s * (a + up) * cos(q + e), h + (rise + up) * sin(q + e)]); }
    const at = (l, e) => l.map((c) => [c[0], c[1], e]), o = { u: rr(0, 3), v: rr(0, 3), tone: rr(0.9, 1.08) };
    out.strip(at(I, D), at(O, D), o); out.strip(at(O, D), at(O, s * z), o);
  }
  return out.geometry();
}
/** Width of a tile in the picture of the roof: ten in 1.95 m. */
const TILE = 0.195;
/**
 * Last row of round tiles along an eave, in relief, each on the tile of the picture below it. at(x, v) → point of the roof x along the eave
 * and v up the slope; up: away from the roof; the uv of the roof are x and v.
 */
export function eaves(half, at, up) {
  const P = [], N = [], U = [], C = [], n = 4, a = at(0, 0), b = at(0, 0.3), e = at(0.1, 0), down = a.map((v, i) => v - b[i]), l = hypot(...down), d = down.map((v) => v / l), side = e.map((v, i) => (v - a[i]) * 10);
  const flip = (side[1] * d[2] - side[2] * d[1]) * up[0] + (side[2] * d[0] - side[0] * d[2]) * up[1] + (side[0] * d[1] - side[1] * d[0]) * up[2] > 0, put = (l) => { for (const [p, m, u, t] of flip ? [l[0], l[2], l[1]] : l) { P.push(...p); N.push(...m); U.push(...u); C.push(t); } };
  for (let i = Math.ceil(-half / TILE - 0.3); (i + 0.7) * TILE < half; i++) {
    const mid = (i + 0.5) * TILE, row = (v, r, rise, tone) => [...Array(n + 1)].map((_, j) => { const q = (j / n - 0.5) * PI, x = mid + sin(q) * r, h = 0.012 + cos(q) * rise, p = at(max(-half, min(half, x)), v); return [p.map((c, k) => c + up[k] * h), side.map((c, k) => c * sin(q) + up[k] * cos(q)), [x, max(0.01, v)], tone * (0.72 + 0.28 * cos(q))]; });
    const low = row(-0.05, TILE / 2, 0.062, 1.12), high = row(0.29, TILE / 2, 0.036, 1), c = at(mid, -0.03), dark = [c, d, [mid, 0.03], 0.22];
    for (let j = 0; j < n; j++) { put([low[j], low[j + 1], high[j + 1]]); put([low[j], high[j + 1], high[j]]); put([dark, [low[j + 1][0], d, low[j + 1][2], 0.85], [low[j][0], d, low[j][2], 0.85]]); }
  }
  const g = new T.BufferGeometry(); for (const [k, v, m] of /** @type {[string, number[], number][]} */ ([['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['tone', C, 1]])) g.setAttribute(k, new T.Float32BufferAttribute(v, m));
  return g;
}
/** The plain form g for the far version, in the near one a blossom of its size. */
export const blossom = (g, kind) => (leafy() ? bloom(kind) : g);
/** Round fruit; the plain form is an octahedron. */
export const fruit = (g = new T.OctahedronGeometry(1, 0), r = 1) => (fine.on ? globe(r, 10) : g);

/** The fine form of a piece, or the piece itself. green: its good colour is that of leaves; flower: it is a colour of blossoms. */
export function refine(g, size, green, seed = 0, flower = false) {
  if (g.finer) { const f = g.finer(size); if (!f) return g; if (g.uvBy) { const u = f.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * g.uvBy[0], u.getY(i) * g.uvBy[1]); } return f; }
  return plantOf(g, size, green, seed, flower) ?? g;
}

// Short names with the defaults of kit/geometry.js
export const cyl = (a, b, h, n = 14) => drum(a, b, h, n);
export const cone = (r, h, n = 10) => spike(r, h, n);
export const lathe = (pts, n = 12) => turned(pts, n);
export const sph = (r = 1, n = 18) => globe(r, n, round(n * 0.7));
