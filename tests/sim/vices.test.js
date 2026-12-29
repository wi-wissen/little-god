// Bad habits, the two helpers and the four natures of the creature (docs/SPIELREGELN.md, section 11).
import { describe, it, expect } from 'vitest';
import { DAY, M, dist } from '../../src/sim/fixed.js';
import { CREATURE as C, DEEDS, HELPER, CHARACTER, VICE, VICES } from '../../src/sim/data/creature.js';
import { addGod } from '../../src/sim/gods.js';
import { addCreature, creatureOptions, kindnessOf, natureOf, viceStep } from '../../src/sim/systems/creature.js';
import { hurtCreature } from '../../src/sim/systems/creature/body.js';
import { urge } from '../../src/sim/systems/creature/mind.js';
import { SYSTEMS } from '../../src/sim/systems/index.js';
import { addPile } from '../../src/sim/systems/flora.js';
import { addPlatoon } from '../../src/sim/systems/army.js';
import { saveGame, loadGame } from '../../src/sim/serialize.js';
import { addBuilding, addTown } from '../../src/sim/town.js';
import { maxHp } from '../../src/sim/work/sites.js';
import { DICTS } from '../../src/i18n/index.js';
import { smallTown } from './towns.js';

function world({ people = 6 } = {}) {
  const w = smallTown({ people }), c = addCreature(w.sim, { god: 0, species: 'lion', name: 'Bo', x: w.at.x + 22 * M, z: w.at.z + 22 * M });
  return { ...w, c };
}
const send = (sim, type, more = {}) => { sim.command({ type, god: 0, ...more }); sim.step(); return sim.events.find((e) => e.type === 'reject')?.code ?? null; };
const until = (sim, fn, max = 3000) => { for (let i = 0; i < max; i++) { sim.step(); if (fn()) return true; } return false; };
const heard = (sim, type) => sim.events.find((e) => e.type === type);
const beast = SYSTEMS.find((s) => s.id === 'creature');
const offer = (sim, e) => { sim.events = [{ type: 'setDown', id: e.id, god: 0, x: e.x, z: e.z }]; beast.tick(sim); };
/** Days in which nothing happens to it but what `more` sets */
function days(w, n, more = {}) {
  const { sim, c } = w;
  for (let i = 0; i < n * DAY; i += 10) {
    Object.assign(c.needs, { food: 800, rest: 900, fun: 900 }, more.needs);
    c.act = ''; c.leg = null; c.until = sim.tick + 50; c.role = more.role ?? 'free';
    if (!more.alone) c.tended = sim.tick;
    if (more.busy) c.others = sim.tick;
    sim.run(10);
  }
  return c;
}

