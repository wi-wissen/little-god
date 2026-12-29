// Land 5 as docs/kampagne/heimkehr/v2/drehbuch.md tells it: the five side quests in every way and left alone, the easel, the lantern in the fog, Kio's errand, both animals, the portrait.
import { describe, expect, it } from 'vitest';
import { M } from '../../src/sim/fixed.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { creatureOf } from '../../src/sim/systems/creature.js';
import { trifleKey, resultOf } from '../../src/sim/systems/goals.js';
import { tagged } from '../../src/sim/systems/goals/world.js';
import { named } from '../../src/sim/systems/people.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { empty, places } from './campaign.js';

const MIN = 600;
/** @param {any} [from] what somebody brings along */
function begin(from) {
  const sim = new Sim({ land: 'blossom', seed: 1, options: { story: 1, ...(from ? { from } : {}) } }), said = [];
  const run = (n) => { for (let i = 0; i < n; i++) { sim.step(); for (const e of sim.events) if (e.type === 'say') said.push(e.line); } };
  const send = (type, data = {}) => { const c = { type, god: 0, ...data }; expect(sim.check(c), type).toBe(null); sim.command(c); };
  const take = (e) => { send('grab', { target: e.id }); run(10); };
  const put = (x, z) => { send('release', { x: x * M, y: 0, z: z * M, vx: 0, vy: 0, vz: 0 }); run(30); };
  run(30); said.length = 0;
  return { sim, said, run, send, take, put, found: () => sim.gods[0].flags?.[trifleKey('blossom', 'k1')] ?? 0, tower: () => sim.gods[0].flags?.[trifleKey('blossom', 'k2')] ?? 0 };
}
const off = (e, p) => Math.hypot(e.x - p.x, e.z - p.z) / M;

describe('a picture for a father at sea', () => {
  it('the easel on the free spot: the painter follows, the oak stays, the children come', () => {
    const { sim, said, run, take, put, found } = begin(), easel = relicOf(sim, 'easel'), P = places(sim), painter = named(sim, 'painter');
    run(200); expect(painter.act).toBe('paint'); expect(off(painter, P.Ppainter)).toBeLessThan(1.6); expect(found()).toBe(0);
    take(easel); put(204, 366); run(100); expect(found()).toBe(0); expect(off(painter, easel)).toBeLessThan(3.2); expect(painter.act).toBe('paint');
    take(easel); put(208, 358); expect(found()).toBe(1); expect(said).toContain('l5.k1.g'); expect(said).not.toContain('l5.k1.b');
    run(150); expect(off(painter, P.Pview)).toBeLessThan(4); expect(off(named(sim, 'seeker'), P.Pview)).toBeLessThan(5);
    const model = tagged(sim, 'model'); take(model); put(230, 380); expect(said.filter((l) => l.startsWith('l5.k1.'))).toEqual(['l5.k1.g']); expect(found()).toBe(1);
  });
  it('the oak carried off is the other way; lifted or moved a little it is none at all', () => {
    const { sim, said, take, put, run, found } = begin(), oak = tagged(sim, 'model');
    take(oak); run(100); expect(found()).toBe(0); put(202, 351); expect(found()).toBe(0); run(300); expect(found()).toBe(0);
    take(oak); put(204, 353); take(relicOf(sim, 'easel')); put(208, 358); expect(found(), 'the oak is not in its place').toBe(0);
    take(oak); put(215, 364); expect(found()).toBe(2); expect(said).toContain('l5.k1.b');
    run(400); expect([...sim.all('tree')].filter((t) => sim.sys.goals.tags[t.id] === 'model')).toHaveLength(1);
  });
  it('the oak thrown into the sea or used up counts as taken away, and no second one grows', () => {
    const { sim, take, run, send, found } = begin(); take(tagged(sim, 'model')); send('release', { x: 170 * M, y: 9 * M, z: 462 * M, vx: 0, vy: 0, vz: 900 }); run(200);
    expect(found()).toBe(2); run(400); expect(tagged(sim, 'model')?.uprooted ?? 1).toBe(1);
  });
  it('whoever looks there hears the girl first, whoever acts at once does not hear her later', () => {
    let o = begin(); o.send('watch', { x: 206 * M, z: 362 * M }); o.run(40); expect(o.said).toEqual(['l5.sketch']);
    o = begin(); o.take(relicOf(o.sim, 'easel')); o.put(208, 358); o.send('watch', { x: 206 * M, z: 362 * M }); o.run(50); expect(o.said).toEqual(['l5.k1.g']);
  });
  it('goes on the same after loading while they walk', () => {
    const { sim, take, put } = begin(); take(relicOf(sim, 'easel')); put(208, 358); const other = loadGame(JSON.parse(JSON.stringify(saveGame(sim)))); for (let i = 0; i < 300; i++) { sim.step(); other.step(); } expect(other.hash()).toBe(sim.hash());
  });
});

