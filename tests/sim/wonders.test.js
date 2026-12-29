import { describe, it, expect } from 'vitest';
import { M, dist } from '../../src/sim/fixed.js';
import { addGod } from '../../src/sim/gods.js';
import { addTown, addBuilding, addPerson } from '../../src/sim/town.js';
import { saveGame, loadGame } from '../../src/sim/serialize.js';
import { CHARGE, WONDERS } from '../../src/sim/data/wonders.js';
import { DEEDS } from '../../src/sim/data/alignment.js';
import { plantTree } from '../../src/sim/systems/flora.js';
import { addCreature } from '../../src/sim/systems/creature.js';
import { addNamed } from '../../src/sim/systems/people.js';
import { cast } from '../../src/sim/systems/miracles.js';
import { impressOf } from '../../src/sim/systems/impress.js';
import wonders, { wonderError, wondersOf } from '../../src/sim/systems/wonders.js';
import { addPlatoon, menOf } from '../../src/sim/systems/army.js';
import { setStance } from '../../src/sim/relations.js';
import { makeDisciple } from '../../src/sim/work.js';
import { smallTown } from './towns.js';
import { cpu } from './cpu.js';


const ALL = ['siren', 'earthquake', 'hurricane', 'volcano'];
/** Own town with a charged wonder; everything happens on the free ground north of it. */
function world(type, { people = 0 } = {}) {
  const w = smallTown({ people }), { sim, at } = w;
  addGod(sim);
  w.b = addBuilding(sim, w.town, type, at.x - 44 * M, at.z + 4 * M, 0, { charge: CHARGE.need });
  w.foe = addTown(sim, { god: 1, name: 'foe', x: at.x + 90 * M, z: at.z, altar: false, stock: { food: 5000 } });
  w.x = at.x + 6 * M; w.z = at.z - 30 * M;
  w.go = (n) => { const all = []; for (let i = 0; i < n; i++) { sim.step(); all.push(...sim.events); } return all; };
  w.fire = (more = {}) => { sim.command({ type: 'wonder', god: 0, target: w.b.id, x: w.x, z: w.z, dir: 1024, ...more }); return w.go(1); };
  sim.step();
  return w;
}
const of = (events, type) => events.filter((e) => e.type === type);

describe('charging', () => {
  it('worshippers fill it, pillories help; a full one gives mana again', () => {
    const run = (pillories, altar = false) => {
      const w = world('siren', { people: 12 }), { sim, b } = w;
      b.charge = 0;
      for (let i = 0; i < pillories; i++) addBuilding(sim, w.town, 'pillory', b.x - 22 * M, b.z - 6 * M + i * 4 * M, 0);
      if (altar) addBuilding(sim, w.town, 'altar', b.x, b.z - 30 * M, 0);
      const crowd = [...sim.all('person')].slice(0, 10);
      for (const [i, p] of crowd.entries()) { sim.move(p, b.x - 4 * M + i * 800, b.z + 18 * M); p.born = sim.tick - 30000; expect(makeDisciple(sim, p, p.x, p.z)).toBe('worshipper'); }
      w.go(900);
      return w;
    };
    const a = run(0), c = run(3);
    expect(a.b.charge).toBeGreaterThan(10 * 60 * CHARGE.flow * 0.6);
    expect(c.b.charge).toBeGreaterThan(a.b.charge * 1.15);
    // So does an altar near by
    expect(run(0, true).b.charge).toBeGreaterThan(a.b.charge * 1.15);
    expect(wondersOf(a.sim, 0)).toMatchObject([{ building: a.b.id, type: 'siren', need: 60000, ready: false }]);
    a.b.charge = CHARGE.need - 1;
    const mana = a.sim.gods[0].mana, all = a.go(400);
    expect(of(all, 'charged').length).toBe(1);
    expect(a.b.charge).toBe(CHARGE.need);
    expect(a.sim.gods[0].mana).toBeGreaterThan(mana + 50);
    expect(wondersOf(a.sim, 0)[0].ready).toBe(true);
  });
  it('the first finished wonder earns tribute once', () => {
    const w = world('siren'), all = w.go(30);
    expect(of(all, 'tribute').filter((e) => e.reason === 'wonder')).toMatchObject([{ god: 0, amount: 100000 }]);
  });
});

