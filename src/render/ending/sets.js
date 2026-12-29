// What stands in the three sets, built in code with the kit of the props: the stone at the mountain with Oda's table, the market place with a
// table of a hundred paces, the black staircase in the sea. Each function returns a group in metres of the set and the parts that move.

import * as T from 'three';
import { BLUE, CREAM, DARK, disc, GOLD, grid, IRON, lathe, LEAF, limb, make, PALE, pipe, Props, RED, WOOD } from '../models/props/kit.js';
import { seeded } from '../kit/random.js';
import { BEAM, bendOf, EDGE, OVER, SIGNS, STAIRS, stairAt, STONE, TABLE, TOP } from './plan.js';

/** The page may lie in a folder of the site (site/) */
export const ROOT = globalThis.document?.documentElement?.dataset?.root ?? './';
const { abs, cos, max, min, PI, sin } = Math, TAU = 2 * PI;
/** [good, evil]: the good colour is only seen while a land turns, the staircase stands in the evil one */
const BLACK = ['#6d6a70', '#141318'], NIGHT = ['#7a777e', '#1d1b22'], GILT = ['#f3b73c', '#c99232'], SILVER = ['#e4e8ec', '#aeb6bd'], STEW = ['#ef8f2c', '#a85a1c'];
const CLOTHS = [['#e0503c'], ['#2f86c4'], ['#e3b04b'], ['#74a83c'], ['#d9789a']];

/** Model of the kit → group of meshes; shadow: throws one */
export function group(model, shadow = true) {
  const g = new T.Group();
  for (const { geometry, material } of model.parts) { const m = new T.Mesh(geometry, material); m.castShadow = shadow; m.receiveShadow = true; g.add(m); }
  return g;
}
/** What a generator says before a step of a tenth of a second and more */
export const HEAVY = 'heavy';
/** Vertices of one mesh: a table of a hundred paces comes in several */
const PIECE = 60_000;
/** make() of the kit in small steps, for work beside a running game: fn may be a generator and rest between two things. @returns {Generator<any, { parts: any[] }>} */
export function* parted(seed, o, fn) {
  const b = new Props(seed, o), work = fn(b), parts = []; if (work?.next) yield* work; yield o.heavy ? HEAVY : undefined;
  for (const name in b.lists) for (let list = b.lists[name]; list.length;) {
    let n = 0, size = 0; while (n < list.length && (!n || size < PIECE)) size += list[n++].P.length / 3;
    const some = Object.create(b, { lists: { value: Object.fromEntries(Object.keys(b.lists).map((k) => [k, k === name ? list.slice(0, n) : []])), writable: true } }); parts.push(...some.done().parts); list = list.slice(n); yield o.heavy && list.length ? HEAVY : undefined;
  }
  return { parts };
}
/** Own things without the pictures of the kit: metal of the crown, embers, plates that hop. */
export const plain = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.75, side: T.DoubleSide, ...o });

/** Lump of rock: a sphere pushed in and out, the same for the same seed */
function boulder(seed, n = 12) {
  const g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position, { rr } = seeded(seed), w = Array.from({ length: 5 }, () => [rr(-1, 1), rr(-1, 1), rr(-1, 1), rr(0.55, 0.9)]), v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let k = 1; for (const [x, y, z, d] of w) { const l = Math.hypot(x, y, z) || 1, s = (v.x * x + v.y * y + v.z * z) / l; if (s > d) k = min(k, d / s); } k += 0.035 * sin(v.x * 7 + seed) * sin(v.y * 6 + n) * cos(v.z * 8); p.setXYZ(i, v.x * k, v.y * k, v.z * k); }
  g.computeVertexNormals(); return g;
}

// ---------------------------------------------------------------- small things on tables

/** Ladle along z, the bowl of it at −z; 20 cm */
export function ladle(color = '#c9a064') {
  const g = new T.Group(), m = new T.MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.85 }), a = new T.Mesh(new T.SphereGeometry(1, 14, 8).scale(0.021, 0.006, 0.032), m), b = new T.Mesh(new T.CapsuleGeometry(0.0045, 0.12, 4, 8).rotateX(PI / 2), m); a.position.z = -0.085; b.position.set(0, 0.003, 0.012); b.scale.set(1.5, 0.8, 1); a.castShadow = b.castShadow = true; g.add(a, b); return g;
}
/** The table that has come along from the first beach: a long top, legs that stand wide, and under it the stretchers on which Mira looks in the third ending */
function oldTable(b, dark) {
  const top = dark ? ['#8a5a30', '#4b3a2c'] : WOOD; for (const q of [-1, 0, 1]) b.wood(2.5, 0.05, 0.34, [0, 0.755, q * 0.35], undefined, top, { jitter: 0.04 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.pole([x * 1.02, 0.74, z * 0.36], [x * 1.12, 0, z * 0.44], 0.045, DARK); for (const z of [-1, 1]) b.wood(2.2, 0.09, 0.035, [0, 0.7, z * 0.42], undefined, DARK);
  for (const x of [-1, 1]) b.wood(0.055, 0.075, 0.8, [x * 1.08, 0.26, 0], undefined, DARK); for (const z of [-0.12, 0.12]) b.wood(2.16, 0.07, 0.06, [0, 0.3, z], undefined, DARK);
}
/** What a god leaves on the stone, as flat shapes one metre across: an open hand, a mountain with two tops, a blossom. All in a ring */
export function mark(kind) {
  const parts = [new T.RingGeometry(0.9, 1, 48)], bar = (x0, y0, x1, y1, w) => { const l = Math.hypot(x1 - x0, y1 - y0); return new T.PlaneGeometry(w, l).rotateZ(Math.atan2(y1 - y0, x1 - x0) - PI / 2).translate((x0 + x1) / 2, (y0 + y1) / 2, 0); };
  if (kind === 'own') { parts.push(new T.CircleGeometry(0.27, 24).translate(0, -0.2, 0)); for (const [x0, x1, y1] of [[-0.18, -0.27, 0.36], [-0.06, -0.09, 0.52], [0.07, 0.1, 0.5], [0.19, 0.29, 0.34]]) parts.push(bar(x0, -0.12, x1, y1, 0.105), new T.CircleGeometry(0.0525, 12).translate(x1, y1, 0)); parts.push(bar(-0.16, -0.26, -0.5, 0.02, 0.105), new T.CircleGeometry(0.0525, 12).translate(-0.5, 0.02, 0)); }
  else if (kind === 'hromm') for (const l of [[-0.68, -0.42, -0.2, 0.42], [-0.2, 0.42, 0.08, -0.02], [0.02, 0.06, 0.28, 0.24], [0.28, 0.24, 0.7, -0.42], [-0.72, -0.42, 0.74, -0.42]]) parts.push(bar(...l, 0.1));
  else for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5; parts.push(new T.CircleGeometry(0.21, 20).scale(0.8, 1.25, 1).translate(0, 0.38, 0).rotateZ(a)); }
  const pos = [], v = new T.Vector3(); for (const g of parts) { const q = g.toNonIndexed().attributes.position; for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); pos.push(v.x, v.y, 0); } g.dispose(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); return g;
}
const SHINE = { own: ['#ffe9b8', '#ffca6a'], hromm: ['#ffc07a', '#ff8a34'], ioshi: ['#ffc4d8', '#ff7fa6'] };
/** … as light: the shape itself and a soft glow around it. show(k) 0 … 1 @param {number} size metres from the middle to the rim */
export function sign(kind, size, evil = false) {
  const root = new T.Group(), [core, halo] = evil && kind === 'own' ? ['#eef2ff', '#9fb4ff'] : SHINE[kind], light = new T.MeshBasicMaterial({ color: core, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }), shape = new T.Mesh(mark(kind), light), glow = glows([[0, 0, -0.02, 1]], halo, size / 0.55 * 1.9);
  shape.scale.setScalar(size); shape.renderOrder = 4; root.add(glow, shape); root.visible = false;
  return { root, show(k, time) { root.visible = k > 0.001; light.opacity = 0.95 * k; shape.scale.setScalar(size * (1.25 - 0.25 * k)); glow.material.uniforms.uK.value = 0.55 * k; glow.material.uniforms.uTime.value = time * 0.12; } };
}
const plate = (b, x, y, z, c = CREAM, r = 0.125) => b.add('detail', lathe([[0.001, 0.006], [r * 0.62, 0.006], [r * 0.95, 0.024], [r, 0.022], [r * 0.7, 0], [0.001, 0]], 20), c, [x, y, z]);
const bowl = (b, x, y, z, c = CREAM, full = STEW, r = 0.088) => { b.add('detail', lathe([[0.001, 0], [r * 0.45, 0], [r * 0.9, 0.032], [r, 0.062], [r * 0.93, 0.062], [r * 0.8, 0.034], [0.001, 0.02]], 18), c, [x, y, z]); if (full) b.add('detail', disc(16), full, [x, y + 0.047, z], [-PI / 2, 0, 0], r * 0.89); };
const mug = (b, x, y, z, c) => { b.add('detail', lathe([[0.001, 0.004], [0.034, 0], [0.04, 0.05], [0.036, 0.088], [0.031, 0.088], [0.033, 0.02]], 12), c, [x, y, z]); b.add('detail', new T.TorusGeometry(0.024, 0.006, 6, 10, PI), c, [x + 0.038, y + 0.046, z], [0, 0, -PI / 2]); };
const jug = (b, x, y, z, c) => b.add('detail', lathe([[0.001, 0], [0.06, 0], [0.095, 0.08], [0.08, 0.16], [0.046, 0.21], [0.055, 0.255], [0.048, 0.255], [0.038, 0.21], [0.06, 0.14]], 16), c, [x, y, z]);
const loaf = (b, x, y, z, r) => { b.add('detail', new T.SphereGeometry(1, 14, 9), ['#c98a45'], [x, y + 0.045, z], [0, r, 0], [0.13, 0.062, 0.085]); for (const k of [-0.05, 0, 0.05]) b.add('detail', new T.CapsuleGeometry(0.006, 0.07, 3, 6), ['#ecc98f'], [x + cos(r) * k, y + 0.103, z - sin(r) * k], [PI / 2, r + 0.5, 0], 1); };
const bunch = (b, x, y, z, r) => { jug(b, x, y, z, r.pick(CLOTHS)); for (let i = 0; i < 9; i++) { const a = r.rr(0, TAU), q = r.rr(0.03, 0.11), h = r.rr(0.3, 0.42); b.add('detail', limb([[x, y + 0.22, z], [x + sin(a) * q * 0.6, y + h * 0.8, z + cos(a) * q * 0.6], [x + sin(a) * q, y + h, z + cos(a) * q]], 0.004, 4, 4), LEAF); b.add('detail', new T.SphereGeometry(1, 7, 5), r.pick([['#ffd23f'], ['#fff4e0'], ['#ff8fb1'], ['#e0503c'], ['#8fb4e8']]), [x + sin(a) * q, y + h, z + cos(a) * q], [r.rr(0, 1), a, 0], [0.024, 0.014, 0.024]); } };
const candle = (b, x, y, z, h = 0.16) => { b.add('detail', lathe([[0.001, 0], [0.045, 0], [0.05, 0.012], [0.016, 0.016], [0.015, h], [0.001, h]], 12), CREAM, [x, y, z]); };

