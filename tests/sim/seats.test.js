// Playing together: seats, allies, gifts, a computer standing in, results of everybody (systems/seats.js, systems/rival.js).
import { cleanMine } from '../../src/net/options.js';
import { CREATURE } from '../../src/sim/data/creature.js';
import { describe, expect, it } from 'vitest';
import { GIVE, RIVAL, SEATS, SKIRMISH } from '../../src/sim/data/rival.js';
import { MIRACLES } from '../../src/sim/data/miracles.js';
import { DAY, M, dist } from '../../src/sim/fixed.js';
import { seatsOf } from '../../src/sim/lands/skirmish.js';
import { allied, hostile, stanceOf } from '../../src/sim/relations.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { addBuilding, capacity, peopleOf, townOf } from '../../src/sim/town.js';
import { addPlatoon, meaning } from '../../src/sim/systems/army.js';
import { damage } from '../../src/sim/systems/build.js';
import { addFear, claimOf } from '../../src/sim/systems/convert.js';
import { creatureOf, hurtCreature } from '../../src/sim/systems/creature.js';
import { BEHAVIOUR } from '../../src/sim/systems/creature/deeds.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { cast } from '../../src/sim/systems/miracles.js';
import { hurt } from '../../src/sim/systems/people.js';
import { isStandIn } from '../../src/sim/systems/seats.js';
import { preyOf } from '../../src/ai/view.js';
import { nonIntegers } from './integerGuard.js';

const H = (o = {}) => ({ kind: 'human', ...o }), C = (o = {}) => ({ kind: 'computer', ...o });
const game = (seats, seed = 1, more = {}) => new Sim({ land: 'skirmish', seed, options: { seats, ...more } });
const pairs = (seed) => game([H({ team: 0 }), H({ team: 1 }), H({ team: 0 }), C({ team: 1 })], seed);
/** Send one command, returns the code of a refusal or null */
const send = (sim, god, type, more = {}) => { sim.command({ type, god, ...more }); sim.step(); return sim.events.find((e) => e.type === 'reject' && e.cmd.type === type && e.god === god)?.code ?? null; };
const run = (sim, n, seen = []) => { for (let i = 0; i < n; i++) { sim.step(); seen.push(...sim.events); } return seen; };
const creature = creatureOf;

