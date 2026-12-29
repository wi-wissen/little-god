// Feeling safe, tantrums, taste, fitness and the three ages of the creature (docs/SPIELREGELN.md, section 11).
import { describe, it, expect } from 'vitest';
import { DAY, M, dist } from '../../src/sim/fixed.js';
import { AGES, CREATURE as C, HEALTH, SAFE, TANTRUM } from '../../src/sim/data/creature.js';
import { addCreature, creatureAge } from '../../src/sim/systems/creature.js';
import { exercise, hurtCreature, isContent } from '../../src/sim/systems/creature/body.js';
import { taught, vex } from '../../src/sim/systems/creature/vices.js';
import { addPile } from '../../src/sim/systems/flora.js';
import { launch } from '../../src/sim/systems/physics.js';
import { saveGame, loadGame } from '../../src/sim/serialize.js';
import { smallTown } from './towns.js';

function world({ grow = 0 } = {}) {
  const w = smallTown({ people: 6 }), c = addCreature(w.sim, { god: 0, species: 'lion', name: 'Bo', x: w.at.x + 22 * M, z: w.at.z + 22 * M, grow });
  Object.assign(w.sim.gods[0].hand, { x: 10 * M, z: 10 * M });
  return { ...w, c };
}
const send = (sim, type, more = {}) => { sim.command({ type, god: 0, ...more }); sim.step(); return sim.events.find((e) => e.type === 'reject')?.code ?? null; };
const until = (sim, fn, max = 3000) => { for (let i = 0; i < max; i++) { sim.step(); if (fn()) return true; } return false; };
const heard = (sim, type) => sim.events.find((e) => e.type === type);

describe('feeling safe', () => {
  it('fire, a lost fight and a long way from its blanket take it, time, strokes and the hand give it back', () => {
    const { sim, c, at } = world();
    sim.run(20); expect(c.needs.safe).toBe(1000);
    const fire = sim.add({ kind: 'fire', x: c.x + 5 * M, z: c.z, on: 0, heat: 500, god: -1, fuel: 5000, gen: 0 });
    let least = 1000; for (let i = 0; i < 30; i++) { sim.step(); if (sim.get(fire.id)) least = Math.min(least, c.needs.safe); }
    expect(least).toBeLessThan(1000);
    for (const f of [...sim.all('fire')]) sim.remove(f);
    c.needs.safe = 300; c.act = ''; c.until = sim.tick + 500; sim.run(100); expect(c.needs.safe).toBeGreaterThan(300);
    const was = c.needs.safe; send(sim, 'stroke', { amount: 100 }); expect(c.needs.safe).toBeGreaterThanOrEqual(was + SAFE.stroke);
    c.needs.safe = 900; c.leash = { target: 0, x: at.x - 90 * M, z: at.z - 40 * M, r: C.leashRadius }; c.away = sim.tick + 500; c.act = ''; c.until = sim.tick + 200; sim.run(100); expect(c.needs.safe).toBeLessThan(900);
    c.needs.safe = 1000; hurtCreature(sim, c, 99999, 1); sim.step(); expect(c.act).toBe('faint'); expect(c.needs.safe).toBeLessThanOrEqual(1000 - SAFE.beaten);
  });
  it('afraid it runs to the hand if that is close, else home, and sits there until it has calmed down', () => {
    const { sim, c } = world(), run = (hand) => { Object.assign(sim.gods[0].hand, hand); Object.assign(c, { act: '', until: 0, order: null, shied: 0 }); c.needs.safe = 100; sim.step(); return c.thought; };
    expect(run({ x: c.x + 25 * M, z: c.z })).toBe('afraid'); expect(c.act).toBe('go');
    expect(until(sim, () => dist(c.x, c.z, sim.gods[0].hand.x, sim.gods[0].hand.z) < 7 * M, 400)).toBe(true);
    expect(until(sim, () => c.anim === 'cower', 100)).toBe(true);
    expect(until(sim, () => c.needs.safe >= SAFE.low, 2000)).toBe(true);
  });
});

