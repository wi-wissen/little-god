// Land 3: Fjell. Two chains, the Echo valley between them, Grimholt behind its gate, and players on both ways.
import { describe, expect, it } from 'vitest';
import { DAY, M, dist } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { damage } from '../../src/sim/systems/build.js';
import { TOWNS } from '../../src/sim/data/lands/fjell.js';
import { GOALS } from '../../src/sim/data/goals.js';
import { DICTS } from '../../src/i18n/index.js';
import { reachable } from '../../src/sim/nav.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { act } from '../../src/sim/systems/goals/actions.js';
import { view } from '../../src/sim/systems/goals/world.js';
import { VALUES } from '../../src/sim/systems/goals/values.js';
import { addWall } from '../../src/sim/lands/parts.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { deed } from './conditions.js';
import { Player } from '../../scripts/play/player.js';
import { threaten } from '../../scripts/play/story.js';
import { playLand3 } from '../../scripts/play/land3.js';

const land = () => new Sim({ land: 'fjell', seed: 1, options: { story: 1 } });
const heads = (sim, t) => [...sim.all('person')].filter((p) => p.town === t.id).length;
const town = (sim, name) => [...sim.all('town')].find((t) => t.name === name);
const way = (sim, a, b) => reachable(sim, a.x, a.z + 9 * M, b.x, b.z + 9 * M);
const does = (sim, deeds) => act(view(sim), deeds, { kind: 'event', quest: 'x' });
const gates = (sim) => [...sim.all('building')].filter((b) => b.type === 'gate');
const changed = (sim) => { sim.cache.buildingsChanged = (sim.cache.buildingsChanged ?? 0) + 1; };

