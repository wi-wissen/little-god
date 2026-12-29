import { describe, expect, it } from 'vitest';
import { DAY, M, dist } from '../../src/sim/fixed.js';
import { ARMS, ARMY } from '../../src/sim/data/army.js';
import { YEAR } from '../../src/sim/data/people.js';
import { addBuilding, addPerson, peopleOf } from '../../src/sim/town.js';
import { addCreature } from '../../src/sim/systems/creature.js';
import { hurt } from '../../src/sim/systems/people.js';
import { addPlatoon, engineOf, menOf, platoonsOf, strengthAt } from '../../src/sim/systems/army.js';
import { gain } from '../../src/sim/systems/army/fight.js';
import { enlist, isCivil } from '../../src/sim/systems/army/muster.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { battle, field, load, table } from '../../scripts/battle.mjs';
import { nonIntegers } from './integerGuard.js';

const C = 256 * M;
const send = (sim, type, data) => { sim.command({ type, god: 0, ...data }); sim.step(); return sim.events.filter((e) => e.type === 'reject').map((e) => e.code); };
/** Run and collect events of some types. */
function watch(sim, ticks, types, stop) {
  const seen = [];
  for (let i = 0; i < ticks; i++) { sim.step(); for (const e of sim.events) if (types.includes(e.type)) seen.push(e); if (stop?.()) break; }
  return seen;
}
/** Town of god 0 with all war houses and free people. */
function camp({ people = 30, stock = { food: 5000, wood: 5000, ore: 5000 } } = {}) {
  const { sim, towns } = field(), [town] = towns;
  Object.assign(town.stock, stock);
  const houses = ['armoury', 'archery', 'siegeworks'].map((type, i) => addBuilding(sim, town, type, town.x - 20 * M + i * 20 * M, town.z - 30 * M));
  for (let i = 0; i < people; i++) addPerson(sim, town, town.x + (i % 10) * M, town.z + 12 * M + Math.trunc(i / 10) * M, { days: 8 });
  sim.run(2);
  const flag = { town: town.id, x: town.x + 5 * M, z: town.z + 30 * M };
  return { sim, town, enemy: towns[1], houses, flag };
}
const hasMinusZero = (v) => (typeof v === 'number' ? Object.is(v, -0) : !!v && typeof v === 'object' && Object.values(v).some(hasMinusZero));

