import { describe, it, expect } from 'vitest';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { fireOn, kindle, quench } from '../../src/sim/systems/fire.js';
import { divineRange, inInfluence } from '../../src/sim/systems/influence.js';
import { harm } from '../../src/sim/systems/miracles/harm.js';
import { useWonder } from '../../src/ai/wonders.js';
import { M, dist } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { lava } from '../../src/sim/systems/ash.js';
import { godFrom } from '../../src/sim/systems/goals/carry.js';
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


const ALL = ['siren', 'earthquake', 'hailstorm', 'worldtree'];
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
    const w = world('worldtree'), { sim } = w, c = (more) => sim.check({ type: 'wonder', god: 0, target: w.b.id, x: w.x, z: w.z, dir: 0, ...more });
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

describe('hailstorm', () => {
  it('gives worshippers time to clear a street near the end of the storm and keeps them away until it passes', () => {
    const sim = new Sim({ land: 'city', seed: 1 });
    const altar = sim.list('building').find(b => b.type === 'altar'), town = sim.get(altar.town);
    const tower = addBuilding(sim, town, 'hailstorm', town.x + 90 * M, town.z, 0, { charge: CHARGE.need });
    const z = altar.z - 10 * M, crowd = sim.list('person').slice(0, 80);
    // Opposite the altar, a temple and a wonder block one side of the street.
    for (const [i, p] of crowd.entries()) {
      sim.move(p, altar.x + ((i % 5) - 2) * 1300, altar.z - 7600 - Math.floor(i / 5) * 1300);
      p.born = sim.tick - 30000;
      makeDisciple(sim, p, p.x, p.z);
    }
    sim.run(120);
    const praying = crowd.filter(p => p.anim === 'pray');
    expect(praying.length).toBeGreaterThan(20);
    sim.command({ type: 'wonder', god: 0, target: tower.id, x: altar.x + 105 * M, z, dir: 3072 });
    sim.run(200);
    expect(praying.some(p => p.act === 'flee')).toBe(false);
    sim.run(120);
    const storm = sim.list('wonder')[0];
    expect(storm.x - altar.x).toBeGreaterThan(storm.r + 15 * M);
    expect(praying.filter(p => p.act === 'flee').length).toBeGreaterThan(praying.length / 2);
    sim.run(130);
    expect(praying.filter(p => p.hp > 0 && Math.abs(p.z - z) > storm.r).length).toBeGreaterThan(praying.length * 0.75);
    sim.run(60);
    expect(sim.count('wonder')).toBe(0);
    expect(praying.filter(p => !sim.get(p.id)).length).toBeLessThan(3);
  });

  it('does not send people out from under a roof or a shield or spend the shield on a warning', () => {
    const w = world('hailstorm'), { sim, town, x, z } = w;
    addBuilding(sim, town, 'villa', x, z, 0);
    const home = addPerson(sim, town, x, z), protectedOne = addPerson(sim, town, x + 12 * M, z);
    const shield = sim.add({ kind: 'miracle', type: 'shield', god: 0, mode: 'pour', x: protectedOne.x, z, from: sim.tick, until: sim.tick + 500, hp: 1000, r: 4000, n: 0 });
    const exposed = addPerson(sim, town, x, z - 11 * M);
    w.fire();
    expect(exposed.act).toBe('flee');
    expect(home.act).not.toBe('flee');
    expect(protectedOne.act).not.toBe('flee');
    expect(shield.hp).toBe(1000);
  });

  it('warns downrange, crosses both armies, hits harder later and spares people under roofs', () => {
    const w = world('hailstorm'), { sim, x, z } = w;
    const field = addBuilding(sim, w.foe, 'field', x + 85 * M, z, 0, { ripe: 1000, crop: 100 });
    expect(of(w.fire(), 'warning')).toMatchObject([{ god: 1, in: 100 }]);
    w.go(99);
    const home = addBuilding(sim, w.town, 'villa', x, z, 0);
    const inside = addPerson(sim, w.town, x, z), own = addPerson(sim, w.town, x, z + 10 * M);
    const soldier = addPerson(sim, w.foe, x + 10 * M, z, { job: 'soldier' });
    const c = addCreature(sim, { x: x + 9 * M, z, species: 'cow' }), hp = c.hp;
    kindle(sim, home);
    const m = sim.list('wonder')[0], all = w.go(1);
    expect(fireOn(sim, home.id)).toBeFalsy();
    expect(home.hp).toBeLessThan(BUILDINGS.villa.hp);
    expect(inside.hp).toBe(100);
    expect(own.hp).toBeLessThan(100); expect(soldier.hp).toBeLessThan(100);
    expect(c.hp).toBeLessThan(hp);
    all.push(...w.go(400));
    const hits = of(all, 'hail');
    expect(hits.length).toBe(40);
    expect(hits.at(-1).hit).toBeGreaterThan(hits[0].hit);
    expect([m.x - x, m.z]).toEqual([120 * M, z]);
    expect(field.ripe).toBeLessThan(1000); expect(field.crop ?? 0).toBeLessThan(100);
    expect(of(all, 'wonderEnd').length).toBe(1);
  });
});