/** Chairs of the four peoples, none like the other. Looks at +z, seat 44 cm high. kind 0 … 7 */
function chair(b, kind, c) {
  const S = 0.44, w = 0.21;
  if (kind % 4 === 1) { // Fjell: three thick legs, a round back cut from one trunk
    b.add('detail', pipe(0.2, 0.21, 0.07, 12), WOOD, [0, S - 0.07, 0], undefined, 1, { grain: true }); b.add('detail', disc(12), PALE, [0, S, 0], [-PI / 2, 0, 0], 0.21);
    for (const a of [0.5, 2.6, 4.7]) b.pole([sin(a) * 0.1, S - 0.06, cos(a) * 0.1], [sin(a) * 0.19, 0, cos(a) * 0.19], 0.032, DARK);
    if (kind > 3) b.add('detail', grid(8, 1, (u, v) => { const a = PI + (u - 0.5) * 2; return [sin(a) * 0.21, S + 0.06 + v * (0.3 + 0.08 * sin(u * PI)), cos(a) * 0.21]; }), WOOD, undefined, undefined, 1, { grain: true, uv: false });
    return;
  }
  if (kind % 4 === 2) { // Seidin: a drum of red lacquer with a cushion
    b.add('detail', lathe([[0.001, 0], [0.17, 0], [0.2, 0.08], [0.205, 0.2], [0.2, 0.32], [0.17, 0.39], [0.001, 0.39]], 18), kind > 3 ? ['#8e2f3c'] : ['#c2414b']); for (const y of [0.07, 0.33]) b.add('detail', new T.TorusGeometry(0.198, 0.009, 6, 22), GILT, [0, y, 0], [PI / 2, 0, 0]);
    b.add('detail', new T.SphereGeometry(1, 16, 8), c, [0, 0.4, 0], undefined, [0.19, 0.05, 0.19]); return;
  }
  if (kind % 4 === 3) { // Ash: blocks of warm stone with a striped cloth
    b.add('stone', new T.BoxGeometry(0.4, 0.3, 0.38, 2, 2, 2), ['#b9764f'], [0, 0.15, 0]); b.add('stone', new T.BoxGeometry(0.44, 0.12, 0.42), ['#c98a62'], [0, 0.37, 0]);
    b.add('detail', grid(6, 4, (u, v) => [(u - 0.5) * 0.36, v < 0.3 ? 0.3 + v * 0.45 : 0.438, v < 0.3 ? 0.216 : 0.216 - (v - 0.3) * 0.55]), c); return;
  }
  // Lindra: planks, four legs, a back with a heart or two rungs, painted by everybody as he liked
  const paint = kind > 3 ? c : WOOD;
  b.wood(w * 2, 0.035, 0.4, [0, S - 0.018, 0], undefined, paint); for (const x of [-1, 1]) { b.pole([x * (w - 0.03), S - 0.03, 0.16], [x * w, 0, 0.19], 0.02, paint); b.pole([x * (w - 0.025), S - 0.03, -0.16], [x * w, 0, -0.2], 0.02, paint); b.pole([x * (w - 0.03), S - 0.02, -0.17], [x * (w - 0.02), S + 0.46, -0.24], 0.018, paint); }
  for (const y of kind > 3 ? [0.16, 0.29, 0.42] : [0.36]) b.wood(w * 2 - 0.06, kind > 3 ? 0.06 : 0.2, 0.02, [0, S + y, -0.19 - y * 0.12], [-0.13, 0, 0], paint); b.wood(w * 1.7, 0.022, 0.022, [0, 0.2, 0.17], undefined, paint);
}
export const oneChair = (kind, c = ['#5f8fbf']) => group(make(9100 + kind, { k: 1 }, (b) => chair(b, kind, c)));

/** Wooden table from x0 to x1 (or along z) as separate boards */
function boards(b, w, d, y, c = WOOD) { const n = 3; for (let i = 0; i < n; i++) b.wood(w, 0.045, d / n - 0.008, [0, y - 0.022, (i - 1) * (d / n)], undefined, [WOOD, ['#b57c46'], ['#9c6638']][i % 3] ?? c, { jitter: 0.03 }); }

// ---------------------------------------------------------------- the stone

/** Bare rock with the picture of the boulders of the land; laid on from the side a face looks to */
function rockMesh(parts, evil, bright) {
  const pos = [], nor = [], uv = [], col = [], m = new T.Matrix4(), n3 = new T.Matrix3(), v = new T.Vector3(), n = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(), tone = new T.Color();
  for (const [g0, p, r = [0, 0, 0], s = 1, c = 1] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal, S = Array.isArray(s) ? s : [s, s, s]; m.compose(new T.Vector3(...p), q.setFromEuler(e.set(r[0], r[1], r[2])), new T.Vector3(...S)); n3.getNormalMatrix(m);
    for (let i = 0; i < P.count; i += 3) {
      const face = new T.Vector3(); for (let k = 0; k < 3; k++) face.add(n.fromBufferAttribute(N, i + k).applyMatrix3(n3)); const [ax, ay, az] = face.toArray().map(abs);
      for (let k = 0; k < 3; k++) { v.fromBufferAttribute(P, i + k).applyMatrix4(m); n.fromBufferAttribute(N, i + k).applyMatrix3(n3).normalize(); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); const U = az >= ax && az >= ay ? [v.x, v.y] : ax >= ay ? [v.z, v.y] : [v.x, v.z]; uv.push(U[0] / 4.2, U[1] / 4.2); const low = 0.62 + 0.38 * min(1, max(0, v.y + 0.1) / 1.1); tone.setScalar(c * low); col.push(tone.r, tone.g, tone.b); }
    }
  }
  const g = new T.BufferGeometry(); for (const [k, a, w] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), w));
  const open = (name, srgb) => { if (typeof document === 'undefined') return null; const t = new T.TextureLoader().load(`${ROOT}textures/nature/boulder/${name}.webp`); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
  const pictures = [open(evil ? 'evil' : 'color', true), open('relief')].filter(Boolean), mesh = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, map: pictures[0] ?? null, normalMap: pictures[1] ?? null, roughness: evil ? 0.62 : 0.94, color: evil ? '#c9c6cf' : '#c4ccd8' }));
  mesh.material.color.multiplyScalar(bright); mesh.castShadow = mesh.receiveShadow = true; return { mesh, pictures };
}

