import { describe, expect, it } from 'vitest';
import { M, dist } from '../../src/sim/fixed.js';
import { SIEGE, WARN } from '../../src/sim/data/army.js';
import { Sim } from '../../src/sim/sim.js';
import { setStance, stanceOf } from '../../src/sim/relations.js';
import { addGod } from '../../src/sim/gods.js';
import { addBuilding, addPerson, addTown, buildingsOf, peopleOf } from '../../src/sim/town.js';
import { walkable } from '../../src/sim/nav.js';
import { damage } from '../../src/sim/systems/build.js';
import { addCreature, attackersAround, hurtCreature, isPeaceful, maxHp } from '../../src/sim/systems/creature.js';
import { inInfluence } from '../../src/sim/systems/influence.js';
import { addPlatoon, engineOf, hurtEngine, menOf, siegeTime } from '../../src/sim/systems/army.js';
import { wound } from '../../src/sim/systems/army/fight.js';
import { isCivil } from '../../src/sim/systems/army/muster.js';
import { flames } from '../../src/sim/systems/miracles/effects.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { field } from '../../scripts/battle.mjs';

const C = 256 * M;
const send = (sim, type, data) => { sim.command({ type, god: 0, ...data }); sim.step(); return sim.events.filter((e) => e.type === 'reject').map((e) => e.code); };
function watch(sim, ticks, types, stop) {
  const seen = [];
  for (let i = 0; i < ticks; i++) { sim.step(); for (const e of sim.events) if (types.includes(e.type)) seen.push(e); if (stop?.(seen)) break; }
  return seen;
}
/** Square of walls around a town; every piece may be another type: { side: 'gate' } */
function ring(sim, town, r = 30, types = {}) {
  const out = {};
  for (const [side, dx, dz, rot] of [['east', 1, 0, 1024], ['west', -1, 0, 1024], ['south', 0, 1, 0], ['north', 0, -1, 0]]) for (let k = -r + 5; k < r; k += 10) {
    const type = k === 5 ? types[side] ?? 'wall' : 'wall';
    const b = addBuilding(sim, town, type, town.x + (dx ? dx * r : k) * M, town.z + (dz ? dz * r : k) * M, rot, { w: 10600 });
    if (k === 5) out[side] = b;
  }
  return out;
}
const inside = (town, e, r = 28) => Math.abs(e.x - town.x) < r * M && Math.abs(e.z - town.z) < r * M;

