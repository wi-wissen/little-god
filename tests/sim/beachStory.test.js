// Land 1 as its script tells it (docs/kampagne/heimkehr/v2/drehbuch.md): early, late, and without anybody lifting a finger.
import { describe, expect, it } from 'vitest';
import { BEACH } from '../../src/sim/data/lands/beach.js';
import { PEOPLE } from '../../src/sim/data/people.js';
import { DAY, M, dist, rotate } from '../../src/sim/fixed.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { questsOf, resultOf } from '../../src/sim/systems/goals.js';
import { tagged } from '../../src/sim/systems/goals/world.js';
import { named } from '../../src/sim/systems/people.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { addPerson } from '../../src/sim/town.js';

function begin(options = {}) {
  const g = { sim: new Sim({ land: 'beach', seed: 1, options: { story: 1, ...options } }), said: /** @type {string[]} */ ([]), seen: /** @type {any[]} */ ([]) };
  g.do = (type, data = {}) => { const c = { type, god: 0, ...data }; expect(g.sim.check(c), type).toBe(null); g.sim.command(c); };
  g.go = (n) => { for (let i = 0; i < n; i++) { g.sim.step(); for (const e of g.sim.events) { g.seen.push(e); if (e.type === 'say') g.said.push(e.line); } } return g; };
  g.until = (f, most = 3000) => { for (let i = 0; i < most && !f(); i++) g.go(1); expect(f()).toBeTruthy(); return g; };
  g.lift = (e) => { g.do('grab', { target: e.id }); g.go(6); };
  g.over = (x, z, n = 5) => { g.do('hand', { x, z }); g.go(n); };
  g.put = (x, z) => { g.over(x, z); g.do('release', { x, y: 0, z, vx: 0, vy: 0, vz: 0 }); g.go(8); };
  g.throwInto = (x, z) => { g.over(x, z); g.do('release', { x, y: 6 * M, z, vx: 0, vy: 0, vz: 600 }); g.go(60); };
  g.row = (id) => g.sim.sys.goals.rows[id];
  /** As if it had been stroked long enough */
  g.praise = () => { g.row('t4').n[0] = 60; g.go(6); };
  g.is = (id) => g.row(id).s === 2;
  /** As if these steps had been done long ago */
  g.past = (...ids) => { for (const id of ids) if (!g.is(id)) Object.assign(g.row(id), { s: 2, at: g.sim.tick }); return g; };
  g.town = [...g.sim.all('town')][0];
  g.table = () => relicOf(g.sim, 'table');
  g.home = () => { const c = [...g.sim.all('building')].find((b) => b.type === 'centre'), o = rotate(0, c.d / 2 + M, c.rot); return [c.x + o.x, c.z + o.z]; };
  g.stack = (i) => [...g.sim.all('pile')].find((p) => p.named === `firewood${i}`);
  g.heard = (...lines) => { for (const line of lines) g.do('heard', { line }); g.go(6); };
  return g;
}
/** The table stands in the square */
const wonder = (o) => { const g = begin(o); g.go(20); g.lift(g.table()); g.put(g.town.x, g.town.z + 14 * M); g.until(() => g.is('t1'), 250); return g; };
/** Everybody knows that they are going home */
const called = (o) => { const g = wonder(o); g.past('t2', 't3', 't4', 't5'); const p = [...g.sim.all('person')].find((q) => !q.named && g.sim.tick - q.born > 25 * 1200), a = [...g.sim.all('building')].find((b) => b.type === 'altar'); g.lift(p); g.put(a.x, a.z + a.d / 2 + M); g.until(() => g.is('call'), 100); return g; };
const order = (g, ...lines) => { const at = lines.map((l) => g.said.indexOf(l)); expect(at.every((n) => n >= 0), `${lines} in ${g.said}`).toBe(true); expect(at).toEqual([...at].sort((a, b) => a - b)); };