const WHITE = ['#ece2cf', '#6b675f'], TRIM = ['#cbbd9f', '#5a564f'];
/** Tezca's room at the mountain: small and very tidy. Two pieces of wall, a door frame the stone sits in, flags swept clean, a shelf, a bench, a lamp, a path. @returns {number[][]} lamps */
function* room(root, low) {
  const { half, face } = STONE, lamps = [];
  root.add(group(yield* parted(9010, { k: 1 }, (b) => {
    const { rr, pick } = b.r, slab = (w, h, d, p, c, r) => b.add('stone', new T.BoxGeometry(w, h, d, max(1, Math.round(w / 1.4)), max(1, Math.round(h / 1.2)), 1), c, p, r);
    // Frame of dressed stones and a long lintel
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) slab(i % 2 ? 0.95 : 0.75, 1.08, 1.5, [s * (half + 0.42), 0.54 + i * 1.09, face - 0.45], TRIM); slab(1.25, 0.34, 1.7, [s * (half + 0.42), 6.68, face - 0.42], TRIM); }
    slab(half * 2 + 3, 0.95, 1.6, [0, 7.3, face - 0.45], TRIM); slab(half * 2 + 3.6, 0.22, 1.9, [0, 7.88, face - 0.4], TRIM);
    // Walls with a cap of flat stones; the sides come down towards whoever looks in
    for (const s of [-1, 1]) {
      const X = s * (half + 2.55); slab(3.4, 4.4, 0.7, [X, 2.2, face - 0.5], WHITE); slab(3.6, 0.16, 0.95, [X, 4.47, face - 0.5], TRIM);
      for (const [z, d, h] of [[face + 0.75, 1.9, 3.7], [face + 2.55, 1.8, 2.6], [face + 4.2, 1.6, 1.35]]) { slab(0.6, h, d, [s * 8.35, h / 2, z], WHITE); slab(0.85, 0.15, d + 0.1, [s * 8.35, h + 0.07, z], TRIM); }
    }
    // Flags, swept, and a path that leads away
    const flag = (x, z, w, d, y = 0.02) => b.add('detail', new T.BoxGeometry(w, 0.07, d), pick([['#c9bda6', '#55524d'], ['#bdb09a', '#4d4a46'], ['#d3c8b3', '#5e5a54'], ['#b5aa98', '#494642']]), [x, y - 0.035, z], [rr(-0.004, 0.004), rr(-0.012, 0.012), rr(-0.004, 0.004)]);
    for (let j = 0; j < 7; j++) { let x = -7.95, z = face + 0.55 + j * 0.98; while (x < 7.9) { const w = Math.min(rr(0.95, 1.6), 7.98 - x); if (w > 0.3) flag(x + w / 2, z, w - 0.045, 0.935, 0.035); x += w; } }
    for (let i = 0; i < 7; i++) flag(0.5 * sin(i * 1.2), 2.75 + i * 1.0, rr(1.3, 1.9), rr(0.65, 0.85), 0.04);
    // Shelf with his few things, all in line
    for (const y of [1.45, 2.05]) { b.wood(2.3, 0.05, 0.3, [-6.75, y, face + 0.02], undefined, WOOD); for (const x of [-7.6, -5.9]) b.pole([x, y - 0.02, face + 0.12], [x, y - 0.24, face - 0.12], 0.02, DARK); }
    for (let i = 0; i < 5; i++) jug(b, -7.65 + i * 0.36, 2.08, face + 0.02, [['#3f7a8c'], ['#b5653c'], ['#d9c49a']][i % 3]); for (let i = 0; i < 4; i++) bowl(b, -7.6 + i * 0.3, 1.48, face + 0.02, CREAM, null); for (let i = 0; i < 3; i++) mug(b, -6.3 + i * 0.2, 1.48, face + 0.04, pick([BLUE, ['#b5653c']])); loaf(b, -5.95, 2.08, face + 0.04, 0.2);
    b.wood(2.2, 0.07, 0.42, [-6.75, 0.46, face + 0.12], undefined, WOOD); for (const x of [-7.6, -5.9]) b.wood(0.07, 0.42, 0.36, [x, 0.22, face + 0.12], undefined, DARK); b.add('detail', new T.CapsuleGeometry(0.14, 1.1, 4, 10).rotateZ(PI / 2), CLOTHS[1], [-6.8, 0.6, face + 0.12], undefined, [1, 0.6, 1]);
    // Firewood in a stack, a broom
    for (let r = 0; r < 5; r++) for (let i = 0; i < 8 - (r % 2); i++) b.add('detail', pipe(0.095, 0.1, 0.55, 7), i % 3 ? WOOD : PALE, [5.75 + i * 0.2 + (r % 2) * 0.1, 0.14 + r * 0.172, face - 0.02], [PI / 2, 0, 0], 1, { grain: true });
    b.pole([7.75, 0.05, face + 0.55], [7.95, 1.7, face + 0.1], 0.018, PALE); for (let i = 0; i < 14; i++) b.pole([7.74 + rr(-0.02, 0.02), 0.34, face + 0.52], [7.72 + rr(-0.12, 0.12), 0.03, face + 0.6 + rr(-0.08, 0.08)], 0.008, ['#c9a45a'], { n: 4 });
    // Lamps on brackets at the frame
    for (const s of low ? [-1] : [-1, 1]) { const x = s * (half + 1.15), y = 2.75, z = face + 0.62; b.pole([x, y + 0.45, face - 0.1], [x, y + 0.45, z], 0.025, IRON); b.add('detail', new T.CylinderGeometry(0.085, 0.11, 0.24, 6, 1, true), ['#ffd58a', '#ffce7a'], [x, y + 0.1, z]); for (const [yy, r] of [[y - 0.04, 0.13], [y + 0.24, 0.14]]) b.add('detail', new T.CylinderGeometry(r * 0.7, r, 0.05, 6), IRON, [x, yy, z]); lamps.push([x, y + 0.1, z, 1]); }
  })));
  return lamps;
}