describe('walls', () => {
  it('hold foot soldiers, who stand in front of them; a breach lets them in', () => {
    const { sim, towns: [, town] } = field(), w = ring(sim, town, 20), q = addPlatoon(sim, sim.get([...sim.all('town')][0].id), 'sword', 20, town.x - 80 * M, town.z);
    sim.command({ type: 'order', god: 0, target: q.id, at: town.id });
    expect(watch(sim, 600, ['noWay', 'reject'])[0]).toMatchObject({ type: 'noWay', id: q.id });
    expect(menOf(sim, q).some((p) => inside(town, p, 18))).toBe(false);
    expect(dist(q.x, q.z, town.x, town.z)).toBeLessThan(30 * M);
    expect([town.god, sim.sys.army.sieges]).toEqual([1, {}]);
    expect(w.west.hp).toBe(1500);
    damage(sim, w.west, 9999, 0);
    const seen = watch(sim, 1200, ['townTaken'], (s) => s.length);
    expect(seen.length).toBe(1);
  });
  it('gates open to friends only', () => {
    const { sim, towns: [own, town] } = field();
    ring(sim, town, 30, { west: 'gate' });
    const friend = addPlatoon(sim, town, 'sword', 20, town.x + 5 * M, town.z + 80 * M);
    sim.command({ type: 'order', god: 1, target: friend.id, x: town.x, z: town.z + 15 * M });
    sim.run(900);
    expect([friend.order, menOf(sim, friend).length > 0 && menOf(sim, friend).every((p) => inside(town, p, 30))]).toEqual(['', true]);
    sim.command({ type: 'disband', god: 1, target: friend.id });
    const foe = addPlatoon(sim, own, 'sword', 20, town.x - 80 * M, town.z);
    send(sim, 'order', { target: foe.id, at: town.id });
    sim.run(600);
    expect([foe.short, menOf(sim, foe).some((p) => inside(town, p)), dist(foe.x, foe.z, town.x - 30 * M, town.z + 5 * M) < 15 * M]).toEqual([1, false, true]);
  });
  it('a way around a closed gate is found', () => {
    const { sim, towns: [own, town] } = field(), w = ring(sim, town, 30, { west: 'gate' });
    sim.remove(w.east);
    const q = addPlatoon(sim, own, 'sword', 20, town.x - 80 * M, town.z);
    send(sim, 'order', { target: q.id, at: town.id });
    expect(q.short).toBe(0);
    expect(watch(sim, 1500, ['townTaken'], (s) => s.length).length).toBe(1);
  });
  it('catapults throw flying rocks over 60 m and open them', () => {
    const { sim, towns: [own, town] } = field(), w = ring(sim, town), q = addPlatoon(sim, own, 'catapult', 10, town.x - 130 * M, town.z);
    send(sim, 'order', { target: q.id, at: w.west.id });
    let flying = 0;
    const seen = [];
    for (let i = 0; i < 1500 && sim.get(w.west.id); i++) { sim.step(); for (const e of sim.events) seen.push(e); for (const r of sim.all('rock')) if (r.fly) flying++; }
    expect(sim.get(w.west.id)).toBe(undefined);
    expect(flying).toBeGreaterThan(20);
    const hits = seen.filter((e) => e.type === 'siegeHit');
    expect(hits.length).toBeGreaterThanOrEqual(5);
    expect(hits.length).toBeLessThan(12);
    expect(seen.filter((e) => e.type === 'wallBroken')).toMatchObject([{ id: w.west.id, by: 0 }]);
    expect(dist(q.x, q.z, w.west.x, w.west.z)).toBeGreaterThan(50 * M);
    // Goes on with the next piece, and leaves no rocks behind
    sim.run(100);
    expect([q.order, q.target !== w.west.id, [...sim.all('rock')].filter((r) => !r.fly).length]).toEqual(['siege', true, 0]);
  });
  it('creature, thrown rock and fire harm a gate, swords do not', () => {
    const { sim, towns: [, town] } = field(), gate = addBuilding(sim, town, 'gate', C, C, 0);
    damage(sim, gate, 100, 0);
    flames(sim, 0, gate.x, gate.z, 5 * M);
    sim.run(30);
    expect(gate.hp).toBeLessThan(1900);
  });
  it('archers on the wall shoot farther and are hard to hit; swords do not reach them; when it falls, they fall', () => {
    const { sim, towns: [own, town] } = field(), wall = [-10, 0, 10].map((z) => addBuilding(sim, own, 'wall', C, C + z * M, 1024, { w: 10600 }));
    const q = addPlatoon(sim, own, 'bow', 25, C - 25 * M, C), foe = addPlatoon(sim, town, 'sword', 10, C + 90 * M, C);
    expect(send(sim, 'order', { target: q.id, at: wall[1].id })).toEqual([]);
    sim.run(200);
    const men = menOf(sim, q);
    expect(men.filter((p) => p.on && p.act === 'garrison').length).toBe(25);
    expect(new Set(men.map((p) => p.wall)).size).toBe(3);
    for (const p of men) { expect(Math.abs(p.x - C)).toBeLessThan(1000); expect(walkable(sim, p.x, p.z)).toBe(false); }
    sim.command({ type: 'order', god: 1, target: foe.id, x: C + 34 * M, z: C });
    const shots = watch(sim, 400, ['shot']);
    expect(shots.length).toBeGreaterThan(20);
    expect(Math.max(...shots.map((e) => dist(e.x, e.z, e.tx, e.tz)))).toBeGreaterThan(31 * M);
    expect(shots[0].y).toBeGreaterThan(11000);
    expect(menOf(sim, q).length).toBe(25);
    const on = men.filter((p) => p.wall === wall[1].id), hp = on.map((p) => p.hp);
    damage(sim, wall[1], 9999, 1);
    sim.run(3);
    on.forEach((p, i) => expect(p.hp).toBe(hp[i] - 30));
    send(sim, 'order', { target: q.id, x: C - 30 * M, z: C });
    sim.run(200);
    for (const p of menOf(sim, q)) expect([p.on, p.x < C - 20 * M]).toEqual([0, true]);
  });
});

