// What every land needs, whatever stands in it, and what takes long to make: the skin of the god's hand and the scaffolds. A worker makes it once,
// best while the start menu is open; it ends when it is done. Whoever comes too early makes it in the main thread as always.

import * as T from 'three';
import { all } from './models/buildings/index.js';
import { giveSkin } from './models/hand.js';
import { shiningMaterials } from './models/props/kit.js';
import { dressAll } from './models/props/finish.js';
import { give } from './models/props.js';

export const SCAFFOLDS = 4;
/** @type {Promise<void>|null} */
let coming = null;

const geometryOf = ({ index, attributes }) => {
  const g = new T.BufferGeometry(), made = (a) => new T.BufferAttribute(a.array, a.size, a.norm);
  if (index) g.setIndex(made(index));
  for (const [k, a] of attributes) g.setAttribute(k, made(a));
  return g;
};
/** @param {{ skin?: any, scaffold?: number, model?: any }} data one answer of extrasWorker.js */
export function accept({ skin, scaffold, model }) {
  if (skin) { giveSkin(geometryOf(skin)); return; }
  dressAll();
  const m = { ...all(), ...shiningMaterials() };
  give('scaffold', scaffold, { ...model, parts: model.parts.map(({ material, ...g }) => ({ geometry: geometryOf(g), material: m[material] })) });
}

/** Begin, unless that has happened. */
export function extras() {
  coming ??= new Promise((done) => {
    let worker; const end = () => { worker?.terminate(); done(); };
    try { worker = new Worker(new URL('./extrasWorker.js', import.meta.url), { type: 'module', name: 'extras' }); } catch { done(); return; }
    let left = 1 + SCAFFOLDS; const answers = [];
    worker.onerror = (e) => { console.warn('[models] no worker for hand and scaffolds:', e.message ?? e); end(); };
    // Unpacked when a land is loading, so that the menu never stops
    worker.onmessage = ({ data }) => { answers.push(data); if (--left) return; ready = answers; end(); };
  });
}
let ready = /** @type {any[]|null} */ (null);
/** They are there, or there will be none. */
export async function extrasReady() { await coming; const list = ready; ready = null; for (const a of list ?? []) accept(a); }
