import { describe, it, expect } from 'vitest';
import { DAY, M } from '../../src/sim/fixed.js';
import { YEAR } from '../../src/sim/data/people.js';
import { addGod } from '../../src/sim/gods.js';
import { addTown, addBuilding, addPerson } from '../../src/sim/town.js';
import { MIRACLES } from '../../src/sim/data/miracles.js';
import { saveGame, loadGame } from '../../src/sim/serialize.js';
import { plantTree, plantRock } from '../../src/sim/systems/flora.js';
import { launch } from '../../src/sim/systems/physics.js';
import { addCreature } from '../../src/sim/systems/creature.js';
import { cast, lifeOf, shielded, manaOf, miraclesOf, lastMiracle } from '../../src/sim/systems/miracles.js';
import { ignite } from '../../src/sim/systems/fire.js';
import { contents, draw } from '../../src/sim/work/draw.js';
import { addPlatoon, engineOf, menOf } from '../../src/sim/systems/army.js';
import { info } from '../../src/sim/work/crew.js';
import { bless, rescue } from '../../src/ai/magic.js';
import { newMind } from '../../src/ai/think.js';
import { lookAt } from '../../src/ai/view.js';
import { smallTown } from './towns.js';

// The whole state holds whole numbers only, and no −0 (JSON would lose it).
function guardWhole(sim) {
  const walk = (v, path) => {
    if (typeof v === 'number') { if (!Number.isSafeInteger(v) || Object.is(v, -0)) throw new Error(`${path} = ${Object.is(v, -0) ? '-0' : v}`); } else if (v && typeof v === 'object') for (const k in v) walk(v[k], `${path}.${k}`);
  };
  walk(sim.sys, 'sys'); walk(sim.gods, 'gods');
  for (const e of sim.entities.values()) walk(e, `${e.kind}#${e.id}`);
}

/** A town with every miracle and a foreign village 60 m beside it. */
function world(o = {}) {
  const w = smallTown({ people: 0, ...o });
  Object.assign(w.sim.options, { free: 1 });
  w.god = w.sim.gods[0]; w.god.mana = 20000;
  addGod(w.sim);
  w.foe = w.sim.add({ kind: 'town', god: 1, people: 'lindra', name: 'foe', x: w.at.x, z: w.at.z - 50 * M, stock: { food: 500, wood: 0, ore: 0 }, mood: 50, hungry: 0 });
  // No border here, except where a test draws one: the foes stand right beside the town
  w.sim.cache.influence = null;
  /** Prepare and cast; all events until it is over */
  w.cast = (miracle, mode, x, z, more = {}, ticks = 1) => {
    w.sim.command({ type: 'prepare', god: 0, miracle }); w.sim.step();
    w.sim.command({ type: 'miracle', god: 0, mode, x, y: w.sim.terrain.heightAt(x, z) + 6000, z, vx: 0, vy: 0, vz: 0, ...more });
    return w.go(ticks);
  };
  w.go = (n) => { const all = []; for (let i = 0; i < n; i++) { w.sim.step(); all.push(...w.sim.events); } return all; };
  return w;
}
const of = (events, type) => events.filter((e) => e.type === type);
const spot = (w) => ({ x: w.at.x + 34 * M, z: w.at.z - 6 * M });

