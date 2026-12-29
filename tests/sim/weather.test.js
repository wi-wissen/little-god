// Weather (docs/SPIELREGELN.md, section 14): it comes and goes by itself, is saved, and works the same for all gods.
import { describe, expect, it } from 'vitest';
import { CLIMATE, WEATHER } from '../../src/sim/data/weather.js';
import { FIRE } from '../../src/sim/data/miracles.js';
import { M } from '../../src/sim/fixed.js';
import { LAND_ORDER } from '../../src/sim/lands/index.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { fireOn, ignite, kindle } from '../../src/sim/systems/fire.js';
import { addBuilding, addTown } from '../../src/sim/town.js';
import { plantTree } from '../../src/sim/systems/flora.js';
import { tend } from '../../src/sim/work/fields.js';
import { arrowsOf, growthOf, marchOf, rainOf, sightOf, walkOf } from '../../src/sim/weather.js';
import { nonIntegers } from './integerGuard.js';

const WINDOW = 30 * 60 * 10;
/** Only the weather, without the rest of the world: fast. */
const system = (sim) => sim.systems.find((s) => s.id === 'weather');
function watch(sim, ticks, see) { const w = system(sim); for (let i = 0; i < ticks; i++) { sim.events = []; sim.tick++; w.tick(sim); see(sim.weather, sim.events); } }
/** A weather that stays */
function hold(sim, kind, strength = 1000) { Object.assign(sim.sys.weather, { kind, strength, top: strength, since: sim.tick, until: sim.tick + 1e6 }); return sim; }

describe('course', () => {
  it('stays calm and clear in lands without a climate', () => {
    const sim = new Sim({ land: 'empty' });
    sim.run(300);
    expect(sim.weather).toMatchObject({ kind: 'clear', strength: 0 });
    expect([growthOf, marchOf, walkOf, arrowsOf, sightOf].map((f) => f(sim))).toEqual([1000, 1000, 1000, 1000, 1000]);
  });
  it('changes its kind only at strength 0 and takes at least 30 s to reach its height', () => {
    const sim = new Sim({ land: 'skirmish', seed: 5 }), kinds = new Set();
    let was = sim.weather.kind, low = 0, steepest = 0;
    watch(sim, 6 * WINDOW, (w) => {
      kinds.add(w.kind);
      if (w.kind !== was) { low = Math.max(low, w.strength); was = w.kind; }
      if (w.strength === sim.sys.weather.top && w.strength) steepest = Math.max(steepest, sim.tick - w.since < 300 ? 1 : 0);
      if (w.strength < 0 || w.strength > 1000 || w.wind.dir < 0 || w.wind.dir > 4095 || w.wind.speed < 0) throw new Error(JSON.stringify(w));
    });
    expect([low, steepest]).toEqual([0, 0]);
    expect([...kinds].sort()).toEqual(['clear', 'cloudy', 'fog', 'rain', 'storm']);
    expect(nonIntegers(sim.sys.weather)).toEqual([]);
  });
  it('is the same with the same seed, another with another, and goes on after loading', () => {
    const of = (seed) => { const sim = new Sim({ land: 'skirmish', seed }), out = []; watch(sim, WINDOW, (_w, ev) => out.push(...ev.map((e) => JSON.stringify([sim.tick, e])))); return out; };
    expect(of(3)).toEqual(of(3));
    expect(of(3)).not.toEqual(of(4));
    const a = new Sim({ land: 'skirmish', seed: 3 });
    a.run(700);
    const b = loadGame(saveGame(a));
    a.run(700); b.run(700);
    expect(b.weather).toEqual(a.weather);
    expect(b.hash()).toBe(a.hash());
  });
  it('begins in a game saved before there was weather', () => {
    const data = saveGame(new Sim({ land: 'cove', seed: 2 }));
    delete data.state.sys.weather;
    const sim = loadGame(data);
    sim.run(20);
    expect(sim.weather.kind).toBe(CLIMATE.cove.plan[0].kind);
  });
  it('the campaign has a fixed plan for every land; it snows only in the north', () => {
    for (const land of LAND_ORDER) {
      const { plan } = CLIMATE[land];
      expect(plan.length).toBeGreaterThan(3);
      for (const [i, p] of plan.entries()) { expect(p.ticks).toBeGreaterThan(2 * WEATHER.fade); expect(p.kind).not.toBe(plan[(i + 1) % plan.length].kind); }
      expect(plan.some((p) => p.kind === 'snow')).toBe(land === 'fjell' || land === 'highfjell');
    }
    const kinds = (seed) => { const out = [], sim = new Sim({ land: 'beach', seed }); watch(sim, WINDOW, (_w, ev) => out.push(...ev.filter((e) => e.type === 'weather'))); return out; };
    expect(kinds(1)).toEqual(kinds(2));
  });
  it('does not touch the luck of the world', () => {
    const sim = new Sim({ land: 'cove', seed: 1 }), was = sim.rng.getState();
    watch(sim, 6000, () => {});
    expect(sim.rng.getState()).toEqual(was);
  });
});

