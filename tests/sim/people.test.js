import { describe, it, expect, vi } from 'vitest';
import { M, DAY } from '../../src/sim/fixed.js';
import { PEOPLE as P, YEAR, PERKS } from '../../src/sim/data/people.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { addTown, addBuilding, addPerson, peopleOf, buildingsOf } from '../../src/sim/town.js';
import { saveGame, loadGame } from '../../src/sim/serialize.js';
import { launch } from '../../src/sim/systems/physics.js';
import { hurt, moodFactor, populationOf, leaveTown, bedsOf, paceOf, shake, wishOf } from '../../src/sim/systems/people.js';
import { moodOf, surroundings } from '../../src/sim/systems/people/needs.js';
import { nonIntegers } from './integerGuard.js';
import { smallTown } from './towns.js';
import { cpu } from './cpu.js';

// A tiny stand-in for the work system: everybody hammers where they stand, a pause every 10 s.
vi.mock('../../src/sim/work.js', () => ({
  chooseWork: (_sim, p) => { p.job ||= 'builder'; return true; },
  workTick: (sim, p) => { p.anim = 'hammer'; return sim.tick % 100 === 0 ? 'pause' : 'busy'; },
  dropWork: (_sim, p) => { p.step = 0; p.path = null; },
  makeDisciple: (sim, p) => { const q = sim.nearest(p.x, p.z, 4000, 'person', (o) => o !== p); if (!q) return ''; Object.assign(p, { job: 'breeder', disciple: 1, place: 0, goal: q.id }); return 'breeder'; },
}));

const clone = (v) => JSON.parse(JSON.stringify(v));
const collect = (sim, n, type) => { const out = []; for (let i = 0; i < n; i++) { sim.step(); for (const e of sim.events) if (e.type === type) out.push(e); } return out; };
const full = { food: 1000, home: 1000, rest: 1000, care: 1000, fun: 1000, faith: 1000 };
/** One person alone, with a hut or not. */
function one({ homes = 0, ...more } = {}) {
  const s = smallTown({ people: 0, homes });
  return { ...s, p: addPerson(s.sim, s.town, s.at.x, s.at.z + 10 * M, { days: 10, needs: { ...full }, ...more }) };
}

describe('a day', () => {
  it('20 people with enough food live and are mostly happy, at night they sleep at home', () => {
    const { sim, town, at } = smallTown({ people: 20, homes: 4 });
    addBuilding(sim, town, 'well', at.x - 8 * M, at.z + 24 * M);
    const acts = new Set();
    for (let i = 0; i < DAY * 0.95; i++) { sim.step(); for (const p of sim.all('person')) acts.add(p.act); }
    for (const p of peopleOf(sim, town.id)) { expect(p.act).toBe('sleep'); expect(p.anim).toBe('sleep'); expect(p.home).toBeGreaterThan(0); expect(p.door).toBeDefined(); }
    sim.run(DAY / 4);
    const all = peopleOf(sim, town.id);
    expect(all.length).toBeGreaterThanOrEqual(20);
    expect(town.mood).toBeGreaterThan(60);
    expect(all.filter((p) => p.mood >= 50).length).toBeGreaterThan(all.length * 0.8);
    expect(town.stock.food).toBeLessThan(860);
    expect(town.stock.food).toBeGreaterThan(700);
    for (const a of ['work', 'eat', 'sleep', 'fun', 'care', 'pray']) expect(acts).toContain(a);
    expect(all.filter((p) => p.act === 'work').length).toBeGreaterThan(8);
  });

  it('children play, the old sit on the square', () => {
    const { sim, town, at } = smallTown({ people: 0, homes: 2 });
    for (let i = 0; i < 4; i++) addPerson(sim, town, at.x + i * M, at.z + 9 * M, { days: 1 });
    for (let i = 0; i < 3; i++) addPerson(sim, town, at.x + i * M, at.z + 11 * M, { days: 21 });
    const acts = { young: new Set(), old: new Set() };
    for (let i = 0; i < DAY / 2; i++) { sim.step(); for (const p of sim.all('person')) acts[sim.tick - p.born > P.oldAt ? 'old' : 'young'].add(p.act); }
    expect(acts.young).toContain('play'); expect(acts.old).toContain('sit');
    expect(acts.young).not.toContain('work'); expect(acts.old).not.toContain('work');
  });
});

