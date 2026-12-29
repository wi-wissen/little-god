// People, soldiers and small animals. FolkInstances (folk/instances.js, with an example) draws and animates a whole
// population. person() gives a single figure in the form of the other models: its body and, for those who work, a second
// part with tools and loads, hidden until an action uses them.

import * as T from 'three';
import { animal, isAnimal, KINDS_OF_ANIMALS } from './folk/animals/index.js';
import { carries, HUMANS, styleOf } from './folk/body.js';
import { lookOf } from './folk/looks.js';
import { gearGeometry, nearGeometry } from './folk/models.js';
import { single } from './folk/sculpt.js';
import { folkDepth, folkMaterial, folkTime } from './folk/shader.js';
import { plan, writeAnim } from './folk/instances.js';

export { CLOSE, FAR, FolkInstances, GRIP } from './folk/instances.js';
export { EXPRESSIONS } from './folk/face.js';
export { ACTIONS, stride } from './folk/poses.js';
export { CARRY } from './folk/body.js';
export { animal, animalStride, towardsHand } from './folk/animals/index.js';
export { folkTime };

const cache = new Map();

/** For the preview page: "walk" or "carry:basket", plus "@0.4" for a fixed phase. */
function show(style, { meshes, time = 0, action = 'idle' }) {
  const [rest, at] = action.split('@'), [name, carry] = rest.split(':');
  folkTime.value = time;
  for (const m of meshes) {
    const n = m.instanceMatrix.count, g = m.geometry;
    if (!g.attributes.aAnim) { for (const k of ['aAnim', 'aFrom']) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)); for (let i = 0; i < n; i++) g.attributes.aFrom.setW(i, 1); }
    for (let i = 0; i < n; i++) writeAnim(g.attributes.aAnim.array, i, plan(style, name, carry), at ? +at : 0, at ? 0 : 1);
    g.attributes.aAnim.needsUpdate = true;
    m.customDepthMaterial = folkDepth();
  }
}

function model(type, people, variant) {
  if (isAnimal(type)) return animal(type, variant);
  const key = `${type}|${people}|${variant}`;
  if (cache.has(key)) return cache.get(key);
  const look = lookOf(type, people, variant), style = styleOf(type), material = folkMaterial(), geometry = single(nearGeometry(type, people), look, variant);
  const parts = [{ geometry, material }];
  if (carries(type)) parts.push({ geometry: single(gearGeometry(), look, 0), material });
  const size = type === 'butterfly' ? [0.4, 0.3, 0.15] : type === 'child' ? [0.47, 0.37, 1.12] : [0.75, 0.6, 1.8];
  const m = { parts, size, door: [0, 0], fires: [], type, people, variant, style, pose: (o) => show(style, o) };
  cache.set(key, m);
  return m;
}

export const TYPES = Object.fromEntries([...HUMANS, ...Object.keys(KINDS_OF_ANIMALS), 'butterfly'].map((type) => [type, (people = 'lindra', variant = 0) => model(type, people, Math.abs(variant) % 4)]));
export const person = (type, people = 'lindra', variant = 0) => (TYPES[type] ?? TYPES.man)(people, variant);
