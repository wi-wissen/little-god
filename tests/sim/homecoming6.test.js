// Land 6 as docs/kampagne/heimkehr/v2/drehbuch.md tells it: the ferry, the wave, the two plans, Bo in every way, thanks for Moonpier, the well, the lanterns, the way home.
import { describe, expect, it } from 'vitest';
import { M } from '../../src/sim/fixed.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { creatureOf } from '../../src/sim/systems/creature.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { tagged } from '../../src/sim/systems/goals/world.js';
import { named } from '../../src/sim/systems/people.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { empty, places, townOf } from './campaign.js';

const MIN = 600, KIDS = ['ferry1', 'ferry2', 'ferry3', 'ferry4'], NAMES = ['mirror', 'moon', 'reed', 'mist', 'fly'];
function begin(flags) {
  const sim = new Sim({ land: 'lake', seed: 1, options: { story: 1, ...(flags ? { from: { land: 'blossom', flags } } : {}) } }), said = [];
  const run = (n) => { for (let i = 0; i < n; i++) { sim.step(); for (const e of sim.events) if (e.type === 'say') said.push(e.line); } };
  const send = (type, data = {}) => { const c = { type, god: 0, ...data }; expect(sim.check(c), type).toBe(null); sim.command(c); };
  const take = (e) => { send('grab', { target: e.id }); run(10); }, put = (x, z) => { send('release', { x: x * M, y: 0, z: z * M, vx: 0, vy: 0, vz: 0 }); run(30); };
  /** Straight to a minute; figures of the story do not age while the game runs, so they must not in a leap either */
  const leap = (minute) => { const n = minute * MIN - 10 - sim.tick; for (const p of sim.all('person')) if (p.named) p.born += n; sim.tick += n; };
  /** Only one quest counts */
  const only = (key) => { const { rows } = sim.sys.goals; for (const k in rows) if (/^q\d/.test(k) && k.split('.')[0] !== key) rows[k].s = 3; };
  run(30); said.length = 0;
  return { sim, said, run, send, take, put, leap, only, rows: sim.sys.goals.rows, story: () => said.filter((l) => l.startsWith('l6.')) };
}
const off = (e, p) => Math.hypot(e.x - p.x, e.z - p.z) / M;
const copy = (sim) => loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
/** Until q3 is asked: nobody is about to attack */
function adrift() {
  const o = begin(); o.only('q3'); o.leap(24); o.run(700);
  // The first landing is over
  for (let i = 0; i < 900 && o.rows.q3.s !== 1; i++) { for (const q of [...o.sim.all('platoon')]) if (q.god === 2) { for (const p of [...o.sim.all('person')]) if (p.platoon === q.id) o.sim.remove(p); } o.run(10); }
  expect(o.rows.q3.s).toBe(1); return o;
}

