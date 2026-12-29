// Raising the creature: what the one hand can do with it (docs/SPIELREGELN.md, section 11).
import { describe, it, expect } from 'vitest';
import { DAY, M, TRIG, dist, heading, icos, isin } from '../../src/sim/fixed.js';
import { addGod } from '../../src/sim/gods.js';
import { addPlatoon } from '../../src/sim/systems/army.js';
import { AGES, COPY, CREATURE as C, DEALS, DEEDS, PRACTICE, SKILLS, SKILL_OF, TRUST } from '../../src/sim/data/creature.js';
import { addCreature, creatureOptions } from '../../src/sim/systems/creature.js';
import { SYSTEMS } from '../../src/sim/systems/index.js';
import { addPile } from '../../src/sim/systems/flora.js';
import { saveGame, loadGame } from '../../src/sim/serialize.js';
import { skill } from '../../src/sim/systems/creature/body.js';
import { damage } from '../../src/sim/systems/build.js';
import { addBuilding, addTown } from '../../src/sim/town.js';
import { maxHp } from '../../src/sim/work/sites.js';
import { smallTown } from './towns.js';

function world({ species = 'lion', people = 4 } = {}) {
  const w = smallTown({ people }), c = addCreature(w.sim, { god: 0, species, name: 'Bo', x: w.at.x + 22 * M, z: w.at.z + 22 * M });
  return { ...w, c };
}
const send = (sim, type, more = {}) => { sim.command({ type, god: 0, ...more }); sim.step(); return sim.events.find((e) => e.type === 'reject')?.code ?? null; };
const until = (sim, fn, max = 3000) => { for (let i = 0; i < max; i++) { sim.step(); if (fn()) return true; } return false; };
const heard = (sim, type) => sim.events.find((e) => e.type === type);
const beast = SYSTEMS.find((s) => s.id === 'creature');
/** The hand puts something before it: only the creature notices. */
function offer(sim, e) { sim.events = [{ type: 'setDown', id: e.id, god: 0, x: e.x, z: e.z }]; beast.tick(sim); }
const plan = (sim, c) => until(sim, () => c.act && c.step === 0 && DEEDS[c.act] && c.act !== 'sleep');

