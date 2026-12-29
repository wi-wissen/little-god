// Rocks of about 1 m radius, broken but worn, a third of them in the ground. Evil: dark and wet, tilted and split, yellow-green lichen on top.

import * as T from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { seeded, ss } from '../kit/random.js';
import { Sketch } from './sketch.js';
import { stone } from './ground.js';
import { solid } from './material.js';

export const ROCKS = 3;

/** @param {number} variant 0 … 2 */
export function rockModel(variant = 0) {
  const sk = new Sketch(), flat = [0.86, 1.0, 0.7][variant], long = [1.15, 0.95, 1.4][variant];
  const moss = new T.Color('#75893f'), lichen = new T.Color('#8f8c4c'), c = new T.Color();
  // Slate splits in layers: each one is pushed a little over the one below
  const split = (v) => { const y = v.y * 3.1 + v.x * 0.9, k = Math.floor(y), f = y - k, push = 0.1 * Math.sin(k * 2.4 + variant); v.x += push * ss(0.3, 0.9, f); v.z += 0.09 * Math.cos(k * 1.9) * ss(0.3, 0.9, f); v.y *= 1.12 + 0.16 * Math.sin(v.x * 1.7 + variant * 2); };
  // Placed so that the ground cuts it below its widest place
  sk.add(stone(97 + variant * 13, 2, flat, 0.7), (v, n) => c.set('#93877a').multiplyScalar(0.72 + 0.34 * Math.max(0, n.y) + 0.06 * Math.sin(v.x * 5 + v.z * 4)).lerp(moss, 0.6 * ss(0.6, 0.97, n.y + 0.2 * Math.sin(v.x * 3 + variant))).toArray(),
    (v, n) => c.set('#4b463f').multiplyScalar(0.9 + 0.25 * Math.sin(v.y * 9 + v.x * 2)).lerp(lichen, 0.4 * ss(0.55, 0.95, n.y + 0.25 * Math.sin(v.x * 4 + v.z * 5))).toArray(), [[0, 0.2 * flat, 0], [0, variant, 0.05], [long, 1, 1]], [[0, 0.2 * flat, 0], [0, variant, 0.16], [long, 1, 1]], { tint: 0.7, form: split });
  return { parts: [{ geometry: sk.build(), material: solid({ stone: true }) }] };
}

/** Block (0) or slab (1) that broke out of a wall: plane faces, chamfered edges. Its colour is grey, the land tints it. @param {number} variant */
export function blockModel(variant = 0) {
  const { rr } = seeded(41 + variant * 7), points = [], half = variant ? [1.1, 0.5, 0.8] : [0.85, 0.8, 0.75], cut = 0.16;
  // Every corner of a skewed box is broken off, one of them deeply
  for (let i = 0; i < 8; i++) {
    const sign = [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1], deep = i === 3 ? 0.62 : cut * rr(0.6, 1.6), at = sign.map((s, a) => s * half[a] * rr(0.78, 1.08));
    for (let a = 0; a < 3; a++) { const q = [...at]; q[a] -= sign[a] * deep * half[a] * 2 * 0.6; points.push(new T.Vector3(...q)); }
  }
  const g = new ConvexGeometry(points), sk = new Sketch(), c = new T.Color(), lichen = new T.Color('#8f8c4c');
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  sk.add(g, (v, n) => c.set('#8b8b8b').multiplyScalar(0.74 + 0.3 * Math.max(0, n.y)).toArray(), (v, n) => c.set('#474747').lerp(lichen, 0.22 * ss(0.6, 0.95, n.y)).toArray(), [[0, half[1] * 0.45, 0], [0.16, variant, 0.12]], [[0, half[1] * 0.45, 0], [0.16, variant, 0.12]], { tint: 0.7 });
  return { parts: [{ geometry: sk.build(), material: solid({ stone: true }) }] };
}