/** @param {boolean} low plain version for phones @param {boolean} [evil] @param {number} [bright] the stone where little light falls on it */
export function* stoneSet(low, evil = false, bright = 1) {
  const root = new T.Group(), { half, high, face } = STONE;
  const parts = [];
  {
    const { rr } = seeded(9001);
    // The great stone: one slab, broken at the corners
    const slab = new T.BoxGeometry(half * 2, high, 1.7, low ? 10 : 24, low ? 8 : 20, 2), p = slab.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = max(0, abs(x) / half - 0.72) + max(0, y / high - 0.28) * 1.2; p.setX(i, x * (1 - 0.3 * k * k * 3)); p.setY(i, y - 1.8 * max(0, abs(x) / half - 0.55) * max(0, y / high)); if (p.getZ(i) > 0.5) p.setZ(i, 0.85 - 0.5 * k * k + 0.035 * sin(x * 2.1 + y) * sin(y * 1.7) + 0.02 * sin(x * 6 + 1) * sin(y * 5)); }
    slab.computeVertexNormals(); parts.push([slab, [0, high / 2 - 0.4, face - 0.85], undefined, 1, 1.12]);
    // The mountain behind it: one steep face with ledges, and a few lumps that have come down beside the walls
    const nx = low ? 26 : 52, ny = low ? 14 : 26, cliff = new T.PlaneGeometry(1, 1, nx, ny), q = cliff.attributes.position, wave = (x, y) => sin(x * 0.55 + 1.3 * sin(y * 0.4)) * 0.9 + sin(x * 1.35 + y * 0.8 + 2) * 0.45 + sin(y * 1.9 + x * 0.35) * 0.35;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i) * 54, y = (q.getY(i) + 0.5) * 21 - 1.5, ledge = Math.floor(y / 2.7 + 0.35 * sin(x * 0.4)) * 0.75; q.setXYZ(i, x, y, face - 2.6 - max(0, y) * 0.24 - ledge - max(0, wave(x, y)) * 1.1 - max(0, abs(x) - 9) * 0.12); }
    cliff.computeVertexNormals(); parts.push([cliff, [0, 0, 0], undefined, 1, 0.92]);
    for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, x = s * rr(9.2, 13); parts.push([boulder(20 + i), [x, rr(0, 0.5), face + rr(-1.5, 3)], [rr(0, 3), rr(0, 3), 0], [rr(0.7, 1.7), rr(0.6, 1.3), rr(0.7, 1.5)]]); }
  }
  const rock = rockMesh(parts, evil, bright); root.add(rock.mesh); yield; const lamps = yield* room(root, low); yield;
  // Embers in the joint around it: the mountain pushes. A band behind the edge of the slab
  const ember = new T.MeshBasicMaterial({ color: '#ff5a1c', transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), cracks = new T.Group();
  const { rr } = seeded(77), crack = (x, y, a, l) => { const pts = []; let X = x, Y = y; for (let i = 0; i <= 7; i++) { pts.push([X, Y]); X += sin(a + rr(-0.7, 0.7)) * l / 7; Y += cos(a + rr(-0.7, 0.7)) * l / 7; } const pos = []; for (let i = 0; i < 7; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], w0 = 0.02 * (1 - i / 7), w1 = 0.02 * (1 - (i + 1) / 7); pos.push(x0 - w0, y0, 0, x0 + w0, y0, 0, x1 + w1, y1, 0, x0 - w0, y0, 0, x1 + w1, y1, 0, x1 - w1, y1, 0); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); const m = new T.Mesh(g, ember); m.position.z = face + 0.075; m.renderOrder = 2; cracks.add(m); };
  for (const [x, y, a, l] of [[-2.9, 0.9, 1.0, 1.5], [2.9, 0.7, -1.1, 1.4], [-2.8, 3.6, 1.8, 1.2], [2.7, 2.7, -1.6, 1.1]]) crack(x, y, a, l);
  // Light of the mountain in the joint between stone and frame
  const seam = new T.Mesh(new T.PlaneGeometry(half * 2 + 0.7, 7.2).translate(0, 3.4, face - 1.3), ember); cracks.add(seam);
  root.add(cracks);

  // The table of the first beach: two seats, one pot, one bowl
  const table = yield* parted(9002, { k: 1 }, (b) => {
    oldTable(b, evil);
    b.add('detail', grid(16, 5, (u, v) => { const x = (u - 0.5) * 1.5, z = (v - 0.5) * 1.2, over = max(0, abs(z) - 0.527); return [x, 0.788 - over * 0.9 + 0.004 * sin(x * 9 + z * 5), z - Math.sign(z) * over * 0.75 + (over ? 0.012 * sin(x * 24) : 0)]; }), ['#f3e6cc', '#4a4740']);
    for (const z of [-0.46, 0.46]) b.add('detail', grid(12, 1, (u, v) => [(u - 0.5) * 1.5, 0.7925, z + (v - 0.5) * 0.028]), RED);
    mug(b, -0.62, 0.79, 0.18, BLUE); mug(b, 0.72, 0.79, -0.08, ['#b5653c']); loaf(b, 0.72, 0.79, 0.28, 0.5); jug(b, -0.95, 0.785, -0.2, ['#3f7a8c']); candle(b, -0.45, 0.79, -0.3);
    b.at([0.52, 0, 1.0], PI + 0.25, () => chair(b, 0, RED)); b.at([-0.75, 0, 1.05], PI - 0.35, () => chair(b, 5, BLUE));
  });
  root.add(group(table));
  yield; const pot = group(make(9003, { k: 1 }, (b) => { b.add('detail', lathe([[0.001, 0.02], [0.12, 0.02], [0.17, 0.08], [0.18, 0.17], [0.165, 0.235], [0.185, 0.25], [0.18, 0.258], [0.155, 0.236], [0.16, 0.17]], 26), IRON); b.add('detail', disc(22), STEW, [0, 0.19, 0], [-PI / 2, 0, 0], 0.158); for (const s of [-1, 1]) b.add('detail', new T.TorusGeometry(0.035, 0.009, 6, 12, PI), IRON, [s * 0.178, 0.2, 0], [0, s * PI / 2 - PI / 2, -s * PI / 2]); for (const [x, z, c] of [[0.05, 0.06, ['#ff6a2a']], [-0.07, 0.02, ['#fff0cf']], [0.02, -0.08, LEAF], [-0.03, 0.09, LEAF], [0.1, -0.03, ['#ff6a2a']]]) b.add('detail', new T.SphereGeometry(1, 8, 6), c, [x, 0.193, z], undefined, [0.022, 0.012, 0.022]); }));
  pot.position.set(0.1, 0.785, -0.12); root.add(pot);
  const lid = group(make(9004, { k: 1 }, (b) => { b.add('detail', lathe([[0.17, 0], [0.165, 0.012], [0.1, 0.035], [0.02, 0.045], [0.018, 0.06], [0.03, 0.075], [0.001, 0.085]], 24), IRON); })); root.add(lid);
  const bowlOf = (n, c) => { const g = group(make(n, { k: 1 }, (b) => bowl(b, 0, 0, 0, c, STEW, 0.11))); root.add(g); return g; }, own = bowlOf(9005, ['#5f9fd0', '#2b3340']); own.position.set(0, 0.79, 0.3);
  const cup = new T.Group(); { const clay = plain('#e9d3a8', { roughness: 0.5 }), soup = plain('#c9691f', { roughness: 0.3 }), wall = new T.Mesh(new T.LatheGeometry([[0.001, 0], [0.15, 0], [0.17, 0.02], [0.3, 0.12], [0.385, 0.25], [0.4, 0.3], [0.385, 0.305], [0.36, 0.25], [0.27, 0.13], [0.001, 0.07]].map(([x, y]) => new T.Vector2(x, y)), 48), clay), full = new T.Mesh(new T.CircleGeometry(0.352, 40).rotateX(-PI / 2).translate(0, 0.235, 0), soup); wall.castShadow = wall.receiveShadow = full.receiveShadow = true; cup.add(wall, full); root.add(cup); } cup.visible = false;
  yield; const crate = group(make(9007, { k: 1 }, (b) => { for (const y of [0.09, 0.28, 0.46]) for (const [x, z, r] of [[0, 0.3, 0], [0, -0.3, 0], [0.3, 0, PI / 2], [-0.3, 0, PI / 2]]) b.wood(0.62, 0.16, 0.03, [x, y, z], [0, r, 0], WOOD); boards(b, 0.66, 0.66, 0.565); })); crate.position.set(2.75, 0, -1.75); crate.rotation.y = 0.3; root.add(crate);
  // Lights of the gods on the stone, just before its face
  const signs = Object.fromEntries(Object.entries(SIGNS).map(([k, [x, y, size]]) => { const o = sign(k, size, evil); o.root.position.set(x, y, face + 0.1); root.add(o.root); return [k, o]; }));
  yield; // The beam of the carpenters from the harbour with its two wedges, and what is left of the abutments somebody built long ago
  const beam = new T.Group(), wedges = [], { y: by, z: bz, half: bh, thick } = BEAM; root.add(beam); beam.visible = false;
  beam.add(group(make(9010, { k: 1 }, (b) => { b.wood(bh * 2, thick, thick * 0.9, [0, by, bz + 0.12], undefined, PALE); for (const x of [-2.4, 0, 2.4]) b.wood(0.3, 0.12, 0.1, [x, by + thick / 2 + 0.05, bz + 0.12], undefined, DARK); })));
  root.add(group(make(9013, { k: 1 }, (b) => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.add('stone', new T.BoxGeometry(0.62 - i * 0.03, 0.46, 0.7), TRIM, [s * (bh + 0.62 + (i % 2) * 0.03), 0.23 + i * 0.47, bz + 0.12], [0, s * 0.03 * i, 0]); })));
  for (const s of [-1, 1]) { const w = group(make(9011 + s, { k: 1 }, (b) => { b.wood(0.17, 0.27, 0.62, [0, 0, 0], [0, s * 0.09, 0], WOOD); })); w.position.set(s * (bh + 0.16), by, bz + 0.12); beam.add(w); wedges.push(w); }
  // The cold night has its own light: two high bowls of blue fire beside the stone
  const fires = []; if (evil) root.add(group(make(9008, { k: 1 }, (b) => { for (const [x, z] of [[-3.5, -2.7], [3.7, -2.5]]) { b.add('stone', new T.CylinderGeometry(0.16, 0.3, 1.9, 4, 1), NIGHT, [x, 0.95, z], [0, PI / 4, 0]); b.add('shine', lathe([[0.05, 0], [0.18, 0.04], [0.46, 0.3], [0.5, 0.42], [0.42, 0.38], [0.001, 0.2]], 14), GILT, [x, 1.9, z], undefined, 0.8); fires.push([x, 2.12, z]); } })));
  return { fires, lamps, clean: rock.pictures, root, ember, cracks, pot, lid, bowl: own, cup, crate, signs, beam, /** k: how far the wedges are in, 0 … 1 */ wedge(k) { for (const w of wedges) w.position.z = bz + 0.12 + 0.75 * (1 - k); } };
}

// ---------------------------------------------------------------- the market place

