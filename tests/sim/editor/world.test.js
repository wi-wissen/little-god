// Worlds of the editor: documents, the script made of them, starting points.
import { describe, expect, it } from 'vitest';
import { LANDS, LAND_ORDER } from '../../../src/sim/lands/index.js';
import { Sim } from '../../../src/sim/sim.js';
import { questsOf, resultOf } from '../../../src/sim/systems/goals.js';
import { loadGame, saveGame } from '../../../src/sim/serialize.js';
import { GRID, generate } from '../../../src/sim/terrain.js';
import { change, homeOf, place } from '../../../src/sim/editor/edit.js';
import { Stroke } from '../../../src/sim/editor/ground.js';
import { landOfWorld, paths, registerWorld } from '../../../src/sim/editor/land.js';
import { pack, unpack } from '../../../src/sim/editor/pack.js';
import { SIZES, buildingsIn } from '../../../src/sim/editor/plans.js';
import { worldScript } from '../../../src/sim/editor/script.js';
import { STARTS, startWorld } from '../../../src/sim/editor/starts.js';
import { PAINT, PEOPLES, STYLES, WorldError, emptyWorld, gridsOf, hashOf, readWorld, writeWorld } from '../../../src/sim/editor/world.js';
import { M, simOf } from './helper.js';

const json = ({ world, grids }) => JSON.parse(JSON.stringify(writeWorld(world, grids)));
const again = (state) => readWorld(json(state));
/** A little of everything */
function rich() {
  const { world: w, grids } = startWorld('island'), s = new Stroke(grids);
  s.raise({ x: 180 * M, z: 200 * M, r: 30 * M, amount: 14 * M }); s.river({ points: [[200 * M, 330 * M], [260 * M, 420 * M]], r: 6 * M });
  s.paint({ points: [[256 * M, 270 * M], [330 * M, 270 * M]], r: 1500, value: 2 }); s.paint({ points: [[250 * M, 300 * M], [250 * M, 330 * M]], r: 1500, value: 1 });
  s.end();
  let world = w;
  for (const t of [{ kind: 'town', x: 330 * M, z: 256 * M, size: 'small', people: 'seidin' }, { kind: 'town', god: 1, x: 150 * M, z: 290 * M, rot: 700, mind: 'cunning', people: 'ash' }, { kind: 'tree', x: 300 * M, z: 300 * M, species: 'pine' }, { kind: 'rock', x: 310 * M, z: 310 * M },
    { kind: 'herd', x: 300 * M, z: 180 * M, species: 'deer', n: 4 }, { kind: 'relic', x: 270 * M, z: 300 * M }, { kind: 'place', x: 200 * M, z: 180 * M }, { kind: 'prop', x: 256 * M, z: 470 * M, rot: 300 }]) world = place(world, t).world;
  return { world: { ...world, name: 'Test "world"\nimport os', weather: [{ kind: 'rain', strength: 600, seconds: 120 }, { kind: 'clear', strength: 100, seconds: 300 }] }, grids };
}

describe('packed grids', () => {
  it('come back as they were', () => {
    const base = new Int32Array(500).fill(-12000), grid = base.slice();
    for (let k = 40; k < 300; k++) grid[k] += (k * k * 37) % 9001 - 4000;
    const text = pack(grid, base);
    expect(unpack(text, 500)).toEqual(grid.map((v, k) => v - base[k]));
    expect(pack(base, base)).toBe('');
    expect(pack(new Uint8Array(50).fill(2, 10, 20))).toHaveLength(8);
  });
  it('damaged texts are refused, never read beyond the grid', () => {
    for (const text of ['A', '%%%%', 'AAAA', 'AP//', '////', 'Ag'.repeat(400)]) { const v = unpack(text, 100); expect(v === null || v.length === 100).toBe(true); }
    expect(unpack(pack(new Int32Array(200).map((_, k) => k)), 100)).toBeNull();
  });
});