describe('life and death', () => {
  it('without food: hungry town, damage after two days, death', () => {
    const { sim, town, p } = one();
    town.stock.food = 0;
    sim.run(10);
    expect(town.hungry).toBeGreaterThan(0);
    sim.run(3 * DAY - 200);
    expect(p.hp).toBe(100);
    sim.run(DAY + 200);
    expect(p.hp).toBeGreaterThanOrEqual(89); expect(p.hp).toBeLessThanOrEqual(91);
    expect(p.mood).toBeLessThan(25);
    p.hp = 1;
    expect(collect(sim, DAY / 8, 'died')).toMatchObject([{ id: p.id, cause: 'hunger', town: town.id }]);
  });

  it('eats a pile when the stores are empty', () => {
    const { sim, town, p, at } = one();
    town.stock.food = 0; p.needs.food = 0;
    const pile = sim.add({ kind: 'pile', x: at.x + 5 * M, z: at.z + 14 * M, res: 'food', amount: 10 });
    sim.run(300);
    expect(sim.get(pile.id)).toBeUndefined();
    expect(p.needs.food).toBeGreaterThan(900);
  });

  it('dies of age at 90', () => {
    const { sim, p } = one({ homes: 1 });
    p.born = -(90 * YEAR - 300);
    expect(collect(sim, 280, 'died')).toEqual([]);
    expect(collect(sim, 40, 'died')).toMatchObject([{ id: p.id, cause: 'age' }]);
    expect(sim.count('corpse')).toBe(1);
  });
  it('joy adds years, harshness takes them, within limits; nobody is harmed by one bad day', () => {
    const days = (n, setup, needs) => { const { sim, town, at, p } = one({ homes: 1 }); setup?.(sim, town, at); for (let i = 0; i < n * DAY; i++) { Object.assign(p.needs, needs); sim.step(); } return (p.span ?? 0) / YEAR; };
    expect(days(2, null, full)).toBe(2);
    expect(days(2, null, { ...full, food: 700, home: 500, care: 300, fun: 300, faith: 300 })).toBe(0);
    expect(days(2, (sim, town, at) => addBuilding(sim, town, 'cave', at.x + 30 * M, at.z + 30 * M), full)).toBe(-4);
    const { sim, p } = one({ homes: 1 });
    p.span = 5 * YEAR; p.born = sim.tick - 94 * YEAR; sim.run(300);
    expect(sim.get(p.id)).toBe(p);
    p.span = -10 * YEAR; p.born = sim.tick - 81 * YEAR; sim.run(20);
    expect(sim.get(p.id)).toBeUndefined();
  });
  it('children grow up faster with a nursery near their home', () => {
    const age = (nursery) => { const { sim, town, at } = smallTown({ people: 0, homes: 1 }), home = buildingsOf(sim, town.id, 'villa')[0], p = addPerson(sim, town, at.x, at.z + 10 * M, { days: 1, home: home.id, needs: { ...full } }); if (nursery) addBuilding(sim, town, 'nursery', home.x - 4 * M, home.z + 24 * M); const was = sim.tick - p.born; sim.run(1000); return sim.tick - p.born - was; };
    expect([age(false), age(true)]).toEqual([1000, 1500]);
  });

  it('corpses lie for a day, near a graveyard only shortly', () => {
    const { sim, town, at } = smallTown({ people: 1, homes: 0 });
    const c = () => sim.add({ kind: 'corpse', town: town.id, x: at.x, z: at.z + 12 * M, sex: 0, until: sim.tick + P.corpseTicks });
    c(); sim.run(P.corpseTicks - 20); expect(sim.count('corpse')).toBe(1);
    sim.run(40); expect(sim.count('corpse')).toBe(0);
    const g = addBuilding(sim, town, 'graveyard', at.x + 30 * M, at.z + 30 * M);
    c(); sim.run(P.buriedAfter + 30); expect(sim.count('corpse')).toBe(0); expect(g.dead).toBe(1);
    g.dead = BUILDINGS.graveyard.places;
    c(); sim.run(P.buriedAfter + 30); expect(sim.count('corpse')).toBe(1);
  });
});