describe('its window is opened', () => {
  const LOOK = C.look, idle = (c, more) => Object.assign(c, { act: '', thought: '', until: 0, path: null, leg: null, needs: { food: 900, rest: 900, fun: 0, safe: 1000 }, ...more });
  /** Out for a walk of its own */
  function strolling() {
    const w = world(); idle(w.c, { lean: { explore: 100 } });
    expect(until(w.sim, () => { if (w.c.act && w.c.act !== 'explore') idle(w.c); return w.c.act === 'explore' && w.c.step === 1 && !!w.c.path; })).toBe(true);
    return w;
  }
  const from = (c) => ({ x: c.x - 30 * M, z: c.z + 20 * M });
  it('on a walk it stands still for a while, looks up at its god, and then goes its way', () => {
    const { sim, c } = strolling(), eye = from(c);
    expect(send(sim, 'creatureLook', eye)).toBe(null);
    const at = [c.x, c.z];
    sim.run(LOOK.ticks - 2);
    expect([c.act, c.anim, c.x, c.z]).toEqual(['', 'idle', ...at]);
    const want = heading(eye.x - c.x, eye.z - c.z);
    expect(Math.abs(isin(c.rot) - isin(want)) + Math.abs(icos(c.rot) - icos(want))).toBeLessThan(TRIG / 50);
    expect(until(sim, () => c.act !== '', 200)).toBe(true);
    expect(c.look).toBe(null);
  });
  it('what it is just doing is brought to an end first, and then it waits', () => {
    const { sim, c } = world(); idle(c);
    const deed = 'quirk.mane'; Object.assign(c, { act: deed, step: 2, until: sim.tick + 30, leg: { n: 0, main: 0, ordered: 0, x: c.x, z: c.z, do: '', reach: 0, anim: 'happy', ticks: 30, slow: 0, limit: sim.tick + 900, px: 0, pz: 0, seen: 0 } });
    send(sim, 'creatureLook', from(c)); expect(c.act).toBe(deed);
    expect(until(sim, () => c.look?.on, 60)).toBe(true);
    const at = [c.x, c.z]; sim.run(LOOK.ticks - 5); expect([c.act, c.x, c.z]).toEqual(['', ...at]);
  });
  it('an order, hunger, fear and foes go first', () => {
    const w = strolling(), to = { x: w.c.x + 15 * M, z: w.c.z };
    send(w.sim, 'creatureLook', from(w.c)); send(w.sim, 'creatureGo', to); w.sim.step(); expect([w.c.act, w.c.look ?? null]).toEqual(['go', null]);
    send(w.sim, 'creatureLook', from(w.c)); w.sim.run(5); expect(w.c.act).toBe('go');
    for (const needs of [{ food: LOOK.food - 50 }, { safe: 100 }]) {
      const { sim, c } = strolling(); Object.assign(c.needs, needs); send(sim, 'creatureLook', from(c)); expect(c.look).toBe(null);
    }
    const { sim, c, at } = strolling(); addGod(sim);
    addPlatoon(sim, addTown(sim, { god: 1, x: at.x + 120 * M, z: at.z }), 'sword', 6, c.x + 15 * M, c.z);
    send(sim, 'creatureLook', from(c)); expect(c.look).toBe(null);
  });
  it('is no order, teaches nothing, and strokes reach it meanwhile', () => {
    const { sim, c } = strolling(), told = c.told, lean = JSON.stringify(c.lean), n = c.trust;
    send(sim, 'creatureLook', from(c)); sim.run(10);
    expect([c.told, JSON.stringify(c.lean), c.trust]).toEqual([told, lean, n]);
    send(sim, 'stroke', { amount: 60 }); sim.run(5); expect([c.act, c.anim]).toEqual(['', 'happy']);
    expect(send(sim, 'creatureLook', { x: 1.5, z: 0 })).toBe('err.number');
  });
  it('goes on the same way after saving meanwhile', () => {
    const { sim, c } = strolling(); send(sim, 'creatureLook', from(c)); sim.run(7);
    const copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim)))); for (const s of [sim, copy]) s.run(300);
    expect(copy.hash()).toBe(sim.hash());
  });
});

describe('held by the hand', () => {
  it('its deed ends at once, it keeps still, and nothing is learned from that alone', () => {
    const { sim, c } = world();
    plan(sim, c);
    const deed = c.act;
    expect(send(sim, 'creatureHold', { on: 1 })).toBe(null);
    expect(heard(sim, 'creatureHeld')).toMatchObject({ id: c.id, deed });
    expect([c.act, c.thought, c.anim]).toEqual(['', 'held', 'held']);
    const at = [c.x, c.z];
    sim.run(C.hold.free - 5);
    expect([c.x, c.z, c.trust, c.lean]).toEqual([...at, C.trust, {}]);
    send(sim, 'creatureHold', { on: 0 });
    expect([c.grip, c.thought]).toEqual([null, '']);
  });
  it('a few breaths calm it, longer costs trust, and in the end it wriggles free', () => {
    const { sim, c } = world();
    c.angry = sim.tick + 300;
    send(sim, 'creatureHold', { on: 1 });
    sim.run(C.hold.free);
    expect([c.angry <= sim.tick, c.trust]).toEqual([true, C.trust]);
    sim.run(30);
    expect([c.trust, c.thought]).toEqual([C.trust - 3 * C.hold.cost, 'wriggle']);
    expect(until(sim, () => heard(sim, 'creatureFree'), C.hold.most)).toBe(true);
    expect(c.grip).toBe(null);
    // letting go for a moment does not begin the free time anew
    const { trust } = c;
    send(sim, 'creatureHold', { on: 1 }); sim.run(20);
    expect(c.trust).toBeLessThan(trust);
  });
  it('it lets go of what it carries, forgets its order and does not begin again at once', () => {
    const { sim, c } = world();
    const p = [...sim.all('person')][0];
    c.lean['throw.person'] = 100;
    send(sim, 'creatureUse', { target: p.id, deed: 'throw.person' });
    expect(until(sim, () => c.holds === p.id, 600)).toBe(true);
    send(sim, 'creatureHold', { on: 1 });
    expect([c.holds, p.heldBy, p.fly, c.order]).toEqual([0, undefined, undefined, null]);
    send(sim, 'creatureHold', { on: 0 });
    c.needs.fun = 0;
    expect(creatureOptions(sim, c).some((o) => o.deed === 'throw.person')).toBe(false);
    sim.run(C.swap.ticks + 1); c.act = ''; c.halted = null;
    expect(creatureOptions(sim, c).some((o) => o.deed === 'throw.person')).toBe(true);
  });
  it('stroked while it is held it is only comforted, a faint ends it', () => {
    const { sim, c } = world();
    plan(sim, c);
    send(sim, 'creatureHold', { on: 1 });
    send(sim, 'stroke', { amount: 100 });
    expect([c.lean, !!c.grip, c.anim]).toEqual([{}, true, 'held']);
    c.hp = 0; sim.step();
    expect([c.act, c.grip]).toEqual(['faint', null]);
    expect(send(sim, 'creatureHold', { on: 1 })).toBe('err.creature.faint');
  });
});

