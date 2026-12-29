import { describe, it, expect } from 'vitest';
import { M, DAY, dist } from '../../src/sim/fixed.js';
import { CREATURE, DEEDS } from '../../src/sim/data/creature.js';
import { workOf } from '../../src/sim/data/buildings.js';
import { addBuilding, addPerson } from '../../src/sim/town.js';
import { addGod } from '../../src/sim/gods.js';
import { addPile, plantRock, plantTree } from '../../src/sim/systems/flora.js';
import { addCreature, creatureOptions, deeds, heightOf, hurtCreature, isNight, leanWord, maxHp, strength } from '../../src/sim/systems/creature.js';
import { feed, sway } from '../../src/sim/systems/creature/body.js';
import { saveGame, loadGame } from '../../src/sim/serialize.js';
import { DICTS } from '../../src/i18n/index.js';
import { SYSTEMS } from '../../src/sim/systems/index.js';
import { smallTown } from './towns.js';
import { nonIntegers } from './integerGuard.js';
import { cpu } from './cpu.js';

/** Actions every model can play, and those agreed on for raising it: until they come the picture shows idle */
const ACTIONS = 'idle walk run sit sleep eat pickup carry throw build dance wave pray roar punch kick block hit faint happy ashamed curious held wriggle oops cower defy envy hoard shield frantic tussle listen snack clap'.split(' ');

function world({ species = 'lion', grow = 0, people = 6, ...more } = {}) {
  const w = smallTown({ people, ...more });
  const c = addCreature(w.sim, { god: 0, species, name: 'Bo', x: w.at.x + 22 * M, z: w.at.z + 22 * M, grow });
  return { ...w, c };
}
const send = (sim, type, more = {}) => { sim.command({ type, god: 0, ...more }); sim.step(); return sim.events.find((e) => e.type === 'reject')?.code ?? null; };
/** Run until fn is true. @returns {boolean} */
const until = (sim, fn, max = 3000) => { for (let i = 0; i < max; i++) { sim.step(); if (fn()) return true; } return false; };
const did = (sim, deed) => sim.events.some((e) => e.type === 'creatureDeed' && e.deed === deed);
/** Deeds done in n ticks. */
function count(sim, n) { const out = {}; for (let i = 0; i < n; i++) { sim.step(); for (const e of sim.events) if (e.type === 'creatureDeed') out[e.deed] = (out[e.deed] ?? 0) + 1; } return out; }

describe('stones of a story', () => {
  it('are no toys: it does not play with them, throw, eat or mine them, not even by order', () => {
    const { sim, c } = world({ grow: 900 }), rock = plantRock(sim, c.x + 6 * M, c.z, { size: 900 });
    for (const deed of ['play', 'throw.rock', 'eat.rock']) { delete rock.named; const as = () => sim.check({ type: 'creatureUse', god: 0, target: rock.id, deed }); expect(as(), deed).toBe(null); for (const mark of [{ named: 'plug' }, { noToy: 1 }]) { delete rock.named; delete rock.noToy; Object.assign(rock, mark); expect(as(), deed).toBe('err.creature.target'); } delete rock.noToy; }
  });
});

describe('hunger', () => {
  it('leaves time for other things: awake, a full one is empty after about eleven minutes', () => {
    const { sim, c } = world(); let n = 0;
    c.needs.food = 1000;
    while (c.needs.food && n < 9000) { Object.assign(c.needs, { rest: 1000, fun: 1000 }); c.act = ''; c.until = sim.tick + 50; sim.step(); n++; }
    expect(n / 600).toBeGreaterThan(11); expect(n / 600).toBeLessThan(12);
  });
  it('feeding it by hand stays worth it: far more trust than a meal of its own', () => {
    const won = (byHand) => {
      const { sim, c } = world(); Object.assign(c.needs, { food: 100, rest: 1000 }); c.act = ''; c.until = 0;
      const pile = addPile(sim, c.x + 3 * M, c.z, 'food', 400), was = c.trust;
      if (byHand) { sim.events = [{ type: 'setDown', id: pile.id, god: 0, x: pile.x, z: pile.z }]; sim.systems.find((s) => s.id === 'creature').tick(sim); expect(c.leg.fed).toBe(1); } else send(sim, 'creatureUse', { target: pile.id, deed: 'eat.food' });
      expect(until(sim, () => did(sim, 'eat.food'), 600)).toBe(true);
      return c.trust - was;
    };
    expect(won(true)).toBeGreaterThanOrEqual(4 * won(false)); expect(won(false)).toBeGreaterThan(0);
  });
});