describe('the first wonder', () => {
  it('Mira is alone with the table, the creature sleeps behind the dune until she has prayed', () => {
    const g = begin().go(60); g.do('skipSteps'); g.go(6); const { sim } = g, c = [...sim.all('creature')][0], t = g.table();
    expect(c.anim).toBe('sleep');
    expect([...sim.all('person')].filter((p) => dist(p.x, p.z, t.x, t.z) < 12 * M).map((p) => p.named)).toEqual(['mira']);
    expect(g.seen.some((e) => e.type === 'chime')).toBe(false);
    g.heard('l1.in1');
    expect(g.seen.filter((e) => e.type === 'chime')).toHaveLength(1);
    g.go(20); expect(c.act).not.toBe('sleep');
  });
  it('without a word from the picture it wakes up all the same, once', () => { const g = begin().go(20); g.do('skipSteps'); g.go(400); const c = [...g.sim.all('creature')][0]; expect(g.seen.filter((e) => e.type === 'chime')).toHaveLength(1); expect(c.act).not.toBe('sleep'); });
  it('lifted: Mira calls at once, and the creature follows her', () => {
    const g = begin().go(20); g.lift(g.table());
    expect(g.said.filter((l) => l === 'l1.lift')).toHaveLength(1); expect(g.seen.find((e) => e.line === 'l1.lift').now).toBe(1);
    const c = [...g.sim.all('creature')][0], m = named(g.sim, 'mira'); expect(c.leash).toMatchObject({ target: m.id, unseen: 1 }); // no blanket slides after her
    g.put(200 * M, 345 * M); expect(g.is('t1')).toBe(false); // set down in the wrong place: nothing yet
    g.lift(g.table()); g.over(g.town.x, g.town.z, 30); expect(g.is('t1')).toBe(false); g.over(252 * M, 350 * M); expect(g.is('t1')).toBe(false); // only carried past
    g.put(g.town.x, g.town.z + 14 * M); const set = g.sim.tick; g.until(() => g.is('t1'), 60); expect(g.sim.tick - set).toBeLessThan(60); // nobody waits longer than five seconds for the answer, even if Mira is still on her way to Oda
    expect(g.said.filter((l) => l === 'l1.lift')).toHaveLength(1); order(g, 'l1.lift', 'l1.t1.ok', 'l1.return1', 'l1.return3'); expect(g.said).not.toContain('l1.bench1');
    g.until(() => g.said.includes('l1.timber2'), 700); order(g, 'l1.return3', 'l1.bench1', 'l1.t2', 'l1.timber1', 'l1.bench2', 'l1.bench3', 'l1.timber2');
    g.until(() => dist(c.x, c.z, m.x, m.z) < 12 * M, 900);
  });
  it('the hint comes only while the table still stands in the sand', () => {
    const g = begin().go(20); g.lift(g.table()); g.go(500); expect(g.said).not.toContain('l1.t1.tip');
    const h = begin().go(20); h.do('skipSteps'); expect(h.go(460).said).toContain('l1.t1.tip');
  });
  it('dropped into the sea it comes back to where it was set down last', () => {
    const g = begin().go(20); g.lift(g.table()); g.put(215 * M, 345 * M); const at = [g.table().x, g.table().z];
    g.lift(g.table()); g.throwInto(254 * M, 440 * M); g.until(() => g.table().x === at[0] && g.table().z === at[1], 1200);
  });
  it('without anybody lifting a finger nothing goes on, not even after twenty minutes', () => {
    const g = begin().go(12000); expect(g.said.filter((l) => l.startsWith('l1.'))).toEqual(['l1.in2', 'l1.in3', 'l1.t01', 'l1.t01.tip']); expect(questsOf(g.sim).map((q) => q.id)).toEqual(['t01']);
    const h = begin().go(20); h.do('skipSteps'); h.go(12000); expect(h.said.filter((l) => l.startsWith('l1.') && !/^l1\.(in|t0)/.test(l))).toEqual(['l1.t1', 'l1.t1.tip']); expect(h.is('boat')).toBe(false); expect(questsOf(h.sim).filter((q) => !q.done).map((q) => q.id)).toEqual(['t1']);
  });
  it('at night Mira sleeps through, however long the table waits', () => {
    const g = begin().go(4400), m = named(g.sim, 'mira'), morning = DAY - ((m.id * 37) % PEOPLE.dayJitter); let woken = 0, was = ''; // everybody gets up at a time of their own
    while (g.sim.tick < morning - 10) { g.go(1); if (was === 'sleep' && m.act !== 'sleep') woken++; was = m.act; }
    expect([was, woken]).toEqual(['sleep', 0]);
  });
  it('beside the square does not count, and after a while somebody says so; the circle that is shown is the one that counts', () => {
    const g = begin().go(20); g.lift(g.table()); const { Psquare } = g.sim.def.places, r = questsOf(g.sim).find((q) => q.id === 't1').points.find((p) => p.id === 'square'); expect(r).toMatchObject({ x: Psquare.x, z: Psquare.z, to: 1, r: 9 * M });
    g.put(r.x, r.z + r.r + M); g.go(150); expect(g.is('t1')).toBe(false); expect(g.said).not.toContain('l1.astray'); g.go(100); expect(g.said.filter((l) => l === 'l1.astray')).toHaveLength(1); expect(g.is('t1')).toBe(false);
    g.lift(g.table()); g.put(r.x, r.z + r.r - 300); g.until(() => g.is('t1'), 60);
  });
});