describe('casting', () => {
  it('needs the miracle, the mana and the own border; mana is taken when it is cast', () => {
    const w = world(), { sim, god } = w, p = (miracle) => sim.check({ type: 'prepare', god: 0, miracle });
    sim.options.free = 0;
    expect(p('water')).toBe(null);
    expect(p('fire')).toBe('err.miracle.locked');
    expect(p('constructor')).toBe('err.miracle.unknown');
    god.unlocked.push('fire');
    expect(p('fire')).toBe(null);
    god.mana = 700;
    expect(p('water')).toBe('err.miracle.mana');
    god.mana = 1000;
    const cast = { type: 'miracle', god: 0, mode: 'pour', x: w.at.x, z: w.at.z };
    expect(sim.check(cast)).toBe('err.miracle.none');
    expect(sim.check({ type: 'repeat', god: 0 })).toBe('err.miracle.none');
    sim.command({ type: 'prepare', god: 0, miracle: 'water' }); sim.step();
    expect(god.hand.miracle).toBe('water');
    expect(god.mana).toBe(1000);
    const tree = plantTree(sim, w.at.x + 40 * M, w.at.z);
    expect(sim.check({ type: 'grab', god: 0, target: tree.id })).toBe('err.hand.full');
    sim.cache.influence = { has: (g, x) => x < w.at.x + 10 * M };
    expect(sim.check({ ...cast, x: w.at.x + 20 * M })).toBe('err.influence');
    expect(sim.check({ ...cast, mode: 'throw' })).toBe('err.number');
    sim.command(cast); sim.step();
    expect(god.mana).toBe(250);
    expect(god.hand.miracle).toBeUndefined();
    expect(lastMiracle(sim, 0)).toBe('water');
    god.mana = 5000;
    sim.command({ type: 'repeat', god: 0 }); sim.step();
    expect(god.hand.miracle).toBe('water');
    sim.command({ type: 'prepare', god: 0, miracle: '' }); sim.step();
    expect(god.hand.miracle).toBeUndefined();
    expect(god.mana).toBe(5000);
    expect(manaOf('overgrowth')).toBe(4000);
    expect(miraclesOf(sim, 0).find((m) => m.key === 'heal')).toMatchObject({ tribute: 20000, unlocked: false, ready: false });
  });
  it('a thrown one flies over the border and lands where it was thrown', () => {
    const w = world(), { sim } = w;
    sim.cache.influence = { has: (g, x) => x < w.at.x + 30 * M };
    const e = of(w.cast('water', 'throw', w.at.x + 28 * M, w.at.z, { vx: 1500, vy: 800 }, 60), 'miracleHit');
    expect(e.length).toBe(1);
    expect(e[0].x).toBeGreaterThan(w.at.x + 45 * M);
  });
});

