// Land 1 played through with commands only, in a good and in an evil way.
import { describe, expect, it } from 'vitest';
import { M } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { addPerson } from '../../src/sim/town.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { DICTS } from '../../src/i18n/index.js';
import { playLand1 } from '../../scripts/play/land1.js';
import { replay } from '../../scripts/play/player.js';

const MINUTE = 600;

describe('land 1', () => {
  it.each([['good', false, 1], ['good', false, 2], ['evil', true, 1], ['evil', true, 2]])('can be won: %s (evil %s, seed %i)', (_, evil, seed) => {
    let save = null;
    const p = playLand1({ evil, seed, limit: 29 * MINUTE, onStep: (sim) => { if (sim.tick === 5 * MINUTE) save = JSON.parse(JSON.stringify(saveGame(sim))); } });
    expect(resultOf(p.sim)).toBe('won');
    // 13 to 14 minutes since new homes fill at once (housing.js, rearrange); a short first land is wanted
    expect(p.sim.tick).toBeGreaterThan(12 * MINUTE);
    expect(p.rejects).toEqual({});
    const ways = Object.fromEntries(p.done.map(([, id, way]) => [id, way]));
    expect(ways).toMatchObject(evil ? { q3: 'b' } /* the other two are favours */ : { q1: 'g', q2: 'g', q3: 'g' });
    for (const id of ['t1', 't2', 't3', 't4', 't5', 't6', 'goal']) expect(ways).toHaveProperty(id);
    for (const line of p.says) expect(DICTS.de).toHaveProperty([line]);
    // Loaded in the middle and with the same commands it ends the same way
    const again = loadGame(save);
    replay(again, p.log, p.sim.tick);
    expect(again.hash()).toBe(p.sim.hash());
  });
  it('the full storehouse wins the land as well', () => {
    const sim = new Sim({ land: 'beach', seed: 1, options: { story: 1 } }), town = [...sim.all('town')][0];
    sim.run(20);
    for (let i = 0; i < 10; i++) addPerson(sim, town, town.x + i * 1000, town.z + 12 * M, { sex: i % 2 });
    Object.assign(town.stock, { food: 1500, wood: 4000 });
    sim.run(20);
    expect(resultOf(sim)).toBe('');
    // Nobody sails before the table stands in the square and everybody has been called home
    const table = [...sim.all('relic')].find((r) => r.relic === 'table');
    sim.gods[0].mana = 8000;
    sim.run(20);
    expect(resultOf(sim)).toBe('');
    sim.move(table, town.x, town.z + 14 * M);
    sim.run(240);
    expect(resultOf(sim)).toBe('');
    Object.assign(town.stock, { food: 1500, wood: 4000 });
    sim.run(420);
    expect(resultOf(sim)).toBe('won');
  });
});
