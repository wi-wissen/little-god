// The six miracles and the four wonders together: where one meets the other.

import { describe, expect, it } from 'vitest';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { MIRACLE_KEYS } from '../../src/sim/data/miracles.js';
import { PRICES } from '../../src/sim/data/tribute.js';
import { CHARGE, WONDERS } from '../../src/sim/data/wonders.js';
import { M } from '../../src/sim/fixed.js';
import { addGod } from '../../src/sim/gods.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { addPlatoon, menOf } from '../../src/sim/systems/army.js';
import { fireOn, kindle } from '../../src/sim/systems/fire.js';
import { inInfluence } from '../../src/sim/systems/influence.js';
import { cast } from '../../src/sim/systems/miracles.js';
import { addBuilding, addTown } from '../../src/sim/town.js';
import { smallTown } from './towns.js';

/** A town with a charged wonder, a foe, and free ground (nobody's) far to the north. */
function world(type) {
  const w = smallTown(), { sim, at } = w;
  addGod(sim);
  w.b = addBuilding(sim, w.town, type, at.x - 44 * M, at.z + 4 * M, 0, { charge: CHARGE.need });
  w.foe = addTown(sim, { god: 1, name: 'foe', x: at.x + 90 * M, z: at.z, altar: false, stock: { food: 5000 } });
  w.x = at.x + 6 * M; w.z = at.z - 30 * M; w.free = at.z - 110 * M;
  w.go = (n) => { const all = []; for (let i = 0; i < n; i++) { sim.step(); all.push(...sim.events); } return all; };
  w.fire = (more = {}) => { sim.command({ type: 'wonder', god: 0, target: w.b.id, x: w.x, z: w.z, dir: 1024, ...more }); return w.go(1); };
  sim.gods[0].mana = 60000; sim.gods[0].unlocked.push('overgrowth');
  sim.step();
  return w;
}
const throwAt = (w, god, x, z) => { cast(w.sim, god, 'overgrowth', { x, z, y: w.sim.terrain.heightAt(x, z), mode: 'throw', vx: 0, vy: -1000, vz: 0 }); return w.go(10); };

it('there are exactly six miracles and four wonders, and nothing retired is for sale', () => {
  expect([...MIRACLE_KEYS].sort()).toEqual(['fire', 'heal', 'lightning', 'overgrowth', 'shield', 'water']);
  expect(Object.keys(WONDERS).sort()).toEqual(['earthquake', 'hailstorm', 'siren', 'worldtree']);
  expect(Object.keys(BUILDINGS).filter((k) => BUILDINGS[k].wonder).sort()).toEqual(['earthquake', 'hailstorm', 'siren', 'worldtree']);
  for (const old of ['meteor', 'hurricane', 'volcano']) expect(PRICES).not.toHaveProperty(old);
});

describe('Overgrowth around the World Tree', () => {
  it('can be poured on free ground, and the own troops there can be cut loose', () => {
    const w = world('worldtree'), { sim, x, free: z } = w;
    const q = addPlatoon(sim, w.town, 'sword', 8, x + 12 * M, z);
    const pour = { type: 'miracle', god: 0, mode: 'pour', x: x + 20 * M, z };
    sim.gods[0].hand.miracle = 'overgrowth';
    expect(inInfluence(sim, 0, x, z)).toBe(false);
    expect(sim.check(pour)).toBe('err.influence');
    w.fire({ z }); w.go(100);
    const tree = sim.list('wonder')[0], hp = tree.hp;
    expect(sim.check(pour)).toBeNull();
    const at = menOf(sim, q)[0];
    throwAt(w, 1, at.x, at.z);
    const man = menOf(sim, q).find((p) => p.vines);
    expect(man).toBeTruthy();
    // The tree itself cannot be bound
    expect([tree.vines, tree.hp]).toEqual([undefined, hp]);
    const cut = { type: 'cutVines', target: man.id };
    expect(sim.check({ ...cut, god: 1 })).toBeTruthy();
    expect(sim.check({ ...cut, god: 0 })).toBeNull();
    sim.command({ ...cut, god: 0 }); w.go(1);
    expect(man.vines).toBeUndefined();
  });
  it('a field in vines still ripens under the tree and is free again afterwards', () => {
    const w = world('worldtree'), { sim, x, z } = w;
    w.fire(); w.go(99);
    const field = addBuilding(sim, w.town, 'field', x + 14 * M, z, 0, { ripe: 20 });
    throwAt(w, 1, field.x + field.w / 2 + 11 * M, field.z); // the rim: a direct hit would tear the field up
    expect(field.vines).toBeTruthy();
    w.go(30);
    expect(field.ripe).toBeGreaterThan(20);
    w.go(180);
    expect(field.vines).toBeUndefined();
  });
});