describe('homes and births', () => {
  /** Couples in villas (9 beds), fed and content. */
  function families({ couples = 1, homes = 1, ticks = 2 * DAY, setup = (_) => {}, needs = full } = {}) {
    const s = smallTown({ people: 0, homes, stock: { food: 9000 } });
    for (let i = 0; i < couples * 2; i++) addPerson(s.sim, s.town, s.at.x + i * M, s.at.z + 10 * M, { days: 6, sex: i % 2, needs: { ...needs } });
    setup(s);
    return { ...s, born: collect(s.sim, ticks, 'born') };
  }
  it('a couple has a child about every 1.9 days, at home', () => {
    const { sim, town, born } = families({ ticks: DAY * 2 });
    expect(born.length).toBe(1);
    expect(populationOf(sim, town.id)).toEqual({ adults: 2, children: 1, old: 0, total: 3, homeless: 0, beds: 9 });
    expect(sim.get(born[0].id).home).toBe(buildingsOf(sim, town.id, 'villa')[0].id);
  });
  it('needs beds', () => { expect(families({ couples: 5, ticks: DAY }).born.length).toBe(0); expect(families({ couples: 1, homes: 0 }).born.length).toBe(0); });
  it('needs mood', () => {
    const s = families({ ticks: 0 });
    let n = 0;
    for (let i = 0; i < 2 * DAY; i++) { for (const p of s.sim.all('person')) Object.assign(p.needs, { home: 0, care: 0, fun: 0, faith: 0, food: 400 }); s.sim.step(); n += s.sim.events.filter((e) => e.type === 'born').length; }
    expect(n).toBe(0);
  });
  it('founders of families are twice as fast, nursery and fertility statue help', () => {
    const progress = (setup, needs, ticks = 1000) => { const s = families({ ticks: 0, setup, needs }); s.sim.run(ticks); return buildingsOf(s.sim, s.town.id, 'villa')[0].breed ?? 0; };
    const plain = progress(() => {});
    expect(plain).toBeGreaterThan(900);
    expect(progress(({ sim, town }) => { const [p, q] = peopleOf(sim, town.id); Object.assign(p, { job: 'breeder', disciple: 1, goal: q.id }); })).toBe(2 * plain);
    expect(progress(({ sim, town, at }) => addBuilding(sim, town, 'nursery', at.x - 30 * M, at.z + 34 * M))).toBe(1.5 * plain);
    expect(progress(({ sim, town, at }) => addBuilding(sim, town, 'fertility', at.x - 20 * M, at.z + 28 * M))).toBe(1.25 * plain);
    expect(progress(({ sim, town, at }) => addBuilding(sim, town, 'tavern', at.x - 30 * M, at.z + 34 * M))).toBe(1.2 * plain);
    // Without sleep there are no children
    expect(progress(() => {}, { ...full, rest: 140 }, 160)).toBe(0);
    expect(progress(() => {}, full, 160)).toBeGreaterThan(100);
  });
  it('a founder and the chosen partner move in together', () => {
    const { sim, town } = families({ couples: 4, homes: 3, ticks: 200 }), all = peopleOf(sim, town.id), p = all[0], q = all.find((o) => o.sex && o.home !== p.home);
    Object.assign(p, { job: 'breeder', disciple: 1, goal: q.id });
    sim.run(100);
    expect(p.home).toBe(q.home);
    sim.run(500);
    expect(p.home).toBe(q.home); expect(p.goal).toBe(q.id);
  });
  it('small children run after their mother and slow her down, unless there is a nursery', () => {
    const see = (nursery) => {
      const { sim, town, at } = smallTown({ people: 0, homes: 1 }), seen = new Set();
      if (nursery) addBuilding(sim, town, 'nursery', at.x - 30 * M, at.z + 34 * M);
      const mum = addPerson(sim, town, at.x, at.z + 10 * M, { days: 8, sex: 1 });
      addPerson(sim, town, at.x + 2 * M, at.z + 10 * M, { days: 1, mother: mum.id });
      let slow = 0;
      for (let i = 0; i < 2500; i++) { sim.step(); for (const p of sim.all('person')) seen.add(p.act); if (paceOf(sim, mum) < 1000) slow++; }
      return [seen.has('trail'), slow > 100];
    };
    expect(see(false)).toEqual([true, true]);
    expect(see(true)).toEqual([false, false]);
  });
  it('finds homes for couples and lets everybody out when a home vanishes', () => {
    const { sim, town } = families({ couples: 2, homes: 2, ticks: 200 });
    const huts = buildingsOf(sim, town.id, 'villa'), of = (h) => peopleOf(sim, town.id).filter((p) => p.home === h.id);
    for (const h of huts) expect(of(h).map((p) => p.sex).sort()).toEqual([0, 1]);
    sim.remove(huts[0]);
    sim.run(60);
    expect(of(huts[0])).toEqual([]); expect(of(huts[1]).length).toBe(4);
    sim.remove(huts[1]);
    sim.run(600);
    expect(populationOf(sim, town.id).homeless).toBe(4);
    for (const p of peopleOf(sim, town.id)) expect(p.needs.home).toBeLessThan(900);
  });
  it('settles down: no endless moving between homes', () => {
    const { sim, town } = families({ couples: 9, homes: 3, ticks: 3000 });
    const homes = () => peopleOf(sim, town.id).slice(0, 18).map((p) => p.home), before = homes();
    sim.run(200);
    expect(homes()).toEqual(before);
  });
  it('full homes send couples into a new empty one, and they stay', () => {
    const { sim, town, at } = families({ couples: 10, homes: 2, ticks: 400 }), of = (h) => peopleOf(sim, town.id).filter((p) => p.home === h.id);
    expect(buildingsOf(sim, town.id, 'villa').map((h) => bedsOf(sim, h) - of(h).length)).toEqual([0, 0]);
    const fresh = addBuilding(sim, town, 'villa', at.x + 34 * M, at.z + 30 * M), moves = [];
    let last = new Map(peopleOf(sim, town.id).map((p) => [p.id, p.home]));
    for (let i = 0; i < 1200; i++) { sim.step(); for (const p of peopleOf(sim, town.id)) if (last.has(p.id) && last.get(p.id) !== p.home) { moves.push(p.id); last.set(p.id, p.home); } }
    const there = of(fresh).filter((p) => last.has(p.id));
    expect(there.filter((p) => p.sex).length).toBeGreaterThan(0);
    expect(there.filter((p) => p.sex).length).toBe(there.filter((p) => !p.sex).length);
    expect(moves.length).toBeLessThan(12);
  });
});