describe('a tantrum', () => {
  const cross = () => { const w = world(); w.sim.run(10 - (w.sim.tick % 10)); Object.assign(w.c.needs, { food: 100, rest: 100 }); Object.assign(w.c, { act: '', until: w.sim.tick + 100 }); return w; };
  it('comes when it is tired and hungry at once, hears nothing, and ends in bed once it is comforted', () => {
    const { sim, c, at } = cross();
    expect(until(sim, () => heard(sim, 'creatureTantrum'), 12)).toBe(true);
    sim.step(); expect(c.thought).toBe('tantrum');
    expect(send(sim, 'creatureGo', { x: at.x + 20 * M, z: at.z + 30 * M })).toBe('err.creature.tantrum');
    const { trust } = c;
    send(sim, 'stroke', { amount: 100 }); sim.run(10); send(sim, 'stroke', { amount: 100 }); sim.step();
    expect([c.tantrum, c.act]).toEqual([null, 'sleep']); expect(c.trust).toBeGreaterThanOrEqual(trust + TANTRUM.trust);
    Object.assign(c.needs, { food: 100, rest: 100 }); c.act = ''; sim.run(20); expect(c.tantrum).toBe(null); // once a day
  });
  it('held it calms down as well; if nobody cares it wears itself out and grows defiant', () => {
    const w = cross(); until(w.sim, () => w.c.tantrum, 12); send(w.sim, 'creatureHold', { on: 1 }); expect(until(w.sim, () => heard(w.sim, 'creatureTemper')?.soothed === 1, TANTRUM.calm + 5)).toBe(true);
    const { sim, c } = cross(); until(sim, () => c.tantrum, 12);
    expect(until(sim, () => heard(sim, 'creatureTemper'), TANTRUM.ticks + 5)).toBe(true);
    expect([heard(sim, 'creatureTemper').soothed, c.vices.defiance >= TANTRUM.alone]).toEqual([0, true]);
  });
});

describe('body', () => {
  it('likes what it eats when it is hungry, up to a point', () => {
    const { sim, c } = world();
    for (let i = 0; i < 25; i++) { Object.assign(c.needs, { food: 300, rest: 900 }); Object.assign(c, { act: '', order: null, tantrum: null }); send(sim, 'creatureUse', { target: addPile(sim, c.x + 3 * M, c.z, 'food', 400).id, deed: 'eat.food' }); until(sim, () => sim.events.some((e) => e.type === 'creatureDeed'), 300); if (i === 0) expect([c.lean['eat.food'], c.why['eat.food']]).toEqual([HEALTH.taste, 'taste']); }
    expect(c.lean['eat.food']).toBe(HEALTH.most);
  });
  it('content it grows up to a tenth faster, walking keeps it fit, fat softens a blow', () => {
    const { c } = world(); Object.assign(c.needs, { food: 600, rest: 600, fun: 600, safe: 600 }); expect(isContent(c)).toBe(true); c.needs.fun = 400; expect(isContent(c)).toBe(false);
    expect(HEALTH.content).toBeLessThanOrEqual(1100);
    exercise(c, 5000 * M); expect(c.fit).toBe(50 * HEALTH.fit);
    const tired = (fit) => { const w = world(); for (let i = 0; i < DAY / 2; i += 10) { w.c.fit = fit; w.c.act = ''; w.c.until = w.sim.tick + 50; w.c.needs.food = 900; w.sim.run(10); } return w.c.needs.rest; };
    expect(tired(1000)).toBeGreaterThan(tired(0));
    const hit = (fat) => { const w = world(); w.c.fat = fat; hurtCreature(w.sim, w.c, 100, 1); return 1000 - w.c.hp; }; expect([hit(0), hit(1000)]).toEqual([100, 90]);
  });
  it('catches a ball that comes close and brings it back', () => {
    const { sim, c } = world(), from = { x: c.x + 12 * M, z: c.z }, ball = sim.add({ kind: 'toy', toy: 'ball', god: 0, ...from, rot: 0 });
    Object.assign(c, { act: '', until: sim.tick + 50 }); sim.run(1);
    launch(sim, ball, { ...from, y: sim.terrain.heightAt(from.x, from.z) + 2500, vx: -900, vy: 350, vz: 0 }, 0);
    c.fetch = { id: ball.id, ...from };
    expect(until(sim, () => heard(sim, 'caught'), 30)).toBe(true);
    expect(until(sim, () => heard(sim, 'fetched'), 600)).toBe(true);
    expect(dist(ball.x, ball.z, from.x, from.z)).toBeLessThan(6 * M);
  });
});

describe('three ages', () => {
  it('the small learn faster, the half-grown are more defiant, the grown learn slower', () => {
    const of = (grow) => world({ grow }).c;
    expect([0, 329, 330, 699, 700, 1000].map((g) => creatureAge(of(g)))).toEqual([0, 0, 1, 1, 2, 2]);
    expect([0, 500, 900].map((g) => taught(of(g), 'greet', 100))).toEqual(AGES.learn.map((n) => n / 10));
    expect([0, 500, 900].map((g) => { const { sim, c } = world({ grow: g }); vex(sim, c, 'defiance', 10); return c.vices.defiance; })).toEqual([10, 20, 10]);
  });
  it('goes on the same way after saving in the middle of a tantrum', () => {
    const { sim, c } = world(); Object.assign(c.needs, { food: 50, rest: 50, safe: 100 }); sim.run(15);
    const copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim)))); sim.run(900); copy.run(900); expect(copy.hash()).toBe(sim.hash());
  });
});