describe('worldtree', () => {
  it('grants only divine reach on neutral land and vanishes on destruction', () => {
    const w = world('worldtree'), { sim, x } = w, z = w.z - 80 * M;
    const at = (d) => divineRange(sim, 0, x, z - d * M);
    w.fire({ z }); w.go(99);
    expect(at(69)).toBe(false);
    w.go(1);
    const m = sim.list('wonder')[0];
    expect([at(70), at(71), inInfluence(sim, 0, x, z - 69 * M)]).toEqual([true, false, false]);
    expect(divineRange(sim, 1, x, z - 69 * M)).toBe(false);
    sim.gods[0].mana = 6000; sim.gods[0].hand.miracle = 'heal';
    const miracle = { type: 'miracle', god: 0, mode: 'pour', x, z: z - 10 * M };
    expect(sim.check(miracle)).toBeNull();
    expect(sim.check({ type: 'build', god: 0, building: 'villa', x, z: z - 10 * M })).toBe('err.build.influence');
    kindle(sim, m, 1); w.go(25);
    expect(m.hp).toBeLessThan(WONDERS.worldtree.hp);
    quench(sim, x, z, 5000); expect(fireOn(sim, m.id)).toBeFalsy();
    harm(sim, m, m.hp, 'catapult', 1);
    expect(sim.check(miracle)).toBe('err.influence');
    expect(at(69)).toBe(false); expect(sim.count('wonder')).toBe(0);
    expect(sim.list('tree').some(t => t.elder === 0)).toBe(false);
  });

  it('grows crops and trees and heals only friends, gradually, for five minutes', () => {
    const w = world('worldtree'), { sim, town, foe, x, z } = w;
    w.fire(); w.go(99);
    const field = addBuilding(sim, town, 'field', x + 12 * M, z, 0, { ripe: 20 });
    const tree = plantTree(sim, x + 7 * M, z, { size: 200 });
    const p = addPerson(sim, town, x, z), q = addPerson(sim, foe, x, z, { job: 'soldier' });
    p.hp = q.hp = 10;
    w.go(1);
    expect([p.hp, q.hp, field.ripe, tree.size]).toEqual([12, 10, 24, 202]);
    setStance(sim, 0, 1, 'friend');
    w.go(10); expect(q.hp).toBe(12);
    const m = sim.list('wonder')[0];
    expect(m.until - m.from).toBe(3000);
    sim.tick = m.until; wonders.tick(sim);
    expect(sim.list('tree').filter(t => t.elder === 0)).toHaveLength(1);
    expect(sim.count('wonder')).toBe(0);
  });

  it('heals teammates without reviving the fallen or accepting allied attacks', () => {
    const w = world('worldtree'), { sim, foe, x, z } = w;
    sim.gods[0].team = sim.gods[1].team = 2;
    w.fire(); w.go(99);
    const soldier = addPerson(sim, foe, x, z, { job: 'soldier' });
    const fallen = addPerson(sim, foe, x, z);
    const c = addCreature(sim, { god: 1, x, z });
    soldier.hp = 60; fallen.hp = 0; c.hp = 150;
    const tree = sim.list('wonder')[0];
    sim.tick = tree.from;
    wonders.tick(sim);
    expect([soldier.hp, fallen.hp, c.hp]).toEqual([62, 0, 162]);
    expect(harm(sim, tree, tree.hp, 'fire', 1)).toBe(0);
    expect(tree.hp).toBe(WONDERS.worldtree.hp);
    expect(sim.check({ type: 'creatureUse', god: 1, target: tree.id })).toBeTruthy();
  });

  it('defers to existing enemy influence inside the radius', () => {
    const w = world('worldtree'), { sim, foe } = w;
    const x = foe.x - 56 * M, z = foe.z;
    w.fire({ x, z }); w.go(101);
    expect(sim.count('wonder')).toBe(1);
    expect(divineRange(sim, 0, foe.x, foe.z)).toBe(false);
    expect(divineRange(sim, 1, foe.x, foe.z)).toBe(true);
  });

  it.each(['catapult', 'creature'])('%s can destroy the trunk through normal attack orders', (kind) => {
    const w = world('worldtree'), { sim, foe, x, z } = w;
    w.fire(); w.go(101);
    const tree = sim.list('wonder')[0];
    tree.hp = 50;
    if (kind === 'catapult') {
      const q = addPlatoon(sim, foe, 'catapult', 10, x + 36 * M, z);
      sim.command({ type: 'order', god: 1, target: q.id, at: tree.id });
    } else {
      addCreature(sim, { god: 1, grow: 1000, x: x + 4 * M, z });
      sim.command({ type: 'creatureUse', god: 1, target: tree.id });
    }
    const events = w.go(220);
    expect(of(events, 'reject')).toEqual([]);
    expect(of(events, 'wonderEnd')).toMatchObject([{ id: tree.id, by: 1, destroyed: 1 }]);
  });

  it('does not stack several casts or accumulate oversized oaks', () => {
    const w = world('worldtree'), { sim, town, x, z, b } = w;
    for (let i = 0; i < 4; i++) { b.charge = CHARGE.need; w.fire({ x: x + i * 5 * M }); }
    w.go(110);
    const p = addPerson(sim, town, x, z); p.hp = 12;
    w.go(10); expect(p.hp).toBe(14);
    sim.tick = Math.max(...sim.list('wonder').map(m => m.until)); wonders.tick(sim);
    expect(sim.list('tree').filter(t => t.elder === 0)).toHaveLength(3);
  });

  it('the computer uses a ready dome over fields', () => {
    const w = world('worldtree'), { sim, town, b, x, z } = w, orders = [];
    const own = [b, addBuilding(sim, town, 'field', x, z, 0)];
    useWonder(sim, 0, {}, { own }, c => orders.push(c));
    expect(orders).toMatchObject([{ type: 'wonder', target: b.id, x, z }]);
  });
});