describe('seats', () => {
  it('only offers the five playable species for new seats', () => {
    expect(CREATURE.species).toEqual(['ape', 'lion', 'deer', 'panda', 'penguin']);
    for (const species of CREATURE.species) expect(cleanMine({ species }).species).toBe(species);
    for (const species of ['cow', 'tiger', 'wolf', 'turtle']) {
      expect(CREATURE.species).toContain(cleanMine({ species }).species);
      expect(seatsOf({ seats: [H({ species }), H()] })[0].species).toBe('');
    }
  });
  it('two to four gods start alike, each in its seat', () => {
    for (const n of [2, 3, 4]) {
      const sim = game([H({ people: 'ash', species: 'deer', colour: 4 }), C({ mind: 'cunning', skill: 2 }), H(), C()].slice(0, n), 3 + n);
      expect(sim.gods.map((g) => g.seat)).toEqual(['human', 'computer', 'human', 'computer'].slice(0, n));
      expect(sim.gods[0]).toMatchObject({ people: 'ash', colour: 4, tribute: SKIRMISH.tribute, unlocked: [] });
      expect(sim.gods[0].rival).toBeUndefined();
      expect(sim.gods[1].rival).toEqual({ mind: 'cunning', skill: 2 });
      expect(creature(sim, 0).species).toBe('deer');
      const alike = (g) => { const t = townOf(sim, g); return [sim.gods[g].tribute, t.stock, t.threshold, peopleOf(sim, t.id).length, [...sim.all('building')].filter((b) => b.town === t.id).map((b) => b.type), creature(sim, g).grow, creature(sim, g).name]; };
      for (let g = 1; g < n; g++) expect(alike(g)).toEqual(alike(0));
    }
  });
  it('cleans what makes no sense, in the same way for everybody', () => {
    const odd = [{ kind: 'x', people: 'orks', species: 'constructor', colour: 2, team: 9, mind: '__proto__', skill: 7 }, { kind: 'human', colour: 2, skill: 0.5 }, null, 'a', 5];
    expect(seatsOf({ seats: odd })).toEqual([
      { kind: 'computer', people: 'lindra', species: '', colour: 2, team: 3, mind: 'splendid', skill: 2 }, { kind: 'human', people: 'fjell', species: '', colour: 3, team: 5, mind: 'splendid', skill: 1 },
      { kind: 'computer', people: 'seidin', species: '', colour: 4, team: 6, mind: 'splendid', skill: 1 }, { kind: 'computer', people: 'ash', species: '', colour: 5, team: 7, mind: 'splendid', skill: 1 },
    ]);
    for (const seats of [undefined, 'abcd', [], [H()], {}]) expect(seatsOf({ seats })).toBe(null);
    // Without two sides there would be nothing to win
    expect(new Set(seatsOf({ seats: [H({ team: 1 }), H({ team: 1 }), H({ team: 1 })] }).map((s) => s.team)).size).toBe(3);
  });
  it('nobody types in a name, nothing is brought along', () => {
    const sim = game([H({ name: 'rude' }), H()], 2, { name: 'rude', species: 'panda', from: { tribute: 5e6, unlocked: ['volcano'], creature: { species: 'ape', name: 'rude' } }, self: { mind: 'warlike', skill: 2 } });
    expect([creature(sim, 0).name, creature(sim, 0).species, sim.gods[0].unlocked, sim.gods[0].tribute, sim.gods[0].rival]).toEqual(['', 'lion', [], SKIRMISH.tribute, undefined]);
    expect(JSON.stringify([sim.gods, [...sim.entities.values()]])).not.toContain('rude');
  });
  it('runs the same twice and after loading, in whole numbers', () => {
    const a = pairs(5), b = pairs(5);
    run(a, 1500); run(b, 700);
    const c = loadGame(JSON.parse(JSON.stringify(saveGame(b))));
    run(c, 800);
    expect(c.hash()).toBe(a.hash());
    expect(nonIntegers(saveGame(a).state)).toEqual([]);
  });
});

