import { describe, expect, it } from 'vitest';
import { M } from '../../src/sim/fixed.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { AIMS } from '../../src/sim/data/tribute.js';
import { aimsOf, atWar, dayTick, fieldYield, needsOf, shortOf, stateOf, surroundings, threatOf, townValues } from '../../src/sim/readings.js';
import { addPlatoon } from '../../src/sim/systems/army.js';
import { moodFactor } from '../../src/sim/systems/people.js';
import { addBuilding, addPerson } from '../../src/sim/town.js';
import { factorOf, manaCap } from '../../src/sim/work/crew.js';
import { homeInfo } from '../../src/sim/systems/people/cache.js';
import { C, flat } from './workHelper.js';
import { field } from '../../scripts/battle.mjs';

/** A closed ring of walls 40 m around the centre. */
function ring(sim, town, r = 40, type = 'wall') {
  const out = [];
  for (let k = -r + 5; k < r; k += 10) for (const [x, z, rot] of [[k, -r, 0], [k, r, 0], [-r, k, 1024], [r, k, 1024]]) out.push(addBuilding(sim, town, type, C + x * M, C + z * M, rot));
  return out;
}

describe('surroundings', () => {
  it('tells exactly what a building then does to the homes', () => {
    for (const type of ['manor', 'hut', 'granary', 'armoury', 'temple', 'meadow', 'cave', 'retirement', 'villa']) {
      const { sim, town } = flat(), home = addBuilding(sim, town, 'house', C + 50 * M, C), at = [C + 50 * M, C + 16 * M];
      addBuilding(sim, town, 'house', C + 140 * M, C + 100 * M);
      sim.step();
      const before = homeInfo(sim, home.id).env, told = surroundings(sim, type, ...at, 0).find((e) => e.id === home.id)?.delta ?? 0;
      addBuilding(sim, town, type, ...at);
      sim.step();
      expect([type, homeInfo(sim, home.id).env - before]).toEqual([type, told]);
      if (type === 'granary' || type === 'cave') expect(told).toBeLessThan(0);
      if (type === 'manor' || type === 'temple') expect(told).toBeGreaterThan(0);
    }
  });
  it('tells what happens to fields and mills', () => {
    const { sim, town } = flat(), f = addBuilding(sim, town, 'field', C + 50 * M, C), farmer = { job: 'farmer', disciple: 1, mood: 60, town: town.id, x: f.x, z: f.z };
    const pace = () => factorOf(sim, farmer, f.x, f.z, 'food'), tell = (type) => surroundings(sim, type, C + 50 * M, C + 20 * M).find((e) => e.id === f.id)?.delta;
    for (const type of ['house', 'granary']) {
      sim.step();
      const before = pace(), delta = tell(type), b = addBuilding(sim, town, type, C + 50 * M, C + 20 * M);
      sim.step();
      expect([type, pace() - before]).toEqual([type, delta]);
      if (type === 'house') { expect(tell('house')).toBeUndefined(); sim.remove(b); sim.cache.buildingsChanged++; }
    }
    expect(tell('pillory')).toBe(100);
    expect(surroundings(sim, 'castle', C, C)).toEqual([]);
  });
});

