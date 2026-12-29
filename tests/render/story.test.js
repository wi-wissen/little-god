// What a land shows of its story (render/views/story.js): the light and the ledge, the oak before the house, boats on their way, all of its models.
import { describe, expect, it } from 'vitest';
import { LEDGE, along, lightOn } from '../../src/render/views/story.js';
import { PASSING, passing, BERTHS } from '../../src/render/views/ships.js';
import * as HOME from '../../src/render/models/props/homecoming.js';
import * as STRAIT from '../../src/render/models/props/strait.js';
import { prop } from '../../src/render/models/props.js';
import { Sim } from '../../src/sim/sim.js';

const sim = new Sim({ land: 'blossom', seed: 1, options: { story: 1 } }), P = (n) => { const p = sim.def.places[n]; return { x: p.x / 1000, z: p.z / 1000 }; }, ground = (p) => sim.terrain.heightAt(p.x * 1000, p.z * 1000) / 1000;

describe('the lantern on the tower', () => {
  it('is hidden from every waiting boat with four and with five stones, and seen by all of them with six', () => {
    const tower = P('Ptower'), ledge = P('Pledge');
    for (const n of ['Pwait1', 'Pwait2', 'Pwait3']) {
      const b = P(n), whole = Math.hypot(tower.x - b.x, tower.z - b.z), k = Math.hypot(ledge.x - b.x, ledge.z - b.z) / whole, line = (stones) => 1.3 + (ground(tower) + lightOn(stones) - 1.3) * k;
      for (const s of [4, 5]) expect(line(s), `${n} ${s}`).toBeLessThan(LEDGE); expect(line(6), `${n} 6`).toBeGreaterThan(LEDGE);
    }
  });
});

it('from the easel the oak covers the red roof, from the other place one sees it', () => {
  const oak = P('Pmodel'), hut = sim.def.props.find((p) => p.type === 'redhut'), dir = (from, to) => Math.atan2(to.x - from.x, to.z - from.z), house = { x: hut.x / 1000, z: hut.z / 1000 };
  const apart = (n) => Math.abs(dir(P(n), oak) - dir(P(n), house)) * 180 / Math.PI; expect(apart('Peasel')).toBeLessThan(10); expect(apart('Pview')).toBeGreaterThan(18);
});

it('boats follow their way and arrive', () => {
  expect(along([[0, 0], [0, 10], [10, 10]], 5)).toEqual([0, 5, 0, false]); expect(along([[0, 0], [0, 10], [10, 10]], 15)).toEqual([5, 10, Math.PI / 2, false]); expect(along([[0, 0], [0, 10], [10, 10]], 99)).toEqual([10, 10, Math.PI / 2, true]);
  for (const b of BERTHS) { expect(passing(b, 0).sunk).toBe(1); expect(passing(b, 0.5).sunk).toBe(0); expect(passing(b, 1).sunk).toBe(1); } expect(PASSING).toBeGreaterThan(300);
});

const MODELS = { ...HOME, ...STRAIT };
it.each(Object.keys(MODELS))('%s is a small model in all of its variants', (type) => {
  for (const v of { relic_easel: [0, 1], treeswing: [0, 1], housebacks: [0, 1], rainwell: [0, 1], groundmark: [0, 1, 2], towerlight: [0, 1], plugrock: [0, 1, 2, 3], relic_handcart: [0, 1], headland: [0, 1, 2], townsign: [0, 1, 2], supports: [0, 1], relic_casket: [0, 1], relic_barrow: [0, 1] }[type] ?? [0]) {
    const m = prop(type, v), n = m.parts.reduce((k, p) => k + (p.geometry.index?.count ?? p.geometry.attributes.position.count) / 3, 0); expect(n, `${type} ${v}`).toBeGreaterThanOrEqual(20); expect(n, `${type} ${v}`).toBeLessThan(9000);
    for (const p of m.parts) expect([...p.geometry.attributes.position.array].every(Number.isFinite), type).toBe(true);
  }
});