describe('effects', () => {
  const grown = (kind, strength) => { const sim = hold(new Sim({ land: 'empty' }), kind, strength), b = { type: 'field', w: 20 * M, d: 14 * M, ripe: 0, fert: 1000 }; for (let i = 0; i < 4000 && b.ripe < 900; i++) tend(sim, b, 1000, 1); return b.ripe * 1000 + (b.care ?? 0); };
  it('fields grow faster in the rain, slower in a drought, and rest under snow', () => {
    const [still, rain, dry, snow] = [grown('clear', 0), grown('rain'), grown('clear'), grown('snow')];
    expect(rain / still).toBeGreaterThan(1.2); expect(rain / still).toBeLessThan(1.3);
    expect(dry / still).toBeGreaterThan(0.8); expect(dry / still).toBeLessThan(0.9);
    expect(snow).toBe(0);
  });
  it('trees grow a quarter faster in the rain', () => {
    const size = (kind, strength) => { const sim = hold(new Sim({ land: 'empty' }), kind, strength), at = []; for (let i = 0; i < 40; i++) at.push(plantTree(sim, (180 + (i % 8) * 12) * M, (180 + (i >> 3) * 12) * M, { species: 'oak' })); sim.run(1500); return at.reduce((n, t) => n + t.size - 100, 0); };
    const still = size('clear', 0), rain = size('rain', 1000);
    expect(rain / still).toBeGreaterThan(1.17); expect(rain / still).toBeLessThan(1.33);
  });
  it('platoons are slower in a storm, arrows miss, fog shortens the sight, snow slows everybody', () => {
    const at = (kind) => { const sim = hold(new Sim({ land: 'empty' }), kind); return [marchOf(sim), arrowsOf(sim), sightOf(sim), walkOf(sim)]; };
    expect(at('storm')).toEqual([850, 800, 850, 1000]);
    expect(at('fog')).toEqual([1000, 900, 600, 1000]);
    expect(at('snow')).toEqual([900, 1000, 850, 850]);
  });
  it('rain puts out the open site of a wonder', () => {
    const sim = hold(new Sim({ land: 'empty' }), 'rain'), town = addTown(sim, { god: 0, people: 'lindra', x: 250 * M, z: 250 * M }), b = addBuilding(sim, town, 'siren', 250 * M, 300 * M, 0, { site: { wood: 0, ore: 0, work: 0 }, hp: 300 });
    expect(kindle(sim, b, 1)).toBeTruthy();
    for (let i = 0; i < 400; i++) sim.step();
    expect(fireOn(sim, b.id)).toBeUndefined();
    expect(sim.get(b.id).hp).toBeGreaterThan(200);
  });
  it('rain puts out a burning tree and leaves it standing', () => {
    const burn = (kind) => {
      const sim = hold(new Sim({ land: 'empty' }), kind), t = plantTree(sim, 256 * M, 256 * M, { species: 'oak', size: 1000 });
      ignite(sim, t.x, t.z);
      expect(sim.count('fire')).toBe(1);
      sim.run(FIRE.tree.fuel * 20);
      return [sim.count('fire'), sim.get(t.id) ? 'stands' : 'burnt'];
    };
    expect(burn('rain')).toEqual([0, 'stands']);
    expect(burn('cloudy')).toEqual([0, 'burnt']);
    expect(rainOf(hold(new Sim({ land: 'empty' }), 'snow'))).toBe(0);
  });
  it('lightning strikes in storms only, and now and then a lonely tree', () => {
    const sim = new Sim({ land: 'cove', seed: 7 });
    let n = 0, lit = 0;
    watch(sim, 5 * WINDOW, (w, ev) => { for (const e of ev) if (e.type === 'lightning') { expect(w.kind).toBe('storm'); n++; if (e.id) { lit++; expect(sim.near(e.x, e.z, 20 * M, 'building')).toEqual([]); } } });
    expect(n).toBeGreaterThan(20);
    expect(lit).toBeGreaterThan(0); expect(lit).toBeLessThan(n / 4);
  });
});