describe('document', () => {
  it('same document, same land, same game', () => {
    const state = rich(), doc = json(state), copy = again(state);
    expect(json(copy)).toEqual(doc);
    expect(hashOf(json(copy))).toBe(hashOf(doc));
    const a = simOf(state), first = a.hash(), b = simOf(copy);
    expect(a.land).toBe(b.land);
    expect(b.hash()).toBe(first);
    a.run(150); b.run(150);
    expect(b.hash()).toBe(a.hash());
    const c = loadGame(saveGame(a));
    a.run(50); c.run(50);
    expect(c.hash()).toBe(a.hash());
  });
  it('the fingerprint follows everything that is played, not the name', () => {
    const doc = json(rich());
    expect(hashOf({ ...doc, name: 'x', about: 'y' })).toBe(hashOf(doc));
    for (const other of [{ seed: 9 }, { style: 'black' }, { snow: 9000 }, { weather: [] }, { ground: '' }, { paint: '' }, { things: doc.things.slice(1) }]) expect(hashOf({ ...doc, ...other })).not.toBe(hashOf(doc));
  });
  it('whole numbers only, all of them', () => {
    const sim = simOf(rich());
    sim.run(20);
    for (const e of sim.entities.values()) for (const k of ['x', 'z', 'rot', 'w', 'd', 'size', 'hp']) if (e[k] !== undefined) expect(Number.isSafeInteger(e[k]), `${e.kind}.${k} ${e[k]}`).toBe(true);
    expect([...sim.terrain.heights].every(Number.isSafeInteger)).toBe(true);
  });
  it('refuses what does not belong there', () => {
    const doc = json(rich()), refused = (patch, code = 'damaged') => { try { readWorld({ ...doc, ...patch }); } catch (e) { expect(e).toBeInstanceOf(WorldError); expect(e.code).toBe(code); return; } throw new Error(`accepted: ${JSON.stringify(patch).slice(0, 80)}`); };
    const thing = (patch) => ({ things: [{ ...doc.things[0], ...patch }] });
    refused({ v: 3 }, 'newer'); refused({ v: 0 }); refused({ things: null }); refused({ style: 'mars' }); refused({ seed: 1.5 }); refused({ ground: 'AAAA' }); refused({ name: 7 });
    refused(thing({ name: 'a"); import(' })); refused(thing({ x: NaN })); refused(thing({ kind: 'constructor' })); refused(thing({ n: 5000 })); refused(thing({ size: 'toString' }));
    refused({ things: [doc.things[0], doc.things[0]] }); refused({ shapes: [{ type: 'island', x: 0, z: 0, r: 0, h: 1 }] }); refused({ shapes: [{ type: '__proto__' }] }); refused({ weather: [{ kind: 'frogs', strength: 1, seconds: 100 }] });
    refused({ things: Array.from({ length: 31 }, (_, i) => ({ id: i + 1, kind: 'herd', x: 0, z: 0, species: 'deer', n: 1 })), next: 99 }, 'full');
    for (const v of [null, 7, 'x', [], {}]) expect(() => readWorld(v)).toThrow(WorldError);
    expect(readWorld({ ...doc, evil: 1 }).world).not.toHaveProperty('evil');
  });
});

describe('script', () => {
  it('is readable and says all there is', () => {
    const text = worldScript(rich().world);
    expect(text).toContain('land(style="meadow", seed=1)');
    expect(text.split('\n')[0]).toBe('# Test  world  import os');
    for (const part of ['place("place", 200, 180)', 'island((256, 256), r=170, h=4, fray=26, beach=56)', 'player()', 'rival_god("rival_1", "ash", "cunning", skill=1)', 'town("home", (256, 256), god=0', 'villagers("home", 24)', 'village=True', 'herd("deer", (300, 180), 4)', 'relic("table", (270, 300))', 'prop("boat", (256, 470), 26.37)']) expect(text).toContain(part);
  });
  it('builds what the world says', () => {
    const state = rich(), sim = simOf(state), town = (name) => [...sim.all('town')].find((t) => t.name === name), of = (t) => [...sim.all('building')].filter((b) => b.town === t.id);
    expect(sim.gods.map((g) => [g.people, g.rival?.mind])).toEqual([['lindra', undefined], ['ash', 'cunning']]);
    expect([town('home').god, town('alder').god, town('alder').village, town('alder').people]).toEqual([0, -1, 1, 'seidin']);
    const rival = state.world.things.find((t) => t.god === 1), theirs = of(town(rival.name)).map((b) => [b.type, b.x, b.z, b.rot, b.w, b.d]);
    expect(theirs.slice(1)).toEqual(buildingsIn(rival).map((b) => [b.type, rival.x + b.x, rival.z + b.z, b.rot, b.w, b.d]));
    expect([sim.count('tree'), sim.count('rock'), sim.count('relic'), sim.count('animal'), sim.count('creature'), sim.def.props.length]).toEqual([1, 1, 1, 4, 2, 1]);
    expect(sim.sys.nav.roads.length).toBeGreaterThan(4);
    sim.run(3);
    expect([sim.weather.kind, sim.weather.until - sim.weather.since]).toEqual(['rain', 1200]);
  });
  it('a game against rivals is judged as in free play', () => {
    expect(landOfWorld(...Object.values(rich())).free).toBe(1);
    expect(landOfWorld(...Object.values(startWorld('island'))).free).toBeUndefined();
  });
  it('only the last worlds stay known', () => {
    const state = startWorld('sea'), before = Object.keys(LANDS).length, ids = [];
    for (let seed = 1; seed < 9; seed++) ids.push(registerWorld({ ...state.world, seed }, state.grids));
    expect(Object.keys(LANDS).length).toBeLessThanOrEqual(before + 4);
    expect(LANDS[ids.at(-1)]).toBeTruthy();
  });
  it('painted ground → roads and footsteps', () => {
    const paint = new Uint8Array(PAINT * PAINT);
    paint.fill(2, PAINT * 3 + 4, PAINT * 3 + 9); paint[PAINT * 6 + 7] = 1;
    expect(paths(paint)).toEqual({ roads: [PAINT * 3 + 4, 5], trod: { [3 * 256 + 3]: 220 } });
  });
});