describe('the hailstorm among miracles', () => {
  it('puts out a burning house, passes over vines without cutting them, and a shield holds', () => {
    const w = world('hailstorm'), { sim, x, z } = w;
    w.fire(); w.go(85);
    const house = addBuilding(sim, w.foe, 'villa', x, z, 0), full = house.hp;
    throwAt(w, 0, x, z + house.d / 2 + 11 * M); // the rim: a direct hit would bring the villa down
    kindle(sim, house);
    const vines = house.vines;
    expect(vines).toBeTruthy();
    w.go(10);
    expect(fireOn(sim, house.id)).toBeFalsy();
    expect(house.hp).toBeLessThan(full);
    expect(house.vines).toBe(vines);
    const s = world('hailstorm'), under = addBuilding(s.sim, s.town, 'villa', s.x + 10 * M, s.z, 0), whole = under.hp;
    s.fire(); s.go(95);
    Object.assign(s.sim.gods[0].hand, { x: under.x, z: under.z });
    const dome = cast(s.sim, 0, 'shield', { mode: 'pour', x: under.x, z: under.z });
    s.go(25);
    expect(under.hp).toBe(whole);
    expect(dome.hp).toBeLessThan(2000);
  });
  it('the water and fire miracles still work under the cloud', () => {
    const w = world('hailstorm'), { sim, x, z } = w;
    w.fire(); w.go(99);
    for (const [key, at] of [['fire', x + 6 * M], ['water', x + 4 * M]]) cast(sim, 0, key, { x: at, z, y: sim.terrain.heightAt(at, z), mode: 'throw', vx: 0, vy: -200, vz: 0 });
    const n = w.go(450);
    expect(n.filter((e) => e.type === 'hail')).toHaveLength(40);
    expect(sim.count('wonder')).toBe(0);
    expect(sim.count('fire')).toBe(0);
  });
});

it('an old game with every retired miracle and wonder loads and goes on', () => {
  const w = world('siren'), { sim, x, z } = w;
  const data = JSON.parse(JSON.stringify(saveGame(sim))); data.version = 1;
  const s = data.state;
  s.entities.find((e) => e.id === w.b.id).type = 'hurricane';
  s.gods[0].unlocked = ['meteor', 'siren', 'earthquake', 'hurricane', 'volcano'];
  s.gods[0].hand.miracle = 'meteor';
  s.queue.push({ type: 'unlock', god: 1, item: 'meteor' }, { type: 'unlock', god: 1, item: 'volcano' });
  for (const type of ['volcano', 'hurricane']) s.entities.push({ kind: 'wonder', id: s.nextId++, type, x, z, from: 0, until: 300, rot: 0, dir: 1024, god: 0 });
  const next = loadGame(data), again = loadGame(data);
  expect(next.gods[0].unlocked).toEqual(['overgrowth', 'siren', 'earthquake', 'hailstorm', 'worldtree']);
  expect(next.queue.slice(-2).map((c) => c.item)).toEqual(['overgrowth', 'worldtree']);
  expect(next.get(w.b.id).type).toBe('hailstorm');
  next.run(400); again.run(400);
  expect(next.hash()).toBe(again.hash());
  expect(JSON.stringify(saveGame(next).state)).not.toMatch(/"(meteor|hurricane|volcano)"/);
});

it('all of it at once runs the same twice, and also across a saved game', () => {
  const play = (stop) => {
    const w = world('hailstorm');
    let { sim } = w;
    const { x, z } = w, tree = addBuilding(sim, w.town, 'worldtree', w.at.x - 44 * M, w.at.z + 50 * M, 0, { charge: CHARGE.need });
    addPlatoon(sim, w.town, 'sword', 10, x, z); addPlatoon(sim, w.foe, 'bow', 10, x + 25 * M, z);
    sim.command({ type: 'wonder', god: 0, target: tree.id, x, z, dir: 0 });
    sim.command({ type: 'wonder', god: 0, target: w.b.id, x, z, dir: 1024 });
    for (let i = 0; i < 500; i++) {
      if (i % 60 === 30) cast(sim, i % 120 === 30 ? 1 : 0, 'overgrowth', { x: x + (i % 7) * M, z, y: sim.terrain.heightAt(x, z), mode: i % 180 === 30 ? 'pour' : 'throw', vx: 0, vy: -1000, vz: 0 });
      if (i === stop) sim = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
      sim.step();
    }
    return sim.hash();
  };
  const once = play(-1);
  expect(play(-1)).toBe(once);
  expect(play(217)).toBe(once);
});