describe('miracles', () => {
  it('water: grows trees and fields, seeds, puts fires out; thrown it spreads, poured it is strong on one spot', () => {
    for (const mode of ['throw', 'pour']) {
      const w = world(), { sim } = w, { x, z } = spot(w), near = plantTree(sim, x + M, z, { size: 200 }), far = plantTree(sim, x + 14 * M, z, { size: 200 });
      const field = addBuilding(sim, w.town, 'field', x, z + 12 * M, 0), f = ignite(sim, x + M, z);
      expect(f.on).toBe(near.id);
      const all = w.cast('water', mode, x, z, { y: sim.terrain.heightAt(x, z) + 500 }, 100);
      expect(of(all, 'fireOut').some((e) => e.id === f.id && e.quenched)).toBe(true);
      if (mode === 'throw') { expect(near.size).toBeGreaterThan(430); expect(far.size).toBeGreaterThan(210); } else { expect(near.size).toBeGreaterThan(800); expect(far.size).toBeLessThan(205); }
      if (mode === 'throw') expect(field.ripe).toBeGreaterThan(200);
      expect(of(all, 'deed').some((e) => e.key === 'treeWatered')).toBe(true);
      expect(of(all, 'miracleEnd').length).toBe(1);
      expect(sim.count('miracle')).toBe(0);
    }
  });
  it('heal: 60 life for everybody within 10 m, and the creature', () => {
    const w = world(), { sim } = w, { x, z } = spot(w), a = addPerson(sim, w.town, x + 5 * M, z), b = addPerson(sim, w.town, x + 25 * M, z), c = addCreature(sim, { x: x - 3 * M, z, species: 'cow' });
    a.hp = 20; b.hp = 20; c.hp = 100;
    const all = w.cast('heal', 'throw', x, z, {}, 20);
    expect(a.hp).toBe(80); expect(b.hp).toBe(20); expect(c.hp).toBeGreaterThanOrEqual(700);
    expect(of(all, 'deed').filter((e) => e.key === 'healed').length).toBe(1);
  });
  it('shield: a dome catches 2000 damage for 60 s', () => {
    const w = world(), { sim } = w, { x, z } = spot(w);
    const { id } = of(w.cast('shield', 'pour', x, z, {}, 1), 'miracle')[0];
    expect(shielded(sim, x + 5 * M, z, 300)).toBe(0);
    expect(shielded(sim, x + 5 * M, z, 300, { x, z })).toBe(300);
    expect(shielded(sim, x + 25 * M, z, 300)).toBe(300);
    expect(sim.get(id).hp).toBe(1700);
    expect(shielded(sim, x, z, 2000)).toBe(300);
    w.go(1);
    expect(sim.get(id)).toBeUndefined();
    w.cast('shield', 'pour', x, z, {}, 599);
    expect(shielded(sim, x, z, 10)).toBe(0);
    w.go(3);
    expect(shielded(sim, x, z, 10)).toBe(10);
  });
  it('a dome protects from miracles and turns foreign rocks away', () => {
    const w = world(), { sim } = w, { x, z } = spot(w), p = addPerson(sim, w.town, x, z);
    sim.gods[1].mana = 20000;
    w.cast('shield', 'pour', x, z, {}, 1);
    const rock = plantRock(sim, x + 30 * M, z, { size: 800 });
    launch(sim, rock, { x: x + 30 * M, y: sim.terrain.heightAt(x, z) + 9 * M, z, vx: -2500, vy: 300, vz: 0 }, 1);
    let hits = of(w.go(30), 'shieldHit');
    expect(hits.length).toBeGreaterThan(0);
    expect(Math.abs(rock.x - x)).toBeGreaterThan(12 * M);
    sim.command({ type: 'prepare', god: 1, miracle: 'lightning' }); sim.step();
    sim.command({ type: 'miracle', god: 1, mode: 'pour', x, z });
    hits = of(w.go(30), 'shieldHit');
    expect(hits.length).toBeGreaterThan(0);
    expect(p.hp).toBe(100);
  });
  it('a gust blows foreign people over, not the own ones', () => {
    const w = world(), { sim } = w, { x, z } = spot(w), own = addPerson(sim, w.town, x + 3 * M, z), foe = addPerson(sim, w.foe, x - 3 * M, z), was = foe.x;
    w.cast('shield', 'throw', x, z, {}, 40);
    expect(was - foe.x).toBeGreaterThan(3 * M);
    expect(foe.hp).toBeGreaterThan(70);
    expect(own.act).not.toBe('down');
    expect(own.hp).toBe(100);
  });
  it('fire: skips when thrown, becomes a carpet when poured, burns people and houses', () => {
    const w = world(), { sim } = w, { x, z } = spot(w);
    const thrown = of(w.cast('fire', 'throw', x, z, { vx: 700, vy: 200 }, 150), 'flames');
    expect(thrown.length).toBeGreaterThanOrEqual(3);
    expect(thrown.at(-1).x).toBeGreaterThan(thrown[0].x + 6 * M);
    const p = world(), house = addBuilding(p.sim, p.foe, 'villa', spot(p).x + 14 * M, z, 0), man = addPerson(p.sim, p.foe, x + 1 * M, z);
    const all = p.cast('fire', 'pour', x, z, {}, 5);
    for (let i = 1; i < 30; i++) { p.sim.command({ type: 'hand', god: 0, x: x + i * 600, z }); all.push(...p.go(1)); }
    all.push(...p.go(100));
    expect(of(all, 'flames').length).toBeGreaterThanOrEqual(3);
    expect(man.hp).toBeLessThan(100);
    expect(house.hp).toBeLessThan(200);
  });
  it('lightning: jumps over eight foes with 120 each and spares the own people beside them', () => {
    const w = world(), { sim } = w, { x, z } = spot(w), foes = Array.from({ length: 10 }, (_, i) => addPerson(sim, w.foe, x + i * 1500, z)), own = addPerson(sim, w.town, x + 4 * M, z + M);
    const all = w.cast('lightning', 'throw', x, z, {}, 40), strikes = of(all, 'strike');
    expect(strikes.length).toBe(8);
    expect(new Set(strikes.map((s) => s.target)).size).toBe(8);
    expect(foes.filter((p) => !sim.get(p.id)).length).toBeGreaterThanOrEqual(8);
    expect(sim.get(own.id)).toBe(own);
    // Poured, several flashes go into the same target
    const p = world(), house = addBuilding(p.sim, p.foe, 'villa', x, z, 0);
    expect(of(p.cast('lightning', 'pour', x, z, {}, 30), 'strike').length).toBe(3);
    expect(house.hp).toBeLessThan(50 + 1);
  });
  it('grows a finite stand of usable wood, an existing tree and a field', () => {
    const w = world(), { sim } = w, { x, z } = spot(w);
    const tree = plantTree(sim, x, z), field = addBuilding(sim, w.town, 'field', x + 12 * M, z, 0);
    field.ripe = 100;
    const health = field.hp;
    const farmer = addPerson(sim, w.town, x, z);
    const events = w.cast('overgrowth', 'pour', x, z, {}, 42);
    expect(farmer.vines).toBeUndefined();
    expect(farmer.hp).toBe(100);
    const young = of(events, 'sprout').map((e) => sim.get(e.id));
    expect(young).toHaveLength(4);
    expect(tree.size).toBeGreaterThanOrEqual(740);
    expect(field.ripe).toBe(900);
    expect(field.hp).toBe(health);
    expect(contents(young[0])).toMatchObject({ res: 'wood' });
    const left = contents(young[0]).left;
    draw(sim, young[0], 10, 0);
    expect(contents(young[0]).left).toBe(left - 10);
    expect(sim.sys.alignment[0].fine).toBeGreaterThan(0);
    guardWhole(sim);
  });
  it.each([-1000, 1000])('breaks buildings on impact and measures from the wall at alignment %i', (alignment) => {
    const w = world(), { sim } = w, { x, z } = spot(w);
    w.god.alignment = alignment;
    const house = addBuilding(sim, w.foe, 'villa', x, z);
    const wall = addBuilding(sim, w.town, 'wall', x + 7 * M, z, 1024);
    const rim = addBuilding(sim, w.foe, 'altar', x, z + 18 * M);
    const far = addBuilding(sim, w.foe, 'altar', x, z - 18 * M - 1);
    const events = w.cast('overgrowth', 'throw', x, z, { vy: -1000 }, 10);
    expect(of(events, 'destroyed')).toContainEqual(expect.objectContaining({ id: house.id, by: 0 }));
    expect(sim.get(house.id)).toBeUndefined();
    expect(sim.get(wall.vines).seen).not.toContain(house.id);
    expect([wall.hp, rim.hp, far.hp]).toEqual([1500 - 345, 1300 - 90, 1300]);
    expect(rim.vines).toBe(wall.vines);
    expect(far.vines).toBeUndefined();
    guardWhole(sim);
  });
  it('leaves the town centre standing and damages sites and wonder buildings without binding them', () => {
    const w = world(), { sim } = w, { x, z } = w.at;
    const centre = sim.list('building').find((b) => b.type === 'centre');
    const wonder = addBuilding(sim, w.foe, 'siren', x, z + 25 * M);
    const site = addBuilding(sim, w.foe, 'gate', x, z - 11 * M, 0, { site: { wood: 0, ore: 0, work: 0 } });
    const was = [wonder.hp, site.hp];
    centre.hp = 150;
    const m = cast(sim, 0, 'overgrowth', { x, z, mode: 'throw' });
    sim.step();
    expect(sim.get(centre.id)).toMatchObject({ hp: 1, vines: m.id });
    expect([wonder.hp, site.hp]).toEqual([was[0] - 175, was[1] - 218]);
    for (const b of [wonder, site]) {
      expect(b.vines).toBeUndefined();
      expect(m.seen).not.toContain(b.id);
    }
  });
  it('stops work and leaves the impact damage after cutting, saving or expiry', () => {
    const w = world(), { sim } = w, { x, z } = spot(w);
    const mid = addBuilding(sim, w.town, 'field', x, z + 16 * M, 0), side = addBuilding(sim, w.foe, 'altar', x + 15 * M, z, 0), far = addBuilding(sim, w.foe, 'villa', x, z - 24 * M, 0);
    const civilian = addPerson(sim, w.foe, x, z), hp = [mid, side, civilian].map((e) => e.hp);
    expect(info(sim, mid.town).fields).toContain(mid);
    w.cast('overgrowth', 'throw', x, z, { vy: -1000 }, 10);
    expect(mid.vines).toBeTruthy();
    expect(side.vines).toBe(mid.vines);
    expect(far.vines).toBeUndefined();
    expect(civilian.vines).toBe(mid.vines);
    expect([mid.hp, side.hp, civilian.hp]).toEqual([hp[0] - 175, hp[1] - 218, hp[2]]);
    expect(info(sim, mid.town).fields).not.toContain(mid);
    expect(sim.sys.alignment[0].fine).toBeLessThan(0);
    expect(sim.check({ type: 'cutVines', target: side.id, god: 0 })).toBeTruthy();
    sim.command({ type: 'cutVines', target: mid.id, god: 0 }); sim.step();
    expect(sim.events).toContainEqual(expect.objectContaining({ type: 'vinesCut', id: mid.id, god: 0, x: mid.x, z: mid.z }));
    expect(info(sim, mid.town).fields).toContain(mid);
    expect(mid.hp).toBe(hp[0] - 175);
    const copy = loadGame(saveGame(sim));
    expect(copy.get(side.id).vines).toBeTruthy();
    copy.run(180);
    expect(copy.get(side.id).vines).toBeUndefined();
    expect(copy.get(side.id).hp).toBe(hp[1] - 218);
  });
  it('charges only actual bindings, respects shields and renews without an early release', () => {
    const w = world(), { sim } = w, x = w.at.x + 34 * M, z = w.at.z - 20 * M;
    const target = addBuilding(sim, w.foe, 'altar', x, z, 0), fine = () => sim.sys.alignment[0]?.fine ?? 0;
    const hit = () => w.cast('overgrowth', 'throw', x, z, { vy: -1000 }, 10);
    Object.assign(sim.gods[1].hand, { x, z });
    const dome = cast(sim, 1, 'shield', { mode: 'pour', x, z }), before = fine();
    hit();
    expect(target.vines).toBeUndefined();
    expect(target.hp).toBe(1300);
    expect(dome.hp).toBe(1400);
    expect(fine()).toBe(before);
    sim.remove(dome);
    hit();
    expect(target.hp).toBe(700);
    const first = target.vines, after = fine();
    expect(after).toBeLessThan(before);
    w.go(40);
    hit();
    expect(target.vines).not.toBe(first);
    expect(target.hp).toBe(100);
    expect(fine()).toBe(after);
    w.go(135);
    expect(sim.get(first)).toBeUndefined();
    expect(target.vines).toBeTruthy();
    w.go(50);
    expect(target.vines).toBeUndefined();
    expect(target.hp).toBe(100);
  });
  it.each([-1000, 1000])('one throw can kill civilians on both sides and soldiers at alignment %i', (alignment) => {
    const w = world(), { sim } = w, { x, z } = spot(w);
    w.god.alignment = alignment;
    const home = addPerson(sim, w.town, x, z), away = addPerson(sim, w.foe, x + M, z), saved = addPerson(sim, w.town, x, z + M);
    const soldier = menOf(sim, addPlatoon(sim, w.foe, 'sword', 10, x, z))[0];
    const m = cast(sim, 0, 'overgrowth', { x, z, mode: 'throw' });
    sim.step();
    expect(home.vines).toBe(m.id);
    const pos = [home.x, home.z], late = addPerson(sim, w.town, x, z);
    w.go(29);
    expect([home.x, home.z, home.hp, away.hp, soldier.hp]).toEqual([...pos, 100, 100, 100]);
    w.go(1);
    expect([home.hp, away.hp, soldier.hp, saved.hp, late.hp]).toEqual([90, 90, 90, 90, 100]);
    expect(sim.sys.alignment[0].deeds.killed).toBeUndefined();
    sim.command({ type: 'cutVines', target: saved.id, god: 0 });
    w.go(1);
    expect(saved.vineTick).toBeUndefined();
    const copy = loadGame(saveGame(sim));
    const deaths = of(w.go(89), 'died').filter((e) => e.cause === 'overgrowth' && e.by === 0);
    expect(deaths.map((e) => e.id)).toEqual(expect.arrayContaining([home.id, away.id, soldier.id]));
    expect(sim.sys.alignment[0].deeds.killed).toBeTruthy();
    copy.run(89);
    expect(copy.get(away.id)).toBeUndefined();
    expect(copy.get(saved.id).hp).toBe(90);
    expect(late.hp).toBe(100);
    guardWhole(sim);
  });
  it('tightens on the original schedule without doubling damage on a second hit', () => {
    const w = world(), { sim } = w, { x, z } = spot(w), p = addPerson(sim, w.town, x, z);
    const hit = () => cast(sim, 0, 'overgrowth', { x, z, mode: 'throw' });
    hit(); w.go(21);
    hit(); w.go(10);
    expect(p.hp).toBe(90);
    w.go(30);
    expect(p.hp).toBe(60);
  });
  it('holds soldiers and their engine in place while a shield saves the crew', () => {
    const w = world(), { sim } = w, { x, z } = spot(w);
    const q = addPlatoon(sim, w.foe, 'catapult', 10, x, z), e = engineOf(sim, q), p = menOf(sim, q)[0];
    w.cast('overgrowth', 'throw', x, z, { vy: -1000 }, 10);
    expect(e.vines).toBeTruthy(); expect(p.vines).toBe(e.vines);
    expect(sim.check({ type: 'grab', god: 0, target: p.id })).toBe('err.hand.held');
    const positions = () => [p.x, p.z, p.hp, e.x, e.z, e.hp], before = positions();
    q.order = 'move'; q.to = [x + 25 * M, z]; q.path = q.to.slice();
    Object.assign(sim.gods[1].hand, { x, z });
    const dome = cast(sim, 1, 'shield', { mode: 'pour', x, z });
    w.go(60);
    expect(dome.hp).toBeLessThan(MIRACLES.shield.pour.hp);
    expect(positions()).toEqual(before);
    w.go(160);
    expect(e.vines).toBeUndefined(); expect(e.x).not.toBe(x);
  });
  it('lets a rival grow crops, throw at incoming platoons and clear its own buildings', () => {
    const w = world(), { sim, town } = w, { x, z } = spot(w), mind = newMind({ mind: 'cunning', skill: 2 });
    const field = addBuilding(sim, town, 'field', x, z, 0);
    field.ripe = 100;
    mind.n = 1;
    sim.gods[0].mana = 50000;
    const queue = () => mind.hand.q;
    expect(bless(sim, 0, mind, lookAt(sim, town))).toBe(true);
    expect(queue()).toContainEqual({ do: { type: 'prepare', miracle: 'overgrowth' } });
    expect(queue().find((s) => s.cast).throwOnly).toBe(false);
    const attackers = addPlatoon(sim, w.foe, 'sword', 10, x + 32 * M, z);
    expect(rescue(sim, 0, mind, lookAt(sim, town))).toBe(true);
    expect(queue().find((s) => s.cast).throwOnly).toBe(true);
    sim.move(attackers, x, z);
    const nearField = newMind({ mind: 'cunning', skill: 2 });
    expect(rescue(sim, 0, nearField, lookAt(sim, town))).toBe(true);
    expect(nearField.hand.q).toContainEqual({ do: { type: 'prepare', miracle: 'lightning' } });
    sim.move(attackers, x + 32 * M, z);
    const civilian = addPerson(sim, town, attackers.x, z);
    const other = newMind({ mind: 'cunning', skill: 2 });
    expect(rescue(sim, 0, other, lookAt(sim, town))).toBe(true);
    expect(other.hand.q).toContainEqual({ do: { type: 'prepare', miracle: 'lightning' } });
    sim.move(civilian, x, z);
    cast(sim, 1, 'overgrowth', { x, z, mode: 'throw' });
    sim.step();
    expect(sim.get(field.id)).toBeUndefined();
    expect(rescue(sim, 0, mind, lookAt(sim, town))).toBe(true);
    expect(queue().find((s) => s.do).do).toEqual({ type: 'cutVines', target: civilian.id });
    sim.command({ type: 'cutVines', target: civilian.id, god: 0 }); sim.step();
    expect(rescue(sim, 0, mind, lookAt(sim, town))).toBe(true);
    const cmd = queue().find((s) => s.do).do;
    expect(cmd.type).toBe('cutVines');
    expect(sim.get(cmd.target).kind).toBe('building');
    expect(sim.check({ god: 0, ...cmd })).toBeNull();
  });
  it('loads retired purchases, held, repeated, queued and falling miracles', () => {
    const w = world(), { x, z } = spot(w);
    w.cast('overgrowth', 'throw', x, z);
    const data = saveGame(w.sim), s = data.state;
    s.gods[0].unlocked = ['meteor']; s.gods[0].hand.miracle = s.sys.miracles.last[0] = 'meteor';
    s.entities.find((e) => e.kind === 'miracle').type = 'meteor';
    s.queue.push({ type: 'prepare', god: 0, miracle: 'meteor' });
    s.sys.rival.gods[1] = { hand: { q: [{ do: { type: 'prepare', miracle: 'meteor' } }, { cast: [x, z] }] } };
    const copy = loadGame(data);
    expect(copy.gods[0].unlocked).toContain('overgrowth');
    expect(copy.sys.rival.gods[1].hand.q[1].throwOnly).toBe(true);
    expect([copy.gods[0].hand.miracle, lastMiracle(copy, 0), copy.queue[0].miracle]).toEqual(Array(3).fill('overgrowth'));
    copy.run(20);
    expect([...copy.all('miracle')][0]).toMatchObject({ type: 'overgrowth', mode: 'throw' });
  });
});

