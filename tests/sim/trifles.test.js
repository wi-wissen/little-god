// Small hidden things: nobody announces them, one touch settles them, they pay once, nothing depends on them.
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { triflesOf } from '../../src/game/hud.js';
import { DICTS } from '../../src/i18n/index.js';
import { TRIFLES, isHidden } from '../../src/sim/data/trifles.js';
import { LANDS } from '../../src/sim/lands/index.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { carryOver, questsOf, trifleKey, wayWon } from '../../src/sim/systems/goals.js';
import { rowsOf } from '../../src/sim/systems/goals/rows.js';
import { tagged } from '../../src/sim/systems/goals/world.js';
import { crowned } from '../../src/sim/systems/trifles.js';
import { named } from '../../src/sim/systems/people.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { allowed } from '../../src/sim/systems/creature/deeds.js';
import { serves } from '../../src/sim/work/places.js';

const begin = (land) => { const sim = new Sim({ land, seed: 1, options: { story: 1 } }), seen = []; const go = (n, ...cmds) => { for (const [type, data] of cmds) { const c = { type, god: 0, ...data }; expect(sim.check(c), type).toBe(null); sim.command(c); } for (let i = 0; i < n; i++) { sim.step(); seen.push(...sim.events.filter((e) => e.type === 'trifle' || e.type === 'questNew' || (e.type === 'say' && /\.k\d/.test(e.line ?? '')))); } }; go(30); return { sim, seen, go, found: () => seen.filter((e) => e.type === 'trifle').map((e) => e.way), said: () => seen.filter((e) => e.type === 'say').map((e) => e.line) }; };
const grab = (e) => ['grab', { target: e.id }], put = (x, z) => ['release', { x: x * 1000, y: 0, z: z * 1000, vx: 0, vy: 0, vz: 0 }];
const flagOf = (sim, id) => sim.gods[0].flags?.[trifleKey(sim.land, id)];

describe('every trifle of the book', () => {
  for (const [land, id] of TRIFLES.list) it(`${land} ${id} has two ways with a line each, pays little and is in no quest book`, () => {
    const def = LANDS[land], { by } = rowsOf(def.table, `l${def.no}`), row = by[id];
    expect(row.kind).toBe('trifle'); expect(row.ways.map((w) => w.id).sort()).toEqual([`${id}.b`, `${id}.g`]);
    for (const w of row.ways) {
      const pay = w.acts.filter((a) => a.name === 'silver').reduce((n, a) => n + Number(a.args[0]), 0), lean = w.acts.find((a) => a.name === 'align');
      expect(pay).toBeGreaterThanOrEqual(1000); expect(pay).toBeLessThanOrEqual(3000); expect(Math.abs(Number(lean.args[0]))).toBe(1); expect(Number(lean.args[0]) > 0).toBe(w.id.endsWith('.g'));
      for (const l of ['de', 'en']) expect(DICTS[l][`l${def.no}.${w.id}`], w.id).toBeTruthy();
    }
    const { sim, seen } = begin(land); expect(questsOf(sim).some((q) => q.id === id)).toBe(false); expect(seen.filter((e) => /^k\d/.test(e.id ?? '') || e.type === 'say')).toEqual([]);
  });
});

