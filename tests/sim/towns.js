// Test helper: a small town on the beach land.

import { Sim } from '../../src/sim/sim.js';
import { M } from '../../src/sim/fixed.js';
import { addTown, addBuilding, addPerson } from '../../src/sim/town.js';

/** @param {{ people?: number, stock?: any, homes?: number, seed?: number, god?: number }} [o] */
export function smallTown({ people = 10, homes = 2, stock = { food: 1000, wood: 4000, ore: 1000 }, seed = 1, god = 0 } = {}) {
  const sim = new Sim({ land: 'beach', seed }), at = sim.def.places.town;
  const town = addTown(sim, { god, x: at.x, z: at.z, stock });
  for (let i = 0; i < homes; i++) addBuilding(sim, town, 'villa', at.x - 20 * M + i * 12 * M, at.z + 16 * M, 2048);
  for (let i = 0; i < people; i++) addPerson(sim, town, at.x + (i % 5) * M, at.z + 9 * M + Math.trunc(i / 5) * M);
  return { sim, town, at };
}