describe('how to get about', () => {
  const steer = (g, more) => { g.do('steer', more); g.go(12); };
  it('pull, turn, closer: each is done by doing it, one after the other, and only then Mira prays', () => {
    const g = begin().go(20), open = () => questsOf(g.sim).filter((q) => !q.done).map((q) => q.id); expect([g.said, open()]).toEqual([['l1.in2', 'l1.in3', 'l1.t01'], ['t01']]);
    steer(g, { move: 14 }); expect(open()).toEqual(['t01']); steer(g, { move: 1 }); expect(open()).toEqual(['t02']); steer(g, { turn: 30 }); expect(open()).toEqual(['t03']); expect(g.said).not.toContain('l1.in1');
    steer(g, { zoom: 30 }); expect(open()).toEqual(['t1']); expect(g.said).toEqual(['l1.in2', 'l1.in3', 'l1.t01', 'l1.in4', 'l1.t02', 'l1.t03', 'l1.in1', 'l1.t1']);
  });
  it('what was done early is not asked for', () => { const g = begin().go(20); steer(g, { zoom: 90, turn: 90 }); steer(g, { move: 60 }); expect(g.said).not.toContain('l1.t02'); expect(g.said).not.toContain('l1.t03'); order(g, 'l1.t01', 'l1.in4', 'l1.in1', 'l1.t1'); });
  it('left out with one press, or by taking the table at once', () => {
    const g = begin().go(20); expect(questsOf(g.sim)[0].skip).toBe(true); g.do('skipSteps'); g.go(12); expect(g.said.slice(3)).toEqual(['l1.in4', 'l1.in1', 'l1.t1']);
    const h = begin().go(20); h.lift(h.table()); h.go(6); expect(h.said.slice(3, 6)).toEqual(['l1.lift', 'l1.t1', 'l1.in4']); h.go(600); expect(questsOf(h.sim).filter((q) => !q.done).map((q) => q.id)).toEqual(['t1']); expect(h.said).not.toContain('l1.in1');
  });
  it('afterwards nobody counts it any more', () => { const g = begin().go(20); g.do('skipSteps'); g.go(6); steer(g, { move: 50 }); expect(g.sim.sys.goals.steered).toBe(undefined); });
  it('nonsense is refused', () => { const { sim } = begin().go(5); for (const more of [{ move: -1 }, { turn: 0.5 }, { zoom: 1e9 }]) expect(sim.check({ type: 'steer', god: 0, ...more })).toBe('err.number'); });
  it('a game from before the lessons goes on without them', () => {
    const g = begin().go(20); g.do('skipSteps'); g.go(30); const save = JSON.parse(JSON.stringify(saveGame(g.sim))), rows = save.state?.sys?.goals?.rows ?? save.sys?.goals?.rows; expect(rows?.t1.s).toBe(1);
    for (const id of ['t01', 't02', 't03', 'soot', 'pray', 'asleep', 'misplaced', 'told', 'planks', 'harvest', 'hailed', 'doubts']) delete rows[id];
    const again = loadGame(save), said = []; for (let i = 0; i < 600; i++) { again.step(); for (const e of again.events) if (e.type === 'say') said.push(e.line); }
    expect(questsOf(again).filter((q) => !q.done).map((q) => q.id)).toEqual(['t1']); expect(said).toEqual(['l1.t1.tip']);
  });
});