describe('letting it loose', () => {
  it('needs an own, charged wonder and a place that is neither water nor foreign', () => {
    const w = world('volcano'), { sim } = w, c = (more) => sim.check({ type: 'wonder', god: 0, target: w.b.id, x: w.x, z: w.z, dir: 0, ...more });
    expect(c({})).toBe(null);
    expect(c({ god: 1 })).toBe('err.wonder.target');
    expect(c({ x: w.foe.x, z: w.foe.z })).toBe('err.wonder.foe');
    expect(c({ x: 142 * M, z: 246 * M })).toBe('err.wonder.water');
    expect(c({ x: undefined })).toBe('err.number');
    expect(c({ x: 250 * M, z: 130 * M })).toBe(null); // nobody's land
    expect(wonderError(sim, 1, w.at.x, w.at.z)).toBe('err.wonder.foe');
    w.b.charge--;
    expect(c({})).toBe('err.wonder.charge');
  });
  it('warns those who are hit ten seconds before and uses up the charge', () => {
    const w = world('earthquake'), { sim } = w;
    addPerson(sim, w.foe, w.x + 9 * M, w.z);
    const e = w.fire();
    expect(of(e, 'warning')).toMatchObject([{ god: 1, by: 0, wonder: 'earthquake', in: 100 }]);
    expect(of(e, 'wonder').length).toBe(1);
    expect(w.b.charge).toBeUndefined();
    expect(of(w.go(99), 'wonderBegins').length).toBe(0);
    expect(of(w.go(1), 'wonderBegins').length).toBe(1);
  });
});

describe('siren', () => {
  it('turns foreign soldiers within 40 m into inhabitants, a good deed', () => {
    const w = world('siren'), { sim } = w;
    setStance(sim, 0, 1, 'truce'); // nobody fights before the song begins
    const flag = addPlatoon(sim, w.foe, 'sword', 20, w.x, w.z), away = addPlatoon(sim, w.foe, 'sword', 1, w.foe.x - 8 * M, w.foe.z), own = addPlatoon(sim, w.town, 'bow', 1, w.x, w.z + 12 * M);
    const men = menOf(sim, flag), [far] = menOf(sim, away), [mine] = menOf(sim, own), farmer = addPerson(sim, w.foe, w.x, w.z + 3 * M);
    const all = w.fire();
    for (let i = 0; i < 320; i++) all.push(...w.go(1));
    expect(men.every((p) => p.town === w.town.id && p.platoon === undefined && p.job !== 'soldier')).toBe(true);
    expect(men.every((p) => p.maxHp === undefined && p.hp <= 100)).toBe(true);
    expect(sim.get(flag.id)).toBeUndefined(); // a flag without men is gone
    expect(far.town).toBe(w.foe.id);
    expect(far.platoon).toBe(away.id);
    expect(mine.platoon).toBe(own.id);
    // A neighbour follows the song as well
    expect(farmer.town).toBe(w.town.id);
    expect(of(all, 'converted').length).toBe(21);
    expect(of(all, 'deed').filter((e) => e.key === 'siren').reduce((s, e) => s + e.n, 0)).toBe(21);
    expect(DEEDS.siren).toBeGreaterThan(0);
    expect(sim.count('wonder')).toBe(0);
  });
});

describe('siren and townspeople', () => {
  it('one a second goes over, never a figure of the story, and an emptied village counts as won', () => {
    const w = world('siren'), { sim } = w, village = addTown(sim, { god: -1, name: 'v', x: w.x, z: w.z, altar: false });
    village.village = 1; village.threshold = 90000;
    const folk = Array.from({ length: 6 }, (_, i) => addPerson(sim, village, w.x + (i - 3) * M, w.z + 9 * M)), oda = addNamed(sim, village.id, 'oda', { x: w.x, z: w.z + 11 * M });
    sim.run(20);
    const all = w.fire();
    for (let i = 0; i < 320; i++) all.push(...w.go(1));
    expect(folk.every((p) => p.town === w.town.id)).toBe(true);
    expect(oda.town).not.toBe(w.town.id);
    expect(of(all, 'townEmpty')).toMatchObject([{ town: village.id, god: 0 }]);
  });
});

