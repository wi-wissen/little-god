// Land 4, the High Fjell: the ground, the walls, every quest in both ways, what becomes of Hromm.
import { describe, expect, it } from 'vitest';
import { DAY, M } from '../../src/sim/fixed.js';
import { walkable } from '../../src/sim/nav.js';
import { setStance, stanceOf } from '../../src/sim/relations.js';
import { addPlatoon, menOf } from '../../src/sim/systems/army.js';
import { creatureOf } from '../../src/sim/systems/creature.js';
import { claimOf, thresholdOf, townTaken } from '../../src/sim/systems/convert.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { named } from '../../src/sim/systems/people.js';
import { HOW4 } from '../../scripts/play/land4.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { TOWNS } from '../../src/sim/data/lands/highfjell.js';
import { checked, empty, heads, land, places, quest, raidsAt, sameAfterLoading, shut, silent, startDuelAt, story, townOf, way } from './campaign.js';

const MIN = 600;
import { addBuilding } from '../../src/sim/town.js';

describe('land 4: the ground', () => {
  it('has a clean table that speaks every line', () => { expect(checked('highfjell')).toEqual([]); expect(silent('highfjell')).toEqual([]); });

  it('rises in three steps, and only the ramps lead up', () => {
    const sim = land('highfjell'), h = (n) => Math.round(sim.terrain.heightAt(places(sim)[n].x, places(sim)[n].z) / M), t = (n) => townOf(sim, n);
    expect([h('town'), h('thun'), h('Pduel'), h('steam'), h('high')]).toEqual([6, 21, 21, 21, 31]);
    expect(h('Ppeak')).toBeGreaterThanOrEqual(43);
    for (const [x, z] of [[110, 326], [256, 326], [400, 326], [140, 190], [285, 190]]) expect([-8, -4, 0, 4, 8].some((d) => !walkable(sim, x * M, (z + d) * M)), `cliff at ${x}, ${z}`).toBe(true);
    for (const n of ['thun', 'high', 'steam']) expect(way(sim, t('home'), t(n)), n).toBe(true);
    shut(sim);
    expect(['thun', 'high', 'steam'].map((n) => way(sim, t('home'), t(n)))).toEqual([true, false, true]);
    for (const b of sim.all('building')) expect(sim.terrain.heightAt(b.x, b.z)).toBeGreaterThan(1000);
  });

  it('starts as the page says', () => {
    const sim = land('highfjell');
    expect(heads(sim, 'home')).toBe(36 + 3);
    expect(['thun', 'high'].map((n) => [heads(sim, n), townOf(sim, n).god, townOf(sim, n).threshold])).toEqual(['thun', 'high'].map((n) => [TOWNS[n].people, 1, TOWNS[n].threshold]));
    expect(townOf(sim, 'steam')).toMatchObject({ god: -1, village: 1 });
    expect(creatureOf(sim, 1).species).toBe('cow');
    const ore = [...sim.all('rock')].reduce((n, r) => n + r.ore, 0);
    expect(ore).toBeGreaterThan(12500); expect(ore).toBeLessThan(15500);
    // Who took in Murrdal brings some of them along
    expect(heads(land('highfjell', { from: { flags: { murr: 1 } } }), 'home')).toBe(43);
  });

  it('feeds everybody for a day, the same after loading', () => { expect(sameAfterLoading('highfjell', DAY)).toMatchObject({ died: 0, result: '' }); });
});

