// Test land: a large town with every kind of building, for pictures and measurements. Not in the menu.
// Rows of buildings face each other across streets; options.people picks the style.

import { M } from '../fixed.js';
import { BUILDINGS } from '../data/buildings.js';
import { N, paintRoad } from '../navgrid.js';
import { addBuilding, addPerson, addTown } from '../town.js';
import { addCreature } from '../systems/creature.js';
import { landLike } from '../scripting/land.js';
import beach from './beach/index.js';

const STREET = 7, GAP = 2;
/** Pairs of rows from north to south: the first row looks south, the second north. */
const STREETS = [
  [['siren', 'temple', 'worldtree'], ['manor', 'column', 'altar', 'column', 'manor', 'cottage']],
  [['university', 'lamp', 'tavern', 'fertility', 'baths', 'nursery'], ['house', 'house', 'well', 'villa', 'potteryMarket', 'plantMarket', 'statueMarket', 'villa', 'house']],
  [['highrise', 'highrise', 'meadow', 'nameWell', 'retirement', 'cottage', 'hut', 'hut'], ['villa', 'house', 'pillory', 'prison', 'graveyard', 'hut', 'cave', 'hut']],
  [['granary', 'sawmill', 'storehouse', 'smelter', 'armoury', 'archery'], ['siegeworks', 'pen', 'amphitheatre', 'house', 'villa']],
];

export default landLike(beach, {
  id: 'city',
  test: 1,
  look: { style: 'beach', sandAt: [[172, 378, 56], [314, 364, 44]] }, // the dunes, but no sand for a table that is not here
  setup(sim) {
    beach.setup(sim);
    if (sim.count('town')) return;
    const at = beach.places.town, people = sim.options.people ?? 'lindra', x0 = at.x / M, z0 = at.z / M;
    const town = addTown(sim, { god: 0, people, x: at.x, z: at.z + 6 * M, altar: false, stock: { food: 9000, wood: 9000, ore: 9000 } });
    const deep = (row) => Math.max(...row.map((t) => BUILDINGS[t].d / M)), cells = [];
    const pave = (x, z, w, d) => { for (let j = Math.round(z); j < z + d; j++) for (let i = Math.round(x); i < x + w; i++) cells.push(j * N + i); };
    const row = (types, front, rot) => {
      let x = x0 - (types.reduce((s, t) => s + BUILDINGS[t].w / M + GAP, -GAP)) / 2;
      for (const t of types) {
        const { w, d } = BUILDINGS[t], half = d / M / 2 + 0.5;
        addBuilding(sim, town, t, Math.round((x + w / M / 2) * M), Math.round((front + (rot ? half : -half)) * M), rot, t === 'highrise' ? { storeys: 8, hp: BUILDINGS.highrise.hp * 8 } : {});
        x += w / M + GAP;
      }
    };
    // Two streets north of the centre, two south of it
    let z = z0 - 12;
    for (const [a, b] of STREETS.slice(0, 2).reverse()) { const s = z - deep(b) - STREET; pave(x0 - 48, s + 2, 96, 3); row(b, s + STREET, 2048); row(a, s, 0); z = s - deep(a) - 3; }
    z = z0 + 24;
    for (const [a, b] of STREETS.slice(2)) { const s = z + deep(a); pave(x0 - 48, s + 2, 96, 3); row(a, s, 0); row(b, s + STREET, 2048); z = s + STREET + deep(b) + 3; }
    pave(x0 - 2, z0 - 12, 3, 12); pave(x0 - 2, z0 + 13, 3, 11);
    paintRoad(sim, cells, 1);
    for (let i = 0; i < 120; i++) addPerson(sim, town, at.x + ((i % 24) * 3 - 36) * M, at.z + (14 + Math.trunc(i / 24) * 2) * M, { sex: i % 2 });
    addCreature(sim, { god: 0, species: sim.options.species ?? 'lion', name: 'Balduin', x: at.x + 20 * M, z: at.z + 16 * M, grow: sim.options.grow ?? 500 });
  },
});
