// Land 5, the blossom coast: the ground, the quests in both ways, Ioshi's splendour and critique.
import { describe, expect, it } from 'vitest';
import { DAY, M } from '../../src/sim/fixed.js';
import { addBuilding } from '../../src/sim/town.js';
import { addPlatoon } from '../../src/sim/systems/army.js';
import { creatureOf } from '../../src/sim/systems/creature.js';
import { named } from '../../src/sim/systems/people.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { impressOf } from '../../src/sim/systems/impress.js';
import { TOWNS } from '../../src/sim/data/lands/blossom.js';
import { HOW5 } from '../../scripts/play/land5.js';
import { checked, empty, heads, land, places, quest, raidsAt, sameAfterLoading, silent, story, townOf, way } from './campaign.js';

const MIN = 600;
/** Straight to a minute, with nothing before it */
const from = (minute, sim = story('blossom')) => { sim.run(20); sim.tick = minute * MIN - 10; return sim; };

describe('land 5: the ground', () => {
  it('has a clean table that speaks every line', () => { expect(checked('blossom')).toEqual([]); expect(silent('blossom')).toEqual([]); });

  it('is a long coast with three bays in the south and a ridge in the north', () => {
    const sim = land('blossom'), { terrain: t } = sim, h = (x, z) => t.heightAt(x * M, z * M) / M;
    for (const [x, z] of [[170, 456], [294, 488], [402, 436], [486, 256]]) expect(h(x, z), `bay ${x}, ${z}`).toBeLessThan(0);
    expect(Math.max(...[180, 220, 260, 300, 340].map((x) => h(x, 64)))).toBeGreaterThan(20);
    expect(Math.max(...[[150, 240], [240, 260], [300, 240], [200, 380]].map((p) => h(...p)))).toBeLessThan(13);
    expect(Math.round(h(270, 400))).toBe(8);
    expect(h(380, 330)).toBeLessThan(4);
    for (const n of ['silk', 'cherry', 'tea']) expect(way(sim, townOf(sim, 'home'), townOf(sim, n)), n).toBe(true);
    for (const b of sim.all('building')) expect(t.heightAt(b.x, b.z)).toBeGreaterThan(1000);
  });

  it('starts as the page says', () => {
    const sim = land('blossom'), ore = [...sim.all('rock')].reduce((n, r) => n + r.ore, 0);
    expect(heads(sim, 'home')).toBe(39);
    for (const n of ['silk', 'cherry', 'tea']) expect([heads(sim, n), townOf(sim, n).god, townOf(sim, n).threshold]).toEqual([TOWNS[n].people, n === 'silk' ? 1 : -1, TOWNS[n].threshold]);
    expect(creatureOf(sim, 1)).toMatchObject({ species: 'lion', name: 'Vorzüglich' });
    expect(sim.count('platoon')).toBe(0);
    expect(ore).toBeGreaterThan(10500); expect(ore).toBeLessThan(13500);
  });

  it('feeds everybody for a day, the same after loading', () => { expect(sameAfterLoading('blossom', DAY)).toMatchObject({ died: 0, result: '' }); });
});

describe('land 5: the quests', () => {
  it.each([['q1', false, 8, 'g'], ['q1', true, 8, 'b'], ['q2', false, 16, 'g'], ['q2', true, 16, 'b'], ['q3', false, 26, 'g'], ['q3', true, 26, 'b'], ['q4', false, 32, 'g'], ['q5', true, 19, 'b']])('%s, evil %s', (id, evil, at, end) => {
    const p = quest('blossom', id, HOW5[id], { evil, at: at * MIN, border: 90, creature: { species: 'lion', name: 'Bo', grow: 400, muscle: 700 } });
    expect(p.done.find((d) => d[1] === id)?.[2]).toBe(end);
    const { sim } = p, town = townOf(sim, id === 'q4' ? 'cherry' : 'silk');
    if (town && (!evil || id === 'q3')) expect((evil ? town.fear : town.favour)?.[0]).toBeGreaterThan(100);
    if (id === 'q3') expect([sim.gods[0].flags.petal ?? 0, sim.gods[0].flags.diverted ?? 0]).toEqual(evil ? [0, 1] : [1, 0]);
    if (id === 'q3' && evil) expect(p.buildings('altar')[0].place).toBeGreaterThan(1400);
  });
});