describe('something else instead', () => {
  /** Stopped while planning a deed, then food is put before it after n ticks */
  function stopped(n = 5, needs = {}) {
    const w = world(), { sim, c } = w;
    send(sim, 'creatureUse', { target: [...sim.all('person')][0].id, deed: 'greet' });
    until(sim, () => c.act === 'greet', 20);
    send(sim, 'creatureHold', { on: 1 }); send(sim, 'creatureHold', { on: 0 });
    sim.run(n);
    if (c.act) { c.act = ''; c.leg = null; }
    Object.assign(c.needs, { food: 1000, ...needs });
    return w;
  }
  it('food takes the place of the deed, even when it is full', () => {
    const { sim, c } = stopped();
    offer(sim, addPile(sim, c.x + 3 * M, c.z, 'food', 400));
    expect(c.act).toBe('eat.food');
    expect(c.lean).toEqual({ greet: C.swap.old, 'eat.food': C.swap.now });
    expect(heard(sim, 'creatureSwap')).toMatchObject({ from: 'greet', to: 'eat.food' });
    expect(until(sim, () => sim.events.some((e) => e.type === 'creatureDeed' && e.deed === 'eat.food'), 300)).toBe(true);
  });
  it('so does a toy, laid down or thrown', () => {
    const { sim, c } = stopped();
    offer(sim, sim.add({ kind: 'toy', toy: 'teddy', god: 0, x: c.x + 3 * M, z: c.z, rot: 0 }));
    expect([c.act, c.lean]).toEqual(['play.toy', { greet: C.swap.old, 'play.toy': C.swap.now }]);
    const b = stopped(), ball = b.sim.add({ kind: 'toy', toy: 'ball', god: 0, x: b.c.x + 9 * M, z: b.c.z, rot: 0 });
    b.sim.events = [{ type: 'thrown', id: ball.id, god: 0, x: b.c.x + 2 * M, z: b.c.z }, { type: 'rest', id: ball.id, x: ball.x, z: ball.z }]; beast.tick(b.sim);
    expect(b.c.lean).toEqual({ greet: C.swap.old, 'play.toy': C.swap.now });
  });
  it('too late it is just a meal, and only for the hungry', () => {
    const { sim, c } = stopped(C.swap.ticks + 2);
    offer(sim, addPile(sim, c.x + 3 * M, c.z, 'food', 400));
    expect([c.act === 'eat.food', c.lean]).toEqual([false, {}]);
    const w = stopped(C.swap.ticks + 2, { food: 300 });
    offer(w.sim, addPile(w.sim, w.c.x + 3 * M, w.c.z, 'food', 400));
    expect([w.c.act, w.c.lean]).toEqual(['eat.food', {}]);
  });
});