describe('mood', () => {
  const home = (more = {}) => { const s = one({ homes: 1, ...more }); s.sim.run(60); s.hut = buildingsOf(s.sim, s.town.id, 'villa')[0]; expect(s.p.home).toBe(s.hut.id); s.p.needs = { food: 500, home: 500, rest: 500, care: 500, fun: 500, faith: 500 }; return s; };
  it('is the weighted mean of the needs', () => {
    const { sim, p } = home();
    expect(moodOf(sim, p)).toBe(50);
    p.needs.food = 0; expect(moodOf(sim, p)).toBe(35);
    p.needs.food = 500; p.needs.fun = 0; expect(moodOf(sim, p)).toBe(45);
  });
  const near = (type, d) => { const s = home(); addBuilding(s.sim, s.town, type, s.hut.x - d * M, s.hut.z); s.sim.step(); return surroundings(s.sim, s.p); };
  it('neighbours: from the value at the building to the value at the edge', () => {
    // hut −9 … −2 within 20 m, villa −2 … +2 within 22 m, manor +2 … +9 within 28 m
    for (const [type, d, points] of [['hut', 10, -5], ['hut', 19, -2], ['hut', 21, 0], ['villa', 11, 0], ['villa', 22, 2], ['manor', 14, 5], ['temple', 39, 7], ['granary', 35, -3], ['smelter', 35, -3], ['armoury', 36, 0]]) expect([type, d, near(type, d)]).toEqual([type, d, points]);
  });
  it('small joys, retirement home and fear', () => {
    expect(near('meadow', 12)).toBe(4);
    expect(near('column', 12)).toBe(2);
    expect(near('column', 25)).toBe(0);
    expect(near('pillory', 25)).toBe(PERKS.pillory.mood);
    expect(near('cave', 50)).toBe(PERKS.cave.mood);
    const s = home();
    addBuilding(s.sim, s.town, 'retirement', s.hut.x - 40 * M, s.hut.z); s.sim.step();
    expect(surroundings(s.sim, s.p)).toBe(PERKS.retirement.mood);
    s.p.born = s.sim.tick - 85 * YEAR;
    expect(surroundings(s.sim, s.p)).toBe(PERKS.retirement.mood + PERKS.retirement.old);
  });
  it('corpses in sight; dense building and slums; never beyond ±20', () => {
    const { sim, p, hut, town } = home();
    sim.add({ kind: 'corpse', town: town.id, x: hut.x, z: hut.z + 9 * M, sex: 0, until: DAY });
    expect(surroundings(sim, p)).toBe(-10);
    for (const [x, z] of [[-12, 0], [0, 12], [0, -12], [-12, 12]]) addBuilding(sim, town, 'hut', hut.x + x * M, hut.z + z * M);
    sim.step();
    expect(surroundings(sim, p)).toBe(-20);
    const tower = (storeys) => { const t = home(); Object.assign(t.hut, { type: 'highrise', storeys }); t.sim.step(); return surroundings(t.sim, t.p); };
    expect(tower(5)).toBe(0); expect(tower(6)).toBe(P.surround.slum);
    const crowd = (n) => { const t = home(); for (let i = 0; i < n; i++) addBuilding(t.sim, t.town, 'villa', t.hut.x + (i % 3 - 1) * 12 * M, t.hut.z + (Math.trunc(i / 3) - 1) * 12 * M); t.sim.step(); return surroundings(t.sim, t.p); };
    expect(crowd(9)).toBeLessThan(crowd(6));
  });
  it('neighbours give room up to the own limit, storeys count', () => {
    const { sim, town, hut } = home();
    expect(bedsOf(sim, hut)).toBe(9);
    const h = addBuilding(sim, town, 'hut', hut.x - 12 * M, hut.z);
    sim.step();
    expect(bedsOf(sim, hut)).toBe(10); // +3, at most +1
    expect(bedsOf(sim, h)).toBe(9); // 7 + 2
    for (let i = 0; i < 5; i++) addBuilding(sim, town, 'hut', h.x - 9 * M, h.z + (i - 2) * 8 * M);
    sim.step();
    expect(bedsOf(sim, h)).toBe(18); // 7 + 11
    const t = addBuilding(sim, town, 'highrise', hut.x + 60 * M, hut.z, 0, { storeys: 4 });
    sim.step();
    expect(bedsOf(sim, t)).toBe(32);
    expect(populationOf(sim, town.id).beds).toBe(buildingsOf(sim, town.id).reduce((n, b) => n + bedsOf(sim, b), 0));
  });
  it('changes the performance', () => {
    const { sim, p } = one();
    p.mood = 20; expect(moodFactor(sim, p)).toBe(500);
    p.mood = 80; expect(moodFactor(sim, p)).toBe(1000);
    sim.gods[0].alignment = 200; expect(moodFactor(sim, p)).toBe(1150);
    sim.gods[0].alignment = -500; expect(moodFactor(sim, p)).toBe(1000);
    p.mood = 20; expect(moodFactor(sim, p)).toBe(500);
  });
  it('fear and learning raise the performance where people work', () => {
    const { sim, town, p } = one();
    p.mood = 50;
    addBuilding(sim, town, 'pillory', p.x + 20 * M, p.z);
    addBuilding(sim, town, 'pillory', p.x + 24 * M, p.z);
    const u = addBuilding(sim, town, 'university', p.x - 40 * M, p.z);
    sim.step(); expect(moodFactor(sim, p)).toBe(1100);
    // Learning helps fields and trades, not those who carry or build
    const f = addBuilding(sim, town, 'field', p.x - 14 * M, p.z); sim.step();
    const at = { mood: 50, town: town.id, place: f.id, x: f.x, z: f.z }, taught = moodFactor(sim, at); expect(taught).toBeGreaterThan(1000);
    sim.remove(u); sim.step(); expect(moodFactor(sim, at)).toBeLessThan(taught); expect(moodFactor(sim, p)).toBe(1100); sim.remove(f);
    // Wood and light close by, and the dead in peace
    addBuilding(sim, town, 'sawmill', p.x, p.z + 20 * M);
    addBuilding(sim, town, 'lamp', p.x + 5 * M, p.z); addBuilding(sim, town, 'lamp', p.x + 8 * M, p.z); addBuilding(sim, town, 'lamp', p.x + 60 * M, p.z);
    sim.step(); expect(moodFactor(sim, p)).toBe(1180);
    addBuilding(sim, town, 'graveyard', p.x - 12 * M, p.z); sim.step(); expect(moodFactor(sim, p)).toBeGreaterThan(1230); expect(moodFactor(sim, p)).toBeLessThanOrEqual(1280);
    // All fear and learning together at most four tenths
    addBuilding(sim, town, 'cave', p.x, p.z - 20 * M); addBuilding(sim, town, 'prison', p.x, p.z - 30 * M); sim.step(); expect(moodFactor(sim, p)).toBe(1400);
  });
});