describe('needs and body', () => {
  it('grows from 2 to 12 m, mainly with time, and its life with it', () => {
    const { sim, c } = world();
    expect([heightOf(c), c.hp]).toEqual([2 * M, 1000]);
    c.grow = 1000;
    expect([heightOf(c), maxHp(c)]).toEqual([12 * M, 6000]);
    const age = world({ people: 0 });
    age.c.lean['eat.food'] = -100;
    age.c.needs.food = 0;
    age.sim.run(DAY);
    expect(age.c.grow).toBeGreaterThanOrEqual(CREATURE.growPerDay);
    // Hunger never kills
    expect([age.c.needs.food, age.c.act !== 'faint', age.c.hp > 900]).toEqual([0, true, true]);
  });

  it('hunger leads to eating from the store', () => {
    const { sim, c, town } = world();
    Object.assign(c.needs, { food: 100, rest: 1000, fun: 1000 });
    const before = town.stock.food;
    expect(until(sim, () => did(sim, 'eat.food'))).toBe(true);
    expect(c.needs.food).toBeGreaterThan(800);
    expect(town.stock.food).toBeLessThan(before);
  });

  it('sleeps at night in its place', () => {
    const { sim, c } = world({ species: 'wolf' });
    // No ore to fetch: with a stone from the mountains it would come home too late
    for (const r of [...sim.all('rock')]) sim.remove(r);
    expect(until(sim, () => isNight(sim) && c.act === 'sleep' && c.step === 2 && c.anim === 'sleep', DAY)).toBe(true);
    expect(dist(c.x, c.z, c.bed.x, c.bed.z)).toBeLessThan(6 * M);
    expect(until(sim, () => c.act !== 'sleep', 1500)).toBe(true);
    expect(c.needs.rest).toBeGreaterThan(900);
    expect(isNight(sim)).toBe(false);
  });

  it('faints at 0 life and wakes at the town centre', () => {
    const { sim, c, town } = world();
    hurtCreature(sim, c, 99999, 0);
    sim.step();
    expect([c.act, c.anim, c.hp]).toEqual(['faint', 'faint', 0]);
    expect(send(sim, 'creatureGo', { x: c.x, z: c.z })).toBe('err.creature.faint');
    sim.run(CREATURE.wakeAfter);
    expect(c.act).not.toBe('faint');
    expect(c.hp).toBeGreaterThan(400);
    expect(dist(c.x, c.z, town.x, town.z)).toBeLessThan(12 * M);
  });
});

