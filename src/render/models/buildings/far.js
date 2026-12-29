// Far versions of all buildings, made from the finished near model, so no type needs code of its own.
//   1. software pictures from all sides, good and evil: what is never seen goes (undersides, insides, backs against walls)
//   2. edges are folded, the least visible change first, measured on the good and the evil form together; small things go as a whole
//   3. all surfaces share one material: the textures of the near materials become layers of one texture array
// Corners stay on corners of the near model, so place, colour, texture and evil place are exact there.

import * as T from 'three';
import { withAlign } from '../../kit/index.js';
import { farSurfaces, surfacesWanted } from '../surfaces.js';
import { CANDLE_GLSL, candleGlow, nightGlow } from './arch.js';
import { plainUv } from '../../nature/cloth.js';
import { coverShader } from '../../nature/cover.js';

const { abs, ceil, cos, floor, max, min, PI, sin, sqrt } = Math;
export const FAR_MOST = 900, FAR_SHARE = 0.15;
/** Triangles allowed for a near model with n of them. Very small models keep a readable form. */
export const farLimit = (n) => min(FAR_MOST, max(60, floor(n * FAR_SHARE)));

// ---------------------------------------------------------------- material

const PX = 256;
/** Layers of the texture array, 0 is white. Fixed places, so that a worker without pictures numbers them alike. */
const LAYERS = ['', 'plaster', 'limewash', 'ashlar', 'grain', 'pantile', 'turf', 'glazed', 'tiles', 'signs'], REPEAT = { tiles: 0.7 };
const layerOf = (name) => max(0, LAYERS.indexOf(name ?? ''));
let array = null, material = null, canvas = null;
const painted = new Set();
/** Copy the pictures of near materials into their layers, each once. Only where there is a page. */
export function paintLayers(materials) {
  if (!farMaterial() || !array) return;
  for (const m of materials) {
    const { layer, map } = m.userData.far ?? {}, n = layerOf(layer); if (!n || !map?.image || painted.has(n)) continue;
    canvas ??= Object.assign(document.createElement('canvas'), { width: PX, height: PX });
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.setTransform(1, 0, 0, -1, 0, PX); g.imageSmoothingQuality = 'high'; g.drawImage(map.image, 0, 0, PX, PX); // v points up
    array.image.data.set(g.getImageData(0, 0, PX, PX).data, n * PX * PX * 4); array.needsUpdate = true; painted.add(n);
  }
}
/** Attributes: color and aDark as in arch.js; aFar: layer + 32 * kind of surface, light when good (-1: window). */
export function farMaterial() {
  if (material) return material;
  if (typeof document !== 'undefined') {
    array = new T.DataArrayTexture(new Uint8Array(PX * PX * 4 * LAYERS.length).fill(255), PX, PX, LAYERS.length);
    Object.assign(array, { colorSpace: T.SRGBColorSpace, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, magFilter: T.LinearFilter, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
  }
  const pictures = surfacesWanted(), m = (material = withAlign(new T.MeshStandardMaterial({ roughness: 0.85, vertexColors: true, side: T.DoubleSide, userData: { id: 'far' } }))), base = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    s.uniforms.uLayers = { value: array }; s.uniforms.uNight = nightGlow; s.uniforms.uCandle = candleGlow; if (pictures) Object.assign(s.uniforms, farSurfaces.uniforms);
    s.vertexShader = `attribute vec4 aDark; attribute vec2 aFar; varying vec4 vDark; varying vec2 vFarUv; flat varying vec2 vFar; varying float vFarTop;\n${s.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
vDark = aDark; vFarUv = uv; vFar = aFar; vFarTop = normal.y;
#ifdef USE_INSTANCING_COLOR
vDark.rgb *= instanceColor.rgb;
#endif`)}`;
    s.fragmentShader = `precision highp sampler2DArray; uniform sampler2DArray uLayers; uniform float uNight; uniform float uCandle; varying vec4 vDark; varying vec2 vFarUv; flat varying vec2 vFar; varying float vFarTop;\n${pictures ? farSurfaces.glsl : ''}${s.fragmentShader
      .replace('#include <map_fragment>', 'vec3 texGood = texture(uLayers, vec3(vFarUv, mod(vFar.x, 32.0))).rgb;')
      .replace('#include <color_fragment>', `${pictures ? `int farKind = int(vFar.x + 0.5) / 32; if (uSurfaceOn > 0.5 && farKind > 0) diffuseColor.rgb = farSurface(farKind, vFarUv, vFarTop, vColor.rgb, vDark.rgb, vAlign) * (farKind == ${farSurfaces.marble} ? texGood : vec3(1.0)); else ` : ''}diffuseColor.rgb *= mix(vDark.rgb, vColor.rgb, vAlign) * texGood;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= mix(0.65, 1.0, vAlign);')
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += vFar.y < -0.5 ? vDark.w * mix(${CANDLE_GLSL}, vec3(1.0, 0.56, 0.2) * (0.1 + 1.2 * uNight), vAlign) : diffuseColor.rgb * mix(vDark.w, vFar.y, vAlign);`)}`;
    coverShader(s);
  };
  m.customProgramCacheKey = () => `${key.call(m)}|far`;
  return m;
}

// ---------------------------------------------------------------- what can be seen

/** Directions towards the viewer: [angle, height angle] */
const VIEWS = [0, 1, 2, 3, 4, 5].map((i) => [(i + 0.3) * PI / 3, i % 2 ? 0.42 : 0.75]).concat([[0.9, 1.2]]);
/** Pixels in which each triangle is seen, over all views, for corners P (3 per welded point). */
function seen(P, tri, n, out, scale) {
  const m = P.length / 3, X = new Float32Array(m), Y = new Float32Array(m), Z = new Float32Array(m);
  let depth = null, id = null;
  for (const [a, e] of VIEWS) {
    const ca = cos(a), sa = sin(a), ce = cos(e), se = sin(e); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0, j = 0; i < m; i++, j += 3) { const x = P[j], y = P[j + 1], z = P[j + 2], f = x * sa + z * ca, u = (x * ca - z * sa) * scale, v = (y * ce - f * se) * scale; X[i] = u; Y[i] = v; Z[i] = f * ce + y * se; if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v; }
    const w = ceil(x1 - x0) + 2, h = ceil(y1 - y0) + 2; if (!depth || depth.length < w * h) { depth = new Float32Array(w * h); id = new Int32Array(w * h); }
    depth.fill(-1e9, 0, w * h); id.fill(-1, 0, w * h);
    for (let t = 0; t < n; t++) {
      const A = tri[t * 3], B = tri[t * 3 + 1], C = tri[t * 3 + 2], ax = X[A] - x0, ay = Y[A] - y0, bx = X[B] - x0 - ax, by = Y[B] - y0 - ay, cx = X[C] - x0 - ax, cy = Y[C] - y0 - ay, det = bx * cy - by * cx;
      if (abs(det) < 1e-4) continue;
      const l = max(0, ceil(ax + min(0, bx, cx))), r = floor(ax + max(0, bx, cx)), d = max(0, ceil(ay + min(0, by, cy))), q = floor(ay + max(0, by, cy)); if (l > r || d > q) continue;
      const k = 1 / det, za = Z[A], zb = Z[B] - za, zc = Z[C] - za;
      for (let y = d; y <= q; y++) for (let x = l; x <= r; x++) {
        const px = x - ax, py = y - ay, s = (px * cy - py * cx) * k; if (s < 0) continue;
        const u = (bx * py - by * px) * k; if (u < 0 || s + u > 1) continue;
        const z = za + s * zb + u * zc, o = y * w + x; if (z > depth[o]) { depth[o] = z; id[o] = t; }
      }
    }
    for (let i = 0; i < w * h; i++) if (id[i] >= 0) out[id[i]]++;
  }
}

// ---------------------------------------------------------------- fewer triangles

/** Binary heap of [cost, a, b, stamp]; b = -1 stands for a whole piece. */
class Heap {
  constructor() { this.q = []; }
  push(e) { const q = this.q; let i = q.length; q.push(e); while (i) { const p = (i - 1) >> 1; if (q[p][0] <= e[0]) break; q[i] = q[p]; i = p; } q[i] = e; }
  pop() { const q = this.q, top = q[0], e = q.pop(), n = q.length; if (!n) return top; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && q[c + 1][0] < q[c][0]) c++; if (q[c][0] >= e[0]) break; q[i] = q[c]; i = c; } q[i] = e; return top; }
}
/** Add the plane through p with normal (x, y, z) and weight w to quadric i. */
function plane(Q, i, x, y, z, px, py, pz, w) { const d = -(x * px + y * py + z * pz), o = i * 10; Q[o] += w * x * x; Q[o + 1] += w * x * y; Q[o + 2] += w * x * z; Q[o + 3] += w * x * d; Q[o + 4] += w * y * y; Q[o + 5] += w * y * z; Q[o + 6] += w * y * d; Q[o + 7] += w * z * z; Q[o + 8] += w * z * d; Q[o + 9] += w * d * d; }
function error(Q, i, P, j) { const o = i * 10, x = P[j * 3], y = P[j * 3 + 1], z = P[j * 3 + 2]; return max(0, x * x * Q[o] + 2 * x * y * Q[o + 1] + 2 * x * z * Q[o + 2] + 2 * x * Q[o + 3] + y * y * Q[o + 4] + 2 * y * z * Q[o + 5] + 2 * y * Q[o + 6] + z * z * Q[o + 7] + 2 * z * Q[o + 8] + Q[o + 9]); }
const NRM = new Float64Array(4);
/** Normal of a triangle of points a, b, c in NRM, its length (twice the area) in NRM[3]. */
function normal(P, a, b, c) {
  const x = P[a * 3], y = P[a * 3 + 1], z = P[a * 3 + 2], ux = P[b * 3] - x, uy = P[b * 3 + 1] - y, uz = P[b * 3 + 2] - z, vx = P[c * 3] - x, vy = P[c * 3 + 1] - y, vz = P[c * 3 + 2] - z, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = sqrt(nx * nx + ny * ny + nz * nz), k = l > 1e-12 ? 1 / l : 0;
  NRM[0] = nx * k; NRM[1] = ny * k; NRM[2] = nz * k; NRM[3] = l;
  return l;
}

/** Which pieces touch (share a cube of that many metres, in one of two grids) and which of them can be reached from the ground. piece: triangle → its piece, below 0: not there. */
export function contacts(P, tri, n, piece, cube = 0.4) {
  const f = 1 / cube, step = cube * 0.8;
  const cells = new Map(), touch = new Map(), base = [], low = new Map(); let floorY = 1e9;
  const put = (k, c) => { const s = cells.get(k); if (s === undefined) cells.set(k, c); else if (s === c) return; else if (typeof s === 'number') { cells.set(k, [s, c]); touch.get(s).add(c); touch.get(c).add(s); } else if (!s.includes(c)) { for (const o of s) { touch.get(o).add(c); touch.get(c).add(o); } s.push(c); } };
  for (let t = 0; t < n; t++) {
    const c = piece(t); if (c < 0) continue; if (!touch.has(c)) { touch.set(c, new Set()); low.set(c, 1e9); }
    let a = tri[t * 3] * 3, b = tri[t * 3 + 1] * 3, d = tri[t * 3 + 2] * 3; const y = min(P[a + 1], P[b + 1], P[d + 1]), far = (i, j) => sqrt((P[i] - P[j]) ** 2 + (P[i + 1] - P[j + 1]) ** 2 + (P[i + 2] - P[j + 2]) ** 2);
    low.set(c, min(low.get(c), y)); floorY = min(floorY, y); if (far(b, d) >= far(a, b) && far(b, d) >= far(a, d)) [a, b, d] = [b, d, a]; else if (far(a, d) >= far(a, b)) [a, b, d] = [d, a, b]; // a → b is the longest side
    const long = far(a, b), rows = max(1, ceil(normal(P, a / 3, b / 3, d / 3) / max(long, 1e-6) / step));
    for (let i = 0; i <= rows; i++) { const v = i / rows, m = max(1, ceil(long * (1 - v) / step)); for (let j = 0; j <= m; j++) { const u = (j / m) * (1 - v), w = 1 - u - v, x = (P[a] * w + P[b] * u + P[d] * v) * f + 400, h = (P[a + 1] * w + P[b + 1] * u + P[d + 1] * v) * f + 400, z = (P[a + 2] * w + P[b + 2] * u + P[d + 2] * v) * f + 400; put((x | 0) * 1048576 + (h | 0) * 1024 + (z | 0), c); put(-((x + 0.5) | 0) * 1048576 - ((h + 0.5) | 0) * 1024 - ((z + 0.5) | 0), c); } }
  }
  for (const [c, y] of low) if (y < floorY + 0.4) base.push(c);
  const held = new Set(base); for (const c of held) for (const q of touch.get(c)) held.add(q);
  return { touch, held };
}

/** Nothing may hang in the air that stands on something in the near model: its slim supports stay, small things go with them. */
function simplify(parts, limit) {
  const plan = { keep: new Set(), drop: new Set(), last: false, sight: null, near: null };
  for (let turn = 0; ; turn++) { plan.last = turn === 6; const g = reduce(parts, limit, plan); if (g) return freePanes(g); }
}

/** Corners of all parts one after the other, with good and evil place and light as the far material wants them. */
function corners(parts) {
  const list = parts.map(({ geometry: g, material: m }) => ({ a: (g.index ? g.toNonIndexed() : g).attributes, m })), total = list.reduce((s, q) => s + q.a.position.count, 0);
  const G0 = new Float32Array(total * 3), E0 = new Float32Array(total * 3), N0 = new Float32Array(total * 3), U0 = new Float32Array(total * 2), C0 = new Float32Array(total * 3), D0 = new Float32Array(total * 4), F0 = new Float32Array(total * 2);
  let k = 0;
  for (const { a, m } of list) {
    const n = a.position.count, e = a.aEvil?.array, { layer, shade } = m.userData.far, rep = REPEAT[layer] ?? 1, good = layerOf(layer), surf = a.aSurf, wear = a.aWear;
    G0.set(a.position.array, k * 3); E0.set(a.position.array, k * 3); if (e) for (let i = 0; i < n * 3; i++) E0[k * 3 + i] += e[i];
    N0.set(a.normal.array, k * 3); for (let i = 0; i < n * 3; i++) C0[k * 3 + i] = a.color.array[i] * shade; for (let i = 0; i < n * 2; i += 2) { U0[k * 2 + i] = plainUv(a.uv.array[i]) * rep; U0[k * 2 + i + 1] = a.uv.array[i + 1] * rep; }
    for (let i = 0; i < n; i++) { const o = (k + i) * 4, d = a.aDark ?? a.color, w = d.itemSize; for (let j = 0; j < 3; j++) D0[o + j] = d.array[i * w + j] * shade; D0[o + 3] = surf ? surf.getW(i) : w > 3 ? d.array[i * w + 3] : 0; F0[o / 2] = good + 32 * (wear ? (good && wear.getX(i) >= 0 && wear.getZ(i) > 0 ? 8 + wear.getX(i) : 0) : m.userData.surface ?? 0); F0[o / 2 + 1] = surf ? surf.getZ(i) : -1; }
    k += n;
  }
  return { total, G0, E0, N0, U0, C0, D0, F0 };
}

/** One geometry of at most `limit` triangles from parts of a near model; null: plan has changed, once more. */
function reduce(parts, limit, plan) {
  const { total, G0, E0, N0, U0, C0, D0, F0 } = corners(parts);
  // Weld corners at the same place in both forms
  const size = 1 << ceil(Math.log2(total * 2)), table = new Int32Array(size).fill(-1), id = new Int32Array(total), first = [], R = (v) => Math.round(v * 2000);
  for (let i = 0; i < total; i++) {
    const j = i * 3, a = R(G0[j]), b = R(G0[j + 1]), c = R(G0[j + 2]), d = R(E0[j]), e = R(E0[j + 1]), f = R(E0[j + 2]);
    let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791) ^ Math.imul(d, 49979687) ^ Math.imul(e, 86028121) ^ Math.imul(f, 15485863)) >>> 0; h = (h ^ (h >>> 15)) & (size - 1);
    for (;; h = (h + 1) & (size - 1)) { const q = table[h]; if (q < 0) { table[h] = first.length; id[i] = first.length; first.push(i); break; } const o = first[q] * 3; if (R(G0[o]) === a && R(G0[o + 1]) === b && R(G0[o + 2]) === c && R(E0[o]) === d && R(E0[o + 1]) === e && R(E0[o + 2]) === f) { id[i] = q; break; } }
  }
  const V = first.length, G = new Float32Array(V * 3), E = new Float32Array(V * 3), n = total / 3, tri = Int32Array.from(id);
  first.forEach((o, i) => { for (let j = 0; j < 3; j++) { G[i * 3 + j] = G0[o * 3 + j]; E[i * 3 + j] = E0[o * 3 + j]; } });
  // Pieces: whatever hangs together
  const root = Int32Array.from({ length: V }, (_, i) => i), find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  for (let t = 0; t < n; t++) { const a = find(tri[t * 3]); root[find(tri[t * 3 + 1])] = a; root[find(tri[t * 3 + 2])] = a; }
  // What is seen, and how large
  let reach = 0; for (let i = 0; i < V * 3; i++) reach = max(reach, abs(G[i]), abs(E[i]));
  const scale = min(9, 110 / reach), hitG = new Uint32Array(n), hitE = new Uint32Array(n), was = tri.slice(), from0 = Int32Array.from(root, (_, i) => find(i));
  if (plan.sight) { hitG.set(plan.sight[0]); hitE.set(plan.sight[1]); } else { seen(G, tri, n, hitG, scale); seen(E, tri, n, hitE, scale); plan.sight = [hitG, hitE]; }
  const kept = new Uint8Array(V); for (const c of plan.keep) kept[c] = 1;
  const m2 = 1 / (scale * scale * VIEWS.length), shown = new Float64Array(V), alive = new Uint8Array(n), count = new Int32Array(V);
  const lit = (t) => D0[t * 12 + 3] > 0.5 || F0[t * 6 + 1] > 0.5, glass = new Uint8Array(V); for (let t = 0; t < n; t++) if (lit(t)) glass[find(tri[t * 3])] = 1;
  for (let t = 0; t < n; t++) shown[find(tri[t * 3])] += max(hitG[t], hitE[t]) * m2 * (lit(t) ? 4 : 1);
  // Pieces at the very top make the outline
  let topG = 0, topE = 0; for (let i = 1; i < V * 3; i += 3) { topG = max(topG, G[i]); topE = max(topE, E[i]); }
  const crown = new Uint8Array(V), low = new Float32Array(V).fill(1e9), high = new Float32Array(V).fill(-1e9); for (let i = 0; i < V; i++) { const c = find(i), y = E[i * 3 + 1]; low[c] = min(low[c], y); high[c] = max(high[c], y); }
  for (let i = 0; i < V; i++) if (G[i * 3 + 1] > topG * 0.88 || E[i * 3 + 1] > topE * 0.88) crown[find(i)] = 1;
  // Quadrics of both forms; hidden triangles still hold the form
  const QG = new Float64Array(V * 10), QE = new Float64Array(V * 10), edges = new Map();
  let left = 0;
  for (let t = 0; t < n; t++) {
    const a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2]; if (a === b || b === c || a === c) continue;
    let area = 0; for (const [P, Q] of [[G, QG], [E, QE]]) { const l = normal(P, a, b, c); area = max(area, l / 2); if (l > 1e-9) for (const v of [a, b, c]) plane(Q, v, NRM[0], NRM[1], NRM[2], P[a * 3], P[a * 3 + 1], P[a * 3 + 2], l / 6); }
    if (area < 1e-7) continue;
    for (const [p, q] of [[a, b], [b, c], [c, a]]) { const key = min(p, q) * V + max(p, q), o = edges.get(key); edges.set(key, o === undefined ? t * (n + 1) : o - (o % (n + 1)) + t + 1); }
    if (kept[find(a)] || (shown[find(a)] > 0 && !plan.drop.has(find(a)) && (hitG[t] + hitE[t] > 0 || area * scale * scale < 3))) { alive[t] = 1; left++; count[find(a)]++; }
  }
  const around = Array.from({ length: V }, () => []);
  for (let t = 0; t < n; t++) if (alive[t]) for (let j = 0; j < 3; j++) around[tri[t * 3 + j]].push(t);
  // Neighbouring corners of different pieces may join too, so rows of tiles and logs become one long form
  const mate = new Int32Array(V).fill(-1), grid = new Map(), CELL = 0.26, cell = (x, y, z) => ((x + 512) * 1024 + y + 512) * 1024 + z + 512, at = (i, j) => floor(G[i * 3 + j] / CELL);
  for (let i = 0; i < V; i++) if (around[i].length) { const k = cell(at(i, 0), at(i, 1), at(i, 2)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
  const apart = (P, a, b) => (P[a * 3] - P[b * 3]) ** 2 + (P[a * 3 + 1] - P[b * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[b * 3 + 2]) ** 2, unlike = (a, b) => { let d = 0; for (let j = 0; j < 3; j++) d = max(d, abs(sqrt(C0[first[a] * 3 + j]) - sqrt(C0[first[b] * 3 + j])), abs(sqrt(D0[first[a] * 4 + j]) - sqrt(D0[first[b] * 4 + j]))); return d; };
  for (let i = 0; i < V; i++) if (around[i].length) {
    let best = CELL * CELL, other = -1; const c = find(i), X = at(i, 0), Y = at(i, 1), Z = at(i, 2);
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const q of grid.get(cell(X + x, Y + y, Z + z)) ?? []) if (find(q) !== c) { const d = max(apart(G, i, q), apart(E, i, q)); if (d < best && unlike(i, q) < 0.15) { best = d; other = q; } }
    mate[i] = other;
  }
  const small = (i) => count[find(i)] <= 16 && shown[find(i)] < 0.7 && high[find(i)] - low[find(i)] < 1.25, tile = (i) => mate[i] >= 0 && small(i) && small(mate[i]);
  // Rims of what is seen must not shrink, borders between colours must not wander
  const contrast = (s, t) => { let d = F0[s * 6] === F0[t * 6] && (D0[s * 12 + 3] > 0.5) === (D0[t * 12 + 3] > 0.5) ? 0 : 0.5; for (const [A, w] of [[C0, 3], [D0, 4]]) for (let j = 0; j < 3; j++) d = max(d, abs(sqrt(A[s * 3 * w + j]) - sqrt(A[t * 3 * w + j]))); return d < 0.12 ? 0 : min(1, d * 2); };
  for (const [key, pair] of edges) { const r = floor(pair / (n + 1)), q = pair % (n + 1) - 1, t = alive[r] ? r : q, o = t === r ? q : r; if (t < 0 || !alive[t]) continue; const hold = o < 0 || !alive[o] ? (tile(floor(key / V)) && tile(key % V) ? 0 : 1) : contrast(t, o); if (!hold) continue; const a = floor(key / V), b = key % V; for (const [P, Q] of [[G, QG], [E, QE]]) { if (normal(P, tri[t * 3], tri[t * 3 + 1], tri[t * 3 + 2]) < 1e-9) continue; const x = P[b * 3] - P[a * 3], y = P[b * 3 + 1] - P[a * 3 + 1], z = P[b * 3 + 2] - P[a * 3 + 2], l = sqrt(x * x + y * y + z * z); if (l < 1e-6) continue; const nx = (y * NRM[2] - z * NRM[1]) / l, ny = (z * NRM[0] - x * NRM[2]) / l, nz = (x * NRM[1] - y * NRM[0]) / l; for (const v of [a, b]) plane(Q, v, nx, ny, nz, P[a * 3], P[a * 3 + 1], P[a * 3 + 2], l * l * 2 * hold * hold); } }
  const stamp = new Int32Array(V), heap = new Heap();
  const cost = (u, v) => sqrt(error(QG, u, G, v)) + sqrt(error(QE, u, E, v));
  const offer = (u, v) => { const a = cost(u, v), b = cost(v, u); heap.push(a <= b ? [a / 2, u, v, stamp[u] + stamp[v]] : [b / 2, v, u, stamp[u] + stamp[v]]); };
  const piece = (c) => { if (kept[c]) return; const s = shown[c] * (crown[c] ? 4 : 1); if (count[c] > 0) heap.push([(s * 2 * max(1, s)) / min(16, count[c]), c, -1, count[c]]); };
  for (const key of edges.keys()) { const p = floor(key / V), q = key % V; if (around[p].length && around[q].length && around[p].some((t) => tri[t * 3] === q || tri[t * 3 + 1] === q || tri[t * 3 + 2] === q)) offer(p, q); }
  mate.forEach((q, i) => { if (q >= 0) offer(i, q); });
  for (let i = 0; i < V; i++) if (root[i] === i) piece(i);
  const turned = (P, t, u, v) => { const a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2]; if (normal(P, a, b, c) < 1e-7) return false; const x = NRM[0], y = NRM[1], z = NRM[2]; normal(P, a === u ? v : a, b === u ? v : b, c === u ? v : c); return NRM[0] * x + NRM[1] * y + NRM[2] * z < 0.25; };
  const members = new Map(); for (let t = 0; t < n; t++) if (alive[t]) { const c = find(tri[t * 3]); if (!members.has(c)) members.set(c, []); members.get(c).push(t); }
  while (left > limit && heap.q.length) {
    const [, u, v, s] = heap.pop();
    if (v < 0) { if (count[u] !== s || kept[u]) continue; for (const t of members.get(u)) if (alive[t]) { alive[t] = 0; left--; } count[u] = 0; continue; }
    if (stamp[u] + stamp[v] !== s || !around[u].length || !around[v].length) continue;
    const c = find(v), from = find(u); if (!count[c] || !count[from]) continue;
    const stay = [], gone = []; for (const t of around[u]) if (alive[t]) (tri[t * 3] === v || tri[t * 3 + 1] === v || tri[t * 3 + 2] === v ? gone : stay).push(t);
    if ((kept[c] || kept[from]) && (c !== from || count[c] - gone.length < 8)) continue; // supports keep a form
    if (c === from && glass[c] && count[c] - gone.length === 1) continue; // half a window pane is worse than none: it stays or goes as a whole
    if ((!gone.length && c === from) || stay.some((t) => turned(G, t, u, v) || turned(E, t, u, v))) continue;
    if (c !== from) { root[from] = c; count[c] += count[from]; shown[c] += shown[from]; count[from] = 0; crown[c] |= crown[from]; kept[c] |= kept[from]; for (const t of members.get(from)) members.get(c).push(t); }
    for (const t of gone) { alive[t] = 0; left--; count[c]--; }
    for (const t of stay) { for (let j = 0; j < 3; j++) if (tri[t * 3 + j] === u) tri[t * 3 + j] = v; around[v].push(t); }
    around[u] = []; around[v] = around[v].filter((t) => alive[t]); stamp[v]++; stamp[u]++;
    for (let i = 0; i < 10; i++) { QG[v * 10 + i] += QG[u * 10 + i]; QE[v * 10 + i] += QE[u * 10 + i]; }
    const near = new Set(); for (const t of around[v]) for (let j = 0; j < 3; j++) { const q = tri[t * 3 + j]; if (q !== v) near.add(q); }
    for (const q of near) offer(v, q);
    piece(c);
  }
  // What hangs in the air now, but not in the near model?
  plan.near ??= [G, E].map((P) => contacts(P, was, n, (t) => (was[t * 3] === was[t * 3 + 1] || was[t * 3 + 1] === was[t * 3 + 2] ? -1 : from0[was[t * 3]])));
  let again = false; const BIG = 4, turns = plan.last ? 4 : 1; // m² seen
  for (let k = 0; k < turns; k++) { const there = new Set(), now = new Map(); for (let t = 0; t < n; t++) if (alive[t]) { const c = find(tri[t * 3]), o = from0[was[t * 3]]; there.add(o); if (!now.has(c)) now.set(c, new Set()); now.get(c).add(o); }
  [G, E].forEach((P, f) => {
    const { touch, held } = plan.near[f], far = contacts(P, tri, n, (t) => (alive[t] ? find(tri[t * 3]) : -1), 0.8), safe = new Set(); for (const c of far.held) for (const o of now.get(c)) safe.add(o);
    for (const c of far.touch.keys()) if (!far.held.has(c)) {
      const own = [...now.get(c)]; if (!own.some((o) => held.has(o))) continue;
      const size = own.reduce((s, o) => s + shown[o], 0), next = new Set(own.flatMap((o) => [...touch.get(o)])); 
      let legs = [...next].filter((o) => !there.has(o) && !plan.drop.has(o) && shown[o] > 0 && [...touch.get(o)].some((q) => safe.has(q)));
      legs = legs.filter((o) => !plan.keep.has(o)).sort((a, b) => high[b] - low[b] - high[a] + low[a]).slice(0, 4);
      if (!legs.length && size >= 0.5) { const back = new Map(own.map((o) => [o, -1])); let end = -1; for (const [o] of back) { if (safe.has(o)) { end = o; break; } for (const q of touch.get(o)) if (!back.has(q)) back.set(q, o); } for (let o = back.get(end) ?? -1; o >= 0 && !own.includes(o); o = back.get(o)) if (!there.has(o)) legs.push(o); } // a chain, link by link
      legs = legs.filter((o) => !plan.keep.has(o)); if (!legs.length && size >= BIG) continue;
      if (!legs.length && size >= 0.5 && !plan.last && [...next].some((o) => there.has(o) && !safe.has(o) && !own.includes(o) && shown[o] > size)) continue; // stands on something larger that gets its own supports back first
      again = true;
      if (size < 0.5 || (!legs.length && size < BIG) || plan.last) { for (const o of own) { plan.drop.add(o); plan.keep.delete(o); } for (let t = 0; t < n; t++) if (plan.last && alive[t] && find(tri[t * 3]) === c) { alive[t] = 0; left--; } } else for (const o of legs) { plan.keep.add(o); plan.drop.delete(o); }
    }
  });
  }
  if (again && !plan.last) return null;
  return write({ tri, alive, left, id, G, E, G0, E0, N0, U0, C0, D0, F0, n });
}

/** Corners get light and colour from the near corner at their place that looks the same way, the texture goes on as on the near triangle. */
function write({ tri, alive, left, id, G, E, G0, E0, N0, U0, C0, D0, F0, n }) {
  const m = left * 3, P = new Float32Array(m * 3), N = new Float32Array(m * 3), U = new Float32Array(m * 2), C = new Float32Array(m * 3), D = new Float32Array(m * 4), F = new Float32Array(m * 2), A = new Float32Array(m * 3);
  const used = new Map(); for (let t = 0; t < n; t++) if (alive[t]) for (let j = 0; j < 3; j++) used.set(tri[t * 3 + j], []);
  for (let i = 0; i < id.length; i++) used.get(id[i])?.push(i);
  // Another colour than the triangle had: stripes stay sharp
  const off = (q, i) => { let d = 0; for (const [A, w] of [[C0, 3], [D0, 4]]) for (let j = 0; j < 3; j++) d = max(d, abs(sqrt(A[q * w + j]) - sqrt((A[i * w + j] + A[(i + 1) * w + j] + A[(i + 2) * w + j]) / 3))); return d > 0.12 ? 2 * d : 0; };
  let o = 0;
  for (let t = 0; t < n; t++) if (alive[t]) {
    const i = t * 3, gl = normal(G, tri[i], tri[i + 1], tri[i + 2]), form = gl > 1e-6 ? G : E, near = gl > 1e-6 ? G0 : E0; if (gl <= 1e-6) normal(E, tri[i], tri[i + 1], tri[i + 2]);
    const fx = NRM[0], fy = NRM[1], fz = NRM[2];
    // Solve the texture over the plane of the near triangle
    const e = (a, b) => [0, 1, 2].map((q) => near[(i + a) * 3 + q] - near[(i + b) * 3 + q]), e1 = e(1, 0), e2 = e(2, 0), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], d11 = dot(e1, e1), d12 = dot(e1, e2), d22 = dot(e2, e2), det = d11 * d22 - d12 * d12;
    for (let j = 0; j < 3; j++, o++) {
      const v = tri[i + j]; let best = -2, w = i + j;
      for (const q of used.get(v)) { const s = N0[q * 3] * fx + N0[q * 3 + 1] * fy + N0[q * 3 + 2] * fz - (F0[q * 2] === F0[i * 2] ? 0 : 1) - off(q, i); if (s > best) { best = s; w = q; } }
      for (let q = 0; q < 3; q++) { P[o * 3 + q] = G[v * 3 + q]; A[o * 3 + q] = E[v * 3 + q] - G[v * 3 + q]; C[o * 3 + q] = C0[w * 3 + q]; } const bend = N0[w * 3] * fx + N0[w * 3 + 1] * fy + N0[w * 3 + 2] * fz > 0.4, own = off(w, i) > 0;
      for (let q = 0; q < 3; q++) { N[o * 3 + q] = bend ? N0[w * 3 + q] : [fx, fy, fz][q]; if (own) C[o * 3 + q] = C0[(i + j) * 3 + q]; } if (own) w = i + j;
      for (let q = 0; q < 4; q++) D[o * 4 + q] = D0[w * 4 + q]; F[o * 2] = F0[i * 2]; F[o * 2 + 1] = F0[i * 2 + 1]; D[o * 4 + 3] = D0[i * 4 + 3];
      let s = 0, r = 0; if (det > 1e-12) { const x = [0, 1, 2].map((q) => form[v * 3 + q] - near[i * 3 + q]), a = dot(x, e1), b = dot(x, e2); s = (a * d22 - b * d12) / det; r = (b * d11 - a * d12) / det; }
      for (let q = 0; q < 2; q++) U[o * 2 + q] = U0[i * 2 + q] + s * (U0[(i + 1) * 2 + q] - U0[i * 2 + q]) + r * (U0[(i + 2) * 2 + q] - U0[i * 2 + q]);
    }
  }
  const g = new T.BufferGeometry(); for (const [name, a, q] of /** @type {[string, Float32Array, number][]} */ ([['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3], ['aEvil', A, 3], ['aDark', D, 4], ['aFar', F, 2]])) g.setAttribute(name, new T.BufferAttribute(a, q));
  return g;
}

const LIT = 0.5, OUT = 0.3, SPOTS = [[1 / 3, 1 / 3], [0.06, 0.06], [0.88, 0.06], [0.06, 0.88], [0.47, 0.06], [0.06, 0.47], [0.47, 0.47]];
/** With few triangles a wall may come to lie a little before its windows and cut them in half: panes move out until they are free, good and evil each by itself. Changes g. */
export function freePanes(g) {
  const { position: { array: P }, aEvil: { array: A }, aDark: { array: D }, aFar: { array: F } } = g.attributes, n = P.length / 9, lit = [], root = new Map(), find = (k) => { while (root.get(k) !== k) k = root.get(k); return k; }, key = (i) => `${Math.round(P[i * 3] * 500)},${Math.round(P[i * 3 + 1] * 500)},${Math.round(P[i * 3 + 2] * 500)}`;
  for (let t = 0; t < n; t++) if (D[t * 12 + 3] > LIT || F[t * 6 + 1] > LIT) { lit.push(t); const k = [0, 1, 2].map((j) => key(t * 3 + j)); for (const q of k) if (!root.has(q)) root.set(q, q); root.set(find(k[1]), find(k[0])); root.set(find(k[2]), find(k[0])); }
  if (!lit.length) return g;
  const panes = new Map(); for (const t of lit) { const k = find(key(t * 3)); if (!panes.has(k)) panes.set(k, []); panes.get(k).push(t); } const glass = new Set(lit), move = new Map([...panes.values()].map((l) => [l, [null, null]]));
  for (const evil of [0, 1]) {
    const T = []; for (let t = 0; t < n; t++) { const o = t * 9, c = (j) => P[o + j] + (evil ? A[o + j] : 0), p = [c(0), c(1), c(2)], u = [c(3) - p[0], c(4) - p[1], c(5) - p[2]], v = [c(6) - p[0], c(7) - p[1], c(8) - p[2]], N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = sqrt(N[0] ** 2 + N[1] ** 2 + N[2] ** 2); T.push(l > 1e-7 ? { p, u, v, N: N.map((x) => x / l), glass: glass.has(t) } : null); }
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    for (const [list, to] of move) {
      let far = 0, way = null, most = 0;
      for (const t of list) { const q = T[t]; if (!q) continue; way ??= q.N; for (const [x, y] of SPOTS) { const o = [0, 1, 2].map((j) => q.p[j] + q.u[j] * x + q.v[j] * y);
        for (const w of T) { if (!w || w.glass) continue; const face = dot(w.N, q.N); if (face < 0.6) continue; const k = (dot(w.N, w.p) - dot(w.N, o)) / face; if (k <= far || k > OUT) continue; const h = [0, 1, 2].map((j) => o[j] + q.N[j] * k - w.p[j]), uu = dot(w.u, w.u), uv = dot(w.u, w.v), vv = dot(w.v, w.v), hu = dot(h, w.u), hv = dot(h, w.v), det = uu * vv - uv * uv, e = (hu * vv - hv * uv) / det, f = (hv * uu - hu * uv) / det; if (e >= 0 && f >= 0 && e + f <= 1) { far = k; way = q.N; } } } }
      most = far > 0 ? far + 0.03 : 0; to[evil] = way ? way.map((x) => x * most) : [0, 0, 0];
    }
  }
  for (const [list, [good, evil]] of move) for (const t of list) for (let j = 0; j < 9; j++) { P[t * 9 + j] += good[j % 3]; A[t * 9 + j] += evil[j % 3] - good[j % 3]; }
  return g;
}

/** Append parts exactly as they are. */
function joined(g, parts) {
  if (!parts.length) return g;
  const { total, G0, E0, N0, U0, C0, D0, F0 } = corners(parts), A = E0.map((v, i) => v - G0[i]), out = new T.BufferGeometry();
  for (const [name, a, q] of /** @type {[string, Float32Array, number][]} */ ([['position', G0, 3], ['normal', N0, 3], ['uv', U0, 2], ['color', C0, 3], ['aEvil', A, 3], ['aDark', D0, 4], ['aFar', F0, 2]])) { const old = g.attributes[name].array, all = new Float32Array(old.length + total * q); all.set(old); all.set(a, old.length); out.setAttribute(name, new T.BufferAttribute(all, q)); }
  return out;
}
/** Part of a near model without the corners from … to. */
function without({ geometry: g, material }, gaps) {
  if (!gaps?.length) return { geometry: g, material };
  const out = new T.BufferGeometry(), keep = []; let at = 0; for (const [a, b] of gaps) { if (a > at) keep.push([at, a]); at = b; } if (at < g.attributes.position.count) keep.push([at, g.attributes.position.count]);
  const n = keep.reduce((s, [a, b]) => s + b - a, 0);
  for (const name in g.attributes) { const { array, itemSize: q } = g.attributes[name], all = new Float32Array(n * q); let o = 0; for (const [a, b] of keep) { all.set(array.subarray(a * q, b * q), o); o += (b - a) * q; } out.setAttribute(name, new T.BufferAttribute(all, q)); }
  return { geometry: out, material };
}

const count = (parts) => parts.reduce((s, { geometry: g }) => s + (g.index?.count ?? g.attributes.position.count) / 3, 0);
/**
 * Far version of a near model: everything as there, but one part (turning parts stay parts of their own).
 * model.light, optional: skip: per part the corners [from, to] that fixed, simple parts of its own stand for; those are taken as they are.
 */
export function farOf(model) {
  if (model.parts.some(({ geometry: { attributes: a } }) => !a.color || !a.uv)) return model;
  const material = farMaterial(), spins = model.spin ?? [], { skip = [], fixed = [] } = model.light ?? {}, still = model.parts.map((p, i) => without(p, skip[i])).filter((p, i) => !spins.some((s) => s.part === i) && p.geometry.attributes.position.count), all = count(model.parts), limit = farLimit(all) - count(fixed), parts = [];
  const share = (list) => max(12, floor(limit * sqrt(count(list) / all) / (sqrt(count(still) / all) + spins.reduce((s, q) => s + sqrt(count([model.parts[q.part]]) / all), 0))));
  parts.push({ geometry: joined(simplify(still, share(still)), fixed), material });
  const spin = spins.map((s) => { const list = [model.parts[s.part]]; parts.push({ geometry: simplify(list, share(list)), material }); return { ...s, part: parts.length - 1 }; });
  const { light: _, ...rest } = model;
  return { ...rest, parts, ...(spins.length ? { spin } : {}), far: true };
}
