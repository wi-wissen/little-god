import { describe, expect, it } from 'vitest';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { TYPES, PEOPLES } from '../../src/render/models/buildings/index.js';
import { nameOf } from '../../src/render/modelSource.js';
import { FAR, doorAt, outline, pack, unpack } from '../../src/render/town/outline.js';
import { OUTLINES } from '../../src/render/town/outlines.data.js';
import { STONE, pavedOf, pavingAt, stoneAt, toByte } from '../../src/render/town/ground.js';
import { wallAt } from '../../src/render/nature/sward.js';
import { outlineOf } from '../../scripts/ground/outlines.mjs';

const line = (type, people = 'lindra') => /** @type {NonNullable<ReturnType<typeof outline>>} */ (outline(type, people));

describe('outlines of the buildings', () => {
  it('every kind with a model has one, for every people, and it fits the footprint', () => {
    for (const type of Object.keys(BUILDINGS)) if (!['field', 'meadow'].includes(type) && TYPES[nameOf(type)]) for (const people of PEOPLES) { expect(OUTLINES[type], type).toBeTruthy(); expect(line(type, people).reach, type).toBeGreaterThan(0); }
  });
  // Whoever changes a model runs scripts/ground/outlines.mjs again
  it('they are those of the models', () => {
    for (const type of ['centre', 'villa', 'granary', 'highrise', 'siren']) for (const people of ['lindra', 'kambara']) {
      const list = OUTLINES[type], value = list[PEOPLES.indexOf(people)];
      expect(typeof value === 'number' ? list[value] : value, `${type} ${people}`).toBe(pack(outlineOf(type, people)));
    }
  }, 60_000);
  it('packs and unpacks', () => { const o = { n: 3, cells: Uint8Array.from([1, 1, 0, 0, 1, 0, 0, 0, 1]) }; expect([...unpack(pack(o)).cells]).toEqual([...o.cells]); });
  it('knows how far the wall is: a round square has no corners', () => {
    const { at } = line('centre');
    expect(at(0, 0)).toBeLessThan(-3); expect(Math.abs(at(6.6, 0))).toBeLessThan(0.6); expect(at(6.4, 6.4)).toBeGreaterThan(1.8); expect(at(60, 0)).toBe(FAR);
    expect(at(9, 0) - at(8, 0)).toBeCloseTo(1, 1);
  });
});

describe('paving', () => {
  const lay = (type, x, z, link = null) => { const { w, d } = BUILDINGS[type], { at } = line(type), door = doorAt(type); let front = d / 2000 + 2; while (front > 0 && at(door, front) > 0.2) front -= 0.2; return pavingAt(pavedOf(type), x, z, at(x, z), { w: w / 2000, front, door, link }); };
  it('homes have a step before the door and grass around', () => {
    expect(lay('villa', 0.35, 5.6)).toBeGreaterThan(0.47); expect(lay('villa', 5.6, 0)).toBeLessThan(0.3); expect(lay('villa', 0, -6)).toBeLessThan(0.3); expect(lay('villa', 0, 0)).toBeGreaterThan(0.7);
  });
  it('round squares have a ring, never the corners of a rectangle; work has a yard in front', () => {
    for (let a = 0; a < 6.28; a += 0.4) expect(lay('centre', Math.cos(a) * 7.4, Math.sin(a) * 7.4)).toBeGreaterThan(0.47);
    expect(lay('centre', 6.9, 6.9)).toBeLessThan(0.45); expect(lay('granary', 0, 6)).toBeGreaterThan(0.47); expect(lay('granary', 0, -7)).toBeLessThan(0.3);
  });
  it('stones lead to a road close by', () => { expect(lay('granary', 0, 9)).toBeLessThan(0.3); expect(lay('granary', 0, 9, [0, 5, 0, 11])).toBeGreaterThan(0.47); });
});

it('every people lays its own stone, one fades into the next', () => {
  const towns = [{ x: 100, z: 100, people: 'fjell' }, { x: 300, z: 100, people: 'lindra' }];
  expect(stoneAt([], 5, 5)).toEqual(STONE.lindra); expect(stoneAt(towns, 100, 100)[0]).toBeGreaterThan(0.95); expect(stoneAt(towns, 300, 100)[0]).toBeLessThan(0.05); expect(stoneAt(towns, 200, 100)[0]).toBeCloseTo(0.5, 5);
});

it('grass reads the distance between the cells', () => {
  const size = 512, data = new Uint8Array(size * size * 2).fill(255), mask = { size, data: new Uint8Array(4), base: { data } };
  data[(100 * size + 100) * 2] = toByte(0); data[(100 * size + 101) * 2] = toByte(1);
  expect(wallAt(mask, 101, 100.5)).toBeCloseTo(0.5, 1); expect(wallAt(mask, 300, 300)).toBeCloseTo(6, 1); expect(wallAt({ size, data }, 1, 1)).toBe(6);
});
