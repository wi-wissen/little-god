// Protecting, giving up, beside itself, scuffling (docs/SPIELREGELN.md, section 11). Above all: a purely good creature never kills.
import { describe, it, expect } from 'vitest';
import { DAY, M, dist } from '../../src/sim/fixed.js';
import { CREATURE as C, DEEDS, DESPAIR as D, PRACTICE, GAZE, SPARED } from '../../src/sim/data/creature.js';
import { addGod } from '../../src/sim/gods.js';
import { addCreature, creatureOptions, maxHp } from '../../src/sim/systems/creature.js';
import { hurt } from '../../src/sim/systems/people.js';
import { addPlatoon } from '../../src/sim/systems/army.js';
import { isCivil } from '../../src/sim/systems/army/muster.js';
import { saveGame, loadGame } from '../../src/sim/serialize.js';
import { addTown, addPerson } from '../../src/sim/town.js';
import { plantRock } from '../../src/sim/systems/flora.js';
import { SYSTEMS } from '../../src/sim/systems/index.js';
import feelings from '../../src/sim/systems/feelings.js';
import { DICTS } from '../../src/i18n/index.js';
import { smallTown } from './towns.js';

const send = (sim, type, more = {}) => { sim.command({ type, god: 0, ...more }); sim.step(); return sim.events.find((e) => e.type === 'reject')?.code ?? null; };
const until = (sim, fn, max = 3000) => { for (let i = 0; i < max; i++) { sim.step(); if (fn()) return true; } return false; };
const heard = (sim, type) => sim.events.find((e) => e.type === type);
/** The own town with a grown creature, and a hostile one far away */
function world({ align = 0, trust = 600, grow = 600, people = 8 } = {}) {
  const { sim, town, at } = smallTown({ people }), c = addCreature(sim, { god: 0, species: 'lion', name: 'Bo', x: at.x + 22 * M, z: at.z + 22 * M, grow });
  addGod(sim);
  const other = addTown(sim, { god: 1, x: at.x + 150 * M, z: at.z });
  Object.assign(c, { align, trust });
  return { sim, town, at, c, other };
}
const foes = (w, n = 8, dx = 12) => addPlatoon(w.sim, w.other, 'sword', n, w.c.x + dx * M, w.c.z);

describe('protecting', () => {
  it('it goes for a foe close to its people, unasked and without a stain; nobody who hides or is evil does', () => {
    const wants = (o, near = true) => { const w = world(o); addPerson(w.sim, w.town, w.c.x + 5 * M, w.c.z, { days: 8 }); if (!near) for (const p of [...w.sim.all('person')]) w.sim.move(p, w.at.x - 90 * M, w.at.z); foes(w); return creatureOptions(w.sim, w.c).find((q) => q.deed === 'protect')?.weight ?? 0; };
    expect(wants({ align: 300 })).toBeGreaterThan(wants({ align: 0 })); expect(wants({ align: 0 })).toBeGreaterThan(0);
    expect([wants({ align: 300 }, false), wants({ align: 300, trust: 100 }), wants({ align: -400 })]).toEqual([0, 0, 0]);
    const w = world({ align: 100 }), { sim, c } = w; foes(w, 4); addPerson(sim, w.town, c.x + 6 * M, c.z, { days: 8 });
    send(sim, 'creatureUse', { target: [...sim.all('person')].find((p) => p.platoon).id, deed: 'protect' });
    expect(until(sim, () => sim.events.some((e) => e.type === 'creatureDeed' && e.deed === 'protect'), 900)).toBe(true);
    expect(c.align).toBeGreaterThanOrEqual(100);
    expect(c.skills.protect).toBeGreaterThan((600 * PRACTICE.born) / 1000);
  });
});

