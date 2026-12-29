import { describe, it, expect } from 'vitest';
import { DAY, M } from '../../src/sim/fixed.js';
import { saveGame, loadGame } from '../../src/sim/serialize.js';
import { addBuilding } from '../../src/sim/town.js';
import { chooseWork, workTick, makeDisciple, dropWork } from '../../src/sim/work.js';
import { manaCap } from '../../src/sim/work/crew.js';
import { woodLeft } from '../../src/sim/work/places.js';
import { boostOf } from '../../src/sim/work/crew.js';
import { surroundings } from '../../src/sim/readings.js';
import { fertility, release } from '../../src/sim/work.js';
import { fieldWorkers } from '../../src/sim/data/buildings.js';
import { JOBS, PEOPLE, ZEAL } from '../../src/sim/data/people.js';
import { workAround } from '../../src/sim/systems/people.js';
import { WORK } from '../../src/sim/data/resources.js';
import { C, disciple, flat, person, pile, rock, tree, units, withPeople, work } from './workHelper.js';
import { nonIntegers } from './integerGuard.js';
import { cpu } from './cpu.js';

const near = (value, goal, tolerance = 0.25) => { expect(value).toBeGreaterThan(goal * (1 - tolerance)); expect(value).toBeLessThan(goal * (1 + tolerance)); };
const X = C + 26 * M; // about 25 m from the door of the centre
/** Yield per day of one job, measured over four days after a day of settling in. */
function perDay({ sim, town }, res, days = 4, byDay = true) {
  work(sim, DAY, { byDay });
  const from = town.stock[res];
  work(sim, days * DAY, { byDay });
  return (town.stock[res] - from) / days;
}
const woods = (sim, x = X) => { for (let i = 0; i < 12; i++) tree(sim, x + (i % 4) * 3 * M, C + 7 * M + (i >> 2) * 3 * M); };

describe('daily yields over a way of 25 m', () => {
  it('forester', () => {
    const w = flat(); woods(w.sim);
    expect(disciple(w.sim, w.town, X, C + 7 * M).job).toBe('forester');
    near(perDay(w, 'wood'), JOBS.forester.perDay);
  });
  it('miner', () => {
    const w = flat();
    for (let i = 0; i < 4; i++) rock(w.sim, X + i * 3 * M, C + 8 * M);
    expect(disciple(w.sim, w.town, X, C + 8 * M).job).toBe('miner');
    near(perDay(w, 'ore'), JOBS.miner.perDay);
  });
  it('six farmers and a single one', () => {
    for (const n of [6, 1]) {
      const w = flat(), f = addBuilding(w.sim, w.town, 'field', X, C + 8 * M);
      for (let i = 0; i < n; i++) expect(disciple(w.sim, w.town, f.x + i * M, f.z).job).toBe('farmer');
      const got = perDay(w, 'food', n === 6 ? 8 : 16) / n;
      console.log(`farmers ${n}: ${Math.trunc(got)} food each`);
      near(got, (JOBS.farmer.perDay * fertility(w.sim, f.x, f.z)) / 1000);
    }
  });
  it('free people reach 60 %, a sawmill adds its share', () => {
    const run = (prepare, free) => {
      const w = flat(); woods(w.sim);
      prepare(w);
      const { p } = disciple(w.sim, w.town, X, C + 7 * M);
      if (free) p.disciple = 0;
      // Without nights: only whole loads count at the end of a day
      return perDay(w, 'wood', 6, false);
    };
    const base = run(() => {});
    near(run(() => {}, true) / base, 0.6, 0.12);
    near(run((w) => addBuilding(w.sim, w.town, 'sawmill', X, C + 34 * M)) / base, 1.25, 0.1);
  });
  it('worshippers give one mana per second, half of it in a bad mood, up to the cap', () => {
    const w = flat({ altar: true }), { sim, town } = w, god = sim.gods[0];
    const { p, job } = disciple(sim, town, C + 16 * M, C + 2 * M);
    expect(job).toBe('worshipper');
    work(sim, 200);
    expect(p.anim).toBe('pray');
    let from = god.mana;
    work(sim, 1000);
    near(god.mana - from, 100, 0.05);
    p.mood = 30; from = god.mana;
    work(sim, 1000);
    near(god.mana - from, 50, 0.05);
    expect(manaCap(sim, 0)).toBe(50000);
    addBuilding(sim, town, 'temple', C - 40 * M, C);
    expect(manaCap(sim, 0)).toBe(60000);
    god.mana = 59999;
    work(sim, 300);
    expect(god.mana).toBe(60000);
  });
  it('free people bring piles into the store', () => {
    const { sim, town } = flat(), p = person(sim, town, C, C + 9 * M);
    pile(sim, X, C + 8 * M, 'wood', 100); pile(sim, X, C - 20 * M, 'food', 50);
    work(sim, 20);
    expect([p.job, p.disciple]).toEqual(['carrier', 0]);
    work(sim, 3000);
    expect(sim.count('pile')).toBe(0);
    expect(town.stock).toEqual({ food: 50, wood: 100, ore: 0 });
  });
});