describe('damage and the hand', () => {
  it('impact by speed: (v − 8) × 8', () => {
    const system = (s) => s.systems.find((x) => x.id === 'people');
    for (const [v, left] of [[5, 100], [8, 100], [10, 84], [15, 44], [20, 4], [21, 0], [40, 0]]) {
      const { sim, p } = one();
      sim.events = [];
      system(sim).impact(sim, p, null, v * 100);
      expect(p.hp).toBe(left);
      expect(sim.get(p.id) !== undefined).toBe(left > 0);
      expect(sim.events.filter((e) => e.type === 'died').length).toBe(left ? 0 : 1);
    }
  });
  it('thrown by a god: hurt or dead by their hand, survivors get up after 2 s', () => {
    const throwAt = (v) => { const s = one(); launch(s.sim, s.p, { x: s.p.x, y: s.sim.terrain.heightAt(s.p.x, s.p.z) + 2000, z: s.p.z, vx: 0, vy: 0, vz: v }, 0); return s; };
    const a = throwAt(3500);
    expect(collect(a.sim, 200, 'died')).toMatchObject([{ cause: 'fall', by: 0 }]);
    const b = throwAt(300);
    let rest = 0;
    while (!rest) { b.sim.step(); if (b.sim.events.some((e) => e.type === 'rest')) rest = b.sim.tick; else if (b.p.fly) expect(b.p.act).not.toBe('work'); }
    expect(b.p.act).toBe('down');
    b.sim.run(P.downTicks + 1);
    expect(b.p.act).not.toBe('down');
  });
  it('a rock kills and frightens the others', () => {
    const { sim, town, p, at } = one();
    const q = addPerson(sim, town, p.x + 4 * M, p.z, { days: 8 });
    const rock = sim.add({ kind: 'rock', x: at.x, z: p.z - 6 * M, rot: 0, size: 1000, ore: 100 });
    launch(sim, rock, { x: p.x, y: sim.terrain.heightAt(p.x, p.z) + 1500, z: p.z - 6 * M, vx: 0, vy: 0, vz: 3000 }, 0);
    const died = collect(sim, 6, 'died');
    expect(died).toMatchObject([{ id: p.id, cause: 'rock', by: 0 }]);
    expect(q.act).toBe('flee');
  });
  const carry = (sim, p, x, z) => { sim.command({ type: 'grab', god: 0, target: p.id }); sim.run(10); expect(p.act).toBe('held'); expect(p.path).toBe(null); sim.command({ type: 'release', god: 0, x, y: sim.terrain.heightAt(x, z), z, vx: 0, vy: 0, vz: 0 }); sim.step(); };
  it('set down: vocation, dismissed at the centre', () => {
    const { sim, town, p, at } = one({ homes: 1 }), q = addPerson(sim, town, at.x + 30 * M, at.z, { days: 25 - 5 });
    sim.run(20);
    carry(sim, p, q.x + M, q.z);
    expect(sim.events.find((e) => e.type === 'disciple')).toMatchObject({ id: p.id, job: 'breeder' });
    expect(p).toMatchObject({ job: 'breeder', disciple: 1, goal: q.id }); expect(p.act).not.toBe('held');
    carry(sim, p, at.x, at.z + 8 * M);
    expect(sim.events.find((e) => e.type === 'dismissed')).toMatchObject({ id: p.id });
    expect(p.disciple).toBe(0); expect(p.goal).toBe(0);
    expect(shake(sim, p)).toBe(false);
    p.disciple = 1; expect(shake(sim, p)).toBe(true); expect(p.job).toBe('');
  });
  it('joins a town of the same god where it is set down', () => {
    const { sim, p, town, at } = one();
    const other = addTown(sim, { god: 0, x: at.x, z: at.z + 60 * M }), foreign = addTown(sim, { god: -1, x: at.x, z: at.z - 60 * M });
    const put = (t) => { sim.command({ type: 'grab', god: 0, target: p.id }); sim.step(); sim.command({ type: 'release', god: 0, x: t.x + 12 * M, y: 0, z: t.z, vx: 0, vy: 0, vz: 0 }); sim.step(); };
    put(foreign); expect(p.town).toBe(town.id);
    put(other); expect(p.town).toBe(other.id);
  });
  it('children follow a good hand, people kneel before or shun an evil one', () => {
    const see = (alignment, days) => { const s = one({ days }), seen = new Set(); s.sim.gods[0].alignment = alignment; for (let i = 0; i < 1500; i++) { Object.assign(s.sim.gods[0].hand, { x: s.at.x, z: s.at.z + 14 * M }); s.sim.step(); seen.add(s.p.act); } return seen; };
    expect(see(100, 1)).toContain('follow');
    expect(see(100, 21)).toContain('wave');
    const evil = see(-600, 21);
    expect(evil).toContain('kneel'); expect(evil).toContain('back'); expect(evil).not.toContain('wave');
  });
  it('helpers: hurt and leaveTown', () => {
    const { sim, p } = one({ homes: 1 });
    sim.run(60);
    expect(hurt(sim, p, 30, 'fire')).toBe(false); expect(p.hp).toBe(70);
    leaveTown(sim, p);
    expect(p).toMatchObject({ town: 0, home: 0, job: '', place: 0 });
    sim.run(200);
    expect(sim.get(p.id)).toBe(p);
    expect(hurt(sim, p, 80, 'fire', 0)).toBe(true); expect(sim.get(p.id)).toBeUndefined();
  });
});