describe('hide and seek at the beach', () => {
  it('lifting the bush finds the child: all of them run off, it pays once and comes along into the next land', () => {
    const { sim, go, found, said } = begin('beach'), before = sim.gods[0].tribute, bush = relicOf(sim, 'bush');
    expect(named(sim, 'hider').act).toBe('hide'); go(15, grab(bush));
    expect(found()).toEqual(['g']); expect(said()).toEqual(['l1.k1.g']); expect(sim.gods[0].tribute - before).toBe(1000); expect(flagOf(sim, 'k1')).toBe(1);
    expect(['hider', 'hider2', 'seeker'].map((k) => named(sim, k).extra.act)).toEqual(['romp', 'romp', 'romp']);
    go(20, put(212, 350)); go(700); expect(named(sim, 'hider').act).toBe('sit'); go(15, grab(bush)); expect(found()).toEqual(['g']);
    expect(carryOver(sim).flags[trifleKey('beach', 'k1')]).toBe(1);
  });
  it('the child that seeks is carried away and goes on seeking there; only near by nothing has happened', () => {
    const { sim, go, found } = begin('beach'), p = named(sim, 'seeker');
    go(10, grab(p)); go(30, put(218, 340)); expect(found()).toEqual([]); expect(p.extra.act).toBe('seek');
    go(10, grab(p)); go(30, put(300, 345)); expect(found()).toEqual(['b']); expect(flagOf(sim, 'k1')).toBe(2);
    const from = [p.x, p.z]; go(200); expect(p.town).toBe(0); expect([p.x, p.z]).not.toEqual(from); expect(Math.hypot(p.x - 300000, p.z - 345000)).toBeLessThan(12000);
    go(15, grab(relicOf(sim, 'bush'))); expect(found()).toEqual(['b']); expect(named(sim, 'hider').extra.act).toBe('romp');
  });
  it('the children belong to nobody: no inhabitants, no hunger, no sleep, and a saved game goes on the same way', () => {
    const { sim, go } = begin('beach'), kids = ['seeker', 'hider', 'hider2'].map((k) => named(sim, k)); go(4800);
    for (const p of kids) { expect(p.town).toBe(0); expect(p.needs.food).toBe(800); expect(p.door).toBe(undefined); }
    const other = loadGame(saveGame(sim)); for (let i = 0; i < 300; i++) { sim.step(); other.step(); } expect(other.hash()).toBe(sim.hash());
  });
});

describe('the sheep on the roof', () => {
  it('stays up there, and is found when it stands on the ground again', () => {
    const { sim, go, found, said } = begin('highfjell'), ewe = tagged(sim, 'ewe'), y = ewe.y; go(600); expect([ewe.x, ewe.y, ewe.z]).toEqual([256000, y, 345000]); expect(y - sim.terrain.heightAt(ewe.x, ewe.z)).toBe(2950);
    go(10, grab(ewe)); go(20, put(257, 345)); expect(ewe.y).toBe(y); expect(found()).toEqual([]);
    go(10, grab(ewe)); go(30, put(270, 352)); expect(ewe.y).toBe(undefined); expect(found()).toEqual(['g']); expect(said()).toEqual(['l4.k1.g']);
  });
  it('a second one beside it is the other way', () => {
    const { sim, go, found } = begin('highfjell'), other = tagged(sim, 'ewe2'); go(10, grab(other)); go(30, put(256, 346)); expect(other.y).toBeGreaterThan(sim.terrain.heightAt(other.x, other.z) + 2000); expect(found()).toEqual(['b']);
  });
  it('whoever loses it finds the next one up there', () => {
    const { sim, go, found } = begin('highfjell'); sim.remove(tagged(sim, 'ewe')); go(500); expect(tagged(sim, 'ewe').y).toBeGreaterThan(0); expect(found()).toEqual([]);
  });
});

// The bottle of land 1 belongs to the way home now: tests/sim/beachStory.test.js

describe('a shirt in a tree', () => {
  const high = (sim, e) => e.y - sim.terrain.heightAt(e.x, e.z);
  it('hangs there until the tree is pulled, then its owner is warm', () => { const { sim, go, found } = begin('cove'), shirt = relicOf(sim, 'shirt'); go(300); expect(high(sim, shirt)).toBeGreaterThan(2000); expect(found()).toEqual([]); go(40, grab(tagged(sim, 'shirttree'))); expect(found()).toEqual(['g']); expect(relicOf(sim, 'shirt')).toBe(null); expect(named(sim, 'shiverer').extra.act).toBe('romp'); });
  it('taken down by the hand counts as well, and at the pole it is a flag', () => {
    let o = begin('cove'); o.go(10, grab(relicOf(o.sim, 'shirt'))); o.go(20, put(168, 268)); expect(o.found()).toEqual(['g']);
    o = begin('cove'); o.go(10, grab(relicOf(o.sim, 'shirt'))); o.go(20, put(178, 268)); expect(o.found()).toEqual(['b']); expect(high(o.sim, relicOf(o.sim, 'shirt'))).toBeGreaterThan(4000);
  });
});

