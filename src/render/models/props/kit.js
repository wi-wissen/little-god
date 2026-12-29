// What the props need on top of the building kit: tapered tubes, flat cut-outs, colour gradients and two shining materials.

import * as T from 'three';
import { withAlign } from '../../kit/index.js';
import { seeded } from '../../kit/random.js';
import { Builder, CANDLE, grid as rawGrid, PEWTER, RUST, soup, taper } from '../buildings/arch.js';
import { CARVED, dressAll, finish, FUR, GLAZE, METAL, NOISE, ROCK, SNOW } from './finish.js';
export { CARVED, FUR, GLAZE, METAL, ROCK, SNOW };

const { abs, max, min, PI, sin, cos, round } = Math;
export { abs, CANDLE, cos, max, min, PEWTER, PI, round, RUST, sin, soup, taper };
export const V3 = T.Vector3;
export const WOOD = ['#a8703f'], PALE = ['#e0bb84'], DARK = ['#7a4c2b'], IRON = ['#6b5a4c'], ROPE = ['#dcc596'];
export const UP = { grain: true, uv: true };
export const GOLD = ['#f3b73c'], LEAF = ['#74a83c'], STONE = ['#cbbd9f'], RED = ['#e0503c'], BLUE = ['#2f86c4'], CREAM = ['#fbefd6'], GLOW = [CANDLE, CANDLE];
export const FLOWER = ['#ff5d73', '#ffd23f', '#ff8fb1', '#fff4e0', '#b987e8'];

// ---------------------------------------------------------------- forms

/**
 * Surface from f(u, v) → [x, y, z], turned so that its front looks outwards (closed or bulging forms) or to the viewer and up (sheets).
 * The side matters even for double-sided materials: shadows are only right on the front. inside turns it round.
 */
export function grid(nu, nv, f, inside = false) {
  const g = rawGrid(nu, nv, f), p = g.attributes.position, ix = g.index.array, a = new V3(), b = new V3(), c = new V3(), m = new V3(), n = new V3(), sum = new V3();
  g.computeBoundingSphere(); const { center, radius } = g.boundingSphere; let bulge = 0, area = 0;
  for (let i = 0; i < ix.length; i += 3) {
    a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]); c.fromBufferAttribute(p, ix[i + 2]); m.copy(a).add(b).add(c).divideScalar(3).sub(center);
    n.copy(b).sub(a).cross(c.sub(a)); sum.add(n); area += n.length(); bulge += n.dot(m);
  }
  bulge /= area * radius;
  if ((abs(bulge) > 0.12 ? bulge : sum.z + sum.y * 0.9 + sum.x * 0.01) < 0 !== inside) return rawGrid(nu, nv, f, true);
  return g;
}

export const ball = (n = 7, m = max(3, round(n * 0.6))) => new T.SphereGeometry(1, n, m);
export const gem = () => new T.OctahedronGeometry(1, 0);
export const disc = (n = 8) => new T.CircleGeometry(1, n);
export const lathe = (pts, n = 8) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), n);
/** Open cylinder on y = 0. */
export const pipe = (r0, r1, h, n = 8) => new T.CylinderGeometry(r1, r0, h, n, 1, true).translate(0, h / 2, 0);
/** Thorn on y = 0, without a base. */
export const thorn = (r, h, n = 4) => new T.ConeGeometry(r, h, n, 1, true).translate(0, h / 2, 0);

/** Let the grain of the wood or straw run upwards on a turned form. h, w: height and width in metres. */
export function upright(g, h = 1, w = 2) { const t = g.attributes.uv; for (let i = 0; i < t.count; i++) { const x = t.getX(i); t.setXY(i, t.getY(i) * h, 0.2 + x * w); } return g; }