describe('land 4: the quests', () => {
  it.each([['q1', false, 11, 'g'], ['q1', true, 11, 'b'], ['q2', false, 20, 'g'], ['q2', true, 20, 'b'], ['q3', false, 28, 'g'], ['q4', false, 40, 'g']])('%s, evil %s', (id, evil, at, end) => {
    const p = quest('highfjell', id, HOW4[id], { evil, at: at * MIN, border: 90, creature: { species: 'lion', name: 'Bo', grow: 300, muscle: evil ? 1000 : 300 },
      // The plan needs a place to unroll it
      prepare: (p) => { if (id === 'q2' && evil) addBuilding(p.sim, p.town, 'siegeworks', p.town.x - 60 * M, p.town.z - 10 * M, 0); } });
    expect(p.done.find((d) => d[1] === id)?.[2]).toBe(end);
    const { gods } = p.sim, high = townOf(p.sim, 'high');
    // docs/kampagne/heimkehr/v2/gesinnung.md
    if (evil) expect(gods[0].alignment).toBeLessThanOrEqual(id === 'q1' ? -100 : -60);
    if (id === 'q1') expect(gods[0].flags).toMatchObject({ [evil ? 'vassal' : 'friend']: 1 });
    if (id !== 'q2' || !evil) expect((evil ? high.fear : high.favour)?.[0]).toBeGreaterThan(50);
    if (id === 'q2' && evil) expect([...p.sim.all('building')].filter((b) => b.marked).map((b) => [b.type, b.town, b.hp])).toEqual([['strongWall', high.id, BUILDINGS.strongWall.hp / 4]]);
  });
});