describe('sources', () => {
  it('a felled tree falls, is used up and replaced by a seedling; young, held and flying ones are left alone', () => {
    const { sim, town } = flat(), t = tree(sim, X, C), young = tree(sim, X + 4 * M, C, 400), held = tree(sim, X, C + 4 * M);
    held.heldBy = 0;
    disciple(sim, town, X, C);
    let fallen = 0;
    work(sim, 2 * DAY, { each: (s) => { young.size = 400; fallen += s.events.filter((e) => e.type === 'treeFelled' && e.id === t.id).length; } });
    expect(fallen).toBe(1);
    expect(sim.get(t.id)).toBeUndefined();
    expect([young.cut, held.cut]).toEqual([undefined, undefined]);
    expect(sim.nearest(X, C, 100, 'tree')?.size).toBeLessThan(1000);
    expect(town.stock.wood).toBe(600);
  });
  it('an empty rock vanishes and the miner becomes free when no other is left', () => {
    const { sim, town } = flat(), a = rock(sim, X, C, 1000, 20), b = rock(sim, X + 40 * M, C, 1000, 15), { p } = disciple(sim, town, X, C);
    work(sim, DAY);
    work(sim, DAY);
    expect([sim.get(a.id), sim.get(b.id), town.stock.ore]).toEqual([undefined, undefined, 35]);
    expect(p.disciple).toBe(0);
  });
  it('a full store stops gathering', () => {
    const { sim, town } = flat({ stock: { wood: 20000 } }); woods(sim);
    const { p } = disciple(sim, town, X, C + 7 * M);
    work(sim, 500);
    expect([p.carry, p.job, p.disciple, sim.count('pile')]).toEqual([null, 'forester', 1, 0]);
  });
});

describe('choosing work', () => {
  function town20(stock) {
    const w = flat({ stock, altar: true }); woods(w.sim); woods(w.sim, C - 40 * M);
    for (let i = 0; i < 4; i++) rock(w.sim, C + i * 3 * M, C + 40 * M);
    for (const x of [-25, 0, 25]) addBuilding(w.sim, w.town, 'field', C + x * M, C - 30 * M);
    for (let i = 0; i < 20; i++) person(w.sim, w.town, C + (i % 5) * M, C + 9 * M + (i >> 2) * M);
    return w;
  }
  const jobs = (sim) => { const n = {}; for (const p of sim.all('person')) n[p.job] = (n[p.job] ?? 0) + 1; return n; };
  it('covers food first, spreads over all shortages and does not flip', () => {
    const { sim } = town20({ food: 20 });
    work(sim, 20);
    const n = jobs(sim), before = [...sim.all('person')].map((p) => p.job);
    for (const j of ['farmer', 'forester', 'miner', 'worshipper']) expect(n[j]).toBeGreaterThan(0);
    expect(n.farmer).toBeGreaterThanOrEqual(3);
    expect(Math.max(...Object.values(n))).toBeLessThan(12);
    work(sim, 600);
    expect([...sim.all('person')].map((p) => p.job)).toEqual(before);
  });
  it('leaves the fields alone while the store is full of food', () => {
    const { sim } = town20({ food: 8000 });
    work(sim, 20);
    expect(jobs(sim).farmer).toBeUndefined();
  });
  it('children and held people do not work', () => {
    const { sim, town } = flat(); woods(sim);
    const p = person(sim, town, C, C + 9 * M);
    p.born = sim.tick;
    expect([chooseWork(sim, p), makeDisciple(sim, p, X, C + 7 * M), workTick(sim, p)]).toEqual([false, '', 'none']);
    p.born = -8 * DAY; p.heldBy = 0;
    expect(chooseWork(sim, p)).toBe(false);
  });
});