describe('wood', () => {
  it('both stacks are enough, each is booked once and leaves its house cold for two minutes', () => {
    const g = wonder(), mood = g.town.stock.wood; g.lift(g.stack(1)); g.put(262 * M, 335 * M);
    expect(g.is('cold1')).toBe(false); expect(g.stack(1).amount).toBe(BEACH.firewood); // only moved
    g.go(600); expect(g.stack(1).amount).toBe(BEACH.firewood); // nobody carries it off
    g.lift(g.stack(1)); g.put(...g.home()); const b = tagged(g.sim, 'hearth1'), from = g.sim.tick;
    expect(g.stack(1)).toBe(undefined); expect(b.cold).toBeGreaterThan(from + BEACH.cold - 20); expect(tagged(g.sim, 'hearth2').cold).toBe(undefined);
    expect(g.sim.gods[0].alignment).toBe(-180); expect(g.said.filter((l) => l === 'l1.cold')).toHaveLength(1);
    g.go(300); const folk = [...g.sim.all('person')].filter((p) => p.home === b.id && !p.disciple), { Poven } = g.sim.def.places; expect(folk.some((p) => dist(p.x, p.z, Poven.x, Poven.z) < 12 * M)).toBe(true);
    g.lift(g.stack(2)); g.put(...g.home()); expect(g.is('t2')).toBe(true); expect(g.town.stock.wood).toBeGreaterThan(mood);
    expect(g.said.filter((l) => l === 'l1.cold')).toHaveLength(1); expect(g.sim.gods[0].alignment).toBe(-180); expect(g.is('honest')).toBe(false);
  });
  it('a household without a fire is worse off', () => {
    const [a, b] = [1, 0].map((cold) => { const g = begin().go(20), h = tagged(g.sim, 'hearth1'); if (cold) h.cold = 9999; g.go(200); const l = [...g.sim.all('person')].filter((p) => p.home === h.id); return l.reduce((n, p) => n + p.mood, 0) / l.length; });
    expect(a).toBeLessThan(b);
  });
  it('trees alone: no house grows cold, and that counts for him', () => {
    const g = wonder(), { town } = g, trees = [...g.sim.all('tree')].filter((t) => dist(t.x, t.z, town.x, town.z) < 60 * M).sort((a, b) => b.size - a.size);
    for (const t of trees) { if (g.is('t2')) break; g.lift(t); g.put(...g.home()); }
    expect(g.is('t2')).toBe(true); g.go(6); expect(g.is('honest')).toBe(true); expect(g.sim.gods[0].alignment).toBeGreaterThan(-10); expect(g.said).not.toContain('l1.cold');
  });
});

describe('the creature', () => {
  it('no clock begins the lesson: it waits for the villa, and that for the wood', () => {
    const g = wonder(); g.go(6000); expect(g.is('lesson')).toBe(false); expect(questsOf(g.sim).filter((q) => !q.done && q.kind === 'bronze').map((q) => q.id)).toEqual(['t2']);
    g.past('t3'); g.go(20); expect(g.is('lesson')).toBe(false); g.past('t2'); g.go(20); expect(g.is('lesson')).toBe(true);
  });
  it('sits down beside Mira; whoever looks hears about it, everybody else is led on', () => {
    const run = (looks) => { const g = wonder(); g.go(900); const at = named(g.sim, 'mira'); g.until(() => !at.path && !['play', 'eat'].includes(at.act), 1200); g.past('t2', 't3'); g.go(6); for (let i = 0; i < 60 && !g.said.includes('l1.t4'); i++) { const m = named(g.sim, 'mira'); g.do('watch', { x: looks ? m.x : 60 * M, z: looks ? m.z : 60 * M }); g.go(5); } return g; };
    const seen = run(true), not = run(false);
    order(seen, 'l1.sit', 'l1.t4'); expect(not.said).not.toContain('l1.sit'); expect(not.said).toContain('l1.t4');
  });
  it('at night Mira sleeps: straight on to the stroking', () => { const g = wonder(); g.go(4200 - g.sim.tick); g.past('t2', 't3'); g.go(20); expect(g.said).toContain('l1.t4'); expect(g.said).not.toContain('l1.sit'); });
  it('early strokes count, then only the praise; afterwards it is free', () => {
    const g = wonder(), c = [...g.sim.all('creature')][0]; g.until(() => !c.leg && !c.order, 900);
    for (let i = 0; i < 40 && !g.is('t4'); i++) { const s = { type: 'stroke', god: 0, amount: 4 }; if (!g.sim.check(s)) g.sim.command(s); g.go(5); }
    if (!g.is('t4')) g.praise();
    expect(g.is('t4')).toBe(true); expect(g.said).toContain('l1.t4.ok'); expect(g.said).not.toContain('l1.t4'); expect(c.leash).toBe(null);
  });
});

