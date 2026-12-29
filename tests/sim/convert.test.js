import { describe, expect, it } from 'vitest';
import { Sim } from '../../src/sim/sim.js';
import { DAY, M } from '../../src/sim/fixed.js';
import { CONVERT, FEELING } from '../../src/sim/data/impress.js';
import { addBuilding, addPerson, addTown, doorOf, peopleOf } from '../../src/sim/town.js';
import { addCreature } from '../../src/sim/systems/creature.js';
import { impressOf } from '../../src/sim/systems/impress.js';
import { inInfluence } from '../../src/sim/systems/influence.js';
import { addFavour, addFear, alliedShare, aweOf, claimOf, favourOf, fearOf, thresholdOf } from '../../src/sim/systems/convert.js';
import { setStance } from '../../src/sim/relations.js';
import { cast } from '../../src/sim/systems/miracles.js';
import { kindleGround } from '../../src/sim/systems/fire.js';
import { addPlatoon } from '../../src/sim/systems/army/muster.js';
import { launch } from '../../src/sim/systems/physics.js';
import { damage } from '../../src/sim/systems/build.js';
import { addNamed, hurt, named } from '../../src/sim/systems/people.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';

const Z = 256 * M, A = 160 * M, B = 330 * M;
/** A town with temples and a neutral village of 16 people, 170 m apart on flat land; the threshold is a share of the town's impress. */
function two({ people = 16, share = 900, village = 1 } = {}) {
  const sim = new Sim();
  for (const e of [...sim.entities.values()]) sim.remove(e);
  sim.terrain.heights.fill(5000);
  sim.terrain.version++;
  const town = addTown(sim, { god: 0, x: A, z: Z, stock: { food: 5000 } }), far = addTown(sim, { god: -1, x: B, z: Z, stock: { food: 5000 } });
  for (const [x, z] of [[-30, 0], [0, 35]]) addBuilding(sim, town, 'temple', A + x * M, Z + z * M);
  for (let i = 0; i < 4; i++) { addBuilding(sim, town, 'villa', A - 24 * M + i * 15 * M, Z - 30 * M); if (i < 3) addBuilding(sim, far, 'villa', B - 15 * M + i * 15 * M, Z - 25 * M); }
  for (let i = 0; i < 12; i++) addPerson(sim, town, A + i * M, Z + 12 * M, { days: 8 });
  for (let i = 0; i < people; i++) addPerson(sim, far, B + (i % 8) * M, Z + (10 + (i >> 3)) * M, { days: 6 });
  Object.assign(far, village ? { village } : {});
  sim.run(60);
  far.threshold = Math.trunc((impressOf(sim, town).total * share) / 1000);
  return { sim, town, far };
}
/** Run until something is reported (or the time is over) and collect events. */
function until(sim, ticks, stop, each = () => {}) {
  const seen = [];
  for (let i = 0; i < ticks; i++) {
    each(i);
    sim.step();
    for (const e of sim.events) if (/^group|^town|^deed/.test(e.type)) seen.push(e);
    if (stop && sim.events.some((e) => e.type === stop)) break;
  }
  return seen;
}
/** The player welcomes every group as soon as it waits. */
const welcome = (sim) => () => { for (const e of sim.events) if (e.type === 'groupWaits') sim.command({ type: 'accept', god: 0, target: e.id }); };

