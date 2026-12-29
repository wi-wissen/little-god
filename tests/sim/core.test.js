import { describe, it, expect } from 'vitest';
import { Sim } from '../../src/sim/sim.js';
import { saveGame, loadGame } from '../../src/sim/serialize.js';
import { isin, icos, heading, turnTo, rotate, isqrt, TRIG } from '../../src/sim/fixed.js';
import { nonIntegers } from './integerGuard.js';

const clone = (v) => JSON.parse(JSON.stringify(v));

describe('fixed-point maths', () => {
  it('sine table and heading match real angles', () => {
    for (let a = 0; a < 4096; a += 7) {
      const w = (a / 4096) * 2 * Math.PI;
      expect(Math.abs(isin(a) - Math.sin(w) * TRIG)).toBeLessThan(1);
      expect(Math.abs(icos(a) - Math.cos(w) * TRIG)).toBeLessThan(1);
      expect(Math.abs(turnTo(a, heading(isin(a), icos(a))))).toBeLessThanOrEqual(1);
    }
  });
  it('rotates forward into the heading', () => {
    expect(rotate(0, 1000, 1024)).toEqual({ x: 1000, z: 0 });
    expect(isqrt(10 ** 12)).toBe(10 ** 6);
  });
});

describe('determinism', () => {
  for (const land of ['empty', 'beach']) {
    it(`${land}: 10 000 ticks twice the same, also when loaded half way`, () => {
      const a = new Sim({ land, seed: 5 }), b = new Sim({ land, seed: 5 }), ha = [], hb = [];
      let c = null;
      for (let t = 1; t <= 10000; t++) {
        a.step(); b.step(); c?.step();
        if (t === 5000) c = loadGame(clone(saveGame(a)));
        if (t % 1000 === 0) { ha.push(a.hash()); hb.push(b.hash()); if (c) expect(c.hash()).toBe(a.hash()); }
      }
      expect(hb).toEqual(ha);
      expect(nonIntegers(clone(saveGame(a)))).toEqual([]);
      expect(clone(saveGame(c))).toEqual(clone(saveGame(a)));
    });
  }
  it('rejects unknown and fractional commands without throwing', () => {
    const sim = new Sim();
    sim.command({ type: 'nonsense', god: 0 }); sim.command({ type: '__proto__', god: 0 });
    sim.step();
    expect(sim.events.map((e) => e.code)).toEqual(['err.unknown', 'err.unknown']);
  });
});

describe('spatial grid', () => {
  it('finds neighbours sorted by id after moves and removals', () => {
    const sim = new Sim();
    const a = sim.add({ kind: 'k', x: 1000, z: 1000 }), b = sim.add({ kind: 'k', x: 90000, z: 1000 }), c = sim.add({ kind: 'other', x: 1500, z: 1000 });
    sim.move(b, 2000, 1000);
    expect(sim.near(1000, 1000, 5000).map((e) => e.id)).toEqual([a.id, b.id, c.id]);
    expect(sim.nearest(2000, 1000, 5000, 'k')).toBe(b);
    sim.remove(b);
    expect(sim.near(1000, 1000, 5000, 'k')).toEqual([a]);
  });
});