describe('starting points', () => {
  it('there is one for each of our lands', () => expect(STARTS).toEqual(expect.arrayContaining(LAND_ORDER)));
  it.each(STARTS)('%s can be built and runs', (from) => {
    const state = startWorld(from), sim = simOf(state);
    expect(json(again(state)), from).toEqual(json(state));
    if (from !== 'sea') expect(homeOf(state.world), from).toBeTruthy();
    if (LAND_ORDER.includes(from)) {
      // The script leads back to the very same ground
      const { terrain } = LANDS[from];
      expect(generate({ seed: sim.def.terrain.seed, shapes: sim.def.terrain.shapes }).heights, from).toEqual(generate({ ...terrain, seed: terrain.seed ?? 1 }).heights);
      expect(sim.def.look.style).toBe(LANDS[from].look.style);
      // … and everything stands there: towns, walls, armies, people with names, storeys
      const kinds = (s) => { const n = {}; for (const e of s.entities.values()) { const k = e.kind === 'building' ? `${e.type} ${e.storeys > 1 ? e.storeys : ''} ${e.town ? s.get(e.town)?.name : ''}` : e.kind === 'person' ? `person ${e.named ?? ''} ${e.sex * (e.named ? 1 : 0)}` : e.kind; n[k] = (n[k] ?? 0) + 1; } return n; }, ours = new Sim({ land: from, seed: 1, options: { story: 1 } }), theirs = simOf(state, { story: 1 });
      expect(kinds(theirs), from).toEqual(kinds(ours));
      expect(theirs.gods.map((g) => [g.name, g.people, g.unlocked]), from).toEqual(ours.gods.map((g) => [g.name, g.people, g.unlocked]));
      expect(theirs.count('tree'), from).toBeGreaterThan(100);
    }
    sim.run(5);
  });
  it('chance: every seed another island', () => {
    const a = startWorld('chance', { seed: 5 }), b = startWorld('chance', { seed: 6 }), c = startWorld('chance', { seed: 5 });
    expect(json(a)).toEqual(json(c));
    expect(json(a).shapes).not.toEqual(json(b).shapes);
    expect(a.world.things.filter((t) => t.kind === 'town' && t.god > 0)).toHaveLength(1);
  });
  it('every look, people and size of a town can be built', () => {
    const state = startWorld('sea');
    state.grids.heights.fill(5 * M);
    for (const [i, style] of STYLES.entries()) {
      const size = SIZES[i % 3], people = PEOPLES[i % PEOPLES.length], own = place({ ...state.world, style }, { kind: 'town', god: 0, x: 256 * M, z: 256 * M, size, people, rot: i * 500 }).world, sim = simOf({ world: place(own, { kind: 'town', x: 120 * M, z: 120 * M, size, people }).world, grids: state.grids });
      sim.run(3);
      expect(sim.count('town')).toBe(2);
    }
  });
  it('an empty world has its grid', () => { expect(gridsOf(emptyWorld()).heights).toHaveLength(GRID * GRID); expect(change(emptyWorld(), 3, { n: 1 }).things).toEqual([]); });
});