describe('called and nudged', () => {
  /** Ticks until it is at the hand, 40 m away */
  function called(trust, more = () => {}) {
    const { sim, c, at } = world(), to = { x: at.x + 22 * M, z: at.z + 62 * M };
    c.trust = trust; more(sim, c, at);
    const t = sim.tick;
    expect(send(sim, 'creatureCall', to)).toBe(null);
    expect(until(sim, () => heard(sim, 'creatureCame'), 900)).toBe(true);
    expect(dist(c.x, c.z, to.x, to.z)).toBeLessThan(3 * M);
    const n = sim.tick - t;
    sim.run(C.call.stay - 5); expect(dist(c.x, c.z, to.x, to.z)).toBeLessThan(3 * M);
    return n;
  }
  it('with much trust it comes at once and runs, with little it takes its time', () => {
    const [friend, stranger, foe] = [900, 400, 50].map((t) => called(t));
    expect(friend).toBeLessThan(stranger); expect(stranger).toBeLessThan(foe);
  });
  it('comes from its blanket too, and goes home again later', () => {
    let world0;
    called(700, (sim, c, at) => { world0 = { sim, c, at }; send(sim, 'creatureLeash', { x: at.x + 22 * M, z: at.z }); });
    const { sim, c, at } = world0;
    expect(until(sim, () => dist(c.x, c.z, at.x + 22 * M, at.z) < 30 * M, C.away + 1500)).toBe(true);
  });
  it('does not wade into the sea, and texts name the reason', () => {
    const { sim } = world();
    expect([send(sim, 'creatureCall', { x: 5, z: 5 }), send(sim, 'creatureCall', {})]).toEqual(['err.creature.place', 'err.number']);
  });
  it('a nudge is fun, teaches nothing and disturbs nothing', () => {
    const { sim, c } = world();
    plan(sim, c);
    const { act } = c, { hp, align } = c;
    c.needs.fun = 300;
    for (let i = 0; i < 10; i++) send(sim, 'creatureNudge');
    expect([c.act === act, c.lean, c.trust, c.hp >= hp, c.align]).toEqual([true, {}, C.trust, true, align]);
    expect(c.needs.fun).toBeGreaterThan(300 + C.nudge.fun - 10); expect(c.needs.fun).toBeLessThanOrEqual(300 + C.nudge.fun);
  });
});

/** What a small creature copies it likes half as much again */
const SMALL = (COPY.lean * AGES.learn[0]) / 1000;
const hand = (sim, at) => { Object.assign(sim.gods[0].hand, { x: at.x, z: at.z }); };
const done = (sim, deed) => sim.events.some((e) => e.type === 'creatureDeed' && e.deed === deed);

