// Land 6, the silent lake: the ring of land, the quests in both ways, Captain Bo, the envoys of the ash.
import { describe, expect, it } from 'vitest';
import { DAY, M } from '../../src/sim/fixed.js';
import { walkable } from '../../src/sim/nav.js';
import { stanceOf } from '../../src/sim/relations.js';
import { addPlatoon, menOf } from '../../src/sim/systems/army.js';
import { centreOf } from '../../src/sim/systems/army/siege.js';
import { creatureOf } from '../../src/sim/systems/creature.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { tagged } from '../../src/sim/systems/goals/world.js';
import { named } from '../../src/sim/systems/people.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { ENVOYS, TOWNS } from '../../src/sim/data/lands/lake.js';
import { Player } from '../../scripts/play/player.js';
import { HOW6 } from '../../scripts/play/land6.js';
import { checked, empty, heads, land, places, quest, raidsAt, sameAfterLoading, shut, silent, story, townOf, way } from './campaign.js';

const MIN = 600, NAMES = ['mirror', 'moon', 'reed', 'mist', 'fly'];
const from = (minute, sim = story('lake')) => { sim.run(20); sim.tick = minute * MIN - 10; return sim; };
const envoys = (sim) => [...sim.all('platoon')].filter((q) => q.god === 2);

describe('land 6: the ground', () => {
  it('has a clean table that speaks every line', () => { expect(checked('lake')).toEqual([]); expect(silent('lake')).toEqual([]); });

  it('is a ring around the lake that can be walked all the way round', () => {
    const sim = land('lake'), t = sim.terrain, at = (a, r) => [Math.round(256 * M + Math.sin(a) * r * M), Math.round(256 * M + Math.cos(a) * r * M)];
    // Bays and a tongue of land, no circle; the walk around it stays dry
    let wet = 0, shore = new Set();
    for (let a = 0; a < 6.28; a += 0.2) {
      if (t.heightAt(...at(a, 56)) < 0) wet++;
      let r = 40; while (r < 120 && t.heightAt(...at(a, r)) < 0) r++; shore.add(r);
      expect(walkable(sim, ...at(a, 112)), `walk at ${a}`).toBe(true);
    }
    expect(wet).toBeGreaterThan(28); expect(Math.max(...shore)).toBeLessThan(108); expect(Math.max(...shore) - Math.min(...[...shore].filter((r) => r > 56))).toBeGreaterThan(14);
    for (const n of ['Pcount', 'Pferry1', 'Pferry2', 'Pfalcon', 'Pfield']) expect(walkable(sim, places(sim)[n].x, places(sim)[n].z), n).toBe(true);
    expect(Math.max(...[190, 220, 250, 280, 310].map((x) => t.heightAt(x * M, 50 * M)))).toBeGreaterThan(19 * M);
    expect(t.heightAt(60 * M, 330 * M)).toBeGreaterThan(10 * M);
    expect(t.heightAt(440 * M, 300 * M)).toBeGreaterThan(11 * M);
    for (const n of NAMES) expect(way(sim, townOf(sim, 'home'), townOf(sim, n)), n).toBe(true);
    shut(sim);
    expect(NAMES.map((n) => way(sim, townOf(sim, 'home'), townOf(sim, n)))).toEqual([true, false, true, true, true]);
    for (const b of sim.all('building')) expect(t.heightAt(b.x, b.z)).toBeGreaterThan(1000);
  });

  it('starts as the page says', () => {
    const sim = land('lake'), ore = [...sim.all('rock')].reduce((n, r) => n + r.ore, 0);
    expect(heads(sim, 'home')).toBe(43);
    for (const n of NAMES) expect([heads(sim, n), townOf(sim, n).god, townOf(sim, n).threshold]).toEqual([TOWNS[n].people, ['mirror', 'moon'].includes(n) ? 1 : -1, TOWNS[n].threshold]);
    expect([...sim.all('building')].filter((b) => b.type === 'temple' && b.town === townOf(sim, 'home').id)).toHaveLength(1);
    expect(ore).toBeGreaterThan(18000); expect(ore).toBeLessThan(22000);
  });

  it('feeds everybody for a day, the same after loading', () => { expect(sameAfterLoading('lake', DAY)).toMatchObject({ died: 0, result: '' }); });
});

describe('land 6: the quests', () => {
  it.each([['q1', false, 4, 'n'], ['q1', true, 4, 'n'], ['q2', false, 18, 'g'], ['q2', true, 18, 'b'], ['q3', false, 24, 'g'], ['q4', false, 34, 'g']])('%s, evil %s', (id, evil, at, end) => {
    const p = quest('lake', id, HOW6[id], { evil, at: at * MIN, border: id !== 'q4' ? 90 : 110, prepare: (o) => { o.sim.gods[0].mana = 5000; } }), { sim } = p, god = sim.gods[0];
    expect(p.done.find((d) => d[1] === id)?.[2]).toBe(end);
    if (id === 'q1') { expect(god.unlocked).toContain(evil ? 'earthquake' : 'siren'); expect(relicOf(sim, evil ? 'plan_a' : 'plan_b')).toBe(null); }
    if (id === 'q2') {
      const home = townOf(sim, 'home'); expect(townOf(sim, 'moon').threat ?? 0).toBe(0);
      if (!evil) { expect(tagged(sim, 'bo')).toBe(null); expect(sim.sys.goals.bo.map((i) => sim.get(i).town).concat(named(sim, 'bo').town)).toEqual(Array(12).fill(home.id)); }
    }
  });

  it('laughs about a rock that skips across the whole lake, not about one that falls short', () => {
    const throwIt = (vx) => {
      const sim = from(5), p = new Player(sim), r = [...sim.all('rock')][0], x = 178 * M, z = 262 * M;
      sim.cache.influence = { has: () => true };
      sim.move(r, x, z); r.y = sim.terrain.heightAt(x, z);
      expect(p.grab(r)).toBe(true);
      p.hand(x, z);
      p.send('release', { x, y: sim.terrain.heightAt(x, z) + 8 * M, z, vx, vy: 2700, vz: 0 });
      sim.run(400);
      return [Math.round(r.x / M), sim.sys.goals.rows.joke1.s];
    };
    const far = throwIt(2700);
    expect(far[0]).toBeGreaterThan(325); expect(far[1]).toBe(2);
    expect(throwIt(1200)[1]).toBe(1);
  });
});

