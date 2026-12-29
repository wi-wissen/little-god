// What a land needs before its first picture, made while the loading text is shown: buildings by several workers at once, and meanwhile here, piece by
// piece, what only the main thread can do. Nothing depends on it: whatever is missing afterwards is made when the views ask for it.

import { createCreature } from './models/creature/index.js';
import { bring } from './models/folk/animals/index.js';
import { extras, extrasReady } from './extras.js';
import { source } from './modelSource.js';
import { clear, has, keep } from './spare.js';
import { modelsAt } from './views/buildings.js';

/** A worker that hangs must not keep anybody out of the game (ms) */
const PATIENCE = 12_000;
/** One core is for the page itself, and a phone has little memory. @returns {number} */
export const workers = (tier, cores = globalThis.navigator?.hardwareConcurrency ?? 2) => Math.max(1, Math.min(tier === 'low' ? 2 : 3, cores - 1));
const breath = () => new Promise((done) => setTimeout(done));

/** @param {any} sim @param {{ tier: string }} quality @param {{ god?: number, models?: any, patience?: number }} [o] god: of the player */
export async function prepareLand(sim, quality, { god = 0, models = source, patience = PATIENCE } = {}) {
  clear();
  if (!models.threads()) return;
  let timer;
  extras();
  const late = new Promise((done) => { timer = setTimeout(done, patience); }), made = Promise.all([models.ahead(modelsAt(sim, quality.tier, god, models), workers(quality.tier)), extrasReady()]);
  const left = new Map();
  for (const { species, grow } of sim.all('creature')) {
    // One of these costs seconds; those of the game before are used again (views/creatures.js)
    const key = `creature|${species}|${quality.tier}`, there = left.get(key) ?? has(key);
    left.set(key, there - 1);
    if (there > 0) continue;
    await breath();
    const made = createCreature(species, { quality: quality.tier });
    made.setGrowth(grow / 1000); // only the pictures of its age
    keep(key, made);
  }
  await Promise.race([made, late]);
  clearTimeout(timer);
  bring(); // the animals come when all else is there, nobody waits for them
}

/** What stands in the first land of the story, by far the most frequent beginning; the test compares it with the land. */
const home = (type, far) => /** @type {[string, string, number, boolean]} */ ([type, 'lindra', 0, far]);
export const FIRST = {
  low: [home('centre', true), home('altar', true), home('villa', true)],
  medium: [home('centre', true), home('altar', false), home('villa', true)],
  high: [home('centre', true), home('altar', false), home('villa', false), home('villa', true)],
};
/** In the start menu, when it is quiet: workers begin with what every land needs and with the first one. @param {string} tier */
export function foresee(tier, models = source) { if (!models.threads()) return; extras(); models.foresee(FIRST[tier] ?? FIRST.medium); bring(); }
