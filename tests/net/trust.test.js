import { describe, expect, it } from 'vitest';
import { castOf, cleanMine, cleanSetup, COLOURS, optionsOf } from '../../src/net/options.js';
import { COMMANDS, GREETINGS } from '../../src/net/protocol.js';
import { cleanBundle, cleanCast, cleanCommand, holds } from '../../src/net/trust.js';
import { Rng } from '../../src/sim/rng.js';
import { Sim } from '../../src/sim/sim.js';
import { SYSTEMS } from '../../src/sim/systems/index.js';

const JUNK = [undefined, null, 0, -1, 1.5, NaN, Infinity, 2 ** 60, '', 'constructor', '__proto__', '<img src=x>', 'x'.repeat(5000), [], [[]], {}, { toString: 1 }, true, () => 1];

describe('options from the lobby', () => {
  it('gods are dense though seats have gaps; computer gods follow', () => {
    const start = { seed: 9, seats: [{ seat: 3, data: { people: 'ash', colour: 0 } }, { seat: 1, data: { people: 'fjell', colour: 0, team: 1 } }], setup: { size: 2, computers: [{ mind: 'cunning', skill: 2, colour: 1 }] }, bots: 1 };
    const o = optionsOf(start);
    expect([...o.gods]).toEqual([[1, 0], [3, 1]]);
    expect(o.options.seats.map((s) => [s.kind, s.people, s.colour])).toEqual([['human', 'fjell', 0], ['human', 'ash', 1], ['computer', 'fjell', 2]]);
    expect(new Set(o.options.seats.map((s) => s.team)).size).toBe(3);
    expect(o.options.seats[2]).toMatchObject({ mind: 'cunning', skill: 2 });
    const sim = new Sim({ land: 'skirmish', seed: o.seed, options: o.options });
    expect(sim.gods.map((g) => [g.people, g.colour])).toEqual([['fjell', 0], ['ash', 1], ['fjell', 2]]);
    expect(new Sim({ land: 'skirmish', ...optionsOf(JSON.parse(JSON.stringify(start))) }).hash()).toBe(sim.hash());
  });
  it('all in one team play each for himself', () => {
    const seats = [0, 1].map((seat) => ({ seat, data: { team: 1 } })), teams = (s) => optionsOf(s).options.seats.map((x) => x.team);
    expect(new Set(teams({ seed: 1, seats })).size).toBe(2);
    expect(teams({ seed: 1, seats, setup: {}, bots: 1 }).slice(0, 2)).toEqual([1, 1]);
  });
  it('makes something playable of anything', () => {
    const rng = new Rng(2), any = () => JUNK[rng.int(JUNK.length)];
    for (let i = 0; i < 3000; i++) {
      const data = { people: any(), species: any(), colour: any(), team: any(), mind: any(), skill: any() };
      const start = rng.int(9) ? { seed: any(), seats: rng.int(3) ? [{ seat: 0, data }, { seat: any(), data: any() }, any()] : any(), setup: rng.int(3) ? { size: any(), villages: any(), resources: any(), seed: any(), computers: rng.int(2) ? [data, any()] : any() } : any(), bots: rng.int(2) ? 3 : any() } : any();
      const { seed, options, cast } = optionsOf(start);
      expect(Number.isSafeInteger(seed) && seed > 0).toBe(true);
      expect(cast.length).toBeLessThanOrEqual(4);
      for (const s of options.seats) expect(s.colour >= 0 && s.colour < COLOURS && s.skill !== null && typeof s.people === 'string').toBe(true);
      expect(new Set(cast.map((c) => c.colour)).size).toBe(cast.length);
      expect(JSON.stringify(options).length).toBeLessThan(900);
      cleanMine(any()); cleanSetup(any());
    }
    expect(castOf(null)).toEqual([]);
  });
});