describe('muster', () => {
  it('calls free adults to the flag and pays 20 ore for each', () => {
    const { sim, town, flag } = camp(), ore = town.stock.ore;
    addPerson(sim, town, town.x, town.z + 14 * M, { days: 1 });
    expect(send(sim, 'muster', { arm: 'sword', size: 20, ...flag })).toEqual([]);
    const [q] = platoonsOf(sim, 0);
    expect(watch(sim, 600, ['mustered'], () => q.ready)).toEqual([{ type: 'mustered', id: q.id, god: 0, arm: 'sword', n: 20, x: q.x, z: q.z }]);
    const men = menOf(sim, q);
    expect([men.length, q.want, q.open, ore - town.stock.ore]).toEqual([20, 20, 0, 400]);
    sim.run(50);
    for (const p of men) { expect([p.job, p.town, sim.tick - p.born >= 18 * YEAR]).toEqual(['soldier', town.id, true]); expect(dist(p.x, p.z, q.x, q.z)).toBeLessThan(15 * M); }
  });
  it('comes together although it is sent off at once, and then goes there', () => {
    const { sim, flag } = camp();
    send(sim, 'muster', { arm: 'sword', size: 15, ...flag });
    const [q] = platoonsOf(sim, 0), to = { x: q.x + 40 * M, z: q.z + 20 * M };
    expect(send(sim, 'order', { target: q.id, ...to })).toEqual([]);
    sim.run(900);
    expect([q.ready, menOf(sim, q).length, q.order]).toEqual([1, 15, '']);
    expect(dist(q.x, q.z, to.x, to.z)).toBeLessThan(6 * M);
  });
  it('leaves disciples and the children alone, and is filled as far as the ore lasts', () => {
    const { sim, town, flag } = camp({ people: 12, stock: { ore: 130 } }), [a, b] = peopleOf(sim, town.id);
    const field = addBuilding(sim, town, 'field', town.x - 30 * M, town.z + 15 * M);
    Object.assign(a, { disciple: 1, job: 'farmer', place: field.id }); b.born = sim.tick - 100;
    send(sim, 'muster', { arm: 'sword', size: 20, ...flag });
    const [q] = platoonsOf(sim, 0);
    sim.run(400);
    expect([menOf(sim, q).length, town.stock.ore, q.ready]).toEqual([6, 10, 0]);
    town.stock.ore += 1000;
    sim.run(400);
    expect([menOf(sim, q).length, a.platoon, b.platoon]).toEqual([10, undefined, undefined]);
  });
  it('knows its limits: house, size, place, number of platoons, people, stock', () => {
    const { sim, town, enemy, houses, flag } = camp(), check = (o) => sim.check({ type: 'muster', god: 0, arm: 'sword', size: 5, ...flag, ...o });
    expect(['spear', 'sword', 'bow', 'catapult'].map((arm) => check({ arm }))).toEqual(['err.army.arm', null, null, null]);
    expect([4, 101, 100, undefined].map((size) => check({ size }))).toEqual(['err.army.size', 'err.army.size', null, 'err.army.size']);
    expect([check({ town: enemy.id }), check({ x: town.x, z: town.z }), check({ x: C })]).toEqual(['err.build.town', 'err.army.place', 'err.influence']);
    for (let i = 0; i < 5; i++) expect(send(sim, 'muster', { arm: 'sword', size: 5, ...flag })).toEqual([]);
    expect([check({}), check({ arm: 'bow' })]).toEqual(['err.army.full', null]);
    town.stock.ore = 24;
    expect(check({ arm: 'bow' })).toBe('err.army.poor');
    town.stock.ore = 5000;
    sim.remove(houses[1]);
    expect(check({ arm: 'bow' })).toBe('err.army.archery');
    for (const p of peopleOf(sim, town.id)) if (!p.platoon) p.disciple = 1;
    expect(sim.check({ type: 'muster', god: 0, arm: 'catapult', ...flag })).toBe('err.army.people');
  });
  it('builds one engine at a time with a crew of ten', () => {
    const { sim, town, flag } = camp(), { wood, ore } = town.stock;
    send(sim, 'muster', { arm: 'catapult', ...flag });
    const [q] = platoonsOf(sim, 0);
    expect(sim.check({ type: 'muster', god: 0, arm: 'catapult', ...flag })).toBe('err.army.engine');
    expect(sim.check({ type: 'order', god: 0, target: q.id, x: C, z: C })).toBe('err.army.unready');
    expect(watch(sim, 1500, ['mustered'], () => q.ready).length).toBe(1);
    expect([menOf(sim, q).length, engineOf(sim, q).hp, wood - town.stock.wood, ore - town.stock.ore]).toEqual([10, 600, 1000, 500]);
    expect(sim.check({ type: 'muster', god: 0, arm: 'catapult', ...flag })).toBe(null);
  });
  it('disband gives the people back, not the ore', () => {
    const { sim, town, flag } = camp();
    send(sim, 'muster', { arm: 'bow', size: 10, ...flag });
    sim.run(400);
    const [q] = platoonsOf(sim, 0), men = menOf(sim, q), { ore } = town.stock;
    men[0].hp = 30;
    expect(send(sim, 'disband', { target: q.id })).toEqual([]);
    expect([platoonsOf(sim, 0).length, town.stock.ore, men[0].hp, men[1].hp]).toEqual([0, ore, 50, 100]);
    for (const p of men) expect([p.platoon, p.job === 'soldier']).toEqual([undefined, false]);
    sim.run(100);
    for (const p of men) expect(['march', 'rest', 'muster', 'held']).not.toContain(p.act);
  });
  it('merges platoons of the same arm, the one that receives keeps its level; never engines', () => {
    const { sim, towns } = field(), [t] = towns, a = addPlatoon(sim, t, 'sword', 10, C, C, { level: 3 }), b = addPlatoon(sim, t, 'sword', 8, C + 20 * M, C), c = addPlatoon(sim, t, 'bow', 5, C, C + 30 * M);
    const e = addPlatoon(sim, t, 'catapult', 10, C, C - 30 * M), f = addPlatoon(sim, t, 'catapult', 10, C, C - 50 * M);
    expect([[a, c], [e, f], [a, a]].map(([p, w]) => sim.check({ type: 'mergeTroops', god: 0, target: p.id, with: w.id }))).toEqual(['err.army.merge', 'err.army.merge', 'err.army.platoon']);
    send(sim, 'mergeTroops', { target: b.id, with: a.id });
    expect([sim.get(b.id), menOf(sim, a).length, a.level, a.want]).toEqual([undefined, 18, 3, 18]);
    for (const p of menOf(sim, a)) expect([p.hp, p.maxHp]).toEqual([116, 116]);
    sim.run(200);
    for (const p of menOf(sim, a)) expect(dist(p.x, p.z, a.x, a.z)).toBeLessThan(15 * M);
  });
  it('a linked platoon goes along and stays a platoon of its own', () => {
    const { sim, towns } = field(), a = addPlatoon(sim, towns[0], 'sword', 10, C - 60 * M, C), b = addPlatoon(sim, towns[0], 'bow', 10, C - 60 * M, C + 20 * M);
    expect(send(sim, 'link', { target: b.id, with: a.id })).toEqual([]);
    expect(sim.check({ type: 'link', god: 0, target: a.id, with: b.id })).toBe('err.army.link');
    send(sim, 'order', { target: a.id, x: C, z: C - 40 * M });
    sim.run(500);
    expect([a.order, dist(a.x, a.z, C, C - 40 * M) < M, b.order, dist(b.x, b.z, a.x, a.z) < 22 * M, menOf(sim, b).length]).toEqual(['', true, 'follow', true, 10]);
    send(sim, 'link', { target: b.id, with: 0 });
    expect([b.link, b.order]).toEqual([0, '']);
  });
});