describe('bad habits', () => {
  it('greed comes from overfeeding, food as a bribe and long hunger', () => {
    const { sim, c } = world();
    c.needs.food = 890; c.halted = { deed: 'greet', until: sim.tick + 50 };
    offer(sim, addPile(sim, c.x + 3 * M, c.z, 'food', 400));
    expect(c.vices.greed).toBe(VICE.greed.over + VICE.greed.treat);
    expect(days(world(), 2, { alone: true, needs: { food: 60 } }).vices.greed).toBeGreaterThan(50);
    expect(days(world(), 2, { needs: { food: 60 } }).vices.greed).toBe(0); // somebody is there for it
  });
  it('envy comes from praise for mean deeds, and from two days without a glance while the hand cares for others', () => {
    const { sim, c } = world();
    c.last = { deed: 'attack.person', tick: sim.tick, sum: 0, part: 0 };
    send(sim, 'stroke', { amount: 100 }); expect(c.vices.envy).toBe(VICE.envy.praise);
    c.last = { deed: 'greet', tick: sim.tick, sum: 0, part: 0 }; sim.run(10); send(sim, 'stroke', { amount: 100 }); expect(c.vices.envy).toBeLessThan(VICE.envy.praise);
    c.last = { deed: 'attack.army', tick: sim.tick, sum: 0, part: 0 }; const was = c.vices.envy; sim.run(10); send(sim, 'stroke', { amount: 100 }); expect(c.vices.envy).toBeLessThanOrEqual(was); // defence is no meanness
    expect(days(world(), 4, { alone: true, busy: true }).vices.envy).toBeGreaterThan(100);
    expect(days(world(), 4, { alone: true }).vices.envy).toBe(0);
    expect(days(world(), 4, { busy: true }).vices.envy).toBe(0);
  });
  it('defiance comes from being held too long, endless work and too many orders', () => {
    const { sim, c, at } = world();
    send(sim, 'creatureHold', { on: 1 }); sim.run(C.hold.free); expect(c.vices.defiance).toBe(0);
    sim.run(30); expect(c.vices.defiance).toBe(3 * VICE.defiance.held);
    expect(days(world(), 2, { alone: true, role: 'build', needs: { fun: 0 } }).vices.defiance).toBeGreaterThan(50);
    expect(days(world(), 2, { role: 'build', needs: { fun: 0 } }).vices.defiance).toBe(0);
    const w = world();
    for (let i = 0; i < VICE.defiance.orders + 3; i++) { expect(w.c.vices.defiance).toBe(i > VICE.defiance.orders ? (i - VICE.defiance.orders) * VICE.defiance.order : 0); send(w.sim, 'creatureGo', { x: at.x + (20 + i) * M, z: at.z + 30 * M }); }
  });
  it('goes back as soon as the reason is gone, from every step; a habit grows a little while there is one', () => {
    for (const v of [240, 480, 900]) { const w = world(); w.c.vices.envy = v; expect(days(w, 2).vices.envy, String(v)).toBeLessThan(v - 100); }
    const w = world(); w.c.vices.envy = 600; w.c.vexed.envy = w.sim.tick;
    expect(days(w, 0.4).vices.envy).toBeGreaterThan(600);
    w.c.vices.envy = 300; w.c.vexed.envy = w.sim.tick; expect(days(w, 0.4).vices.envy).toBe(300);
  });
  /** So many minutes of ordinary life while the hand looks after the town; every so often (minutes, 0 never) it strokes the creature for three seconds. @returns the highest and the last value of every vice */
  function life(w, minutes, every, more = () => {}) {
    const { sim, c } = w, most = { greed: 0, envy: 0, defiance: 0 }, news = [];
    for (let i = 0; i < minutes * 600; i++) {
      const k = every ? i % (every * 600) : -1;
      if (k === 0 || k === 10 || k === 20) sim.command({ type: 'stroke', god: 0, amount: 100 });
      if (i % 600 === 0) c.others = sim.tick;
      more(w, i);
      sim.step();
      news.push(...sim.events.filter((e) => /^creature(Lonely|Vexed)$/.test(e.type)).map((e) => [e.type.slice(8), e.step ?? 0, Math.round(i / 600), e.vice]));
      for (const v of VICES) most[v] = Math.max(most[v], c.vices[v]);
    }
    return { most, last: { ...c.vices }, news };
  }
  it('whoever looks after it for a moment every five minutes never has trouble with it, not even at work all day', () => {
    for (const role of ['free', 'build', 'fight']) { const w = world({ people: 12 }); w.c.role = role; const { most } = life(w, 120, 5); for (const v of VICES) expect(most[v], `${role} ${v}`).toBeLessThan(300); }
  }, 120_000);
  it('forgotten altogether it is at its worst after about an hour, and says so long before', () => {
    const w = world({ people: 12 }), { most, news } = life(w, 45, 0), envy = news.filter((n) => n[3] === 'envy' || n[0] === 'Lonely');
    expect(most.envy).toBeGreaterThan(450); expect(most.envy).toBeLessThan(800);
    expect(envy.map((n) => n.slice(0, 2))).toEqual([['Lonely', 0], ['Vexed', 1], ['Vexed', 2]]);
    expect(envy[0][2]).toBe((2 * DAY) / 600); expect(envy[1][2]).toBeLessThan(32);
    let sighs = 0; life(w, 5, 0, () => { if (w.c.thought === 'lonely' && w.c.anim === 'envy') sighs++; }); expect(sighs).toBeGreaterThan(50);
    life(w, 20, 0); expect(w.c.vices.envy).toBe(1000);
  }, 120_000);
  it('from the very top it is gone after about ten minutes of care', () => {
    const w = world({ people: 12 }); life(w, 17, 0); for (const v of VICES) { w.c.vices[v] = 1000; w.c.vexed[v] = w.sim.tick; }
    life(w, 6, 5); expect(Math.max(...VICES.map((v) => w.c.vices[v]))).toBeGreaterThan(300);
    life(w, 5, 5); for (const v of VICES) expect(w.c.vices[v], v).toBeLessThan(50);
  }, 120_000);
  it('two things to choose from do a stubborn head good', () => {
    const { sim, c } = world();
    c.vices.defiance = 400; c.halted = { deed: 'greet', until: sim.tick + 50 };
    sim.add({ kind: 'toy', toy: 'teddy', god: 0, x: c.x - 3 * M, z: c.z, rot: 0 });
    offer(sim, addPile(sim, c.x + 3 * M, c.z, 'food', 400));
    expect(heard(sim, 'creatureChose')).toBeTruthy();
    expect(c.vices.defiance).toBeLessThanOrEqual(400 - VICE.defiance.choice);
    expect(['eat.food', 'play.toy']).toContain(c.act);
  });
  it('with a vice it does what nobody else would: hoards, topples, snatches; with little trust at home first, but never the last food nor the whole thing', () => {
    const { sim, c, town, at } = world(), wants = (deed) => creatureOptions(sim, c).some((o) => o.deed === deed);
    const well = addBuilding(sim, town, 'column', at.x + 40 * M, at.z + 22 * M);
    c.trust = 100;
    expect(['vice.hoard', 'vice.topple', 'vice.snatch'].map(wants)).toEqual([false, false, false]);
    Object.assign(c.vices, { greed: 900, envy: 900 }); c.needs.fun = 100; c.needs.food = 500;
    expect(['vice.hoard', 'vice.topple'].map(wants)).toEqual([true, true]);
    c.trust = 900; expect(['vice.hoard', 'vice.topple'].map(wants)).toEqual([false, false]);
    c.trust = 100; c.vices.defiance = 0;
    const before = town.stock.food;
    const order = (cmd) => { for (let i = 0; i < 20 && !c.act && !c.order; i++) send(sim, 'creatureUse', cmd); };
    c.act = ''; order({ target: [...sim.all('building')].find((b) => b.type === 'storehouse' || b.type === 'granary' || b.type === 'centre').id, deed: 'vice.hoard' });
    expect(until(sim, () => heard(sim, 'creatureVice'), 900)).toBe(true);
    expect(town.stock.food).toBeLessThan(before);
    for (let i = 0; i < 30; i++) { c.act = ''; c.leg = null; c.order = null; c.orders.n = 0; send(sim, 'creatureUse', { target: well.id, deed: 'vice.topple' }); until(sim, () => !c.act && !c.order, 400); }
    expect([sim.get(well.id) === well, well.hp < maxHp(well), well.hp * 1000 >= maxHp(well) * VICE.spare]).toEqual([true, true, true]);
  });
  it('defiant it says no now and then, more often with little trust, and takes less harm', () => {
    const nos = (vice, trust) => { const { sim, c, at } = world(); let n = 0; for (let i = 0; i < 80; i++) { c.vices.defiance = vice; c.trust = trust; c.orders.n = 0; send(sim, 'creatureGo', { x: at.x + 25 * M, z: at.z + 25 * M }); if (heard(sim, 'creatureNo')) n++; } return n; };
    const [none, some, many] = [nos(0, 400), nos(600, 900), nos(900, 100)];
    expect(none).toBe(0); expect(some).toBeGreaterThan(0); expect(many).toBeGreaterThan(some);
    const hit = (v) => { const { sim, c } = world(); c.vices.defiance = v; c.fat = 0; hurtCreature(sim, c, 100, 1); return maxLife(c) - c.hp; }, maxLife = () => 1000;
    expect([hit(0), hit(900)]).toEqual([100, 100 - (3 * VICE.hide) / 10]);
  });
});