it('a rock in the brook makes the fish jump, on the bucket it ends the fishing', () => {
  const rockAt = (sim) => [...sim.near(197000, 383000, 4000, 'rock')][0];
  let o = begin('cove'); o.go(10, grab(rockAt(o.sim))); o.go(40, ['release', { x: 209000, y: 3000, z: 389000, vx: 0, vy: 0, vz: 0 }]); expect(o.found()).toEqual(['g']);
  o = begin('cove'); o.go(10, grab(rockAt(o.sim))); o.go(20, put(205, 387)); expect(o.found()).toEqual(['b']);
});

it('the sleeping guard: at the fire, or on the wrong side of the wall', () => {
  let o = begin('fjell'), p = named(o.sim, 'dozer'); expect(p.act).toBe('doze'); o.go(400); expect([p.x, p.z]).toEqual([399000, 167000]);
  o.go(10, grab(p)); o.go(20, put(396, 161)); expect(o.found()).toEqual(['g']); expect(p.act).toBe('sit');
  o = begin('fjell'); p = named(o.sim, 'dozer'); o.go(10, grab(p)); o.go(20, put(392, 200)); expect(o.found()).toEqual(['b']); expect(p.act).toBe('doze');
});

describe('the head of the snowman', () => {
  it('carried down it sits on the body, let go it rolls there, grows and stops before the children', () => {
    let { sim, go, found, said } = begin('fjell'), ball = relicOf(sim, 'snowball'); go(300); expect([ball.x, ball.z]).toEqual([221000, 171000]);
    go(10, grab(ball)); go(30, put(209, 191)); expect(found()).toEqual(['g']); expect(said()).toEqual(['l3.k2.g']); expect([ball.x, ball.z]).toEqual([211000, 194000]); expect(ball.y - sim.terrain.heightAt(ball.x, ball.z)).toBe(1220);
    ({ sim, go, found, said } = begin('fjell')); ball = relicOf(sim, 'snowball'); go(10, grab(ball)); go(12, put(220, 172)); expect(ball.roll).toBeTruthy(); expect(found()).toEqual([]);
    const saved = loadGame(saveGame(sim)); for (let i = 0; i < 40; i++) { sim.step(); saved.step(); } expect(saved.hash()).toBe(sim.hash());
    go(150); expect(ball.stage).toBe(3); expect(found()).toEqual(['b']); expect(ball.roll).toBe(undefined);
    for (const k of ['roller', 'roller2']) expect(sim.get(named(sim, k).id)).toBeTruthy();
  });
  it('taken out of its way it stays where it is put; on level ground it does not roll', () => {
    const { sim, go, found } = begin('fjell'), ball = relicOf(sim, 'snowball'); go(10, grab(ball)); go(30, put(220, 172)); go(10, grab(ball)); expect(ball.roll).toBe(undefined);
    go(60, put(196, 214)); expect([ball.x, ball.z]).toEqual([196000, 214000]); expect(found()).toEqual([]);
  });
});

describe('a tree between two neighbours', () => {
  const other = (sim) => [...sim.near(214000, 398000, 14000, 'tree')].find((t) => !t.named);
  it('a second one beside it ends the quarrel; the same one put back does not', () => {
    const { sim, go, found, said } = begin('highfjell'), t = tagged(sim, 'quarreltree'); expect(named(sim, 'left').act).toBe('quarrel');
    go(10, grab(t)); go(30, put(178, 428)); expect(found()).toEqual([]); go(10, grab(other(sim))); go(30, put(173, 426)); expect(found()).toEqual(['g']); expect(said()).toEqual(['l4.k2.g']); expect(named(sim, 'left').act).toBe('sit');
  });
  it('carried away it ends the quarrel at once, and both run after it', () => {
    const { sim, go, found } = begin('highfjell'), both = ['left', 'right'].map((k) => named(sim, k)); go(10, grab(tagged(sim, 'quarreltree'))); expect(both.map((p) => p.act)).toEqual(['scold', 'scold']); go(30, put(200, 420)); expect(found()).toEqual(['b']);
    const far = () => Math.min(...both.map((p) => Math.hypot(p.x - 200000, p.z - 420000))), from = far(); go(100); expect(far()).toBeLessThan(from - 8000);
  });
});

// The painter and his easel: tests/sim/homecoming5.test.js