describe('will', () => {
  it('shows its plan before the deed and uses only known animations', () => {
    for (const species of CREATURE.species) {
      const { sim, c } = world({ species });
      const anims = new Set(), started = new Set();
      let planned = 0;
      for (let i = 0; i < DAY; i++) {
        sim.step();
        anims.add(c.anim);
        for (const e of sim.events) if (e.type === 'creaturePlan') { planned = sim.tick; expect(c.thought).toBe(e.deed); }
        if (c.act && c.step === 1 && DEEDS[c.act] && !started.has(planned)) { started.add(planned); expect(sim.tick - planned).toBeGreaterThanOrEqual(CREATURE.think); }
      }
      expect(started.size).toBeGreaterThan(8);
      expect([...anims].filter((a) => !ACTIONS.includes(a))).toEqual([]);
      expect(nonIntegers(c)).toEqual([]);
    }
  });

  it('keeps to its role', () => {
    for (const role of ['gather', 'entertain', 'build']) {
      const { sim, c, town, at } = world();
      if (role === 'build') addBuilding(sim, town, 'hut', at.x - 24 * M, at.z - 14 * M, 0, { site: { wood: 0, ore: 0, work: 0 } });
      expect(send(sim, 'creatureRole', { role })).toBe(null);
      const n = count(sim, 3000);
      expect(Object.keys(n).some((d) => DEEDS[d].roles.includes(role))).toBe(true);
      for (const d in n) expect(['*', role].some((r) => DEEDS[d].roles.includes(r)), `${role}: ${d}`).toBe(true);
      if (role === 'gather') expect(town.stock.wood + town.stock.ore).toBeGreaterThan(5000);
    }
  });

  it('builds: carries material from the store and works like three builders', () => {
    const { sim, c, town, at } = world();
    // Nobody else may help
    for (const p of [...sim.all('person')]) sim.remove(p);
    const b = addBuilding(sim, town, 'cottage', at.x - 24 * M, at.z - 14 * M, 0, { site: { wood: 0, ore: 0, work: 0 } }), { wood, ore } = town.stock, all = workOf('cottage');
    send(sim, 'creatureRole', { role: 'build' });
    expect(send(sim, 'creatureUse', { target: b.id })).toBe(null);
    expect(c.act || c.order.deed).toBe('help.build');
    // The system "build" may finish the site by itself
    let most = 0, last = 0, ticks = 0;
    expect(until(sim, () => { const w = b.site?.work ?? all; if (w > last) ticks++; most = Math.max(most, w - last); last = w; return w >= all; }, 2 * DAY)).toBe(true);
    expect([wood - town.stock.wood, ore - town.stock.ore]).toEqual([800, 200]);
    expect(most).toBe(3000);
    expect(ticks).toBeLessThan(all / 3000 + 20);
  });

  it('stays around its blanket of its own accord; sent away it goes, and comes home later', () => {
    const { sim, c, at } = world();
    expect(send(sim, 'creatureLeash', { x: at.x, z: at.z + 10 * M })).toBe(null);
    until(sim, () => dist(c.x, c.z, at.x, at.z + 10 * M) <= 30 * M);
    let far = 0;
    for (let i = 0; i < DAY; i++) { sim.step(); far = Math.max(far, dist(c.x, c.z, at.x, at.z + 10 * M)); }
    // Paths may lead around a house, targets lie inside
    expect(far).toBeLessThan(38 * M);
    const away = () => dist(c.x, c.z, at.x, at.z + 10 * M);
    expect(send(sim, 'creatureGo', { x: at.x + 50 * M, z: at.z })).toBe(null);
    expect(until(sim, () => dist(c.x, c.z, at.x + 50 * M, at.z) < 3 * M, 600)).toBe(true);
    sim.run(CREATURE.away - 100);
    expect(until(sim, () => away() < 30 * M, 1500)).toBe(true);
    const tree = plantTree(sim, at.x + 50 * M, at.z, { size: 1000 });
    expect(send(sim, 'creatureUse', { target: tree.id, deed: 'play' })).toBe(null);
    expect(until(sim, () => did(sim, 'play'), 900)).toBe(true);
    expect(away()).toBeGreaterThan(40 * M);
    expect(send(sim, 'creatureLeash', { off: 1 })).toBe(null);
    expect(c.leash).toBe(null);
  });

  it('entertains: joy and faith rise, people are astonished', () => {
    const { sim, c } = world();
    const p = [...sim.all('person')][0];
    sim.move(c, p.x, p.z + 3 * M);
    for (const q of sim.all('person')) Object.assign(q.needs, { fun: 100, faith: 100 });
    send(sim, 'creatureUse', { target: p.id, deed: 'dance' });
    let awe = 0;
    until(sim, () => { awe += sim.events.some((e) => e.type === 'awe') ? 1 : 0; return did(sim, 'dance'); });
    expect(awe).toBeGreaterThan(0);
    expect(p.needs.fun).toBeGreaterThan(250);
    expect(p.needs.faith).toBeGreaterThan(150);
    expect(c.align).toBeGreaterThan(0);
  });

  it('eating people makes it evil', () => {
    const { sim, c } = world();
    const p = [...sim.all('person')][0];
    expect(send(sim, 'creatureUse', { target: p.id, deed: 'eat.person' })).toBe(null);
    expect(until(sim, () => did(sim, 'eat.person'))).toBe(true);
    expect(sim.get(p.id)).toBe(undefined);
    expect(c.align).toBe(DEEDS['eat.person'].align);
  });

  it('steals from other towns and throws what it picks up', () => {
    const { sim, c, town, at } = world();
    const other = sim.add({ kind: 'town', god: -1, people: 'lindra', name: 'x', x: at.x + 40 * M, z: at.z + 10 * M, stock: { food: 0, wood: 300, ore: 0 }, mood: 60, hungry: 0 });
    const store = addBuilding(sim, other, 'storehouse', at.x + 40 * M, at.z + 10 * M);
    const wood = town.stock.wood;
    expect(send(sim, 'creatureUse', { target: store.id })).toBe(null);
    expect(until(sim, () => did(sim, 'steal'))).toBe(true);
    expect(other.stock.wood).toBeLessThan(300);
    expect(town.stock.wood).toBeGreaterThan(wood);
    const rock = plantRock(sim, c.x + 6 * M, c.z, { size: 500 });
    let thrown = 0;
    send(sim, 'creatureUse', { target: rock.id, deed: 'throw.rock' });
    expect(until(sim, () => { thrown += sim.events.filter((e) => e.type === 'thrown' && e.id === rock.id).length; return did(sim, 'throw.rock'); })).toBe(true);
    expect([thrown, c.holds, rock.heldBy]).toEqual([1, 0, undefined]);
  });
});