describe('threshold', () => {
  it('rises with distance and refusals, falls with favour by at most two fifths, with fear by a little more than half', () => {
    const { sim, town, far } = two();
    far.threshold = 10000;
    expect(thresholdOf(sim, far, 0)).toBe(10000);
    sim.move(far, A + 340 * M, Z);
    expect(thresholdOf(sim, far.id, 0)).toBe(10200);
    far.threat = 50;
    expect(thresholdOf(sim, far, 0)).toBe(10700);
    // Only the larger one counts
    expect([addFavour(sim, far, 0, 200), addFear(sim, far, 0, 100), addFavour(sim, town, 0, 5)]).toEqual([200, 100, 0]);
    expect([favourOf(sim, far, 0), fearOf(sim, far, 0), thresholdOf(sim, far, 0)]).toEqual([200, 100, 9900]);
    expect(claimOf(sim, far, 0)).toEqual({ threshold: 9900, impress: impressOf(sim, town).total, ratio: Math.trunc((impressOf(sim, town).total * 1000) / 9900), from: town.id });
    far.fear[0] = 1000;
    expect([thresholdOf(sim, far, 0), aweOf(sim, far, 0)]).toEqual([5200, { help: 0, joy: 0, fear: 550 }]);
  });
  it('favour and fear grow only so much a day and are forgotten in the course of days', () => {
    const { sim, far } = two({ share: 5000 });
    expect([addFear(sim, far, 0, 250), addFear(sim, far, 0, 250), addFear(sim, far, 0, 1), addFavour(sim, far, 0, 10)]).toEqual([250, 50, 0, 10]);
    sim.run(DAY);
    expect([fearOf(sim, far, 0), far.favour]).toEqual([300 - FEELING.fadePerDay, undefined]);
    expect(addFear(sim, far, 0, 999)).toBe(FEELING.perDay);
  });
  it('counts the best town fully and each further one half', () => {
    const { sim, town, far } = two();
    const more = addTown(sim, { god: 0, name: 'second', x: A, z: 60 * M });
    sim.run(60);
    const [a, b] = [town, more].map((t) => impressOf(sim, t).total);
    expect(b).toBeGreaterThan(0);
    expect(claimOf(sim, far, 0)).toMatchObject({ impress: Math.max(a, b) + Math.trunc(Math.min(a, b) / 2) });
  });
  it('is halved while the god of the town is a friend or vassal', () => {
    const { sim, far } = two();
    while (sim.gods.length < 2) sim.gods.push(JSON.parse(JSON.stringify({ ...sim.gods[0], id: sim.gods.length })));
    Object.assign(far, { god: 1, threshold: 20000 });
    const seen = ['war', 'friend', 'truce', 'vassal'].map((is) => { setStance(sim, 0, 1, is); return [thresholdOf(sim, far, 0), alliedShare(sim, far, 0)]; });
    expect(seen).toEqual([[20000, 1000], [10000, 500], [20000, 1000], [10000, 500]]);
  });
});

describe('favour and fear', () => {
  const gains = (sim, n) => { const out = []; for (let i = 0; i < n; i++) { sim.step(); for (const e of sim.events) if (e.type === 'favour' || e.type === 'fear') out.push([e.type, e.why, e.n]); } return out; };
  /** A big neutral village without anybody, so that nothing else happens. */
  const calm = () => { const w = two({ share: 9000, people: 1 }); return { ...w, store: [...w.sim.all('building')].find((b) => b.town === w.far.id && b.type === 'centre') }; };
  it('300 food in the stores of the village', () => {
    const { sim, far, store } = calm(), convert = sim.systems.find((s) => s.id === 'convert');
    far.stock.food = 0;
    expect([convert.pour(sim, 0, 'wood', 100, B, Z), convert.pour(sim, 0, 'food', 200, store.x, store.z), favourOf(sim, far, 0)]).toEqual([0, 200, 0]);
    // Also thrown before the door
    const pile = sim.add({ kind: 'pile', x: B - 60 * M, z: Z, res: 'food', amount: 400 }), d = doorOf(store);
    sim.emit('thrown', { id: pile.id, god: 0, x: pile.x, z: pile.z });
    convert.tick(sim);
    sim.move(pile, d.x, d.z);
    sim.emit('rest', { id: pile.id, x: d.x, z: d.z });
    convert.tick(sim);
    expect([sim.get(pile.id), far.stock.food, favourOf(sim, far, 0)]).toEqual([undefined, 600, 60]);
  });
  it('five healed people and a fire put out by rain, but not by the one who lit it', () => {
    const { sim, far } = calm();
    for (let i = 0; i < 6; i++) addPerson(sim, far, B + i * 500, Z + 20 * M, { days: 8 }).hp = 50;
    cast(sim, 0, 'heal', { x: B + M, z: Z + 20 * M, mode: 'pour' });
    expect(gains(sim, 100)).toEqual([['favour', 'healed', 20]]);
    for (const [by, out] of [[-1, [['favour', 'fire', 100]]], [0, []]]) {
      kindleGround(sim, B, Z + 40 * M, by);
      expect(sim.count('fire')).toBeGreaterThan(0);
      cast(sim, 0, 'water', { x: B, z: Z + 40 * M, mode: 'throw', y: 6000 });
      expect(gains(sim, 60).filter((e) => e[1] === 'fire')).toEqual(out);
      for (const k of ['fire', 'miracle']) for (const e of [...sim.all(k)]) sim.remove(e);
    }
  });
  it('a dance; a soldier creature that only stands there', () => {
    const { sim, far } = calm(), c = addCreature(sim, { god: 0, x: B, z: Z + 20 * M });
    sim.emit('awe', { god: 0, x: c.x, z: c.z, amount: 13 });
    sim.emit('creatureDeed', { id: c.id, god: 0, deed: 'dance', target: 0, x: c.x, z: c.z });
    sim.systems.find((s) => s.id === 'convert').tick(sim);
    expect(favourOf(sim, far, 0)).toBe(20);
    c.role = 'fight'; c.act = 'duel';
    expect(gains(sim, 600).filter((e) => e[1] === 'soldier')).toEqual([['fear', 'soldier', 20], ['fear', 'soldier', 20]]);
  });
  it('a rock beside the centre, a harmed house, somebody carried off', () => {
    const { sim, far } = calm(), p = peopleOf(sim, far.id)[0];
    const rock = sim.add({ kind: 'rock', x: A, z: Z, size: 700, ore: 100, rot: 0 });
    launch(sim, rock, { x: B - 12 * M, y: 25000, z: Z + 6 * M, vx: 0, vy: 0, vz: 0 }, 0);
    expect(gains(sim, 80)).toEqual([['fear', 'rock', 20]]);
    const house = [...sim.all('building')].find((b) => b.town === far.id && b.type === 'villa');
    far.fear[0] = 20;
    damage(sim, house, 5, 0); damage(sim, house, 5, 0); damage(sim, house, 5, -1);
    sim.systems.find((s) => s.id === 'convert').tick(sim);
    expect(fearOf(sim, far, 0)).toBe(50);
    const carry = (way) => { sim.events = []; sim.emit('grabbed', { id: p.id, god: 0, x: p.x, z: p.z }); sim.emit('setDown', { id: p.id, god: 0, x: p.x - way, z: p.z }); sim.systems.find((s) => s.id === 'convert').tick(sim); return fearOf(sim, far, 0); };
    expect([carry(5 * M), carry(60 * M)]).toEqual([50, 100]);
    const b = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
    for (let i = 0; i < 4; i++) { sim.run(150); b.run(150); expect(b.hash()).toBe(sim.hash()); }
  });
});