describe('half a tower of flat stones', () => {
  const stone = (sim, i) => relicOf(sim, `stone${i}`), high = (sim, i) => { const e = stone(sim, i); return e.y === undefined ? -1 : e.y - sim.terrain.heightAt(66000, 238000); };
  it('the last two on top, and it is done', () => {
    const { sim, go, found } = begin('blossom'); go(300); expect([1, 2, 3, 4, 5].map((i) => high(sim, i))).toEqual([0, 420, 840, 1260, -1]);
    go(10, grab(stone(sim, 6))); go(20, put(67, 239)); expect(high(sim, 6)).toBe(1680); expect(found()).toEqual([]); go(10, grab(stone(sim, 5))); go(20, put(65, 238)); expect(found()).toEqual(['g']);
  });
  it('the top one may be taken and laid back, the bottom one brings all of them down', () => {
    const { sim, go, found, said } = begin('blossom'); go(10, grab(stone(sim, 4))); expect(found()).toEqual([]); go(20, put(66, 239)); expect(high(sim, 4)).toBe(1260);
    go(80, grab(stone(sim, 1))); expect(found()).toEqual(['b']); expect(said()).toEqual(['l5.k2.b']); expect([2, 3, 4].map((i) => high(sim, i))).toEqual([-1, -1, -1]);
  });
});

it('picked up again in land 5 the letter is safe, and it is read once in Lindra', () => {
  const start = (land, flags) => new Sim({ land, seed: 1, options: { story: 1, from: { land: 'highfjell', flags } } }), five = start('blossom', { bottle: 1 }); five.run(20);
  five.command({ type: 'grab', god: 0, target: relicOf(five, 'bottle').id }); five.run(20); expect(five.gods[0].flags.letterSafe).toBe(1); five.run(100); expect(relicOf(five, 'bottle')).toBe(null);
  const read = (flags) => { const sim = start('lindra', flags), said = []; for (let i = 0; i < 760; i++) { sim.step(); said.push(...sim.events.filter((e) => e.type === 'say').map((e) => e.line)); } return [said.filter((l) => l.startsWith('l8.letter')), sim.gods[0].flags?.letterRead ?? 0]; };
  expect(read({ letterSafe: 1 })).toEqual([['l8.letter', 'l8.letter2', 'l8.letter3'], 1]); expect(read({ bottle: 1 })).toEqual([[], 0]);
});
it('the bottle that was thrown back in land 1 comes ashore in land 5', () => {
  const run = (flags) => { const sim = new Sim({ land: 'blossom', seed: 1, options: { story: 1, from: { land: 'highfjell', flags } } }), said = []; for (let i = 0; i < 40; i++) sim.step(); const b = relicOf(sim, 'bottle'); if (b) { sim.command({ type: 'grab', god: 0, target: b.id }); for (let i = 0; i < 30; i++) { sim.step(); said.push(...sim.events.filter((e) => e.type === 'say').map((e) => e.line)); } } return [!!b, said.includes('l5.bottle')]; };
  expect(run({ bottle: 1 })).toEqual([true, true]); expect(run({})[0]).toBe(false); expect(run({ bottle: 1, letterSafe: 1 })[0]).toBe(false);
});

describe('five hens at a pond', () => {
  const hen = (sim, i) => relicOf(sim, `hen${i}`);
  it('the fifth is carried across, or one of the four goes as well', () => {
    let { sim, go, found, said } = begin('lake'); go(200); expect(found()).toEqual([]); go(10, grab(hen(sim, 5))); go(20, put(172, 234)); expect(found()).toEqual(['g']); expect(said()).toEqual(['l6.k1.g']);
    ({ sim, go, found, said } = begin('lake')); go(10, grab(hen(sim, 2))); expect(found()).toEqual([]); go(20, put(197, 199)); expect(found()).toEqual(['b']);
  });
});

