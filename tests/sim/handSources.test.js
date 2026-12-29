// Scooping from fields, trees and rocks, and shaking the hand.
import { describe, expect, it } from 'vitest';
import { HAND } from '../../src/sim/data/hand.js';
import { M } from '../../src/sim/fixed.js';
import { addBuilding } from '../../src/sim/town.js';
import { harvestOf } from '../../src/sim/work/fields.js';
import { woodLeft } from '../../src/sim/work/places.js';
import { C, disciple, flat, person, pile, rock, tree } from './workHelper.js';

const world = () => {
  const w = flat(), h = w.sim.gods[0].hand;
  Object.assign(h, { x: C + 40 * M, z: C });
  const act = (...cmds) => { for (const c of cmds) w.sim.command({ god: 0, ...c }); w.sim.step(); return w.sim.events.filter((e) => e.type === 'reject').map((e) => e.code); };
  return { ...w, h, act, scoop: (e) => act({ type: 'scoop', target: e.id, on: 1 }) };
};
const X = C + 40 * M;
const until = (sim, h) => { let n = 1; while (h.scoop && n < 200) { sim.step(); n++; } return n; };

describe('scoop from the land', () => {
  it('reaps a ripe field, which then grows again', () => {
    const { sim, town, h, scoop } = world(), f = addBuilding(sim, town, 'field', X, C);
    expect(scoop(f)).toEqual(['err.hand.target']);
    f.crop = harvestOf(sim, f); f.ripe = 1000;
    const all = f.crop;
    expect(scoop(f)).toEqual([]);
    expect([h.res, h.amount, f.crop]).toEqual(['food', HAND.scoopRate, all - HAND.scoopRate]);
    expect(f.ripe).toBeLessThan(1000);
    expect(until(sim, h)).toBe(Math.ceil(all / HAND.scoopRate));
    expect([h.amount, f.crop, f.ripe, sim.get(f.id)]).toEqual([all, undefined, 0, f]);
  });
  it('takes the wood of a tree, which falls and is used up', () => {
    const { sim, h, scoop } = world(), t = tree(sim, X, C), all = woodLeft(t), fell = [];
    scoop(t);
    for (let n = 0; n < 100; n++) { fell.push(...sim.events.filter((e) => e.type === 'treeFelled')); if (!h.scoop) break; sim.step(); }
    expect([h.res, h.amount, sim.get(t.id), h.scoop]).toEqual(['wood', all, undefined, 0]);
    expect(fell).toHaveLength(1);
  });
  it('takes the ore of a rock at the usual rate and up to the usual load', () => {
    const { sim, h, scoop } = world(), r = rock(sim, X, C, 1000, 600);
    scoop(r);
    expect([h.res, h.amount, r.ore]).toEqual(['ore', HAND.scoopRate, 600 - HAND.scoopRate]);
    h.amount = HAND.maxLoad - 10;
    sim.step();
    expect([h.amount, h.scoop, r.ore]).toEqual([HAND.maxLoad, 0, 600 - HAND.scoopRate - 10]);
    Object.assign(h, { res: '', amount: 0 });
    scoop(r); until(sim, h);
    expect(sim.get(r.id)).toBeUndefined();
  });
  it('refuses seedlings, foreign fields, what is far away or beyond the border', () => {
    const { sim, h, town, scoop } = world(), f = addBuilding(sim, town, 'field', X, C), r = rock(sim, X, C + 20 * M);
    expect(scoop(tree(sim, X, C, 300))).toEqual(['err.hand.target']);
    expect(scoop(r)).toEqual(['err.hand.far']);
    f.crop = 100; f.ripe = 300;
    sim.cache.influence = { has: () => false };
    sim.sys.influence.last[0] = sim.tick;
    // Even in the moment of grace
    expect(scoop(f)).toEqual(['err.influence']);
    expect(scoop(tree(sim, X, C))).toEqual(['err.influence']);
    sim.cache.influence = null;
    town.god = -1;
    expect(sim.check({ type: 'scoop', god: 0, target: f.id, on: 1 })).toBe('err.influence');
    expect(h.amount).toBe(0);
  });
});

