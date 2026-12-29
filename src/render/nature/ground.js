// Small things on the ground without simulation: grass, wild flowers, bushes, pebbles, thistles, frozen tufts, butterflies.

import * as T from 'three';
import { seeded } from '../kit/random.js';
import { Sketch } from './sketch.js';
import { hue, tinted } from './leaves.js';
import { foliage, solid } from './material.js';

const { cos, sin, PI } = Math, UP = new T.Vector3(0, 1, 0);
/** Festival colours of STIL.md, plus the white of daisies */
export const FESTIVAL = ['#ff5d73', '#ffd23f', '#3fa7e0', '#fff6ea', '#ff5d73', '#c78be0'];
const model = (sk, material) => ({ parts: [{ geometry: sk.build(), material }] });
/** Evil tint of plants: the frozen pictures have their own colours, the drawn page needs dark ones */
const cold = () => hue('#6b5a3c', '#8f8470'); // withered petals; pale ones would shine on the moor

/** n pictures that stand through each other. wide: half the width, tall: height by width; the evil ones sink a little and lean. */
export function stand(sk, { cell, n = 2, wide, tall = 1, x = 0, z = 0, y = 0, turn = 0, c = '#ffffff', low = 1, ec = '#ffffff', elow = 1, sway = 0.05, tint = 1, lean = 0.12, sink = 0.1, es = wide }) {
  const q = new T.Quaternion(), eq = new T.Quaternion(), e = new T.Euler();
  for (let i = 0; i < n; i++) {
    const a = turn + (i * PI) / n, h = wide * tall, slope = (i % 2 ? 1 : -1) * lean;
    q.setFromEuler(e.set(slope, a, 0, 'YXZ')); eq.setFromEuler(e.set(slope * 1.8, a, 0.1, 'YXZ'));
    sk.card({ at: new T.Vector3(x, y + h * cos(lean), z), size: wide, tall, q, cell, c, low, e: new T.Vector3(x, y + es * tall * (1 - sink * 2), z), es, eq, ec, elow, sway, foot: 0, tint });
  }
  return sk;
}

const grass = (pick, meadow, near) => foliage({ fade: true, pick, bark: false, near, meadow });
/** Tall tuft, stands in groups. Its colour is that of the ground (nature/meadow.js), darker at the foot, lighter at the tips; evil: sedge, straw and rushes. */
export const grassModel = () => model(stand(new Sketch(), { cell: 'grass', n: 3, wide: 0.34, c: [1.22, 1.2, 1.05], low: 0.55, ec: [1.5, 1.28, 0.9], elow: 0.34, sway: 0.05, lean: 0.2 }), grass('tuft', 'tuft', false));

/** The lawn around the camera: wide strips of blades, low and leaning, which close the ground. Evil: lower and thinner. */
export const swardModel = () => model(stand(new Sketch(), { cell: 'shoots', n: 2, wide: 0.62, tall: 0.42, c: [1.14, 1.14, 1.02], low: 0.62, ec: [1.16, 1.02, 0.76], elow: 0.42, es: 0.56, sway: 0.03, lean: 0.42 }), grass('', 'lawn', true));

/** Clover and herbs: a low rosette of leaves that lies nearly flat. Evil: a few withered ones. */
export function herbModel() {
  const sk = new Sketch(), q = new T.Quaternion(), eq = new T.Quaternion(), e = new T.Euler();
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.3, s = 0.17; q.setFromEuler(e.set(1.05 + (i % 2) * 0.12, a, 0, 'YXZ')); eq.setFromEuler(e.set(1.35, a, 0.1, 'YXZ')); sk.card({ at: new T.Vector3(sin(a) * s, 0.07 + s * cos(1.1), cos(a) * s), size: s, q, cell: 'broad', c: [0.95, 1.12, 0.95], low: 0.7, e: new T.Vector3(sin(a) * s, 0.06, cos(a) * s), es: s * 0.8, eq, ec: [1.5, 1.2, 0.9], elow: 0.7, sway: 0.01, foot: 0 }); }
  return model(sk, grass('', 'herb', true));
}