describe('only one crossing', () => {
  it('Nuri and the children stand in the north, the parents in the south, the ferry is not for the hand', () => {
    const { sim, run } = begin(), P = places(sim); run(300);
    for (const k of ['nuri', ...KIDS]) expect(off(named(sim, k), P.Pferry2), k).toBeLessThan(12); for (const k of ['parent1', 'parent2', 'parent3']) expect(off(named(sim, k), P.Pferry1), k).toBeLessThan(8);
    expect(sim.check({ type: 'grab', god: 0, target: relicOf(sim, 'boat').id })).toBe('err.hand.target');
    for (const n in P) if (/^P(boat|drift|west)\d$/.test(n)) expect(sim.terrain.heightAt(P[n].x, P[n].z), n).toBeLessThan(-900);
  });
  it('first the sails, then the wave, then the empty boat in the south and the request', () => {
    const o = adrift(), { sim } = o, l = o.story(); expect(l.indexOf('l6.e2')).toBeLessThan(l.indexOf('l6.wave')); expect(l.indexOf('l6.wave')).toBeLessThan(l.indexOf('l6.q3.ask'));
    expect(off(relicOf(sim, 'boat'), places(sim).Pboat1)).toBe(0); expect(sim.sys.goals.swell).toBeGreaterThan(24 * MIN - 20); expect(sim.check({ type: 'grab', god: 0, target: relicOf(sim, 'boat').id })).toBe(null);
  });
  it('taken to Nuri: all get in, cross along the western shore and meet their parents; the same after loading', () => {
    const o = adrift(), { sim } = o, P = places(sim), boat = relicOf(sim, 'boat'); o.take(boat); o.put(256, 166); expect(o.story().at(-1)).toBe('l6.cover'); expect(o.rows.q3.s).toBe(1);
    let west = 999; const seat = () => KIDS.every((k) => off(named(sim, k), boat) < 2.2) && off(named(sim, 'nuri'), boat) < 2.2;
    o.run(300); expect(o.story().at(-1)).toBe('l6.q3.g'); expect(seat()).toBe(true); const other = copy(sim); for (let i = 0; i < 200; i++) { sim.step(); other.step(); } expect(other.hash()).toBe(sim.hash());
    for (let i = 0; i < 150 && boat.sail; i++) { o.run(10); west = Math.min(west, boat.x / M); if (boat.sail) { expect(seat()).toBe(true); expect(sim.terrain.isWater(boat.x, boat.z)).toBe(true); } }
    o.run(40); expect(west).toBeLessThan(206); expect(off(boat, P.Pboat1)).toBe(0); for (const k of ['nuri', ...KIDS]) { expect(off(named(sim, k), P.Pferry1), k).toBeLessThan(9); expect(named(sim, k).y, k).toBe(undefined); }
  });
  it('carried anywhere else it is no answer: nobody can keep the ferry', () => {
    const o = adrift(), { sim } = o, altar = [...sim.all('building')].find((b) => b.type === 'altar' && sim.get(b.town)?.god === 0), before = sim.gods[0].alignment; o.take(relicOf(sim, 'boat')); o.put(altar.x / M + 7, altar.z / M); o.run(300);
    expect([o.rows.q3.s, o.rows['q3.b'], sim.gods[0].alignment]).toEqual([1, undefined, before]); o.take(relicOf(sim, 'boat')); o.put(256, 166); o.run(200); expect(o.rows.q3.s).toBe(2);
  });
  it('left alone the boat waits, and nobody pretends anything', () => { const o = adrift(); o.run(3000); expect(o.story().filter((l) => /q3\.[gb]/.test(l))).toEqual([]); expect(o.rows.q3.s).toBe(1); });
});

describe('when all five are won', () => {
  const win = (o) => { o.said.length = 0; for (const n of NAMES) empty(o.sim, n); o.run(20); expect(resultOf(o.sim)).toBe('won'); return o.story().filter((l) => l !== 'l6.e4'); }, home = (o) => KIDS.every((k) => off(named(o.sim, k), places(o.sim).Pferry1) < 9);
  it('before the first landing one sees sails and wave, and Mira brings the children on foot', () => {
    const o = begin(), l = win(o); expect(o.sim.sys.goals.sails).toBeGreaterThan(0); expect(o.sim.sys.goals.swell).toBeGreaterThan(0); expect(l.slice(0, 2)).toEqual(['l6.path1', 'l6.path2']); expect(l[2]).toMatch(/^l6\.out\.[gbn]1$/); expect(home(o)).toBe(true); expect(o.rows['q3.g'].s).not.toBe(2);
  });
  it('a crossing that has begun ends in the south, without a second reunion', () => { const o = adrift(); o.take(relicOf(o.sim, 'boat')); o.put(256, 166); o.run(200); expect(o.rows.aboard.s).toBe(2); expect(win(o)[0]).toMatch(/^l6\.out/); expect(home(o)).toBe(true); expect(off(relicOf(o.sim, 'boat'), places(o.sim).Pboat1)).toBe(0); });
  it('whoever is at home already is not brought once more', () => { const o = adrift(); o.take(relicOf(o.sim, 'boat')); o.put(256, 166); for (let i = 0; i < 200 && o.rows.reunion.s !== 2; i++) o.run(10); expect(win(o)[0]).toMatch(/^l6\.out/); });
  it('the twelve who were sold are led off before anybody leaves, once', () => {
    const o = begin(); o.only('q2'); o.leap(18); o.run(60); o.take(relicOf(o.sim, 'names')); o.put(331, 396); o.run(40); expect(o.rows.flown.s).toBe(2); expect(o.story()).not.toContain('l6.q2.b'); expect(win(o)[0]).toBe('l6.q2.b'); expect(named(o.sim, 'bo')).toBe(null);
  });
});