describe('skill', () => {
  it('every area has its deeds, words and a master', () => {
    expect(SKILLS).toHaveLength(8);
    for (const deed in SKILL_OF) expect(DEEDS[deed], deed).toBeTruthy();
    expect(addCreature(world().sim, { god: 0, x: 256 * M, z: 256 * M, grow: 1000 }).skills.build).toBe(800);
  });
  it('grows only by doing, twice as fast with the hand beside it', () => {
    const gain = (near) => {
      const { sim, c } = world(), p = [...sim.all('person')][0];
      sim.events = [];
      send(sim, 'creatureUse', { target: p.id, deed: 'dance' });
      expect(until(sim, () => { hand(sim, near ? c : { x: c.x + 90 * M, z: c.z }); return done(sim, 'dance'); }, 900)).toBe(true);
      expect(Object.values(c.skills).filter(Boolean)).toHaveLength(1);
      return [c.skills.entertain, c.trust];
    };
    const [alone, together] = [gain(false), gain(true)];
    expect([alone[0], together[0]]).toEqual([PRACTICE.gain, 2 * PRACTICE.gain]);
    expect(together[1]).toBeGreaterThan(alone[1]);
  });
  it('tribute opens a level, practice fills it, and the second is never less than the first', () => {
    const { sim, c } = world(), at = (n) => { c.skills.build = n; return skill(sim, c, 'build'); };
    expect([at(0), at(1000)]).toEqual([1000, 1000]);
    sim.gods[0].unlocked.push('creature.build.1');
    const first = [0, 150, 300, 1000].map(at);
    expect(first).toEqual([1000, 1500, 2000, 2000]);
    sim.gods[0].unlocked.push('creature.build.2');
    expect([0, 150, 300, 800, 1000].map(at)).toEqual([1000, 1500, 2000, 3000, 3000]);
  });
  it('beginners make harmless mistakes, whoever is able does not', () => {
    const slips = (n) => {
      const { sim, c } = world(); let oops = 0;
      for (let i = 0; i < 60; i++) {
        c.skills.entertain = n; c.needs.food = c.needs.rest = 900;
        send(sim, 'creatureUse', { target: [...sim.all('person')][0].id, deed: 'greet' });
        until(sim, () => done(sim, 'greet'), 600);
        if (heard(sim, 'creatureOops')) { oops++; expect(c.thought).toBe('oops.entertain'); }
      }
      return oops;
    };
    const first = slips(0);
    expect(first).toBeGreaterThan(5); expect(first).toBeLessThan(35);
    expect(slips(PRACTICE.steps[1])).toBe(0);
  });
});

describe('trust', () => {
  it('grows by strokes, but only so much a day; comfort counts more than caresses', () => {
    const { sim, c } = world();
    c.angry = sim.tick + 5000; c.last = null; c.act = ''; c.until = sim.tick + 5000;
    send(sim, 'stroke', { amount: 100 });
    expect(c.trust).toBe(C.trust + TRUST.comfort);
    for (let i = 0; i < 40; i++) { sim.run(9); c.until = sim.tick + 5000; send(sim, 'stroke', { amount: 100 }); }
    expect(c.trust).toBeLessThanOrEqual(C.trust + TRUST.strokes + 5 * TRUST.meal);
  });
  it('falls when it is hungry, when work never ends, and when it is beaten all alone', () => {
    const day = (more) => { const { sim, c } = world(); for (let i = 0; i < DAY; i += 10) { Object.assign(c.needs, { food: 900, rest: 900, fun: 900 }, more.needs); c.role = more.role ?? 'free'; c.act = ''; c.until = sim.tick + 50; sim.run(10); } return c.trust - C.trust; };
    expect(day({})).toBe(0);
    expect(day({ needs: { food: 50 } })).toBeLessThan(-60);
    expect(day({ needs: { fun: 0 }, role: 'build' })).toBeLessThan(-35);
    const beaten = (near) => { const { sim, c } = world(); hand(sim, near ? c : { x: 10 * M, z: 10 * M }); c.angry = sim.tick + 100; c.hp = 0; sim.step(); return c.trust; };
    expect([beaten(true), beaten(false)]).toEqual([C.trust, C.trust - TRUST.alone]);
  });
  it('with little of it every order takes longer', () => {
    const wait = (t) => { const { sim, c, at } = world(); c.trust = t; send(sim, 'creatureGo', { x: at.x + 30 * M, z: at.z + 30 * M }); let n = 0; while (c.step !== 1 && n < 100) { sim.step(); n++; } return n; };
    expect(wait(0)).toBeGreaterThan(wait(600) + 20);
  });
});