/** Wild flowers on their stems; which ones is in the instance colour, see foliage(). fade: part of the ground decoration */
export const flowerModel = (fade = true) => model(stand(new Sketch(), { cell: 'flower', n: 2, wide: 0.27, low: 0.8, ec: cold(), sway: 0.06, lean: 0.08 }), foliage({ fade, pick: 'flower', bark: false }));

/** Dark thistles (only put where it is evil). */
export const thistleModel = () => model(stand(new Sketch(), { cell: 'thistle', n: 2, wide: 0.42, low: 0.8, ec: hue('#5c6440'), elow: 0.75, sway: 0.02, tint: 0 }), foliage({ fade: true, bark: false }));

/** Withered tuft; the trail of the evil hand (always put with alignment 0). */
export const frostModel = () => model(stand(new Sketch(), { cell: 'grass', n: 3, wide: 0.36, ec: hue('#7a6c44', '#b8a890'), elow: 0.6, sway: 0.02, lean: 0.2, tint: 0 }), foliage({ pick: 'tuft', bark: false }));

/** Round bush; evil: bare twigs. */
export function bushModel() {
  const sk = new Sketch(), { rr } = seeded(5), q = new T.Quaternion(), eq = new T.Quaternion(), mid = new T.Vector3(0, 0.2, 0);
  for (let i = 0; i < 5; i++) { const t = i * 1.257 + 0.3, x = cos(t), z = sin(t), h = 0.65 + (i % 2) * 0.35; sk.limb({ path: [[0, 0, 0], [x * 0.25, 0.3, z * 0.25], [x * 0.4, 0.5, z * 0.4]], r: [0.04, 0.03, 0.01], evil: { path: [[0, 0, 0], [x * 0.4, h * 0.6, z * 0.4], [x * 0.45, h, z * 0.45]], r: [0.05, 0.03, 0.006] }, n: 3, c: '#5b4632', ec: '#4a3f35', tip: '#6f6048' }); }
  for (let i = 0; i < 30; i++) {
    const y = 1 - ((i + 0.5) / 30) * 1.25, t = i * 2.4, s = Math.sqrt(1 - y * y), v = new T.Vector3(cos(t) * s, y, sin(t) * s);
    outward(q, v, rr(0.25, 0.8), t); outward(eq, new T.Vector3(cos(t), 0.9, sin(t)).normalize(), 1.2, t);
    sk.card({ at: new T.Vector3(v.x * 0.66, 0.42 + v.y * 0.42, v.z * 0.66), size: 0.33, q, round: mid, cell: 'broad', c: tinted('broad', [0.74, 0.85, 0.58]), shade: 0.8 + y * 0.3, e: new T.Vector3(cos(t) * 0.36, 0.5 + (i % 5) * 0.07, sin(t) * 0.36), es: i % 3 ? 0 : 0.3, eq, ec: cold(), sway: 0.02 });
  }
  return model(sk, foliage({ fade: true }));
}
const side = new T.Vector3(), up = new T.Vector3(), out = new T.Vector3(), face = new T.Matrix4();
/** Turn a twig on a round crown: its picture looks outwards (v), the tip points along the surface and away from it by the angle rise; spin: direction on the surface */
export function outward(q, v, rise, spin) {
  side.set(0, 1, 0); if (Math.abs(v.y) > 0.95) side.set(1, 0, 0);
  side.cross(v).normalize(); up.crossVectors(v, side).normalize();
  const s = 0.9 * sin(spin * 1.7), k = Math.sqrt(1 - s * s); // mostly upwards, some to the sides
  side.multiplyScalar(s).addScaledVector(up, k).normalize();
  up.copy(side).multiplyScalar(cos(rise)).addScaledVector(v, sin(rise)).normalize();
  out.copy(v).addScaledVector(up, -v.dot(up)); if (out.lengthSq() < 1e-4) out.set(up.y, up.z, up.x).addScaledVector(up, -(up.y * up.x + up.z * up.y + up.x * up.z)); out.normalize();
  return q.setFromRotationMatrix(face.makeBasis(side.crossVectors(up, out), up, out));
}