it('the two plans: one goes to the altar, the other one is gone, and neither is good or evil', () => {
  for (const [mine, other, wonder, line] of [['plan_a', 'plan_b', 'siren', 'g'], ['plan_b', 'plan_a', 'earthquake', 'b']]) {
    const o = begin(), { sim } = o, altar = [...sim.all('building')].find((b) => b.type === 'altar' && sim.get(b.town)?.god === 0); o.leap(4); o.run(20); const before = sim.gods[0].alignment; o.take(relicOf(sim, mine)); o.put(altar.x / M, altar.z / M + 8);
    expect([sim.gods[0].alignment, relicOf(sim, other), sim.gods[0].unlocked.includes(wonder)]).toEqual([before, null, true]); expect(o.story()).toContain(`l6.q1.${line}`); expect(sim.gods[0].flags?.heed ?? 0).toBe(0);
  }
});

describe('Captain Bo', () => {
  const bo = () => { const o = begin(); o.only('q2'); o.leap(18); o.run(60); expect(tagged(o.sim, 'bo').people).toHaveLength(11); const { alignment: a, tribute: t } = o.sim.gods[0]; o.same = () => [o.sim.gods[0].alignment - a, o.sim.gods[0].tribute - t]; o.id = tagged(o.sim, 'bo').id; return o; };
  const give = (o) => { o.take(relicOf(o.sim, 'names')); o.put(331, 396); };
  const ways = (o) => o.story().filter((l) => /q2\.[gb]/.test(l));
  it('sent away or forgotten they cross the fields: no reward, no blame', () => {
    const o = bo(); expect(o.story()).toContain('l6.reward'); o.send('decline', { target: o.id }); o.run(500); expect([ways(o), o.same(), named(o.sim, 'bo'), o.rows.q2.s]).toEqual([[], [0, 0], null, 3]);
    const p = bo(); p.run(3 * MIN + 500); expect([ways(p), p.same(), named(p.sim, 'bo'), p.rows.q2.s]).toEqual([[], [0, 0], null, 3]); expect(relicOf(p.sim, 'names')).toBe(null);
  });
  it('sold as soon as the falcon has the list in the air: paid at once, led away at the end, and nobody can take them in any more', () => {
    const o = bo(); give(o); expect(o.rows['q2.b'].s).toBe(1); o.run(10); expect([o.rows['q2.b'].s, o.same()[1]]).toEqual([2, 40000]); expect(o.same()[0]).toBeLessThan(0); expect(ways(o)).toEqual([]);
    expect(o.sim.check({ type: 'accept', god: 0, target: o.id })).toBe('err.group.gone'); expect(o.sim.check({ type: 'grab', god: 0, target: o.sim.gods[0].id })).not.toBe(null); const paid = o.same();
    o.run(3 * MIN); expect(ways(o)).toEqual(['l6.q2.b']); o.run(600); expect([ways(o), o.same(), named(o.sim, 'bo'), named(o.sim, 'patrol1')]).toEqual([['l6.q2.b'], paid, null, null]);
  });
  it('the list can be taken away again until the bird flies', () => { const o = bo(); o.take(relicOf(o.sim, 'names')); o.send('release', { x: 331 * M, y: 0, z: 396 * M, vx: 0, vy: 0, vz: 0 }); o.run(12); o.take(relicOf(o.sim, 'names')); o.put(316, 408); o.run(100); expect(o.rows.flown.s).toBe(1); o.send('accept', { target: o.id }); o.run(5); expect(ways(o)).toEqual(['l6.q2.g']); });
  it('without a town of hers the falcon leaves with nothing, and only the good way and none are left', () => {
    const o = begin(); o.only('q2'); o.leap(18); o.run(60); expect(o.story()).toContain('l6.reward'); empty(o.sim, 'mirror'); empty(o.sim, 'moon'); o.run(20); expect(o.rows.empty.s).toBe(2); give(o); o.run(60); expect([o.rows.flown.s, o.rows['q2.b'].s]).toEqual([3, 1]);
  });
  it('taken in they march in the evening, and the creature stops a step later', () => {
    const o = bo(), { sim } = o; o.send('accept', { target: o.id }); o.run(30); const town = townOf(sim, 'home'), c = creatureOf(sim, 0); expect(o.story()).toContain('l6.q2.g'); expect(o.story()).not.toContain('l6.joke2'); let marched = 0;
    for (let i = 0; i < 700 && !o.said.includes('l6.joke2'); i++) { if (!o.rows.muster.s || o.rows.muster.s === 1) sim.move(c, town.x + 12 * M, town.z + 12 * M); o.run(10); if (o.rows.parade.s === 2) marched++; }
    expect(o.story()).toContain('l6.joke2'); expect(marched).toBeGreaterThan(5); expect(o.rows.halt.at).toBeLessThan(o.rows.joke2.at);
  });
  it('goes on the same after loading while they are being led away', () => { const o = bo(); give(o); o.run(3 * MIN); const other = copy(o.sim); for (let i = 0; i < 300; i++) { o.sim.step(); other.step(); } expect(other.hash()).toBe(o.sim.hash()); });
});

