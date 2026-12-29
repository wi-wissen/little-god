// The part of the check of a saved game that needs the whole simulation (see saveFile.js): its world has to run for a moment. Loaded in the worker.

import { BRAND } from '../brand.js';
import { loadGame } from '../sim/serialize.js';
import { SaveError, openBox, plain } from './saveFile.js';

/** @typedef {import('./saveFile.js').Envelope} Envelope */
/** Ticks the world must manage before it counts as sound */
const TRIAL_TICKS = 20;

/** Does the world of this game stand up and run? Throws SaveError. @param {Envelope} box */
export function trial(box) {
  try { loadGame(box.data).run(TRIAL_TICKS); } catch (e) { throw new SaveError('broken', String(e?.message ?? e)); }
}

/** @param {string} text of a file @param {boolean} [cloud] an answer of the server, which has no name of the game in it @returns {Envelope} throws SaveError */
export function readText(text, cloud = false) {
  let box;
  try { box = JSON.parse(text); } catch { throw new SaveError('foreign'); }
  if (cloud && plain(box)) box = { game: BRAND.storage, version: box.version, savedAt: box.head?.at, head: box.head, data: box.data };
  box = openBox(box);
  trial(box);
  return box;
}
