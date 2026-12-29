// Test land: the village with everything for war, for pictures and browser tests of the army, duels and great miracles.
// Not in the menu.

import { M } from '../fixed.js';
import { addGod } from '../gods.js';
import { addBuilding, addPerson, addTown } from '../town.js';
import { addPlatoon } from '../systems/army.js';
import { addCreature } from '../systems/creature.js';
import { addRelic } from '../systems/relics.js';
import { CHARGE } from '../data/wonders.js';
import { landLike } from '../scripting/land.js';
import village from './village.js';

export default landLike(village, {
  id: 'arena',
  setup(sim) {
    village.setup(sim);
    const at = village.places.town, own = [...sim.all('town')][0], X = (n) => at.x + n * M, Z = (n) => at.z + n * M;
    const build = (town, type, x, z, rot = 0, more = {}) => addBuilding(sim, town, type, X(x), Z(z), rot, more);
    sim.gods[0].mana = 6000; sim.gods[0].tribute = 90000;
    Object.assign(own.stock, { food: 9000, wood: 15000, ore: 15000 });
    build(own, 'armoury', 52, 4, 3072); build(own, 'archery', 52, 24, 3072); build(own, 'siegeworks', 56, 46, 3072);
    build(own, 'siren', -52, 28, 1024, { charge: CHARGE.need }); build(own, 'worldtree', -56, 0, 1024, { charge: CHARGE.need >> 1 });
    addPlatoon(sim, own, 'sword', 20, X(-30), Z(44), { level: 3 });
    addPlatoon(sim, own, 'bow', 15, X(-44), Z(50), { level: 7 });
    addPlatoon(sim, own, 'catapult', 10, X(34), Z(48));
    addGod(sim, { people: 'fjell' });
    const foe = addTown(sim, { god: 1, x: X(0), z: Z(80), altar: false, stock: { food: 5000, wood: 3000, ore: 3000 } });
    for (const x of [-14, 14]) build(foe, 'house', x, 80, 1024);
    for (let i = 0; i < 12; i++) addPerson(sim, foe, X((i % 6) * 2 - 5), Z(90));
    addPlatoon(sim, foe, 'sword', 12, X(0), Z(68), { rot: 2048 });
    addCreature(sim, { god: 1, species: 'cow', name: 'Hedda', x: X(30), z: Z(78), grow: 260 });
    addRelic(sim, 'table', X(6), Z(20)); addRelic(sim, 'bench', X(12), Z(20));
  },
});