describe('boats in the fog', () => {
  const boats = (sim) => [1, 2, 3].map((i) => relicOf(sim, `fisher${i}`));
  it('wait outside, and no hand moves them', () => {
    const { sim, run } = begin(), P = places(sim); run(600);
    boats(sim).forEach((b, i) => { expect(off(b, P[`Pwait${i + 1}`])).toBe(0); expect(sim.check({ type: 'grab', god: 0, target: b.id })).toBe('err.hand.target'); });
    expect(off(named(sim, 'cousin'), boats(sim)[0])).toBeLessThan(2); for (const n of ['Pwait1', 'Pwait2', 'Pwait3', 'Pgap', 'Pland1', 'Pland2', 'Pland3', 'Pout1', 'Pout2', 'Pout3']) expect(sim.terrain.isWater(P[n].x, P[n].z), n).toBe(true);
  });
  it('come in behind each other as soon as six stones carry the light', () => {
    const { sim, said, run, take, put, tower } = begin(), P = places(sim);
    take(relicOf(sim, 'stone5')); put(66, 238); expect(tower()).toBe(0); take(relicOf(sim, 'stone6')); put(66, 238); expect(tower()).toBe(1); expect(said).toEqual(['l5.k2.g']);
    run(100); const copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim)))); run(400); for (let i = 0; i < 400; i++) copy.step(); expect(copy.hash()).toBe(sim.hash());
    boats(sim).forEach((b, i) => expect(off(b, P[`Pland${i + 1}`])).toBe(0)); expect(off(named(sim, 'cousin'), P.Pland1)).toBeLessThan(2);
  });
  it('turn away when the tower falls', () => {
    const { sim, said, run, take, tower } = begin(), P = places(sim); take(relicOf(sim, 'stone2')); run(60); expect(tower()).toBe(2); expect(said).toEqual(['l5.k2.b']); run(300);
    boats(sim).forEach((b, i) => expect(off(b, P[`Pout${i + 1}`])).toBe(0));
  });
});

