// All buildings by type. See ../README.md for the contract.

import * as T from 'three';
import { box, merge, tint } from '../../kit/index.js';
import { seeded } from '../../kit/random.js';
import { dressAll } from '../props/finish.js';
import { surfacesWanted } from '../surfaces.js';
import { materials } from './arch.js';
import * as civic from './civic.js';
import * as decor from './decor.js';
import * as economy from './economy.js';
import { errorOf, fine, withFine } from './fine.js';
import { farMaterial, farOf, paintLayers } from './far.js';
import * as homes from './homes.js';
import * as sacred from './sacred.js';
import * as war from './war.js';

export { PEOPLES } from '../../../sim/data/peoples.js';
export const TYPES = { ...homes.TYPES, ...civic.TYPES, ...economy.TYPES, ...sacred.TYPES, ...decor.TYPES, ...war.TYPES };
const cache = new Map();
let grey = null;

/** Stand-in for a type that has no model yet. */
const block = () => ({ parts: [{ geometry: merge([[box(6, 4, 6), '#c9b8a0', [0, 2, 0]]]), material: (grey ??= tint()) }], size: [6, 6, 4], door: [0, 3], fires: [] });

const make = (type, people, level, key) => {
  fine.error = errorOf(type);
  // Leave room for the paired gate towers within the same triangle budget.
  if (people === 'kambara' && (type === 'altar' || type === 'wonder_volcano')) fine.error *= 1.55;
  return (TYPES[type] || block)(people, level, seeded(11 + key.length * 97 + key.charCodeAt(0) * 13));
};

/** The near model without its finer forms; far versions are made from it. Not kept. */
export const plain = (type, people = 'lindra', level = 0) => withFine(false, () => make(type, people, level, `${type}|${people}|${level}`));

/** Leaves with a cut-out shape: everywhere but on low quality. */
const leaves = () => typeof document === 'undefined' || surfacesWanted();
/** Everything a model needs besides its arrays: shared materials with their surfaces, the pictures of the far versions. */
function dressed(far) { fine.cards = leaves(); dressAll(); if (far) paintLayers([...Object.values(all()), grey].filter(Boolean)); }
/** All shared materials by their userData.id. */
export function all() { const { roof, ...rest } = materials(); return { ...rest, ...roof, ...Object.fromEntries(Object.values(sacred.materials()).map((m) => [m.userData.id, m])), far: farMaterial() }; }
const keyOf = (type, people, level, far) => `${type}|${people}|${level}${far ? '|far' : ''}`;
/** Pieces of fields: no far version, and with their plants (nature/crops.js) too small for the worker. */
const isField = (type) => type.startsWith('field');

/**
 * @param {string} type @param {string} [people] @param {number} [level]
 * @param {{ far?: boolean }} [o] far: light version for more than about 70 m, one part, at most 900 triangles; made on first use (pieces of fields stay as they are, see town/farField.js)
 */
export function building(type, people = 'lindra', level = 0, { far = false } = {}) {
  if (far && isField(type)) return building(type, people, level);
  const key = keyOf(type, people, level, far);
  if (!cache.has(key)) { dressed(far); cache.set(key, build(type, people, level, far)); }
  return cache.get(key);
}
const build = (type, people, level, far) => (far ? farOf(plain(type, people, level)) : withFine(true, () => make(type, people, level, keyOf(type, people, level))));

// ---------------------------------------------------------------- beside the picture

/** Workers, and how many jobs each of them has. One while playing; more of them while a land is loading. */
/** @type {{ worker: Worker, jobs: number }[] | null} */
let crew = []; const waiting = new Map();
let most = 1;
/** So many workers may be there from now on; those too many go when they have nothing left to do. @param {number} n */
export function hire(n) { most = n; leave(); }
function leave() { while (crew && crew.length > most && !crew.at(-1).jobs) crew.pop().worker.terminate(); }
/** The one with the least to do, or null: no workers here. */
function hand() {
  if (!crew) return null;
  let best = crew.reduce((a, c) => (!a || c.jobs < a.jobs ? c : a), /** @type {any} */ (null));
  if (crew.length < most && (!best || best.jobs)) {
    try { best = { worker: new Worker(new URL('./worker.js', import.meta.url), { type: 'module', name: 'buildings' }), jobs: 0 }; crew.push(best); } catch { if (!best) crew = null; return best; }
    const mine = best;
    mine.worker.onmessage = ({ data }) => { const job = waiting.get(data.key); waiting.delete(data.key); mine.jobs--; leave(); if (!job) return; if (data.error) job.fail(new Error(data.error)); else job.done(data.model); };
    mine.worker.onerror = (e) => { console.warn('[models] no worker, buildings are made in the main thread:', e.message ?? e); crew = null; const jobs = [...waiting.values()]; waiting.clear(); for (const j of jobs) j.done(null); };
  }
  return best;
}
/** Results as the worker sends them, asked for once: key → promise */
const raw = new Map();
/** @returns {Promise<any>|null} the packed model, null inside: the workers have broken down; null: none here */
function ask(type, people, level, far) {
  const cards = leaves(), key = `${keyOf(type, people, level, far)}|${cards}`; // the graphics level may change in the menu
  if (!raw.has(key)) {
    const free = hand(); if (!free) return null;
    raw.set(key, new Promise((done, fail) => { waiting.set(key, { done, fail }); }));
    free.jobs++; free.worker.postMessage({ key, type, people, level, far, cards });
  }
  return raw.get(key);
}
/** Only the part of the worker, for what will probably be needed soon: the main thread has nothing to do with it before buildingAsync() asks. */
export function foresee(type, people, level, far) { if (!cache.has(keyOf(type, people, level, far)) && TYPES[type] && !isField(type)) ask(type, people, level, far)?.catch(() => { /* told to the one who asks */ }); }
/** The same model, made in a worker: hardly any work for the main thread. Without workers it is made here. The result is that of building(). */
export function buildingAsync(type, people = 'lindra', level = 0, { far = false } = {}) {
  const key = keyOf(type, people, level, far), now = () => building(type, people, level, { far });
  const packed = cache.has(key) || !TYPES[type] || isField(type) ? null : ask(type, people, level, far);
  if (!packed) return Promise.resolve().then(now);
  const drop = () => { for (const cards of [true, false]) raw.delete(`${key}|${cards}`); };
  return packed.finally(drop).then((p) => { if (!cache.has(key) && p) { dressed(far); cache.set(key, unpack(p)); } return now(); });
}
/** For worker.js: the model as plain data and the buffers that can be handed over. */
export function packed({ type, people, level, far, cards }) {
  fine.cards = cards;
  const { parts, ...rest } = build(type, people, level, far), buffers = [], flat = (/** @type {any} */ a) => { buffers.push(a.array.buffer); return { array: a.array, size: a.itemSize, norm: a.normalized }; };
  return { model: { ...rest, parts: parts.map(({ geometry: g, material }) => ({ material: material.userData.id, index: g.index && flat(g.index), attributes: Object.entries(g.attributes).map(([k, a]) => [k, flat(a)]) })) }, buffers: [...new Set(buffers)] };
}
function unpack({ parts, ...rest }) {
  const m = all(), made = (/** @type {any} */ a) => new T.BufferAttribute(a.array, a.size, a.norm);
  return { ...rest, parts: parts.map(({ material, index, attributes }) => { const geometry = new T.BufferGeometry(); if (index) geometry.setIndex(made(index)); for (const [k, a] of attributes) geometry.setAttribute(k, made(a)); return { geometry, material: m[material] }; }) };
}
