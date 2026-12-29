import { beforeAll, describe, expect, it } from 'vitest';
import { FIRST, prepareLand, workers } from '../../src/render/ahead.js';
import { createSource } from '../../src/render/modelSource.js';
import { clear, count, has, keep, lying, taken } from '../../src/render/spare.js';
import { modelsAt } from '../../src/render/views/buildings.js';
import { loadMachine } from '../../src/sim/scripting/machine.js';
import { Sim } from '../../src/sim/sim.js';

const models = { ...createSource(), threads: () => true };
let beach, village;
beforeAll(async () => { await loadMachine(); beach = new Sim({ land: 'beach', seed: 1, options: { story: 1 } }); village = new Sim({ land: 'village', seed: 1 }); });

describe('before the first picture of a land', () => {
  it('the menu foresees exactly what the first land needs', () => {
    for (const tier of ['low', 'medium', 'high']) expect(FIRST[tier], tier).toEqual(modelsAt(beach, tier, 0, models));
  });
  it('asks for every kind of building once and tells near from far', () => {
    const list = modelsAt(village, 'low', 0, models), keys = list.map(String), kinds = new Set(village.all('building').filter((b) => b.type !== 'field').map((b) => b.type));
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(list.map(([type]) => (type === 'gatehouse' ? 'gate' : type)))).toEqual(kinds);
    // without workers nothing is left to them: everything in full
    expect(modelsAt(village, 'low', 0, { ...models, threads: () => false }).some((w) => w[3])).toBe(false);
  });
  it('waits for the workers, but not for one that hangs', async () => {
    const asked = [], slow = { ...models, ahead: (list, n) => { asked.push(list, n); return new Promise(() => {}); } }, empty = { ...beach, all: (kind) => (kind === 'creature' ? [] : beach.all(kind)), get: (id) => beach.get(id), near: () => [], terrain: beach.terrain, gods: beach.gods, def: beach.def };
    const from = Date.now();
    await prepareLand(empty, { tier: 'low' }, { models: slow, patience: 60 });
    expect(Date.now() - from).toBeLessThan(5000);
    expect(asked[0]).toEqual(FIRST.low); expect(asked[1]).toBe(workers('low'));
  });
  it('makes no creature that the running picture has already', async () => {
    const quick = { ...models, ahead: async () => {} }, two = { ...beach, all: (kind) => (kind === 'creature' ? [{ species: 'lion', grow: 100 }, { species: 'lion', grow: 100 }] : []), get: () => null }, key = 'creature|lion|low';
    count(key, 1); expect(has(key)).toBe(1);
    await prepareLand(two, { tier: 'low' }, { models: quick, patience: 60 });
    expect(lying(key)).toBe(1); // the second one only
    count(key, 1);
    await prepareLand(two, { tier: 'low' }, { models: quick, patience: 60 });
    expect(lying(key)).toBe(0);
    count(key, -2); expect(has(key)).toBe(0);
  }, 60_000);
  it('never hires all cores', () => { expect([1, 2, 3, 4, 16].map((n) => workers('high', n))).toEqual([1, 1, 2, 3, 3]); expect(workers('low', 8)).toBe(2); });
  it('gives a model away once', () => {
    clear(); keep('a', 1); expect(lying('a')).toBe(1); expect(taken('a', () => 2)).toBe(1); expect(taken('a', () => 2)).toBe(2);
  });
});