/** The table is a chain of tables: every household brought its own. */
export function* marketSet(low, n) {
  const root = new T.Group(), { from, long, half, high, gap, seat } = TABLE, lights = [], steam = [];
  const table = yield* parted(9020, { k: 1 }, function* (b) {
    const r = b.r;
    for (let z = from, i = 0; z > from - long; i++) {
      const l = r.rr(2.3, 3.3), m = z - l / 2, x = bendOf(m), a = Math.atan2(bendOf(z) - bendOf(z - l), l), drop = i ? r.rr(-0.02, 0.012) : 0, far = i > 9;
      b.at([x, drop, m], a, () => {
        const c = [WOOD, PALE, DARK, ['#b57c46'], ['#c2414b'], ['#9c6638']][i % 6]; for (const q of [-1, 0, 1]) b.wood(half * 2 / 3 - 0.008, 0.045, l - 0.03, [q * half * 2 / 3, high - 0.022, 0], undefined, c, { jitter: 0.04 });
        for (const s of [-1, 1]) for (const t of [-1, 1]) b.pole([s * (half - 0.13), high - 0.04, t * (l / 2 - 0.25)], [s * (half - 0.05), 0, t * (l / 2 - 0.18)], 0.038, DARK, { n: far ? 3 : 5 });
        if (i % 3 !== 2) { const w = i % 3 ? 0.42 : 1.34, tone = [['#f6ecd8'], ['#e9d6b0'], ['#dfe9ee'], ['#f3dcd2']][i % 4]; b.add('detail', grid(far ? 4 : 8, w > 1 ? 6 : 1, (u, v) => { const X = (u - 0.5) * w, over = max(0, abs(X) - half - 0.004), Z = (v - 0.5) * (l - 0.3); return [X - Math.sign(X) * over * 0.75 + (over ? 0.012 * sin(Z * 17) : 0), high + 0.008 - over * 0.95, Z]; }, false), tone); for (const q of [-1, 1]) b.add('detail', grid(1, 1, (u, v) => [(u - 0.5) * min(w, half * 2) * 0.98, high + 0.0125, q * (l / 2 - 0.25) + (v - 0.5) * 0.045]), CLOTHS[i % 5]); }
      });
      z -= l;
    }
    // What is on it
    for (let i = 0, z = from - 0.85; z > from - long + 1; i++, z -= r.rr(0.62, 0.95)) { if (i % 6 === 0) yield;
      const x = bendOf(z), y = high + 0.012, k = i % 7, q = r.rr(-0.1, 0.1);
      if (k === 0) { loaf(b, x + q, y, z, r.rr(0, 3)); if (z > -30) loaf(b, x - q + 0.1, y, z + 0.17, r.rr(0, 3)); } else if (k === 1 || k === 4) { candle(b, x + q, y, z, r.rr(0.13, 0.2)); lights.push([x + q, y + 0.2, z]); } else if (k === 2) { if (z > -34) bunch(b, x + q, y, z, r); } else if (k === 3) jug(b, x + q, y, z, r.pick([['#3f7a8c'], ['#b5653c'], CREAM]));
      else if (k === 5) { b.add('detail', lathe([[0.001, 0], [0.09, 0], [0.18, 0.09], [0.19, 0.11], [0.17, 0.1], [0.001, 0.05]], 16), r.pick([PALE, ['#6db4de'], ['#ef9a5a']]), [x + q, y, z]); for (let j = 0; j < 6; j++) b.add('detail', new T.SphereGeometry(1, 8, 6), r.pick([['#c8402c'], ['#d9a02c'], ['#8fae3c']]), [x + q + r.rr(-0.09, 0.09), y + 0.1 + (j > 3 ? 0.04 : 0), z + r.rr(-0.09, 0.09)], undefined, 0.042); }
      else { b.add('detail', lathe([[0.001, 0.0], [0.13, 0.0], [0.18, 0.08], [0.17, 0.18], [0.185, 0.19], [0.155, 0.18]], 18), IRON, [x + q, y, z]); b.add('detail', disc(14), STEW, [x + q, y + 0.15, z], [-PI / 2, 0, 0], 0.16); steam.push([x + q, y + 0.2, z]); }
    }
    // A plate, a mug and a chair for everybody
    const rows = Math.floor((long - 2) / gap);
    for (let i = 0; i < rows; i++) for (const side of [-1, 1]) { if (i % 3 === 0) yield;
      const z = from - 1.1 - i * gap, x = bendOf(z), kind = (i * 3 + (side > 0 ? 5 : 0) + (i >> 2)) % 8; if (low && z < -28 && i % 2) continue;
      (i % 3 ? bowl : plate)(b, x + side * 0.36, high + 0.012, z, r.pick([CREAM, ['#6db4de'], ['#ef9a5a'], ['#dfe9ee']]), ...(i % 3 ? [r.pick([STEW, ['#d9b04a'], ['#b8502c']])] : [])); mug(b, x + side * 0.3, high + 0.012, z - 0.24, r.pick([['#a8603a'], BLUE, ['#74a83c'], CREAM]));
      b.at([x + side * seat, 0, z], -side * PI / 2 + r.rr(-0.12, 0.12), () => chair(b, kind, CLOTHS[(i + (side > 0 ? 2 : 0)) % 5]));
    }
  });
  root.add(group(table));
  // Lanterns and small flags on ropes over the place
  const ropes = yield* parted(9021, { k: 1 }, (b) => {
    const post = (x, z) => b.pole([x, 0, z], [x, 4.6, z], 0.075, WOOD, { n: 7 });
    for (let i = 0; i < 6; i++) { const z = 0.5 - i * 10.5; post(-5.2, z); post(5.6, z - 4); const a = [-5.2, 4.5, z], c = [5.6, 4.5, z - 4]; b.rope(a, c, 1.0, 0.014); if (i < 5) b.rope(c, [-5.2, 4.5, z - 10.5], 1.0, 0.014);
      for (const [p, q] of i < 5 ? [[a, c], [c, [-5.2, 4.5, z - 10.5]]] : [[a, c]]) for (let j = 1; j < 12; j++) { const t = j / 12, x = p[0] + (q[0] - p[0]) * t, Z = p[2] + (q[2] - p[2]) * t, y = 4.5 - 4 * t * (1 - t) * 1.0; if (j % 4 === 2) { b.add('detail', lathe([[0.001, -0.3], [0.07, -0.3], [0.115, -0.2], [0.115, -0.13], [0.06, -0.03], [0.001, -0.02]], 12), ['#ffce7a'], [x, y, Z], undefined, 1, { glow: 0.75 }); lights.push([x, y - 0.18, Z, 1]); } else { const c2 = CLOTHS[(j + i) % 5]; b.add('detail', grid(2, 2, (u, v) => [(u - 0.5) * 0.24 * (1 - v), -v * 0.3, 0.02 * sin(v * 4 + j)]), c2, [x, y, Z], [0, Math.atan2(q[0] - p[0], q[2] - p[2]) + PI / 2, 0]); } } }
  });
  root.add(group(ropes, false));
  // The rota: seven rows, a hand in the colour of who has the day; on Sunday all of them. No letters, so it needs no language
  yield; const board = group(make(9022, { k: 1 }, (b) => { for (const x of [-0.62, 0.62]) b.pole([x, 0, 0], [x, 2.55, 0], 0.05, DARK, { n: 7 }); for (let i = 0; i < 5; i++) b.wood(1.22, 0.29, 0.035, [0, 1.12 + i * 0.3, 0], undefined, i % 2 ? WOOD : ['#b57c46']); b.wood(1.55, 0.05, 0.3, [0, 2.6, 0.03], [0.25, 0, 0], DARK); }));
  if (typeof document !== 'undefined') { const face = new T.Mesh(new T.PlaneGeometry(1.06, 1.36), new T.MeshStandardMaterial({ map: rota(n), roughness: 0.95 })); face.position.set(0, 1.74, 0.024); face.receiveShadow = true; board.add(face); }
  board.position.set(-5.25, 0, 2.7); board.rotation.y = 0.72; root.add(board);
  const guest = oneChair(4, ['#4f86c6']); guest.position.set(bendOf(from) + 0.02, 0, from + 0.72); guest.rotation.y = PI; root.add(guest);
  // The guest's place: things that can hop
  const setting = new T.Group(), place = (make0) => { const g = group(make(9030 + setting.children.length, { k: 1 }, make0)); setting.add(g); return g; };
  place((b) => { plate(b, 0, 0, 0, ['#f6efe0'], 0.135); }).position.set(bendOf(from), high + 0.012, from - 0.24);
  place((b) => { mug(b, 0, 0, 0, ['#4f86c6']); }).position.set(bendOf(from) + 0.23, high + 0.012, from - 0.4);
  root.add(setting);
  // The step on which Mira stands so that everybody hears her
  const step = group(make(9033, { k: 1 }, (b) => { b.add('stone', new T.BoxGeometry(1.1, 0.21, 0.95), TRIM, [0, 0.105, 0]); b.add('stone', new T.BoxGeometry(0.8, 0.21, 0.65), TRIM, [0, 0.315, 0]); })); step.position.set(-1.95 + bendOf(1.25), 0, 1.25); step.rotation.y = 0.2; root.add(step);
  const hops = new T.Group(); for (const [x, z, c] of [[-0.1, -1.05, 0], [0.12, -1.3, 1], [-0.02, -0.72, 2]]) { const g = group(make(9040 + c, { k: 1 }, (b) => (c === 1 ? jug(b, 0, 0, 0, ['#d9a441']) : c ? bowl(b, 0, 0, 0, ['#ef9a5a']) : plate(b, 0, 0, 0, CREAM)))); g.position.set(bendOf(from) + x, high + 0.012, from + z); hops.add(g); } root.add(hops);
  return { root, lights, steam, board, chair: guest, plate: setting.children[0], mug: setting.children[1], step, hops };
}