describe('the call home', () => {
  it('comes with the first prayer, and only then the book shows both ways', () => {
    const g = called(); order(g, 'l1.t6.ok', 'l1.home1', 'l1.home2'); expect(g.said).not.toContain('l1.home3'); g.heard('l1.home2'); g.until(() => g.said.includes('l1.home4'), 100); order(g, 'l1.home2', 'l1.home3', 'l1.home4'); expect(questsOf(g.sim).some((q) => q.id === 'goal')).toBe(false);
    g.heard('l1.home4'); expect(questsOf(g.sim).some((q) => q.id === 'goal')).toBe(true); expect(g.said).not.toContain('l1.sail1'); g.go(110); order(g, 'l1.home4', 'l1.sail1', 'l1.sail2'); expect(resultOf(g.sim)).toBe('');
  });
  it('ready to sail before anybody has prayed: asked once, in the square, then the land is won', () => {
    const g = wonder(); Object.assign(g.town.stock, { food: 1500, wood: 4000 }); g.sim.gods[0].mana = 8000;
    const { sim } = g; for (let i = 0; i < 8; i++) addPerson(sim, g.town, g.town.x + i * M, g.town.z + 12 * M, { sex: i % 2 });
    g.go(12); expect(g.said.filter((l) => l === 'l1.t6.ok')).toHaveLength(1); expect(resultOf(sim)).toBe('');
    g.heard('l1.home2'); g.until(() => g.said.includes('l1.home4'), 100); Object.assign(g.town.stock, { food: 1500, wood: 4000 }); g.heard('l1.home4'); g.go(12); expect(resultOf(sim)).toBe('won');
    order(g, 'l1.return3', 'l1.t6.ok', 'l1.home4', 'l1.depart1', 'l1.depart2'); expect(g.said.filter((l) => l.startsWith('l1.out.')).length).toBeGreaterThan(2); expect(g.said).not.toContain('l1.sail1'); expect(g.said).not.toContain('l1.t6');
  });
});

describe('Bero', () => {
  const asked = () => { const g = wonder(); g.praise(); g.until(() => g.row('q1').s === 1, 420); return g; };
  it('speaks as soon as he reaches the height and is paid only when set down', () => {
    const g = asked(), { Phill } = g.sim.def.places, silver = g.sim.gods[0].tribute; g.lift(named(g.sim, 'bero')); expect(g.said).toContain('l1.roof'); expect(g.said).not.toContain('l1.q1.g');
    g.over(Phill.x, Phill.z, 1); g.until(() => g.said.includes('l1.q1.g'), 5);
    order(g, 'l1.roof', 'l1.q1.g'); expect(g.is('q1')).toBe(false); g.put(g.town.x, g.town.z + 14 * M); expect(g.row('q1').way).toBe('q1.g'); expect(g.sim.gods[0].tribute).toBeGreaterThanOrEqual(silver + 3000);
    for (const l of ['l1.roof', 'l1.q1.g']) expect(g.said.filter((x) => x === l)).toHaveLength(1); expect(named(g.sim, 'bero').job).toBe('builder'); expect(g.sim.gods[0].flags.beroBrave).toBe(1);
  });
  it('set down below the required height he can try again; at the next house he climbs up by himself', () => {
    const g = asked(), { Phill } = g.sim.def.places, bero = () => named(g.sim, 'bero'); g.lift(bero()); g.go(60); g.put(g.town.x, g.town.z + 14 * M); expect(g.is('q1')).toBe(false); expect(g.said).not.toContain('l1.q1.g');
    g.lift(bero()); g.over(Phill.x, Phill.z, 6); expect(g.is('q1')).toBe(false); g.put(g.town.x, g.town.z + 14 * M); expect(g.is('q1')).toBe(true); g.go(200); expect(g.said).not.toContain('l1.builder');
    g.town.stock.wood = 3000; const at = [-50, -35, -20, 20, 35, 50].flatMap((x) => [-50, -35, 35, 50].map((z) => ({ type: 'build', god: 0, building: 'villa', x: g.town.x + x * M, z: g.town.z + z * M, rot: 0 }))), p = at.find((c) => !g.sim.check(c)); expect(p, g.sim.check(at[0])).toBeTruthy(); g.sim.command(p);
    g.until(() => g.said.includes('l1.builder'), 2500); g.go(300); expect(g.said.filter((l) => l === 'l1.builder')).toHaveLength(1);
  });
  it('thrown into the sea he has not been helped, and nobody counts it', () => { const g = asked(), was = g.sim.gods[0].alignment; g.lift(named(g.sim, 'bero')); g.throwInto(254 * M, 432 * M); g.go(60); expect(g.row('q1').s).toBe(1); expect(g.sim.gods[0].alignment).toBe(was); });
});