describe('the side quests', () => {
  /** That minute with only these quests open */
  function at(minute, id, from) {
    const o = begin(from), { sim } = o, leap = minute * MIN - sim.tick - 10, { rows } = sim.sys.goals; for (const p of sim.all('person')) if (p.named) p.born += leap; sim.tick += leap;
    for (const k in rows) if (/^q\d$/.test(k) && k !== id) rows[k].s = 3;
    o.run(20); o.said.length = 0; return { ...o, P: places(sim), row: (k) => rows[k].s, align: () => sim.gods[0].alignment, until: (ok, max = 3000) => { for (let i = 0; i < max && !ok(); i += 10) o.run(10); return ok(); } };
  }
  const relic = (o, k) => relicOf(o.sim, k), who = (o, k) => named(o.sim, k), town = (sim, n) => [...sim.all('town')].find((t) => t.name === n);

  it('the signpost turns with every touch, and the tour turns with it; only wet feet decide', () => {
    const o = at(8, 'q1'), a = relic(o, 'arrow'), before = o.align(); expect(off(a, o.P.Pfork)).toBe(0);
    o.take(a); o.put(388, 190); expect([a.stage, off(a, o.P.Pfork)]).toEqual([1, 0]); o.run(60); expect(off(who(o, 'tour1'), o.P.Ptour1)).toBeGreaterThan(5);
    o.take(a); o.put(388, 190); o.run(250); expect([a.stage, o.row('q1'), o.align()]).toEqual([0, 1, before]); expect(off(who(o, 'tour1'), o.P.Ptour1)).toBeLessThan(2);
    o.take(a); o.put(380, 184); expect(o.until(() => o.row('q1') === 2)).toBe(true); expect([o.row('q1.b'), o.said.at(-1)]).toEqual([2, 'l5.q1.b']); expect(o.align()).toBeLessThan(before);
    expect(o.sim.check({ type: 'grab', god: 0, target: a.id })).toBe('err.hand.target'); o.run(1300); expect(who(o, 'tour1')).toBe(null);
  });
  it('trees close the gap: the tour goes along the quay, and nobody can send it back', () => {
    const o = at(8, 'q1'), { Pback: B } = o.P; for (let i = 0; i < 8; i++) o.sim.add({ kind: 'tree', species: 'oak', x: B.x + (i * 2 - 7) * M, z: B.z, rot: 0, size: 500 });
    o.run(10); expect([o.row('q1.g'), o.said.at(-1)]).toEqual([2, 'l5.q1.g']); expect(o.until(() => !who(o, 'tour1') || off(who(o, 'tour1'), o.P.Pquay) < 6)).toBe(true); expect(relic(o, 'arrow').stage ?? 0).toBe(0);
  });
  it('the creature sent to the stage dances by itself; one that only strolls past does not count, nor a dance of its own at home', () => {
    const o = at(16, 'q2'), c = creatureOf(o.sim, 0); c.needs.food = 1000; expect(who(o, 'dancer').act).toBe('sit'); o.sim.move(c, o.P.Pstage.x - 30 * M, o.P.Pstage.z); o.send('creatureGo', { x: o.P.Pstage.x, z: o.P.Pstage.z });
    expect(o.until(() => o.row('q2') === 2)).toBe(true); expect(o.said).toContain('l5.q2.g');
    const p = at(16, 'q2'); p.sim.emit('creatureDeed', { id: creatureOf(p.sim, 0).id, god: 0, deed: 'dance', told: 0, x: p.P.town.x, z: p.P.town.z }); p.run(5); expect(p.row('q2')).toBe(1);
  });
  it('ordered to dance at home it takes the audience along, and the principal sits down beside her dancer', () => {
    const o = at(16, 'q2'), c = creatureOf(o.sim, 0), b = [...o.sim.all('building')].find((x) => x.type === 'centre' && x.town === town(o.sim, 'home').id), was = [...o.sim.all('building')].find((x) => x.type === 'altar' && x.town === b.town).place ?? 0;
    c.needs.food = 1000; o.sim.move(c, b.x + 14 * M, b.z + 12 * M); o.send('creatureUse', { target: b.id, deed: 'dance' }); expect(o.until(() => o.row('q2') === 2)).toBe(true);
    expect(o.said).toContain('l5.q2.b'); expect([...o.sim.all('building')].find((x) => x.type === 'altar' && x.town === b.town).place - was).toBe(600);
    expect(o.until(() => who(o, 'principal').anim === 'sit')).toBe(true); expect(off(who(o, 'principal'), o.P.Pbench)).toBeLessThan(2);
  });
  it('the mirror decides nothing, the first boat does', () => {
    const o = at(26, 'q3'), m = relic(o, 'mirror'), boat = relic(o, 'trade1'); for (const n of ['Preef', 'Pgap1', 'Pgap2', 'Pharbour', 'Psouth1', 'Psouth2', 'Pwestshore']) expect(o.sim.terrain.isWater(o.P[n].x, o.P[n].z), n).toBe(true);
    o.take(m); o.put(418, 261); expect([o.row('q3'), o.said.length]).toEqual([1, 0]); expect(o.until(() => o.row('q3') === 2)).toBe(true); expect(off(boat, o.P.Pharbour)).toBeLessThan(1); expect([o.row('q3.g'), o.sim.gods[0].flags.petal, o.sim.gods[0].flags.diverted]).toEqual([2, 1, undefined]);
  });
  it('beside the own altar it brings the boat, and later ones with a load', () => {
    const o = at(26, 'q3'), a = [...o.sim.all('building')].find((x) => x.type === 'altar' && x.town === town(o.sim, 'home').id); o.take(relic(o, 'mirror')); o.put(a.x / M, a.z / M + 8);
    expect(o.until(() => o.row('q3') === 2)).toBe(true); expect(off(relic(o, 'trade1'), o.P.Pwestshore)).toBeLessThan(1); expect([o.row('q3.b'), o.sim.gods[0].flags.diverted, o.sim.gods[0].flags.petal]).toEqual([2, 1, undefined]); expect(o.until(() => o.row('cargo') === 2)).toBe(true);
  });
  it('the draw: he waits while the hand has a drum; his own on the table instead of the other one wins', () => {
    const o = at(19, 'q5'), before = o.align(); o.send('watch', { x: o.P.Pdraw.x, z: o.P.Pdraw.z }); o.run(20); expect(o.said).toEqual(['l5.tickets']);
    o.take(relic(o, 'lots1')); o.run(600); expect(off(who(o, 'trader'), o.P.Ppray)).toBeLessThan(2); o.put(428, 292); o.take(relic(o, 'lots2')); o.put(440, 277);
    expect(o.until(() => o.row('q5') !== 1)).toBe(true); expect([o.row('q5'), o.row('q5.b')]).toEqual([2, 2]); expect(o.align()).toBeLessThan(before); expect(o.until(() => off(who(o, 'trader'), o.P.Pstall) < 2)).toBe(true);
    // Only when everybody leaves the harbour master looks at the other lots
    expect(o.said).not.toContain('l5.draw1'); empty(o.sim, 'silk'); o.run(20); const out = o.said.filter((l) => /draw|out/.test(l)); expect(out.slice(0, 2)).toEqual(['l5.draw1', 'l5.draw2']); expect(out[2]).toMatch(/^l5\.out\.n1$/);
  });
  it.each([['nobody touches them', () => {}], ['both stand on the table', (o) => { o.take(relic(o, 'lots2')); o.put(441.5, 278.5); }], ['the right one is only gone', (o) => { o.take(relic(o, 'lots1')); o.put(420, 295); }]])('an honest draw when %s: no reward, no blame, no word of it later', (_, run) => {
    const o = at(19, 'q5'), before = o.align(), rich = o.sim.gods[0].tribute; run(o); expect(o.until(() => o.row('q5') !== 1)).toBe(true); expect([o.row('q5'), o.row('drawn'), o.align(), o.sim.gods[0].tribute]).toEqual([3, 2, before, rich]);
    empty(o.sim, 'silk'); o.run(20); expect(o.said.filter((l) => /draw/.test(l))).toEqual([]);
  });
  it('the meadow can only be saved', () => { const o = at(32, 'q4'); expect(o.sim.sys.goals.rows['q4.b']).toBe(undefined); o.run(2000); expect(o.row('q4')).toBe(1); });
  it('left alone all of them stay without a verdict', () => { const o = at(8, 'q1'), before = o.align(); o.run(1500); expect([o.row('q1'), o.align()]).toEqual([1, before]); });
  it('goes on the same after loading in the middle of it', () => {
    const o = at(8, 'q1'); o.take(relic(o, 'arrow')); o.put(388, 190); o.run(60); const other = loadGame(JSON.parse(JSON.stringify(saveGame(o.sim)))); for (let i = 0; i < 400; i++) { o.sim.step(); other.step(); } expect(other.hash()).toBe(o.sim.hash());
  });
  it.each([[500, 'g'], [0, 'n'], [-500, 'n']])('handed over in peace at %i the farewell is %s, taken by force always the deal about the boats', (n, side) => {
    const o = begin(); o.sim.gods[0].alignment = n; empty(o.sim, 'silk'); o.run(20); expect(o.said.find((l) => /out/.test(l))).toBe(`l5.out.${side}1`);
    const p = begin(); p.sim.gods[0].alignment = n; town(p.sim, 'silk').god = 0; p.run(20); expect(p.said.find((l) => /out/.test(l))).toBe('l5.out.b1');
  });
});