describe('a village joins', () => {
  it('by impress: groups come to the border, wait, are welcomed, and in the end the village vanishes', () => {
    const { sim, town, far } = two(), was = peopleOf(sim, far.id).length, home = peopleOf(sim, town.id).length;
    let waited = 0;
    const seen = until(sim, 4 * DAY, 'townEmpty', () => {
      welcome(sim)();
      for (const e of sim.events) if (e.type === 'groupWaits') {
        waited++;
        // In front of the border
        expect(inInfluence(sim, 0, e.x, e.z)).toBe(false);
        expect(inInfluence(sim, 0, e.x - 14 * M, e.z)).toBe(true);
      }
    });
    expect(waited).toBeGreaterThanOrEqual(2);
    expect(seen.at(-1)).toMatchObject({ type: 'townEmpty', village: 1, god: 0 });
    expect(sim.get(far.id)).toBeUndefined();
    expect([...sim.all('building')].filter((b) => b.town === far.id)).toEqual([]);
    for (let i = 0; i < 4 && sim.count('group'); i++) until(sim, 1200, 'groupJoins', welcome(sim));
    sim.step();
    expect(peopleOf(sim, town.id).length).toBeGreaterThanOrEqual(was + home);
    expect(sim.count('group')).toBe(0);
  });
  it('by help: a creature that entertains there tips the scales', () => {
    const { sim, far } = two({ share: 1080 });
    expect(until(sim, DAY / 2)).toEqual([]);
    addCreature(sim, { god: 0, x: B, z: Z + 14 * M, grow: 600 });
    sim.command({ type: 'creatureLeash', god: 0, target: [...sim.all('building')].find((b) => b.town === far.id).id });
    sim.command({ type: 'creatureRole', god: 0, role: 'entertain' });
    const seen = until(sim, 5 * DAY, 'townEmpty', welcome(sim));
    expect(seen.at(-1)).toMatchObject({ type: 'townEmpty', god: 0 });
    expect(sim.sys.tribute.won[0]).toBe(1);
  });
  it('by fear: cruel deeds do the same', () => {
    const { sim, far } = two({ share: 1080, people: 14 });
    const c = addCreature(sim, { god: 0, x: B, z: Z + 20 * M, grow: 300 }), centre = [...sim.all('building')].find((b) => b.town === far.id);
    // It only ever beats the centre, which never falls
    const seen = until(sim, 5 * DAY, 'townEmpty', () => { welcome(sim)(); if (!c.act && !c.order) sim.command({ type: 'creatureUse', god: 0, target: centre.id, deed: 'attack.house' }); });
    expect(seen.at(-1)).toMatchObject({ type: 'townEmpty', god: 0 });
    expect(seen.filter((e) => e.type === 'groupComes').length).toBeGreaterThanOrEqual(2);
  });
});