it('continues identically after loading, at any time of the day', () => {
  const s = smallTown({ people: 24, homes: 5, stock: { food: 300 } }), { sim } = s;
  addBuilding(sim, s.town, 'well', s.at.x - 8 * M, s.at.z + 30 * M);
  for (let i = 0; i < 4; i++) addPerson(sim, s.town, s.at.x, s.at.z + 12 * M, { days: 1 });
  for (let part = 0; part < 9; part++) {
    const copy = loadGame(clone(saveGame(sim)));
    if (part === 2) for (const w of [sim, copy]) hurt(w, w.all('person').next().value, 200, 'fire');
    if (part === 4) for (const w of [sim, copy]) w.remove([...w.all('building')].find((b) => b.type === 'villa'));
    sim.run(577); copy.run(577);
    expect(copy.hash()).toBe(sim.hash());
    expect(clone(saveGame(copy))).toEqual(clone(saveGame(sim)));
  }
  expect(nonIntegers(clone(saveGame(sim)))).toEqual([]);
});

it('thinking is spread evenly and cheap with 800 people', () => {
  const { sim, town, at } = smallTown({ people: 0, homes: 0, stock: { food: 5000 } });
  for (let i = 0; i < 98; i++) addBuilding(sim, town, 'villa', at.x - 80 * M + (i % 14) * 12 * M, at.z + 20 * M + Math.trunc(i / 14) * 12 * M);
  expect(BUILDINGS.villa.beds * 98).toBeGreaterThan(800);
  for (let i = 0; i < 800; i++) addPerson(sim, town, at.x - 40 * M + (i % 80) * M, at.z + 14 * M);
  const slots = new Array(P.think).fill(0);
  for (const p of sim.all('person')) slots[p.id % P.think]++;
  expect(Math.max(...slots) - Math.min(...slots)).toBeLessThanOrEqual(1);
  const people = sim.systems.find((s) => s.id === 'people');
  sim.run(300);
  let ms = 0;
  for (let i = 0; i < 500; i++) { const t = cpu(); people.tick(sim); ms += cpu() - t; sim.events = []; sim.tick++; }
  console.log(`800 people: ${(ms / 500).toFixed(2)} ms per tick`);
  // Target 3 ms; generous here because test machines are shared
  expect(ms / 500).toBeLessThan(9);
});