describe('agreements', () => {
  const tempted = (trust) => { const { sim, c } = world(); c.lean['throw.person'] = 100; c.trust = trust; c.needs.fun = 0; send(sim, 'creatureDeal', { deed: 'throw.person', on: 1 }); return creatureOptions(sim, c).find((o) => o.deed === 'throw.person')?.weight ?? 0; };
  it('hold as well as it trusts its god', () => {
    const [none, some, much] = [0, 400, TRUST.keeps].map(tempted);
    expect(none).toBeGreaterThan(some); expect(some).toBeGreaterThan(0); expect(much).toBe(0);
  });
  it('at most five, each can be dropped again', () => {
    const { sim, c } = world();
    for (const deed of DEALS.deeds.slice(0, DEALS.most)) expect(send(sim, 'creatureDeal', { deed, on: 1 })).toBe(null);
    const next = DEALS.deeds[DEALS.most];
    expect(send(sim, 'creatureDeal', { deed: next, on: 1 })).toBe('err.creature.deals');
    send(sim, 'creatureDeal', { deed: DEALS.deeds[0], on: 0 });
    expect(send(sim, 'creatureDeal', { deed: next, on: 1 })).toBe(null);
    expect(c.deals).toEqual([...DEALS.deeds.slice(1, DEALS.most), next]);
  });
});

describe('it watches the hand', () => {
  const show = (sim, e, n = COPY.times) => { for (let i = 0; i < n; i++) { sim.events = [{ god: 0, ...e }]; beast.tick(sim); } };
  it('three times in sight, and it wants to try that itself; good and evil alike', () => {
    const { sim, c, at } = world(), rock = sim.add({ kind: 'rock', x: c.x + 9 * M, z: c.z, rot: 0, size: 500, ore: 10 });
    const e = { type: 'thrown', id: rock.id, x: rock.x, z: rock.z };
    show(sim, e, 2); expect([c.copy, c.lean]).toEqual(['', {}]);
    show(sim, { ...e, x: at.x + 100 * M }, 3); show(sim, { ...e, by: 99 }, 3); show(sim, { ...e, god: 1 }, 3);
    expect(c.lean).toEqual({});
    c.act = ''; c.until = sim.tick + 1000;
    show(sim, e, 1);
    expect([c.copy, c.lean, c.why]).toEqual(['throw.rock', { 'throw.rock': SMALL }, { 'throw.rock': 'copy' }]);
    c.until = 0; sim.step();
    expect([c.act, heard(sim, 'creatureCopy')?.deed]).toEqual(['throw.rock', 'throw.rock']);
  });
  it('pouring, watering and throwing people are seen; what is agreed on is not copied', () => {
    const { sim, c } = world(), p = [...sim.all('person')][0], here = { x: c.x, z: c.z };
    for (const [e, deed] of [[{ type: 'stored', res: 'wood' }, 'help.wood'], [{ type: 'miracle', miracle: 'water' }, 'help.water'], [{ type: 'thrown', id: p.id }, 'throw.person']]) { show(sim, { ...e, ...here }); expect(c.lean[deed], deed).toBe(SMALL); }
    show(sim, { type: 'miracle', miracle: 'fire', ...here }); expect(c.lean['attack.fire']).toBeUndefined(); // it cannot do that yet
    send(sim, 'creatureDeal', { deed: 'throw.rock', on: 1 });
    show(sim, { type: 'thrown', id: sim.add({ kind: 'rock', x: c.x, z: c.z, rot: 0, size: 500, ore: 10 }).id, ...here }); expect(c.lean['throw.rock']).toBeUndefined();
  });
  it('people sent to the altar to pray are no sacrifice: nothing of that is copied', () => {
    const { sim, c, town, at } = world({ people: 6 }), altar = addBuilding(sim, town, 'altar', at.x + 30 * M, at.z + 30 * M), p = [...sim.all('person')][0];
    for (const d of [4, 5, 6, 8]) show(sim, { type: 'setDown', id: p.id, x: altar.x, z: altar.z + d * M });
    expect([c.copy, c.lean, c.seen]).toEqual(['', {}, {}]);
  });
  it('whoever is sacrificed before its eyes finds an eager helper', () => {
    const { sim, c, town, at } = world({ people: 6 });
    const altar = addBuilding(sim, town, 'altar', at.x + 30 * M, at.z + 30 * M), p = [...sim.all('person')][0];
    show(sim, { type: 'setDown', id: p.id, x: altar.x, z: altar.z });
    expect(c.lean['offer.person']).toBe(SMALL);
    const n = sim.count('person'), { mana } = sim.gods[0];
    send(sim, 'creatureUse', { target: p.id, deed: 'offer.person' });
    expect(until(sim, () => heard(sim, 'sacrifice'), 900)).toBe(true);
    expect(sim.count('person')).toBeLessThan(n); expect(sim.gods[0].mana).toBeGreaterThan(mana);
  });
});