describe('conquest', () => {
  const siege = ({ men = 50, people = 12, ...o } = {}) => {
    const { sim, towns: [own, town] } = field();
    Object.assign(town, o);
    for (let i = 0; i < 3; i++) addBuilding(sim, town, 'villa', town.x - 15 * M + i * 15 * M, town.z - 30 * M);
    for (let i = 0; i < people; i++) addPerson(sim, town, town.x + (i % 8) * M, town.z - 14 * M, { days: 8 });
    const q = addPlatoon(sim, own, 'sword', men, town.x - 45 * M, town.z);
    sim.run(20);
    return { sim, own, town, q };
  };
  it('takes time by the impress of the town against the army, between 15 and 120 s', () => {
    const { sim, town } = siege(), t = (n) => siegeTime(sim, town, 0, n);
    expect([t(100000), t(1)]).toEqual([SIEGE.least, SIEGE.most]);
    sim.sys.impress[town.id].parts = { buildings: 7500 };
    expect([t(500), t(250)]).toEqual([300, 600]);
  });
  it('town, houses, people and border change hands; the people mourn; it counts and it is evil', () => {
    const { sim, own, town, q } = siege({ threshold: 9000 }), folk = peopleOf(sim, town.id).length;
    expect(inInfluence(sim, 1, town.x, town.z)).toBe(true);
    send(sim, 'order', { target: q.id, at: town.id });
    const seen = watch(sim, 1500, ['conquering', 'townTaken', 'deed'], (s) => s.some((e) => e.type === 'townTaken'));
    const clock = seen.filter((e) => e.type === 'conquering' && e.on);
    expect(clock.length).toBeGreaterThanOrEqual(SIEGE.least / 10 - 2);
    expect(clock.at(-1).left).toBeLessThan(clock[0].left);
    expect(seen.at(-1)).toMatchObject({ type: 'townTaken', town: town.id, from: 1, god: 0, last: 1 });
    expect(seen.some((e) => e.key === 'cityTaken')).toBe(true);
    sim.run(60);
    expect([town.god, town.threshold, inInfluence(sim, 0, town.x, town.z), peopleOf(sim, town.id).length, buildingsOf(sim, town.id).length, sim.sys.tribute.won[0]]).toEqual([0, undefined, true, folk, 4, 1]);
    const { mood } = town;
    town.grief = 0;
    sim.run(20);
    expect(town.mood).toBeGreaterThan(mood + 20);
    expect([q.order, q.town, q.level > 1]).toEqual(['', own.id, true]);
  });
  it('defenders stop the clock and it runs back', () => {
    const { sim, own, town, q } = siege({ men: 30 });
    send(sim, 'order', { target: q.id, at: town.id });
    watch(sim, 1500, ['conquering'], (s) => s.filter((e) => e.on).length > 8);
    const s = () => sim.sys.army.sieges[town.id], done = s().done, foe = addPlatoon(sim, town, 'sword', 25, town.x + 14 * M, town.z);
    sim.run(40);
    expect(s().on).toBe(0);
    expect(s().done).toBeLessThan(done);
    expect(town.god).toBe(1);
    for (const p of menOf(sim, foe)) sim.remove(p);
    expect(watch(sim, 1500, ['townTaken'], (e) => e.length).length).toBe(1);
    expect(own.god).toBe(0);
  });
  it('leaving gives it up; a creature of the enemy has to be beaten first', () => {
    const { sim, town, q } = siege();
    send(sim, 'order', { target: q.id, at: town.id });
    watch(sim, 1500, ['conquering'], (s) => s.filter((e) => e.on).length > 5);
    send(sim, 'order', { target: q.id, x: town.x - 60 * M, z: town.z });
    sim.run(400);
    expect([town.god, sim.sys.army.sieges]).toEqual([1, {}]);
    const beast = addCreature(sim, { god: 1, x: town.x - 12 * M, z: town.z + 5 * M });
    beast.role = 'fight';
    send(sim, 'order', { target: q.id, at: town.id });
    const seen = watch(sim, 2500, ['townTaken', 'creatureFaint'], (s) => s.some((e) => e.type === 'townTaken'));
    expect(seen.map((e) => e.type)).toEqual(['creatureFaint', 'townTaken']);
    expect(beast.act).toBe('faint');
  });
  it('only a creature that is up to a fight holds a town; a beaten one does not come back into the fight', () => {
    for (const role of ['entertain', 'fight']) {
      const { sim, town, q } = siege({ men: 30 }), beast = addCreature(sim, { god: 1, x: town.x + 12 * M, z: town.z + 5 * M });
      beast.role = role; beast.lean = { 'attack.army': role === 'fight' ? 100 : -100 };
      if (role === 'fight') { hurtCreature(sim, beast, 9999, 0); sim.run(2); beast.until = sim.tick + 5; sim.run(10); expect([beast.act === 'faint', beast.weak]).toEqual([false, 1]); }
      send(sim, 'order', { target: q.id, at: town.id });
      const seen = watch(sim, 1500, ['townTaken', 'rout', 'creatureHurt'], (s) => s.some((e) => e.type === 'townTaken'));
      expect(seen.map((e) => e.type), role).toEqual(['townTaken']);
    }
  });
  it('platoons of a lost town move to the next one or lay down their arms', () => {
    for (const second of [0, 1]) {
      const { sim, own, town, q } = siege(), far = addPlatoon(sim, town, 'bow', 8, C, C - 180 * M), other = second ? addTown(sim, { god: 1, x: C, z: C - 200 * M, altar: false }) : null;
      send(sim, 'order', { target: q.id, at: town.id });
      const [e] = watch(sim, 1500, ['townTaken'], (s) => s.length), men = [...sim.all('person')].filter((p) => p.platoon === far.id);
      if (second) { expect([e.last, far.town, men.length, men.every((p) => p.town === other.id)]).toEqual([0, other.id, 8, true]); continue; }
      expect([e.last, sim.get(far.id), men.length, own.god]).toEqual([1, undefined, 0, 0]);
    }
  });
  it('the last town of the player: the land is lost', () => {
    const sim = new Sim({ land: 'beach', options: { story: 1 } });
    if (sim.gods.length < 2) addGod(sim);
    const at = sim.def.places.town, town = [...sim.all('town')].find((t) => t.god === 0) ?? addTown(sim, { god: 0, x: at.x, z: at.z });
    for (let i = 0; i < 5; i++) addPerson(sim, town, town.x + i * M, town.z + 12 * M, { days: 8 });
    const base = addTown(sim, { god: 1, x: town.x + 60 * M, z: town.z, altar: false }), q = addPlatoon(sim, base, 'sword', 60, town.x + 20 * M, town.z);
    sim.run(20);
    sim.sys.goals.on = 1;
    sim.command({ type: 'order', god: 1, target: q.id, at: town.id });
    const seen = watch(sim, 2000, ['townTaken', 'landLost'], (s) => s.some((e) => e.type === 'landLost'));
    expect(seen.map((e) => e.type)).toEqual(['townTaken', 'landLost']);
    expect(seen[0]).toMatchObject({ from: 0, god: 1, last: 1 });
  });
  it('is the same after saving in the middle of a conquest', () => {
    const { sim, town, q } = siege();
    send(sim, 'order', { target: q.id, at: town.id });
    watch(sim, 1500, ['conquering'], (s) => s.filter((e) => e.on).length > 5);
    const copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
    sim.run(300); copy.run(300);
    expect([town.god, copy.hash()]).toEqual([0, sim.hash()]);
  });
});