describe('groups', () => {
  it('whom the creature of a god has spared comes along with the next group to him, on top, and to nobody else', () => {
    const first = (by) => {
      const { sim, far } = two({ people: 40 }), men = peopleOf(sim, far.id).slice(0, 12);
      for (const p of men) Object.assign(p, { spared: sim.tick + 2 * DAY, sparedBy: by });
      const [e] = until(sim, DAY, 'groupComes').filter((o) => o.type === 'groupComes');
      return { n: e.n, spared: men.filter((p) => sim.get(e.id).people.includes(p.id)).length };
    };
    const plain = first(1), mine = first(0);
    expect(mine.spared).toBeGreaterThan(plain.spared);
    // At most as many again as leave anyway
    expect(mine.n).toBeGreaterThan(plain.n); expect(mine.n).toBeLessThanOrEqual(2 * plain.n);
  });
  it('a whole town that has been spared does not move at once: twelve at most on top, the others follow with the next groups', () => {
    const { sim, far } = two({ people: 160, share: 400 }), all = peopleOf(sim, far.id), plain = two({ people: 160, share: 400 });
    for (const p of all) Object.assign(p, { spared: sim.tick + 4 * DAY + (all.length - p.id), sparedBy: 0 });
    const groups = (s) => until(s, 2 * DAY, '').filter((e) => e.type === 'groupComes').map((e) => e.n), n = groups(plain.sim), m = groups(sim);
    expect(n[0]).toBeGreaterThan(CONVERT.spared);
    expect(m[0] - n[0]).toBe(CONVERT.spared);
    expect(m.length).toBeGreaterThan(1); expect(m[1]).toBeGreaterThan(CONVERT.spared);
  });
  it('spared by one of two gods: those of the other one stay out of the extra, and whoever has moved in is through with it', () => {
    const { sim, town, far } = two({ people: 40 }), men = peopleOf(sim, far.id), a = men.slice(0, 8), b = men.slice(8, 16);
    for (const p of a) Object.assign(p, { spared: sim.tick + 2 * DAY, sparedBy: 0 });
    for (const p of b) Object.assign(p, { spared: sim.tick + 2 * DAY, sparedBy: 1 });
    const n = peopleOf(sim, far.id).length, [e] = until(sim, DAY, 'groupComes').filter((o) => o.type === 'groupComes'), { people } = sim.get(e.id), took = (list) => list.filter((p) => people.includes(p.id)).length;
    expect(took(a)).toBeGreaterThanOrEqual(5); expect(took(b)).toBeLessThan(took(a));
    expect(took(b)).toBeLessThanOrEqual(e.n - took(a)); expect(n - peopleOf(sim, far.id).length).toBe(e.n);
    until(sim, DAY, 'groupJoins', welcome(sim));
    const home = a.filter((p) => sim.get(p.id)?.town === town.id);
    expect(home.length).toBeGreaterThan(3); expect(home.map((p) => p.sparedBy)).toEqual(home.map(() => undefined));
    expect(b.filter((p) => sim.get(p.id)?.town === far.id).every((p) => p.sparedBy === 1)).toBe(true);
  });
  it('nobody goes twice: spared ones who are among the leavers anyway count once', () => {
    const { sim, far } = two({ people: 40 });
    for (const p of peopleOf(sim, far.id)) Object.assign(p, { spared: sim.tick + 2 * DAY, sparedBy: 0 });
    const [e] = until(sim, DAY, 'groupComes').filter((o) => o.type === 'groupComes'), { people } = sim.get(e.id);
    expect(new Set(people).size).toBe(people.length); expect(e.n).toBe(people.length); expect(e.n).toBeLessThanOrEqual(20); expect(e.n).toBeGreaterThan(5);
  });
  it('bring their share of the stores, ore as well; what has no room is left lying, and so is what the dead carried', () => {
    const { sim, town, far } = two({ people: 40 });
    Object.assign(far.stock, { food: 4000, wood: 1000, ore: 400 });
    const [g] = until(sim, DAY, 'groupComes').filter((e) => e.type === 'groupComes'), { goods, people } = sim.get(g.id);
    expect(people.length).toBe(g.n);
    for (const res of ['wood', 'ore']) { expect(goods[res]).toBeGreaterThan(0); expect(far.stock[res] / (far.stock[res] + goods[res])).toBeCloseTo(1 - g.n / 40, 1); }
    const other = loadGame(saveGame(sim)), was = { ...town.stock };
    sim.command({ type: 'accept', god: 0, target: g.id });
    sim.step();
    expect(sim.events.find((e) => e.type === 'groupJoins').goods).toEqual(goods);
    for (const res of ['wood', 'ore']) expect(town.stock[res] - was[res]).toBeGreaterThanOrEqual(goods[res]);
    const piles = () => [...other.all('pile')].filter((p) => p.res === 'ore').reduce((n, p) => n + p.amount, 0), before = piles();
    for (const id of people) hurt(other, other.get(id), 100, 'rock');
    other.run(20);
    expect([other.get(g.id), piles() - before]).toEqual([undefined, goods.ore]);
  });
  it('are hunted by enemy soldiers outside their land, not by those of a good god', () => {
    for (const [alignment, hunted] of [[-300, true], [300, false]]) {
      const { sim, town } = two();
      while (sim.gods.length < 2) sim.gods.push(JSON.parse(JSON.stringify({ ...sim.gods[0], id: sim.gods.length })));
      sim.gods[1].alignment = alignment;
      const foes = addTown(sim, { god: 1, name: 'foes', x: B, z: 60 * M });
      until(sim, DAY, 'groupWaits');
      const [g] = sim.all('group'), n = g.people.length, seen = [];
      addPlatoon(sim, foes, 'sword', 10, g.x + 12 * M, g.z + 14 * M);
      for (let i = 0; i < 150; i++) { sim.step(); for (const e of sim.events) if (e.type === 'groupHunted') seen.push(e.god); }
      expect(seen).toEqual(hunted ? [0] : []);
      expect((sim.get(g.id)?.people.length ?? 0) < n).toBe(hunted);
      expect(town.god).toBe(0);
    }
  });
  it('the last ten leave together; the figures of the story stay and do not hold the village', () => {
    const { sim, far } = two({ people: 9 });
    addNamed(sim, far.id, 'oda', { x: B, z: Z + 8 * M });
    const seen = until(sim, DAY, 'townEmpty');
    expect(seen.find((e) => e.type === 'groupComes').n).toBe(9);
    expect(seen.at(-1)).toMatchObject({ type: 'townEmpty', village: 1, god: 0 });
    sim.run(600);
    expect(named(sim, 'oda')).toMatchObject({ town: 0, home: 0 });
  });
  it('leave by tenths, at least five, at most a quarter', () => {
    const { sim } = two({ people: 80, share: 300 });
    const [g] = until(sim, DAY / 2 + 10, 'groupComes');
    expect(g.n).toBe(20);
    expect(two({ people: 7 }).sim.count('group')).toBe(0);
  });
  it('sent away they make the others proud and die little by little; so do those who wait', () => {
    const { sim, far } = two();
    until(sim, DAY, 'groupWaits');
    const [g] = sim.all('group'), n = g.people.length;
    expect(sim.check({ type: 'accept', god: 0, target: far.id })).toBe('err.group.gone');
    const wait = loadGame(saveGame(sim));
    sim.command({ type: 'decline', god: 0, target: g.id });
    sim.step();
    expect([far.threat, sim.check({ type: 'accept', god: 0, target: g.id })]).toEqual([CONVERT.refusal, 'err.group.gone']);
    const dead = [];
    for (let i = 0; i < CONVERT.dying * (n + 1); i++) { sim.step(); for (const e of sim.events) if (e.type === 'groupDies' && e.id === g.id) dead.push(i); }
    expect(dead.length).toBe(1);
    wait.run(CONVERT.patience - 20);
    expect(wait.get(g.id).people.length).toBe(n);
    wait.run(CONVERT.dying + 40);
    expect(wait.get(g.id).people.length).toBe(n - 2);
  });
  it('a town stays as a ruin and belongs to nobody', () => {
    const { sim, far } = two({ people: 5, village: 0 });
    const seen = until(sim, DAY, 'townEmpty');
    expect(seen.at(-1)).toMatchObject({ village: 0, god: 0 });
    expect([far.god, far.ruin, [...sim.all('building')].filter((b) => b.town === far.id).length]).toEqual([-1, 1, 5]);
    // Nobody left to impress
    expect(until(sim, DAY).filter((e) => e.type === 'groupComes' || e.type === 'townEmpty')).toEqual([]);
  });
  it('a garrison stays while civilians are left, then gives up platoon by platoon', () => {
    const { sim, far } = two({ people: 8, share: 500, village: 0 }), small = addPlatoon(sim, far, 'sword', 4, B, Z), big = addPlatoon(sim, far, 'bow', 6, B + 8 * M, Z);
    const men = new Set([...sim.all('person')].filter((p) => p.platoon).map((p) => p.id)), lost = [], groups = [];
    const seen = (s) => { for (const e of s.events) { if (e.type === 'platoonLost') lost.push([e.id, e.why, s.tick]); if (e.type === 'groupComes') groups.push(e.n); } };
    let copy = null;
    until(sim, 2 * DAY, 'townEmpty', () => {
      seen(sim);
      const folk = peopleOf(sim, far);
      if (folk.some((p) => !men.has(p.id))) expect(lost).toEqual([]);
      if (lost.length === 1 && !copy) copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
      welcome(sim)();
    });
    expect(lost.map(([id, why]) => [id, why])).toEqual([[small.id, 'surrender'], [big.id, 'surrender']]);
    expect(lost[1][2] - lost[0][2]).toBe(CONVERT.giveUp);
    expect(groups.slice(-2)).toEqual([4, 6]);
    expect([far.ruin, far.god]).toEqual([1, -1]);
    const other = loadGame(JSON.parse(JSON.stringify(saveGame(copy))));
    copy.run(900); other.run(900);
    expect(saveGame(other)).toEqual(saveGame(copy));
  });
  it('nobody gives up in the middle of a fight', () => {
    const { sim, far } = two({ people: 0, share: 500, village: 0 }), q = addPlatoon(sim, far, 'sword', 10, B, Z);
    while (sim.gods.length < 2) sim.gods.push(JSON.parse(JSON.stringify({ ...sim.gods[0], id: sim.gods.length })));
    far.god = 1; q.god = 1;
    const [mine] = sim.all('town'), foe = addPlatoon(sim, mine, 'sword', 5, B + 20 * M, Z);
    let fights = 0;
    for (let i = 0; i < 3 * CONVERT.giveUp && sim.get(foe.id); i++) { const was = q.busy; sim.step(); if (was) { fights++; expect(sim.get(q.id)).toBe(q); } }
    expect(fights).toBeGreaterThan(0);
    for (const p of [...sim.all('person')]) if (p.platoon === foe.id) sim.remove(p);
    if (sim.get(foe.id)) sim.remove(foe);
    sim.run(2 * CONVERT.giveUp);
    expect(sim.get(q.id)).toBeUndefined();
  });
  it('a garrison holds out below the threshold', () => {
    const { sim, far } = two({ people: 0, share: 1200, village: 0 }), q = addPlatoon(sim, far, 'sword', 4, B, Z);
    sim.run(DAY);
    expect(sim.get(q.id)).toBe(q);
  });
  it('killing everybody is no conversion', () => {
    const { sim, far } = two({ people: 4, share: 3000 });
    for (const p of peopleOf(sim, far.id)) hurt(sim, p, 100, 'rock', 0);
    const seen = until(sim, 20, 'townEmpty');
    expect(seen.at(-1)).toMatchObject({ type: 'townEmpty', god: -1 });
    expect(sim.sys.tribute.won[0]).toBeUndefined();
  });
  it('same after saving and loading, with a group on its way', () => {
    const { sim } = two();
    until(sim, DAY, 'groupComes');
    sim.run(33);
    const b = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
    for (let i = 0; i < 6; i++) { sim.run(100); b.run(100); expect(b.hash()).toBe(sim.hash()); }
  });
});