describe('body, levels, pen', () => {
  it('species differ by at most a tenth; muscle makes strong, fat makes slow', () => {
    const { c } = world(), of = (more) => strength({ ...c, ...more }), all = CREATURE.species.map((species) => of({ species }));
    expect(Math.max(...all) / Math.min(...all)).toBeLessThan(1.12);
    for (const k in CREATURE.learn) expect(CREATURE.learn[k]).toBeLessThanOrEqual(1100);
    expect(of({ muscle: 900 })).toBeGreaterThan(of({ muscle: 100 }) * 1.3);
    const way = [0, 1000].map((fat) => {
      const w = world({ people: 0 });
      w.c.fat = fat; w.c.until = 9999;
      const x = w.c.x;
      send(w.sim, 'creatureGo', { x: x + 40 * M, z: w.c.z });
      w.sim.run(80);
      return w.c.x - x;
    });
    expect(way[0]).toBeGreaterThan(way[1] * 1.2);
  });

  it('meat and work make muscles, too much food makes fat', () => {
    const { sim, c, town, at } = world({ people: 0 });
    const store = [...sim.all('building')][0];
    Object.assign(c, { role: 'gather', fat: 0 });
    c.needs.food = 900;
    for (let i = 0; i < 3; i++) { c.needs.food = 200; send(sim, 'creatureUse', { target: store.id, deed: 'eat.food' }); until(sim, () => did(sim, 'eat.food')); }
    expect(c.fat).toBeGreaterThan(15);
    const cow = sim.add({ kind: 'animal', x: at.x + 5 * M, z: at.z + 25 * M, rot: 0 }), muscle = c.muscle;
    send(sim, 'creatureUse', { target: cow.id, deed: 'eat.animal' });
    expect(until(sim, () => did(sim, 'eat.animal'))).toBe(true);
    expect(c.muscle - muscle).toBeGreaterThanOrEqual(CREATURE.meat - 1);
    expect(town.stock.food).toBeLessThan(1000);
  });

  it('works faster with the bought levels', () => {
    const speed = [[], ['creature.build.1'], ['creature.build.1', 'creature.build.2']].map((unlocked) => {
      const { sim, c, town, at } = world({ people: 0 }), site = { wood: 280, ore: 0, work: 0 };
      c.skills.build = 1000; // practice fills what tribute has opened
      sim.gods[0].unlocked.push(...unlocked);
      const b = addBuilding(sim, town, 'hut', at.x - 24 * M, at.z - 14 * M, 0, { site });
      send(sim, 'creatureUse', { target: b.id });
      until(sim, () => b.site.work > 0);
      const w = b.site.work;
      sim.step();
      return b.site.work - w;
    });
    expect(speed).toEqual([3000, 6000, 9000]);
  });

  it('long roles dull the free will, freedom wakes it slowly', () => {
    const { sim, c } = world({ people: 0 });
    send(sim, 'creatureRole', { role: 'build' });
    sim.run(2 * DAY);
    expect(c.dull).toBeGreaterThanOrEqual(39);
    const dull = c.dull;
    send(sim, 'creatureRole', { role: 'free' });
    sim.run(DAY);
    expect(dull - c.dull).toBe(10);
    const deedsOf = (value) => { const w = world(); w.c.dull = value; return Object.values(count(w.sim, DAY)).reduce((a, b) => a + b, 0); };
    expect(deedsOf(1000)).toBeLessThan(deedsOf(0) * 0.8);
  });

  it('sleeps in its pen, where it grows and heals faster', () => {
    const run = (pen) => {
      const { sim, c, town, at } = world({ people: 0 });
      const b = pen ? addBuilding(sim, town, 'pen', at.x + 40 * M, at.z) : null;
      c.needs.food = 900; c.hp = 300;
      expect(until(sim, () => c.act === 'sleep' && c.step === 2, DAY)).toBe(true);
      if (b) expect(dist(c.x, c.z, b.x, b.z)).toBeLessThan(18 * M);
      Object.assign(c.needs, { food: 900, rest: 0 }); c.hp = 300;
      const g = c.grow;
      sim.run(300);
      return [c.grow - g, c.hp];
    };
    const [field, pen] = [run(false), run(true)];
    expect(pen[0]).toBeGreaterThan(field[0] * 2);
    expect(pen[1] - 300).toBeGreaterThan((field[1] - 300) * 2);
  });
});

