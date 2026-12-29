// Rules of the handbook, one test or more for each.

import { describe, expect, it } from 'vitest';
import { DAY, M, dist } from '../../src/sim/fixed.js';
import { CREATURE, DEEDS } from '../../src/sim/data/creature.js';
import { MIRACLES } from '../../src/sim/data/miracles.js';
import { PEOPLE, YEAR } from '../../src/sim/data/people.js';
import { addGod } from '../../src/sim/gods.js';
import { Sim } from '../../src/sim/sim.js';
import { addBuilding, addPerson, addTown, buildingsOf, peopleOf } from '../../src/sim/town.js';
import { addPlatoon, headOf, menOf, platoonsOf } from '../../src/sim/systems/army.js';
import { addCreature, strength } from '../../src/sim/systems/creature.js';
import { choose, liking } from '../../src/sim/systems/creature/mind.js';
import { addPile, plantRock, plantTree } from '../../src/sim/systems/flora.js';
import { impressOf } from '../../src/sim/systems/impress.js';
import { makeDisciple } from '../../src/sim/work.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { field } from '../../scripts/battle.mjs';
import { smallTown } from './towns.js';
import { nonIntegers } from './integerGuard.js';

const C = 256 * M;
const send = (sim, type, more = {}) => { sim.command({ type, god: 0, ...more }); sim.step(); return sim.events.find((e) => e.type === 'reject')?.code ?? null; };
const until = (sim, fn, max = 3000) => { for (let i = 0; i < max; i++) { sim.step(); if (fn()) return true; } return false; };
function beast(more = {}) {
  const w = smallTown({ people: 0, ...more }), c = addCreature(w.sim, { god: 0, species: 'lion', name: 'Bo', x: w.at.x + 22 * M, z: w.at.z + 22 * M, grow: 500 });
  Object.assign(c.needs, { food: 1000, rest: 1000, fun: 1000 });
  return { ...w, c };
}

describe('15 a role goes before what was learned', () => {
  it('a creature taught never to fight fights as a soldier, and is peaceful again when it is free', () => {
    const { sim, c, at } = beast(), foe = addGod(sim), fights = Object.keys(DEEDS).filter((d) => d.startsWith('attack.'));
    for (const d of fights) c.lean[d] = -100;
    const other = addCreature(sim, { god: foe.id, species: 'cow', name: 'Mu', x: at.x + 40 * M, z: at.z + 22 * M });
    for (const d of fights) other.lean[d] = -100; // it does not begin either
    const blows = () => { let n = 0; for (let i = 0; i < 900; i++) { sim.step(); for (const e of sim.events) if ((e.type === 'blow' && e.id === c.id) || e.type === 'duel') n++; } return n; };
    expect(liking(sim, c, 'attack.creature')).toBe(0);
    expect(blows()).toBe(0);
    send(sim, 'creatureRole', { role: 'fight' });
    // as eager as one that never learned anything about it
    const taught = liking(sim, c, 'attack.creature');
    c.lean = {};
    expect(taught).toBe(liking(sim, c, 'attack.creature'));
    for (const d of fights) c.lean[d] = -100;
    expect(blows()).toBeGreaterThan(0);
    // what it has learned is kept for later
    expect(c.lean['attack.creature']).toBe(-100);
    send(sim, 'creatureRole', { role: 'free' });
    expect(liking(sim, c, 'attack.creature')).toBe(0);
  });
  it('holds for every role, praise still adds to it, and "never" does not interrupt the work of the role', () => {
    const { sim, c } = beast();
    for (const role of CREATURE.roles.slice(1)) for (const deed in DEEDS) if (DEEDS[deed].roles.includes(role) && !DEEDS[deed].unlock && !DEEDS[deed].species) {
      c.role = role; c.lean = { [deed]: -100 };
      const never = liking(sim, c, deed);
      c.lean = { [deed]: 100 };
      expect([deed, never > 0, liking(sim, c, deed) > never]).toEqual([deed, true, true]);
    }
    c.lean = {}; c.role = 'entertain'; c.needs.fun = 0;
    addPerson(sim, [...sim.all('town')][0], c.x + 6 * M, c.z, { days: 8 });
    expect(until(sim, () => c.act === 'dance' || c.act === 'greet')).toBe(true);
    const { act } = c;
    c.lean[act] = -100;
    expect(c.act).toBe(act);
  });
  it('meals are nobody\'s trade: what it never eats, it does not eat in a role either', () => {
    const { sim, c, at } = beast();
    addPile(sim, at.x + 24 * M, at.z + 24 * M, 'food', 500);
    c.role = 'fight'; c.needs.food = 200; c.lean['eat.food'] = -100;
    for (let i = 0; i < 40; i++) expect(choose(sim, c)?.deed).not.toBe('eat.food');
  });
});