describe('several people in one world', () => {
  it('own towns per seat; without a lobby the computer leads the others', () => {
    let { world, grids } = startWorld('island');
    const id = world.next;
    world = change(place(world, { kind: 'town', god: 1, x: 150 * M, z: 290 * M, people: 'ash' }).world, id, { seat: 1 });
    const state = again({ world, grids }), land = registerWorld(state.world, state.grids);
    expect(LANDS[land].seats).toEqual([{ human: true, people: 'lindra' }, { human: true, people: 'ash', mind: 'warlike', skill: 1 }]);
    const alone = simOf(state);
    expect([alone.gods[1].seat, alone.gods[1].rival]).toEqual([undefined, { mind: 'warlike', skill: 1 }]);
    const both = (team) => new Sim({ land, seed: 1, options: { seats: [{ kind: 'human', colour: 2 }, { kind: 'human', colour: 4, team }] } }), sim = both();
    expect(sim.gods.map((g) => [g.seat, g.colour, g.people, !!g.rival])).toEqual([['human', 2, 'lindra', false], ['human', 4, 'ash', false]]);
    expect([...sim.all('creature')].map((c) => c.god)).toEqual([0, 1]);
    sim.run(100);
    expect([resultOf(sim, 0), resultOf(sim, 1)].some(Boolean)).toBe(false);
    const again2 = both(); again2.run(100);
    expect(again2.hash()).toBe(sim.hash());
  });
  it('its story is told to everybody: quests of their own, the same on both computers', () => {
    let { world, grids } = startWorld('island');
    const id = world.next, story = 'quest("q1", when=after(1), ask=line("mira", de="Na?", en="Well?"), good=way(mana() >= 1000, give_tribute(500), win(god="*")))';
    world = { ...change(place(world, { kind: 'town', god: 1, x: 150 * M, z: 290 * M, people: 'ash' }).world, id, { seat: 1 }), story };
    const state = again({ world, grids }), make = () => new Sim({ land: registerWorld(state.world, state.grids), seed: 1, options: { story: 1, seats: [{ kind: 'human' }, { kind: 'human' }] } }), a = make(), b = make();
    for (const s of [a, b]) s.run(20);
    expect([0, 1].map((g) => questsOf(a, g).map((q) => q.state))).toEqual([['active'], ['active']]);
    for (const s of [a, b]) { s.gods[1].mana = 5000; s.step(); }
    for (let i = 0; i < 9; i++) for (const s of [a, b]) s.step();
    expect([0, 1].map((g) => questsOf(a, g).map((q) => q.state))).toEqual([['active'], ['done']]);
    expect([resultOf(a, 0), resultOf(a, 1), a.hash()]).toEqual(['won', 'won', b.hash()]);
  });
});

it('a foreign document cannot make the ground cost minutes, nor bear the names of JavaScript', () => {
  const doc = JSON.parse(JSON.stringify(writeWorld(emptyWorld(), gridsOf(emptyWorld())))), refused = (patch) => { try { readWorld({ ...doc, ...patch }); } catch (e) { return e.code; } return ''; };
  const river = (n) => ({ type: 'river', points: Array.from({ length: n }, (_, k) => [k * 8 * M, 0]), r: 512 * M, depth: 1000 });
  expect(refused({ shapes: [river(60), river(60)] })).toBe('');
  expect(refused({ shapes: Array(200).fill(river(60)) })).toBe('damaged');
  for (const name of ['constructor', 'toString', 'valueOf']) expect(refused({ things: [{ id: 1, kind: 'place', x: 0, z: 0, name }], next: 2 })).toBe('damaged');
  expect(refused({ things: [{ id: 1, kind: 'place', x: 0, z: 0, name: 'well' }], next: 2 })).toBe('');
});

describe('places of the script', () => {
  it('those of our lands are told apart from the ones a player has set', async () => {
    const { ofScript, startWorld } = await import('../../../src/sim/editor/starts.js'), { place } = await import('../../../src/sim/editor/edit.js');
    const { world } = startWorld('beach'), put = place(world, { kind: 'place', x: 200000, z: 200000 }), own = put.world.things.at(-1);
    expect(world.things.filter((t) => t.kind === 'place').length).toBeGreaterThan(10);
    expect(world.things.filter((t) => t.kind === 'place' && !ofScript(world, t))).toEqual([]);
    expect([ofScript(put.world, own), ofScript(world, world.things.find((t) => t.kind === 'town'))]).toEqual([false, false]);
  });
});