describe('land 5: Ioshi', () => {
  const shine = (sim) => impressOf(sim, townOf(sim, 'silk')).total;

  it('grows more splendid by plan', () => {
    // Without those who happen to be homeless at the moment (-90 each time a family waits for its house)
    const sim = story('blossom'), settled = () => shine(sim) - impressOf(sim, townOf(sim, 'silk')).parts.homeless;
    sim.run(400);
    const start = settled();
    expect(start).toBeGreaterThan(4000);
    sim.run(20 * MIN);
    expect(settled() - start).toBeGreaterThan(1200);
  });
  it('is embarrassed for twenty minutes when the tour has seen her backs', () => {
    const sim = story('blossom');
    sim.run(400); sim.tick = 9 * MIN - 10; sim.run(20);
    const before = shine(sim), { Pwet } = places(sim); sim.sys.goals.rows.astray.s = 2; sim.move(named(sim, 'tour1'), Pwet.x, Pwet.z);
    sim.run(10);
    expect(shine(sim)).toBeLessThan(before * 0.92);
    sim.tick += 20 * MIN; sim.run(30);
    expect(shine(sim)).toBeGreaterThan(before * 0.98);
  });
  it('wins the villages of those who are less beautiful', () => {
    const sim = from(25);
    sim.run(30);
    expect([townOf(sim, 'tea').god, townOf(sim, 'cherry').god]).toEqual([1, -1]);
    expect(sim.sys.goals.rows.e3.s).toBe(2);
    const proud = from(25), home = townOf(proud, 'home');
    for (let i = 0; i < 8; i++) addBuilding(proud, home, 'temple', home.x - 40 * M + (i % 4) * 26 * M, home.z - 60 * M - Math.trunc(i / 4) * 30 * M);
    proud.run(1); proud.sys.goals.rows.tea.s = 0; proud.tick = 25 * MIN - 9; proud.run(30);
    expect(townOf(proud, 'tea').god).toBe(-1);
  });
  it('criticises a border without ornament', () => {
    const sim = from(12), home = townOf(sim, 'home');
    sim.run(20);
    expect(home.grief).toBeGreaterThan(sim.tick);
    expect(creatureOf(sim, 1).leash).toMatchObject({ x: places(sim).Pedge.x });
    const neat = from(12), town = townOf(neat, 'home'), { Pedge } = places(neat);
    for (const k of [-1, 0, 1]) addBuilding(neat, town, 'well', Pedge.x + k * 8 * M, Pedge.z);
    neat.run(20);
    expect(town.grief ?? 0).toBe(0);
  });
  it('calls forty archers and an audience when she is attacked', () => {
    const sim = from(3), { silk, town } = places(sim);
    sim.run(20);
    expect(sim.count('platoon')).toBe(0);
    addPlatoon(sim, townOf(sim, 'home'), 'sword', 20, town.x + 40 * M, town.z);
    sim.run(20);
    expect(sim.count('platoon')).toBe(1);
    addPlatoon(sim, townOf(sim, 'home'), 'sword', 5, silk.x - 80 * M, silk.z);
    sim.run(20);
    expect([...sim.all('platoon')].filter((q) => q.god === 1).map((q) => [q.arm, q.want])).toEqual([['bow', 40]]);
  });
  it('loses the land with her last guest', () => {
    const sim = story('blossom');
    sim.run(20); empty(sim, 'silk'); sim.run(20);
    expect(resultOf(sim)).toBe('won');
  });

  it('sends fifteen archers in minute 45, hurt, not greedy', () => { expect(raidsAt(story('blossom'), 45)).toEqual([['silk', 'bow', 15, 0]]); });
});