describe('allies', () => {
  it('stand together for good, the others are at war', () => {
    const sim = pairs(1);
    expect([allied(sim, 0, 2), allied(sim, 1, 3), allied(sim, 0, 1), allied(sim, 0, 0), allied(sim, -1, 0)]).toEqual([true, true, false, false, false]);
    expect([stanceOf(sim, 0, 2), hostile(sim, 2, 0), hostile(sim, 0, 3)]).toEqual(['friend', false, true]);
    expect(preyOf(sim, 3).map((p) => p.town.god).filter((g) => g >= 0).sort()).toEqual([0, 2]);
  });
  it('cannot harm each other, by whatever means', () => {
    const sim = pairs(1), mate = townOf(sim, 2), foe = townOf(sim, 1), p = peopleOf(sim, mate.id)[0], q = peopleOf(sim, foe.id)[0], house = (t) => [...sim.all('building')].find((b) => b.town === t.id && b.type === 'villa');
    hurt(sim, p, 30, 'battle', 0); hurt(sim, q, 30, 'battle', 0);
    expect([p.hp, q.hp]).toEqual([100, 70]);
    const [a, b] = [house(mate), house(foe)], was = b.hp;
    damage(sim, a, 50, 0); damage(sim, b, 50, 0);
    expect([a.hp, b.hp]).toEqual([was, was - 50]);
    const [x, y] = [creature(sim, 2), creature(sim, 1)], hp = x.hp;
    x.fat = y.fat = 0;
    hurtCreature(sim, x, 40, 0); hurtCreature(sim, y, 40, 0);
    expect([x.hp, y.hp]).toEqual([hp, hp - 40]);
    // Overgrowth, lightning and flames in the middle of the town of an ally
    const folk = peopleOf(sim, mate.id).length, walls = () => [...sim.all('building')].filter((o) => o.town === mate.id).map((o) => o.hp), whole = walls();
    for (const key of ['overgrowth', 'lightning', 'fire']) cast(sim, 0, key, { x: mate.x + 20 * M, z: mate.z, mode: key === 'overgrowth' ? 'throw' : 'pour' });
    run(sim, 10);
    expect([...sim.all('building')].some((b) => b.town === mate.id && b.vines)).toBe(false);
    run(sim, 190);
    expect([peopleOf(sim, mate.id).length, walls()]).toEqual([folk, whole]);
    cast(sim, 0, 'lightning', { x: foe.x + 20 * M, z: foe.z, mode: 'pour' });
    const seen = run(sim, 100);
    expect(seen.some((e) => e.type === 'damaged' && e.by === 0)).toBe(true);
  });
  it('their creatures, soldiers and hands leave each other in peace', () => {
    const sim = pairs(2), mate = townOf(sim, 2), foe = townOf(sim, 1), c = creature(sim, 0), store = (t) => [...sim.all('building')].find((b) => b.town === t.id && b.type === 'centre');
    mate.stock.wood = foe.stock.wood = 5000;
    const could = (t) => { const p = peopleOf(sim, t.id)[0]; return [['eat.person', p], ['throw.person', p], ['attack.person', p], ['attack.house', store(t)], ['steal', store(t)], ['attack.fire', store(t)], ['attack.creature', creature(sim, t.god)]].filter(([d, e]) => BEHAVIOUR[d].fits(sim, c, e)).map(([d]) => d); };
    expect(could(mate)).toEqual([]);
    expect(could(foe)).toEqual(['eat.person', 'throw.person', 'attack.person', 'attack.house', 'steal', 'attack.fire', 'attack.creature']);
    sim.options.peace = 0;
    const q = addPlatoon(sim, townOf(sim, 0), 'sword', 10, mate.x, mate.z + 20 * M);
    expect([meaning(sim, q, store(mate).id).order, meaning(sim, q, store(foe).id).order]).toEqual(['move', 'conquer']);
    // One of theirs on the own land
    const [p, r] = [peopleOf(sim, mate.id)[0], peopleOf(sim, foe.id)[0]], own = townOf(sim, 0);
    for (const e of [p, r]) sim.move(e, own.x + 20 * M, own.z + 20 * M);
    expect([sim.check({ type: 'grab', god: 0, target: p.id }), sim.check({ type: 'grab', god: 0, target: r.id })]).toEqual(['err.hand.ally', null]);
  });
  it('do not win over the towns of each other, nor fear each other', () => {
    const sim = pairs(1), mine = townOf(sim, 0), mate = townOf(sim, 2), foe = townOf(sim, 1), left = [];
    sim.gods[3].rival = undefined;
    for (let i = 0; i < 20; i++) addBuilding(sim, mine, ['temple', 'university', 'amphitheatre', 'baths', 'nursery'][i % 5], mine.x + (i % 5) * 16 * M - 32 * M, mine.z + (40 + Math.trunc(i / 5) * 16) * M);
    foe.favour = { 0: 1000 }; mate.favour = { 0: 1000 };
    run(sim, DAY / 2 + 20, left);
    expect(claimOf(sim, mate, 0).ratio).toBeGreaterThan(1000);
    const from = new Set(left.filter((e) => e.type === 'groupComes').map((e) => e.town));
    expect(from.has(mate.id)).toBe(false);
    expect(from.has(foe.id)).toBe(true);
    delete foe.favour;
    expect([addFear(sim, mate, 0, 50), addFear(sim, foe, 0, 50)]).toEqual([0, 50]);
  });
  it('win and lose together, and the game goes on without those who are out', () => {
    const sim = pairs(1), seen = run(sim, 20), results = () => [0, 1, 2, 3].map((g) => resultOf(sim, g));
    const all = [0, 1, 2, 3].map((g) => townOf(sim, g));
    all[0].god = 1; run(sim, 20, seen);
    expect(results()).toEqual(['', '', '', '']); // out, but the ally still stands
    expect(seen.filter((e) => e.type === 'godOut').map((e) => e.god)).toEqual([0]);
    all[1].god = all[3].god = all[0].god = 2;
    run(sim, 20, seen);
    expect(results()).toEqual(['won', 'lost', 'won', 'lost']);
    expect(seen.filter((e) => /^land/.test(e.type)).map((e) => [e.type, e.god])).toEqual([['landWon', 0], ['landLost', 1], ['landWon', 2], ['landLost', 3]]);
    expect(sim.sys.goals.result).toBe('');
    const tick = sim.tick; all[2].god = 3; run(sim, 30, seen);
    expect([sim.tick - tick, results()]).toEqual([30, ['won', 'lost', 'won', 'lost']]);
  });
  it('of three on their own one can be out while two play on', () => {
    const sim = game([H(), H(), H()], 4), seen = [];
    townOf(sim, 1).god = 0;
    run(sim, 20, seen);
    expect([0, 1, 2].map((g) => resultOf(sim, g))).toEqual(['', 'lost', '']);
    expect(send(sim, 2, 'creatureRole', { role: 'build' })).toBe(null);
  });
  it('playing alone, god 0 has the result as ever, the others can be asked too', () => {
    const sim = new Sim({ land: 'skirmish', seed: 1, options: {} });
    run(sim, 20); townOf(sim, 1).god = 0; run(sim, 20);
    expect([sim.sys.goals.result, resultOf(sim), resultOf(sim, 1), sim.sys.rival.results]).toEqual(['won', 'won', 'lost', undefined]);
  });
});