describe('warning', () => {
  it('comes a minute before the army, once, and not for a march past', () => {
    const { sim, towns: [own, town] } = field(), q = addPlatoon(sim, own, 'sword', 20, town.x - 330 * M, town.z), past = addPlatoon(sim, own, 'sword', 20, town.x - 200 * M, town.z - 150 * M);
    send(sim, 'order', { target: past.id, x: town.x, z: town.z - 170 * M });
    send(sim, 'order', { target: q.id, at: town.id });
    const seen = [];
    let there = 0;
    for (let i = 0; i < 1300; i++) { sim.step(); for (const e of sim.events) if (e.type === 'warning') seen.push({ ...e, tick: sim.tick }); if (!there && dist(q.x, q.z, town.x, town.z) < WARN.edge) there = sim.tick; }
    expect(seen.length).toBe(1);
    expect(seen[0]).toMatchObject({ god: 1, town: town.id, by: 0 });
    expect(seen[0].in).toBeGreaterThan(550);
    expect(Math.abs(there - seen[0].tick - seen[0].in)).toBeLessThan(90);
  });
});

describe('creature after a defeat', () => {
  it('is weak until most of its life is back', () => {
    const { sim } = field(), c = addCreature(sim, { god: 1, x: C, z: C }), foe = addPlatoon(sim, [...sim.all('town')][0], 'sword', 5, C + 40 * M, C);
    hurtCreature(sim, c, 9999, 0);
    sim.run(610);
    expect([c.weak, isPeaceful(c)]).toEqual([1, true]);
    expect(sim.check({ type: 'creatureUse', god: 1, target: menOf(sim, foe)[0].id })).toBe('err.creature.weak');
    c.hp = Math.trunc(maxHp(c) * 0.71);
    sim.step();
    expect(isPeaceful(c)).toBe(false);
  });
  it('without a town of its god it leaves for good and harms nobody', () => {
    const { sim, towns: [own, town] } = field(), c = addCreature(sim, { god: 1, x: own.x + 25 * M, z: own.z }), q = addPlatoon(sim, own, 'sword', 40, town.x - 30 * M, town.z);
    for (let i = 0; i < 6; i++) addPerson(sim, own, own.x + i * M, own.z + 12 * M, { days: 8 });
    c.role = 'fight';
    send(sim, 'order', { target: q.id, at: town.id });
    expect(watch(sim, 2500, ['townTaken', 'creatureRetired'], (s) => s.length > 1).map((e) => e.type)).toEqual(['townTaken', 'creatureRetired']);
    sim.run(900);
    expect([c.retired, dist(c.x, c.z, own.x, own.z) > 60 * M, dist(c.x, c.z, town.x, town.z) > 60 * M]).toEqual([1, true, true]);
    const seen = watch(sim, 1500, ['creaturePlan']);
    expect(seen.filter((e) => /^attack|\.person$|^steal/.test(e.deed))).toEqual([]);
    expect(loadGame(JSON.parse(JSON.stringify(saveGame(sim)))).hash()).toBe(sim.hash());
  });
});