describe('16 linked platoons act together and can be separated, merged ones cannot', () => {
  const three = () => { const { sim, towns } = field(), at = (z) => [C - 90 * M, C + z * M], a = addPlatoon(sim, towns[0], 'bow', 10, ...at(0)), b = addPlatoon(sim, towns[0], 'sword', 10, ...at(18)), c = addPlatoon(sim, towns[0], 'sword', 10, ...at(36)); send(sim, 'link', { target: b.id, with: a.id }); send(sim, 'link', { target: c.id, with: b.id }); return { sim, towns, a, b, c }; };
  it('an order to any of them moves all, and none of them drops out', () => {
    const { sim, a, b, c } = three();
    expect([headOf(sim, a), headOf(sim, b), headOf(sim, c)]).toEqual([a, a, a]);
    expect(send(sim, 'order', { target: c.id, x: C, z: C - 20 * M })).toBe(null);
    expect([a.order, b.order, c.order, b.link, c.link]).toEqual(['move', 'follow', 'follow', a.id, b.id]);
    sim.run(700);
    expect(dist(a.x, a.z, C, C - 20 * M)).toBeLessThan(M);
    for (const q of [b, c]) expect(dist(q.x, q.z, a.x, a.z)).toBeLessThan(45 * M);
  });
  it('they attack together: swords go up to the enemy that the archers in front shoot at', () => {
    const { sim, towns, a, b, c } = three(), foe = addPlatoon(sim, towns[1], 'sword', 40, C, C, { level: 4 }), hit = new Set();
    send(sim, 'order', { target: b.id, at: foe.id });
    expect([a.order, a.target]).toEqual(['attack', foe.id]);
    for (let i = 0; i < 700 && sim.get(foe.id); i++) { sim.step(); for (const q of [a, b, c]) if (sim.get(q.id) && menOf(sim, q).some((p) => p.act === 'fight' || p.act === 'shoot')) hit.add(q.id); }
    expect([...hit].sort((x, y) => x - y)).toEqual([a.id, b.id, c.id]);
  });
  it('separated they take orders of their own; a merged platoon is one for good', () => {
    const { sim, a, b, c } = three();
    expect(send(sim, 'link', { target: b.id, with: 0 })).toBe(null);
    send(sim, 'order', { target: b.id, x: C, z: C });
    expect([a.order, b.order, b.link, c.link]).toEqual(['', 'move', 0, b.id]);
    send(sim, 'link', { target: c.id, with: 0 });
    send(sim, 'mergeTroops', { target: c.id, with: b.id });
    expect([sim.get(c.id), menOf(sim, b).length, platoonsOf(sim, 0).length]).toEqual([undefined, 20, 2]);
    // there is nothing left that could be untied
    send(sim, 'link', { target: b.id, with: 0 });
    expect([menOf(sim, b).length, platoonsOf(sim, 0).length]).toEqual([20, 2]);
    expect(send(sim, 'link', { target: c.id, with: 0 })).toBe('err.army.platoon');
  });
  it('is the same after saving in the middle of it', () => {
    const { sim, towns, b } = three(), foe = addPlatoon(sim, towns[1], 'sword', 20, C, C);
    send(sim, 'order', { target: b.id, at: foe.id });
    sim.run(150);
    const copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
    sim.run(200); copy.run(200);
    expect(copy.hash()).toBe(sim.hash());
    expect(nonIntegers(sim)).toEqual([]);
  });
});