describe('commands from outside', () => {
  const gods = new Map([[0, 0], [2, 1]]);
  it('takes flat commands of known types, for the god of the sender', () => {
    expect(cleanCommand({ type: 'hand', god: 3, x: 5, z: -0 }, 1)).toEqual({ type: 'hand', god: 1, x: 5, z: 0 });
    for (const bad of [null, [], 'hand', { type: 'seat', on: 'computer' }, { type: 'nothing' }, { type: 'constructor' }, { type: ['hand'] }, { type: 'hand', x: 1.5 }, { type: 'hand', x: 1e9 }, { type: 'hand', x: null }, { type: 'hand', x: { a: 1 } }, { type: 'hand', x: true },
      { type: 'build', building: 'toString' }, { type: 'build', building: 'Du Depp!' }, { type: 'build', building: 'a'.repeat(41) }, JSON.parse('{"type":"hand","__proto__":1}'), { type: 'hand', ...Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`a${i}`, i])) }]) expect(cleanCommand(bad, 0)).toBeNull();
  });
  it('a bundle: news only from the server, no more than allowed for each seat, unknown seats ignored', () => {
    const c = [[2, null, 'gone'], [2, { type: 'seat', on: 'human' }], [0, null, 'x'], [7, { type: 'shake' }], 5, null, [], ...Array.from({ length: COMMANDS + 9 }, () => [0, { type: 'shake' }]), [2, { type: 'shake', god: 0 }]];
    const out = cleanBundle(c, gods);
    expect(out[0]).toEqual({ type: 'seat', god: 1, on: 'computer' });
    expect(out.filter((x) => x.god === 0).length).toBe(COMMANDS);
    expect(out.at(-1)).toEqual({ type: 'shake', god: 1 });
    for (const j of JUNK) expect(cleanBundle(j, gods)).toEqual([]);
  });
  it('casts: hands inside the land and known greetings', () => {
    expect(cleanCast({ g: GREETINGS[0] })).toEqual({ greet: GREETINGS[0] });
    expect(cleanCast({ x: 1, y: 2.4, z: 3, p: 99, more: 'text' })).toEqual({ hand: { x: 1, y: 2, z: 3, p: 0 } });
    for (const bad of [...JUNK, { g: 'constructor' }, { g: 'hello' }, { x: NaN, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }, { x: 1, y: Infinity, z: 0 }, { x: '1', y: 0, z: 0 }]) expect(cleanCast(bad)).toBeNull();
  });

  it('a flood of nonsense in every field neither upsets nor stops the world, and leads to the same one', () => {
    const make = () => { const s = new Sim({ land: 'skirmish', seed: 5, options: optionsOf({ seats: [{ seat: 0 }, { seat: 2 }], bots: 0 }).options }); s.run(30); return s; };
    const a = make(), b = make(), rng = new Rng(8), types = [...SYSTEMS.flatMap((s) => Object.keys(s.commands ?? {})), 'x'];
    const fields = ['target', 'with', 'to', 'at', 'town', 'x', 'z', 'y', 'vx', 'vy', 'vz', 'rot', 'w', 'd', 'x0', 'z0', 'x1', 'z1', 'on', 'off', 'size', 'amount', 'value', 'building', 'item', 'miracle', 'mode', 'move', 'deed', 'role', 'arm', 'res', 'add'];
    const words = ['house', 'field', 'wall', 'gate', 'strongWall', 'water', 'overgrowth', 'fire', 'throw', 'pour', 'blow', 'sword', 'food', 'valueOf', 'constructor', 'hasOwnProperty', '__proto__', '', 'eat.person', 'fight'], ids = [...a.entities.keys()];
    const value = () => [() => rng.int(5) - 1, () => rng.int(512000), () => ids[rng.int(ids.length)], () => 1e8, () => -1e8, () => words[rng.int(words.length)], () => JUNK[rng.int(JUNK.length)]][rng.int(7)]();
    let upset = 0, slowest = 0;
    for (let t = 0; t < 400; t++) {
      const c = Array.from({ length: 40 }, () => { const cmd = { type: types[rng.int(types.length)] }; for (let k = rng.int(9); k > 0; k--) cmd[fields[rng.int(fields.length)]] = value(); return [rng.int(3), cmd]; });
      const wire = JSON.stringify(c), began = performance.now();
      for (const sim of [a, b]) { for (const cmd of cleanBundle(JSON.parse(wire), gods)) if (holds(sim, cmd)) sim.queue.push(cmd); else upset++; sim.step(); }
      slowest = Math.max(slowest, performance.now() - began);
    }
    expect(a.hash()).toBe(b.hash());
    expect(slowest).toBeLessThan(3000);
    expect(upset).toBe(0);
  });
});