describe('the helpers', () => {
  it('Flaum teaches good things faster, Russ mean ones, both together half as much', () => {
    const learned = (helper, deed) => { const { sim, c } = world(); c.helper = helper; c.last = { deed, tick: sim.tick, sum: 0, part: 0 }; send(sim, 'stroke', { amount: 100 }); return c.lean[deed]; };
    expect(['', 'flaum', 'russ', 'both'].map((h) => learned(h, 'greet'))).toEqual([18, 27, 18, 22]);
    expect(['', 'flaum', 'russ', 'both'].map((h) => learned(h, 'steal'))).toEqual([18, 18, 27, 22]);
  });
  it('they move its mood, its vices and its nature a little', () => {
    const { sim, c } = world(), at = (h, need) => { c.helper = h; return urge(sim, c, need); };
    expect(at('flaum', 'rage')).toBeLessThan(at('', 'rage')); expect(at('russ', 'duty')).toBeLessThan(at('', 'duty'));
    const [none, flaum, russ, both] = ['', 'flaum', 'russ', 'both'].map((helper) => { const w = world(); w.c.helper = helper; w.c.vices.greed = 900; w.c.tended = -DAY; return days(w, 3, { alone: true }); });
    expect(flaum.vices.greed).toBeLessThan(none.vices.greed);
    expect([none.align, both.align]).toEqual([0, 0]); expect(flaum.align).toBeGreaterThan(10); expect(russ.align).toBe(-flaum.align);
  });
  it('one of them explains what that was about, not all the time, and there are words for everything', () => {
    const { sim, c } = world();
    expect(send(sim, 'creatureHelper', { who: 'mira' })).toBe('err.creature.helper');
    send(sim, 'creatureHelper', { who: 'russ' });
    const say = () => { c.halted = { deed: 'greet', until: sim.tick + 50 }; c.act = ''; offer(sim, addPile(sim, c.x + 3 * M, c.z, 'food', 400)); return heard(sim, 'helperSays'); };
    expect(say()).toMatchObject({ who: 'russ', topic: 'swap', tone: 'against', id: c.id });
    expect(say()).toBeUndefined();
    sim.run(HELPER.rest); expect(say()).toBeTruthy();
    for (const lang of ['de', 'en']) for (const who of ['flaum', 'russ']) for (const t of ['swap', 'oops', 'free', 'copy', 'mean', 'eat', 'hoard', 'topple', 'snatch', 'no']) expect(DICTS[lang][`helper.${who}.${t}`], `${who} ${t}`).toBeTruthy();
    for (const lang of ['de', 'en']) for (const v of VICES) for (const k of ['', '.why', '.help']) expect(DICTS[lang][`vice.${v}${k}`]).toBeTruthy();
  });
});