describe('Moonpier defended', () => {
  /** The attack is over, with help */
  const after = (flags, mine) => { const o = begin(flags), moon = townOf(o.sim, 'moon'); if (mine) { moon.god = 0; o.run(2); } o.said.length = 0; Object.assign(o.rows[mine ? 'repelled2' : 'repelled'], { s: 2, at: o.sim.tick }); o.run(60); return o; };
  it.each([[{ petal: 1 }, 'aid'], [{ diverted: 1 }, 'diverted'], [undefined, 'escort']])('with %o she speaks about the town, then about the mirror: %s, once', (flags, line) => {
    const o = after(flags, false); expect(o.story().filter((l) => !/e4/.test(l))).toEqual(['l6.e5', `l6.${line}`]); expect(named(o.sim, 'guard1').job).toBe('soldier'); expect([...o.sim.all('platoon')].some((q) => q.god === 1 && q.to?.[1] > 400 * M)).toBe(true);
    const p = after(flags, true); expect(p.story().filter((l) => !/e4/.test(l))).toEqual(['l6.defended', `l6.${line}`]); expect(named(p.sim, 'guard4')).not.toBe(null);
    Object.assign(p.rows.repelled, { s: 2, at: p.sim.tick }); p.run(60); expect(p.story()).not.toContain('l6.e5');
  });
});

it('the well can only be helped (the rain: land6.test.js), and nobody is blamed who does nothing', () => {
  const o = begin(); o.only('q4'); o.leap(34); o.run(60); expect([o.rows.q4.s, o.rows['q4.b']]).toEqual([1, undefined]); const before = o.sim.gods[0].alignment; o.run(1500); expect([o.rows.q4.s, o.sim.gods[0].alignment]).toEqual([1, before]);
});

describe('two lights', () => {
  it('whoever looks there hears why he waits; in the light his wife stands on the other shore', () => {
    const o = begin(), { sim } = o; expect(named(sim, 'waitwife')).toBe(null); o.send('watch', { x: 290 * M, z: 198 * M }); o.run(40); expect(o.story()).toEqual(['l6.light']);
    o.take(relicOf(sim, 'lantern')); o.put(315, 194); expect(o.story()).toEqual(['l6.light', 'l6.k2.g']); expect(named(sim, 'waitwife').act).toBe('wave');
  });
  it('without a look before there is only the end of it', () => { const o = begin(); o.take(relicOf(o.sim, 'lantern2')); o.put(300, 180); o.send('watch', { x: 290 * M, z: 198 * M }); o.run(40); expect(o.story()).toEqual(['l6.k2.b']); });
});