describe('at the edge of the contest', () => {
  it('nobody but the player decides about the backs: left alone the quest stays open', () => { const { said, run, sim } = begin(); run(16 * MIN); expect(said).toContain('l5.q1.ask'); expect(said.filter((l) => /^l5\.q1\.[gb]$/.test(l))).toEqual([]); expect(sim.sys.goals.rows.q1.s).toBe(1); });
  it('Kio comes to the stand for the bread once, and goes back to his ladder', () => {
    const { sim, said, run } = begin(), P = places(sim), kio = named(sim, 'kio'), { rows } = sim.sys.goals;
    for (const k in rows) if (/^q\d/.test(k)) rows[k].s = 3;
    // Figures of the story do not age while the game runs, so they must not in a leap either
    const leap = 30 * MIN - sim.tick; for (const p of sim.all('person')) if (p.named) p.born += leap;
    sim.tick += leap; let at = 0; for (let i = 0; i < 600 && !at; i++) { run(10); if (said.includes('l5.joke2')) at = sim.tick; }
    expect(at).toBeGreaterThan(0); expect(said.slice(said.indexOf('l5.joke2'))[1]).toBe('l5.bread'); expect(off(kio, P.Pstand)).toBeLessThan(6);
    run(4500); expect(off(kio, P.Pladder)).toBeLessThan(9); expect(said.filter((l) => l === 'l5.bread')).toHaveLength(1);
  });
  it('both animals sit down together, and an order gets the own one up again', () => {
    const { sim, said, run, send } = begin(), a = creatureOf(sim, 0), b = creatureOf(sim, 1); sim.tick = 12 * MIN; run(20); expect(said).toContain('l5.e2');
    for (let i = 0; i < 60 && !said.includes('l5.joke1'); i++) { sim.move(a, b.x + 6 * M, b.z); run(10); }
    expect(said).toContain('l5.joke1'); expect([a.anim, b.anim]).toEqual(['sit', 'sit']);
    send('creatureGo', { x: a.x - 20 * M, z: a.z }); run(30); expect(a.act).toBe('go');
  });
  it('the portrait is talked about once: in minute 45, or before the farewell', () => {
    const talk = ['l5.e5', 'l5.portrait', 'l5.portrait2', 'l5.portrait3']; let o = begin(); o.sim.tick = 45 * MIN - 10; o.run(30); expect(o.said.filter((l) => talk.includes(l))).toEqual(talk); empty(o.sim, 'silk'); o.run(20); expect(resultOf(o.sim)).toBe('won'); expect(o.said.filter((l) => talk.includes(l))).toEqual(talk);
    o = begin(); empty(o.sim, 'silk'); o.run(20); expect(o.said.slice(0, 4)).toEqual(talk); expect(o.said[4]).toMatch(/^l5\.out\.[gbn]1$/);
  });
});