describe('service', () => {
  it('soldiers neither work nor age, eat twice as much and sleep in two watches beside the flag', () => {
    const { sim, towns: [t] } = field(), q = addPlatoon(sim, t, 'sword', 20, t.x, t.z + 30 * M), men = menOf(sim, q), civil = addPerson(sim, t, t.x, t.z + 12 * M, { days: 8 });
    const age = men.map((p) => sim.tick - p.born), { food } = t.stock;
    sim.run(DAY * 4 / 5 - 100);
    expect(men.filter((p) => p.act === 'rest').length).toBe(0);
    sim.run(200);
    const first = men.filter((p) => p.act === 'rest').map((p) => p.id);
    expect(first.length).toBeGreaterThan(5);
    sim.run(500);
    const second = men.filter((p) => p.act === 'rest').map((p) => p.id);
    expect(second.length).toBeGreaterThan(5);
    expect(second.some((id) => first.includes(id))).toBe(false);
    sim.run(DAY / 5 + DAY - 600);
    men.forEach((p, i) => { expect(p.job).toBe('soldier'); expect(Math.abs(sim.tick - p.born - age[i])).toBeLessThanOrEqual(10); });
    const each = (food - t.stock.food) / 21;
    expect(sim.get(civil.id)).toBe(civil);
    expect(each).toBeGreaterThan(33); // two days: 40, a little is still in the stomach
    expect(each).toBeLessThan(42);
  });
  it('a soldier who was carried away comes back to the flag', () => {
    const { sim, towns: [t] } = field(), q = addPlatoon(sim, t, 'sword', 8, t.x, t.z + 25 * M), [p] = menOf(sim, q);
    send(sim, 'hand', { x: p.x, z: p.z });
    send(sim, 'grab', { target: p.id });
    expect(p.act).toBe('held');
    send(sim, 'hand', { x: t.x + 30 * M, z: t.z });
    send(sim, 'release', { x: t.x + 30 * M, y: 5300, z: t.z, vx: 0, vy: 0, vz: 0 });
    sim.run(200);
    expect([p.platoon, p.job, dist(p.x, p.z, q.x, q.z) < 6 * M]).toEqual([q.id, 'soldier', true]);
  });
});