describe('two lanterns', () => {
  const at = (sim, k) => { const e = relicOf(sim, k); return e.y === undefined ? 0 : e.y - sim.terrain.heightAt(e.x, e.z); };
  it('hung up it burns, and somebody waves', () => {
    const { sim, go, found } = begin('lake'), e = relicOf(sim, 'lantern'); expect(at(sim, 'lantern2')).toBe(1720); expect(relicOf(sim, 'lantern2').stage).toBe(1); expect(e.stage ?? 0).toBe(0);
    go(10, grab(e)); go(20, put(316, 195)); expect(found()).toEqual(['g']); expect(e.stage).toBe(1); expect(at(sim, 'lantern')).toBe(1720); expect(named(sim, 'waiter').act).toBe('wave');
  });
  it('the other one taken away both shores are dark; put back it burns again', () => {
    const { sim, go, found } = begin('lake'), e = relicOf(sim, 'lantern2'); go(10, grab(e)); go(20, put(285, 192)); expect(at(sim, 'lantern2')).toBe(1720); expect(found()).toEqual([]);
    go(10, grab(e)); go(20, put(300, 180)); expect(found()).toEqual(['b']); expect(e.stage).toBe(0);
  });
});

it('a soldier with a cat: a fish for it, or a place on the tent of the general', () => {
  let o = begin('black'), cat = relicOf(o.sim, 'cat'); expect(named(o.sim, 'catman').job).toBe('soldier'); o.go(10, grab(relicOf(o.sim, 'fish'))); o.go(20, put(210, 480)); expect(o.found()).toEqual(['g']);
  o = begin('black'); cat = relicOf(o.sim, 'cat'); o.go(10, grab(cat)); o.go(20, put(221, 477)); expect(o.found()).toEqual(['b']); expect(cat.y - o.sim.terrain.heightAt(cat.x, cat.z)).toBe(2920);
});

describe('a kettle beside the lava', () => {
  it('held over it for two seconds it boils', () => { const { sim, go, found } = begin('black'), e = relicOf(sim, 'kettle'); go(10, grab(e)); go(10, ['hand', { x: 54000, z: 304000 }]); expect(found()).toEqual([]); go(15); expect(found()).toEqual(['g']); expect(e.stage).toBe(1); });
  it('dropped it is gone', () => { const { sim, go, found, said } = begin('black'); go(10, grab(relicOf(sim, 'kettle'))); go(20, put(54, 304)); expect(found()).toEqual(['b']); expect(said()).toEqual(['l7.k2.b']); expect(relicOf(sim, 'kettle')).toBe(null); });
});

describe('an old swing', () => {
  it('hangs still until somebody touches it; let go near by it swings, and the children come', () => {
    const { sim, go, found } = begin('lindra'), e = relicOf(sim, 'swing'), home = [e.x, e.y, e.z]; go(300); expect(found()).toEqual([]); expect(e.push).toBe(undefined);
    go(10, grab(e)); go(15, put(322, 464)); expect(found()).toEqual(['g']); expect([e.x, e.y, e.z]).toEqual(home); expect(e.stage).toBe(0); expect(named(sim, 'swinger').extra.act).toBe('romp');
  });
  it('thrown it goes right round and hangs there again', () => {
    const { sim, go, found } = begin('lindra'), e = relicOf(sim, 'swing'), home = [e.x, e.y, e.z]; go(10, grab(e)); go(20, ['release', { x: 322500, y: 9000, z: 463000, vx: 900, vy: 400, vz: 0 }]);
    expect(found()).toEqual(['b']); expect([e.x, e.y, e.z]).toEqual(home); expect(e.stage).toBe(1);
  });
});

describe('a boat with two legs', () => {
  it('goes round in circles with him under it', () => {
    const { sim, go, found } = begin('lindra'), e = relicOf(sim, 'skiff'), p = named(sim, 'skipper'), way = new Set(); for (let i = 0; i < 20; i++) { go(30); expect(Math.hypot(e.x - p.x, e.z - p.z)).toBeLessThan(400); way.add(`${Math.round(p.x / 3000)},${Math.round(p.z / 3000)}`); } expect(way.size).toBeGreaterThan(6); expect(found()).toEqual([]);
    const other = loadGame(saveGame(sim)); for (let i = 0; i < 100; i++) { sim.step(); other.step(); } expect(other.hash()).toBe(sim.hash());
  });
  it('lifted off and set down he sees again; laid back on him he walks on', () => {
    let { sim, go, found } = begin('lindra'), e = relicOf(sim, 'skiff'), p = named(sim, 'skipper'); go(10, grab(e)); go(20, put(196, 372)); expect(found()).toEqual(['g']); expect(e.stage).toBe(1); expect(p.act).toBe('sit');
    ({ sim, go, found } = begin('lindra')); e = relicOf(sim, 'skiff'); p = named(sim, 'skipper'); go(10, grab(e)); expect(e.on).toBe(undefined); go(16, ['release', { x: p.x, y: 0, z: p.z, vx: 0, vy: 0, vz: 0 }]); expect(found()).toEqual(['b']); expect(e.on).toBe(p.id);
  });
});