describe('fighting without killing', () => {
  it('soldiers struck down by a good creature give up, go home without weapons and are not called again soon', () => {
    const w = world({ align: 300 }), { sim, c, other } = w, q = foes(w, 5);
    const men = [...sim.all('person')].filter((p) => p.platoon === q.id).map((p) => p.id);
    let died = 0; const gave = new Set();
    for (let i = 0; i < 900 && gave.size < 3; i++) { c.hp = maxHp(c); if (!c.act && !c.order) { const t = [...sim.all('person')].find((p) => p.platoon === q.id); if (t) sim.command({ type: 'creatureUse', god: 0, target: t.id, deed: 'attack.army' }); } sim.step(); for (const e of sim.events) { if (e.type === 'died' && e.by === 0) died++; if (e.type === 'yielded') { gave.add(e.id); expect(sim.events.some((f) => f.type === 'fell' && f.id === e.id && f.spared)).toBe(true); } } }
    expect([gave.size >= 3, died]).toEqual([true, 0]);
    const p = sim.get([...gave][0]);
    expect([men.includes(p.id), p.platoon, p.town, p.spared > sim.tick, isCivil(sim, p, other.id)]).toEqual([true, undefined, other.id, true, false]);
    expect(SPARED).toBeGreaterThan(DAY);
    // then he looks after it for a while, and does not run from it any more, whatever it does
    expect(p.sparedBy).toBe(0);
    let stood = 0, fled = 0;
    for (let i = 0; i < 300; i++) { c.hp = maxHp(c); sim.step(); const o = sim.get(p.id); if (o.act === 'gaze') { stood++; expect(o.path ?? null).toBe(null); } if (o.act === 'flee') fled++; }
    expect(stood).toBeGreaterThan(20); expect(stood).toBeLessThanOrEqual(GAZE.ticks + 10); expect(fled).toBe(0);
  });
  it('an evil or undecided one kills as before', () => {
    for (const align of [0, -500]) { const w = world({ align }), { sim, c } = w; foes(w, 5); let n = 0; for (let i = 0; i < 600 && !n; i++) { c.hp = maxHp(c); if (!c.act && !c.order) sim.command({ type: 'creatureUse', god: 0, target: [...sim.all('person')].find((p) => p.platoon).id, deed: 'attack.army' }); sim.step(); n += sim.events.filter((e) => e.type === 'died' && e.by === 0).length; } expect(n, String(align)).toBeGreaterThan(0); }
  });
  it('a purely good creature never kills: not of its own accord, not by any order, not with rocks, not beside itself', () => {
    const w = world({ align: 1000, grow: 1000 }), { sim, c, at } = w;
    // everything it could have learned, a god who gives every order, a town full of foes
    for (const d in DEEDS) c.lean[d] = 100;
    sim.options.free = 1; sim.gods[0].alignment = -1000; c.skills.throw = 0; c.helper = 'russ';
    const deadly = [], rocks = Array.from({ length: 6 }, (_, i) => plantRock(sim, c.x + (4 + i) * M, c.z + 5 * M, { ore: 0 }));
    let frantic = 0;
    for (let i = 0; i < 2 * DAY; i++) {
      c.align = 1000; c.hp = Math.max(c.hp, 3000); c.vices.greed = c.vices.envy = 900;
      if (i % 400 === 0) foes(w, 8, 10);
      if (i % 1500 === 700) { c.despair = 1000; c.wild = -1; }
      if (c.frantic) frantic++;
      // starving, with people laid before it
      if (i % 90 === 0) { const p = [...sim.all('person')].find((q) => !q.platoon && !q.door && q.heldBy === undefined && !q.fly); if (p) { c.needs.food = 0; c.order = null; if (c.act !== 'faint' && c.act !== 'duel') { c.act = ''; c.leg = null; c.holds = 0; } sim.move(p, c.x + 2 * M, c.z); const { events } = sim; sim.events = [{ type: 'setDown', id: p.id, god: 0, x: p.x, z: p.z }]; SYSTEMS.find((q) => q.id === 'creature').tick(sim); for (const e of sim.events) if (e.type === 'died' && e.by === 0) deadly.push([i, 'gift', e.cause]); sim.events = events; expect(c.act).not.toBe('eat.person'); } }
      if (i % 25 === 0) {
        const all = [...sim.all('person'), ...rocks.filter((r) => sim.get(r.id) === r), ...sim.all('building'), ...sim.all('animal')].filter((e) => e.heldBy === undefined && !e.fly), t = all[sim.rng.int(all.length)], keys = Object.keys(DEEDS);
        sim.command({ type: 'creatureUse', god: 0, target: t.id, ...(i % 50 ? { deed: keys[sim.rng.int(keys.length)] } : {}) });
      }
      sim.step();
      for (const e of sim.events) if (e.type === 'died' && e.by === 0) deadly.push([i, c.act, e.cause]);
      if (sim.count('person') < 12) for (let k = 0; k < 10; k++) addPerson(sim, w.town, at.x + k * M, at.z + 20 * M);
    }
    expect(deadly).toEqual([]);
    expect(frantic).toBeGreaterThan(100);
    const p = [...sim.all('person')].find((q) => !q.door && q.heldBy === undefined && !q.fly);
    c.frantic = c.tantrum = null; c.hp = maxHp(c); c.weak = 0; if (c.act === 'faint') c.act = '';
    for (const deed of ['eat.person', 'throw.person', 'offer.person', 'attack.person']) expect(sim.check({ type: 'creatureUse', god: 0, target: p.id, deed }), deed).toBe('err.creature.gentle');
  }, 120_000);
});