describe('wishes', () => {
  const wish = (o, setup = (_) => {}) => { const s = smallTown({ people: 12, ...o }); for (const p of s.sim.all('person')) Object.assign(p.needs, full); setup(s); s.sim.run(110); return wishOf(s.sim, s.town); };
  it('names what is missing most and only what can be built', () => {
    expect(wish({ homes: 0 })).toEqual({ type: 'villa', score: 1000 });
    expect(wish({ homes: 2, stock: { food: 5 } }).type).toBe('field');
    // Wells are bought with tribute
    expect(wish({ homes: 2 }).type).not.toBe('well');
    expect(wish({ homes: 2 }, ({ sim }) => sim.gods[0].unlocked.push('well'))).toEqual({ type: 'well', score: 700 });
  });
  it('does not ask again for what is under way', () => {
    const site = { wood: 0, ore: 0, work: 0 }, begin = (type) => (s) => { s.sim.gods[0].unlocked.push('well'); addBuilding(s.sim, s.town, type, s.at.x + 40 * M, s.at.z).site = { ...site }; };
    expect(wish({ homes: 2 }, begin('well')).type).not.toBe('well');
    expect(wish({ homes: 0 }, begin('villa')).score).toBeLessThan(700); // beds for nine of twelve are coming
  });
});
