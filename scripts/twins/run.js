// Repeats a written game on one machine. Runs in Node and in a browser alike, so both can be compared (scripts/twins.mjs).

import { loadMachine } from '../../src/sim/scripting/machine.js';
import { registerWorld } from '../../src/sim/editor/land.js';
import { identityOf } from '../../src/sim/editor/share.js';
import { readWorld } from '../../src/sim/editor/world.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { resultOf } from '../../src/sim/systems/goals.js';

const copy = (v) => JSON.parse(JSON.stringify(v));
/** The land of a game: one of ours by its name, or a world as a document @returns {any} a fresh Sim */
export async function begin({ land, doc, seed, options }) {
  await loadMachine();
  if (doc) { const { world, grids } = readWorld(copy(doc)); land = registerWorld(world, grids); }
  return new Sim({ land, seed, options: copy(options) });
}
/**
 * @param {{ land?: string, doc?: any, seed: number, options: any, log: any[], ticks: number }} game log: [tick, command]
 * @param {{ every?: number, loads?: number[] }} [o] a hash every so many ticks; loads: ticks at which the game is saved and goes on from the save
 */
export async function run(game, { every = 600, loads = [] } = {}) {
  let sim = await begin(game), i = 0;
  const hashes = [];
  while (sim.tick < game.ticks) {
    while (i < game.log.length && game.log[i][0] === sim.tick) sim.command(copy(game.log[i++][1]));
    sim.step();
    if (loads.includes(sim.tick)) sim = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
    if (sim.tick % every === 0) hashes.push(sim.hash());
  }
  return { hashes, last: sim.hash(), result: resultOf(sim), things: sim.entities.size, script: sim.sys.script ? { start: sim.sys.script.start, errors: sim.sys.script.errors.length, tasks: sim.sys.script.vm.tasks.length } : null, flags: sim.gods.map((g) => g.flags ?? {}), checksum: game.doc ? identityOf(game.doc).checksum : '' };
}