it('ready to sail without the lesson: the next land is told, unless it is caught up on here', () => {
  const g = wonder(), missed = () => g.sim.gods[0].flags?.missed ?? 0; g.past('t6', 'ready'); g.until(() => g.is('call'), 60); expect(g.is('t4')).toBe(false); g.go(10); expect(missed()).toBe(1);
  g.past('t2', 't3'); g.until(() => g.row('t4').s === 1, 9000); expect(missed()).toBe(1); g.praise(); g.go(20); expect(g.is('t4')).toBe(true); expect(missed()).toBe(0);
  const h = wonder(); h.past('t2', 't3'); h.until(() => h.row('t4').s === 1, 9000); h.praise(); h.go(20); expect(h.sim.gods[0].flags?.missed ?? 0).toBe(0);
});

it('a stone for Oda: Bero pushes it into the oven, and it is gone', () => {
  const g = wonder(); g.until(() => g.row('q2').s === 1, 4000); const { Poven, Pslab } = g.sim.def.places, slab = g.sim.nearest(Pslab.x, Pslab.z, 4 * M, 'rock'); expect(slab).toBeTruthy();
  g.lift(slab); g.put(Poven.x - 5 * M, Poven.z + 3 * M); expect(g.row('q2').way).toBe('q2.g'); expect(g.said).toContain('l1.q2.g'); g.go(260); expect(g.sim.get(slab.id)).toBeFalsy();
});

describe('the soup', () => {
  /** First night, the creature awake and at home, and with nothing begun before the dish stands there */
  const night = (food = 1200) => { const g = wonder(); g.praise(); g.until(() => { g.town.stock.food = food; return g.row('q3').s === 1; }, 6000); g.go(12); const c = [...g.sim.all('creature')][0]; Object.assign(c, { act: '', order: null, path: null, until: g.sim.tick + 40 }); g.sim.move(c, g.town.x + 6 * M, g.town.z + 20 * M); return { g, c, relic: (k) => relicOf(g.sim, k) }; };
  const before = (g, c, e) => { g.lift(e); g.put(c.x + 3 * M, c.z + 2 * M); };
  it('Oda has her say, a dish and the basket stand ready, and nothing has left the store', () => {
    const { g, relic } = night(), t = g.table(); order(g, 'l1.q3.ask', 'l1.bowl'); for (const k of ['dish', 'ration']) expect(dist(relic(k).x, relic(k).z, t.x, t.z), k).toBeLessThan(14 * M); expect(g.town.stock.food).toBeGreaterThan(1150);
  });
  it('without 600 food there is no basket, and no other way than the dish', () => { const { relic } = night(500); expect([!!relic('dish'), !!relic('ration')]).toEqual([true, false]); });
  it('a dish of its own: it eats and learns, and the basket is put away', () => {
    const { g, c, relic } = night(), lean = c.lean['eat.food'] ?? 0, food = g.town.stock.food; before(g, c, relic('dish')); expect(g.row('q3').way).toBe('q3.g'); expect(c.lean['eat.food']).toBeGreaterThan(lean); expect(g.town.stock.food).toBeGreaterThan(food - 60);
    let ate = false; for (let i = 0; i < 80; i++) { g.go(1); ate ||= c.anim === 'eat'; } expect(ate).toBe(true); g.go(40); expect(relic('ration')).toBe(null); expect(g.said).toContain('l1.q3.g');
  });
  it('the basket: 400 food once, and it grows at once', () => {
    const { g, c, relic } = night(), grow = c.grow, food = g.town.stock.food; before(g, c, relic('ration')); expect(g.row('q3').way).toBe('q3.b'); expect(c.grow).toBeGreaterThanOrEqual(grow + 100); expect(food - g.town.stock.food).toBeGreaterThanOrEqual(BEACH.basket - 20); expect(food - g.town.stock.food).toBeLessThan(BEACH.basket + 60);
    g.go(120); expect(relic('ration')).toBe(null); expect(g.sim.gods[0].alignment).toBeLessThan(0);
  });
  it('only moved aside it stays closed', () => { const { g, relic } = night(); g.lift(relic('ration')); g.put(g.town.x - 25 * M, g.town.z - 10 * M); expect(g.row('q3').s).toBe(1); });
});