describe('gifts', () => {
  it('go from store to store, whole, only to allies and within limits', () => {
    const sim = pairs(1), a = townOf(sim, 0), b = townOf(sim, 2);
    run(sim, 20);
    const all = a.stock.wood + b.stock.wood, had = b.stock.wood;
    expect(send(sim, 0, 'give', { to: 2, res: 'wood', amount: 300 })).toBe(null);
    expect(sim.events.find((e) => e.type === 'gift')).toMatchObject({ god: 0, to: 2, res: 'wood', amount: 300, town: b.id });
    expect([b.stock.wood - had, a.stock.wood + b.stock.wood]).toEqual([300, all]);
    expect(send(sim, 0, 'give', { to: 2, res: 'wood', amount: 300 })).toBe('err.give.soon');
    run(sim, GIVE.rest);
    const refused = (more) => sim.check({ type: 'give', god: 0, to: 2, res: 'wood', amount: 100, ...more });
    expect(refused({})).toBe(null);
    for (const to of [0, 1, 3, 9, -1, undefined, '2']) expect(refused({ to })).toBe('err.give.ally');
    for (const res of ['tribute', 'mana', 'constructor', undefined]) expect(refused({ res })).toBe('err.give.what');
    for (const amount of [0, -100, GIVE.least - 1, GIVE.most + 1, '100', undefined]) expect(refused({ amount })).toBe('err.give.amount');
    a.stock.wood = 60; expect(refused({})).toBe('err.give.poor');
    a.stock.wood = 5000; b.stock.wood = capacity(sim, b.id) - 50; expect(refused({})).toBe('err.give.full');
    expect(refused({ amount: 50 })).toBe(null);
    b.god = 1; expect(refused({})).toBe('err.give.town');
  });
});

describe('what is there for all', () => {
  it('nobody turns the clock alone where several people play', () => {
    const at = { to: 60 };
    expect(send(pairs(1), 0, 'dayTime', at)).toBe('err.dayTime.shared');
    expect(send(game([H(), C()]), 0, 'dayTime', at)).toBe(null);
    expect(send(new Sim({ land: 'skirmish', options: {} }), 0, 'dayTime', at)).toBe(null);
  });
});