/** Rounded stone of radius about 1. Normals between those of the faces and of the round form: edges are there, but soft. seed: form; flat: height */
export function stone(seed, detail = 1, flat = 0.7, soft = 0.8) {
  const g = new T.IcosahedronGeometry(1, detail), p = g.attributes.position, { rr } = seeded(seed), v = new T.Vector3(), W = [0, 1, 2, 3].map(() => [rr(-2.2, 2.2), rr(-2.2, 2.2), rr(-2.2, 2.2), rr(0, 6)]), cuts = [0, 1, 2, 3].map(() => [new T.Vector3(rr(-1, 1), rr(-0.4, 1), rr(-1, 1)).normalize(), rr(0.72, 0.9)]);
  const place = (d) => { let r = 1 + W.reduce((s, [a, b, c, f], i) => s + sin((a * d.x + b * d.y + c * d.z) * (1 + i * 0.6) + f) * (0.13 - i * 0.022), 0); for (const [n, h] of cuts) { const k = d.dot(n) * r; if (k > h) r *= 1 - (1 - h / k) * 0.75; } return d.multiplyScalar(r).multiply(side.set(1, flat, 1)); }; // broken faces, not sharp
  for (let i = 0; i < p.count; i++) { place(v.fromBufferAttribute(p, i).normalize()); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  const flatN = g.attributes.normal, sums = new Map(), key = (i) => `${p.getX(i).toFixed(3)}|${p.getY(i).toFixed(3)}|${p.getZ(i).toFixed(3)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i); if (!sums.has(k)) sums.set(k, new T.Vector3()); sums.get(k).add(v.fromBufferAttribute(flatN, i)); }
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(flatN, i).lerp(out.copy(sums.get(key(i))).normalize(), soft).normalize(); flatN.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
/** Colours of a stone: darker towards the ground; evil: wet and dark, lichen on top */
export const STONE = { good: (c) => (v, n) => new T.Color(c).multiplyScalar(0.7 + 0.35 * Math.max(0, n.y)).toArray(), evil: (v, n) => (n.y > 0.72 ? '#6c6848' : '#4b463f') };

export function pebbleModel() {
  const sk = new Sketch();
  [[0, 0, 0.2, '#a79a88'], [0.34, 0.12, 0.13, '#8a7b6b'], [-0.14, 0.3, 0.1, '#c2b6a2']].forEach(([x, z, s, c], i) => { const m = [[x, s * 0.12, z], [0, s * 20, 0], [s, s * 0.9, s * 0.85]]; sk.add(stone(31 + i, 0, 0.7, 0.8), STONE.good(c), STONE.evil, m, [[x, s * 0.12, z], [0.15, s * 20, 0.1], [s, s * 0.75, s * 0.8]], { tint: 1 }); });
  return model(sk, solid({ fade: true, stone: true }));
}

/** Wings lie in the xz plane, the shader flaps them. */
export function butterflyModel() {
  const sk = new Sketch(), grey = '#4a4650';
  for (const s of [-1, 1]) for (const p of [[[0, 0, 0.02], [s * 0.26, 0, 0.24], [s * 0.3, 0, 0]], [[0, 0, 0], [s * 0.24, 0, -0.02], [s * 0.18, 0, -0.2]]]) sk.tri(p, p, UP, ['#ffffff', '#f4e8d8', '#ffffff'], grey, { tint: 1 });
  sk.add(new T.BoxGeometry(0.03, 0.03, 0.24), '#3a2c22', grey);
  return model(sk, solid({ flap: true, both: true }));
}
