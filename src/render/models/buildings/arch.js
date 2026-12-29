// Architecture kit shared by all buildings. A model is a Builder that collects parts and joins them into at most five meshes:
//   wall (plaster, evil: dressed stone) · stone (ashlar) · roof (one per people) · detail (wood, cloth, metal, glowing windows)
//   leaf (near models only: plants made by plants.js; add() sends them there by itself)
// Every vertex knows its good and evil place, its good and evil colour, and how much it glows. Nothing else is needed for both sides.
//
//   const b = new Builder(people, rnd, { evil: (v) => { v.y *= 1.1; } });          // evil form of the whole model, optional
//   b.body(6, 3, 5);                                                               // walls in the style of the people, on y = 0
//   b.at([0, 3, 0], 0, () => b.roof(6, 5));                                        // roof on its eaves line, ridge along x
//   b.at([0, 0, 2.5], 0, () => b.door());                                          // wall furniture faces +z, origin on the wall
//   b.at([2, 1, 2.5], 0, () => b.window({ box: true }));                           // origin is the middle of the sill
//   b.good(() => b.garland([-3, 3, 3], [3, 3, 3]));  b.evil(() => b.spire(2));     // seen on one side only
//   return b.build({ size: [7, 6], door: [0, 3.4], fires: [[1, 2, 3]] });          // height is measured
//
// add(mat, geometry, colour, position, rotation, scale, options) places one part. Colour: '#good' (evil is derived), ['#good', '#evil'],
//   or a key of the style table ('accent', 'wood' …). Options: evil (v => …, own form before the frame's), glow 0–1, grain (wood),
//   uv (keep the uv of the geometry, in metres), jitter (difference in brightness), open (lies free under the sky, no shading), hide ('-z-y': leave out faces nobody sees).
// at(position, rotationY or [x, y, z], fn, { evil, s }) nests freely; the evil function works in the coordinates of that frame.
// good(fn, anchor) / evil(fn, anchor): parts shrink into the anchor (default: origin of the frame) on the other side.
// Budget: helpers cost 40–150 triangles each, a rich roof 300–900. Use roof({ rich: false }) for side wings.
// Everything standing on a roof belongs into the frame of the roof with evil: b.roofEvil(d, h), so that it rises with it.
// nightGlow.value (0–1) lights the good windows in the evening. STYLE holds colours and proportions of the peoples.

import * as T from 'three';
import * as K from './adobe.js';
import { box, canvasTextures, mat4, tex, wet, withAlign } from '../../kit/index.js';
import { seeded } from '../../kit/random.js';
import * as Fine from './fine.js';
import { leafMaterial } from './leaf.js';
import { hang, swing } from '../../nature/cloth.js';
import { surfaceOf } from '../surfaces.js';
import { cyl } from './fine.js';
import { coverShader } from '../../nature/cover.js';

const { abs, cos, hypot, max, min, PI, round, sin, sqrt } = Math;

/** Evening light behind the windows of good houses, 0 day … 1 night. */
export const nightGlow = { value: 0 };
/** Candles behind the panes of evil houses that are dark by day, 0 day … 1 evening and night; written by finish.js, always 0 without it. */
export const candleGlow = { value: 0 };
/** Colour of the evil light: a dark pane (nothing else that glows is so dark) takes on that of a candle. */
export const CANDLE_GLSL = '(vDark.rgb * 0.8 + vec3(0.48, 0.18, 0.025) * uCandle * step(0.3, vDark.w) * step(dot(vDark.rgb, vec3(0.333)), 0.03))';

/** What is another thing on the evil side: tarnished metal, rust, a weak candle, soot, dark panes, water of the moor. All other evil colours come from wet(), but the tiles of lindra, a deeper red, and the turf of fjell, dry moor grass, and the glazed tiles of seidin without their icy blue: else they look pink under the grey sky. */
export const PEWTER = '#77726a', RUST = '#74452c', CANDLE = '#e8963a', BLACK = '#35302c', DARK_GLASS = '#1a1d1c', MURK = '#3d4232';
export const FLOWERS = ['#ff5d73', '#ffd23f', '#ff8fb1', '#fff4e0', '#f2703a', '#b987e8'];
const LEAF = ['#6f9f3d'], IRON = ['#5a4a3c'], ROPE = ['#d8c8a4'];

/** Good and evil colours and the building manners of the peoples. */
export const STYLE = { // evil colours: wet() · trim: thin edges · edge: the same on broad stone, always quiet
  kambara: K.CLAY,
  lindra: {
    wall: ['#fbf0da'], stone: ['#e2d3b6'], roof: ['#d0683c', '#51200c'], ridge: ['#b0512f', '#3e1a0c'], wood: ['#8a5d38'], post: ['#efe2c6'],
    trim: ['#e2cfa8'], edge: ['#e2cfa8'], accent: ['#2f7fb8'], second: ['#f4ead2'], door: ['#2f74a8'], pane: ['#4a3a30', CANDLE], gold: ['#e9b44c'],
    flowers: ['#ff5d73', '#ff8fb1', '#ffd23f', '#fff4e0'], pitch: 0.3, over: 0.45, curve: 0.22, lift: 0.05, stretch: 2.1,
  },
  fjell: {
    wall: ['#a87248'], stone: ['#b9b0a0'], roof: ['#a2c356', '#4f4d2a'], ridge: ['#6b4326'], wood: ['#6b4326'], post: ['#5b3820'],
    trim: ['#c9803f'], edge: ['#c9bda6'], accent: ['#3d8a55'], second: ['#f2dfae'], door: ['#3a7a4c'], pane: ['#4a3422', CANDLE], gold: ['#e8ac3e'],
    flowers: ['#fff4e0', '#ffd23f', '#e8607a', '#8fb8f0'], pitch: 0.55, over: 0.55, curve: 0.08, lift: 0, stretch: 1.75,
  },
  seidin: {
    wall: ['#fff6e4'], stone: ['#cbc3b6'], roof: ['#7fb9bd', '#2b3937'], ridge: ['#e3c477'], wood: ['#7a4630'], post: ['#d0402f'],
    trim: ['#d0402f'], edge: ['#ddd4c6'], accent: ['#f08fae'], second: ['#fff0dc'], door: ['#a5352a'], pane: ['#f3dfae', CANDLE], gold: ['#f0bf4c'],
    flowers: ['#ffb7cf', '#ff8fb1', '#fff0f4', '#ffd9e4'], pitch: 0.5, over: 0.8, curve: 0.5, lift: 0.5, stretch: 1.8,
  },
  ash: {
    wall: ['#b3a99c'], stone: ['#8d857c'], roof: ['#a39a8e'], ridge: ['#2bb5ad'], wood: ['#8b5a3a'], post: ['#69625c'],
    trim: ['#2fc4ba'], edge: ['#cfc3af'], accent: ['#22a79f'], second: ['#f6c64f'], door: ['#2bb5ad'], pane: ['#3a2c26', CANDLE], gold: ['#f6c64f'],
    flowers: ['#ff7a45', '#ffd23f', '#ff5d8a', '#fff0d0'], pitch: 0.42, over: 0.15, curve: 0, lift: 0, stretch: 2.2,
  },
};

// ---------------------------------------------------------------- materials

const UV = { wall: 1 / 5, stone: 1 / 3, roof: 1 / 3, detail: 1 / 2.4, leaf: 1 };
/** uv.x from here on says something to surfaces.js. detail: window glass, 2 per kind of curtain, the rest and y = place in the pane; stone: small piece, calm stone. */
export const GLASS = 100;
const FLAT_V = 0.985; // the top of the wood texture is plain white; parts without grain point there
let shared = null;

/** Overlapping tiles seen as light and height. `form` gives [light 0–1, height 0–1] for a place inside one tile. */
function rows(size, nx, ny, form, seed) {
  const paint = (channel) => (g, s, { rr }) => {
    const im = g.createImageData(s, s), tone = [...Array(nx * ny)].map(() => rr(0.8, 1));
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const [l, h, dx = 0, dy = 0] = form((x / s * nx) % 1, (y / s * ny) % 1), t = tone[((Math.floor(x / s * nx) + dx + nx) % nx) + ((Math.floor(y / s * ny) + dy + ny) % ny) * nx];
      const v = channel ? h * 255 : l * t * 255, i = (y * s + x) * 4;
      im.data.set(channel ? [v, v, v, 255] : [v, v * (0.94 + 0.06 * t), v * (0.86 + 0.14 * t), 255], i);
    }
    g.putImageData(im, 0, 0);
  };
  return [tex(size, paint(0), { seed }), tex(size, paint(1), { srgb: false, seed })];
}
const pantile = () => rows(512, 12, 8, (u, v) => { const c = sin(u * PI), e = v > 0.9 ? 0.5 : 1; return [(0.42 + 0.58 * c ** 0.6) * e * (0.86 + 0.14 * v), c * 0.8 + v * 0.2 - (v > 0.93 ? 0.5 : 0)]; }, 5);
const glazed = () => rows(512, 9, 6, (u, v) => { const k = abs(u - 0.5) < 0.17, c = k ? cos((u - 0.5) / 0.17 * PI / 2) : 0; return [(k ? 0.7 + 0.3 * c : 0.66 + 0.16 * v) * (v > 0.92 ? 0.62 : 1), k ? 0.5 + 0.5 * c : 0.2 * v]; }, 6);
const limewash = () => tex(256, (g, s, { rr, rnd }) => {
  g.fillStyle = '#fdf9f0'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 70; i++) { const x = rr(0, s), y = rr(0, s), R = rr(14, 50), q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, rnd() < 0.5 ? '#c9b08a28' : '#ffffff60'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, s, s); }
}, { seed: 12 });
const grain = () => tex(512, (g, s, { rr }) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 130; i++) { const y = rr(s * 0.07, s * 0.99); g.strokeStyle = `rgba(60,34,18,${rr(0.08, 0.38)})`; g.lineWidth = rr(0.8, 4); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(s * 0.3, y + rr(-8, 8), s * 0.7, y + rr(-8, 8), s, y); g.stroke(); }
  g.fillStyle = '#fff'; g.fillRect(0, 0, s, s * 0.04);
}, { seed: 9 });

/** Material with a good and an evil colour per vertex (color, aDark.rgb), glow (aDark.w). */
function archMaterial(map, bump, { bumpScale = 1, side = T.FrontSide, rough = 0.85, shade = 1, kind, layer } = {}) {
  const m = new T.MeshStandardMaterial({ map: map ?? null, bumpMap: bump ?? null, bumpScale, roughness: rough, vertexColors: true, side });
  withAlign(m); Object.assign(m.userData, { id: kind, surface: surfaceOf(kind === 'paper' ? 'wall' : kind), far: { layer, map, shade } }); // for far.js; shade: how much the relief darkens
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    s.uniforms.uNight = nightGlow; s.uniforms.uCandle = candleGlow;
    s.vertexShader = `attribute vec4 aDark; varying vec4 vDark;\n${s.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
vDark = aDark;
#ifdef USE_INSTANCING_COLOR
vDark.rgb *= instanceColor.rgb;
#endif`)}`;
    s.fragmentShader = `uniform float uNight; uniform float uCandle; varying vec4 vDark;\n${s.fragmentShader
      .replace('#include <map_fragment>', `vec3 texGood = ${map ? 'texture2D(map, vMapUv).rgb' : 'vec3(1.0)'};`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= mix(vDark.rgb, vColor.rgb, vAlign) * texGood;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= mix(0.6, 1.0, vAlign);') // wet stone
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += vDark.w * mix(${CANDLE_GLSL}, vec3(1.0, 0.56, 0.2) * (0.1 + 1.2 * uNight), vAlign);`)}`;
    coverShader(s);
  };
  const key = m.customProgramCacheKey;
  m.customProgramCacheKey = () => `${key.call(m)}|arch${map ? 1 : 0}`;
  return m;
}