describe('four natures', () => {
  it('kindness and trust make them', () => {
    const { c } = world(), of = (align, trust) => natureOf(Object.assign(c, { align, trust }));
    expect([of(300, 700), of(300, 100), of(-300, 700), of(-300, 100), of(0, 700), of(300, 400)]).toEqual(['guardian', 'timid', 'accomplice', 'tyrant', '', '']);
  });
  it('the word for its kindness follows the thresholds of its fighting', () => {
    const { c } = world(), at = (align) => kindnessOf(Object.assign(c, { align }));
    expect([-1000, -600, -599, -200, -199, 0, 199, 200, 599, 600].map(at)).toEqual([0, 0, 1, 1, 2, 2, 2, 3, 3, 4]);
    for (const lang of ['de', 'en']) for (let i = 0; i < 5; i++) expect(DICTS[lang][`ui.kind.${i}`]).toBeTruthy();
  });
  it('hungry and gentle, it says that it does not eat people, and only once in a while', () => {
    const { sim, c } = world(), p = [...sim.all('person')][0]; Object.assign(c, { align: 300 }); c.needs.food = 100; sim.move(p, c.x + 3 * M, c.z);
    offer(sim, p); expect(heard(sim, 'creatureGentle')).toBeTruthy(); expect(c.act).not.toBe('eat.person');
    offer(sim, p); expect(heard(sim, 'creatureGentle')).toBeUndefined();
  });
  /** A game of twelve days with the same creature, raised in four ways: what the hand asks for and praises, who sits with it, and whether anybody looks after it */
  function raise({ kind, close }) {
    const w = world({ people: 10 }), { sim, c, town } = w, wish = kind ? 'greet' : 'throw.person';
    town.stock.food = 1e6; c.helper = kind ? 'flaum' : 'russ';
    for (let i = 0; i < 12 * DAY; i += 5) {
      if (close) { Object.assign(sim.gods[0].hand, { x: c.x, z: c.z }); for (const k of ['food', 'fun']) c.needs[k] = Math.max(c.needs[k], 600); } else c.needs.food = Math.min(c.needs.food, 60);
      if (c.last?.deed === wish && sim.tick - c.last.tick < 5 && !c.act) sim.command({ type: 'stroke', god: 0, amount: 60 });
      const p = i % 600 === 0 && [...sim.all('person')].find((q) => !q.door && q.heldBy === undefined && !q.fly);
      if (p) sim.command({ type: 'creatureUse', god: 0, target: p.id, deed: wish });
      if (!close && i % 1200 === 600) sim.command({ type: 'creatureHold', god: 0, on: 1 });
      sim.run(5);
    }
    return w;
  }
  it('come out of four upbringings, and nobody was ever hurt for it', () => {
    const out = {};
    for (const [name, how] of Object.entries({ guardian: { kind: true, close: true }, timid: { kind: true, close: false }, accomplice: { kind: false, close: true }, tyrant: { kind: false, close: false } })) {
      const { c } = raise(how);
      out[name] = { trust: c.trust, align: c.align };
    }
    expect(out.guardian.trust).toBeGreaterThanOrEqual(CHARACTER.close); expect(out.accomplice.trust).toBeGreaterThanOrEqual(CHARACTER.close);
    expect(out.timid.trust).toBeLessThan(CHARACTER.strange); expect(out.tyrant.trust).toBeLessThan(CHARACTER.strange);
    for (const k of ['guardian', 'timid']) expect(out[k].align, k).toBeGreaterThan(0);
    for (const k of ['accomplice', 'tyrant']) expect(out[k].align, k).toBeLessThanOrEqual(CHARACTER.evil);
  }, 120_000);
  it('the guardian feels more duty, the accomplice is mean where the hand is, the tyrant strikes harder', () => {
    const { sim, c } = world();
    const duty = (align, trust) => { Object.assign(c, { align, trust }); return urge(sim, c, 'duty'); };
    expect(duty(300, 700)).toBe(duty(300, 400) + CHARACTER.duty);
    const w = world(), other = addGod(w.sim), far = addTown(w.sim, { god: other.id ?? 1, x: w.at.x + 70 * M, z: w.at.z }), store = addBuilding(w.sim, far, 'storehouse', w.at.x + 70 * M, w.at.z);
    far.stock.food = 3000; w.town.stock.food = 0; Object.assign(w.c, { align: -400, trust: 700 });
    const steal = (x) => { Object.assign(w.sim.gods[0].hand, { x, z: store.z }); return creatureOptions(w.sim, w.c).find((o) => o.deed === 'steal')?.weight ?? 0; };
    expect(steal(store.x)).toBeGreaterThan(5 * steal(store.x - 90 * M));
  });
  it('the timid one runs from soldiers', () => {
    const { sim, c, at } = world();
    addGod(sim); const far = addTown(sim, { god: 1, x: at.x + 120 * M, z: at.z });
    Object.assign(c, { align: 500, trust: 100, act: '', until: 0 });
    addPlatoon(sim, far, 'sword', 6, c.x + 20 * M, c.z);
    const foe = () => [...sim.all('person')].filter((p) => p.platoon).reduce((d, p) => Math.min(d, dist(p.x, p.z, c.x, c.z)), Infinity), first = foe();
    expect(until(sim, () => heard(sim, 'creatureHides'), 60)).toBe(true);
    expect(c.thought).toBe('hide');
    sim.run(80); expect(foe()).toBeGreaterThan(first);
  });
});

it('goes on the same way after saving, vices, helper and all', () => {
  const { sim, c } = world();
  Object.assign(c.vices, { greed: 700, envy: 700, defiance: 700 }); c.helper = 'both'; c.trust = 200; c.tended = -DAY; sim.run(300);
  const copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim)))); sim.run(1500); copy.run(1500);
  expect(copy.hash()).toBe(sim.hash());
  for (const d in DEEDS) if (DEEDS[d].vice) expect(VICES).toContain(DEEDS[d].vice);
  expect(viceStep(c, 'greed')).toBeGreaterThan(0);
});