describe('land 6: Ioshi and the ash', () => {
  it('wins the misty ford unless somebody objects', () => {
    const sim = from(35);
    sim.run(30);
    expect(townOf(sim, 'mist').god).toBe(1);
    const other = story('lake');
    townOf(other, 'mist').favour = { 0: 300 };
    from(35, other).run(30);
    expect(townOf(other, 'mist').god).toBe(-1);
  });

  it('boats land a minute after the warning, bigger every time, and march; the same after loading', () => {
    const sim = from(24), seen = [];
    const run = (s, n) => { for (let i = 0; i < n; i++) { s.step(); for (const e of s.events) if (e.type === 'warning' && e.god === 0) seen.push(s.tick); } };
    run(sim, 100);
    expect(seen).toHaveLength(1);
    expect(envoys(sim)).toEqual([]);
    const copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
    run(sim, ENVOYS.warn); copy.run(ENVOYS.warn);
    expect(copy.hash()).toBe(sim.hash());
    expect(envoys(sim).map((q) => [q.arm, menOf(sim, q).length])).toEqual([['sword', ENVOYS.first]]);
    const [q] = envoys(sim), x = q.x;
    run(sim, 300);
    expect(q.x).toBeLessThan(x - 10 * M);
    expect(q.order).not.toBe('');
  });
  it('later they bring a catapult and visit Moonpier as well', () => {
    const sim = from(48);
    sim.run(30 + ENVOYS.warn);
    const arms = envoys(sim).map((q) => q.arm);
    expect(arms).toContain('catapult');
    expect(sim.sys.goals.boats.n).toBeGreaterThan(1);
  });
  it('a small town meets a small boat', () => {
    const sim = from(24), t = townOf(sim, 'home');
    for (const p of [...sim.all('person')].filter((o) => o.town === t.id && !o.named).slice(0, 14)) sim.remove(p.id);
    const folk = [...sim.all('person')].filter((o) => o.town === t.id).length;
    sim.run(100 + ENVOYS.warn);
    const n = menOf(sim, envoys(sim)[0]).length;
    expect(n).toBeLessThan(ENVOYS.first);
    expect(n).toBeLessThanOrEqual(Math.max(ENVOYS.least, Math.floor(folk * ENVOYS.share / 1000) + 1));
  });
  it('the lion of the singer never courts the only town of the player', () => {
    const sim = story('lake'), home = centreOf(sim, townOf(sim, 'home').id);
    for (let i = 0; i < 900; i++) { sim.run(10); expect(creatureOf(sim, 1)?.leash?.target).not.toBe(home.id); }
  });
  it('whoever helps Moonpier against them is thanked', () => {
    const sim = from(30), moon = townOf(sim, 'moon');
    sim.run(30);
    const ash = addPlatoon(sim, townOf(sim, 'ash'), 'sword', 5, moon.x - 58 * M, moon.z + 4 * M);
    addPlatoon(sim, townOf(sim, 'home'), 'sword', 30, moon.x - 56 * M, moon.z + 16 * M);
    sim.sys.goals.boats ??= { n: 0, list: [], met: 0 };
    sim.run(60);
    for (const p of menOf(sim, ash)) sim.remove(p);
    sim.run(150);
    expect(sim.sys.goals.rows.e5.s).toBe(2);
    expect(moon.favour?.[0]).toBeGreaterThan(200);
  });
  it('is won when all five are empty', () => {
    const sim = story('lake');
    sim.run(20);
    for (const n of NAMES.slice(1)) empty(sim, n);
    sim.run(20);
    expect(resultOf(sim)).toBe('');
    empty(sim, 'mirror'); sim.run(20);
    expect(resultOf(sim)).toBe('won');
  });
  it('keeps the lion at her side', () => { expect(creatureOf(land('lake'), 1).name).toBe('Vorzüglich'); });

  it('attacks once somebody takes one of her towns, and not before', () => {
    const sim = story('lake');
    expect(raidsAt(sim, 20)).toEqual([]);
    empty(sim, 'mirror');
    expect(raidsAt(sim, 21).map(([t, arm, , take]) => [t, arm, take])).toEqual([['moon', 'sword', 0]]);
  });

  it('the envoys sail home again, whether or not they broke in', () => {
    const sim = from(24);
    sim.run(110 + ENVOYS.warn);
    const [q] = envoys(sim), men = menOf(sim, q).map((p) => p.id);
    sim.tick += ENVOYS.stay;
    sim.run(3000);
    expect(sim.get(q.id)).toBeUndefined();
    expect(men.filter((id) => sim.get(id))).toEqual([]);
    expect(townOf(sim, 'home').god).toBe(0);
  });
  it('the last twenty of a town do not hold out as long, and the town asks for half only once', () => {
    const sim = story('lake'), moon = townOf(sim, 'moon');
    sim.run(40);
    expect(moon.threshold).toBe(TOWNS.moon.threshold);
    for (const p of [...sim.all('person')].filter((q) => q.town === moon.id && !q.named).slice(18)) sim.remove(p);
    sim.run(60);
    expect(moon.threshold).toBe(TOWNS.moon.threshold / 2);
  });
});