describe('sacrifice', () => {
  it('in the basin of the own altar: mana at once and very evil', () => {
    const w = world(), { sim, god } = w, altar = [...sim.all('building')].find((b) => b.type === 'altar'), g = sim.terrain.heightAt(altar.x, altar.z);
    god.mana = 0;
    const give = (e, more = {}) => { sim.command({ type: 'grab', god: 0, target: e.id }); sim.step(); sim.command({ type: 'release', god: 0, x: altar.x, y: g + 500, z: altar.z, vx: 0, vy: 0, vz: 0, ...more }); return w.go(30); };
    const p = addPerson(sim, w.town, w.at.x, w.at.z + 9 * M), all = give(p);
    expect(of(all, 'sacrifice')).toMatchObject([{ god: 0, mana: 3000, kind: 'person', altar: altar.id }]);
    expect(of(all, 'deed').map((e) => e.key)).toEqual(['sacrificed']);
    expect(god.alignment).toBe(-20);
    expect(sim.get(p.id)).toBeUndefined();
    const cow = sim.add({ kind: 'animal', x: w.at.x, z: w.at.z + 9 * M, rot: 0 });
    // Dropped from above
    expect(of(give(cow, { y: g + 12 * M }), 'sacrifice')).toMatchObject([{ mana: 500, kind: 'animal' }]);
    // Beside the basin nothing happens
    const q = addPerson(sim, w.town, w.at.x, w.at.z + 9 * M);
    expect(of(give(q, { x: altar.x + 8 * M, y: 0 }), 'sacrifice').length).toBe(0);
    expect(sim.get(q.id)).toBe(q);
  });
  it('whoever has more years ahead gives more; a child gives no more than it always did', () => {
    const w = world(), { sim } = w, of = (years) => lifeOf(sim, addPerson(sim, w.town, w.at.x, w.at.z, { days: (years * YEAR) / DAY }));
    expect([18, 34, 35, 59, 60, 85].map(of)).toEqual([3000, 3000, 2000, 2000, 1000, 1000]);
    expect([1, 10, 17].map(of)).toEqual([2000, 2000, 2000]);
  });
});