describe('beside itself', () => {
  /** Foes kill n of its people beside it */
  function slaughter(align, n = 12) {
    const w = world({ align }), { sim, c, town } = w, q = foes(w, 8, 14);
    c.act = ''; c.until = sim.tick + 5000;
    for (let i = 0; i < n && !c.frantic; i++) { const p = addPerson(sim, town, c.x + 3 * M, c.z + 3 * M, { days: 8 }); sim.step(); c.until = sim.tick + 5000; hurt(sim, p, 999, 'battle', 1); feelings.tick(sim); }
    return { ...w, q };
  }
  it('several of its people die before its eyes: despair grows and fades', () => {
    const { c, sim } = slaughter(0, 4);
    expect(c.frantic).toBe(null); expect(c.despair).toBeGreaterThan(400);
    const was = c.despair; sim.run(100); expect(c.despair).toBeLessThanOrEqual(was - 90);
    expect(slaughter(-500).c.despair).toBe(0); expect(slaughter(-500).c.frantic).toBe(null);
  });
  it('a purely good one stands before them, roars the weapons out of their hands and pays for it; the town loves it', () => {
    const { sim, c, town } = slaughter(800);
    expect(c.frantic?.kind).toBe('shield');
    expect([send(sim, 'creatureGo', { x: c.x + 20 * M, z: c.z }), send(sim, 'creatureCall', { x: c.x, z: c.z })]).toEqual(['err.creature.frantic', 'err.creature.frantic']);
    const mate = addPerson(sim, town, c.x + 2 * M, c.z, { days: 8 }), { hp } = c;
    hurt(sim, mate, 60, 'battle', 1); expect([mate.hp, c.hp < hp]).toEqual([100, true]);
    let gave = 0, died = 0;
    until(sim, () => { for (const e of sim.events) { if (e.type === 'yielded') gave++; if (e.type === 'died' && e.by === 0) died++; } return !c.frantic; }, D.ticks + 5);
    expect([gave > 0, died, c.frantic]).toEqual([true, 0, null]);
    expect(c.needs.rest).toBeLessThanOrEqual(D.tired); expect(c.align).toBeGreaterThan(780);
  });
  it('in between it may kill, only the armed; it is not proud of it, and people keep away', () => {
    const { sim, c, other } = slaughter(0), civil = addPerson(sim, other, c.x + 4 * M, c.z, { days: 8 });
    expect(c.frantic?.kind).toBe('wild');
    const by = [];
    until(sim, () => { c.hp = maxHp(c); for (const e of sim.events) if (e.type === 'died' && e.by === 0) by.push(e.id); return !c.frantic; }, D.ticks + 5);
    expect(by.length).toBeGreaterThan(0); expect(by).not.toContain(civil.id); expect(sim.get(civil.id)?.hp).toBeGreaterThan(0);
    expect(c.align).toBeLessThanOrEqual(-D.guilt + 5);
    expect([c.after, c.grieves]).toEqual(['wild', D.grieves]);
  });
  it('held or stroked for three seconds it comes back; comfort on the same day brings trust, loneliness defiance', () => {
    const { sim, c } = slaughter(0);
    expect(send(sim, 'creatureHold', { on: 1 })).toBe(null);
    expect(until(sim, () => heard(sim, 'creatureCalm'), D.calm + 5)).toBe(true);
    send(sim, 'creatureHold', { on: 0 });
    const { trust } = c;
    for (let i = 0; i < 4 && c.grieves; i++) { sim.run(10); send(sim, 'stroke', { amount: 100 }); }
    expect([c.grieves, c.trust >= trust + D.trust]).toEqual([0, true]);
    const alone = slaughter(0); alone.c.numb = alone.sim.tick + 3; alone.c.frantic = null; alone.c.grieves = D.grieves; alone.c.vices.defiance = 0; alone.sim.run(5);
    expect(alone.c.vices.defiance).toBe(2 * D.alone); // half-grown
  });
  it('at most once a day', () => {
    const { sim, c } = slaughter(0); c.frantic = null; c.despair = 1000; sim.step(); expect(c.frantic).toBe(null);
    c.wild -= 1; c.despair = 1000; sim.step(); expect(c.frantic).toBeTruthy();
  });
  it('goes on the same way after saving in the middle of it', () => {
    const { sim } = slaughter(800); sim.run(20);
    const copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim)))); sim.run(600); copy.run(600); expect(copy.hash()).toBe(sim.hash());
  });
});

it('a nudge begins a scuffle with the hand, which practises wrestling', () => {
  const { sim, c } = world({ grow: 0 });
  Object.assign(c, { act: '', until: sim.tick + 1000 }); Object.assign(sim.gods[0].hand, { x: c.x + 2 * M, z: c.z });
  send(sim, 'creatureNudge'); expect(c.act).toBe('tussle');
  expect(until(sim, () => sim.events.some((e) => e.type === 'creatureDeed' && e.deed === 'tussle'), 80)).toBe(true);
  expect([c.skills.wrestle, c.lean]).toEqual([2 * PRACTICE.gain, {}]);
  expect(dist(c.x, c.z, sim.gods[0].hand.x, sim.gods[0].hand.z)).toBeLessThan(6 * M);
  for (const lang of ['de', 'en']) for (const k of ['err.creature.gentle', 'err.creature.frantic', 'thought.frantic', 'thought.shield', 'thought.numb', 'msg.creatureFrantic.wild']) expect(DICTS[lang][k], k).toBeTruthy();
  expect(C.nudge.rest).toBeGreaterThan(0);
});
