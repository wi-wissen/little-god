import { describe, expect, it } from 'vitest';
import { M } from '../../src/sim/fixed.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { AIMS, NEEDS, PRICES, SHOP } from '../../src/sim/data/tribute.js';
import { DICTS } from '../../src/i18n/index.js';
import { addBuilding, addPerson } from '../../src/sim/town.js';
import { addPlatoon } from '../../src/sim/systems/army/muster.js';
import { addCreature } from '../../src/sim/systems/creature.js';
import { aimsOf, priceOf } from '../../src/sim/systems/tribute.js';
import { C, flat } from './workHelper.js';

const buy = (sim, item) => { sim.command({ type: 'unlock', god: 0, item }); sim.step(); return sim.events.find((e) => e.type === 'reject')?.code ?? null; };

describe('prices', () => {
  it('everything has one price', () => {
    expect([priceOf('house'), priceOf('overgrowth'), priceOf('creature.gather.2'), priceOf('villa'), priceOf('toString')]).toEqual([20000, 150000, 150000, undefined, undefined]);
    for (const k in BUILDINGS) if (BUILDINGS[k].tribute) expect(PRICES[k]).toBe(BUILDINGS[k].tribute);
    expect(Object.values(SHOP).flat().sort()).toEqual(Object.keys(PRICES).sort());
    for (const k in NEEDS) expect(PRICES[NEEDS[k]]).toBeGreaterThan(0);
    for (const k in AIMS) expect(DICTS.de[`aim.${k}`]).toBeTruthy();
  });
  it('is bought once, in order, with enough tribute', () => {
    const { sim } = flat(), god = sim.gods[0];
    expect([buy(sim, 'house'), buy(sim, 'castle'), buy(sim, 'creature.build.2')]).toEqual(['err.tribute.poor', 'err.tribute.item', 'err.tribute.first']);
    god.tribute = 200000;
    expect(sim.check({ type: 'build', god: 0, building: 'house', x: C, z: C + 30 * M })).toBe('err.build.locked');
    expect([buy(sim, 'house'), buy(sim, 'house'), buy(sim, 'creature.build.1'), buy(sim, 'creature.build.2')]).toEqual([null, 'err.tribute.owned', null, null]);
    expect([god.tribute, god.unlocked]).toEqual([5000, ['house', 'creature.build.1', 'creature.build.2']]);
    expect(sim.check({ type: 'build', god: 0, building: 'house', x: C, z: C + 30 * M })).toBeNull();
  });
});

describe('aims', () => {
  it('pay once: people, equal decoration, worshippers', () => {
    const { sim, town } = flat(), got = [];
    const go = (n) => { for (let i = 0; i < n; i++) { sim.step(); got.push(...sim.events.filter((e) => e.type === 'tribute').map((e) => [e.reason, e.amount])); } };
    for (let i = 0; i < 9; i++) addBuilding(sim, town, 'lamp', C - 20 * M + i * 4 * M, C + 30 * M);
    for (let i = 0; i < 160; i++) addPerson(sim, town, C + 20 * M, C + 9 * M);
    go(20);
    expect(got).toEqual([['people75', 7000], ['people150', 10000]]);
    addBuilding(sim, town, 'column', C + 20 * M, C + 30 * M);
    go(20);
    expect(got.length).toBe(2);
    addBuilding(sim, town, 'lamp', C + 25 * M, C + 30 * M);
    [...sim.all('person')].slice(0, 10).forEach((p) => { p.job = 'worshipper'; });
    go(20);
    expect(got.slice(2)).toEqual([['decor', 5000], ['worshippers', 5000]]);
    expect(sim.gods[0].tribute).toBe(27000);
    expect(aimsOf(sim, 0).filter((a) => a.done).map((a) => a.id)).toEqual(['people75', 'people150', 'decor', 'worshippers']);
  });
});

describe('aims of the army and of the end', () => {
  const paid = (sim, n = 11) => { const got = []; for (let i = 0; i < n; i++) { sim.step(); for (const e of sim.events) if (e.type === 'tribute') got.push([e.reason, e.amount]); } return got; };
  it('a hundred soldiers, a platoon of level 6', () => {
    const { sim, town } = flat(), q = addPlatoon(sim, town, 'sword', 50, C, C + 30 * M);
    addPlatoon(sim, town, 'bow', 40, C, C + 45 * M);
    expect(paid(sim)).toEqual([['people75', 7000]]);
    q.level = 6;
    addPlatoon(sim, town, 'bow', 10, C, C + 60 * M);
    expect(paid(sim)).toEqual([['soldiers100', 10000], ['level6', 7000]]);
  });
  it('nobody lost and never attacked are decided when the land is won', () => {
    for (const [event, expected] of [
      [null, [['unharmed', 20000], ['peaceful', 10000]]],
      [{ type: 'died', cause: 'age', by: -1 }, [['unharmed', 20000], ['peaceful', 10000]]],
      [{ type: 'died', cause: 'hunger', by: -1 }, [['peaceful', 10000]]],
      [{ type: 'damaged', by: 1 }, [['unharmed', 20000]]],
      [{ type: 'damaged', by: 0 }, [['unharmed', 20000], ['peaceful', 10000]]],
    ]) {
      const { sim, town } = flat(), { tick } = sim.systems.find((s) => s.id === 'tribute');
      sim.step();
      sim.events = event ? [{ ...event, town: town.id, id: 0 }] : [];
      tick(sim);
      expect(paid(sim)).toEqual([]);
      sim.sys.goals.result = 'won';
      expect(paid(sim)).toEqual(expected);
      expect(paid(sim)).toEqual([]);
    }
  });
});

describe('aims of the creature', () => {
  const world = (grow = 0) => { const w = flat(), c = addCreature(w.sim, { x: C + 40 * M, z: C, grow }); return { ...w, c, paid: () => { const got = []; for (let i = 0; i < 11; i++) { w.sim.step(); got.push(...w.sim.events.filter((e) => e.type === 'tribute').map((e) => [e.reason, e.amount])); } return got; } }; };
  it('size counts only when it is reached in this land', () => {
    const { sim, c, paid } = world(400);
    expect(paid()).toEqual([]);
    expect(aimsOf(sim, 0).find((a) => a.id === 'size5').done).toBe(true);
    c.grow = 600;
    expect(paid()).toEqual([['size8', 10000]]);
    c.grow = 1000;
    expect(paid()).toEqual([['size12', 20000]]);
    expect(paid()).toEqual([]);
  });
  it('a deed praised until "always", not one set in the menu', () => {
    const { sim, c, paid } = world();
    c.lean.dance = 100;
    expect(paid()).toEqual([]);
    c.lean['eat.food'] = 95; c.act = 'eat.food';
    c.last = { deed: 'eat.food', tick: sim.tick, sum: 0, part: 0 }; c.act = '';
    sim.command({ type: 'stroke', god: 0, amount: 100 });
    expect(paid()).toEqual([['lesson', 4000]]);
    expect(sim.sys.tribute.beast[0].lessons).toEqual(['eat.food']);
  });
  it('a duel won', () => {
    const { sim, paid } = world(), tick = sim.systems.find((s) => s.id === 'tribute').tick;
    sim.step();
    sim.events = [{ type: 'duelEnd', winnerGod: 0 }, { type: 'duelEnd', winnerGod: -1 }];
    tick(sim);
    expect(paid()).toEqual([['duel', 10000]]);
    expect(sim.sys.tribute.beast[0].duels).toBe(1);
  });
});