describe('starving on its blanket', () => {
  /** A foreign village 110 m away with a full store, the blanket in the middle of it, no animals anywhere */
  function abroad(more = {}) {
    const w = world({ people: 6 }), { sim, c, town, at } = w, x = at.x + 110 * M, z = at.z;
    for (const e of [...sim.all('animal')]) sim.remove(e);
    const village = addTown(sim, { god: -1, x, z, altar: false }), store = addBuilding(sim, village, 'storehouse', x + 12 * M, z + 12 * M);
    village.stock.food = 5000; town.stock.food = 5000;
    sim.move(c, x + 4 * M, z + 20 * M); Object.assign(c.needs, { food: 150, rest: 1000, fun: 1000 }); Object.assign(c, { align: 400 }, more);
    send(sim, 'creatureLeash', { x: x + 4 * M, z: z + 20 * M });
    return { ...w, village, store, x, z: z + 20 * M };
  }
  it('it goes home for a meal by itself, leaves the foreign store alone, and comes back', () => {
    for (const align of [400, -400]) {
      const { sim, c, town, village, x, z } = abroad({ align }), stolen = [];
      expect(until(sim, () => { stolen.push(...sim.events.filter((e) => e.type === 'stolen')); return c.needs.food > 800; }, 2400), `align ${align}`).toBe(true);
      expect(town.stock.food).toBeLessThan(5000);
      if (align > 0) { expect(village.stock.food).toBe(5000); expect(stolen).toEqual([]); }
      expect(until(sim, () => Math.hypot(c.x - x, c.z - z) < C.leashRadius, 2400)).toBe(true);
      expect(c.leash).not.toBe(null);
    }
  });
  it('what lies on the blanket is enough, and without anything at home it stays', () => {
    const { sim, c, town, x, z } = abroad(); addPile(sim, x + 6 * M, z, 'food', 400);
    let far = 0; until(sim, () => { far = Math.max(far, Math.hypot(c.x - x, c.z - z)); return c.needs.food > 800; }, 1500);
    expect(c.needs.food).toBeGreaterThan(800); expect(far).toBeLessThan(C.leashRadius + 5 * M); expect(town.stock.food).toBeGreaterThan(4900);
    const poor = abroad(); poor.town.stock.food = 0; for (const b of [...poor.sim.all('building')]) if (b.type === 'field') poor.sim.remove(b);
    poor.sim.run(300); expect(poor.c.foraging).toBe(0); expect(Math.hypot(poor.c.x - poor.x, poor.c.z - poor.z)).toBeLessThan(C.leashRadius + 5 * M);
  });
  it('an order goes first, and for a minute afterwards it holds out', () => {
    const { sim, c, x, z } = abroad(); expect(until(sim, () => c.foraging, 300)).toBe(true);
    send(sim, 'creatureGo', { x, z }); expect(c.foraging).toBe(0);
    let went = 0; for (let i = 0; i < C.away - 20; i++) { sim.step(); went += c.foraging; } expect(went).toBe(0);
    expect(until(sim, () => c.foraging, 300)).toBe(true);
  });
  it('whom the story ties to a place stays there', () => {
    const { sim, c, x, z } = abroad(); delete c.leash.laid;
    sim.run(600); expect(Math.hypot(c.x - x, c.z - z)).toBeLessThan(C.leashRadius + 5 * M);
  });
});

