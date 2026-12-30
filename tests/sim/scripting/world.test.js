// What a world.py can put into a world beyond the basics: figures without a town, armies of rank, creatures of rivals, volcanoes.
import { describe, expect, it } from 'vitest';
import { M } from '../../../src/sim/fixed.js';
import { YEAR } from '../../../src/sim/data/people.js';
import { maxHp } from '../../../src/sim/systems/creature.js';
import { Sim } from '../../../src/sim/sim.js';
import { onRoad } from '../../../src/sim/nav.js';
import { loadGame, saveGame } from '../../../src/sim/serialize.js';
import { WORLD, land, mistake } from './helper.js';

/** A world with these lines in its @build and these outside of it */
const build = (lines, { top = '', from = undefined } = {}) => new Sim({ land: land('', { world: `${WORLD}${lines.map((l) => `    ${l}\n`).join('')}${top}` }).id, seed: 3, options: { story: 1, from } });
const bad = (...a) => { const e = mistake(() => build(...a)); return e.params?.what ?? e.code.replace('err.script.', ''); };

describe('@build', () => {
  it('a road is there from the beginning, like a built one, and nothing stands on it; one point is no road', () => {
    const sim = build(['tree((300, 300))', 'rock((310, 301))', 'rock((320, 300), name="mine")', 'road([(290, 300), (330, 300)])']), kinds = (k) => [...sim.all(k)].filter((e) => Math.abs(e.z - 300 * M) < 2 * M && e.x > 289 * M && e.x < 331 * M);
    for (const x of [292, 310, 328]) expect(onRoad(sim, x * M + 500, 300 * M), `at ${x}`).toBe(true);
    expect(onRoad(sim, 310 * M, 306 * M)).toBe(false); expect(kinds('tree')).toEqual([]); expect(kinds('rock').map((r) => r.named)).toEqual(['mine']);
    expect(onRoad(loadGame(saveGame(sim)), 310 * M, 300 * M)).toBe(true); expect(mistake(() => build(['road([(290, 300)])'])).code).toContain('argMissing');
  });
  it('figures: man or woman, and guests who belong to no town', () => {
    const sim = build(['person("mira", "home", (250, 260), age=20, sex="female")', 'person("umi", None, (240, 262), sex="male")']), who = (k) => [...sim.all('person')].find((p) => p.named === k);
    expect(who('mira')).toMatchObject({ sex: 1, town: [...sim.all('town')][0].id });
    expect(who('umi')).toMatchObject({ sex: 0, town: 0, x: 240 * M, z: 262 * M });
    expect(bad(['person("a", "home", (250, 260), sex="x")'])).toBe('choice');
  });
  it('keeps both advisor roles and their town assignments across a save', () => {
    const sim = build(['person("flaum", "home", (250, 260))', 'person("russ", None, (248, 260))']);
    const restored = loadGame(saveGame(sim));
    const role = name => [...restored.all('person')].find(p => p.named === name);
    expect(role('flaum')).toMatchObject({ sex: 1, town: [...restored.all('town')][0].id });
    expect(role('russ')).toMatchObject({ sex: 1, town: 0 });
  });
  it('villagers(at=) spreads people over places', () => {
    const sim = build(['villagers("home", 4, at=[(230, 240), (280, 270)])', 'villagers("home", 1, at=(200, 256))']), last = [...sim.all('person')].slice(-5);
    expect(last.map((p) => [p.x / M, p.z / M])).toEqual([[230, 240], [280, 270], [231, 240], [281, 270], [200, 256]]);
  });
  it('villagers(age=): children, only at places of their own', () => {
    const sim = build(['villagers("home", 2, at=(230, 240), age=8)']), grown = 8 * YEAR;
    expect([...sim.all('person')].slice(-2).map((p) => sim.tick - p.born)).toEqual([grown, grown]);
    expect(bad(['villagers("home", 2, age=8)'])).toBe('argMissing');
  });
  it('a stone without ore', () => {
    const [plain, bare] = [...build(['rock((230, 230), 0.6)', 'rock((220, 230), 0.6, ore=False)']).all('rock')];
    expect([plain.size, plain.ore > 0, bare.size, bare.ore]).toEqual([600, true, 600, 0]);
  });
  it('buildings with storeys and ripe fields', () => {
    const sim = build(['town("b", (150, 256), buildings=[("highrise", 14, 6, 0, {"storeys": 3}), ("field", 0, 30, 180, 20, 14, {"ripe": 40})])']);
    expect([...sim.all('building')].find((b) => b.type === 'highrise').storeys).toBe(3);
    expect([...sim.all('building')].find((b) => b.type === 'field')).toMatchObject({ ripe: 400, w: 20 * M, d: 14 * M });
    for (const more of ['{"hp": 3}', '{"storeys": 40}', '{"ripe": 101}']) expect(['choice', 'range']).toContain(bad([`town("b", (150, 256), buildings=[("highrise", 14, 6, 0, ${more})])`]));
  });
  it('army(level=, angle=), and rocks of the story', () => {
    const sim = build(['army("home", "sword", 5, (280, 256), level=3, angle=90)', 'rock((230, 230), 1, name="plug")', 'rock((220, 230), 1)']);
    expect([...sim.all('platoon')][0]).toMatchObject({ level: 3, rot: 1024 });
    expect([...sim.all('rock')].map((r) => r.named)).toEqual(['plug', undefined]);
  });
  it('gods without a mind and creatures of rivals', () => {
    const sim = build(['a = rival_god("ioshi", "seidin", None)', 'b = rival_god("hromm", "fjell", "warlike", skill=1)', 'creature((300, 256), god=a, species="wolf", name="Später", growth=52, muscle=45, stay=30)', 'print(b)']);
    expect(sim.gods.map((g) => g.rival)).toEqual([undefined, undefined, { mind: 'warlike', skill: 1 }]);
    const wolf = [...sim.all('creature')].find((c) => c.god === 1);
    expect(wolf).toMatchObject({ species: 'wolf', name: 'Später', grow: 520, muscle: 450, leash: { target: 0, x: 300 * M, z: 256 * M, r: 30 * M } });
    expect(wolf.hp).toBe(maxHp(wolf));
    const tied = build(['creature((300, 256), god=rival_god("a", "ash", None), stay=("stone", 5))']);
    expect([...tied.all('creature')].at(-1).leash).toEqual({ target: 0, x: 296 * M, z: 256 * M, r: 5 * M });
    expect(bad(['creature((300, 256), god=4)'])).toBe('noGod');
    expect(bad(['creature((300, 256), name="A")'])).toBe('argMissing');
  });
  it('flag() knows what the player brings along', () => {
    const lines = ['if flag("friend") and not flag("petal"):', '    rock((230, 230), 1, name="yes")'], n = (o) => [...build(lines, o).all('rock')].length;
    expect([n({}), n({ from: { flags: { friend: 1 } } }), n({ from: { flags: { friend: 1, petal: 1 } } })]).toEqual([0, 1, 0]);
    expect(n({ from: { flags: {} } })).toBe(0);
    expect(bad(['flag("a", god=3)'])).toBe('noGod');
  });
});

describe('volcano() and atmosphere()', () => {
  it('describe the mountain in whole millimetres', () => {
    const l = land('', { world: `${WORLD}volcano("hill", vents=["stone"], lanes={"east": [(1.5, 2), "stone"]})\natmosphere(ash=0.15, vents=[("stone", 0.1)])\n` });
    expect(l.volcano).toEqual({ x: 256000, z: 300000, vents: [{ x: 296000, z: 256000 }], lanes: { east: [[1500, 2000], [296000, 256000]] } });
    expect(l.atmosphere).toEqual({ ash: 0.15, vents: [{ x: 296000, z: 256000, power: 0.1 }] });
    expect(land('', { world: `${WORLD}volcano("hill", dry=True)\n` }).volcano).toMatchObject({ vents: [], lanes: {}, dry: 1 });
    expect(land('').volcano).toBe(undefined);
    expect(mistake(() => land('', { world: `${WORLD}volcano("hill", lanes=[1])\n` })).params).toEqual({ what: 'dictNeeded', name: 'lanes', type: 'list' });
  });
});