describe('march', () => {
  it('goes in rows, on walkable ground, around the water', () => {
    const { sim, towns } = field();
    for (let z = 100; z < 145; z++) for (let x = 126; x <= 132; x++) sim.terrain.heights[z * 257 + x] = -3000;
    sim.terrain.version++;
    const q = addPlatoon(sim, towns[0], 'sword', 60, C - 40 * M, C);
    send(sim, 'order', { target: q.id, x: C + 45 * M, z: C });
    for (let i = 0; i < 900 && q.order; i++) { sim.step(); if (i % 5 === 0) for (const p of menOf(sim, q)) if (sim.terrain.isWater(p.x, p.z)) throw new Error('wet feet'); }
    sim.run(60);
    expect([q.order, q.x, q.z]).toEqual(['', C + 45 * M, C]);
    const places = new Set(menOf(sim, q).map((p) => `${Math.round(p.x / 500)}/${Math.round(p.z / 500)}`));
    expect(places.size).toBeGreaterThan(55);
    for (const p of menOf(sim, q)) expect(dist(p.x, p.z, q.x, q.z)).toBeLessThan(16 * M);
  });
  it('orders are read from what stands at the place', () => {
    const { sim, towns } = field(), q = addPlatoon(sim, towns[0], 'sword', 10, C, C), e = addPlatoon(sim, towns[0], 'catapult', 10, C, C + 20 * M), foe = addPlatoon(sim, towns[1], 'bow', 5, C + 90 * M, C + 90 * M);
    const wall = addBuilding(sim, towns[1], 'wall', C + 60 * M, C), own = addBuilding(sim, towns[0], 'wall', C - 60 * M, C), hut = addBuilding(sim, towns[1], 'hut', C + 60 * M, C + 20 * M);
    const beast = addCreature(sim, { god: 0, x: C - 20 * M, z: C });
    const to = (p, at) => { send(sim, 'order', { target: p.id, at: at.id }); return sim.events.find((v) => v.type === 'reject')?.code ?? [p.order, p.target]; };
    expect([to(q, foe), to(q, menOf(sim, foe)[2]), to(q, hut), to(q, towns[1])[0], to(q, own), to(q, beast), to(q, e)]).toEqual([['attack', foe.id], ['attack', foe.id], ['attack', hut.id], 'conquer', ['garrison', own.id], ['follow', beast.id], ['follow', e.id]]);
    expect([to(q, wall), to(e, towns[1]), to(e, wall), to(e, own)]).toEqual(['err.army.wall', 'err.army.centre', ['siege', wall.id], ['move', 0]]);
    expect(sim.check({ type: 'order', god: 1, target: q.id, x: C, z: C })).toBe('err.army.platoon');
  });
});