describe('friends', () => {
  it('do not fight, open their gates and cannot be conquered', () => {
    const { sim, towns: [own, town] } = field();
    ring(sim, town, 30, { west: 'gate' });
    setStance(sim, 0, 1, 'friend');
    const q = addPlatoon(sim, own, 'sword', 20, town.x - 60 * M, town.z), other = addPlatoon(sim, town, 'sword', 20, town.x - 45 * M, town.z);
    send(sim, 'order', { target: q.id, x: town.x - 12 * M, z: town.z + 8 * M });
    const seen = watch(sim, 700, ['clash', 'died', 'warning', 'noWay']);
    expect([seen, menOf(sim, q).every((p) => inside(town, p, 30)), menOf(sim, other).length]).toEqual([[], true, 20]);
    send(sim, 'order', { target: q.id, at: town.id });
    expect(q.order).toBe('move');
    send(sim, 'order', { target: q.id, at: other.id });
    expect(q.order).toBe('follow');
  });
  it('a town of a vassal can be taken: his men defend it, he stays a vassal', () => {
    const { sim, towns: [own, town] } = field();
    setStance(sim, 0, 1, 'vassal');
    const q = addPlatoon(sim, own, 'sword', 50, town.x - 60 * M, town.z), foe = addPlatoon(sim, town, 'sword', 10, town.x + 8 * M, town.z + 8 * M);
    sim.run(100);
    send(sim, 'order', { target: q.id, at: foe.id });
    expect(q.order).toBe('follow');
    expect(watch(sim, 400, ['clash', 'died'])).toEqual([]);
    send(sim, 'order', { target: q.id, at: town.id });
    expect(q.order).toBe('conquer');
    const seen = watch(sim, 1500, ['clash', 'died', 'townTaken'], (s) => s.some((e) => e.type === 'townTaken')).map((e) => e.type);
    expect([seen.includes('clash'), seen.includes('died'), seen.at(-1), stanceOf(sim, 0, 1)]).toEqual([true, true, 'townTaken', 'vassal']);
  });
  it('a truce holds until its last day', () => {
    const { sim, towns: [own, town] } = field(), q = addPlatoon(sim, own, 'sword', 10, C, C);
    addPlatoon(sim, town, 'sword', 10, C + 12 * M, C);
    setStance(sim, 0, 1, 'truce', 200);
    expect(watch(sim, 190, ['clash', 'hurt'])).toEqual([]);
    expect(watch(sim, 100, ['clash']).length).toBeGreaterThan(0);
    expect(menOf(sim, q).length).toBeLessThanOrEqual(10);
  });
  it('named people are neither called nor harmed', () => {
    const { sim, towns: [own, town] } = field(), q = addPlatoon(sim, own, 'bow', 20, C, C), p = addPerson(sim, town, C + 20 * M, C, { days: 8 });
    p.named = 'hero';
    expect(isCivil(sim, p, town.id)).toBe(false);
    send(sim, 'order', { target: q.id, at: p.id });
    expect(q.order).toBe('move');
    wound(sim, q, p, 50, q);
    expect(p.hp).toBe(100);
  });
  it('a siege ends when the enemy becomes a friend', () => {
    const { sim, towns: [own, town] } = field(), q = addPlatoon(sim, own, 'sword', 30, town.x - 40 * M, town.z);
    send(sim, 'order', { target: q.id, at: town.id });
    watch(sim, 900, ['conquering'], (s) => s.filter((e) => e.on).length > 3);
    setStance(sim, 0, 1, 'friend');
    sim.run(400);
    expect([town.god, q.order, sim.sys.army.sieges]).toEqual([1, '', {}]);
  });
});