describe('17 children and old people become no disciples', () => {
  it('wherever they are put down', () => {
    const { sim, town, at } = smallTown({ people: 0 }), x = at.x + 36 * M, z = at.z, plot = addBuilding(sim, town, 'field', x, z);
    const tree = plantTree(sim, x, z + 40 * M, { size: 900 });
    for (const [years, job] of [[10, ''], [17, ''], [19, 'farmer'], [79, 'farmer'], [81, '']]) {
      const p = addPerson(sim, town, plot.x, plot.z, { days: 8 });
      p.born = sim.tick - years * YEAR;
      expect([years, makeDisciple(sim, p, plot.x, plot.z), !!p.disciple]).toEqual([years, job, !!job]);
      sim.move(p, tree.x + M, tree.z);
      if (!job) expect([makeDisciple(sim, p, p.x, p.z), !!p.disciple]).toEqual(['', false]);
      sim.remove(p);
    }
  });
  it('who grows old in service finishes the day and leaves the place to others', () => {
    const { sim, town, at } = smallTown({ people: 0 }), plot = addBuilding(sim, town, 'field', at.x + 36 * M, at.z), p = addPerson(sim, town, plot.x, plot.z, { days: 8 });
    expect(makeDisciple(sim, p, p.x, p.z)).toBe('farmer');
    p.born = sim.tick - PEOPLE.oldAt + 50;
    sim.run(DAY + 400);
    expect([p.disciple, p.job, p.place]).toEqual([0, '', 0]);
  });
});

describe('18 poured water', () => {
  /** Pour for as long as it lasts; the hand moves by `step` mm a tick. */
  function pour(step) {
    const { sim, town, at } = smallTown({ people: 0 }), x = at.x + 20 * M, z = at.z + 30 * M;
    for (const b of buildingsOf(sim, town.id)) if (dist(b.x, b.z, x, z) < 25 * M && b.type !== 'centre') sim.remove(b);
    sim.gods[0].mana = 20000;
    const near = plantTree(sim, x + 2 * M, z, { size: 200 }), side = plantTree(sim, x + 4 * M, z + 8 * M, { size: 200 });
    send(sim, 'prepare', { miracle: 'water' });
    expect(send(sim, 'miracle', { mode: 'pour', x, z })).toBe(null);
    let r = 0;
    const { hand } = sim.gods[0];
    for (let i = 0; i < 60; i++) { const [m] = sim.all('miracle'); if (m) r = m.r; hand.x = x + step * i * (i % 2 ? 1 : 0); sim.step(); }
    return { r, near: near.size, side: side.size, sim };
  }
  it('is strong on a small spot; with a moving hand it reaches farther and gives less to each', () => {
    const [a, b] = MIRACLES.water.pour.r, still = pour(0), moved = pour(150);
    expect(still.r).toBe(a); expect(still.side).toBeLessThan(205); // grows a little by itself
    expect(moved.r).toBeGreaterThan(a + M); expect(moved.r).toBeLessThanOrEqual(b);
    expect(still.near).toBeGreaterThan(moved.near); expect(moved.near).toBeGreaterThan(200); expect(moved.side).toBeGreaterThan(230);
    expect(nonIntegers(moved.sim)).toEqual([]);
  });
});