/** The shared materials: { wall, paper (walls of the seidin), stone, detail, leaf, roof: { lindra, fjell, seidin, ash } }. */
export function materials() {
  if (shared) return shared;
  const t = canvasTextures(), dom = typeof document !== 'undefined', tiles = dom ? pantile() : [], glaze = dom ? glazed() : [];
  const soft = t.clay ? t.clay.clone() : null;
  if (soft) { soft.repeat.set(2, 2); soft.needsUpdate = true; }
  return (shared = {
    wall: archMaterial(t.plaster, soft, { bumpScale: 0.8, kind: 'wall', layer: 'plaster' }),
    paper: archMaterial(dom ? limewash() : null, soft, { bumpScale: 0.5, kind: 'paper', layer: 'limewash' }), // walls without worn patches
    stone: archMaterial(t.ashlar, soft, { bumpScale: 1.2, kind: 'stone', layer: 'ashlar' }),
    detail: swing(archMaterial(dom ? grain() : null, null, { side: T.DoubleSide, rough: 0.75, kind: 'detail', layer: 'grain' })),
    leaf: leafMaterial(),
    roof: {
      lindra: archMaterial(tiles[0], tiles[1], { bumpScale: 4, shade: 0.8, kind: 'lindra', layer: 'pantile' }),
      fjell: archMaterial(t.turf, soft, { bumpScale: 2, kind: 'fjell', layer: 'turf' }),
      seidin: archMaterial(glaze[0], glaze[1], { bumpScale: 3, rough: 0.95, shade: 0.88, kind: 'seidin', layer: 'glazed' }),
      ash: archMaterial(t.ashlar, soft, { bumpScale: 1.2, kind: 'ash', layer: 'ashlar' }),
    },
  });
}

// ---------------------------------------------------------------- forms

/** Surface from f(u, v) → [x, y, z, s?, t?] with u, v in 0…1. The front is where u × v points; flip turns it. */
export function grid(nu, nv, f, flip = false) {
  const p = [], uv = [], ix = [], g = new T.BufferGeometry();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); p.push(q[0], q[1], q[2]); uv.push(q[3] ?? 0, q[4] ?? 0); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; ix.push(...(flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}
/** Point of the flat pieces of grid(nu, nv, f) at u, v; goes straight on beyond the rim. */
const onGrid = (f, nu, nv) => (u, v) => { const i = min(nu - 1, max(0, Math.floor(u * nu))), j = min(nv - 1, max(0, Math.floor(v * nv))), a = u * nu - i, b = v * nv - j, [p, q, r, s] = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => f((i + x) / nu, (j + y) / nv)); return [0, 1, 2].map((e) => (p[e] * (1 - a) + q[e] * a) * (1 - b) + (r[e] * (1 - a) + s[e] * a) * b); };
/** Box standing on y = 0 whose top is scaled by kx, kz. */
export function taper(w, h, d, kx = 0.9, kz = kx, seg = 1) {
  const g = new T.BoxGeometry(w, h, d, seg > 1 && w > 4 ? 2 : 1, seg, seg > 1 && d > 4 ? 2 : 1).translate(0, h / 2, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = p.getY(i) / h; p.setX(i, p.getX(i) * (1 + (kx - 1) * k)); p.setZ(i, p.getZ(i) * (1 + (kz - 1) * k)); }
  g.computeVertexNormals();
  return g;
}
const gem = () => new T.OctahedronGeometry(1, 0);
/** Soft clump of leaves. */
const blob = () => { const g = new T.IcosahedronGeometry(1, 0); g.leafy = true; g.setAttribute('normal', g.attributes.position.clone()); return g; };
const ball = (n = 7) => Fine.globe(1, n, max(3, round(n * 0.6)));
/** Curved tube through a list of points, sides 3 or more. */
export function tube(points, r, sides = 4) {
  const c = points.length > 2 ? new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))) : new T.LineCurve3(new T.Vector3(...points[0]), new T.Vector3(...points[1]));
  return Fine.pipe(/** @type {any} */ (c), max(1, round((points.length - 1) * (points.length > 2 && sides > 3 ? 1.5 : 1))), r, sides);
}
const sagging = (p, q, sag, n = 6) => [...Array(n + 1)].map((_, i) => { const t = i / n; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - sag * 4 * t * (1 - t), p[2] + (q[2] - p[2]) * t]; });
/** Leave out the faces that look along the named axes, for example '-z-y'. */
function cull(g, hide) {
  if (!hide) return g;
  const no = hide.match(/[+-][xyz]/g).map((q) => [q[1], q[0] === '+' ? 1 : -1]), n = g.attributes.normal, keep = [];
  for (let i = 0; i < n.count; i += 3) if (!no.some(([a, s]) => (a === 'x' ? n.getX(i) : a === 'y' ? n.getY(i) : n.getZ(i)) * s > 0.95)) keep.push(i, i + 1, i + 2);
  for (const k in g.attributes) { const a = g.attributes[k], m = a.itemSize, o = new Float32Array(keep.length * m); keep.forEach((q, i) => { for (let e = 0; e < m; e++) o[i * m + e] = a.array[q * m + e]; }); g.setAttribute(k, new T.BufferAttribute(o, m)); }
  return g;
}
/** Timber or bark, by its colour, as surfaces.js sees it. */
const isBrown = (c) => { C.set(c); return C.r > C.b * 1.7 && C.g < C.r && C.r < 0.34; };
/** Lengths of the box around g, largest first. */
const extent = (g, size) => { if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox.getSize(new T.Vector3()).toArray().map((q, i) => q * abs(size[i])).sort((a, b) => b - a); };
/** Thin spike without a bottom, h high around its middle. */
export const needle = (r, h, n = 4) => Fine.drum(0, r, h, n, 1, true);
const bud = () => new T.TetrahedronGeometry(1.25, 0);
/** Height of an arch over x: straight up to h, then a curve of height rise. */
const archY = (x, w, h, rise) => h + rise * sqrt(max(0, 1 - (2 * x / w) ** 2));
/** In evil arches become pointed. */
const peak = (w, h, k) => (v) => { v.y += k * max(0, 1 - abs(v.x) / (w / 2)) * min(1.2, max(0, v.y / h)) ** 2; };

// ---------------------------------------------------------------- baked shading

const { ceil, floor } = Math, FIELDS = { P: 3, N: 3, E: 3, K: 3, D: 4, U: 2, G: 4 };
/** Split long edges in the middle, so that shading has corners to sit in. Neighbours decide the same for a shared edge: no gaps. */
function split(q, limit) {
  const keys = Object.keys(FIELDS); let from = q;
  for (let turn = 0; turn < 3; turn++) {
    const f = from, n = f.P.length / 9, out = Object.fromEntries(keys.map((k) => [k, []])); let cut = 0;
    const long = (a, b) => hypot(f.P[a * 3] - f.P[b * 3], f.P[a * 3 + 1] - f.P[b * 3 + 1], f.P[a * 3 + 2] - f.P[b * 3 + 2]) > limit;
    const put = (a, b) => { for (const k of keys) for (let s = FIELDS[k], e = 0; e < s; e++) out[k].push((f[k][a * s + e] + f[k][b * s + e]) / 2); };
    const tri = (...l) => { for (const x of l) Array.isArray(x) ? put(x[0], x[1]) : put(x, x); };
    for (let i = 0; i < n; i++) {
      const w = [i * 3, i * 3 + 1, i * 3 + 2], l = [long(w[0], w[1]), long(w[1], w[2]), long(w[2], w[0])], c = l.filter(Boolean).length; cut += c;
      const s = c === 1 ? l.indexOf(true) : c === 2 ? (l.indexOf(false) + 1) % 3 : 0, a = w[s], b = w[(s + 1) % 3], d = w[(s + 2) % 3], ab = [a, b], bd = [b, d], da = [d, a];
      if (!c) tri(...w); else if (c === 1) tri(a, ab, d, ab, b, d); else if (c === 2) tri(a, ab, d, ab, bd, d, ab, b, bd); else tri(a, ab, da, ab, b, bd, da, bd, d, ab, bd, da);
    }
    if (!cut) return f; from = out;
  }
  return Object.fromEntries(keys.map((k) => [k, (k === 'G' ? Int16Array : Float32Array).from(from[k])]));
}
const RAYS = [...Array(10)].map((_, i) => { const y = 1 - (i + 0.5) / 5, r = sqrt(1 - y * y), a = i * 2.399963; return [cos(a) * r, y, sin(a) * r]; });
/** How much sky every corner sees, looked up in a coarse grid of the model itself without its leaves; good and evil on their own. */
function shade(all, leaves) {
  for (const evil of [0, 1]) {
    const at = (q, i) => q.P[i] + evil * q.E[i], lo = [1e9, -0.4, 1e9], hi = [-1e9, 0, -1e9]; for (const q of all) for (let i = 0; i < q.P.length; i++) { const x = at(q, i), e = i % 3; if (x > hi[e]) hi[e] = x; if (e !== 1 && x < lo[e]) lo[e] = x; }
    const C = max(0.17, max(...hi.map((x, e) => x - lo[e])) / 120), [nx, ny, nz] = hi.map((x, e) => ceil((x - lo[e]) / C) + 1), full = new Uint8Array(nx * ny * nz);
    const cell = (x, y, z) => { const i = floor((x - lo[0]) / C), j = floor((y - lo[1]) / C), k = floor((z - lo[2]) / C); return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : i + nx * (j + ny * k); };
    for (const q of all) for (let i = 0; i < q.P.length; i += 9) {
      const ax = at(q, i), ay = at(q, i + 1), az = at(q, i + 2), bx = at(q, i + 3) - ax, by = at(q, i + 4) - ay, bz = at(q, i + 5) - az, cx = at(q, i + 6) - ax, cy = at(q, i + 7) - ay, cz = at(q, i + 8) - az;
      if (hypot(by * cz - bz * cy, bz * cx - bx * cz, bx * cy - by * cx) < 0.02) continue; // leaves and nails throw no shade
      const m = min(40, ceil(max(hypot(bx, by, bz), hypot(cx, cy, cz)) / C * 1.2)); for (let u = 0; u <= m; u++) for (let w = 0; w <= m - u; w++) { const c = cell(ax + (bx * u + cx * w) / m, ay + (by * u + cy * w) / m, az + (bz * u + cz * w) / m); if (c >= 0) full[c] = 1; }
    }
    for (const q of [...all, ...leaves]) if (!q.open) for (let i = 0, n = q.P.length / 3, had = new Float64Array(n), { P, N, E } = q; i < n; i++) {
      if (q.D[i * 4 + 3] > 0.3) continue;
      const j = i * 3, to = evil ? q.D : q.K, wide = evil ? 4 : 3; let same = 0; // neighbours share corners: look a few back
      for (let g = i - 1; g >= 0 && g > i - 10; g--) { const h = g * 3; if (had[g] && P[h] === P[j] && P[h + 1] === P[j + 1] && P[h + 2] === P[j + 2] && N[h] === N[j] && N[h + 1] === N[j + 1] && N[h + 2] === N[j + 2] && E[h] === E[j] && E[h + 1] === E[j + 1] && E[h + 2] === E[j + 2]) { same = had[i] = had[g]; break; } }
      if (same) { for (let e = 0; e < 3; e++) to[i * wide + e] *= same; continue; }
      const x0 = q.N[j], y0 = q.N[j + 1], z0 = q.N[j + 2], o = C * 1.6, px = at(q, j) + x0 * o, py = at(q, j + 1) + y0 * o, pz = at(q, j + 2) + z0 * o; let sky = 0, sum = 0;
      for (const r of RAYS) { // rays that point into the surface are turned round
        const d = r[0] * x0 + r[1] * y0 + r[2] * z0, s = d < 0 ? -1 : 1, w = abs(d) + 0.1; let open = 1; sum += w;
        for (let e = 1; e <= 6; e++) { const l = e * C * 1.15 * s, y = py + r[1] * l; if (y < 0) { open = 0.5 + e / 12; break; } const c = cell(px + r[0] * l, y, pz + r[2] * l); if (c >= 0 && full[c]) { open = (e - 1) / 7; break; } }
        sky += open * w;
      }
      had[i] = min(1.04, 0.42 + 0.66 * sky / sum); const k = had[i]; for (let e = 0; e < 3; e++) to[i * wide + e] *= k;
    }
  }
}