describe('land 3', () => {
  it('towns on dry, open ground; into Grimholt only through the gate, out of the north-east only through the Echo valley', () => {
    const sim = land(), home = town(sim, 'home'), { Pecho, murr } = sim.def.places;
    expect(sim.gods[1]).toMatchObject({ name: 'hromm', people: 'fjell', rival: { mind: 'warlike' } });
    for (const n of ['grim', 'ice', 'murr']) {
      const t = town(sim, n);
      expect(t).toMatchObject({ people: 'fjell', threshold: TOWNS[n].threshold, god: n === 'grim' ? 1 : -1 });
      expect(heads(sim, t)).toBe(TOWNS[n].people);
      expect(way(sim, home, t), n).toBe(true);
    }
    for (const b of sim.all('building')) expect(sim.terrain.heightAt(b.x, b.z)).toBeGreaterThan(1000);
    const [g] = gates(sim), { id: _, ...rest } = g, foot = { x: g.x, z: g.z + 16 * M };
    // A wall across the valley closes the way as well
    addWall(sim, home, [[230 * M, 146 * M], [Pecho.x, Pecho.z], [274 * M, 254 * M]]);
    expect(way(sim, murr, foot)).toBe(false);
    for (const b of [...sim.all('building')]) if (b.type === 'wall' && b.town === home.id) sim.remove(b);
    sim.remove(g); sim.add({ ...rest, type: 'wall' });
    changed(sim);
    expect(way(sim, murr, foot)).toBe(true);
    expect(way(sim, home, town(sim, 'grim'))).toBe(false);
  });

  it('snow lies on Grimholt and on the summit, not at the bay', () => {
    const { terrain, def: { places, terrain: { snow } } } = land(), h = (n) => terrain.heightAt(places[n].x, places[n].z);
    expect(Math.min(h('grim'), h('Ppeak'))).toBeGreaterThan(snow);
    // the peak of the quest is the peak one sees: nothing around it is higher, and somebody can be put down there
    for (let x = -40; x <= 40; x += 4) for (let z = -40; z <= 40; z += 4) expect(terrain.heightAt((224 + x) * M, (124 + z) * M)).toBeLessThan(h('Ppeak') + 3 * M);
    for (const [x, z] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) expect(Math.abs(terrain.heightAt((224 + x) * M, (124 + z) * M) - h('Ppeak'))).toBeLessThan(1000);
    expect(h('town')).toBeLessThan(snow);
    expect(h('lake')).toBeLessThan(0);
  });

  it('everybody can live there for two days, the same after loading', () => {
    const a = land();
    let hungry = 0;
    const run = (s, n) => { for (let i = 0; i < n; i++) { s.step(); for (const e of s.events) if (e.type === 'died' && e.cause === 'hunger') hungry++; } };
    run(a, DAY);
    const b = loadGame(JSON.parse(JSON.stringify(saveGame(a))));
    run(a, DAY); run(b, DAY);
    expect(b.hash()).toBe(a.hash());
    expect(hungry).toBe(0);
    expect(resultOf(a)).toBe('');
  });

  it('what is special here: cheaper walls, the open gate, Murrdal changes sides', () => {
    const sim = land(), home = town(sim, 'home');
    sim.run(5);
    does(sim, [deed('learn')]);
    const [g] = gates(sim), { id: _, ...rest } = g, ore = home.stock.ore;
    for (const k of [0, 1]) sim.add({ ...rest, type: 'wall', town: home.id, x: home.x + k * 10 * M, z: home.z + 40 * M });
    does(sim, [deed('thrift')]); does(sim, [deed('thrift')]);
    expect(home.stock.ore).toBe(ore + 25);
    does(sim, [deed('settle', 'ulf', 'town')]);
    expect([...sim.all('person')].find((q) => q.named === 'ulf').town).toBe(home.id);
    does(sim, [deed('yield'), deed('open')]);
    expect(town(sim, 'murr').god).toBe(1);
    expect(gates(sim)).toEqual([]);
  });

  it('a wall of Grit that somebody has smashed with rocks is no answer to q3', () => {
    const sim = land(), { Pwall } = sim.def.places;
    for (const b of [...sim.all('building')]) if (b.type === 'wall' && dist(b.x, b.z, Pwall.x, Pwall.z) < 40 * M) damage(sim, b, b.hp);
    while (sim.tick < 14 * 600) sim.step();
    expect(sim.sys.goals.rows.q3.s).toBe(1);
  }, 60000);

  it('is won once nobody but the named lives in Grimholt', () => {
    const sim = land(), before = sim.gods[0].tribute, grim = town(sim, 'grim');
    sim.run(20);
    expect(resultOf(sim)).toBe('');
    for (const p of [...sim.all('person')]) if (p.town === grim.id && !p.named) sim.remove(p);
    sim.run(20);
    expect(resultOf(sim)).toBe('won');
    expect(sim.gods[0].tribute - before).toBeGreaterThanOrEqual(GOALS.won.fjell);
  });

  // Target 65 minutes: twelve games take 65 on average and up to 79, with homes that fill at once and a child every 1.9 days (before: 63, up to 72)
  it('good: Grimholt comes to the lights with time to spare, after 45 to 80 minutes, with allowed commands only', () => {
    const p = playLand3({ seed: 3, limit: 85 * 600 });
    expect(resultOf(p.sim)).toBe('won');
    expect(p.sim.tick / 600).toBeGreaterThan(45);
    expect(p.sim.tick / 600).toBeLessThan(80);
    expect(p.rejects).toEqual({});
    expect(Object.fromEntries(p.done.map(([, id, w]) => [id, w]))).toMatchObject({ q1: 'g', q2: 'g', q3: 'g', q4: 'n' });
    // Hromm announces his attacks, has no praise for whoever loses the altar in the first one (e2 is for a clean defence), and the echo has an opinion
    expect(p.says).toEqual(expect.arrayContaining(['l3.e1', 'l3.e7', 'l3.joke1', 'l3.e4']));
    expect(p.says).not.toContain('l3.e2');
    for (const line of p.says) expect(DICTS.de).toHaveProperty([line]);
  }, 240000);

  it('Hromm pays 5000 once, after a raid that really came and ten quiet seconds, not for his announcement', () => {
    const sim = land(), { rows } = sim.sys.goals;
    let came = 0, quiet = 0, paid = 0, sum = 0, before = sim.gods[0].tribute;
    while (sim.tick < 34 * 600) {
      const over = () => [rows.e2, rows.e7].filter((r) => r?.s === 2).length, state = over();
      sim.step();
      const w = view(sim);
      if (VALUES.foes.of(w)) came ||= sim.tick;
      if (VALUES.attacked.of(w)) quiet = 0; else quiet++;
      const now = sim.gods[0].tribute;
      if (over() > state) { paid++; sum = now - before; expect(came).toBeGreaterThan(0); expect(quiet).toBeGreaterThanOrEqual(95); expect(sim.sys.goals.raids).toBe(1); }
      before = now;
      if (!came) expect(over()).toBe(0);
    }
    expect([paid, sum]).toEqual([1, 5000]);
  }, 60000);

  it('Hromm keeps his men behind the wall and attacks after a warning; the drum is found after his second attack', () => {
    const sim = land(), goals = sim.sys.goals, home = town(sim, 'home'), men = () => [...sim.all('person')].filter((p) => p.platoon && sim.get(p.platoon)?.god === 1);
    const warned = [];
    let far = 0;
    // Only until the drum lies there
    while (sim.tick < 34 * 600 && goals.rows.drum?.s !== 2) {
      sim.step();
      for (const e of sim.events) if (e.type === 'warning' && e.god === 0) warned.push([sim.tick, goals.raids]);
      if (sim.tick % 100 === 0) far = Math.max(far, ...men().map((p) => dist(p.x, p.z, sim.def.places.grim.x, sim.def.places.grim.z)));
      if (sim.tick === 13 * 600) expect([men().length, far < 90 * M]).toEqual([20, true]);
    }
    expect(warned[0]).toEqual([14 * 600, 1]);
    // They came as far as the town
    expect(far).toBeGreaterThan(dist(home.x, home.z, sim.def.places.grim.x, sim.def.places.grim.z) - 60 * M);
    expect([goals.raids, [goals.rows.e2.s, goals.rows.e7.s].includes(2), goals.rows.drum.s]).toEqual([2, true, 2]);
    expect([...sim.all('relic')].some((r) => r.relic === 'drum')).toBe(true);
  }, 60000);
});