/** Picture of the rota on paper. The hands are drawn here. */
function rota() {
  const c = document.createElement('canvas'), x = c.getContext('2d'), { rr } = seeded(31), W = c.width = 512, H = c.height = 656, C = ['#c9932f', '#6b7a3a', '#a8323e', '#55555c', '#3f77a3'];
  x.fillStyle = '#efe2c4'; x.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(120,86,40,${rr(0.02, 0.07)})`; x.fillRect(rr(0, W), rr(0, H), rr(1, 40), 1); }
  const hand = (X, Y, s, col, a) => { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = x.strokeStyle = col; x.lineCap = 'round'; x.beginPath(); x.ellipse(0, 0, s * 0.34, s * 0.38, 0, 0, TAU); x.fill(); x.lineWidth = s * 0.15; [[-0.24, -0.72, -0.18], [-0.08, -0.84, -0.06], [0.09, -0.8, 0.07], [0.25, -0.64, 0.2], [-0.56, -0.2, -0.24]].forEach(([u, v, w]) => { x.beginPath(); x.moveTo(w * s, u < -0.5 ? 0.05 * s : -0.2 * s); x.lineTo(u * s, v * s); x.stroke(); }); x.restore(); };
  const rows = [[0], [1], [2], [3], [4], [0], [0, 1, 2, 3]];
  rows.forEach((who, i) => { const y = 52 + i * 88; x.strokeStyle = 'rgba(90,62,30,.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(24, y + 36 + rr(-2, 2)); x.lineTo(W - 24, y + 36 + rr(-2, 2)); x.stroke();
    // the day: as many strokes, Sunday a sun
    x.strokeStyle = x.fillStyle = '#5a3a1e'; x.lineWidth = 6; x.lineCap = 'round'; if (i < 6) for (let j = 0; j <= i; j++) { x.beginPath(); x.moveTo(42 + j * 15, y + 14 + rr(-3, 3)); x.lineTo(46 + j * 15, y - 18 + rr(-3, 3)); x.stroke(); } else { x.beginPath(); x.arc(76, y - 2, 15, 0, TAU); x.fill(); for (let j = 0; j < 9; j++) { const a = j * TAU / 9; x.beginPath(); x.moveTo(76 + cos(a) * 21, y - 2 + sin(a) * 21); x.lineTo(76 + cos(a) * 30, y - 2 + sin(a) * 30); x.stroke(); } }
    who.forEach((w, j) => hand(196 + j * 84, y + 8, 46, C[w], rr(-0.12, 0.12))); if (i < 2) { x.strokeStyle = '#4f7a3a'; x.lineWidth = 8; x.beginPath(); x.moveTo(W - 92, y); x.lineTo(W - 76, y + 16); x.lineTo(W - 48, y - 22); x.stroke(); } });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---------------------------------------------------------------- the staircase

/** Most bowls that one floor mirrors */
const MIRRORED = 20;
/**
 * Dark wet stone, laid in rows of slabs with joints, puddles in the hollows. Fires stand in it as long soft streaks, sharp in a puddle, and light the slabs around them. Computed
 * from the places of the bowls: costs no second picture of the world. @param {number} w @param {number} d @param {number[]} at middle @param {number[]} slab metres @param {number[][]} fires x y z
 */
export function wetStone(w, d, at, slab, fires) {
  const n = max(1, min(MIRRORED, fires.length)), places = Array.from({ length: n }, (_, i) => new T.Vector3(...(fires[i] ?? [0, -99, 0]).slice(0, 3))), m = new T.MeshStandardMaterial({ color: '#17161a', roughness: 0.94, metalness: 0 });
  m.onBeforeCompile = (q) => {
    q.uniforms.uFires = { value: places }; q.uniforms.uSlab = { value: new T.Vector2(...slab) };
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vEye;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vAt; varying vec3 vEye; uniform vec3 uFires[${n}]; uniform vec2 uSlab;
float wetHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float wetNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wetHash(i), wetHash(i + vec2(1, 0)), f.x), mix(wetHash(i + vec2(0, 1)), wetHash(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <opaque_fragment>', `{
  vec2 P = vAt.xz + 200.0, s = P / uSlab; float row = floor(s.y); s.x += 0.5 * mod(row, 2.0) + 0.22 * wetHash(vec2(row, 7.0)); vec2 cell = floor(s), f = fract(s);
  float blur = max(length(fwidth(P)), 0.001), far = smoothstep(0.05, 0.6, blur), edge = min(min(f.x, 1.0 - f.x) * uSlab.x, min(f.y, 1.0 - f.y) * uSlab.y) + 0.012 * (wetNoise(P * 9.0) - 0.5);
  float joint = (1.0 - smoothstep(0.012, 0.034 + blur, edge)) * min(1.0, 0.05 / blur), rim = (smoothstep(0.02, 0.045, edge) - smoothstep(0.05, 0.11, edge)) * (1.0 - far);
  float own = wetHash(cell), grain = mix(wetNoise(P * 7.0) * 0.6 + wetNoise(P * 23.0) * 0.4, 0.5, far), hollow = wetNoise(P * 0.27) * 0.65 + wetNoise(P * 0.9) * 0.35, puddle = smoothstep(0.55, 0.63, hollow);
  vec3 V = normalize(vAt - vEye), n = vec3((wetHash(cell + 3.0) - 0.5) * 0.03 + (wetNoise(P * 5.0) - 0.5) * 0.05 * (1.0 - far), 1.0, (wetHash(cell + 9.0) - 0.5) * 0.03 + (wetNoise(P * 5.0 + 40.0) - 0.5) * 0.05 * (1.0 - far)); n = normalize(mix(n, vec3(0.0, 1.0, 0.0), puddle));
  vec3 R = reflect(V, n), side = normalize(vec3(-V.z, 0.0, V.x)), lit = vec3(0.0); float glance = 0.045 + 0.955 * pow(1.0 - clamp(dot(-V, n), 0.0, 1.0), 5.0), shine = 0.0, rough = mix(1.0, 0.3, puddle);
  for (int i = 0; i < ${n}; i++) {
    vec3 L = uFires[i] - vAt; float t = max(dot(L, R), 0.0), q = dot(L, L); vec3 D = L - R * t; float across = dot(D, side), along = length(D - side * across), a = 0.13 + 0.03 * t * rough, b = 0.3 + 0.2 * t * rough;
    shine += exp(-across * across / (a * a) - along * along / (b * b)) * (0.25 / (a + 0.14)); lit += vec3(1.0, 0.74, 0.42) / (1.0 + 0.55 * q + 0.02 * q * q);
  }
  float tone = mix(0.62, 1.5, own) * mix(0.75, 1.25, grain) * (1.0 - 0.82 * joint) * mix(1.0, 0.72, puddle);
  outgoingLight = outgoingLight * tone * 0.62 + lit * 0.17 * tone + vec3(1.0, 0.8, 0.55) * shine * (0.16 + 1.5 * glance) * (1.0 - 0.7 * joint) * mix(0.55, 1.3, puddle) + vec3(0.052, 0.052, 0.056) * glance * mix(0.55, 2.6, puddle) * (1.0 - 0.6 * joint) + (outgoingLight + lit * 0.05) * rim * 0.35;
}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `wet stone ${n}`;
  const mesh = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-PI / 2).translate(...at), m); mesh.name = 'wet stone'; mesh.receiveShadow = true; return mesh;
}

