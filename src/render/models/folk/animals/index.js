// The small animals of the drawings. Each has a module with its character (dyes, size, moves) and a baked mesh, see scripts/animals/bake.mjs.
//   animal('sheep', variant)              one of them in the form of the other models: { parts, size, pose, … }
//   new AnimalCrowd(parent)               a herd, used by FolkInstances for every type in KINDS_OF_ANIMALS
//   await bring()                         fetches the baked meshes of all kinds (150 KB): before animal() and animalStride(); a crowd leaves everybody out until they are there
//   load('sheep')                         fetches fine mesh and picture; the crowd does it when one comes close

import * as T from 'three';
import { surfacesWanted } from '../../surfaces.js';
import { animalTime, materials } from './shader.js';
import { CLIPS, clipOf, poseTexture, strideOf } from './moves.js';
import { bytes, unpack } from './pack.js';
import sheep from './sheep.js';
import cat from './cat.js';
import hen from './hen.js';
import dog from './dog.js';
import donkey from './donkey.js';
import goat from './goat.js';
import gull from './gull.js';
import rooster from './rooster.js';
import stork from './stork.js';
import pigeon from './pigeon.js';
import rabbit from './rabbit.js';
import pig from './pig.js';
import cow from './cow.js';
import horse from './horse.js';
import deer from './deer.js';
import turtle from './turtle.js';

export { butterfly } from './butterfly.js';
export { animalTime } from './shader.js';
export { AnimalCrowd } from './crowd.js';
export { glide, towardsHand } from './hand.js';
export { clipOf } from './moves.js';

export const KINDS_OF_ANIMALS = { sheep, cat, hen, dog, donkey, goat, gull, rooster, stork, pigeon, rabbit, pig, cow, horse, deer, turtle };
export const isAnimal = (type) => Object.hasOwn(KINDS_OF_ANIMALS, type);

const BASE = import.meta.env?.BASE_URL ? `${import.meta.env.BASE_URL}textures/animals/` : `${import.meta.url.split('/src/')[0]}/public/textures/animals/`;
const ready = new Map();

/** @type {Record<string, any>|null} */
let baked = null;
let coming = /** @type {Promise<void>|null} */ (null);
/** The baked meshes are there. */
export const there = () => baked !== null;
/** Fetch them once; the first picture of a land does not wait for the animals. After a failure the next one to ask tries again, but not at once. @returns {Promise<void>} */
export const bring = () => (coming ??= import('./data/index.js').then((m) => { baked = m.default; }, (e) => { console.warn('[animals]', e?.message ?? e); setTimeout(() => { coming = null; }, 5000); }));

/** Everything the crowd needs of a kind: { kind, data, near, fine (null until loaded), material, depth, u } */
export function beast(type) {
  if (!ready.has(type)) { if (!baked) throw new Error('[animals] bring() first'); const kind = KINDS_OF_ANIMALS[type], data = baked[type]; ready.set(type, { type, kind, data, near: unpack(bytes(data.near), data), fine: null, loading: null, loaded: 0, ...materials(data, kind, poseTexture(data, kind.moves)) }); }
  return ready.get(type);
}

/** Fetch picture and fine mesh once; without them (tests, low quality) the light mesh with its own colours stays. @returns {Promise<boolean>} */
export function load(type, force = false) {
  const b = beast(type);
  return (b.loading ??= (async () => {
    if (typeof document === 'undefined' || typeof createImageBitmap === 'undefined' || !force && !surfacesWanted()) return false;
    try {
      const get = async (end) => { const r = await fetch(`${BASE}${type}.${end}`); if (!r.ok) throw new Error(`${type}.${end} ${r.status}`); return r; };
      const [picture, mesh] = await Promise.all([get('webp').then((r) => r.blob()).then((x) => createImageBitmap(x, { imageOrientation: 'flipY', colorSpaceConversion: 'none' })), get('bin').then((r) => r.arrayBuffer())]);
      const t = new T.Texture(picture); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true;
      b.fine = unpack(mesh, b.data); b.u.uPicture.value = t; b.u.uHas.value = 1;
      return true;
    } catch (err) { console.warn(`[animals] ${/** @type {any} */ (err)?.message}`); return false; }
  })());
}

/** Metres per turn of the legs for an animal of size 1, null before bring(). @param {'walk'|'run'} [action] */
export const animalStride = (type, action = 'walk') => { if (!baked) return null; const { kind, data } = beast(type); return strideOf(data, kind.moves, clipOf(action)); };

const cache = new Map(), box = new T.Box3();
/** One animal by itself; it stands and breathes, pose() shows an action ("walk", "eat@0.4"). */
export function animal(type, variant = 0) {
  const v = Math.abs(variant) % 4, key = `${type}|${v}`;
  if (cache.has(key)) return cache.get(key);
  const b = beast(type), geometry = b.near.clone(), dye = b.kind.dyes[v], tone = geometry.attributes.tone.array;
  for (let i = 0; i < tone.length; i += 4) if (tone[i + 3] < 0.5 || tone[i + 3] === 4) for (let k = 0; k < 3; k++) tone[i + k] *= dye[k];
  geometry.computeBoundingBox(); box.copy(geometry.boundingBox);
  const m = { parts: [{ geometry, material: b.material }], size: [box.max.x - box.min.x, box.max.z - box.min.z, box.max.y], door: [0, 0], fires: [], type, people: 'lindra', variant: v, style: 'animal', depth: b.depth, pose: (o) => show(b, o) };
  cache.set(key, m);
  return m;
}

function show(b, { meshes, time = 0, action = 'idle' }) {
  const [name, at] = action.split('@'), clip = CLIPS.indexOf(clipOf(name.split(':')[0]));
  animalTime.value = time;
  for (const m of meshes) {
    const n = m.instanceMatrix.count, g = m.geometry;
    if (!g.attributes.aAnim) for (const k of ['aAnim', 'aFrom']) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    for (let i = 0; i < n; i++) { g.attributes.aAnim.setXYZW(i, clip, at ? +at : time * 0.3, 0, 1); g.attributes.aFrom.setXYZW(i, 0, 0, 0, 0.3); }
    g.attributes.aAnim.needsUpdate = true; m.customDepthMaterial = b.depth;
  }
}