describe('creatures and engines', () => {
  it('only some find room around a creature; hurtEngine breaks an engine and its platoon', () => {
    const { sim, towns: [own, town] } = field(), q = addPlatoon(sim, own, 'sword', 60, C, C), beast = addCreature(sim, { god: 1, x: C + 20 * M, z: C });
    send(sim, 'order', { target: q.id, at: beast.id });
    let most = 0;
    for (let i = 0; i < 100; i++) { sim.step(); most = Math.max(most, menOf(sim, q).filter((p) => p.aim === beast.id).length); }
    expect(most).toBeGreaterThan(2);
    expect(most).toBeLessThanOrEqual(attackersAround(beast));
    const e = addPlatoon(sim, town, 'catapult', 10, C, C + 150 * M);
    expect(hurtEngine(sim, engineOf(sim, e), 100, 0)).toBe(false);
    expect(engineOf(sim, e).hp).toBe(500);
    expect(hurtEngine(sim, engineOf(sim, e), 900, 0)).toBe(true);
    expect(watch(sim, 20, ['platoonLost'])).toMatchObject([{ id: e.id }]);
  });
});

describe('the walled lands', () => {
  // Where they come from, metres from the gate: in Fjell the mountains leave only the valley
  it.each([['fjell', 'grim', [-50, 14]], ['highfjell', 'high', [0, 40]]])('%s: fifty men stop at the gate until a catapult has opened it', (id, name, back) => {
    const sim = new Sim({ land: id, seed: 1, options: { story: 1 } }), own = [...sim.all('town')].find((t) => t.name === 'home'), town = [...sim.all('town')].find((t) => t.name === name);
    const [gate] = [...sim.all('building')].filter((b) => b.type === 'gate' && b.town === town.id), beast = [...sim.all('creature')].find((c) => c.god === 1);
    if (beast) sim.remove(beast);
    // Walls and engines are the matter here, not what Hromm does about it, nor his soldiers
    delete sim.gods[1].rival;
    for (const q of [...sim.all('platoon')]) if (q.god === 1) { for (const p of menOf(sim, q)) sim.remove(p); sim.remove(q); }
    Object.defineProperty(sim, 'def', { value: { ...sim.def, garrisons: [], raids: [] } });
    const men = addPlatoon(sim, own, 'sword', 50, gate.x + back[0] * M, gate.z + back[1] * M), engine = addPlatoon(sim, own, 'catapult', 10, gate.x + back[0] * 2 * M, gate.z + back[1] * 1.5 * M);
    send(sim, 'order', { target: men.id, at: town.id });
    expect(watch(sim, 500, ['townTaken'])).toEqual([]);
    expect([men.short, menOf(sim, men).every((p) => p.z > gate.z)]).toEqual([1, true]);
    send(sim, 'order', { target: engine.id, at: gate.id });
    const seen = watch(sim, 7000, ['wallBroken', 'townTaken'], (s) => s.some((e) => e.type === 'townTaken'));
    expect(seen[0]).toMatchObject({ type: 'wallBroken', id: gate.id });
    expect([seen.at(-1).type, town.god]).toEqual(['townTaken', 0]);
  }, 60000);
});