describe('disciples', () => {
  it('the closest thing decides', () => {
    const { sim, town } = flat({ altar: true }), at = (x, z) => disciple(sim, town, x, z).job;
    const mill = addBuilding(sim, town, 'sawmill', C - 30 * M, C), villa = addBuilding(sim, town, 'villa', C, C + 40 * M);
    expect(at(mill.x + 7 * M, mill.z)).toBe('refiner');
    expect(at(villa.x + 5 * M, villa.z)).toBe('');
    villa.hp -= 50;
    expect(at(villa.x - 6 * M, villa.z)).toBe('builder');
    addBuilding(sim, town, 'villa', C + 40 * M, C + 40 * M, 0, { site: { wood: 0, ore: 0, work: 0 } });
    expect(at(C + 40 * M, C + 46 * M)).toBe('builder');
    pile(sim, C + 60 * M, C, 'ore', 50);
    expect(at(C + 61 * M, C)).toBe('');
    expect(at(C, C - 100 * M)).toBe('');
    expect(disciple(sim, { ...town, id: 9999 }, mill.x, mill.z).job).toBe('');
  });
  it('the centre releases them, a partner makes a family', () => {
    const { sim, town } = flat(), a = person(sim, town, X, C), b = person(sim, town, X + M, C);
    Object.assign(a, { sex: 0 }); Object.assign(b, { sex: 1 });
    expect([makeDisciple(sim, a, a.x, a.z), a.goal, a.disciple, workTick(sim, a), chooseWork(sim, a)]).toEqual(['breeder', b.id, 1, 'none', false]);
    expect([makeDisciple(sim, a, C, C + 8 * M), a.disciple, a.job]).toEqual(['', 0, '']);
    b.sex = 0;
    expect(makeDisciple(sim, a, a.x, a.z)).toBe('');
    rock(sim, X, C + 2 * M);
    expect(makeDisciple(sim, a, X, C + 2 * M)).toBe('miner');
    release(sim, a);
    expect([a.disciple, a.job]).toEqual([0, '']);
  });
  it('refiners and further mills raise the yield', () => {
    const { sim, town } = flat(), boost = () => boostOf(sim, town.id, 'wood', X, C);
    expect(boost()).toBe(1000);
    const mill = addBuilding(sim, town, 'sawmill', X, C + 12 * M);
    expect(boost()).toBe(1250);
    for (let i = 0; i < 2; i++) expect(disciple(sim, town, mill.x + 7 * M, mill.z).job).toBe('refiner');
    sim.step();
    expect(boost()).toBe(1310);
    addBuilding(sim, town, 'sawmill', X, C - 12 * M);
    expect(boost()).toBe(1435);
    expect(boostOf(sim, town.id, 'ore', X, C)).toBe(1000);
  });
  it('joy distracts a mill, learning and a store help it; each kind counts once, and the outline tells it before', () => {
    const { sim, town } = flat(), mill = addBuilding(sim, town, 'granary', X, C + 12 * M), boost = () => boostOf(sim, town.id, 'food', X, C), told = (type, x) => surroundings(sim, type, x, C + 12 * M).find((e) => e.id === mill.id)?.delta;
    const near = told('tavern', X + 12 * M), far = told('tavern', X + 33 * M);
    expect([boost(), told('tavern', X + 36 * M)]).toEqual([1250, undefined]);
    expect(near).toBeLessThan(far); expect(near).toBeGreaterThanOrEqual(-150); expect(far).toBeGreaterThan(-80); expect(far).toBeLessThan(0);
    addBuilding(sim, town, 'tavern', X + 12 * M, C + 12 * M); sim.step();
    expect(boost()).toBe(1000 + Math.trunc((250 * (1000 + near)) / 1000));
    // A second one farther away changes nothing, a closer one only what it is worse
    expect(told('tavern', X + 30 * M)).toBeUndefined();
    expect(told('university', X - 14 * M)).toBeGreaterThan(150); expect(told('storehouse', X - 14 * M)).toBeGreaterThan(90);
    addBuilding(sim, town, 'baths', X - 16 * M, C + 12 * M); addBuilding(sim, town, 'amphitheatre', X, C + 36 * M); sim.step();
    // Never slower than a fifth, however merry it gets
    expect(workAround(sim, town.id, 'trade', mill.x, mill.z).sum).toBe(ZEAL.least); expect(boost()).toBe(1200);
    expect(workAround(sim, town.id, 'trade', mill.x, mill.z).parts.map((e) => e.type).sort()).toEqual(['amphitheatre', 'baths', 'tavern']);
  });
  it('they push free people out of a full field and move on when their place vanishes', () => {
    const { sim, town } = flat({ stock: { food: 10 } }), a = addBuilding(sim, town, 'field', X, C), b = addBuilding(sim, town, 'field', X, C + 40 * M);
    const free = [0, 1, 2, 3, 4, 5].map(() => person(sim, town, C, C + 9 * M));
    for (const p of free) { chooseWork(sim, p); p.act = 'work'; }
    for (const p of free) expect([p.job, p.place]).toEqual(['farmer', free[0].place]);
    const { p } = disciple(sim, town, sim.get(free[0].place).x, sim.get(free[0].place).z);
    expect([p.job, p.place, free.filter((q) => q.job === 'farmer').length]).toEqual(['farmer', free[0].place, 5]);
    const other = p.place === a.id ? b : a;
    sim.remove(p.place);
    expect([chooseWork(sim, p), p.place, p.disciple]).toEqual([true, other.id, 1]);
    sim.remove(other);
    chooseWork(sim, p);
    expect([p.disciple, p.job]).toEqual([0, '']);
  });
  it('dropWork puts the load down', () => {
    const { sim, town } = flat(); rock(sim, X, C);
    const { p } = disciple(sim, town, X, C);
    p.act = 'work';
    while (!(p.carry?.amount >= 5)) { sim.step(); workTick(sim, p); }
    dropWork(sim, p);
    expect([p.carry, p.path, p.job, p.disciple]).toEqual([null, null, 'miner', 1]);
    expect([...sim.all('pile')].map((e) => [e.res, e.amount])).toEqual([['ore', 5]]);
  });
});