describe('earthquake', () => {
  it('swallows what stands on 80 m, leaves the rest, and the hollow can be walked through', () => {
    const w = world('earthquake'), { sim, x, z } = w, was = sim.terrain.heightAt(x, z);
    const on = addBuilding(sim, w.foe, 'villa', x + 25 * M, z, 0), off = addBuilding(sim, w.foe, 'villa', x + 25 * M, z - 20 * M, 0), tree = plantTree(sim, x - 30 * M, z), far = plantTree(sim, x - 30 * M, z - 14 * M);
    const ground = sim.terrain.heightAt(off.x, off.z), c = addCreature(sim, { x: x - 4 * M, z: z + 1 * M });
    w.fire(); w.go(99);
    // Held in place until it opens
    const p = addPerson(sim, w.foe, x + 8 * M, z);
    const all = w.go(45);
    sim.move(p, x + 8 * M, z);
    all.push(...w.go(60));
    const gone = of(all, 'swallowed');
    expect(gone.map((e) => e.id)).toEqual(expect.arrayContaining([on.id, tree.id]));
    expect(sim.get(off.id)?.hp).toBe(406);
    expect(sim.get(far.id)).toBe(far);
    expect(sim.get(c.id)).toBe(c);
    expect(sim.terrain.heightAt(x, z)).toBeLessThan(was - 2500);
    expect(sim.terrain.heightAt(off.x, off.z)).toBe(ground);
    all.push(...w.go(300));
    expect(of(all, 'wonderEnd').length).toBe(1);
    const now = sim.terrain.heightAt(x, z);
    expect(now).toBeLessThan(was - 600); expect(now).toBeGreaterThan(was - 1700);
    expect(sim.terrain.slopeAt(x, z + 4 * M)).toBeLessThan(700);
    expect(sim.gods[0].alignment).toBeLessThanOrEqual(0);
  });
  it('takes people with it and never the centre of a town', () => {
    const w = world('earthquake', { people: 3 }), { sim } = w, centre = [...sim.all('building')].find((b) => b.type === 'centre' && b.town === w.town.id), home = [...sim.all('building')].find((b) => b.type === 'villa');
    // Along the row of the first villa; somebody sleeps inside. Another quake runs through the centre
    w.fire({ x: home.x, z: home.z, dir: 0 }); w.go(99);
    const p = addPerson(sim, w.town, home.x, home.z + 6 * M);
    Object.assign(p, { home: home.id, act: 'sleep', step: 1, door: [p.x, p.z] }); p.needs.rest = 0;
    const all = w.go(60);
    expect(of(all, 'swallowed').map((e) => e.id)).toEqual(expect.arrayContaining([home.id, p.id]));
    expect(of(all, 'died').find((e) => e.id === p.id)).toMatchObject({ cause: 'earthquake', by: 0 });
    expect(of(all, 'deed').some((e) => e.key === 'killed')).toBe(true);
    w.b.charge = CHARGE.need;
    w.fire({ x: centre.x, z: centre.z, dir: 0 }); w.go(200);
    expect(sim.get(centre.id)).toBe(centre);
    expect(centre.hp).toBeLessThan(4000);
  });
});

describe('hurricane', () => {
  it('wanders for 40 s, throws things up and shakes houses', () => {
    const w = world('hurricane'), { sim, x, z } = w, house = addBuilding(sim, w.foe, 'altar', x + 14 * M, z, 0), men = Array.from({ length: 8 }, (_, i) => addPerson(sim, w.foe, x + i * M, z));
    for (let i = 0; i < 20; i++) plantTree(sim, x - 10 * M + i * 4 * M, z + 5 * M, { size: 600 });
    const c = addCreature(sim, { x: x + 3 * M, z, species: 'cow' });
    w.fire(); w.go(99);
    for (const [i, p] of men.entries()) sim.move(p, x + i * M, z);
    const m = [...sim.all('wonder')][0], all = [];
    let high = 0, most = 0;
    for (let i = 0; i < 402; i++) { all.push(...w.go(1)); most = Math.max(most, Object.keys(sim.sys.physics.bodies).length); for (const e of [...men, ...sim.all('tree')]) if (e.y !== undefined) high = Math.max(high, e.y - sim.terrain.heightAt(e.x, e.z)); }
    expect(high).toBeGreaterThan(5 * M);
    expect(most).toBeLessThanOrEqual(WONDERS.hurricane.flying);
    expect(dist(m.x, m.z, x, z)).toBeGreaterThan(20 * M);
    expect(house.hp).toBeLessThan(1300);
    expect(men.some((p) => p.hp < 100)).toBe(true);
    // It runs away or is hurt
    expect(dist(c.x, c.z, x, z) > 15 * M || of(all, 'creatureHurt').some((e) => e.id === c.id)).toBe(true);
    expect(of(all, 'wonderEnd').length).toBe(1);
    expect(of(all, 'deed').some((e) => e.key === 'treeUprooted')).toBe(true);
  });
});