/** Curved tube whose radius follows r: a number, a function of t 0…1 or a list. flat squeezes it to a ribbon. */
export function limb(points, r, seg = points.length * 2, n = 6, flat = 1) {
  const c = new T.CatmullRomCurve3(points.map((p) => new V3(...p))), f = c.computeFrenetFrames(seg, false);
  const R = typeof r === 'function' ? r : typeof r === 'number' ? () => r : (t) => { const q = t * (r.length - 1), i = min(r.length - 2, Math.floor(q)); return r[i] + (r[i + 1] - r[i]) * (q - i); };
  const P = [...Array(seg + 1)].map((_, i) => c.getPointAt(i / seg));
  return closed(grid(n, seg, (u, v) => {
    const i = round(v * seg), a = u * PI * 2, k = R(v), N = f.normals[i], B = f.binormals[i], p = P[i];
    return [0, 1, 2].map((e) => p.getComponent(e) + (N.getComponent(e) * cos(a) + B.getComponent(e) * sin(a) * flat) * k);
  }), n);
}
/** Body along z from rings [z, y, half width, half height, x?]. */
export const loft = (rings, n = 8) => closed(grid(n, rings.length - 1, (u, v) => { const [z, y, w, h, x = 0] = rings[round(v * (rings.length - 1))], a = u * PI * 2; return [x + sin(a) * w, y + cos(a) * h, z]; }), n);
/** Give the first and the last column the same normals. */
function closed(g, n) {
  const N = g.attributes.normal, a = new V3(), b = new V3();
  for (let i = 0; i < N.count; i += n + 1) { a.fromBufferAttribute(N, i).add(b.fromBufferAttribute(N, i + n)).normalize(); N.setXYZ(i, a.x, a.y, a.z); N.setXYZ(i + n, a.x, a.y, a.z); }
  return g;
}
const outline = (pts) => new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
/** Cut-out in the xy plane with a thickness, seen from both sides. */
export const slab = (pts, t = 0.1) => new T.ExtrudeGeometry(outline(pts), { depth: t, bevelEnabled: false }).translate(0, 0, -t / 2);
export const flat = (pts) => new T.ShapeGeometry(outline(pts));
export const mirror = (pts) => [...pts, ...pts.slice().reverse().filter(([x]) => x > 0.001).map(([x, y]) => [-x, y])];
export const star = (n, a, b, turn = 0) => [...Array(n * 2)].map((_, i) => { const r = i % 2 ? b : a, q = i / n * PI + turn; return [sin(q) * r, cos(q) * r]; });
/** Every second (part 0 or 1) of n segments of a sphere with radius 1, puffed up between the seams. */
export function gores(n, m, part, puff = 0.06, every = 2) {
  const list = [];
  for (let i = part; i < n; i += every) for (let j = 0; j < m; j++) {
    const at = (a, b) => { const p = (i + a) / n * PI * 2, q = (j + b) / m * PI, r = 1 - (a === 0.5 ? 0 : puff); return [sin(q) * sin(p) * r, -cos(q) * (1 - puff * 0.5), sin(q) * cos(p) * r]; };
    for (const a of [0, 0.5]) { const A = at(a, 0), B = at(a + 0.5, 0), C = at(a, 1), D = at(a + 0.5, 1); if (j) list.push([A, B, D]); if (j < m - 1) list.push([A, D, C]); }
  }
  const g = soup(list), P = g.attributes.position, N = g.attributes.normal, v = new V3(), w = new V3();
  // Half of the way to the round normal: soft leather, but the seams stay visible
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); w.fromBufferAttribute(N, i).multiplyScalar(0.5).addScaledVector(v, 0.8).normalize(); N.setXYZ(i, w.x, w.y, w.z); }
  return g;
}
/** Lump of rock with 20 faces, longer than wide. */
export function lump(seed) {
  const g = new T.IcosahedronGeometry(1, 0), p = g.attributes.position, h = (x) => { const s = sin(x * 127.1 + seed * 311.7) * 43758.5; return s - Math.floor(s); }, list = [];
  const push = (v) => { const k = 0.8 + 0.4 * h(round(v[0] * 9) + round(v[1] * 9) * 3.7 + round(v[2] * 9) * 7.3); return [v[0] * k * 1.12, v[1] * k * 0.95, v[2] * k * 0.92]; };
  for (let i = 0; i < p.count; i += 3) list.push([0, 1, 2].map((j) => push([p.getX(i + j), p.getY(i + j), p.getZ(i + j)])));
  return soup(list);
}
/** Vein that runs once around lump(seed): a band of changing width, lying just on the faces it crosses. n: its direction. */
export function vein(seed, n = [0.5, 0.8, 0.35], w = 0.13) {
  const p = lump(seed).attributes.position, N = new V3(...n).normalize(), list = [], P = [new V3(), new V3(), new V3()];
  for (let i = 0; i < p.count; i += 3) {
    P.forEach((q, j) => q.fromBufferAttribute(p, i + j)); const d = P.map((q) => q.dot(N) - 0.1), cut = [];
    for (let j = 0; j < 3; j++) { const k = (j + 1) % 3; if (d[j] * d[k] < 0) cut.push(P[j].clone().lerp(P[k], d[j] / (d[j] - d[k]))); }
    if (cut.length < 2) continue;
    const face = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).normalize(), side = face.clone().cross(cut[1].clone().sub(cut[0])).normalize(); if (side.dot(N) < 0) side.negate();
    // The width depends on the place alone, so that the pieces of neighbouring faces meet
    const [A, B, C, D] = cut.flatMap((q) => { const f = w * (0.55 + 0.45 * sin(q.x * 9 + q.z * 7 + seed)); return [-1, 1].map((s) => q.clone().addScaledVector(side, s * f).addScaledVector(face, 0.012).toArray()); });
    list.push([A, B, D], [A, D, C]);
  }
  return soup(list);
}

