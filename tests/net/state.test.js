import { deflateSync } from 'fflate';
import { beforeAll, describe, expect, it } from 'vitest';
import { optionsOf } from '../../src/net/options.js';
import { firstDifference, hashParts, packState, readState } from '../../src/net/state.js';
import { Rng } from '../../src/sim/rng.js';
import { saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';

const { seed, options } = optionsOf({ seed: 3, seats: [{ seat: 0 }, { seat: 1 }], setup: { size: 0 }, bots: 1 });
const pack = (data) => deflateSync(new TextEncoder().encode(JSON.stringify(data)));
let sim, game, good;
beforeAll(() => { sim = new Sim({ land: 'skirmish', seed, options }); while (sim.tick < 2000 || !sim.queue.length) sim.step(); game = { tick: sim.tick, seed, options }; good = JSON.stringify(saveGame(sim)); });

describe('a world on its way', () => {
  it('goes on as the original, with what computer gods have already queued', () => {
    const other = readState(packState(sim), game);
    expect(sim.queue.length).toBeGreaterThan(0);
    expect(other.hash()).toBe(sim.hash());
    expect(firstDifference(hashParts(sim), hashParts(other))).toBe('');
    sim.run(700); other.run(700);
    expect(other.hash()).toBe(sim.hash());
  });
  it('names the part that differs', () => {
    const a = JSON.parse(good), b = JSON.parse(good);
    b.state.gods[1].mana += 1;
    const [x, y] = [a, b].map((d) => hashParts(readState(pack(d), game)));
    expect(firstDifference(x, y)).toBe('gods');
  });
  it('refuses other games, free text, wild numbers and broken things', () => {
    const bad = (change) => { const d = JSON.parse(good); change(d, d.state); expect(() => readState(pack(d), game)).toThrow(/state/); };
    bad((d) => { d.tick++; }); bad((d) => { d.land = 'arena'; }); bad((d) => { d.seed = 1e6; });
    bad((_, s) => { s.options.seats[0].skill = 0; }); bad((_, s) => { s.options.more = 1; });
    bad((_, s) => { s.heights = s.heights.slice(4); }); bad((_, s) => { s.heights = `<${s.heights.slice(1)}`; });
    bad((_, s) => { s.gods.pop(); s.gods = {}; }); bad((_, s) => { s.gods[0].hand = 3; });
    bad((_, s) => { s.entities.find((e) => e.kind === 'creature').name = 'Idiot'; }); bad((_, s) => { s.gods[0].people = 'Hallo du da'; });
    bad((_, s) => { s.entities[3].x = 1.5; }); bad((_, s) => { s.entities[3].x = 1e15; }); bad((_, s) => { s.entities[3].id = 1; }); bad((_, s) => { s.entities[3] = null; });
    bad((_, s) => { s.queue = Array(9999).fill({ type: 'x' }); });
    bad((_, s) => { let d = s.sys; for (let i = 0; i < 40; i++) d = d.a = {}; });
    const proto = good.replace('"state":{', '"state":{"sys2":{"__proto__":{"a":1}},');
    expect(() => readState(deflateSync(new TextEncoder().encode(proto)), game)).toThrow(/state/);
  });
  it('refuses rubbish and bombs quickly', () => {
    const rng = new Rng(3);
    for (let i = 0; i < 50; i++) expect(() => readState(Uint8Array.from({ length: rng.int(400) }, () => rng.int(256)), game)).toThrow();
    const cut = packState(sim).slice(0, 5000), bomb = deflateSync(new Uint8Array(200e6)), began = performance.now();
    expect(() => readState(cut, game)).toThrow();
    expect(() => readState(bomb, game)).toThrow(/too large/);
    expect(performance.now() - began).toBeLessThan(5000);
    for (const v of [null, 1, 'x', [], {}, { state: null }]) expect(() => readState(pack(v), game)).toThrow();
  });
  // In parts, so that each stays far from the time limit on a busy machine
  it.each([11, 12, 13])('a world bent in many places is refused or runs; it never hangs (%i)', (seed) => {
    const rng = new Rng(seed), values = [0, -1, 1, 2 ** 31, -(2 ** 32), null, [], {}, '', 'house', true];
    let refused = 0, broke = 0, slowest = 0;
    const warn = console.warn; console.warn = () => {};
    for (let i = 0; i < 50; i++) {
      const d = JSON.parse(good);
      for (let k = 1 + rng.int(4); k > 0; k--) {
        let at = rng.int(2) ? d.state.entities[rng.int(d.state.entities.length)] : rng.int(2) ? d.state.sys : d.state.gods;
        for (;;) { const keys = Object.keys(at ?? {}); if (!keys.length) break; const key = keys[rng.int(keys.length)]; if (at[key] && typeof at[key] === 'object' && rng.int(6)) at = at[key]; else { at[key] = values[rng.int(values.length)]; break; } }
      }
      const began = process.cpuUsage(); // work done, not time passed: a busy machine must not decide
      try { const s = readState(pack(d), game); try { s.run(200); } catch { broke++; } } catch { refused++; }
      const used = process.cpuUsage(began); slowest = Math.max(slowest, (used.user + used.system) / 1000);
    }
    console.warn = warn;
    console.info(`bent worlds: ${refused} refused, ${broke} broke later, slowest ${Math.round(slowest)} ms`);
    expect(slowest).toBeLessThan(5000);
    expect(broke).toBeLessThan(5);
  });
});