describe('fighting', () => {
  it('equal costs: the table of the arms holds', () => {
    expect(table(2).filter((r) => r.ok !== 'yes')).toEqual([]);
  });
  it('is fair: neither the first nor the second in the list has an advantage', () => {
    let first = 0;
    for (let seed = 1; seed <= 20; seed++) if (battle(['bow', 20], ['bow', 20], { away: 30, seed }).winner === 0) first++;
    expect(first).toBeGreaterThan(4);
    expect(first).toBeLessThan(16);
    // Swordsmen need no luck: whoever comes first wins now and then, and always closely
    let wins = 0, n = 0, more = 0;
    for (let away = 5; away <= 60; away += 5) for (const swap of [0, 1]) { const r = battle(['sword', 20], ['sword', 20], { away, swap }); n++; if (r.winner === swap) wins++; more += r.left[swap] - r.left[1 - swap]; }
    expect(wins).toBeGreaterThan(n / 5);
    expect(wins).toBeLessThan((n * 4) / 5);
    expect(Math.abs(more / n)).toBeLessThan(3);
  });
  it('never many against one, and on to the next enemy beside them', () => {
    const { sim, towns } = field(), q = addPlatoon(sim, towns[0], 'sword', 46, C, C), foe = addPlatoon(sim, towns[1], 'bow', 14, C + 45 * M, C);
    send(sim, 'order', { target: q.id, x: C + 90 * M, z: C });
    let most = 0, i = 0;
    for (; i < 400 && foe.order !== 'flee' && sim.get(foe.id) === foe; i++) {
      sim.step();
      const n = {};
      for (const p of menOf(sim, q)) if (p.aim) most = Math.max(most, n[p.aim] = (n[p.aim] ?? 0) + 1);
    }
    expect(most).toBeGreaterThan(1);
    expect(most).toBeLessThanOrEqual(ARMY.around);
    // Beaten, although only a few of them stood within the circle of the flag
    expect(i).toBeLessThan(250);
    expect(menOf(sim, q).length).toBeGreaterThan(25);
  });
  it('defends itself, pursues a little and returns', () => {
    const { sim, towns } = field(), q = addPlatoon(sim, towns[0], 'sword', 30, C, C), foe = addPlatoon(sim, towns[1], 'sword', 6, C + 25 * M, C);
    expect(watch(sim, 300, ['clash']).length).toBeGreaterThan(0);
    let far = 0;
    for (let i = 0; i < 1200; i++) { sim.step(); for (const p of menOf(sim, q)) far = Math.max(far, dist(p.x, p.z, q.x, q.z)); }
    expect([q.x, q.z, q.order, sim.get(foe.id) === foe && menOf(sim, foe).length > 5]).toEqual([C, C, '', false]);
    expect(far).toBeLessThan(ARMS.sword.sight + 2 * ARMY.pursue);
    for (const p of menOf(sim, q)) expect(dist(p.x, p.z, q.x, q.z)).toBeLessThan(15 * M);
  });
  it('an order to go breaks off the fight', () => {
    const { sim, towns } = field(), q = addPlatoon(sim, towns[0], 'sword', 20, C, C), foe = addPlatoon(sim, towns[1], 'sword', 20, C + 12 * M, C);
    sim.run(40);
    expect(q.busy).toBe(1);
    send(sim, 'order', { target: q.id, x: C - 90 * M, z: C });
    sim.run(100);
    expect(q.x).toBeLessThan(C - 20 * M);
    expect(foe.x).toBe(C + 12 * M);
  });
  it('soldiers die in battle, which is no evil deed; slain citizens are', () => {
    const { sim, towns } = field(), q = addPlatoon(sim, towns[0], 'sword', 30, C, C);
    addPlatoon(sim, towns[1], 'sword', 10, C + 10 * M, C);
    const died = watch(sim, 200, ['died', 'fell', 'deed']);
    expect(died.filter((e) => e.type === 'died' && e.cause === 'battle').length).toBeGreaterThan(3);
    expect(died.filter((e) => e.type === 'fell' && e.by === 0).length).toBeGreaterThan(3);
    expect(sim.gods[0].alignment).toBe(0);
    const poor = addPerson(sim, towns[1], q.x + 15 * M, q.z + 10 * M, { days: 8 });
    send(sim, 'order', { target: q.id, at: poor.id });
    const seen = watch(sim, 300, ['died', 'deed'], () => !sim.get(poor.id));
    expect(seen.find((e) => e.id === poor.id)).toMatchObject({ cause: 'slain', by: 0 });
    expect(seen.find((e) => e.key === 'killed')).toBeTruthy();
  });
  it('levels: +8 % life and damage each, up to ten; weak enemies teach nothing', () => {
    const { sim, towns } = field(), q = addPlatoon(sim, towns[0], 'sword', 10, C, C), seen = [];
    gain(sim, q, 3000);
    seen.push(...sim.events.filter((e) => e.type === 'levelUp').map((e) => e.level));
    expect([q.level, q.xp, menOf(sim, q)[0].hp, seen]).toEqual([3, 0, 116, [2, 3]]);
    gain(sim, q, 1000000);
    expect([q.level, q.xp]).toEqual([10, 0]);
    const kills = (level, foes) => {
      const f = field(), a = addPlatoon(f.sim, f.towns[0], 'sword', 40, C, C, { level }), b = addPlatoon(f.sim, f.towns[1], 'sword', 10, C + 6 * M, C, { level: foes });
      f.sim.run(150);
      expect(menOf(f.sim, b).length).toBeLessThan(10);
      return a.xp + (a.level - level) * 1000;
    };
    expect(kills(5, 5)).toBeGreaterThan(0);
    expect(kills(5, 2)).toBe(0);
  });
  it('arrows are reported with their arc and burn from level seven on', () => {
    const shots = (level) => {
      const { sim, towns } = field(), q = addPlatoon(sim, towns[0], 'bow', 20, C, C, { level }), hut = addBuilding(sim, towns[1], 'hut', C + 30 * M, C);
      addPlatoon(sim, towns[1], 'sword', 20, C + 28 * M, C + 14 * M);
      const seen = watch(sim, 60, ['shot']);
      if (level < 7) expect(sim.check({ type: 'order', god: 0, target: q.id, at: hut.id })).toBe('err.army.arrows');
      else { for (const p of menOf(sim, platoonsOf(sim, 1)[0])) sim.remove(p); send(sim, 'order', { target: q.id, at: hut.id }); expect(watch(sim, 300, ['fire']).length).toBeGreaterThan(0); }
      return seen;
    };
    const plain = shots(1);
    expect(plain.length).toBeGreaterThan(20);
    expect(plain[0]).toMatchObject({ arm: 'bow', god: 0, fire: 0 });
    for (const k of ['x', 'y', 'z', 'tx', 'ty', 'tz']) expect(Number.isSafeInteger(plain[0][k])).toBe(true);
    expect(shots(7)[0].fire).toBe(1);
  });
  it('a dome catches arrows from outside', () => {
    const { sim, towns } = field(), q = addPlatoon(sim, towns[0], 'bow', 10, C, C), foe = addPlatoon(sim, towns[1], 'bow', 10, C + 26 * M, C);
    sim.add({ kind: 'miracle', type: 'shield', mode: 'pour', x: foe.x + 4 * M, z: foe.z, rot: 0, r: 14 * M, hp: 100000, god: 1, from: sim.tick, until: sim.tick + 5000 });
    const seen = watch(sim, 150, ['shieldHit', 'hurt']);
    expect(seen.some((e) => e.type === 'shieldHit')).toBe(true);
    expect(menOf(sim, foe).every((p) => p.hp === 60)).toBe(true);
    expect(menOf(sim, q).some((p) => p.hp < 60)).toBe(true);
  });
  it('fights a creature until it faints', () => {
    const { sim, towns } = field(), q = addPlatoon(sim, towns[0], 'sword', 40, C, C), beast = addCreature(sim, { god: 1, x: C + 20 * M, z: C });
    send(sim, 'order', { target: q.id, at: beast.id });
    expect(watch(sim, 900, ['creatureFaint'], () => beast.act === 'faint').length).toBe(1);
    sim.run(20);
    expect([q.order, q.xp > 0]).toEqual(['', true]);
  });
});