describe('shake', () => {
  it('dismisses a held disciple, who gets no new vocation', () => {
    const { sim, town, h, act } = world(), t = tree(sim, X, C), { p, job } = disciple(sim, town, X + 2 * M, C);
    expect([job, p.disciple]).toEqual(['forester', 1]);
    act({ type: 'grab', target: p.id });
    Object.assign(h, { x: t.x + M, z: t.z });
    expect(act({ type: 'shake' })).toEqual([]);
    expect(sim.events.map((e) => e.type)).toEqual(expect.arrayContaining(['setDown']));
    expect([p.heldBy, h.holds, p.fly]).toEqual([undefined, 0, undefined]);
  });
  it('gives nothing to stores, altars or people', () => {
    const { sim, town, h, act } = world(), before = { ...town.stock };
    const r = rock(sim, X, C), q = person(sim, town, X, C), altar = addBuilding(sim, town, 'altar', C + 60 * M, C);
    act({ type: 'grab', target: r.id }, { type: 'hand', x: town.x, z: town.z + 8 * M });
    act({ type: 'shake' });
    expect([sim.get(r.id), town.stock]).toEqual([r, before]);
    act({ type: 'grab', target: q.id }, { type: 'hand', x: altar.x, z: altar.z });
    act({ type: 'shake' });
    expect([sim.get(q.id), q.heldBy, h.holds, sim.gods[0].mana]).toEqual([q, undefined, 0, 0]);
  });
  it('plants a tree back, lays down a load, puts a miracle back, stops scooping', () => {
    const { sim, h, act } = world(), t = tree(sim, X, C);
    act({ type: 'grab', target: t.id }); act({ type: 'shake' });
    expect([t.uprooted, t.pulled, sim.get(t.id)]).toEqual([undefined, undefined, t]);
    const w = pile(sim, X + 6 * M, C, 'ore', 1000);
    act({ type: 'scoop', target: w.id, on: 1 }); act({ type: 'shake' });
    expect([h.scoop, h.amount, h.res]).toEqual([0, 0, '']);
    expect([...sim.all('pile')].reduce((n, p) => n + p.amount, 0)).toBe(1000);
    h.miracle = 'water';
    act({ type: 'shake' });
    expect('miracle' in h).toBe(false);
    expect(act({ type: 'shake' })).toEqual(['err.hand.empty']);
  });
  it('sets nobody down in foreign land', () => {
    const { sim, town, act } = world(), p = person(sim, town, X, C);
    act({ type: 'grab', target: p.id });
    sim.cache.influence = { has: () => false }; sim.sys.influence.last[0] = -100000;
    expect(act({ type: 'shake' })).toEqual(['err.influence']);
    expect(p.heldBy).toBe(0);
  });
});

describe('put back in place', () => {
  const at = (x, z) => ({ type: 'release', x, y: 5000, z, vx: 0, vy: 0, vz: 0 });
  it('a tree stands again among close neighbours, beside a store, and no deed remains', () => {
    const { sim, town, h, act, scoop } = world(), t = tree(sim, X, C), before = { ...town.stock };
    tree(sim, X + 600, C); tree(sim, X - 600, C); addBuilding(sim, town, 'storehouse', X, C + 7 * M);
    sim.gods[0].alignment = 100;
    const fine = 100 * 100000;
    for (let i = 0; i < 5; i++) {
      act({ type: 'grab', target: t.id });
      expect([sim.gods[0].alignment < 100 || sim.sys.alignment[0].fine < fine, t.pulled]).toEqual([true, 1]);
      sim.run(10);
      act({ type: 'hand', x: X + 300, z: C }, at(X + 300, C));
      expect([t.x, t.z, t.uprooted, t.pulled, t.root, t.heldBy]).toEqual([X, C, undefined, undefined, undefined, undefined]);
      expect([sim.sys.alignment[0].fine, sim.sys.alignment[0].deeds.treeUprooted[0]]).toEqual([fine, 1000000]);
    }
    // Both in one step
    act({ type: 'grab', target: t.id }, at(X, C));
    expect([t.uprooted, t.pulled, sim.sys.alignment[0].fine, town.stock]).toEqual([undefined, undefined, fine, before]);
    expect([scoop(t), h.amount]).toEqual([[], HAND.scoopRate]);
  });
  it('a rock stays, too; elsewhere everything is as before', () => {
    const { sim, town, act } = world(), r = rock(sim, X, C), t = tree(sim, X, C + 20 * M);
    addBuilding(sim, town, 'storehouse', X, C + 7 * M);
    act({ type: 'grab', target: r.id }); act(at(X, C));
    expect([sim.get(r.id), 'root' in r]).toEqual([r, false]);
    act({ type: 'grab', target: t.id }); act(at(X + 9 * M, C + 20 * M));
    expect(sim.events.filter((e) => e.type === 'deed').map((e) => e.key)).toEqual(['treePlanted']);
    expect('root' in t).toBe(false);
  });
});