/** Candles beside the table of the council */
const COUNCIL = [-2.5, 1.3];
export function* stairsSet(low) {
  const root = new T.Group(), { rise, run, steps, half, floor, landing, top } = STAIRS, fires = [];
  const b0 = yield* parted(9050, { k: 1, heavy: true }, function* (b) {
    // Landing in the sea, with a silver line around it
    b.add('stone', new T.BoxGeometry(76, 9, landing, 12, 1, 6), BLACK, [0, floor - 4.52, landing / 2]); 
    // The kneeling peoples form two flowers of rings, drawn in silver and gold on the floor
    for (const s of [-1, 1]) for (let ring = 0; ring < 7; ring++) { yield; const r = 1.05 + ring * 2.35, n = max(24, Math.round(r * 9)); for (let i = 0; i < n; i++) { const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU, am = (a0 + a1) / 2, x = s * 18.5 + sin(am) * r, z = landing / 2 + cos(am) * r; if (abs(x) < half + 0.8 || abs(x) > 37 || z < 0.8 || z > landing - 0.8) continue; b.add('shine', new T.BoxGeometry(2 * r * sin((a1 - a0) / 2) + 0.02, 0.02, ring % 3 ? 0.07 : 0.16), ring % 3 ? SILVER : GILT, [x, floor + 0.032, z], [0, am, 0]); } }
    for (const s of [-1, 1]) { b.add('shine', new T.BoxGeometry(0.16, 0.07, landing), SILVER, [s * half, floor + 0.05, landing / 2]); b.add('shine', new T.BoxGeometry(0.2, 0.12, landing), GILT, [s * 38, floor + 0.02, landing / 2]); }
    b.add('shine', new T.BoxGeometry(76, 0.12, 0.2), GILT, [0, floor + 0.02, landing]);
    // Every step with a silver edge, every ninth a gold one
    for (let i = 1; i <= steps; i++) { const y = floor + i * rise, z = -(i - 1) * run; b.add('stone', new T.BoxGeometry(half * 2, rise, run + 0.06, 4, 1, 1), i % 9 ? BLACK : NIGHT, [0, y - rise / 2, z - run / 2]); b.add('shine', new T.BoxGeometry(half * 2, 0.022, 0.03), i % 9 ? SILVER : GILT, [0, y - 0.006, z + 0.012]); }
    yield;
    // The body under it and two great walls that climb along
    const wedge = (x, w, up, c) => { const sh = new T.Shape([[1.5, -6], [1.5, floor + up], [0, floor + up], [EDGE, TOP + up], [EDGE - top, TOP + up], [EDGE - top, -6]].map(([z, y]) => new T.Vector2(-z, y))); b.add('stone', new T.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }).rotateY(PI / 2).translate(x - w / 2, 0, 0), c); };
    wedge(0, half * 2 - 0.1, -rise - 0.02, BLACK); for (const s of [-1, 1]) { wedge(s * (half + 0.9), 1.8, 0.55, NIGHT); wedge(s * (half + 5.4), 7.2, -3.2, BLACK); wedge(s * (half + 11.5), 5.2, -7.4, NIGHT); }
    yield;
    // Top: floor, back wall like a crown of long spikes
    b.add('stone', new T.BoxGeometry(half * 2 + 18, 1.2, top, 8, 1, 6), BLACK, [0, TOP - 0.61, EDGE - top / 2]); for (const s of [-1, 1]) b.add('shine', new T.BoxGeometry(0.1, 0.05, top - 2), GILT, [s * half * 0.75, TOP + 0.02, EDGE - top / 2]);
    for (let i = 0; i <= 14; i++) { const x = (i - 7) * 2.05, tall = 4.2 + 5.8 * (1 - (abs(i - 7) / 7) ** 1.4); b.add('stone', new T.ConeGeometry(0.62, tall, 4, 3), i % 2 ? NIGHT : BLACK, [x, TOP + tall / 2, EDGE - top + 1.1], [0, PI / 4, 0]); b.add('shine', new T.ConeGeometry(0.1, 0.9, 6), i % 2 ? SILVER : GILT, [x, TOP + tall + 0.25, EDGE - top + 1.1]); }
    yield;
    // Pillars with bowls of fire, on every ninth step
    const pillar = (x, y, z, h = 1.5) => { b.add('stone', new T.CylinderGeometry(0.2, 0.36, h, 4, 1), NIGHT, [x, y + h / 2, z], [0, PI / 4, 0]); b.add('shine', lathe([[0.05, 0], [0.18, 0.04], [0.46, 0.3], [0.5, 0.42], [0.42, 0.38], [0.001, 0.2]], 14), GILT, [x, y + h, z]); fires.push([x, y + h + 0.26, z]); };
    for (let i = 0; i <= steps; i += low ? 12 : 6) for (const s of [-1, 1]) pillar(s * (half + 0.9), stairAt(-i * run) + 0.5, -i * run);
    for (let z = 5; z < landing; z += low ? 10 : 6) for (const s of [-1, 1]) pillar(s * (half + 0.9), floor, z);
    for (const x of [-34, -23, 23, 34]) pillar(x, floor, landing - 1.4, 2.2); for (const s of [-1, 1]) for (const z of [-8, -17]) pillar(s * 9.5, TOP, EDGE + z, 1.7);
  });
  root.add(group(b0));
  // Everything one walks on is wet stone in which the bowls are mirrored: the landing, the way through the middle in greater slabs, the plain at the top
  const near = (z0, z1) => fires.filter((q) => q[2] > z0 && q[2] < z1), low8 = near(-3, landing), high = near(EDGE - top, EDGE + 3);
  const floors = [wetStone(75.6, landing - 0.4, [0, floor + 0.02, landing / 2], [1.7, 1.15], low8), wetStone(half * 2, landing - 0.3, [0, floor + 0.05, landing / 2], [2.4, 1.6], low8), wetStone(half * 2 + 17.6, top - 0.4, [0, TOP + 0.015, EDGE - top / 2], [2.1, 1.4], high)]; root.add(...floors);
  // Terraces on both sides: Lindra goes down to the sea with the stairs
  const homes = [], windows = [], wide = low ? 34 : 46, { rr } = seeded(9055);
  root.add(group(yield* parted(9054, { k: 1, heavy: true }, function* (b) { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { yield;
    const y = floor + 0.4 + i * 3.3, z1 = -1.2 - i * 8.6, z0 = i === 4 ? z1 - 14 : z1 - 8.8, x0 = half + 2.1, mid = s * (x0 + wide / 2); b.add('stone', new T.BoxGeometry(wide, y + 7, z1 - z0, 14, 5, 2), i % 2 ? NIGHT : BLACK, [mid, (y - 7) / 2, (z0 + z1) / 2]); b.add('shine', new T.BoxGeometry(wide, 0.14, 0.12), i % 2 ? SILVER : GILT, [mid, y, z1 + 0.02]);
    const n = low ? 3 : 4; for (let k = 0; k < n; k++) { const x = s * (x0 + 5.6 + k * ((wide - 9) / (n - 1)) + rr(-0.6, 0.6)), z = z1 - 4.7; homes.push([x, y, z, rr(-0.12, 0.12), homes.length]); for (let q = 0; q < 5; q++) windows.push([x + rr(-2.6, 2.6), y + (q % 2 ? 1.5 : 3.7) + rr(-0.2, 0.2), z1 - rr(0.6, 1.1), rr(0.6, 1.15)]); }
  } })));
  // The table of the first beach is the table of the council now, and behind it stands the high chair
  const feast = new T.Group(), Z = EDGE - 14;
  feast.add(group(yield* parted(9051, { k: 1 }, (b) => {
    b.at([-0.6, 0, 0], 0, () => { oldTable(b, true); b.add('detail', grid(12, 4, (u, v) => { const x = (u - 0.5) * 1.1, z = (v - 0.5) * 1.2, over = max(0, abs(z) - 0.527); return [x, 0.788 - over * 0.9, z - Math.sign(z) * over * 0.75]; }), ['#33343c', '#17181f']); for (const q of [-0.46, 0.46]) b.add('shine', grid(12, 1, (u, v) => [(u - 0.5) * 1.1, 0.7925, q + (v - 0.5) * 0.028]), SILVER);
      // What a council needs: lists, a seal
      for (const [x, z, a] of [[-0.85, 0.1, 0.2], [-0.72, -0.16, -0.3], [0.78, 0.05, 0.1]]) { b.add('detail', new T.CylinderGeometry(0.028, 0.028, 0.36, 10).rotateZ(PI / 2), CREAM, [x, 0.81, z], [0, a, 0]); b.add('detail', new T.TorusGeometry(0.03, 0.007, 6, 12).rotateY(PI / 2), RED, [x, 0.81, z], [0, a, 0]); } b.add('detail', grid(1, 1, (u, v) => [(u - 0.5) * 0.3, 0.797, 0.12 + (v - 0.5) * 0.4]), CREAM); });
    for (const x of COUNCIL) { b.add('stone', new T.CylinderGeometry(0.12, 0.22, 1.15, 4), BLACK, [x, 0.575, 0.1], [0, PI / 4, 0]); b.add('shine', lathe([[0.001, 0], [0.11, 0], [0.03, 0.05], [0.022, 0.3], [0.07, 0.34], [0.03, 0.36], [0.001, 0.36]], 12), GILT, [x, 1.15, 0.1]); b.add('detail', pipe(0.02, 0.018, 0.24, 8), CREAM, [x, 1.5, 0.1]); }
    // High chair: its back ends in five points, like the crown
    b.at([-0.6, 0, -1.25], 0, () => { b.add('stone', new T.BoxGeometry(0.95, 0.5, 0.8), BLACK, [0, 0.25, 0]); b.add('stone', new T.BoxGeometry(1.0, 3.6, 0.16, 1, 4, 1), NIGHT, [0, 1.8, -0.42]); for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.2, y = 3.6 + (2 - abs(i - 2)) * 0.28; b.add('shine', new T.CylinderGeometry(0.018, 0.018, 1.5, 6), GILT, [x, y - 0.6, -0.33]); b.add('shine', new T.ConeGeometry(0.05, 0.34, 4), i % 2 ? SILVER : GILT, [x, y + 0.3, -0.33]); } });
  })));
  feast.position.set(0, TOP, Z); root.add(feast);
  for (const x of COUNCIL) fires.push([x, TOP + 1.73, Z + 0.1, 0.12]);
  // The sign of the player: far away on the mountain, where everybody sees it, and above the high chair
  const over = Object.fromEntries(Object.entries(OVER).map(([k, [x, y, z, size]]) => { const o = sign('own', size, true); o.root.position.set(x, y, z); root.add(o.root); return [k, o]; }));
  return { root, fires, homes, windows, feast, over, clean: floors.map((m) => m.material) };
}