describe('volcano', () => {
  it('grows a hill, rains lava for 90 s and leaves rocks with ore', () => {
    const w = world('volcano'), { sim, x, z } = w, was = sim.terrain.heightAt(x, z), rocks = sim.count('rock'), house = addBuilding(sim, w.foe, 'villa', x + 4 * M, z, 0);
    w.fire(); w.go(100);
    expect(sim.get(house.id)).toBeUndefined();
    const all = w.go(120);
    expect(sim.terrain.heightAt(x, z)).toBeGreaterThan(was + 7 * M);
    all.push(...w.go(800));
    expect(of(all, 'lavaBomb').length).toBeGreaterThan(90);
    expect(of(all, 'fire').length).toBeGreaterThan(40);
    expect(of(all, 'wonderEnd').length).toBe(1);
    expect(sim.count('rock')).toBeGreaterThan(rocks + 2);
    expect(sim.terrain.heightAt(x, z)).toBeGreaterThan(was + 7 * M);
  });
  it('water calms it down', () => {
    const w = world('volcano'), { sim, x, z } = w;
    w.fire(); w.go(200);
    const all = [];
    for (let i = 0; i < 3; i++) { cast(sim, 0, 'water', { x, z, y: sim.terrain.heightAt(x, z), mode: 'throw' }); all.push(...w.go(90)); }
    expect(of(all, 'cooled').length).toBe(1);
    expect(of(all, 'wonderEnd').length).toBe(1);
  });
});

it('a dome holds part of it', () => {
  for (const type of ['earthquake', 'volcano']) {
    const run = (dome) => {
      const w = world(type), { sim, x, z } = w, b = addBuilding(sim, w.foe, 'villa', x + 6 * M, z, 0);
      w.fire(); w.go(98);
      if (dome) cast(sim, 1, 'shield', { x: x + 6 * M, z, mode: 'pour' });
      w.go(90);
      return sim.get(b.id);
    };
    expect(run(false), type).toBeUndefined();
    expect(run(true), type).toBeTruthy();
  }
});

function whole(sim) {
  const walk = (v, path) => { if (typeof v === 'number') { if (!Number.isSafeInteger(v) || Object.is(v, -0)) throw new Error(`${path} = ${v}`); } else if (v && typeof v === 'object') for (const k in v) walk(v[k], `${path}.${k}`); };
  walk(sim.sys, 'sys');
  for (const e of sim.entities.values()) walk(e, `${e.kind}#${e.id}`);
}
for (const type of ALL) it(`${type}: the same after loading in the middle, at a bounded cost`, () => {
  const w = world(type, { people: 24 }), { sim } = w;
  addCreature(sim, { x: w.x + 5 * M, z: w.z });
  for (let i = 0; i < 20; i++) addPerson(sim, w.foe, w.x - 10 * M + i * M, w.z + 3 * M, { job: 'soldier' });
  w.fire(); w.go(150);
  expect(sim.count('wonder')).toBe(1);
  whole(sim);
  const other = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
  expect(other.hash()).toBe(sim.hash());
  let ms = 0;
  const real = wonders.tick;
  wonders.tick = (s) => { const t = cpu(); real(s); ms += cpu() - t; };
  try { for (let i = 0; i < 500; i++) { sim.step(); other.step(); if (i % 50 === 0) expect(other.hash(), `${type} ${i}`).toBe(sim.hash()); } } finally { wonders.tick = real; }
  expect(other.hash()).toBe(sim.hash());
  whole(sim);
  expect(ms / 1000).toBeLessThan(1);
  expect(impressOf(sim, w.town).total).toBeGreaterThan(0);
});