it('migrates old slots, pending orders and a moving storm without restarting a summoned eruption', () => {
  const w = world('worldtree'), { sim, x, z } = w;
  const data = saveGame(sim); data.version = 1;
  const s = data.state;
  s.entities.find(e => e.id === w.b.id).type = 'volcano';
  s.gods[0].unlocked = ['earthquake', 'hurricane', 'volcano'];
  s.queue.push({ type: 'build', building: 'hurricane' });
  for (const type of ['volcano', 'hurricane']) s.entities.push({ kind: 'wonder', id: s.nextId++, type, x, z, from: 0, until: 200, rot: 0, dir: 1024, god: 0 });
  const next = loadGame(data);
  expect(next.get(w.b.id)).toMatchObject({ type: 'worldtree', charge: CHARGE.need });
  expect(next.gods[0].unlocked).toEqual(['earthquake', 'hailstorm', 'worldtree']);
  expect(next.queue[0].building).toBe('hailstorm');
  expect(next.list('wonder')).toMatchObject([{ type: 'hailstorm', rot: 1024 }]);
});

it('loads carried plans and keeps the volcanic landscape and active lava of old games', () => {
  expect(godFrom({ unlocked: ['volcano', 'hurricane', 'earthquake'] }).unlocked).toEqual(['worldtree', 'hailstorm', 'earthquake']);
  const sim = new Sim({ land: 'black', seed: 3 });
  expect(lava(sim, 'east')).toBe(true);
  sim.step();
  const data = saveGame(sim); data.version = 1;
  const next = loadGame(JSON.parse(JSON.stringify(data)));
  expect(next.def.volcano).toEqual(sim.def.volcano);
  expect(next.sys.ash).toEqual(sim.sys.ash);
  next.step(); sim.step(); expect(next.hash()).toBe(sim.hash());
});

it('a dome holds part of it', () => {
  for (const type of ['earthquake', 'hailstorm']) {
    const run = (dome) => {
      const w = world(type), { sim, x, z } = w, b = addBuilding(sim, w.foe, 'villa', x + 6 * M, z, 0, type === 'hailstorm' ? { hp: 60 } : {});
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
