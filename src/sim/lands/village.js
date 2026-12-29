// Test land: the beach with a small town and a creature, for pictures, browser tests and measurements. Not in the menu.

import { M } from '../fixed.js';
import { addBuilding, addPerson, addTown } from '../town.js';
import { addCreature } from '../systems/creature.js';
import { addHerd } from '../systems/animals.js';
import { landLike } from '../scripting/land.js';
import beach from './beach/index.js';

const HOMES = [[-24, 8, 1024], [-24, -6, 1024], [24, 8, 3072], [24, -6, 3072], [-12, -24, 0], [2, -24, 0]];

export default landLike(beach, {
  id: 'village',
  test: 1,
  look: { style: 'beach', sandAt: [[172, 378, 56], [314, 364, 44]] }, // the dunes, but no sand for a table that is not here
  setup(sim) {
    beach.setup(sim);
    if (sim.count('town')) return;
    const at = beach.places.town, town = addTown(sim, { god: 0, x: at.x, z: at.z, altar: false, stock: { food: 6000, wood: 9000, ore: 4000 } });
    const build = (type, x, z, rot = 0, more = {}) => addBuilding(sim, town, type, at.x + x * M, at.z + z * M, rot, more);
    for (const [x, z, rot] of HOMES) build('villa', x, z, rot);
    for (const x of [-10, 14]) build('field', x, 34, 2048, { w: 20 * M, d: 14 * M, ripe: 700 });
    build('altar', 32, -28);
    addHerd(sim, at.x - 46 * M, at.z + 20 * M, 'sheep', 6);
    addHerd(sim, at.x + 50 * M, at.z + 20 * M, 'deer', 5);
    build('cottage', -42, -20, 1024, { site: { wood: 400, ore: 100, work: 0 } });
    for (let i = 0; i < 30; i++) addPerson(sim, town, at.x + ((i % 6) * 3 - 8) * M, at.z + (9 + Math.trunc(i / 6) * 2) * M, { sex: i % 2 });
    addCreature(sim, { god: 0, species: sim.options.species ?? 'lion', name: 'Balduin', x: at.x + 14 * M, z: at.z + 14 * M, grow: sim.options.grow ?? 200 });
  },
});