describe('values of a town', () => {
  it('changes nothing', () => {
    const { sim, town } = flat();
    addBuilding(sim, town, 'house', C + 30 * M, C);
    for (let i = 0; i < 8; i++) addPerson(sim, town, C + 20 * M, C, { sex: i % 2 });
    sim.run(50);
    const h = sim.hash();
    townValues(sim, town); surroundings(sim, 'villa', C, C + 30 * M); aimsOf(sim, 0); fieldYield(sim, C, C); dayTick(sim);
    expect(sim.hash()).toBe(h);
  });
  it('work, mana and births', () => {
    const { sim, town } = flat(), home = addBuilding(sim, town, 'house', C + 30 * M, C), people = [];
    for (let i = 0; i < 4; i++) people.push(addPerson(sim, town, C + 20 * M, C, { sex: i % 2, days: 8, home: home.id }));
    sim.step();
    expect(townValues(sim, town.id)).toEqual({ work: 1000, security: 0, births: 1.1, manaCap: manaCap(sim, 0) });
    // A family founder counts double, unhappy people have no children
    Object.assign(people[0], { job: 'breeder', goal: people[1].id });
    expect(townValues(sim, town).births).toBe(1.6);
    for (const p of people) p.mood = 10;
    expect(townValues(sim, town)).toMatchObject({ work: moodFactor(sim, people[0]), births: 0 });
    expect(townValues(sim, 99999)).toEqual({ work: 0, security: 0, births: 0, manaCap: 0 });
  });
  it('security: ring, gate, damage, soldiers near and on the walls', () => {
    const { sim, town } = flat(), safe = () => townValues(sim, town).security;
    for (let i = 0; i < 40; i++) addPerson(sim, town, C + 20 * M, C);
    expect(safe()).toBe(0);
    const walls = ring(sim, town), closed = safe();
    expect(closed).toBe(40);
    for (const w of walls) w.hp = BUILDINGS.wall.hp / 2;
    expect(safe()).toBe(20);
    for (const w of walls) w.hp = BUILDINGS.wall.hp;
    sim.remove(walls[3]);
    const open = safe();
    expect(open).toBeGreaterThan(0); expect(open).toBeLessThan(closed);
    addBuilding(sim, town, 'gate', walls[3].x, walls[3].z, walls[3].rot);
    expect(safe()).toBe(50);
    const q = addPlatoon(sim, town, 'sword', 10, C, C + 20 * M), guarded = safe();
    expect(guarded).toBeGreaterThan(60);
    Object.assign(q, { order: 'garrison', target: walls[0].id });
    expect(safe()).toBeGreaterThan(guarded);
    expect(safe()).toBeLessThanOrEqual(100);
    sim.move(q, C + 200 * M, C); q.order = '';
    expect(safe()).toBe(50);
  });
  it('aims and fields', () => {
    const { sim } = flat(), all = aimsOf(sim, 0);
    expect(all.map((a) => a.id)).toEqual(Object.keys(AIMS));
    expect(all.find((a) => a.id === 'people150')).toEqual({ id: 'people150', have: 0, need: 150, tribute: 10000, done: false });
    expect(fieldYield(sim, C, C)).toBeGreaterThanOrEqual(700);
    expect(fieldYield(sim, C, C)).toBeLessThanOrEqual(1300);
  });
});

describe('signs of a town', () => {
  it('needs are the average of the people, an empty town needs nothing', () => {
    const { sim, town } = flat();
    expect(needsOf(sim, town)).toEqual({ food: 100, home: 100, rest: 100, care: 100, fun: 100, faith: 100 });
    for (const food of [200, 600]) Object.assign(addPerson(sim, town, C, C + 12 * M, { days: 8 }).needs, { food, fun: 1000 });
    expect(needsOf(sim, town)).toMatchObject({ food: 40, fun: 100 });
  });
  it('tells what is short: food for a day, wood and ore for the building sites; food first', () => {
    const { sim, town } = flat();
    for (let i = 0; i < 4; i++) addPerson(sim, town, C, C + 12 * M, { days: 8 });
    Object.assign(town.stock, { food: 40, wood: 0, ore: 0 });
    expect([shortOf(sim, town), stateOf(sim, town)]).toEqual([{ food: false, wood: false, ore: false }, 'calm']);
    const b = addBuilding(sim, town, 'cottage', C + 40 * M, C, 0);
    b.site = { wood: 0, ore: BUILDINGS.cottage.ore, work: 0 };
    expect([shortOf(sim, town), stateOf(sim, town)]).toEqual([{ food: false, wood: true, ore: false }, 'wood']);
    town.stock.wood = BUILDINGS.cottage.wood; b.site.ore = 0;
    expect(stateOf(sim, town)).toBe('ore');
    town.stock.food = 39;
    expect(stateOf(sim, town)).toBe('food');
  });
  it('threat follows the strangers in arms and what stands against them', () => {
    const { sim, towns: [a, b] } = field();
    const one = () => [threatOf(sim, a), stateOf(sim, a), atWar(sim, 0), atWar(sim, 1)];
    expect(one()[0]).toBe(0);
    addPlatoon(sim, a, 'sword', 30, a.x, a.z + 20 * M);
    expect([one()[0], one()[2]]).toEqual([0, false]);
    addPlatoon(sim, b, 'sword', 10, a.x + 40 * M, a.z);
    expect(one()).toEqual([25, 'attacked', true, false]);
    addPlatoon(sim, b, 'sword', 20, a.x + 50 * M, a.z);
    expect(threatOf(sim, a)).toBe(50);
    sim.sys.army.sieges[a.id] = { god: 1, done: 500000, all: 300, on: 1 };
    expect(threatOf(sim, a)).toBe(85);
    a.god = -1;
    expect(threatOf(sim, a)).toBe(0);
  });
});