// ---------------------------------------------------------------- builder

const C = new T.Color(), V3 = T.Vector3;

export class Builder {
  /**
   * @param {string} people @param {{ rnd: () => number, rr: (a: number, b: number) => number, pick: (l: any[]) => any }} random
   * @param {{ evil?: (v: T.Vector3) => void, wobble?: number }} [o] wobble: how crooked it is, in metres
   */
  constructor(people, random, { evil, wobble = 0.05 } = {}) {
    this.people = STYLE[people] ? people : 'lindra';
    this.S = STYLE[this.people]; this.r = random; this.wobble = wobble;
    this.lists = { wall: [], stone: [], roof: [], detail: [], leaf: [] };
    this.frames = [{ m: new T.Matrix4(), evil }]; this.side = null; this.top = 0;
    this.phase = random.rr(0, 6);
  }

  at(p, r, fn, { evil, s } = {}) {
    this.frames.push({ m: mat4(p, typeof r === 'number' ? [0, r, 0] : r, s), evil });
    fn(this); this.frames.pop();
    return this;
  }
  /** Extra pieces of the fine form: dice of their own, so that everything after them falls as in the plain form. used: dice the plain form throws here. */
  quiet(fn, used = 0) { for (let i = 0; i < used; i++) this.r.rnd(); const r = this.r; this.r = seeded(71 + (this.count ?? 0) * 7); fn(this.r); this.r = r; return this; }
  one(name, fn, anchor) { const old = this.side; this.side = old || { name, depth: this.frames.length, anchor }; fn(this); this.side = old; return this; }
  good(fn, anchor = [0, 0, 0]) { return this.one('good', fn, anchor); }
  evil(fn, anchor = [0, 0, 0]) { return this.one('evil', fn, anchor); }

  place(v, evil, depth = this.frames.length) { for (let i = depth - 1; i >= 0; i--) { const f = this.frames[i]; if (evil) f.evil?.(v); v.applyMatrix4(f.m); } return v; }
  /** [good, evil] of a colour: key of the style table, one colour or a pair */
  colour(c) { const q = this.S[c] || c, [good, evil] = Array.isArray(q) ? q : [q]; return [good, evil ?? wet(good)]; }

  /** Frames scale evenly: metres per unit where we are. */
  get scale() { return this.frames.reduce((k, f) => k * hypot(f.m.elements[0], f.m.elements[1], f.m.elements[2]), 1); }

