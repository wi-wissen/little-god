// Fewer triangles for what is far away: the loose pieces of a delivered model (beams, hinges, flower pots …) are put in order of
// their size, so that a batch can leave out those that would be smaller than a few pixels by drawing a shorter range.
// The work itself is in pieces.js. prepare() does it in a worker of our own; what was not prepared is made here at once.

import * as T from 'three';
import { ballOf, placesOf, sortArrays } from './pieces.js';

export { SIZES } from './pieces.js';
/** Pixels below which a piece is left out, by quality */
export const LEAST = { low: 6, medium: 2, high: 1.5 };

const flat = (g) => Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, { array: a.array, size: a.itemSize }]));
const oneSided = (material) => material.side === T.FrontSide;
const geometryOf = (g, arrays) => { const out = new T.BufferGeometry(); for (const k in arrays) out.setAttribute(k, new T.BufferAttribute(arrays[k], g.attributes[k].itemSize, g.attributes[k].normalized)); return out; };

/** @param {T.BufferGeometry} g without an index @param {boolean} one material that shows front faces only @returns {{ geometry: T.BufferGeometry, under: number, ends: number[] }} see sortArrays() */
export function sortPieces(g, one) { const { arrays, under, ends } = sortArrays(flat(g), one); return { geometry: geometryOf(g, arrays), under, ends }; }

/** geometry → { ball, arrays?, under?, ends? } made in the worker; the sorted arrays are given away once. */
const ready = new WeakMap(), places = new WeakMap();
/** Everything a batch needs of one part. @returns {{ ball: number[], geometry: T.BufferGeometry, under?: number, ends?: number[] }} */
export function takePart({ geometry: g, material }, thin) {
  const have = ready.get(g), ball = have?.ball ?? ballOf(g.attributes.position.array, g.attributes.aEvil?.array);
  if (!thin) return { ball, geometry: g };
  if (!have?.arrays) return { ball, ...sortPieces(g, oneSided(material)) };
  ready.set(g, { ball }); // the batch copies them
  return { ball, geometry: geometryOf(g, have.arrays), under: have.under, ends: have.ends };
}
/** Heights, fires, chimneys, slots and plaque of a model in both forms, see placesOf() */
export function factsOf(model) {
  let f = places.get(model);
  if (!f) places.set(model, (f = placesOf(model.parts.map(({ geometry: { attributes: a } }) => ({ position: a.position.array, aEvil: a.aEvil?.array })), model)));
  return f;
}

let worker, next = 1;
const waiting = new Map();
/** Is there a worker for this? Without one everything is made in the main thread when it is needed. */
function thread() {
  if (worker !== undefined) return worker;
  if (typeof Worker === 'undefined') return null;
  try { worker = new Worker(new URL('./piecesWorker.js', import.meta.url), { type: 'module', name: 'pieces' }); } catch { return (worker = null); }
  worker.onmessage = ({ data: { id, done, error } }) => { const job = waiting.get(id); waiting.delete(id); if (error) console.warn('[models] pieces:', error); job?.(done ?? null); };
  worker.onerror = (e) => { console.warn('[models] no worker, pieces are sorted in the main thread:', e.message ?? e); worker = null; const all = [...waiting.values()]; waiting.clear(); for (const f of all) f(null); };
  return worker;
}
/** Everything about a model that takes time, beside the picture. Never rejects. @param {any} model @param {{ sort?: boolean }} [o] sort: its pieces, too */
export function prepare(model, { sort = true } = {}) {
  const w = thread(), { fires, smoke, slots, plaque } = model;
  if (!w || model.parts.some(({ geometry: g }) => g.index)) return Promise.resolve();
  return new Promise((done) => {
    const id = next++;
    waiting.set(id, (r) => { if (r) { r.parts.forEach((p, i) => ready.set(model.parts[i].geometry, p)); places.set(model, r.places); } done(undefined); });
    try { w.postMessage({ id, job: { sort, places: { fires, smoke, slots, plaque }, parts: model.parts.map(({ geometry, material }) => ({ attributes: sort ? flat(geometry) : flat({ attributes: { position: geometry.attributes.position, ...(geometry.attributes.aEvil ? { aEvil: geometry.attributes.aEvil } : {}) } }), oneSided: oneSided(material) })) } }); } catch (e) { waiting.delete(id); console.warn('[models] pieces:', e); done(undefined); }
  });
}