describe('harmless on its own', () => {
  it('leaves the people alone and their last food untouched, and does not starve', () => {
    for (const species of CREATURE.species) {
      const { sim, c, town } = world({ species, people: 8, stock: { food: 150, wood: 0, ore: 0 } });
      c.needs.food = 0;
      for (let i = 0; i < 2000; i++) {
        const before = town.stock.food;
        sim.step();
        for (const e of sim.events) if (e.type === 'creatureDeed') { expect(DEEDS[e.deed].cruel, e.deed).toBe(undefined); if (e.deed === 'eat.food') expect([before, e.deed]).toEqual([0, 'never']); }
        expect(c.act).not.toBe('faint');
      }
      expect(sim.count('person')).toBe(8);
    }
  });

  it('gets such ideas only by learning, or from a cruel god', () => {
    const { sim, c } = world();
    c.needs.food = 100;
    const wants = () => creatureOptions(sim, c).some((o) => o.deed === 'eat.person');
    expect(wants()).toBe(false);
    c.lean['eat.person'] = 10;
    expect(wants()).toBe(true);
    c.lean = {}; sim.gods[0].alignment = CREATURE.cruelAt;
    expect(wants()).toBe(true);
    c.lean['eat.person'] = -100;
    expect(wants()).toBe(false);
  });

  it('eats what the hand puts before it, if it is hungry and has not unlearned it', () => {
    for (const [food, lean, eaten] of [[200, 0, true], [990, 0, false], [200, -100, false]]) {
      const { sim, c, town } = world({ people: 0, stock: {} });
      const p = addPerson(sim, town, c.x + 30 * M, c.z);
      c.needs.food = food; c.lean['eat.person'] = lean;
      send(sim, 'grab', { target: p.id });
      send(sim, 'hand', { x: c.x + 4 * M, z: c.z });
      send(sim, 'release', { x: c.x + 4 * M, y: 0, z: c.z, vx: 0, vy: 0, vz: 0 });
      expect(c.act === 'eat.person').toBe(eaten);
      if (eaten) { expect(until(sim, () => did(sim, 'eat.person'), 600)).toBe(true); expect(sim.count('person')).toBe(0); }
    }
  });

  it('the same deed counts less and less for its alignment', () => {
    const { sim, c } = world({ people: 0 });
    for (let i = 0; i < 300; i++) { sway(c, 'eat.person', -2); }
    expect(c.align).toBeGreaterThan(-600);
    expect(c.align).toBeLessThan(-300);
    const k = c.habit['eat.person'];
    sim.run(DAY);
    expect(c.habit['eat.person']).toBe(k + 10);
  });
});