/** Cloak from the shoulders to the ground and a crown of eleven points, for one person. dress(human) lays them on after every pose. */
export function regalia() {
  const root = new T.Group(), crown = new T.Group(), W = 22, H = 16, gold = new T.MeshStandardMaterial({ color: '#e2ac45', roughness: 0.24, metalness: 0.9, emissive: '#5a3a0c', emissiveIntensity: 0.55 }), silver = new T.MeshStandardMaterial({ color: '#dfe5ea', roughness: 0.2, metalness: 0.85, emissive: '#30343a', emissiveIntensity: 0.6 });
  const band = new T.Mesh(new T.TorusGeometry(1, 0.07, 8, 44).rotateX(PI / 2).scale(1, 2.2, 1), gold); crown.add(band);
  for (let i = 0; i < 11; i++) { const a = (i - 5) * (TAU / 11), up = 1.25 + 0.75 * Math.exp(-(((i - 5) / 2.4) ** 2)), g = new T.Group(), m = i % 2 ? silver : gold, stick = new T.Mesh(new T.CylinderGeometry(0.045, 0.06, up, 6).translate(0, up / 2, 0), m), head = new T.Mesh(new T.ConeGeometry(0.1, 0.42, 4), m); head.position.y = up + 0.18; g.add(stick, head); g.position.set(sin(a), 0, cos(a)); g.rotation.set(0.13, a, 0, 'YXZ'); crown.add(g); }
  const geometry = new T.PlaneGeometry(1, 1, W, H), cloth = new T.MeshStandardMaterial({ color: '#14151d', roughness: 0.5, side: T.DoubleSide }), cloak = new T.Mesh(geometry, cloth), edge = new T.Mesh(new T.PlaneGeometry(1, 1, W, 1), silver), sides = [0, 1].map(() => new T.Mesh(new T.PlaneGeometry(1, 1, 1, H), silver)), clasp = new T.Mesh(new T.SphereGeometry(0.02, 12, 8).scale(1.3, 1.3, 0.6), gold);
  for (const o of [cloak, edge, ...sides]) { o.frustumCulled = false; o.castShadow = o === cloak; o.receiveShadow = true; } root.add(cloak, edge, ...sides, clasp, crown);
  const v = new T.Vector3(), q = new T.Quaternion(), M = new T.Matrix4();
  return { root, crown, /** @param {any} p person after pose(), at the origin @param {number} t seconds @param {number} pace metres per second @param {{ at: number[], x: number, z: number }} brow */
    dress(p, t, pace, brow) {
      const J = p.joints, k = p.height / 1.68, chest = p.bones.chest.matrixWorld, on = (x, y, z) => v.set(x, y, z).applyMatrix4(chest), neck = J.chest.at, sx = J.armL.at[0], sy = J.armL.at[1] - neck[1], P = geometry.attributes.position;
      const at = (u, w, out) => { // u −1 … 1 around the back, w 0 at the neck … 1 at the ground
        const a = u * lerpA(1.35, 1.15, w), wide = (w < 0.12 ? 0.1 + (sx + 0.055 * k - 0.1) * Math.sqrt(w / 0.12) : sx + 0.055 * k + (w - 0.12) * 0.13 * k), deep = (0.085 + 0.09 * min(1, w * 6) + w * 0.1) * k, fold = 0.018 * k * sin(u * 13 + 1) * w + 0.02 * sin(u * 5 - t * 1.3 + w * 3) * w * (0.4 + pace);
        on(sin(a) * wide, sy + (0.075 - 0.055 * min(1, w * 7)) * k, -neck[2] - cos(a) * deep - 0.01); const top = v.clone(), drop = max(0, w - 0.06) / 0.94;
        out.set(top.x * (1 - drop) + drop * (sin(a) * wide * 1.12), top.y * (1 - drop) + drop * 0.015, top.z - drop * (0.02 + 0.3 * pace * drop + fold * 2) - cos(a) * drop * 0.05 * k); out.x += fold; return out;
      }, o = new T.Vector3();
      for (let j = 0, i = 0; j <= H; j++) for (let n = 0; n <= W; n++, i++) { at((n / W) * 2 - 1, j / H, o); P.setXYZ(i, o.x, o.y, o.z); } P.needsUpdate = true; geometry.computeVertexNormals();
      const E = edge.geometry.attributes.position; for (let j = 0, i = 0; j < 2; j++) for (let n = 0; n <= W; n++, i++) { at((n / W) * 2 - 1, j ? 1 : 0.972, o); E.setXYZ(i, o.x * 1.012, o.y, o.z - 0.006); } E.needsUpdate = true; edge.geometry.computeVertexNormals();
      sides.forEach((m, s) => { const S = m.geometry.attributes.position; for (let j = 0, i = 0; j <= H; j++) for (let n = 0; n < 2; n++, i++) { at((s ? 1 : -1) * (n ? 1 : 0.95), j / H, o); S.setXYZ(i, o.x * 1.01, o.y, o.z + 0.004); } S.needsUpdate = true; m.geometry.computeVertexNormals(); });
      on(0, sy + 0.035 * k, -neck[2] + (p.build?.[1] ?? 0.12) * 0.82 + 0.015); clasp.position.copy(v);
      M.copy(p.bones.head.matrixWorld); M.decompose(crown.position, q, v); crown.quaternion.copy(q); crown.position.add(v.set(brow.at[0], brow.at[1] + 0.035 * k, brow.at[2]).applyQuaternion(q)); crown.scale.set(brow.x * 1.03, (brow.x + brow.z) / 2 * 0.95, brow.z * 1.03);
    } };
}
const lerpA = (a, b, k) => a + (b - a) * k;

/** Banner in the fist of Hromm, with the sign of the player */
export function standard() {
  const g = group(make(9060, { k: 1 }, (b) => { b.pole([0, -3.5, 0], [0, 6.2, 0], 0.09, DARK, { n: 8 }); b.add('shine', new T.ConeGeometry(0.16, 0.7, 6), GILT, [0, 6.5, 0]); b.pole([0, 5.6, 0], [2.9, 5.6, 0], 0.06, DARK); }));
  const cloth = new T.PlaneGeometry(2.6, 4, 16, 14).translate(1.45, 3.5, 0), m = new T.Mesh(cloth, new T.MeshStandardMaterial({ color: '#15161d', roughness: 0.6, side: T.DoubleSide })), sign_ = new T.Group(), gold = plain('#d9a441', { metalness: 0.7, roughness: 0.35, emissive: '#4a3008' }); m.castShadow = true; g.add(m);
  const hand = mark('own'); hand.computeVertexNormals(); for (const q of [-1, 1]) { const m2 = new T.Mesh(hand, gold); m2.scale.setScalar(0.95); m2.position.set(1.45, 3.7, q * 0.05); sign_.add(m2); } g.add(sign_);
  const P = cloth.attributes.position, rest = Float32Array.from(P.array);
  return { root: g, wave(t) { for (let i = 0; i < P.count; i++) { const x = rest[i * 3], y = rest[i * 3 + 1], k = (5.5 - y) / 4; P.setZ(i, 0.16 * k * sin(x * 1.7 - t * 2 + y)); } P.needsUpdate = true; cloth.computeVertexNormals(); sign_.position.z = 0.09 * sin(1.45 * 1.7 - t * 2 + 3.7) * 0.5; } };
}
/** Light of a fire: a soft round glow that always looks at the camera. @param {number[][]} places x y z size @param {string} color */
export function glows(places, color, size) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iAt', new T.InstancedBufferAttribute(new Float32Array(places.flatMap(([x, y, z, k]) => [x, y, z, k === undefined ? 1 : k < 1 ? k * 1.6 : 0.55])), 4));
  const m = new T.ShaderMaterial({ uniforms: { uColor: { value: new T.Color(color) }, uSize: { value: size }, uK: { value: 1 }, uTime: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'attribute vec4 iAt; uniform float uSize, uTime; varying vec2 vP; varying float vK; void main(){ vP=position.xy; vK=0.88+0.12*sin(uTime*(5.0+fract(iAt.x*3.7+iAt.z)*3.0)+iAt.z*7.0); vec4 q=modelViewMatrix*vec4(iAt.xyz,1.0); q.xy+=position.xy*uSize*iAt.w; q.z+=0.3*iAt.w; gl_Position=projectionMatrix*q; }',
    fragmentShader: 'uniform vec3 uColor; uniform float uK; varying vec2 vP; varying float vK; void main(){ float d=length(vP); if(d>1.0) discard; float a=pow(1.0-d,2.4); gl_FragColor=vec4(uColor*a*vK*uK,1.0); }' });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 3; return o;
}
