// Save and load the complete state: after loading, the simulation continues as if it had never been saved.

import { currentItem } from './gods.js';
import { shaped } from './shape.js';
import { Sim } from './sim.js';
import { Rng } from './rng.js';
import { GRID, Terrain } from './terrain.js';
import { LANDS } from './lands/index.js';
import { storyMarks } from './systems/goals.js';
import { SYSTEMS } from './systems/index.js';
import { MIGRATIONS, SAVE_VERSION, canRead } from './saveVersion.js';

export { SAVE_VERSION, canRead };

export function toB64(typed) {
  const b = new Uint8Array(typed.buffer, typed.byteOffset, typed.byteLength);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s);
}
export function fromB64(b64, Type) {
  const s = atob(b64), b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return new Type(b.buffer);
}

/** @param {Sim} sim @param {any} [extra] data of the engine (camera …) */
export function saveGame(sim, extra = {}) {
  return structuredClone({
    version: SAVE_VERSION, land: sim.land, seed: sim.seed, tick: sim.tick, extra, story: storyMarks(sim),
    state: {
      options: sim.options, nextId: sim.nextId, rng: sim.rng.getState(), heights: toB64(sim.terrain.heights), terrainVersion: sim.terrain.version,
      gods: sim.gods, sys: sim.sys, queue: sim.queue, entities: [...sim.entities.values()],
    },
  });
}

const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/** The frame every state must have; without it the first step would stumble. Throws. */
function checkFrame(data) {
  const need = (ok, what) => { if (!ok) throw new Error(`Save game is damaged: ${what}`); }, whole = (n) => Number.isSafeInteger(n) && n >= 0, s = data.state;
  need(typeof data.land === 'string' && Object.hasOwn(LANDS, data.land), 'land');
  need(Number.isSafeInteger(data.seed) && whole(data.tick), 'time');
  need(plain(s) && plain(s.options) && plain(s.sys) && Array.isArray(s.queue) && whole(s.nextId), 'state');
  need(Array.isArray(s.gods) && s.gods.every(plain), 'gods');
  need(Array.isArray(s.rng) && s.rng.length === 4 && s.rng.every(Number.isSafeInteger), 'rng');
  need(typeof s.heights === 'string' && Array.isArray(s.entities), 'world');
  const ids = new Set();
  for (const e of s.entities) {
    need(plain(e) && typeof e.kind === 'string' && whole(e.id) && e.id < Math.max(s.nextId, whole(s.sys.goals?.extraId) ? s.sys.goals.extraId : 0) && !ids.has(e.id) && Number.isSafeInteger(e.x) && Number.isSafeInteger(e.z), 'thing');
    ids.add(e.id);
  }
}

/** Throws if the data is damaged or of another version. @returns {Sim} */
export function loadGame(input) {
  let data = structuredClone(input);
  if (!canRead(data?.version)) throw new Error('Save game does not match this version');
  while (data.version < SAVE_VERSION) data = { ...MIGRATIONS[data.version](data), version: data.version + 1 };
  checkFrame(data);
  const s = data.state;
  // Same v1 wire format. Keep purchases, the hand, repeat and pending actions. A past impact
  // has already happened, while a falling orb still gets to land (including the old vertical pour).
  for (const g of s.gods) {
    if (g.unlocked) g.unlocked = g.unlocked.map(currentItem);
    if (g.hand?.miracle) g.hand.miracle = currentItem(g.hand.miracle);
  }
  const last = s.sys.miracles?.last ?? {};
  for (const id of Object.keys(last)) last[id] = currentItem(last[id]);
  function update(cmd) {
    if (cmd?.miracle) cmd.miracle = currentItem(cmd.miracle);
    if (cmd?.item) cmd.item = currentItem(cmd.item);
  }
  for (const cmd of s.queue) update(cmd);
  for (const mind of Object.values(s.sys.rival?.gods ?? {})) {
    let falling = false;
    for (const step of mind.hand?.q ?? []) {
      if (step.do?.type === 'prepare') falling = currentItem(step.do.miracle) !== step.do.miracle;
      update(step.do);
      if (step.cast && falling) step.throwOnly = true;
    }
  }
  for (const e of s.entities) if (e.kind === 'miracle' && currentItem(e.type) !== e.type) {
    e.type = currentItem(e.type);
    if (e.air) e.mode = 'throw';
    else e.until = data.tick;
  }
  /** @type {Sim} */
  const sim = Object.create(Sim.prototype);
  Object.assign(sim, { land: data.land, seed: data.seed, tick: data.tick, options: s.options, nextId: s.nextId, gods: s.gods, sys: s.sys, queue: s.queue });
  sim.rng = new Rng(0);
  sim.rng.setState(s.rng);
  sim.terrain = new Terrain();
  sim.terrain.heights = fromB64(s.heights, Int32Array);
  if (sim.terrain.heights.length !== GRID * GRID) throw new Error('Save game is damaged: heights');
  sim.terrain.version = s.terrainVersion;
  sim.setupRuntime();
  sim.cache.storyMarks = data.story;
  for (const e of s.entities) sim.index(shaped(e));
  for (const sys of SYSTEMS) sys.load?.(sim);
  return sim;
}
