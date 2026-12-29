// Volcanic land (rule R9): ash rain on the fields, vents, lava on fixed courses.
import { describe, expect, it } from 'vitest';
import { ASH } from '../../src/sim/data/ash.js';
import { M } from '../../src/sim/fixed.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { ashOf, calm, enrich, lava, lavaOf, quake, sooty, ventsOf } from '../../src/sim/systems/ash.js';
import { plantRock } from '../../src/sim/systems/flora.js';
import { cast } from '../../src/sim/systems/miracles.js';
import { fertility } from '../../src/sim/work/fields.js';
import { addBuilding, addPerson, addTown } from '../../src/sim/town.js';
import { addPlayer } from '../../src/sim/lands/parts.js';

/** The black island without its story, with one own town */
function black(fields = 0) {
  const sim = new Sim({ land: 'black', seed: 3 }), at = sim.def.places.town;
  if (!sim.gods.length) addPlayer(sim);
  const town = addTown(sim, { god: 0, x: at.x, z: at.z, stock: { food: 1000, wood: 0, ore: 0 } }), list = [];
  for (let i = 0; i < fields; i++) list.push(addBuilding(sim, town, 'field', at.x + (i * 26 - 13) * M, at.z + 30 * M, 0, { w: 20 * M, d: 14 * M, ripe: 100 }));
  return { sim, town, fields: list };
}
/** Runs and collects the events of some kinds. */
function run(sim, ticks, ...types) { const out = []; for (let i = 0; i < ticks; i++) { sim.step(); for (const e of sim.events) if (types.includes(e.type)) out.push(e); } return out; }

describe('ash rain', () => {
  it('comes and goes by itself, a long one is told once', () => {
    const { sim } = black(), seen = run(sim, 20000, 'ashFall', 'ashLong', 'ashEnd').map((e) => e.type);
    expect(seen.filter((t) => t === 'ashFall').length).toBeGreaterThanOrEqual(4);
    expect(seen.slice(0, 3)).toEqual(['ashFall', 'ashLong', 'ashEnd']);
  });
  it('fields ripen half as fast, washed ones as ever', () => {
    const { sim, fields: [a, b] } = black(2);
    run(sim, ASH.rain.first + 5, 'x');
    expect(ashOf(sim).falls).toBe(1);
    sim.sys.ash.clean[b.id] = sim.tick + 500;
    expect([sooty(sim, a), sooty(sim, b)]).toEqual([true, false]);
    const from = [a.ripe, b.ripe];
    for (let i = 0; i < 100; i++) { a.ripe += 3; b.ripe += 3; sim.step(); }
    expect(a.ripe - from[0]).toBeGreaterThan(140); expect(a.ripe - from[0]).toBeLessThan(160);
    expect(b.ripe - from[1]).toBeGreaterThanOrEqual(300);
  });
  it('the rain miracle washes a field clean for three minutes', () => {
    const { sim, fields: [a, b] } = black(2);
    run(sim, ASH.rain.first + 5, 'x');
    cast(sim, 0, 'water', { x: a.x - 8 * M, z: a.z, mode: 'pour' });
    const [e] = run(sim, 60, 'washed');
    expect(e.id).toBe(a.id);
    expect(e.until - sim.tick).toBeGreaterThan(ASH.wash - 100);
    expect(sooty(sim, a)).toBe(false);
    expect(sooty(sim, b)).toBe(true);
  });
  it('better ground reaches every own field once', () => {
    const { sim, fields: [a] } = black(1), was = fertility(sim, a.x, a.z);
    enrich(sim, 250);
    run(sim, 400, 'x');
    expect(a.fert).toBe(Math.trunc(was * 1.25));
  });
});

describe('vents and lava', () => {
  it('steam scalds, a rock shuts the vent', () => {
    const { sim, town } = black(), n = ventsOf(sim).findIndex((v) => !v.shut), v = sim.def.volcano.vents[0], p = addPerson(sim, town, v.x + M, v.z), hp = p.hp;
    expect(n).toBe(0);
    for (let i = 0; i < 40; i++) { sim.move(p, v.x + M, v.z); sim.step(); }
    expect(p.hp).toBeLessThan(hp);
    plantRock(sim, v.x, v.z, { size: 900 });
    expect(run(sim, 20, 'vent').find((e) => e.n === 0)).toMatchObject({ shut: 1 });
    expect(ventsOf(sim)[0].shut).toBe(1);
  });
  it('lava follows its course, harms what stands there and leaves the own centre alone', () => {
    const { sim, town } = black(), [x, z] = sim.def.volcano.lanes.east[1], p = addPerson(sim, town, x, z);
    const house = addBuilding(sim, town, 'villa', x + 4 * M, z + 8 * M), centre = [...sim.all('building')].find((b) => b.type === 'centre') ?? addBuilding(sim, town, 'centre', x - 10 * M, z - 12 * M);
    expect(lava(sim, 'east')).toBe(true);
    expect(run(sim, 5, 'lava')).toHaveLength(1);
    expect(lavaOf(sim)[0].reach).toBeLessThan(100);
    const hp = [house.hp, centre.hp];
    for (let i = 0; i < 400; i++) { if (sim.get(p.id)) sim.move(p, x, z); sim.step(); }
    expect(sim.get(p.id)?.hp ?? 0).toBeLessThanOrEqual(0);
    expect(house.hp).toBeLessThan(hp[0]);
    expect(centre.hp).toBe(hp[1]);
    expect(run(sim, 700, 'lavaEnd')).toHaveLength(1);
    expect(lavaOf(sim)).toEqual([]);
  });
  it('water cools it sooner, plugged vents keep it away', () => {
    const { sim } = black(), end = (cool) => {
      lava(sim, 'west');
      const from = sim.tick;
      if (cool) { run(sim, 100, 'x'); const [x, z] = sim.def.volcano.lanes.west[0]; cast(sim, 0, 'water', { x, z, mode: 'pour' }); }
      while (lavaOf(sim).length || sim.tick < from + 5) sim.step();
      return sim.tick - from;
    };
    const plain = end(false);
    expect(end(true)).toBeLessThan(plain * 0.8);
    calm(sim, 3000);
    expect(lava(sim, 'west')).toBe(false);
  });
  it('no course comes near the own town or the village', () => {
    const { sim } = black(), { lanes } = sim.def.volcano, { town, cold } = sim.def.places;
    for (const line of Object.values(lanes)) for (const [x, z] of line) for (const p of [town, cold]) expect(Math.hypot(x - p.x, z - p.z)).toBeGreaterThan(65 * M);
  });
  it('saved in the middle of ash and lava it goes on in the same way', () => {
    const { sim } = black(2);
    run(sim, ASH.rain.first + 20, 'x');
    lava(sim, 'north'); quake(sim, 3);
    run(sim, 50, 'x');
    const again = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
    run(sim, 1500, 'x'); run(again, 1500, 'x');
    expect(again.hash()).toBe(sim.hash());
  });
  it('lands without a volcano know nothing of it', () => {
    const sim = new Sim({ land: 'beach', seed: 1 });
    expect(lava(sim, 'east')).toBe(false);
    enrich(sim, 100); calm(sim, 10); quake(sim);
    expect(run(sim, 50, 'ashFall', 'quake')).toEqual([]);
    expect(ventsOf(sim)).toEqual([]);
  });
});