describe('a computer stands in', () => {
  const things = (sim) => { const n = {}; for (const e of sim.entities.values()) n[e.kind] = (n[e.kind] ?? 0) + 1; return n; };
  it('not when playing alone, nor for a seat of the computer', () => {
    expect(send(new Sim({ land: 'skirmish', options: {} }), 0, 'seat', { on: 'computer' })).toBe('err.unknown');
    expect(send(game([H(), C()]), 1, 'seat', { on: 'human' })).toBe('err.unknown');
    expect(send(game([H(), C()]), 0, 'seat', { on: 'cat' })).toBe('err.seat');
  });
  it('takes over with an empty hand and loses nothing', () => {
    const sim = game([H({ mind: 'warlike', skill: 2 }), H()], 6), t = townOf(sim, 0), p = peopleOf(sim, t.id)[0], h = sim.gods[0].hand;
    run(sim, 5);
    send(sim, 0, 'hand', { x: p.x, z: p.z });
    expect(send(sim, 0, 'grab', { target: p.id })).toBe(null);
    // Over the sea, where letting go would drown them
    let far = 0; while (!sim.terrain.isWater(far, 256 * M)) far += M;
    send(sim, 0, 'hand', { x: far, z: 256 * M });
    const before = things(sim);
    expect(send(sim, 0, 'seat', { on: 'computer' })).toBe(null);
    expect(sim.events.filter((e) => e.type === 'seat')).toEqual([{ type: 'seat', god: 0, on: 'computer' }]);
    expect([isStandIn(sim, 0), sim.gods[0].rival, h.holds, p.heldBy, things(sim)]).toEqual([true, { mind: 'warlike', skill: 2 }, 0, undefined, before]);
    expect(dist(p.x, p.z, t.x, t.z)).toBeLessThan(30 * M);
    expect(send(sim, 0, 'seat', { on: 'computer' })).toBe(null); // twice does no harm
  });
  it('lays down a load and puts a miracle back', () => {
    const sim = game([H(), H()], 6), t = townOf(sim, 0), g = sim.gods[0];
    run(sim, 5);
    Object.assign(g.hand, { x: t.x + 20 * M, z: t.z + 20 * M, res: 'wood', amount: 400, pouring: 1 });
    const wood = () => t.stock.wood + [...sim.all('pile')].reduce((n, p) => n + (p.res === 'wood' ? p.amount : 0), 0) + g.hand.amount;
    const all = wood();
    sim.command({ type: 'seat', god: 0, on: 'computer' }); sim.step();
    expect([g.hand.amount, g.hand.pouring]).toEqual([0, 0]);
    expect(wood()).toBeGreaterThan(all - 40);
    g.mana = 20000; g.hand.miracle = 'water';
    sim.command({ type: 'seat', god: 0, on: 'human' }); sim.step();
    expect(g.hand.miracle).toBeUndefined();
    expect(g.mana).toBeGreaterThanOrEqual(20000 - MIRACLES.water.mana / 2);
  });
  it('tends the town, spends no tribute and begins no war at first, then gives everything back', () => {
    const sim = game([H({ mind: 'warlike', skill: 2 }), H()], 8), g = sim.gods[0], c = creature(sim, 0);
    send(sim, 0, 'creatureRole', { role: 'entertain' }); send(sim, 0, 'creatureDeal', { deed: 'greet', on: 1 });
    send(sim, 0, 'creatureLeash', { x: c.x, z: c.z });
    const told = JSON.stringify([c.role, c.leash, c.lean]);
    send(sim, 0, 'seat', { on: 'computer' });
    const other = loadGame(JSON.parse(JSON.stringify(saveGame(sim)))), seen = run(sim, SEATS.tend - 50);
    run(other, SEATS.tend - 50);
    expect(other.hash()).toBe(sim.hash());
    expect(seen.some((e) => e.type === 'buildStart' && e.god === 0)).toBe(true);
    expect([g.tribute >= SKIRMISH.tribute, g.unlocked]).toEqual([true, []]);
    expect(seen.some((e) => e.type === 'warning' && e.by === 0)).toBe(false);
    // Whoever comes back in the middle of an errand, before and after saving
    const at = things(sim);
    for (const s of [sim, other]) { s.command({ type: 'seat', god: 0, on: 'human' }); s.step(); }
    expect(sim.hash()).toBe(other.hash());
    expect([isStandIn(sim, 0), sim.sys.rival.gods[0], g.rival, g.was, g.hand.holds]).toEqual([false, undefined, undefined, undefined, 0]);
    expect(things(sim).person).toBe(at.person);
    expect(JSON.stringify([c.role, c.leash, c.lean])).toBe(told);
    const calm = run(sim, 300);
    expect(calm.some((e) => e.type === 'grabbed' && e.god === 0)).toBe(false);
    expect(nonIntegers(saveGame(sim).state)).toEqual([]);
  });
  it('buys and fights like any other once it has waited long enough', () => {
    const sim = game([H({ mind: 'warlike', skill: 2 }), H()], 8);
    send(sim, 0, 'seat', { on: 'computer' });
    run(sim, SEATS.tend + 20 * RIVAL.menu[2]);
    expect(sim.gods[0].unlocked).toContain('armoury');
  });
});