describe('making something whole together', () => {
  function broken() {
    const w = world({ people: 6 }), { sim, c, town, at } = w, house = addBuilding(sim, town, 'cottage', at.x + 40 * M, at.z + 20 * M);
    for (const p of [...sim.all('person')]) sim.remove(p);
    c.skills.build = 500; c.role = 'free';
    return { ...w, house };
  }
  it('its own blow leaves a sign and frightens people, mending takes both away', () => {
    const { sim, c, town, house } = broken();
    c.lean['attack.house'] = 100;
    send(sim, 'creatureUse', { target: house.id, deed: 'attack.house' });
    expect(until(sim, () => house.scar, 900)).toBe(true);
    expect(town.grief).toBeGreaterThan(sim.tick);
    send(sim, 'creatureHold', { on: 1 }); send(sim, 'creatureHold', { on: 0 });
    c.lean = {};
    const { trust } = c;
    expect(send(sim, 'creatureUse', { target: house.id })).toBe(null);
    expect(c.act || c.order.deed).toBe('help.repair');
    expect(until(sim, () => { hand(sim, c); return heard(sim, 'mended'); }, 2 * DAY)).toBe(true);
    expect(heard(sim, 'mended').together).toBe(1);
    expect([house.hp, house.scar]).toEqual([maxHp(house), undefined]);
    expect(town.grief <= sim.tick).toBe(true);
    expect(c.trust).toBeGreaterThanOrEqual(trust + TRUST.mended);
  });
  it('with the hand beside it, the work goes twice as fast', () => {
    const work = (near) => { const { sim, c, house } = broken(); damage(sim, house, 200, 1); send(sim, 'creatureUse', { target: house.id }); until(sim, () => { hand(sim, near ? c : { x: 10 * M, z: 10 * M }); return c.leg?.do === 'hammer' && c.step === 2; }, 1500); const was = house.repair.work; sim.step(); return house.repair.work - was; };
    expect(work(true)).toBe(2 * work(false));
  });
  it('unasked it only mends what it has broken itself, once it is fond of its god', () => {
    const { sim, c, house } = broken(), wants = () => creatureOptions(sim, c).some((o) => o.deed === 'help.repair');
    damage(sim, house, 200, 1); c.trust = 700; expect(wants()).toBe(false);
    house.scar = 1; expect(wants()).toBe(true);
    c.trust = 300; expect(wants()).toBe(false);
  });
});

describe('older games and the same course for everybody', () => {
  it('a saved leash is a blanket now, trust begins as for anybody', () => {
    const { sim, c, at } = world(), data = JSON.parse(JSON.stringify(saveGame(sim)));
    const old = JSON.stringify(data.state).includes('"trust"');
    expect(old).toBe(true);
    for (const k of ['trust', 'grip', 'halted', 'spent', 'away', 'nudged', 'skills', 'seen', 'copy', 'fond', 'deals', 'why', 'vices', 'helper', 'orders']) delete c[k];
    Object.assign(c, { sore: 120, thought: 'sulk', leash: { target: 0, x: at.x + 22 * M, z: at.z + 22 * M, r: C.leashRadius } });
    const again = loadGame(JSON.parse(JSON.stringify(saveGame(sim)))), b = [...again.all('creature')][0];
    again.step();
    expect([b.skills.carry, b.deals]).toEqual([0, []]);
    expect([b.trust, b.sore, b.thought === 'sulk', b.leash.r]).toEqual([C.trust, undefined, false, C.leashRadius]);
    again.run(500);
  });
  it('goes on the same way after saving while it is held', () => {
    const { sim, c } = world();
    plan(sim, c); send(sim, 'creatureHold', { on: 1 }); sim.run(7);
    const copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
    for (const s of [sim, copy]) { s.command({ type: 'creatureHold', god: 0, on: 0 }); s.run(600); }
    expect(copy.hash()).toBe(sim.hash());
  });
});