describe('courage', () => {
  it('losses and bad odds make them flee, and out of danger they rally', () => {
    const { sim, towns } = field(), q = addPlatoon(sim, towns[0], 'sword', 20, C, C);
    addPlatoon(sim, towns[1], 'sword', 60, C + 25 * M, C);
    const seen = watch(sim, 2500, ['rout', 'rally', 'platoonLost'], () => q.order === '' && sim.tick > 1200);
    expect(seen[0]).toMatchObject({ type: 'rout', id: q.id });
    expect(seen.some((e) => e.type === 'rally' && e.id === q.id)).toBe(true);
    expect(q.x).toBeLessThan(C - 30 * M);
    expect(menOf(sim, q).length).toBeGreaterThan(0);
  });
  it('does not listen while fleeing; an own creature beside it lifts the courage', () => {
    const { sim, towns } = field(), q = addPlatoon(sim, towns[0], 'sword', 20, C, C), o = addPlatoon(sim, towns[0], 'sword', 20, C, C + 150 * M);
    q.order = 'flee';
    expect(sim.check({ type: 'order', god: 0, target: q.id, x: C, z: C })).toBe('err.army.flee');
    q.order = '';
    addCreature(sim, { god: 0, x: C + 10 * M, z: C });
    sim.run(300);
    expect(q.mood).toBeGreaterThan(o.mood);
  });
  it('a foreign creature that only entertains or looks around frightens nobody', () => {
    const mood = (role, act) => { const { sim, towns } = field(), q = addPlatoon(sim, towns[0], 'sword', 10, C, C), c = addCreature(sim, { god: 1, x: C + 30 * M, z: C, grow: 800 }); for (let i = 0; i < 300; i++) { Object.assign(c, { role, act: '', until: sim.tick + 50 }); sim.step(); } return [q.mood < 60, q.order]; };
    expect(mood('entertain')).toEqual([false, '']);
    expect(mood('free')).toEqual([false, '']);
    expect(mood('fight')).not.toEqual([false, '']);
  });
  it('a platoon that is wiped out is lost', () => {
    const { sim, towns } = field(), q = addPlatoon(sim, towns[0], 'sword', 5, C, C);
    for (const p of menOf(sim, q)) hurt(sim, p, 999, 'battle', 1);
    expect(watch(sim, 20, ['platoonLost'])).toMatchObject([{ id: q.id, god: 0, why: 'fallen' }]);
    expect(sim.count('platoon')).toBe(0);
  });
});

