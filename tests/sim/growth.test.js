// Acceptance of stage 2: a town left alone lives and grows.
import { describe, expect, it } from 'vitest';
import { DAY, M } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { addBuilding, addPerson, addTown, peopleOf } from '../../src/sim/town.js';

describe('a town left alone', () => {
  it.each([1, 2, 3])('grows within five days from 20 to at least 35 people, nobody starves (seed %i)', (seed) => {
    const sim = new Sim({ land: 'beach', seed }), at = sim.def.places.town;
    const town = addTown(sim, { god: 0, x: at.x, z: at.z, altar: false, stock: { food: 1500, wood: 2000, ore: 300 } });
    const build = (type, x, z, rot = 0, more = {}) => addBuilding(sim, town, type, at.x + x * M, at.z + z * M, rot, more);
    for (const [x, z, rot] of [[-24, 8, 1024], [-24, -6, 1024], [24, 8, 3072], [24, -6, 3072], [-12, -24, 0], [2, -24, 0]]) build('villa', x, z, rot);
    for (const x of [-10, 14]) build('field', x, 34, 2048, { w: 20 * M, d: 14 * M });
    build('altar', 30, -26);
    for (let i = 0; i < 20; i++) addPerson(sim, town, at.x + (i % 5) * M, at.z + (10 + Math.trunc(i / 5)) * M, { sex: i % 2 });
    let died = 0, least = 100;
    for (let i = 0; i < 5 * DAY; i++) { sim.step(); died += sim.events.filter((e) => e.type === 'died').length; least = Math.min(least, town.mood); }
    expect(died).toBe(0);
    expect([...peopleOf(sim, town.id)].length).toBeGreaterThanOrEqual(35);
    // Everybody starts without a home, so the first hours are the low point
    expect(least).toBeGreaterThanOrEqual(40);
  });
});