/** Everybody casts everything among each other's houses. */
function storm(sim, at, i) {
  if (i % 9) return;
  const keys = Object.keys(MIRACLES), key = keys[(i / 9) % keys.length], god = (i / 9) % 2;
  sim.gods[god].mana = 20000;
  sim.command({ type: 'prepare', god, miracle: key });
  const x = at.x + ((i * 7919) % 70000) - 35000, z = at.z + ((i * 4177) % 60000) - 20000;
  sim.command({ type: 'miracle', god, mode: i % 18 ? 'pour' : 'throw', x, y: 20 * M, z, vx: ((i * 13) % 1600) - 800, vy: 300, vz: ((i * 29) % 1600) - 800 });
}

describe('a storm of miracles', () => {
  it('goes on the same after loading and keeps to whole numbers', () => {
    const w = world({ people: 30, homes: 4 }), { sim } = w;
    for (let i = 0; i < 12; i++) addPerson(sim, w.foe, w.at.x - 20 * M + i * M, w.at.z - 20 * M);
    for (let i = 0; i < 100; i++) { storm(sim, w.at, i); sim.step(); }
    expect(sim.count('miracle')).toBeGreaterThan(2);
    expect(sim.count('fire')).toBeGreaterThan(2);
    guardWhole(sim);
    const other = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
    other.cache.influence = null;
    expect(other.hash()).toBe(sim.hash());
    for (let i = 100; i < 400; i++) { for (const s of [sim, other]) { storm(s, w.at, i); s.step(); } if (i % 25 === 0) expect(other.hash()).toBe(sim.hash()); }
    expect(other.hash()).toBe(sim.hash());
    guardWhole(sim);
  });
});