describe('for the others', () => {
  it('strengthAt counts soldiers by life and level, engines and creatures', () => {
    const { sim, towns } = field(), q = addPlatoon(sim, towns[0], 'sword', 20, C, C);
    expect([strengthAt(sim, 0, C, C, 30 * M), strengthAt(sim, 1, C, C, 30 * M), strengthAt(sim, 0, C + 100 * M, C, 30 * M)]).toEqual([200, 0, 0]);
    for (const p of menOf(sim, q)) p.hp = 50;
    expect(strengthAt(sim, 0, C, C, 30 * M)).toBe(100);
    addPlatoon(sim, towns[0], 'catapult', 10, C, C);
    expect(strengthAt(sim, 0, C, C, 30 * M)).toBe(180);
    addCreature(sim, { god: 0, x: C, z: C });
    expect(strengthAt(sim, 0, C, C, 30 * M)).toBe(280);
  });
  it('continues identically after saving in the middle of a battle, with whole numbers and no −0', () => {
    const { sim, towns } = field(5);
    const mine = [addPlatoon(sim, towns[0], 'sword', 30, C - 30 * M, C), addPlatoon(sim, towns[0], 'bow', 25, C - 40 * M, C + 20 * M), addPlatoon(sim, towns[0], 'catapult', 10, C - 50 * M, C - 20 * M)];
    const theirs = [addPlatoon(sim, towns[1], 'sword', 30, C + 30 * M, C + 5 * M, { level: 8 }), addPlatoon(sim, towns[1], 'bow', 25, C + 40 * M, C + 20 * M, { level: 7 })];
    addBuilding(sim, towns[1], 'gate', C + 15 * M, C, 1024); addBuilding(sim, towns[1], 'wall', C + 15 * M, C + 10 * M, 1024);
    addCreature(sim, { god: 1, x: C + 50 * M, z: C });
    mine.forEach((q, i) => sim.command({ type: 'order', god: 0, target: q.id, at: theirs[i % 2].id }));
    sim.run(3);
    for (let k = 0; k < 7; k++) {
      sim.run(83);
      const json = JSON.stringify(saveGame(sim)), copy = loadGame(JSON.parse(json));
      expect(nonIntegers(JSON.parse(json).state)).toEqual([]);
      expect([...sim.entities.values()].filter(hasMinusZero)).toEqual([]);
      expect(hasMinusZero(sim.sys)).toBe(false);
      expect(copy.hash()).toBe(sim.hash());
      copy.run(120);
      const same = loadGame(JSON.parse(json));
      same.run(60); same.run(60);
      expect(same.hash()).toBe(copy.hash());
      if (k === 2) { sim.run(120); expect(sim.hash()).toBe(copy.hash()); }
    }
  });
  it('is fast enough: 2 × 200 soldiers and 300 villagers', () => {
    // Generous, because other tests run beside this one; `node scripts/battle.mjs` measures alone (goal: 1.5 ms)
    expect(Math.min(load(), load(), load())).toBeLessThan(4);
  });
  it('enlist takes single people of a town', () => {
    const { sim, town } = camp({ people: 3 }), q = addPlatoon(sim, town, 'sword', 5, town.x, town.z + 30 * M), p = peopleOf(sim, town.id).find((o) => isCivil(sim, o, town.id));
    enlist(sim, q, p);
    expect(menOf(sim, q).length).toBe(6);
  });
});