it('three trees: the third time the fish does not wait for the splash', () => {
  const g = wonder(), fish = () => g.seen.filter((e) => e.type === 'fishLeaps'), tree = () => [...g.sim.all('tree')].filter((t) => dist(t.x, t.z, g.town.x, g.town.z) < 60 * M)[0];
  g.lift(tree()); g.throwInto(254 * M, 432 * M); expect(fish()).toMatchObject([{ low: 1 }]); g.lift(tree()); g.throwInto(254 * M, 432 * M); expect(fish()).toHaveLength(2); expect(fish()[1].low).toBe(undefined);
  g.over(g.town.x, g.town.z); g.lift(tree()); expect(fish()).toHaveLength(2); g.over(254 * M, 425 * M, 12); expect(fish()).toHaveLength(3); expect(g.sim.gods[0].flags.fish).toBe(1);
});

it('Oda with a task of her own keeps to it and says nothing about the oven', () => {
  const g = wonder(); g.past('t2', 't3'); g.praise(); const set = (p, job) => Object.assign(p, { job, disciple: 1 }), oda = named(g.sim, 'oda'), bero = named(g.sim, 'bero'); set(oda, 'farmer'); g.go(10); set(bero, 'forester'); g.until(() => g.is('t5'), 60);
  g.go(10); expect(g.said).not.toContain('l1.t5.ok');
  const h = wonder(); h.past('t2', 't3'); h.praise(); const [a, b] = [...h.sim.all('person')].filter((p) => !p.named && h.sim.tick - p.born > 25 * 1200); set(a, 'farmer'); set(b, 'forester'); h.until(() => h.is('t5'), 60); h.go(5); expect(h.said).toContain('l1.t5.ok');
});

describe('the bottle for Gran', () => {
  const ready = () => { const g = called(); expect(relicOf(g.sim, 'bottle')).toBe(null); g.heard('l1.home2'); g.until(() => relicOf(g.sim, 'bottle') && relicOf(g.sim, 'luggage'), 60); return g; };
  const flags = (g) => [g.sim.gods[0].flags?.letterSafe ?? 0, g.sim.gods[0].flags?.bottle ?? 0];
  it('left alone: nothing comes of it', () => expect(flags(ready().go(300))).toEqual([0, 0]));
  it('set down beside the luggage it is safe', () => {
    const g = ready(); g.lift(relicOf(g.sim, 'bottle')); expect(g.said).toContain('l1.turn'); g.put(g.town.x + 30 * M, g.town.z); expect(flags(g)).toEqual([0, 0]);
    const l = relicOf(g.sim, 'luggage'); g.lift(relicOf(g.sim, 'bottle')); g.put(l.x + 2 * M, l.z); expect(flags(g)).toEqual([1, 0]); expect(g.said).toContain('l1.k2.g'); g.go(60); expect(relicOf(g.sim, 'bottle')).toBe(null);
  });
  it('thrown into the sea it is gone for now', () => { const g = ready(); g.lift(relicOf(g.sim, 'bottle')); g.throwInto(254 * M, 432 * M); expect(flags(g)).toEqual([0, 1]); expect(g.said).toContain('l1.k2.b'); expect(relicOf(g.sim, 'bottle')).toBe(null); });
});

it('saved and loaded in the middle of the lesson it goes on the same way', () => {
  const g = wonder(); g.go(300); g.past('t2', 't3'); g.go(100); expect(g.is('lesson')).toBe(true); const again = loadGame(JSON.parse(JSON.stringify(saveGame(g.sim)))); again.run(400); g.sim.run(400); expect(again.hash()).toBe(g.sim.hash());
});