  add(mat, geometry, colour = '#fff', p = [0, 0, 0], r = [0, 0, 0], s = 1, { evil, glow = 0, grain: wood = false, uv = false, jitter = 0.05, hide = '', glass = false, fine = false, open = false } = {}) {
    // The terrace is made of the same clay as the wall, sharing its material and draw call.
    if (mat === 'roof' && this.people === 'kambara') mat = 'wall';
    if (glass) { this.panes = (this.panes ?? 0) + 1; if (this.panes % 3 !== 1) colour = [this.colour(colour)[0], DARK_GLASS]; } // evil: a candle in every third window
    const size = typeof s === 'number' ? [s, s, s] : s, k0 = this.scale, metres = size.map((q) => q * k0), green = Fine.fine.on && Fine.isGreen(this.colour(colour)[0]), plain = geometry;
    if (Fine.fine.on) geometry = Fine.refine(geometry, metres, green, this.count = (this.count ?? 0) + 1, typeof colour === 'string' && (this.S.flowers.includes(colour) || FLOWERS.includes(colour))); else if (geometry.uvBy) { const u = geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * geometry.uvBy[0], u.getY(i) * geometry.uvBy[1]); }
    if (geometry.plant) { mat = 'leaf'; uv = true; }
    this.went = mat;
    if (geometry.type === 'BoxGeometry' && geometry.parameters) Fine.boxEdges(geometry, metres);
    const g = cull(geometry.index ? geometry.toNonIndexed() : geometry.clone(), hide), pos = g.attributes.position, n = pos.count, nor = g.attributes.normal, bark = !uv && !!g.attributes.metres && mat === 'detail' && (colour === 'wood' || plain.type === 'TubeGeometry' && isBrown(this.colour(colour)[0])), U = new Float32Array(n * 2), k = UV[mat];
    if (glass) for (let i = 0; i < n; i++) { U[i * 2] = GLASS + (this.panes % 4) * 2 + 0.01 + 0.98 * g.attributes.uv.getX(i); U[i * 2 + 1] = g.attributes.uv.getY(i); }
    else if (mat === 'detail' && !wood && !bark) for (let i = 0; i < n; i++) { U[i * 2] = 0.5; U[i * 2 + 1] = FLAT_V; }
    else if (g.attributes.metres && !uv) { // round: the picture runs around the thing, on timber along it
      const a = g.attributes.metres, off = wood ? this.r.rr(0, 5) : 0, e = extent(plain, size), up = wood || bark; if (mat === 'stone' && e[1] < 0.45) fine = true;
      for (let i = 0; i < n; i++) { const x = a.getX(i), y = a.getY(i); U[i * 2] = ((up ? y : x) + off) * k; U[i * 2 + 1] = ((up ? x : y) + off * 0.37) * k; }
    } else if (uv) for (let i = 0; i < n; i++) { U[i * 2] = g.attributes.uv.getX(i) * k; U[i * 2 + 1] = g.attributes.uv.getY(i) * k; }
    else {
      g.computeBoundingBox();
      const e = g.boundingBox.getSize(new V3()).toArray().map((q, i) => q * abs(size[i])), long = wood ? e.indexOf(max(...e)) : 0, off = wood ? this.r.rr(0, 5) : 0;
      if (mat === 'stone' && [...e].sort((a, b) => b - a)[1] < 0.45) fine = true;
      for (let i = 0; i < n; i++) {
        const q = [pos.getX(i) * size[0], pos.getY(i) * size[1], pos.getZ(i) * size[2]], a = abs(nor.getX(i)), h = abs(nor.getY(i)), c = abs(nor.getZ(i));
        let [x, y] = h > a && h > c ? [q[0], q[2]] : a > c ? [q[2], q[1]] : [q[0], q[1]];
        if (wood) { x = q[long]; y = long === 0 ? q[1] + q[2] : long === 1 ? q[0] + q[2] : q[0] + q[1]; }
        U[i * 2] = (x + off) * k; U[i * 2 + 1] = (y + off * 0.37) * k;
      }
    }
    if (fine && mat === 'stone') for (let i = 0; i < n; i++) U[i * 2] += GLASS;
    const A = this.colour(mat === 'stone' && colour === 'trim' ? 'edge' : colour), f = 1 + (this.r.rnd() - 0.5) * 2 * jitter, own = mat4(p, r, s), P = new Float32Array(n * 3), N = new Float32Array(n * 3), E = new Float32Array(n * 3), K = new Float32Array(n * 3), D = new Float32Array(n * 4), G = g.attributes.edge ? Fine.packEdges(g.attributes.edge.array) : new Int16Array(n * 4), other = g.attributes.evilpos, tone = g.attributes.tone;
    C.set(A[0]); const c0 = [C.r * f, C.g * f, C.b * f];
    C.set(A[1]); const c1 = [C.r * f, C.g * f, C.b * f];
    const turn = this.frames.reduce((m, q) => m.multiply(q.m), new T.Matrix4()).multiply(own), nm = new T.Matrix3().getNormalMatrix(turn), a = new V3(), b = new V3(), side = this.side, w = this.wobble, ph = this.phase;
    const point = side && [this.place(new V3(...side.anchor), false, side.depth), this.place(new V3(...side.anchor), true, side.depth)];
    for (let i = 0; i < n; i++) {
      b.fromBufferAttribute(pos, i); a.copy(b).applyMatrix4(turn); if (other) b.fromBufferAttribute(other, i); evil?.(b); this.place(b.applyMatrix4(own), true);
      const y = a.y;
      if (side?.name === 'good') b.copy(point[1]); else if (side) a.copy(point[0]); else this.top = max(this.top, y);
      // Nothing is quite straight; the same long, soft wave runs through all parts so that small ones stay on the big walls
      const dx = w * 1.4 * sin(a.y * 0.38 + a.z * 0.22 + ph), dy = w * 0.8 * sin(a.x * 0.3 + a.z * 0.27 + ph * 2) * min(1, a.y), dz = w * 1.4 * sin(a.y * 0.35 + a.x * 0.24 + ph * 3);
      P.set([a.x + dx, a.y + dy, a.z + dz], i * 3); E.set([b.x - a.x, b.y - a.y, b.z - a.z], i * 3);
      a.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); if (!(a.lengthSq() > 0.5)) a.set(0, 1, 0);
      N.set([a.x, a.y, a.z], i * 3);
      const ao = glow ? 1 : (0.72 + 0.28 * min(1, max(0, y) / 1.1)) * (a.y < -0.6 ? 0.72 : 1) * (tone ? tone.getX(i) : 1);
      K.set([c0[0] * ao, c0[1] * ao, c0[2] * ao], i * 3); D.set([c1[0] * ao, c1[1] * ao, c1[2] * ao, glow], i * 4);
    }
    this.lists[mat].push({ P, N, E, K, D, U, G, open });
    return this;
  }

  /** @param {{ size: number[], door: number[], fires?: number[][], smoke?: number[][], spots?: number[][] }} o size: [w, d], height is measured */
  build({ size, door, fires = [], ...rest }) {
    const corners = (l) => Object.values(l).flat().reduce((s, q) => s + q.P.length, 0), before = corners(this.lists);
    for (const limit of [1.75, 2.6, 4]) { const l = { ...this.lists }; for (const k of ['wall', 'stone']) l[k] = l[k].map((q) => split(q, limit)); if (corners(l) < min(before * 1.25, max(before, 8900 * 9) + 1)) { this.lists = l; break; } } // at most a quarter more triangles
    const { leaf, ...firm } = this.lists; shade(Object.values(firm).flat(), leaf);
    const m = materials(), parts = [];
    for (const k of ['wall', 'stone', 'roof', 'detail', 'leaf']) {
      const list = this.lists[k]; if (!list.length) continue;
      const geometry = new T.BufferGeometry(), join = (key, size1) => { const o = new (key === 'G' ? Int16Array : Float32Array)(list.reduce((s, q) => s + q[key].length, 0)); let i = 0; for (const q of list) { o.set(q[key], i); i += q[key].length; } return new T.BufferAttribute(o, size1, key === 'G'); };
      for (const [name, key, n] of /** @type {[string, string, number][]} */ ([['position', 'P', 3], ['normal', 'N', 3], ['uv', 'U', 2], ['color', 'K', 3], ['aEvil', 'E', 3], ['aDark', 'D', 4], ['aEdge', 'G', 4]])) if (key !== 'G' || k !== 'leaf') geometry.setAttribute(name, join(key, n));
      parts.push({ geometry, material: k === 'roof' ? m.roof[this.people] : k === 'wall' && this.people === 'seidin' ? m.paper : m[k] });
    }
    return { parts, size: [size[0], size[1], size[2] ?? this.top], door, fires, ...rest };
  }

  // -------------------------------------------------------------- basic parts

  wood(w, h, d, p, r, c = 'wood', o) { return this.add('detail', box(w, h, d), c, p, r, 1, { grain: true, ...o }); }
  /** Straight timber from p to q. */
  beam(p, q, t = 0.12, c = 'wood', o) {
    const a = new V3(...p), b = new V3(...q), d = b.clone().sub(a), l = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()));
    return this.add('detail', box(t, l, t), c, a.add(b).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z], 1, { grain: true, ...o });
  }
  rope(p, q, sag = 0.3, r = 0.018, c = ROPE, n = 4) { return this.add('detail', tube(sagging(p, q, sag, n), r, 3), c); }
  stoneBox(w, h, d, p, c = 'stone', k = 0.97) { return this.add('stone', taper(w, h, d, k), c, p); }

  /** Walls on y = 0 in the manner of the people. plinth: height of the stone foot (0 none), bands: trims at the top. */
  body(w, h, d, { plinth = 0.45, bands = true, colour = 'wall', posts = 0 } = {}) {
    const S = this.S, k = this.people;
    if (k === 'fjell') {
      const n = max(2, round((h - plinth) / 0.6)), c = (h - plinth) / n, R = Fine.fine.on ? 4 : 2;
      for (const [W, D, a] of [[w, d, 0], [d, w, PI / 2], [w, d, PI], [d, w, -PI / 2]]) this.add('detail', grid(W > 4 ? 2 : 1, n * R, (u, v) => { const j = round(v * n * R) % R / R; return [(u - 0.5) * W, plinth + v * (h - plinth), D / 2 - 0.03 + 0.1 * sqrt(4 * j * (1 - j)), (u - 0.5) * W, v * h * 1.7]; }), colour, [0, 0, 0], [0, a, 0], 1, { grain: true, uv: true });
      if (bands) for (let i = 0; i < n; i++) for (const x of [-1, 1]) for (const z of [-1, 1]) { const X = i % 2; this.wood(X ? 0.55 : 0.3, c * 0.82, X ? 0.3 : 0.55, [x * (w / 2 + (X ? 0.06 : -0.09)), plinth + (i + 0.5) * c, z * (d / 2 + (X ? -0.09 : 0.06))], undefined, i % 3 ? 'wood' : 'post', { hide: `${x > 0 ? '-' : '+'}x${z > 0 ? '-' : '+'}z` }); }
      if (plinth) this.stoneBox(w + 0.35, plinth + 0.05, d + 0.35);
      return this;
    }
    if (k === 'ash') {
      this.add('stone', taper(w, h, d, 0.985, 0.985, max(2, round(h / 2))), colour);
      if (plinth) this.stoneBox(w + 0.35, plinth, d + 0.35, [0, 0, 0], 'post', 0.95);
      if (bands) { this.add('detail', box(w + 0.2, 0.16, d + 0.2), 'trim', [0, h - 0.42, 0]); this.add('stone', box(w + 0.35, 0.2, d + 0.35), 'post', [0, h - 0.1, 0]); }
      return this;
    }
    this.add('wall', taper(w, h, d, 0.985, 0.985, max(2, round(h / 2))), colour);
    if (plinth) this.stoneBox(w + 0.3, plinth, d + 0.3, [0, 0, 0], 'stone', 0.975);
    if (k === 'seidin') {
      const nx = posts || max(1, round(w / 2.6)), nz = posts || max(1, round(d / 2.6));
      for (const z of [-1, 1]) for (let i = 0; i <= nx; i++) this.add('detail', Fine.drum(0.12, 0.14, h - plinth * 0.6, 5, 1, true), 'post', [(i / nx - 0.5) * w, (h + plinth * 0.6) / 2, z * d / 2]);
      for (const x of [-1, 1]) for (let i = 1; i < nz; i++) this.add('detail', Fine.drum(0.12, 0.14, h - plinth * 0.6, 5, 1, true), 'post', [x * w / 2, (h + plinth * 0.6) / 2, (i / nz - 0.5) * d]);
      if (bands) for (const y of [h - 0.14, h - 0.62]) { this.wood(w + 0.24, 0.13, d + 0.16, [0, y, 0], undefined, y > h - 0.3 ? 'post' : 'wood'); }
    } else if (bands) this.add('stone', box(w + 0.16, 0.14, d + 0.16), 'trim', [0, h - 0.07, 0]);
    return this;
  }
  /** Corner stones for plastered walls. */
  quoins(w, h, d, y0 = 0.45, step = 0.6) {
    if (this.people !== 'lindra') return this;
    for (const x of [-1, 1]) for (const z of [-1, 1]) for (let i = 0, y = y0; y < h - 0.4; y += step, i++) { const a = i % 2; this.add('stone', box(a ? 0.62 : 0.36, step * 0.82, a ? 0.36 : 0.62), i % 3 ? 'trim' : 'stone', [x * (w / 2 - (a ? 0.24 : 0.12)), y + step / 2, z * (d / 2 - (a ? 0.12 : 0.24))], undefined, 1, { hide: `${x > 0 ? '-' : '+'}x${z > 0 ? '-' : '+'}z-y` }); }
    return this;
  }

  // -------------------------------------------------------------- roofs

  /** Evil form of a roof with its eaves on y = 0: it rises steeply and its corners curl up. */
  roofEvil(d, h = d * this.S.pitch, k = this.S.stretch) { return (v) => { if (v.y > 0) v.y *= 1 + (k - 1) * min(1, 0.55 + 0.45 * v.y / h); }; }

  /**
   * Roof over walls of w × d, eaves on y = 0, ridge along x. hip: 0 gable … 1 full hip. rich: tile ends, carved beams, grass, crest.
   * @param {number} w @param {number} d @param {{ h?: number, hip?: number, over?: number, rich?: boolean, stretch?: number, spikes?: boolean, flat?: boolean }} [o]
   */
  roof(w, d, { h = d * this.S.pitch, hip = 0, over = this.S.over, rich = true, stretch = this.S.stretch, spikes = true, flat = false } = {}) {
    const S = this.S, k = this.people;
    return this.at([0, 0, 0], 0, () => {
      if (k === 'kambara') return K.terrace(this, w, d, rich, spikes);
      if (k === 'ash') return this.steps(w, d, h, rich, flat);
      const W = w + over * 2, D = d + over * 2, c = S.curve, drop = -h * over / (D / 2) * 0.55;
      const surf = (o) => this.slopes({ c, lift: S.lift, sag: 0.02 * w, ...o });
      if (k === 'seidin') {
        const H = h * 1.05, t1 = 0.56, inset = min(D * 0.5, W * 0.3), yy = (t) => H * (t * (1 - c) + c * t * t);
        surf({ W, D, H, hip: inset, t1, y0: drop, nu: rich ? 6 : 4, nt: 3, sag: 0 });
        const W2 = W - inset * 2 * t1 + 0.5, D2 = D * (1 - t1) + 0.2, y2 = drop + yy(t1) - 0.02;
        surf({ W: W2, D: D2, H: H - yy(t1) + 0.1, hip: 0, y0: y2, c: 0.25, lift: 0.12, sag: 0, nu: 3, nt: 3 });
        for (const s of [-1, 1]) this.add('wall', grid(4, 1, (u, v) => [s * (W2 / 2 - 0.3), y2 - 0.05 + v * (H - yy(t1)) * max(0, 1 - abs(u * 2 - 1)) ** 1.15, (u - 0.5) * (D2 - 0.25)], s > 0), 'wall');
        const top = y2 + H - yy(t1) + 0.1;
        this.wood(W2 + 0.1, 0.24, 0.2, [0, top + 0.08, 0], undefined, 'ridge');
        for (const s of [-1, 1]) { this.add('detail', tube([[s * (W2 / 2 - 0.15), top + 0.1, 0], [s * (W2 / 2 + 0.12), top + 0.3, 0], [s * (W2 / 2 + 0.02), top + 0.65, 0]], 0.08, 5), 'gold'); if (rich) for (const z of [-1, 1]) this.add('detail', tube([[s * (W / 2 - inset * t1), y2, z * D * (1 - t1) / 2], [s * (W / 2 - inset * 0.25), drop + yy(0.25) + 0.2, z * D * 0.375], [s * (W / 2 + 0.05), drop + S.lift + 0.12, z * (D / 2 + 0.05)]], 0.07, 4), 'ridge'); }
        if (rich) for (const s of [-1, 1]) for (const z of [-1, 1]) this.at([s * (W / 2 - 0.1), drop + S.lift - 0.08, z * (D / 2 - 0.1)], 0, () => { this.good(() => this.lantern(0.75)); this.evil(() => this.add('detail', gem(), [PEWTER, RUST], [0, -0.35, 0], [0, 0, 0], [0.08, 0.35, 0.08])); });
        if (spikes) this.spikes(W2 * 0.8, top + 0.15, 0.55);
        return this;
      }
      const inset = hip * D * 0.5;
      surf({ W, D, H: h - drop, hip: inset, y0: drop, nu: hip ? 4 : 5, nt: 3 });
      const L = W / 2 - inset;
      if (!hip) for (const s of [-1, 1]) {
        const y = (z) => { const t = 1 - abs(z) / (D / 2); return drop + (h - drop) * (t * (1 - c) + c * t * t) - 0.08; };
        this.add(k === 'fjell' ? 'detail' : 'wall', grid(6, 1, (u, v) => { const z = (u - 0.5) * (d - 0.02); const Y = v ? y(z) : -0.15; return [s * (w / 2 - 0.02), Y, z, z + 7, Y + 2.2]; }, s > 0), 'wall', undefined, undefined, 1, { uv: true, grain: k === 'fjell' });
      }
      if (k === 'fjell') {
        for (const s of [-1, 1]) if (!hip) {
          for (const z of [-1, 1]) {
            const a = [s * W / 2, drop - 0.12, z * (D / 2 + 0.06)], b = [s * W / 2, h + 0.62, -z * 0.5];
            this.beam(a, b, 0.2, 'trim');
            if (rich) this.add('detail', tube([b, [b[0], b[1] + 0.35, b[2] - z * 0.12], [b[0], b[1] + 0.5, b[2] - z * 0.45], [b[0], b[1] + 0.22, b[2] - z * 0.55]], 0.09, 4), 'trim'); // ram's horn at the crossing
          }
          if (rich) { this.add('detail', cyl(0.24, 0.24, 0.1, 6), 'gold', [s * (W / 2 + 0.1), h - 0.02, 0], [0, 0, PI / 2]); this.beam([s * W / 2, h * 0.28, -d * 0.3], [s * W / 2, h * 0.28, d * 0.3], 0.14); }
        }
        for (const z of [-1, 1]) this.add('detail', cyl(0.12, 0.12, W, 5), 'wood', [0, drop - 0.02, z * (D / 2 + 0.02)], [0, 0, PI / 2], 1, { grain: true });
        if (rich) this.grass(W, D, h, drop, 80, inset);
      } else {
        const cap = (p, q, n, low = 0) => { const at = (t) => [0, 1, 2].map((j) => p[j] + (q[j] - p[j]) * t - (j === 1 ? low * 4 * t * (1 - t) : 0)); for (let i = 0; i < n; i++) this.beamRound(at((i - 0.06) / n), at((i + 1.06) / n), 0.13, hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / n); };
        if (L > 0.3) cap([-L, h + 0.02, 0], [L, h + 0.02, 0], rich ? max(3, round(L * 2 / 0.85)) : 4, 0.02 * w);
        if (hip) for (const s of [-1, 1]) for (const z of [-1, 1]) cap([s * L, h, 0], [s * W / 2, drop + S.lift + 0.04, z * D / 2], rich ? 4 : 2);
        if (rich) { let n = 0; for (const z of [-1, 1]) for (let x = -W / 2 + 0.25, i = 0; x < W / 2 - 0.1; x += 0.55, i++, n++) if (!Fine.fine.on) this.add('detail', Fine.drum(0.15, 0.13, 0.34, 3, 1, true, -PI / 2, PI), i % 3 ? 'roof' : 'ridge', [x, drop + 0.05, z * (D / 2 + 0.02)], [z * (PI / 2 - 0.2), 0, 0], 1, { jitter: 0.12 }); if (Fine.fine.on) this.quiet(() => surf({ W, D, H: h - drop, hip: inset, y0: drop, eaves: true }), n); }
      }
      if (spikes) { this.spikes(max(0.5, L * 1.7), h, 0.5); this.evil(() => { for (const s of [-1, 1]) this.add('detail', needle(0.13, 1.5, 5), [PEWTER, PEWTER], [s * L, h + 0.6, 0]); }, [0, h, 0]); }
      return this;
    }, { evil: this.roofEvil(d, h, stretch) });
  }
  beamRound(p, q, r, l) {
    const a = new V3(...p), b = new V3(...q), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), b.clone().sub(a).normalize()));
    return this.add('detail', Fine.drum(r, r * 1.15, l * 1.14, Fine.fine.on ? 7 : 5, 1, true), 'ridge', a.add(b).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z], 1, { jitter: 0.12 });
  }
  /** Curved roof planes with a thick edge. The four sides meet on the hips. */
  slopes({ W, D, H, hip = 0, t1 = 1, y0 = 0, c = 0.2, lift = 0, sag = 0, nu = 6, nt = 4, th = 0.14, eaves = false }) {
    const y = (u, t) => y0 + H * (t * (1 - c) + c * t * t) + lift * abs(u) ** 3 * (1 - t) ** 2 - sag * (1 - u * u) * t, slope = hypot(D / 2, H);
    if (Fine.fine.on && this.people !== 'ash') { nu = round(nu * 1.35); nt = round(nt * 1.35); }
    const planes = [[1, false, false], [-1, false, true]]; if (hip) planes.push([1, true, true], [-1, true, false]);
    for (const [s, end, flip] of /** @type {[number, boolean, boolean][]} */ (planes)) {
      const f = (dy) => (a, b) => { const u = a * 2 - 1, t = b * t1, x = end ? s * (W / 2 - hip * t) : u * (W / 2 - hip * t), z = end ? u * D / 2 * (1 - t) : s * D / 2 * (1 - t); return [x, y(u, t) - dy, z, end ? z : x, t * slope]; };
      if (eaves) { // only the last row of tiles
        const rise = H * (1 - c) / hypot(H * (1 - c), D / 2), out = s * sqrt(1 - rise * rise);
        this.add('roof', Fine.eaves(end ? D / 2 : W / 2, (x, v) => { const q = onGrid(f(0), nu, nt)((x / (end ? D / 2 : W / 2) + 1) / 2, v / slope / t1); q[end ? 2 : 0] = x; return q; }, end ? [s * rise, abs(out), 0] : [0, abs(out), s * rise]), 'roof', undefined, undefined, 1, { uv: true, jitter: 0.02, open: true });
        continue;
      }
      this.add('roof', grid(nu, nt, f(0), flip), 'roof', undefined, undefined, 1, { uv: true, jitter: 0.02 });
      this.add('detail', grid(nu, 2, f(th), !flip), 'wood', undefined, undefined, 1, { grain: true });
      this.add('detail', grid(nu, 1, (a, b) => f(b ? 0 : th)(a, 0), flip), 'trim');
      if (!hip) for (const e of [0, 1]) this.add('detail', grid(nt, 1, (a, b) => { const q = f(b ? -0.03 : th + 0.05)(e, a); q[0] += e ? 0.01 : -0.01; return q; }, (e === 1) === flip), 'trim');
    }
  }
  /** Stepped top of the ash people: receding terraces with a turquoise band and a crest of feathers. */
  steps(w, d, h, rich, flat) {
    const n = flat ? 1 : 3;
    for (let i = 0, y = 0; i < n; i++) {
      const a = 1 - i * 0.27, H = h / n, W = w * a + 0.3, D = d * a + 0.3;
      this.add('roof', taper(W, H, D, 0.94, 0.94), i % 2 ? 'stone' : 'roof', [0, y, 0]);
      this.add('detail', box(W * 0.94 + 0.12, 0.13, D * 0.94 + 0.12), i % 2 ? 'second' : 'trim', [0, y + H - 0.1, 0]);
      if (rich) for (const x of [-1, 1]) for (const z of [-1, 1]) { this.add('stone', taper(0.34, 0.42, 0.34, 0.5), 'post', [x * (W * 0.47 - 0.17), y + H, z * (D * 0.47 - 0.17)]); this.evil(() => this.add('detail', needle(0.12, 0.85), [PEWTER, PEWTER], [x * (W * 0.47 - 0.17), y + H + 0.5, z * (D * 0.47 - 0.17)]), [x * W * 0.45, y + H, z * D * 0.45]); }
      y += H;
    }
    if (rich && !flat) this.at([0, h, 0], 0, () => this.crest(min(2.2, d * 0.34)));
    return this;
  }
  /** Fan of feathers. In evil it is ragged and pointed. */
  crest(r = 1.2, n = 9) {
    this.add('stone', taper(r * 0.7, 0.3, 0.35, 0.8), 'post');
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1) - 0.5) * 2.3, l = r * (1 - 0.25 * abs(a) / 1.15), col = [['#ff7a45'], ['#2bb5ad'], ['#f6c64f']][i % 3], f = (k, w) => grid(2, 3, (u, v) => [(u - 0.5) * w * sin(min(1, v * 0.9 + 0.12) * PI) ** 0.7, v * k, 0.03 * (1 - abs(u * 2 - 1))]);
      const sharp = (v) => { v.x *= 0.55; v.y *= 1.25; };
      this.add('detail', f(l, r * 0.27), /** @type {any} */ (col), [sin(a) * 0.12, 0.2, 0.02 * (i % 2)], [0, 0, -a], 1, { evil: sharp });
      this.add('detail', f(l * 0.24, r * 0.15), ['#fff0d0'], [sin(a) * (0.12 + l * 0.7), 0.2 + cos(a) * l * 0.7, 0.05 + 0.02 * (i % 2)], [0, 0, -a], 1, { evil: sharp, glow: 0.25 });
    }
    return this;
  }
  grass(W, D, h, drop, n, inset = 0) {
    const { rr, pick } = this.r, blades = [], c = this.S.curve;
    for (let i = 0; i < n; i++) { const t = rr(0, 1) ** 1.3, x = rr(-1, 1) * (W / 2 - inset * t - 0.1), s = i % 2 ? 1 : -1, z = s * D / 2 * (1 - t), y = drop + (h - drop) * (t * (1 - c) + c * t * t) - 0.05, l = rr(0.22, 0.5), a = rr(0, 6.3); blades.push([x, y, z, l, a]); }
    this.add('detail', soup(blades.map(([x, y, z, l, a]) => [[x - 0.05 * cos(a), y, z - 0.05 * sin(a)], [x + 0.05 * cos(a), y, z + 0.05 * sin(a)], [x + 0.12 * sin(a), y + l, z + 0.12 * cos(a)]])), ['#8fb547']);
    this.good(() => { for (let i = 0; i < 12; i++) { const [x, y, z, l] = blades[i]; this.add('detail', bud(), pick(this.S.flowers), [x, y + l * 0.8, z], [0, i, 0], 0.09); } }, [0, h * 0.5, 0]);
  }
  /** Lean-to roof: high edge on z = 0, low edge at z = d, eaves drop by h. */
  shed(w, d, h = 0.8, { rich = false } = {}) {
    const f = (dy) => (u, v) => [(u - 0.5) * w, -h * (1 - v) ** 1.1 - dy, d * (1 - v), (u - 0.5) * w, v * d], sh = this.people === 'ash';
    this.add('roof', grid(3, 3, f(0)), 'roof', undefined, undefined, 1, { uv: true }); this.add('detail', grid(3, 1, f(0.12), true), 'wood', undefined, undefined, 1, { grain: true });
    this.add('detail', grid(3, 1, (u, v) => f(v ? 0 : 0.13)(u, 0)), 'trim'); for (const e of [0, 1]) this.add('detail', grid(3, 1, (u, v) => f(v ? -0.02 : 0.13)(e, u), !e), 'trim');
    if (rich && !sh && this.people === 'lindra') {
      let n = 0; for (let x = -w / 2 + 0.2; x < w / 2; x += 0.45, n++) if (!Fine.fine.on) this.add('detail', Fine.drum(0.14, 0.12, 0.3, 3, 1, true, -PI / 2, PI), 'roof', [x, -h + 0.03, d + 0.02], [PI / 2 - 0.2, 0, 0], 1, { jitter: 0.12 });
      const l = hypot(h * 1.1, d); if (Fine.fine.on) this.quiet(() => this.add('roof', Fine.eaves(w / 2, (x, v) => onGrid(f(0), 3, 3)(x / w + 0.5, v / d), [0, d / l, h * 1.1 / l]), 'roof', undefined, undefined, 1, { uv: true, jitter: 0.02, open: true }), n);
    }
    return this;
  }

  // -------------------------------------------------------------- wall furniture (faces +z, stands on the wall plane)

  /** Frame around an arched opening: front, outside and inside. */
  surround(w, h, rise = 0, t = 0.16, depth = 0.14, c = 'trim', mat = 'stone', k = 0) {
    if (Fine.fine.on) return this.quiet((r) => this.add(mat, Fine.frame(w, h, rise, t, depth, r, { cut: mat === 'stone', lintel: mat === 'stone' && this.people !== 'ash' ? 3 : 1 }), c, undefined, undefined, 1, { evil: k ? peak(w + 2 * t, h, k) : undefined, jitter: 0, fine: true, uv: true, grain: mat === 'detail' }), 3);
    const n = rise ? 4 : 2, pts = [[-w / 2, 0], ...[...Array(n + 1)].map((_, i) => { const x = (i / n - 0.5) * w; return [x, archY(x, w, h, rise)]; }), [w / 2, 0]], m = pts.length - 1;
    const out = ([x, y]) => (y <= 0 ? [x + (x > 0 ? t : -t), 0] : [x * (1 + 2 * t / w), y + t]);
    const q = (i) => pts[round(i * m)];
    for (const f of [(u, v) => [...(v ? q(u) : out(q(u))), depth], (u, v) => [...q(u), v ? 0 : depth], (u, v) => [...out(q(u)), v ? depth : 0]]) this.add(mat, grid(m, 1, f, true).toNonIndexed(), c, undefined, undefined, 1, { evil: k ? peak(w + 2 * t, h, k) : undefined, jitter: 0, fine: true });
    return this;
  }
  /** Filled arched shape: door leaf, pane, opening. */
  leaf(w, h, rise, c, z = 0.03, o = {}, k = 0) {
    if (Fine.fine.on && rise) { const n = 12, X = (u) => -cos(u * PI) * w / 2, Y = (u) => h + rise * sin(u * PI) + 0.005; return this.add('detail', grid(n, 1, (u, v) => { const x = X(u), y = v ? Y(u) : 0; return c === 'pane' ? [x, y, z, x / w + 0.5, y / (h + rise)] : [x, y, z, y, x * 2]; }), c, undefined, undefined, 1, { uv: true, evil: k ? peak(w, h, k) : undefined, glass: c === 'pane', ...o }); }
    return this.add('detail', grid(rise ? 4 : 2, 1, (u, v) => [(u - 0.5) * w, v ? archY((u - 0.5) * w, w, h, rise) : 0, z, c === 'pane' ? u : v * h, c === 'pane' ? v : u * w * 2]), c, undefined, undefined, 1, { uv: true, evil: k ? peak(w, h, k) : undefined, glass: c === 'pane', ...o });
  }

  /** Door leaf of upright boards that differ a little, dark in the joints. */
  planks(w, h, rise, k = 0) {
    const n = max(3, round(w / 0.26)), W = w / n, evil = k ? peak(w, h, k) : undefined;
    for (let i = 0; i < n; i++) { const a = i * W - w / 2, z = 0.17 + this.r.rr(-0.008, 0.008), X = Fine.fine.on ? [a, a + 0.012, a + W / 2, a + W - 0.012, a + W] : [a, a + 0.012, a + W - 0.012, a + W], m = X.length - 1, over = Fine.fine.on && rise ? 0.012 : 0; // the joints belong to both neighbours, so the far version keeps the door
      const g = grid(m, 1, (u, v) => { const j = round(u * m), y = v ? archY(X[j], w + over * 2, h, rise + over) : 0; return [X[j], y, j % m ? z : 0.135, v * h + i * 0.7, i * 0.31 + X[j] - a]; });
      if (Fine.fine.on) g.setAttribute('edge', new T.Float32BufferAttribute([0, 1].flatMap(() => X.flatMap((x) => [x - a - W / 2, W / 2 - 0.008, 0, 15])), 4));
      this.add('detail', g, 'door', undefined, undefined, 1, { uv: true, grain: true, evil, jitter: 0.13 }); }
    return this;
  }

  /** Flat strip of wood just in front of the wall. */
  strip(w, h, x, y, z = 0.06, c = 'wood') { return this.add('detail', grid(1, 1, (u, v) => [x + (u - 0.5) * w, y + (v - 0.5) * h, z]), c, undefined, undefined, 1, { grain: true }); }

  /** Window, origin in the middle of the sill. box: flowers, shutters: true or false, evil: narrow and pointed with ice light. */
  window({ w = 0.8, h = 1.1, shutters = true, box: flowers = false, rise = 0, bars = true } = {}) {
    const S = this.S, k = this.people, p = 0.27, out = k === 'fjell' ? 0.08 : 0;
    this.at([0, 0, out], 0, () => {
      if (k === 'kambara') {
        const a = min(w * 0.4, h * 0.27);
        this.leaf(w * 0.7, h - a + rise, a, 'pane', 0.04, { glow: 1 }, p);
        this.strip(0.055, h + rise, 0, (h + rise) / 2, 0.06);
        this.wood(w + 0.08, 0.12, 0.25, [0, -0.02, 0.08]);
        for (const s of [-1, 1]) this.strip(0.09, h + rise, s * w * 0.4, (h + rise) / 2, 0.05, 'ridge');
        return;
      }
      this.leaf(w, h, rise, 'pane', 0.03, { glow: 1, grain: false }, p);
      if (k === 'seidin') {
        this.surround(w, h, 0, 0.1, 0.2, 'post', 'detail', p);
        for (const x of [-0.17, 0.17]) this.strip(0.045, h, x * w, h / 2, 0.06); for (const y of [0.33, 0.66]) this.strip(w, 0.045, 0, y * h, 0.07);
      } else if (k === 'ash') {
        this.surround(w * 0.8, h, 0, 0.2, 0.25, 'post', 'stone', p); this.add('detail', box(w + 0.35, 0.14, 0.24), 'trim', [0, h + 0.24, 0.08], undefined, 1, { hide: '-z' }); for (const x of [-1, 0, 1]) this.strip(0.14, 0.14, x * w * 0.38, h + 0.42, 0.06, 'second');
      } else {
        this.surround(w, h, rise, k === 'fjell' ? 0.13 : 0.12, 0.23, k === 'fjell' ? 'trim' : 'trim', k === 'fjell' ? 'detail' : 'stone', p);
        if (bars) { this.strip(0.06, h, 0, h / 2, 0.055); this.strip(w, 0.06, 0, h * 0.55, 0.06); }
        if (k === 'fjell' && !rise) this.add('detail', grid(2, 1, (u, v) => [(u - 0.5) * (w + 0.5), h + 0.1 + v * (0.12 + 0.24 * (1 - abs(u * 2 - 1))), 0.13]), 'trim');
      }
      this.add(k === 'lindra' ? 'stone' : 'detail', box(w + 0.36, 0.1, 0.3), k === 'lindra' ? 'stone' : 'wood', [0, -0.05, 0.12], undefined, 1, { hide: '-z-y' });
      if (shutters && k !== 'seidin' && k !== 'ash') for (const s of [-1, 1]) this.at([s * (w / 2 + 0.13), 0, 0.05], s * this.r.rr(0.05, 0.4), () => {
        const W = w * 0.5; this.wood(W, h, 0.05, [s * W / 2, h / 2, 0.02], undefined, 'accent', { hide: '-z-y' }); for (const y of [0.2, 0.8]) this.strip(W * 0.86, 0.09, s * W / 2, h * y, 0.055, 'second');
      });
    }, { evil: (v) => { v.x *= 0.62; v.y *= v.y > 0 ? 1.1 : 1; } });
    if (flowers) { this.good(() => this.at([0, -0.32, 0.24 + out], 0, () => this.flowerBox(w + 0.3)), [0, -0.1, 0]); this.evil(() => { for (const x of [-0.3, 0, 0.3]) this.add('detail', needle(0.05, 0.42, 3), [PEWTER, PEWTER], [x * w, -0.02, 0.33], [1.2, 0, 0]); }); }
    return this;
  }
  /** Door on the ground, origin in the middle of the threshold. */
  door({ w = 1.15, h = 2, rise = 0.35, step = true, canopy = false } = {}) {
    const k = this.people, p = 0.35;
    this.at([0, 0, k === 'fjell' ? 0.08 : 0], 0, () => {
      if (k === 'seidin') {
        w *= 1.35; this.leaf(w, h, 0, 'pane', 0.03, { glow: 0.6, grain: false }, p); this.surround(w, h, 0, 0.16, 0.16, 'post', 'detail', p);
        for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) this.strip(x ? 0.05 : 0.1, h, x * w * 0.96, h / 2, 0.06); for (const y of [0.4, 0.7]) this.strip(w, 0.05, 0, y * h, 0.07); this.strip(w, h * 0.22, 0, h * 0.11, 0.08, 'door');
      } else if (k === 'ash') {
        this.leaf(w, h, 0, ['#2e2521'], 0.02, {}, p); this.surround(w, h, 0, 0.32, 0.26, 'post', 'stone', p); this.add('detail', box(w + 1, 0.2, 0.36), 'trim', [0, h + 0.42, 0.14]); this.add('detail', box(w + 0.5, 0.18, 0.3), 'second', [0, h + 0.62, 0.12]);
        for (const s of [-1, 1]) this.add('detail', grid(3, 3, (u, v) => [s * w / 2 * (1 - u * (0.25 + 0.6 * v * v)), h * (0.12 + 0.88 * v), 0.08 + 0.05 * sin(u * 9)]), 'accent'); // curtain
      } else {
        if (k === 'kambara') {
          const a = max(rise, w * 0.48), y = h + rise - a;
          this.planks(w, y, a, p); this.surround(w, y, a, w * 0.18, 0.27, 'trim', 'stone', p);
          this.strip(w * 0.08, y, 0, y / 2, 0.2, 'gold');
          for (const s of [-1, 1]) this.add('detail', Fine.hoop(0.08, 0.019, 3, 10), 'gold', [s * w * 0.16, h * 0.53, 0.21]);
          this.evil(() => { for (const v of [0.17, 0.86]) this.strip(w, 0.15, 0, y * v, 0.21, 'wood'); }, [0, y * 0.5, 0.2]);
          return;
        }
        this.planks(w, h, rise, p); this.surround(w, h, rise, 0.2, 0.34, k === 'fjell' ? 'post' : 'stone', k === 'fjell' ? 'detail' : 'stone', p);
        for (const y of [0.24, 0.78]) { this.add('detail', box(w * 0.8, 0.075, 0.03), IRON, [-w * 0.09, h * y, 0.2], undefined, 1, { hide: '-z' }); this.add('detail', Fine.drum(0.035, 0.035, 0.17, 5, 1, true), IRON, [-w / 2 + 0.03, h * y, 0.2]); for (const x of [-0.3, 0, 0.27]) this.add('detail', gem(), IRON, [x * w, h * y, 0.216], undefined, 0.02); }
        this.add('detail', Fine.hoop(0.065, 0.014, 3, 9), 'gold', [w * 0.34, h * 0.5, 0.21]);
        if (k === 'fjell') for (const s of [-1, 1]) this.add('detail', tube([[s * (w / 2 + 0.28), 0, 0.12], [s * (w / 2 + 0.24), h, 0.14], [s * w * 0.3, h + 0.75, 0.16], [s * w * 0.12, h + 0.6, 0.16]], 0.08, 4), 'trim');
      }
    }, { evil: (v) => { v.x *= 0.88; v.y *= 1.1; } });
    if (canopy) this.at([0, h + (Fine.fine.on ? 0.95 : 0.75), 0], 0, () => this.awning(w + 1, 1));
    if (step) { this.stoneBox(w + 0.8, 0.16, 0.8, [0, 0, 0.35]); }
    return this;
  }
  /** Steps rising towards -z; the top step touches the origin at height h. */
  stairs(w, h, { depth = 0.34, rise = 0.2, c = 'stone' } = {}) {
    const n = max(1, round(h / rise)); for (let i = 0; i < n; i++) this.add('stone', box(w + (n - i) * 0.04, h / n * (n - i), depth * 1.02), c, [0, h / n * (n - i) / 2, (i + 0.5) * depth], [0, (this.r.rnd() - 0.5) * 0.02, 0], 1, { hide: '-z-y' });
    return this;
  }
  column(h, r = 0.18, c = 'post') {
    const k = this.people, m = k === 'fjell' || k === 'seidin' ? 'detail' : 'stone';
    if (k === 'ash') { this.add('stone', taper(r * 2.2, h, r * 2.2, 0.8), c); this.add('detail', box(r * 2.2, 0.14, r * 2.2), 'trim', [0, h * 0.8, 0]); } else this.add(m, Fine.drum(r * 0.84, r, h, 7, 1, true).translate(0, h / 2, 0), c, undefined, undefined, 1, { grain: m === 'detail' });
    if (Fine.fine.on && m === 'stone' && k !== 'ash') this.quiet(() => { this.add('stone', Fine.turned([[r * 1.36, 0.16], [r * 1.02, 0.27]], 7), 'stone'); this.add('stone', Fine.turned([[r * 0.85, h - 0.34], [r * 0.93, h - 0.27], [r * 1.14, h - 0.2]], 7), 'trim'); });
    this.add('stone', box(r * 2.8, 0.16, r * 2.8), 'stone', [0, 0.08, 0], undefined, 1, { hide: '-y' }); this.add(m, taper(r * 2.1, 0.22, r * 2.1, 1.45), 'trim', [0, h - 0.22, 0], undefined, 1, { hide: '+y' });
    return this;
  }
  /** Row of n arches from -w/2 to w/2, h high, on columns. The wall above is as thick as `t`. */
  arcade(w, h, n, { t = 0.36, spring = h * 0.62, c = 'wall', r = 0.17 } = {}) {
    const B = w / n, a = B - r * 2, rise = min(a / 2, h - spring - 0.25), square = this.people === 'fjell' || this.people === 'ash' || this.people === 'seidin', mat = this.people === 'fjell' ? 'detail' : this.people === 'ash' ? 'stone' : 'wall', N = Fine.fine.on && !square ? 16 : 8, y = (x) => (square ? h - 0.45 : abs(x) >= a / 2 ? spring : archY(x, a, spring, rise)), pk = (v) => { if (v.y < h - 0.01 && v.y > spring * 0.9) v.y -= 0.35 * min(1, abs(v.x) / (a / 2)) * (square ? 1 : 0.5); };
    for (let i = 0; i < n; i++) this.at([(i + 0.5) * B - w / 2, 0, 0], 0, () => {
      const X = (u) => (u <= 0.001 ? -B / 2 : u >= 0.999 ? B / 2 : Fine.fine.on && !square ? -cos((u - 1 / N) / (1 - 2 / N) * PI) * a / 2 : (u - 1 / N) / (1 - 2 / N) * a - a / 2);
      for (const s of [1, -1]) this.add(mat, grid(N, 1, (u, v) => { const x = X(u); return [x, v ? h : y(x), s * t / 2]; }, s < 0), c, undefined, undefined, 1, { evil: pk, grain: true, jitter: 0 });
      if (Fine.fine.on && !square) this.quiet((q) => { this.add('stone', Fine.ringStones(a / 2, spring, rise, min(0.2, r * 0.95), t / 2, 1, q), 'trim', undefined, undefined, 1, { evil: pk, uv: true, jitter: 0, fine: true }); });
      this.add(mat, grid(N, 1, (u, v) => { const x = X(u); return [x, y(x), (0.5 - v) * t]; }, true), c, undefined, undefined, 1, { evil: pk, jitter: 0 });
    });
    const low = square ? h - 0.45 : spring; this.add(mat, grid(n, 1, (u, v) => [(u - 0.5) * w, h, (0.5 - v) * t]), c, undefined, undefined, 1, { jitter: 0 }); for (const s of [-1, 1]) this.add(mat, grid(1, 1, (u, v) => [s * w / 2, low + v * (h - low), (u - 0.5) * t], s > 0), c, undefined, undefined, 1, { grain: true, jitter: 0 });
    for (let i = 0; i <= n; i++) this.at([i * B - w / 2, 0, 0], 0, () => this.column(square ? h - 0.4 : spring, r));
    return this;
  }
  /** Striped cloth over a door or stall: d deep, sloping down, with a scalloped edge. */
  awning(w, d = 1.2, { c = ['accent', 'second'], poles = 0, drop = 0.45 } = {}) {
    const n = max(3, round(w / 0.45)), W = w / n;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * W - w / 2; this.add('detail', grid(1, 2, (u, v) => [x + (u - 0.5) * W, -drop * (1 - v) - 0.12 * sin(v * PI), d * (1 - v)]), c[i % 2]);
      this.add('detail', grid(2, 1, (u, v) => [x + (u - 0.5) * W, -drop - v * (0.14 + 0.12 * (1 - abs(u * 2 - 1))), d + 0.01], false), c[i % 2], undefined, undefined, 1, { evil: (v) => { if (v.y < -drop - 0.2) v.y -= 0.3; } });
    }
    if (poles) for (const s of [-1, 1]) this.beam([s * (w / 2 - 0.08), -poles, d - 0.05], [s * (w / 2 - 0.08), -drop, d - 0.05], 0.09); else for (const s of [-1, 1]) this.beam([s * (w / 2 - 0.1), -drop - 0.3, 0.02], [s * (w / 2 - 0.1), -drop - 0.1, d - 0.12], 0.05);
    return this;
  }
  /** Balcony: slab, brackets and railing; w wide, d deep, origin on the wall at floor height. */
  balcony(w = 1.8, d = 0.9, { rail = 0.85, c = 'wood' } = {}) {
    const k = this.people; this.wood(w, 0.12, d, [0, -0.06, d / 2], undefined, 'wood', { hide: '-z' }); for (const s of [-1, 1]) this.beam([s * (w / 2 - 0.2), -0.7, 0], [s * (w / 2 - 0.2), -0.1, d * 0.8], 0.1);
    const n = round(w / 0.34); for (let i = 0; i <= n; i++) this.add('detail', Fine.drum(0.03, 0.03, rail, 3, 1, true), i % n ? IRON : c, [(i / n - 0.5) * (w - 0.08), rail / 2, d - 0.05], undefined, 1, { evil: (v) => { if (v.y > 0) v.y += i % 2 ? 0.1 : 0.35; } });
    for (const s of [-1, 1]) { this.wood(0.07, 0.07, d, [s * (w / 2 - 0.04), rail, d / 2], undefined, c, { hide: '-z+z' }); this.add('detail', Fine.drum(0.03, 0.03, rail, 3, 1, true), c, [s * (w / 2 - 0.04), rail / 2, d * 0.45]); }
    this.wood(w, 0.08, 0.1, [0, rail, d - 0.05], undefined, k === 'seidin' ? 'post' : c);
    return this;
  }

  // -------------------------------------------------------------- small things

  /** Origin: middle of the bottom. */
  flowerBox(w = 1, c = 'wood') {
    const { rr, pick } = this.r; this.wood(w, 0.2, 0.24, [0, 0.1, 0], undefined, c, { hide: '-z-y' });
    for (let i = 0, n = max(2, round(w / 0.3)); i < n; i++) { const z = rr(0, 0.06), turn = [rr(0, 1), rr(0, 3), 0]; this.add('detail', gem(), LEAF, [(i + 0.5) / n * w - w / 2, 0.24, z], Fine.leafy() ? [0.25, turn[1], 0] : turn, [0.2, 0.16, 0.17]); }
    for (let i = 0, n = round(w * 7); i < n; i++) this.add('detail', bud(), pick(this.S.flowers), [rr(-0.5, 0.5) * w, rr(0.14, 0.44), rr(0.02, 0.2)], [rr(0, 3), rr(0, 3), 0], rr(0.055, 0.085));
    return this;
  }
  /** Pot with flowers, tree: a clipped little tree that turns into a black thorn cone. */
  pot({ tree = 0, r = 0.26, c = ['#c4683f'] } = {}) {
    const { rr, pick } = this.r, n = Fine.fine.on ? 20 : 6; this.add('detail', Fine.drum(r, r * 0.65, r * 1.6, n, 1, true), /** @type {any} */ (c), [0, r * 0.8, 0]); this.add('detail', Fine.drum(r * 1.14, r * 1.14, r * 0.3, n), /** @type {any} */ (c), [0, r * 1.5, 0]);
    if (Fine.fine.on) this.quiet(() => this.add('detail', Fine.disc(r, 12).rotateX(-PI / 2), ['#4f473d'], [0, r * 1.66, 0]));
    if (!tree) this.quiet(() => Fine.leafy() && this.add('detail', gem(), LEAF, [0, r * 1.95, 0], undefined, [r * 0.95, r * 0.75, r * 0.95], { evil: (v) => { v.y *= 1.25; } }));
    if (tree) { this.add('detail', Fine.drum(0.04, 0.05, tree * 0.5, 3, 1, true), 'wood', [0, r * 1.6 + tree * 0.22, 0]); for (let i = 0; i < 2; i++) this.add('detail', blob(), LEAF, [0, r * 1.6 + tree * (0.44 + i * 0.3), 0], [0, i * 2, 0], [tree * (0.26 - i * 0.08), tree * (0.24 - i * 0.03), tree * (0.26 - i * 0.08)], { evil: (v) => { v.x *= 0.6; v.z *= 0.6; v.y *= 1.6; } }); }
    this.good(() => { for (let i = 0; i < (tree ? 5 : 8); i++) { const a = rr(0, 6.3); if (tree) this.add('detail', bud(), pick(this.S.flowers), [cos(a) * tree * 0.22, r * 1.6 + tree * rr(0.4, 0.8), sin(a) * tree * 0.22], [a, a, 0], 0.07); else this.add('detail', i < 3 ? gem() : bud(), i < 3 ? LEAF : pick(this.S.flowers), [cos(a) * r * 0.7, r * (i < 3 ? 1.8 : rr(2, 2.7)), sin(a) * r * 0.7], [a, a, 0], i < 3 ? 0.18 : 0.08); } }, [0, r, 0]);
    return this;
  }
  /** Climbing plant, w × h on the wall, thicker at the bottom. In evil bare thorny shoots. */
  vine(w = 1.6, h = 2.6, { blossom = true, n = 44 } = {}) {
    const { rr, pick } = this.r, stems = [0, 1, 2].map((i) => { const x = (i - 1) * w * 0.3; return [[0, 0, 0.05], [x * 0.5, h * 0.35, 0.09], [x * 1.3 + rr(-0.1, 0.1), h * 0.7, 0.06], [x + rr(-0.3, 0.3), h, 0.08]]; }), leaves = [];
    for (const s of stems) this.add('detail', tube(s, Fine.fine.on ? 0.024 : 0.035, Fine.fine.on ? 5 : 3), ['#7a5a3a']);
    this.quiet((q) => { if (!Fine.leafy()) return; const m = round(min(n * 2.2, 26 * w * h)), at = [...Array(m)].map((_, i) => { const s = stems[i % 3], t = (0.12 + 0.88 * ((i * 0.381966 + 0.2) % 1)) ** 0.75 * 2.999, j = floor(t); return [0, 1, 2].map((e) => s[j][e] + (s[j + 1][e] - s[j][e]) * (t - j)).map((v, e) => v + (e === 0 ? q.rr(-0.26, 0.26) * w : e === 1 ? q.rr(-0.22, 0.18) : q.rr(0.0, 0.13))); }); this.add('detail', Fine.climbing(at, n), LEAF, undefined, undefined, 1, { jitter: 0 }); });
    this.good(() => {
      for (let i = 0; i < n; i++) { const s = stems[i % 3], t = rr(0.12, 1) * 2.999, j = Math.floor(t), q = [0, 1, 2].map((e) => s[j][e] + (s[j + 1][e] - s[j][e]) * (t - j)), x = q[0] + rr(-0.2, 0.2) * w, y = q[1] + rr(-0.22, 0.18), z = rr(0.07, 0.2), a = rr(0, 6.3), l = rr(0.18, 0.31); const m = l * 0.6, A = [x - l * cos(a), y - l * sin(a), z], B = [x + l * cos(a), y + l * sin(a), z + 0.03]; leaves.push([A, [x + m * sin(a), y - m * cos(a), z + 0.06], B], [A, B, [x - m * sin(a), y + m * cos(a), z + 0.04]]); }
      if (Fine.leafy()) this.r.rnd(); else this.add('detail', soup(leaves), LEAF); if (blossom) for (let i = 0; i < 8; i++) this.add('detail', bud(), pick(this.S.flowers), leaves[i * 3 % n][1], [i, i, 0], 0.07);
    });
    this.evil(() => { for (let i = 0; i < 7; i++) { const q = stems[i % 3][1 + i % 3]; this.add('detail', needle(0.03, 0.3, 3), [PEWTER, PEWTER], [q[0] + rr(-0.1, 0.1), q[1] - rr(0, 0.5), 0.18], [1.2, 0, rr(-1, 1)]); } });
    return this;
  }
  chimney(h = 1.4, w = 0.6) {
    const k = this.people; this.add('stone', taper(w, h, w, 0.92), k === 'lindra' ? 'second' : 'stone'); this.add('stone', box(w * 1.25, 0.14, w * 1.25), 'trim', [0, h - 0.08, 0]);
    this.add('detail', Fine.drum(w * 0.2, w * 0.26, 0.34, 7, 1, true), 'ridge', [0, h + 0.15, 0]); this.evil(() => { for (const x of [-1, 1]) for (const z of [-1, 1]) this.add('detail', needle(0.06, 0.7), [PEWTER, PEWTER], [x * w * 0.5, h + 0.3, z * w * 0.5]); }, [0, h - 0.1, 0]);
    return this;
  }
  /** Hanging cloth with a sign, origin at the middle of its top. Longer and forked in evil. */
  banner(w = 0.8, h = 2, { c = 'accent', rod = true } = {}) {
    const long = (v) => { v.y *= 1.35; };
    if (rod) this.beam([-w / 2 - 0.12, 0, 0], [w / 2 + 0.12, 0, 0], 0.06, 'gold');
    hang(this, 9, () => { this.add('detail', grid(4, 5, (u, v) => [(0.5 - u) * w, -v * h - (v === 1 ? 0.22 * abs(u * 2 - 1) : 0), 0.05 * sin(v * 7 + u * 2) * v]), c, undefined, undefined, 1, { evil: long });
    for (const s of [-1, 1]) this.add('detail', grid(1, 5, (u, v) => [s * (w / 2 - 0.05 - (s > 0 ? u : 1 - u) * 0.05), -v * h, 0.05 * sin(v * 7 + 1 + s) * v + 0.02]), 'gold', undefined, undefined, 1, { evil: long }); });
    if (this.people === 'kambara') {
      this.at([0, 0, 0], 0, () => { for (const q of [0.29, 0.67]) this.add('detail', new T.RingGeometry(w * 0.19, w * 0.3, 4), ['#ffca42', '#e34139'], [0, -h * q, 0.058], undefined, [1, h * 0.52 / w, 1]); }, { evil: long });
      return this;
    }
    this.add('detail', Fine.disc(w * 0.24, 8), 'second', [0, -h * 0.38, 0.06], undefined, 1, { evil: (v) => { v.x *= 0.5; v.y *= 1.6; } }); this.add('detail', Fine.disc(w * 0.13, 4), 'gold', [0, -h * 0.38, 0.09], undefined, 1, { evil: (v) => { v.y *= 2.2; }, glow: 0.4 });
    return this;
  }
  /** Little lamp hanging from the origin. */
  lantern(s = 1) {
    const k = this.people; this.at([0, 0, 0], 0, () => {
      this.strip(0.025, 0.2, 0, -0.1, 0, /** @type {any} */ (IRON));
      if (k === 'seidin') { this.add('detail', ball(5), ['#ff6a4a', CANDLE], [0, -0.42, 0], undefined, [0.2, 0.24, 0.2], { glow: 0.8 }); for (const y of [-0.2, -0.64]) this.add('detail', cyl(0.1, 0.1, 0.05, 6), 'gold', [0, y, 0]); } else { this.add('detail', cyl(0.12, 0.08, 0.28, 5), ['#ffd98a', CANDLE], [0, -0.38, 0], undefined, 1, { glow: 1 }); this.add('detail', needle(0.19, 0.16, 5), IRON, [0, -0.2, 0]); this.add('detail', cyl(0.1, 0.1, 0.05, 4), IRON, [0, -0.54, 0]); }
    }, { s });
    return this;
  }
  /** Lamp on a bracket at the wall. Its light is at [0, -0.35, 0.45]. */
  wallLamp() { this.beam([0, 0, 0], [0, 0.08, 0.5], 0.05, IRON); this.beam([0, -0.35, 0], [0, 0.05, 0.3], 0.04, IRON); return this.at([0, 0.06, 0.45], 0, () => this.lantern()); }
  garland(p, q, sag = 0.5) {
    const { pick } = this.r, n = max(4, round(hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / 0.42)), L = sagging(p, q, sag, n), a = Math.atan2(-(q[2] - p[2]), q[0] - p[0]); this.rope(p, q, sag, 0.014, ROPE, 5);
    for (let i = 0; i < n; i++) { const m = [0, 1, 2].map((e) => (L[i][e] + L[i + 1][e]) / 2); hang(this, 9, () => this.add('detail', soup([[[-0.13, 0, 0], [0.13, 0, 0], [0, -0.3, 0.02]]]), i % 2 ? pick(FLOWERS) : this.S.accent[0], m, [0, a, 0])); }
    return this;
  }
  /** Washing on a line from p to q. */
  laundry(p, q, sag = 0.25, n = max(2, round(hypot(q[0] - p[0], q[2] - p[2]) / 0.75))) {
    const { rr, pick } = this.r, L = sagging(p, q, sag, 24), a = Math.atan2(-(q[2] - p[2]), q[0] - p[0]), C0 = [['#fff8ea'], this.S.accent, ['#ff8a70'], ['#ffd873'], ['#cfe6f2'], ['#fff8ea']]; this.rope(p, q, sag, 0.014, ROPE, 6);
    for (let i = 0; i < n; i++) {
      const m = L[round((i + 0.5) / n * 24)], c = pick(C0), w = rr(0.32, 0.56), h = rr(0.45, 0.85), wave = rr(0, 6), shirt = i % 3 === 1, o = { evil: (v) => { v.y *= 1.25; if (v.y < -0.4) v.x *= 0.72; } };
      hang(this, 16, () => this.add('detail', grid(3, 3, (u, v) => [(0.5 - u) * w, -v * h, 0.05 * sin(v * 4 + u * 5 + wave) * v]), c, m, [0, a, 0], 1, o)); if (shirt) for (const s of [-1, 1]) this.add('detail', soup([[[s * w / 2, 0, 0], [s * (w / 2 + 0.2), -0.28, 0.02], [s * w / 2, -0.24, 0]], [[s * (w / 2 + 0.2), -0.28, 0.02], [s * (w / 2 + 0.1), -0.38, 0.02], [s * w / 2, -0.24, 0]]]), c, m, [0, a, 0]);
    }
    return this;
  }
  /** Loaf-shaped cat, sitting on the origin and looking to +z. */
  cat(c = ['#d98a45']) {
    const q = /** @type {any} */ (c); this.add('detail', ball(6), q, [0, 0.14, 0], undefined, [0.13, 0.15, 0.22]); this.add('detail', ball(5), q, [0, 0.3, 0.17], undefined, [0.1, 0.09, 0.09]);
    for (const s of [-1, 1]) { this.add('detail', needle(0.045, 0.1, 3), q, [s * 0.06, 0.4, 0.16]); this.add('detail', gem(), ['#2a2a20', CANDLE], [s * 0.04, 0.315, 0.25], undefined, 0.018, { glow: 0.8 }); }
    return this.add('detail', tube([[0, 0.08, -0.18], [0.14, 0.04, -0.22], [0.2, -0.16, -0.12], [0.16, -0.32, -0.08]], 0.03, 3), q);
  }
  ladder(h = 2.4, w = 0.45) { for (const s of [-1, 1]) this.beam([s * w / 2, 0, 0], [s * w * 0.42, h, 0], 0.07); for (let y = 0.3; y < h - 0.1; y += 0.36) this.wood(w, 0.05, 0.05, [0, y, 0.02], undefined, 'trim'); return this; }
  barrel(s = 1) { this.add('detail', Fine.turned([[0.24, 0], [0.32, 0.4], [0.24, 0.8], [0, 0.78]].map(([x, y]) => new T.Vector2(x, y)), 7), 'wood', undefined, undefined, s, { grain: true }); for (const y of [0.2, 0.6]) this.add('detail', Fine.drum(0.3, 0.3, 0.06, 7, 1, true), IRON, [0, y * s, 0], undefined, s); return this; }
  crate(s = 0.6) { this.wood(s, s, s, [0, s / 2, 0], undefined, 'trim'); for (const y of [0.08, 0.92]) this.wood(s * 1.08, s * 0.14, s * 1.08, [0, s * y, 0]); return this; }
  bench(w = 1.4) { this.wood(w, 0.08, 0.42, [0, 0.46, 0]); for (const s of [-1, 1]) this.wood(0.1, 0.44, 0.36, [s * (w / 2 - 0.18), 0.22, 0]); return this; }
  fence(p, q, h = 0.8) {
    const l = hypot(q[0] - p[0], q[2] - p[2]), n = max(2, round(l / 0.4)), a = Math.atan2(-(q[2] - p[2]), q[0] - p[0]); return this.at(p, a, () => { for (const y of [0.25, 0.68]) this.wood(l, 0.07, 0.05, [l / 2, h * y, -0.04], undefined, 'wood', { hide: '+x-x' });
      for (let i = 0; i <= n; i++) this.add('detail', grid(2, 1, (u, v) => [(u - 0.5) * 0.19, v ? h * (0.86 + 0.14 * (1 - abs(u * 2 - 1))) : 0, 0]), 'second', [i / n * l, this.r.rr(-0.04, 0.03), 0], [0, 0, this.r.rr(-0.05, 0.05)], 1, { evil: (v) => { if (v.y > h * 0.9) v.y += 0.4; } }); });
  }

  // -------------------------------------------------------------- evil

  /** Row of silver spikes along x, w long, standing on height y. */
  spikes(w, y, h = 0.6, z = 0) { const n = max(2, round(w / 0.55)); return this.evil(() => { for (let i = 0; i <= n; i++) this.add('detail', needle(0.055, h * (i % 2 ? 0.6 : 1)), [PEWTER, PEWTER], [(i / n - 0.5) * w, y + h * (i % 2 ? 0.28 : 0.46), z]); }, [0, y - 0.1, z]); }
  /** Tall needle with a collar. Put it into evil(). */
  spire(h = 3, r = 0.22) { this.add('stone', needle(r, h, 5), [BLACK, BLACK], [0, h / 2, 0]); this.add('detail', Fine.drum(r * 1.05, r * 0.7, 0.14, 5, 1, true), [PEWTER, PEWTER], [0, h * 0.24, 0]); return this.add('detail', needle(r * 0.36, h * 0.35, 5), [PEWTER, PEWTER], [0, h * 0.85, 0]); }
  /** Chain between two points. Put it into evil(). */
  chain(p, q, sag = 0.6) { const l = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) + sag, n = max(4, round(l / 0.27)), L = sagging(p, q, sag, n); for (let i = 0; i < n; i++) { const a = L[i], b = L[i + 1], d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()).multiply(new T.Quaternion().setFromAxisAngle(new V3(0, 1, 0), i % 2 ? PI / 2 : 0))); this.add('detail', soup([[[-0.07, 0, 0], [0.07, 0, 0], [0, 0.62, 0]], [[-0.07, 0, 0], [0, -0.62, 0], [0.07, 0, 0]]]), [PEWTER, i % 2 ? RUST : PEWTER], a.map((v, j) => (v + b[j]) / 2), [e.x, e.y, e.z], [1, len, 1]); } return this; }
  /** Thorny shoots curling out of the ground around the origin. Put them into evil(). */
  thorns(r = 0.6, h = 1.2, n = 4) {
    const { rr } = this.r;
    for (let i = 0; i < n; i++) {
      const H = h * rr(0.6, 1.1), c = (t) => [r * 1.5 * t ** 1.4, H * (1.9 * t - 1.25 * t * t)];
      this.add('detail', grid(3, 4, (u, v) => { const [x, y] = c(v), a = u * 2 * PI, k = 0.08 * (1 - v) + 0.002; return [x + cos(a) * k, y + cos(a) * k * 0.4, sin(a) * k]; }), [BLACK, RUST], undefined, [0, i / n * 2 * PI + rr(0, 1), 0]);
    }
    return this;
  }
}

/** Loose triangles as one geometry. */
export function soup(list) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(list.flat(2), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Array(list.length * 6).fill(0), 2)); g.computeVertexNormals(); return g; }
export { ball, blob, gem };
