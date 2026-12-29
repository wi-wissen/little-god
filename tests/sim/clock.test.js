import { describe, expect, it } from 'vitest';
import { dayTick, isGiven, lifeTick } from '../../src/sim/clock.js';
import { DAY } from '../../src/sim/fixed.js';
import { PEOPLE } from '../../src/sim/data/people.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { addCreature, isNight } from '../../src/sim/systems/creature.js';
import { VALUES } from '../../src/sim/systems/goals/values.js';
import { addBuilding, addTown, townOf } from '../../src/sim/town.js';

const turn = (sim, to) => { sim.command({ type: 'dayTime', god: 0, to }); sim.step(); };
const night = (sim) => VALUES.night.of({ sim });

describe('dayTime', () => {
  it('turns forward to a part of the day, and only the day', () => {
    const sim = new Sim();
    sim.run(1000);
    turn(sim, 80);
    expect([sim.tick, dayTick(sim), night(sim)]).toEqual([1001, 4000, 1]);
    expect(sim.events).toContainEqual({ type: 'dayTime', god: 0, to: 80 });
    // The same part again: nothing
    const { shift } = sim.sys.clock;
    turn(sim, 80);
    expect(sim.sys.clock.shift).toBe(shift);
    expect(sim.events).toEqual([]);
    turn(sim, 10);
    expect([dayTick(sim), night(sim)]).toEqual([500, 0]);
  });
  it('refuses anything but 0 … 95', () => {
    const sim = new Sim();
    for (const to of [-1, 96, 1.5, '3', undefined]) expect(sim.check({ type: 'dayTime', god: 0, to })).toBe('err.number');
    for (const to of [0, 95]) expect(sim.check({ type: 'dayTime', god: 0, to })).toBeNull();
  });
  it('leaves nothing behind in a game without it or turned back completely', () => {
    const a = new Sim(), b = new Sim();
    a.run(100); b.run(100);
    expect('clock' in b.sys).toBe(false);
    // A whole day in two steps; everything is made up for by the end of the next night
    turn(b, 50); turn(b, 2); a.run(2);
    expect(b.sys.clock.shift % DAY).toBeLessThanOrEqual(4800);
    b.sys.clock.shift = 0; b.run(DAY); a.run(DAY);
    expect('clock' in b.sys).toBe(false);
    expect(b.hash()).toBe(a.hash());
  });
  it('goes on identically after loading', () => {
    const a = new Sim({ land: 'village', seed: 3 });
    a.run(200); turn(a, 79); a.run(300); turn(a, 3);
    const b = loadGame(JSON.parse(JSON.stringify(saveGame(a))));
    expect(dayTick(b)).toBe(dayTick(a));
    a.run(400); b.run(400);
    expect(b.hash()).toBe(a.hash());
  });
});

describe('a turned clock is no advantage', () => {
  it('a skipped night is slept by day', () => {
    const sim = new Sim({ land: 'village', seed: 1 });
    sim.run(3850);
    turn(sim, 0);
    expect(sim.sys.clock.people).toBeGreaterThan(900);
    expect([dayTick(sim), lifeTick(sim) >= PEOPLE.nightAt]).toEqual([0, true]);
    sim.run(500);
    const grown = [...sim.all('person')].filter((p) => p.needs), asleep = grown.filter((p) => p.act === 'sleep').length;
    expect(asleep * 10).toBeGreaterThan(grown.length * 8);
    sim.run(700);
    expect(sim.sys.clock.people).toBe(0);
    expect(lifeTick(sim)).toBe(dayTick(sim));
    expect(grown.filter((p) => p.act === 'sleep').length * 2).toBeLessThan(grown.length);
  });
  it('a night that was not due makes no creature grow or heal faster', () => {
    const grow = (tricky) => {
      const sim = new Sim(), town = addTown(sim, { god: 0, x: 256000, z: 256000 }), c = addCreature(sim, { x: 200000, z: 256000 });
      sim.terrain.heights.fill(5000);
      addBuilding(sim, town, 'pen', 200000, 256000);
      for (let i = 0; i < 3 * DAY; i++) {
        c.needs.food = 800; c.meal = 0;
        if (tricky && !isNight(sim)) sim.command({ type: 'dayTime', god: 0, to: 70 });
        sim.step();
      }
      return c.grow;
    };
    const honest = grow(false), tricky = grow(true);
    expect(honest).toBeGreaterThan(90);
    expect(tricky).toBeLessThanOrEqual(honest + 5);
  });
  it('people age, eat and multiply by the real time', () => {
    const sim = new Sim({ land: 'village', seed: 2 }), p = [...sim.all('person')][0], { born } = p;
    const { food } = townOf(sim, 0).stock;
    for (let i = 0; i < 20; i++) { turn(sim, 90); turn(sim, 5); }
    expect([p.born, sim.tick, sim.events.some((e) => e.type === 'born')]).toEqual([born, 40, false]);
    expect(townOf(sim, 0).stock.food).toBeGreaterThan(food - 50);
  });
  it('knows whether the night was a gift', () => {
    const sim = new Sim();
    sim.run(100); turn(sim, 80);
    expect(isGiven(sim)).toBe(true);
    sim.run(DAY);
    expect(isGiven(sim)).toBe(false);
  });
});