describe('land 4: Hromm', () => {
  /** Thunderstead is lost */
  const after = (flags, alignment) => { const sim = story('highfjell'); sim.gods[0].flags = flags; sim.gods[0].alignment = alignment; sim.run(20); empty(sim, 'thun'); sim.run(20); return sim; };

  it('becomes a friend after a good match', () => {
    const before = thresholdOf(story('highfjell'), townOf(story('highfjell'), 'high'), 0), sim = after({ friend: 1 }, -100), high = townOf(sim, 'high');
    expect([stanceOf(sim, 0, 1), sim.gods[0].flags.friend]).toEqual(['friend', 1]);
    expect(thresholdOf(sim, high, 0)).toBeLessThanOrEqual(before / 2 + 1);
    expect([...sim.all('platoon')].filter((q) => q.town === high.id)).toEqual([]);
    sim.run(3000);
    expect(stanceOf(sim, 0, 1)).toBe('friend');
  });
  it('becomes a vassal after an evil one, also in a game from before 2.0, then with half his garrison', () => {
    const sim = after({ hrommBad: 1 }, -100), high = townOf(sim, 'high'), men = [...sim.all('platoon')].filter((q) => q.town === high.id).reduce((n, q) => n + menOf(sim, q).length, 0);
    expect([stanceOf(sim, 0, 1), sim.gods[0].flags.vassal, men]).toEqual(['vassal', 1, (TOWNS.high.swords + TOWNS.high.bows) / 2]);
  });
  it('fights on when nobody took part, and lays down his arms as soon as the ring is decided', () => {
    const sim = after({}, 100);
    expect([stanceOf(sim, 0, 1), sim.gods[0].flags.friend]).toEqual(['war', undefined]);
    sim.gods[0].flags.friend = 1; sim.run(20);
    expect(stanceOf(sim, 0, 1)).toBe('friend');
  });
  it('a match with the soldiers and miracles left out counts', () => {
    const sim = story('highfjell');
    const { Pduel } = places(sim), end = startDuelAt(sim, Pduel, 11 * MIN);
    expect(end.winnerGod).toBeGreaterThanOrEqual(0);
    expect(sim.sys.goals.rows.after.s).toBe(2);
  });
  it('doing nothing after the match is no answer; who sends the creature to the fallen one holds her', () => {
    for (const send of [false, true]) {
      const sim = story('highfjell'), { Pduel } = places(sim);
      const foe = creatureOf(sim, 1), own = creatureOf(sim, 0);
      own.muscle = 1000; own.grow = 600;
      expect(startDuelAt(sim, Pduel, 11 * MIN).winnerGod).toBe(0);
      sim.command({ type: 'creatureLeash', god: 0, x: foe.x, z: foe.z }); // stays close by, as after a call to the ring
      sim.run(40);
      if (send) sim.command({ type: 'creatureGo', god: 0, x: foe.x, z: foe.z + 3 * M });
      sim.run(75 * 10);
      expect([sim.gods[0].flags?.vassal, sim.sys.goals.rows.q1.s]).toEqual(send ? [1, 2] : [undefined, 1]);
    }
  });
  it('wins the land once both towns are empty', () => {
    const sim = story('highfjell');
    sim.run(20); empty(sim, 'thun'); sim.run(20);
    expect(resultOf(sim)).toBe('');
    empty(sim, 'high'); sim.run(20);
    expect(resultOf(sim)).toBe('won');
  });
  it('a messenger who strays walks back to her place', () => {
    const sim = story('highfjell'), { Pwest } = places(sim);
    sim.run(20 * MIN + 20);
    const jorun = named(sim, 'jorun');
    expect(jorun.town).toBe(0);
    sim.move(jorun, Pwest.x + 25 * M, Pwest.z + 25 * M); jorun.path = null;
    // She arrives within a minute; afterwards she strolls about a little and is called back each time
    const way = () => Math.hypot(jorun.x - Pwest.x, jorun.z - Pwest.z), ways = [];
    for (let i = 0; i < 1200; i++) { sim.step(); ways.push(way()); }
    expect(Math.min(...ways.slice(0, 600))).toBeLessThan(3 * M);
    const there = ways.findIndex((d) => d < 3 * M);
    expect(ways.slice(there).filter((d) => d > 8 * M).length).toBeLessThan(200);
    expect(Math.max(...ways.slice(there))).toBeLessThan(18 * M);
  });

  it('raids from Thunderstead break something and take no town; a friend sends nobody', () => {
    const sim = story('highfjell');
    expect(raidsAt(sim, 15)).toEqual([['thun', 'sword', 15, 0]]);
    sim.run(700);
    const [r] = sim.sys.rival.raids, q = sim.get(r.units[0]), z = q.z;
    sim.run(300);
    expect(q.z).toBeGreaterThan(z + 10 * M);
    const late = raidsAt(story('highfjell'), 49);
    expect(late.filter(([t]) => t === 'high').map(([, arm, , take]) => [arm, take])).toEqual([['sword', 0], ['catapult', 0], ['catapult', 0]]);
    const friend = story('highfjell');
    setStance(friend, 0, 1, 'friend');
    expect(raidsAt(friend, 49)).toEqual([]);
  });
  it('Hromm tries to take Thunderstead back after a pause', () => {
    const sim = story('highfjell'), thun = townOf(sim, 'thun');
    sim.run(20);
    townTaken(sim, thun, 0);
    expect(raidsAt(sim, 30, 2000).find((r) => r[0] === 'high')).toEqual(['high', 'sword', 30, 1]);
  });
  it('nobody marches on to the last town when Thunderstead is empty', () => {
    const sim = story('highfjell');
    sim.run(20); empty(sim, 'thun');
    expect(raidsAt(sim, 30, 2000).filter((r) => r[3])).toEqual([]);
  });
  it('Thunderstead stays with its conqueror and does not run back to a vassal', () => {
    const sim = story('highfjell'), thun = townOf(sim, 'thun');
    sim.run(20); townTaken(sim, thun, 0); setStance(sim, 0, 1, 'vassal'); sim.run(100);
    expect(thun.threshold).toBe(2 * TOWNS.thun.threshold);
    expect(claimOf(sim, thun, 1).ratio).toBeLessThan(1000);
  });
  it('the evil way: High Hromm falls to two catapults and a hundred men although he is a vassal', () => {
    const sim = after({ hrommBad: 1 }, -100), high = townOf(sim, 'high'), home = [...sim.all('town')].find((t) => t.god === 0);
    const gate = [...sim.all('building')].filter((b) => b.type === 'gate' && b.town === high.id).sort((a, b) => b.z - a.z)[0], order = (q, at) => sim.command({ type: 'order', god: 0, target: q.id, at });
    const men = [-1, 1].map((s) => addPlatoon(sim, home, 'sword', 50, gate.x + s * 8 * M, gate.z + 70 * M, { rot: 2048 })), engines = [-1, 1].map((s) => addPlatoon(sim, home, 'catapult', 10, gate.x + s * 6 * M, gate.z + 55 * M, { rot: 2048 }));
    for (const q of engines) order(q, gate.id);
    let fell = 0;
    for (let i = 0; i < 9000 && high.god === 1; i++) { sim.step(); if (!fell && !sim.get(gate.id)) { fell = sim.tick; for (const q of men) order(q, high.id); } }
    expect([fell > 0, high.god, stanceOf(sim, 0, 1)]).toEqual([true, 0, 'vassal']);
  }, 60000);
});