// ---------------------------------------------------------------- materials

let shining = null;
/** shine: metal, crystal, water, fire (aDark.w is its own light, for good and evil) · clear: glass that shows at the rim. */
export function shiningMaterials() {
  if (shining) return shining;
  const make = (clear) => {
    const m = withAlign(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, side: clear ? T.FrontSide : T.DoubleSide, transparent: clear, depthWrite: !clear })), base = m.onBeforeCompile, key = m.customProgramCacheKey;
    m.onBeforeCompile = (s, r) => {
      base.call(m, s, r);
      s.vertexShader = `attribute vec4 aDark; varying vec4 vDark;\n${s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvDark = aDark;')}`;
      s.vertexShader = `varying vec3 vShineP;\n${s.vertexShader.replace('#include <project_vertex>', 'vShineP = transformed;\n#include <project_vertex>')}`;
      s.fragmentShader = `varying vec4 vDark; varying vec3 vShineP;${NOISE}\n${s.fragmentShader
        .replace('#include <color_fragment>', `diffuseColor.rgb *= mix(vDark.rgb, vColor.rgb, vAlign);
          float worn = fCloud(vShineP * 9.0), scratch = fNoise(vec3(vShineP.x * 30.0, vShineP.y * 170.0, vShineP.z * 30.0)) * (1.0 - smoothstep(0.003, 0.02, length(fwidth(vShineP)))); diffuseColor.rgb *= (0.68 + 0.6 * worn) * (0.9 + 0.2 * scratch);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + 0.5 * (worn - 0.5) + 0.12 * scratch, 0.08, 1.0);')
        .replace('#include <emissivemap_fragment>', `float rim = 1.0 - abs(dot(normalize(vViewPosition), normal));
          totalEmissiveRadiance += diffuseColor.rgb * vDark.w * 1.1 + mix(vec3(0.42, 0.44, 0.42), vec3(1.0, 0.9, 0.7), vAlign) * pow(rim, 3.0) * ${clear ? '0.9' : '0.22'};
          ${clear ? 'diffuseColor.a = 0.05 + 0.75 * pow(rim, 2.2);' : ''}`)}`;
    };
    m.customProgramCacheKey = () => `${key.call(m)}|props2${clear ? 1 : 0}`;
    m.userData.id = clear ? 'clear' : 'shine';
    return m;
  };
  return (shining = { shine: make(false), clear: make(true) });
}

// ---------------------------------------------------------------- builder

const tmp = new T.Color(), lin = (hex) => { tmp.set(hex); return [tmp.r, tmp.g, tmp.b]; };

/**
 * Builder for small things. k: they are built k times as large and shrunk at the end, so that the soft darkness near the
 * ground of the building kit fits their size. More options for add(): to: [colours, (v) => 0…1] blends into second colours along
 * the form (give all four colours), tone: (v) => brightness. More materials: 'shine' and 'clear'.
 * fin: finish of a part (finish.js), here or for all plain parts of the thing.
 */
export class Props extends Builder {
  constructor(seed, { k = 1, evil = undefined, wobble = 0, people = 'lindra', fin = 0 } = {}) {
    super(people, seeded(seed * 7919 + 13), { wobble });
    this.k = k; this.fin = fin; this.frames = [{ m: new T.Matrix4().makeScale(k, k, k), evil }];
    this.lists.shine = []; this.lists.clear = [];
  }
  add(mat, geometry, colour, p, r, s, o = {}) {
    const own = mat === 'shine' || mat === 'clear', name = own ? 'detail' : mat;
    super.add(name, geometry, colour, p, r, s, o);
    const list = this.lists[name], q = list.at(-1);
    if (mat === 'detail') finish(q, o.fin ?? (colour === IRON ? METAL : colour === STONE ? ROCK : this.fin || (geometry.type === 'SphereGeometry' ? GLAZE : 0)));
    if (o.to || o.tone) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry, P = g.attributes.position, v = new V3();
      const [A, B] = o.to ? [this.colour(colour), this.colour(o.to[0])].map((c) => c.map(lin)) : [];
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i);
        const t = o.to ? min(1, max(0, o.to[1](v))) : 0, f = o.tone ? o.tone(v) : 1;
        for (let e = 0; e < 3; e++) {
          if (B) for (const [arr, at, side] of [[q.K, i * 3 + e, 0], [q.D, i * 4 + e, 1]]) arr[at] *= 1 + (B[side][e] / max(0.004, A[side][e]) - 1) * t;
          q.K[i * 3 + e] *= f; q.D[i * 4 + e] *= f;
        }
      }
    }
    if (own) { list.pop(); this.lists[mat].push(q); }
    return this;
  }
  /** Round pole from p to q, 10 triangles. thin: radius at the end. */
  pole(p, q, r = 0.08, c = WOOD, { thin = 0.88, n = 5, ...o } = {}) {
    const a = new V3(...p), d = new V3(...q).sub(a), l = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()));
    return this.add('detail', pipe(r, r * thin, l, n), c, p, [e.x, e.y, e.z], 1, { grain: true, ...o });
  }
  spike(p, r, h, rot = [0, 0, 0], c = [PEWTER, PEWTER], n = 4) { return this.add('shine', thorn(r, h, n), c, p, rot, 1, { glow: 0.05 }); }
  flower(p, s = 0.08, c = this.r.pick(FLOWER)) { return this.add('detail', gem(), c, p, [this.r.rr(0, 3), this.r.rr(0, 3), 0], s); }
  /** Loose tufts of grass or straw, one triangle each. */
  tuft(p, r, h, n, c = LEAF) {
    const { rr } = this.r, list = [];
    for (let i = 0; i < n; i++) { const a = rr(0, 6.3), q = rr(0.1, 1) * r, x = cos(a) * q, z = sin(a) * q, w = h * 0.13, l = h * rr(0.6, 1); list.push([[x - sin(a) * w, 0, z + cos(a) * w], [x + sin(a) * w, 0, z - cos(a) * w], [x * 1.7, l, z * 1.7]]); }
    return this.add('detail', soup(list), c, p, undefined, 1, { evil: (v) => { v.y *= 1.3; } });
  }
  rock(p, s, seed = 1, c = STONE, turn = 0) { return this.add('detail', lump(seed), c, p, [0, turn, 0], s, { jitter: 0.1, fin: ROCK }); }

  /** Finished model; the size is measured. */
  done({ fires = [], ...rest } = {}) {
    dressAll(); const mats = shiningMaterials(), all = new T.Box3(), parts = [], one = Object.create(this);
    for (const name of Object.keys(this.lists)) {
      if (!this.lists[name].length) continue;
      const own = mats[name]; one.lists = { wall: [], stone: [], roof: [], detail: [], leaf: [], [own ? 'detail' : name]: this.lists[name] };
      const part = Builder.prototype.build.call(one, { size: [1, 1], door: [0, 1] }).parts[0];
      if (own) part.material = own;
      for (const n of ['position', 'aEvil']) { const a = part.geometry.attributes[n].array; for (let i = 0; i < a.length; i++) a[i] /= this.k; }
      part.geometry.computeBoundingBox(); all.union(part.geometry.boundingBox); parts.push(part);
    }
    const w = 2 * max(-all.min.x, all.max.x), d = 2 * max(-all.min.z, all.max.z);
    return { parts, size: [w, d, max(0.05, all.max.y)], door: [0, d / 2], fires, ...rest };
  }
}
/** @param {number} seed @param {{ k?: number, evil?: (v: T.Vector3) => void, wobble?: number, people?: string }} o @param {(b: Props) => any} fn may return { fires, spots } */
export const make = (seed, o, fn) => { const b = new Props(seed, o), r = fn(b); return b.done(r && !(r instanceof Builder) ? r : {}); };