it('the book shows nothing before the first find, then all of them in their order; with the last one the creature gets its crown', () => {
  const { sim, go } = begin('beach'), god = sim.gods[0]; expect(triflesOf(god)).toEqual([]); go(15, grab(relicOf(sim, 'bush')));
  const page = triflesOf(god); expect(page).toHaveLength(16); expect(page[0]).toEqual({ land: 'beach', id: 'k1', way: 1, line: 'l1.k1.g' }); expect(page.slice(1).every((t) => !t.way && !t.line)).toBe(true); expect(crowned(god)).toBe(false);
  TRIFLES.list.forEach(([land, id], i) => { god.flags[trifleKey(land, id)] = 1 + (i % 2); }); expect(crowned(god)).toBe(true); for (const t of triflesOf(god)) expect(DICTS.de[t.line], t.line).toBeTruthy();
  for (const [land, id] of TRIFLES.list) for (const kind of ['avif', 'webp']) expect(existsSync(`public/ui/trifles/${land}-${id}.${kind}`), `${land}-${id}.${kind}`).toBe(true);
});

it.each([...new Set(TRIFLES.list.map(([land]) => land))])('%s goes on exactly as it would without its hidden things', (land) => {
  const run = (bare) => {
    const sim = new Sim({ land, seed: 3, options: { story: 1 } }); if (bare) { const { def } = sim; Object.defineProperty(sim, 'def', { value: Object.create(def, { table: { value: def.table.filter((r) => !/^k\d/.test(r.id)) } }) }); }
    for (let i = 0; i < 1500; i++) sim.step();
    return { sim, all: [...sim.entities.values()].filter((e) => e.id < TRIFLES.firstId).map((e) => [e.id, e.kind, e.x, e.z, e.act ?? ''].join()), rng: sim.rng.getState(), next: sim.nextId };
  };
  const a = run(false), b = run(true); expect([...a.sim.entities.keys()].some((id) => id >= TRIFLES.firstId)).toBe(true); 
  // The families at the ferry of land 6 and those on the beach of land 7 are the same kind of extras, but they belong to the story
  expect([...b.sim.entities.values()].filter((e) => e.id >= TRIFLES.firstId && !/^((ferry|parent|kid)\d|stumbler|sooty|sentry)$/.test(e.named))).toEqual([]);
  expect(a.all).toEqual(b.all); expect([a.rng, a.next]).toEqual([b.rng, b.next]);
});

it('nobody but the hand takes notice: no worker, no creature, no house next to it', () => {
  let { sim, go, found } = begin('cove'); go(5); const rock = [...sim.all('rock')].find(isHidden), tree = [...sim.all('tree')].find(isHidden), size = tree.size, [town] = [...sim.all('town')].filter((t) => t.god === 0), [beast] = sim.all('creature');
  for (const [e, job] of [[rock, 'miner'], [tree, 'forester']]) { expect(serves(town, job, { ...e, id: 5, size: 900, named: undefined }), job).toBe(true); expect(serves(town, job, { ...e, size: 900, named: undefined }), job).toBe(false); }
  expect(allowed(sim, beast, { ...rock, x: beast.x, z: beast.z })).toBe(false); expect(allowed(sim, beast, { ...rock, id: 5, x: beast.x, z: beast.z })).toBe(true); go(1200); expect(tree.size).toBe(size);
  ({ sim, go, found } = begin('lindra')); go(20); const e = relicOf(sim, 'swing'), { y } = e; sim.terrain.heights.forEach((h, i, all) => { all[i] = h + 40; }); go(20);
  expect(e.y).toBeGreaterThan(y); expect(found()).toEqual([]);
});

it('trifles do not decide how a land was won', () => {
  const { sim, go } = begin('beach'); go(15, grab(relicOf(sim, 'bush'))); expect(wayWon(sim)).toBe('n');
});