describe('learning', () => {
  const plan = (sim, c, deed = '') => until(sim, () => c.act && c.step === 0 && DEEDS[c.act] && (!deed || c.act === deed), 10 * DAY);

  it('a lesson changes the leaning of exactly the planned deed; the ape learns faster', () => {
    const lean = {};
    for (const species of ['lion', 'ape']) {
      const { sim, c } = world({ species });
      plan(sim, c);
      const deed = c.act;
      // Many small strokes add up to one lesson
      for (let i = 0; i < 12; i++) { send(sim, 'stroke', { amount: 10 }); sim.run(1); }
      expect(Object.keys(c.lean)).toEqual([deed]);
      expect(c.lesson).toBe(100);
      lean[species] = c.lean[deed];
    }
    expect(lean).toEqual({ lion: 21, ape: 23 });
  });

  it('praise also counts shortly after the deed, later it is only affection', () => {
    const { sim, c } = world();
    until(sim, () => sim.events.some((e) => e.type === 'creatureDeed'));
    const { deed } = c.last;
    send(sim, 'stroke', { amount: 100 });
    expect(c.lean).toEqual({ [deed]: 18 });
    c.last = null; c.act = ''; sim.run(10); c.last = null; c.act = ''; c.until = sim.tick + 1000; c.needs.fun = 100;
    send(sim, 'stroke', { amount: 100 });
    expect(c.lean).toEqual({ [deed]: 18 });
    expect(c.needs.fun).toBeGreaterThan(150);
  });

  /** How often seeds choose a deed in the same situation. */
  const chosen = (deed, prepare) => {
    let n = 0;
    for (let seed = 1; seed <= 600; seed++) {
      const { sim, c } = shared;
      sim.rng.d = seed; sim.rng.a = seed * 7919; for (let i = 0; i < 12; i++) sim.rng.next();
      Object.assign(c, { act: '', thought: '', until: 0, last: null, lean: prepare, order: null, shun: null, path: null, leg: null, target: 0 });
      Object.assign(c.needs, { food: 1000, rest: 1000, fun: 200 });
      sim.step();
      if (c.act === deed) n++;
    }
    return n;
  };
  const shared = world({ people: 4 });

  it('being stopped and offered something else makes a deed clearly rarer, praise more frequent', () => {
    const { sim, c } = world({ people: 4 });
    const food = () => { const p = addPile(sim, c.x + 3 * M, c.z, 'food', 400); sim.emit('setDown', { id: p.id, god: 0, x: p.x, z: p.z }); };
    for (let i = 0; i < 3; i++) {
      Object.assign(c.needs, { food: 1000, rest: 1000, fun: 200 });
      send(sim, 'creatureUse', { target: [...sim.all('person')][0].id, deed: 'dance' });
      expect(until(sim, () => c.act === 'dance', 20)).toBe(true);
      send(sim, 'creatureHold', { on: 1 }); sim.run(5); send(sim, 'creatureHold', { on: 0 });
      sim.events = []; food(); SYSTEMS.find((q) => q.id === 'creature').tick(sim);
      expect(c.act).toBe('eat.food');
      until(sim, () => did(sim, 'eat.food'), 300);
    }
    expect(c.lean).toEqual({ dance: -75, 'eat.food': 45 });
    const before = chosen('dance', {}), after = chosen('dance', { ...c.lean }), praised = chosen('dance', { dance: 100 });
    expect(before).toBeGreaterThan(30);
    expect(after * 2).toBeLessThan(before);
    expect(praised).toBeGreaterThan(before);
  });

  it('five to ten seconds of stroking lead to always', () => {
    const { sim, c } = world();
    plan(sim, c);
    const { deed } = c.last;
    let s = 0;
    while ((c.lean[deed] ?? 0) < 100 && s < 200) { send(sim, 'stroke', { amount: 20 }); s++; }
    expect([s >= 50, s <= 100, leanWord(c.lean[deed])]).toEqual([true, true, 'always']);
    expect([-100, -99, -34, -33, 0, 33, 34, 99].map(leanWord)).toEqual(['never', 'rarely', 'rarely', 'sometimes', 'sometimes', 'sometimes', 'often', 'often']);
  });

  it('never plans what it has completely unlearned, but forgives in time', () => {
    const { sim, c } = world();
    c.lean.dance = -100;
    expect(creatureOptions(sim, c).some((o) => o.deed === 'dance')).toBe(false);
    expect(chosen('dance', { dance: -100 })).toBe(0);
    sim.run(DAY);
    expect(c.lean.dance).toBe(-100 + CREATURE.forgive);
  });
});