describe('a whole town at work', () => {
  function busy(people = 30) {
    const { sim, town } = flat({ altar: true, stock: { food: 1000, wood: 900, ore: 60 } });
    const trees = [];
    for (let i = 0; i < 60; i++) trees.push(tree(sim, C - 70 * M + (i % 12) * 4 * M, C + 40 * M + Math.trunc(i / 12) * 4 * M).id);
    for (let i = 0; i < 12; i++) rock(sim, C + 40 * M + (i % 4) * 5 * M, C + 40 * M + (i >> 2) * 5 * M);
    addBuilding(sim, town, 'field', C - 30 * M, C - 20 * M); addBuilding(sim, town, 'field', C - 30 * M, C - 36 * M);
    pile(sim, C + 30 * M, C - 30 * M, 'ore', 90);
    for (let i = 0; i < people; i++) person(sim, town, C + (i % 6) * M, C + 9 * M + Math.trunc(i / 6) * M);
    for (const [type, x, z] of [['villa', -20, 18], ['villa', 0, 24], ['altar', 20, 24], ['wall', 0, 90], ['field', 32, 0]]) sim.command({ type: 'build', god: 0, building: type, x: C + x * M, z: C + z * M, rot: 300 });
    return { sim, town, trees };
  }
  it('loses and creates nothing', () => {
    const { sim, town, trees } = busy();
    sim.step();
    const wood = units(sim, 'wood', trees), ore = units(sim, 'ore');
    let built = 0;
    work(sim, 2 * DAY, { byDay: true, each: (s) => {
      built += s.events.filter((e) => e.type === 'built').length;
      if (s.tick % 7 === 0) expect([units(s, 'wood', trees), units(s, 'ore')]).toEqual([wood, ore]);
    } });
    expect(built).toBeGreaterThanOrEqual(3);
    expect(town.stock.wood).toBeGreaterThan(0);
    expect(nonIntegers([...sim.entities.values()])).toEqual([]);
  });
  it('needs about as much of the day for work as the balance assumes, with real people', () => withPeople(() => {
    const { sim, town } = busy(24);
    addBuilding(sim, town, 'villa', C - 50 * M, C); addBuilding(sim, town, 'villa', C - 50 * M, C + 14 * M); addBuilding(sim, town, 'villa', C - 62 * M, C);
    town.stock.food = 9000;
    const crew = [0, 1, 2, 3, 4, 5].map(() => disciple(sim, town, C - 50 * M, C + 40 * M).p);
    expect(crew.map((p) => p.job)).toEqual(Array(6).fill('forester'));
    let on = 0, all = 0, had = 0;
    sim.run(DAY);
    for (let i = 0; i < 3 * DAY; i++) { sim.step(); had = i; for (const p of crew) { all++; if (p.act === 'work') on++; } }
    console.log(`share of work: ${Math.trunc((on * 1000) / all)} permille, stock ${JSON.stringify(town.stock)}`, had);
    expect((on * 1000) / all).toBeGreaterThan(WORK.dayShare * 0.8);
    expect((on * 1000) / all).toBeLessThan(WORK.dayShare * 1.25);
  }));
  it('goes on identically after loading in the middle of the work', () => {
    const { sim } = busy();
    work(sim, 400);
    let kinds = 0;
    for (let round = 0; round < 6; round++) {
      const copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
      expect(copy.hash()).toBe(sim.hash());
      work(sim, 211); work(copy, 211);
      expect(copy.hash()).toBe(sim.hash());
      kinds += new Set([...sim.all('person')].map((p) => p.anim)).size;
    }
    expect(kinds).toBeGreaterThan(18);
  });
  it('is cheap with 300 workers', () => {
    const { sim } = busy(300);
    work(sim, 200);
    const t0 = cpu();
    work(sim, 1000);
    const ms = (cpu() - t0) / 1000;
    console.log(`300 workers: ${ms.toFixed(2)} ms per tick`);
    expect(ms).toBeLessThan(4);
  });
  it('keeps the numbers in the data consistent', () => {
    for (const j in WORK.load) expect(WORK.load[j]).toBeLessThanOrEqual(PEOPLE.carry);
  });
});