describe('19 what makes the creature strong and cheerful', () => {
  it('lifting and throwing rocks makes it stronger', () => {
    const { sim, c } = beast(), rock = plantRock(sim, c.x + 6 * M, c.z, { ore: 0 }), before = c.muscle, was = strength(c);
    expect(send(sim, 'creatureUse', { target: rock.id, deed: 'throw.rock' })).toBe(null);
    expect(until(sim, () => sim.events.some((e) => e.type === 'thrown' && e.by === c.id))).toBe(true);
    expect([c.muscle, strength(c) > was]).toEqual([before + CREATURE.lift, true]);
  });
  it('playing, stroking, being nudged and being fed raise its mood', () => {
    const { sim, c } = beast(), rock = plantRock(sim, c.x + 6 * M, c.z, { ore: 0 });
    c.needs.fun = 300;
    send(sim, 'stroke', { amount: 100 });
    expect(c.needs.fun).toBe(300 + CREATURE.pet);
    sim.run(20); c.needs.fun = 300;
    send(sim, 'creatureNudge');
    expect(c.needs.fun).toBe(300 + CREATURE.nudge.fun);
    sim.run(100); c.needs.fun = 300;
    send(sim, 'creatureUse', { target: rock.id, deed: 'play' });
    let before = 0;
    expect(until(sim, () => { if (sim.events.some((e) => e.type === 'creatureDeed' && e.deed === 'play')) return true; before = c.needs.fun; return false; })).toBe(true);
    expect(c.needs.fun).toBeGreaterThan(before + 100);
  });
  it('a meal it takes by itself is only a meal, one from the hand is a treat', () => {
    const meal = (given) => {
      const { sim, c } = beast();
      c.needs.food = 400; c.needs.fun = 300;
      const p = addPile(sim, c.x + 5 * M, c.z, 'food', 400);
      let before = 0;
      if (given) { const at = { x: p.x, z: p.z }; send(sim, 'hand', at); send(sim, 'grab', { target: p.id }); expect(send(sim, 'release', { ...at, y: 0, vx: 0, vy: 0, vz: 0 })).toBe(null); } else send(sim, 'creatureUse', { target: p.id, deed: 'eat.food' });
      expect(until(sim, () => { if (sim.events.some((e) => e.type === 'creatureDeed' && e.deed === 'eat.food')) return true; before = c.needs.fun; return false; })).toBe(true);
      expect(c.needs.food).toBeGreaterThan(700);
      return c.needs.fun - before;
    };
    expect(meal(false)).toBeLessThanOrEqual(0);
    expect(meal(true)).toBeGreaterThanOrEqual(CREATURE.treat - 1);
  });
});

describe('20 an empty town', () => {
  it('is beaten, but its centre goes to nobody by faith; only an army takes it', () => {
    const sim = new Sim();
    for (const e of [...sim.entities.values()]) sim.remove(e);
    sim.terrain.heights.fill(5000); sim.terrain.version++;
    const x = 170 * M, far = 330 * M, foe = addGod(sim), town = addTown(sim, { god: 0, x, z: C, stock: { food: 5000 } }), other = addTown(sim, { god: foe.id, x: far, z: C, stock: { food: 5000 } });
    for (const k of [-30, 30]) addBuilding(sim, town, 'temple', x + k * M, C + 30 * M);
    addBuilding(sim, other, 'villa', far, C - 25 * M);
    for (let i = 0; i < 12; i++) addPerson(sim, town, x + i * M, C + 12 * M, { days: 8 });
    for (let i = 0; i < 5; i++) addPerson(sim, other, far + i * M, C + 12 * M, { days: 6 });
    sim.run(20);
    other.threshold = Math.trunc(impressOf(sim, town).total / 2);
    expect(until(sim, () => { for (const e of sim.events) if (e.type === 'groupWaits') sim.command({ type: 'accept', god: 0, target: e.id }); return !!other.ruin; }, 2 * DAY)).toBe(true);
    const centre = buildingsOf(sim, other.id).find((b) => b.type === 'centre');
    sim.run(600);
    expect([other.god, centre.town, sim.get(centre.id) === centre, peopleOf(sim, other.id).length]).toEqual([-1, other.id, true, 0]);
    // the player rules one town still, and may not build in the empty one
    expect([...sim.all('town')].filter((t) => t.god === 0)).toEqual([town]);
    expect(sim.check({ type: 'build', god: 0, building: 'villa', x: far, z: C + 40 * M, rot: 0 })).not.toBe(null);
    const q = addPlatoon(sim, town, 'sword', 10, far - 40 * M, C);
    expect(send(sim, 'order', { target: q.id, at: centre.id })).toBe(null);
    expect(until(sim, () => other.god === 0, 1500)).toBe(true);
    expect([other.ruin, q.order]).toEqual([undefined, '']);
  });
});