describe('commands and texts', () => {
  it('rejects with reasons', () => {
    const { sim, c, at } = world();
    const codes = [
      send(sim, 'stroke', { amount: 0 }), send(sim, 'stroke', { amount: -5 }), send(sim, 'stroke', { amount: 101 }), send(sim, 'creatureDeal', { deed: 'nope', on: 1 }),
      send(sim, 'creatureDeal', { deed: 'sleep', on: 1 }), send(sim, 'creatureRole', { role: 'x' }),
      send(sim, 'creatureLeash', { target: 99999 }), send(sim, 'creatureGo', { x: 5, z: 5 }), send(sim, 'creatureGo', {}), send(sim, 'creatureUse', { target: c.id }),
    ];
    expect(codes).toEqual(['err.creature.value', 'err.creature.value', 'err.creature.value', 'err.creature.deed', 'err.creature.deed', 'err.creature.role',
      'err.creature.target', 'err.creature.place', 'err.number', 'err.creature.target']);
    addGod(sim);
    sim.command({ type: 'stroke', god: 1, amount: 5 }); sim.step();
    expect(sim.events.find((e) => e.type === 'reject').code).toBe('err.creature.none');
    for (const code of [...codes, 'err.creature.none', 'err.creature.faint']) if (code !== 'err.number') expect(DICTS.de[code], code).toBeTruthy();
    expect(send(sim, 'creatureGo', { x: at.x + 25 * M, z: at.z + 25 * M })).toBe(null);
  });

  it('has texts for everything it thinks, does, is', () => {
    expect(deeds.length).toBe(Object.keys(DEEDS).length);
    for (const lang of ['de', 'en']) {
      for (const { key } of deeds) for (const p of ['deed', 'thought']) expect(DICTS[lang][`${p}.${key}`], `${p}.${key}`).toBeTruthy();
      for (const k of ['thought.held', 'thought.wriggle', 'thought.call', 'thought.call.slow', 'thought.faint', ...CREATURE.roles.map((r) => `role.${r}`), ...CREATURE.species.map((s) => `species.${s}`), ...[-100, -50, 0, 50, 100].map((v) => `lean.${leanWord(v)}`)]) expect(DICTS[lang][k], k).toBeTruthy();
    }
  });
});

describe('state', () => {
  it('continues identically after saving and loading, at any moment of a day', () => {
    const { sim, c } = world({ species: 'ape' });
    c.lean['throw.rock'] = 100; c.lean['throw.person'] = 60;
    let copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
    for (let i = 0; i < 12; i++) {
      sim.run(400); copy.run(400);
      expect(copy.hash()).toBe(sim.hash());
      copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
    }
    expect(nonIntegers([...sim.all('creature')])).toEqual([]);
  });

  it('costs little', () => {
    const { sim } = world({ people: 60 });
    const system = sim.systems.find((s) => s.id === 'creature');
    let ms = 0;
    const tick = system.tick;
    try { system.tick = (s) => { const t = cpu(); tick(s); ms += cpu() - t; }; sim.run(3000); } finally { system.tick = tick; }
    expect(ms / 3000).toBeLessThan(0.3);
  });
});

describe('growth in the campaign', () => {
  it('takes twice as long, because one creature lives through all eight lands', () => {
    const grown = (options) => { const { sim, c } = world(); Object.assign(sim.options, options); const from = c.grow; for (let i = 0; i < 10; i++) { c.needs.food = 0; feed(sim, c, 1000); } return c.grow - from; };
    const free = grown({}), story = grown({ story: 1 });
    expect(free).toBe(10 * CREATURE.growPerMeal);
    expect(story).toBe((free * CREATURE.storyGrowth) / 1000);
  });
});
