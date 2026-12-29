// The homecoming in lands 2 to 4 (docs/kampagne/heimkehr): when somebody speaks, both ways of what is new, and nothing twice.
import { describe, expect, it } from 'vitest';
import { LANDS } from '../../src/sim/lands/index.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { isPast, propsOf } from '../../src/sim/systems/goals.js';
import { tagged, view } from '../../src/sim/systems/goals/world.js';
import { named } from '../../src/sim/systems/people.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { SYSTEMS } from '../../src/sim/systems/index.js';
import { foreseen } from '../../src/game/forecast.js';
import { orderCreature } from '../../src/game/tools/creature.js';
import { addPlatoon } from '../../src/sim/systems/army.js';
import { landSide } from '../../src/sim/systems/goals/actions.js';
import { stanceOf } from '../../src/sim/relations.js';
import { delay } from '../../src/sim/systems/rival.js';
import { M, dist } from '../../src/sim/fixed.js';
import { addBuilding } from '../../src/sim/town.js';

const story = SYSTEMS.find((q) => q.id === 'goals');
/** A land with nobody but the test: go(ticks) collects the rows that are done, at(minute) lets the time pass at once */
function begin(land, from) {
  const sim = new Sim({ land, seed: 1, options: { story: 1, ...(from ? { from } : {}) } }), rows = () => view(sim, 0).rows, P = sim.def.places, events = [];
  const go = (n) => { for (let i = 0; i < n; i++) { sim.step(); events.push(...sim.events); } };
  /** Something happens, and only the story hears of it */
  const tell = (type, more) => { sim.events = [{ type, ...more }]; story.tick(sim); events.push(...sim.events.slice(1)); };
  go(2);
  /** Only so many quests are open at a time: these are over */
  const over = (...ids) => { for (const id of ids) rows()[id].s = 3; };
  const wait = (id, s, max = 600) => { for (let i = 0; i < max && rows()[id].s !== s; i++) go(1); return rows()[id].s === s; };
  const put = (e, p, x = 0, z = 0) => sim.move(e, p.x + x * M, p.z + z * M), types = () => propsOf(sim).map((p) => p.type);
  return { sim, P, events, go, tell, over, wait, put, types, done: (id) => rows()[id].s === 2, state: (id) => rows()[id].s, minute: (n) => { sim.tick = Math.max(sim.tick, n * 600); } };
}
const beast = (sim) => { for (const c of sim.all('creature')) if (c.god === 0) return c; return null; };
/** It stays where it is put */
const keep = (sim, p) => { const c = beast(sim); Object.assign(c, { x: c.x, act: '', path: null, order: null, until: sim.tick + 5000, needs: { food: 1000, rest: 1000, fun: 1000, safe: 1000 } }); sim.move(c, p.x, p.z); return c; };

describe('land 2, the small bay', () => {
  it('the meeting point is asked for only as long as both villages trade', () => {
    const a = begin('cove'); a.minute(4); a.go(20); expect(a.state('q1')).toBe(1);
    const b = begin('cove'), over = [...b.sim.all('town')].find((t) => t.name === 'over'); over.god = 0; b.minute(4); b.go(50); expect(b.state('q1')).toBe(0);
  });
  const lines = (o) => o.events.filter((e) => e.type === 'say').map((e) => e.line), rowsDone = (o, ...ids) => ids.map((id) => o.done(id));
  /** The hand takes a relic and lets it go there */
  const lay = ({ sim, tell, put }, key, p) => { const e = relicOf(sim, key); delete e.y; put(e, p); tell('setDown', { id: e.id, god: 0, relic: key, x: p.x, z: p.z }); return e; };
  const market = (sim) => { const t = [...sim.all('town')].find((q) => q.god === 0); return addBuilding(sim, t, 'potteryMarket', t.x + 30 * M, t.z - 6 * M, 0); };
  it('the sign on the landing counts once the baskets change hands, and can be taken away before that', () => {
    const o = begin('cove'), { sim, P, go, wait, put, types, minute, done, state } = o; go(5);
    const team = ['carrier1', 'carrier2', 'guide1', 'guide2'].map((k) => named(sim, k)); expect(team.map((p) => p.extra.act)).toEqual(['stand', 'stand', 'stand', 'stand']); expect(types()).not.toContain('fishbaskets');
    minute(4); go(20); expect(team.map((p) => p.extra.act)).toEqual(['stroll', 'stroll', 'stroll', 'stroll']); go(500); for (const p of team.slice(0, 2)) expect(dist(p.x, p.z, P.Pstair.x, P.Pstair.z)).toBeGreaterThan(30 * M);
    const sign = relicOf(sim, 'sign'); put(sign, P.Pstair, 4, 3); go(20); expect([sign.x, sign.z]).toEqual([P.Pstair.x, P.Pstair.z]); expect(done('q1.g')).toBe(false); put(sign, P.Psign); go(60); expect(state('q1')).toBe(1); expect(team[0].extra.act).toBe('stroll');
    put(sign, P.Pstair); expect(wait('q1.g', 2, 1200)).toBe(true); go(400); expect(types()).toContain('fishbaskets'); expect(lines(o).filter((l) => l === 'l2.q1.g')).toHaveLength(1);
    for (const p of team) { expect(p.extra.act).toBe('stroll'); expect(p.town).toBe(0); }
  });
  it('rocks or a creature on the stair settle nothing: the carriers go round through the own town, and the guard is feared', () => {
    const { sim, P, go, put, minute, done, state } = begin('cove'); go(5); minute(4); go(20);
    const rocks = [...sim.all('rock')].slice(0, 4); rocks.forEach((r, i) => put(r, P.Pstair, (i % 2) * 2, i)); const p = named(sim, 'carrier1'), from = p.x; go(1500); expect(p.x).toBeLessThan(from - 60 * M); expect([state('q1'), done('q1.b')]).toEqual([1, false]);
    rocks.forEach((r) => put(r, P.town, 60, 0)); go(20); expect(p.extra.how).toBe('own'); keep(sim, P.Pstair); go(20); expect(p.extra.how).toBe('round'); const salt = [...sim.all('town')].find((t) => t.name === 'salt'); expect(salt.fear?.[0] ?? 0).toBe(0); go(230); expect(salt.fear[0]).toBeGreaterThan(0); expect(sim.gods[0].alignment).toBe(0);
  });
  it('stall money: only with a market of one\'s own, first delivery counts, and then every one pays', () => {
    const o = begin('cove'), { sim, P, go, wait, put, minute, state } = o; go(5); minute(4); go(20); expect(relicOf(sim, 'holder')).toBe(null); expect(lines(o)).not.toContain('l2.q1.r');
    market(sim); go(30); expect(lines(o).filter((l) => l === 'l2.q1.r')).toHaveLength(1); const h = relicOf(sim, 'holder'); expect(sim.command({ type: 'grab', god: 0, target: h.id })).not.toBe(null);
    put(relicOf(sim, 'sign'), h, 2, 0); go(100); expect(state('q1')).toBe(1); expect(wait('q1.b', 2, 2600)).toBe(true); const { tribute, alignment } = sim.gods[0]; expect(alignment).toBeLessThan(0); expect(lines(o)).toContain('l2.q1.b'); go(3000); expect(sim.gods[0].tribute).toBeGreaterThanOrEqual(tribute + 500); expect(P.Pround).toBeTruthy();
  });
  it('Pim begins after five quiet seconds, once; somebody hurt beside him interrupts the listening', () => {
    const { sim, P, go, tell, done, minute } = begin('cove'); minute(9); go(20); keep(sim, P.Pspeech); go(40); expect(done('rehearse')).toBe(false); go(20); expect(done('rehearse')).toBe(true);
    go(300); expect(done('q2.g')).toBe(false); tell('hurt', { id: 1, by: 0, damage: 1, x: P.Pspeech.x, z: P.Pspeech.z }); go(150); expect(done('q2.g')).toBe(false); go(330); expect(done('q2.g')).toBe(true);
  });
  it('left alone Pim neither rehearses nor thanks', () => { const { go, minute, state } = begin('cove'); minute(9); go(700); expect([state('q2'), state('rehearse')]).toEqual([1, 1]); });
  it('the sheet flies, the creature brings it back; at the assembly the first row leaves it a gap', () => {
    const { sim, P, go, minute, done, wait } = begin('cove'); minute(9); go(20); const c = keep(sim, P.Pspeech); go(70); expect(done('rehearse')).toBe(true); expect(relicOf(sim, 'sheet')).toBeTruthy(); c.until = 0; go(300); expect(relicOf(sim, 'sheet')).toBe(null); expect(sim.sys.goals.sheet).toBe(1);
    keep(sim, P.Pspeech); expect(wait('q2.g', 2, 900)).toBe(true); minute(16); go(1250); Object.assign(view(sim, 0).rows.dawn, { s: 2, at: sim.tick }); go(10); expect(done('assembly')).toBe(true); go(400);
    const row = [...sim.all('person')].filter((p) => p.town && !p.named && Math.abs(p.z - P.Pspeech.z - 8 * M) < 1600 && Math.abs(p.x - P.Pspeech.x) < 9 * M); expect(row.length).toBeGreaterThan(1); for (const p of row) expect(Math.abs(p.x - P.Pspeech.x)).toBeGreaterThan(4 * M);
  });
  it('Lotte and Hein sit on the bench, get up before it flies, and sit together at the cape', () => {
    const { sim, P, go, over, wait, put, types } = begin('cove'), pair = ['lotte', 'hein'].map((k) => named(sim, k)), b = relicOf(sim, 'bench'), sits = () => pair.map((p) => p.anim === 'sit' && dist(p.x, p.z, b.x, b.z) < 2 * M);
    over('q1', 'q2', 'q4', 'q5'); view(sim, 0).rows.shut.s = 2; for (const p of pair) put(p, P.Pbench, 3, 3); sim.tick = 13 * 600; go(150); expect(sits()).toEqual([true, true]);
    b.heldBy = 0; go(40); expect(pair.map((p) => p.anim)).not.toContain('sit'); delete b.heldBy;
    sim.tick = 15000; go(20); put(b, P.Pcape); expect(wait('q3.g', 2)).toBe(true); go(10); expect(types().filter((t) => t === 'boat')).toHaveLength(4); for (const p of pair) { p.path = null; put(p, P.Pcape, 4, 4); } go(150); expect(sits()).toEqual([true, true]);
  });
  it('or the wall is carried away and the bench stays; before the altar it is only a bench', () => {
    const { sim, P, go, over, put, minute, state, done } = begin('cove'); over('q1', 'q2', 'q5'); minute(14); go(20); expect(state('q3')).toBe(1); const altar = [...sim.all('building')].find((b) => b.type === 'altar'); put(relicOf(sim, 'bench'), altar, 8, 0); go(50); expect(state('q3')).toBe(1);
    put(relicOf(sim, 'bench'), P.Pbench); put(relicOf(sim, 'newwall'), P.Pbench, 30, 0); go(20); expect([done('q3.g'), done('view'), done('cape')]).toEqual([true, true, false]);
  });

  describe('the honest pound', () => {
    const open = () => { const o = begin('cove'); o.over('q1', 'q2', 'q3'); o.minute(11); Object.assign(view(o.sim, 0).rows.dawn, { s: 2, at: o.sim.tick }); expect(o.wait('q5', 1, 1200)).toBe(true); return o; };
    it('Hein sits in his boat and Lotte waits out of earshot; nobody swaps anything: a fair sale, and no word more', () => {
      const o = open(), { sim, go, wait } = o; go(160); expect(relicOf(sim, 'fisher1').crew).toEqual([named(sim, 'hein').id]); expect(lines(o)).toEqual(expect.arrayContaining(['l2.q5.ask', 'l2.weight'])); expect(o.done('stamp')).toBe(true);
      expect(wait('fair', 2, 1500)).toBe(true); go(100); expect([o.state('q5'), o.done('sold'), o.done('share')]).toEqual([3, false, false]); expect(sim.gods[0].alignment).toBe(0); expect(lines(o)).not.toContain('l2.q5.b'); expect(relicOf(sim, 'fisher1').crew).toBe(undefined);
    });
    it('the hollow weight after the inspection: the first cheated buyer counts, and every minute some fish come into the own store', () => {
      const o = open(), { sim, P, go, wait } = o, home = [...sim.all('town')].find((t) => t.god === 0); go(170); lay(o, 'hollow', P.Ppan); go(20); expect([relicOf(sim, 'hollow').x, relicOf(sim, 'full').x]).toEqual([P.Ppan.x, P.Pside.x]); expect(o.state('q5')).toBe(1);
      expect(wait('q5.b', 2, 1800)).toBe(true); expect(rowsDone(o, 'sold', 'fair')).toEqual([true, false]); expect(lines(o).filter((l) => /q5\.b|oars/.test(l))).toEqual(['l2.q5.b', 'l2.oars']); expect(sim.gods[0].alignment).toBeLessThan(0); home.stock.food = 0; go(620); expect(home.stock.food).toBeGreaterThan(0);
    });
    it('put right again before anybody buys, there is neither gain nor blame', () => {
      const o = open(), { sim, P, go, wait } = o; go(170); lay(o, 'hollow', P.Ppan); go(20); lay(o, 'hollow', P.Pside); go(20); expect(relicOf(sim, 'full').x).toBe(P.Ppan.x); expect(wait('fair', 2, 1500)).toBe(true); go(20); expect(o.state('q5')).toBe(3); expect(sim.gods[0].alignment).toBe(0);
    });
    it('while the inspector looks nothing counts', () => { const o = open(), { sim, P, go } = o; go(40); lay(o, 'hollow', { x: P.Ppan.x, z: P.Ppan.z + 30 * M }); go(20); expect(relicOf(sim, 'full').x).toBe(P.Ppan.x); expect(o.done('stamp')).toBe(false); });
  });

  describe('fire at Salthook', () => {
    const burn = (mana) => { const o = begin('cove'); o.over('q1', 'q2', 'q3', 'q5'); o.sim.gods[0].mana = mana; o.minute(20); expect(o.wait('q4', 1)).toBe(true); o.go(30); return o; };
    it('Fluff proposes the rain only when there is some, otherwise the tub, and the tub puts it out', () => {
      expect(lines(burn(900)).filter((l) => /q4\.f|bucket/.test(l))).toEqual(['l2.q4.f']); const o = burn(0); expect(lines(o).filter((l) => /q4\.f|bucket/.test(l))).toEqual(['l2.bucket']);
      lay(o, 'tub', o.P.Psmoke); o.go(10); expect([o.done('q4.g'), relicOf(o.sim, 'tub').stage]).toEqual([true, 1]); expect(o.sim.gods[0].alignment).toBeGreaterThan(0);
    });
    it('without rain and without the tub nothing burns', () => { const o = begin('cove'); o.over('q1', 'q2', 'q3', 'q5'); o.go(10); o.sim.remove(relicOf(o.sim, 'tub')); o.sim.gods[0].mana = 0; o.minute(20); o.go(100); expect(o.state('q4')).toBe(0); });
    it('the house is lost: no blame, five ask at the border, and only there Hein speaks', () => {
      const o = burn(0), { sim, go } = o, five = () => tagged(sim, 'five'); for (let i = 0; i < 4000 && !o.done('lost'); i++) go(1); expect([o.done('lost'), o.state('q4')]).toEqual([true, 3]); expect(sim.gods[0].alignment).toBe(0); expect(five().people.length).toBeGreaterThan(0); expect(lines(o)).not.toContain('l2.q4.b');
      for (let i = 0; i < 6000 && five() && !o.done('border'); i++) go(1); expect(lines(o).filter((l) => l === 'l2.q4.b')).toHaveLength(1);
    });
  });
  it('the lesson that was missed on the first island is made up for, for nobody else', () => {
    const run = (flags) => { const o = begin('cove', { land: 'beach', tribute: 0, unlocked: [], alignment: 0, flags }); o.go(550); return o; };
    expect(lines(run({}))).not.toContain('l2.catchup'); const o = run({ missed: 1 }); expect(lines(o)).toContain('l2.catchup'); o.tell('stroked', { god: 0, id: beast(o.sim).id, amount: 30 }); o.go(10); expect(o.done('caught')).toBe(true); expect(o.sim.gods[0].flags.missed).toBe(0);
  });
});

describe('land 3, Fjell', () => {
  const warnings = (events) => events.filter((e) => e.type === 'warning');
  it('Hromm calls the first attack in minute 14, when the horn sounds', () => {
    const { events, go, minute, done } = begin('fjell'); minute(14); expect(done('e1')).toBe(false); go(30); expect(warnings(events)).toHaveLength(1); expect(done('e1')).toBe(true); go(900); expect(warnings(events)).toHaveLength(1);
  });
  it('held back by the creature in the valley he calls later, and only once', () => {
    const { sim, events, go, minute, done } = begin('fjell'); minute(12); delay(sim, 1, 2400); minute(14); go(200); expect(done('e1')).toBe(false); expect(warnings(events)).toHaveLength(0);
    minute(16); go(30); expect(done('e1')).toBe(true); expect(warnings(events)).toHaveLength(1); go(900); expect(warnings(events)).toHaveLength(1);
  });
  it('a game from before that has heard him is not attacked twice', () => {
    const { sim, events, go, minute } = begin('fjell'); minute(15); go(1); events.length = 0; const { rows } = view(sim, 0); rows.e1.s = 2; delete rows.march; sim.sys.goals.challenged = undefined; delete sim.sys.goals.challenged; sim.sys.rival.raids.length = 0;
    const again = loadGame(saveGame(sim)); let n = 0; for (let i = 0; i < 300; i++) { again.step(); n += warnings(again.events).length; } expect(n).toBe(0);
  });
  it('the echo answers the next warning, not the one that opens the war, and never with rocks in the way', () => {
    const run = (free) => {
      const { sim, P, go, tell, put, done, minute, wait } = begin('fjell'), rocks = [...sim.near(P.Pecho.x, P.Pecho.z, 19 * M, 'rock')]; minute(5); go(20); for (const r of rocks) put(r, P.town, 60, 0); expect(wait('q1.g', 2)).toBe(true);
      minute(14); go(60); expect([done('e1'), done('echo')]).toEqual([true, false]); if (!free) put(rocks[0], P.Pecho);
      tell('warning', { god: 0, by: 1, in: 600, x: 0, z: 0 }); go(20); tell('warning', { god: 0, by: 1, in: 600, x: 0, z: 0 }); go(20); return done('echo');
    };
    expect(run(true)).toBe(true); expect(run(false)).toBe(false);
  });
  it('the gate: opened from inside or broken, never both, and no other gate', () => {
    const gateOf = (sim) => [...sim.all('building')].find((b) => b.type === 'gate'), big = (sim) => { [...sim.all('town')].find((t) => t.name === 'grim').threshold = 1; };
    const a = begin('fjell'); big(a.sim); a.minute(1); a.go(30); expect([a.done('e4'), a.done('e5'), !!gateOf(a.sim)]).toEqual([true, false, false]);
    const b = begin('fjell'), g = gateOf(b.sim); b.go(5); b.tell('destroyed', { id: g.id, building: 'gate', by: 0, x: g.x + 80 * M, z: g.z, owner: 0 }); b.go(5); expect(b.done('e5')).toBe(false);
    b.tell('destroyed', { id: g.id, building: 'gate', by: 0, x: g.x, z: g.z, owner: 1 }); b.sim.remove(g); b.go(5); expect(b.done('e5')).toBe(true); big(b.sim); b.minute(2); b.go(50); expect(b.done('e4')).toBe(false);
  });
  it('snowman and boundary stone: both together a deputy with a cap, alone in office the stone settles nothing; on the peak the children follow', () => {
    const a = begin('fjell'); a.minute(10); a.go(20); expect(a.state('q2')).toBe(1); const stone = relicOf(a.sim, 'boundary'), man = relicOf(a.sim, 'snowman');
    a.put(stone, a.P.Pmayor, 2, 0); a.go(20); expect([a.done('deputy'), a.state('q2'), stone.stage]).toEqual([true, 1, 1]); a.put(man, a.P.Pmayor, 15, 0); a.go(20); expect(a.state('q2')).toBe(1); a.put(man, a.P.Ppeak); a.go(20); expect(a.done('q2.g')).toBe(true);
  });
  const lines = (o) => o.events.filter((e) => e.type === 'say').map((e) => e.line);
  describe('the gap of Grit', () => {
    const open = () => { const o = begin('fjell'); o.over('q1', 'q2'); o.minute(13); expect(o.wait('q3', 1)).toBe(true); return o; }, wallsOf = (sim) => [...sim.all('building')].filter((b) => b.type === 'wall' && sim.get(b.town)?.name === 'murr').length;
    it('the stone in the gap: she comes along, and the trick counts from the first wall of one\'s own', () => {
      const { sim, P, go, tell, done, wait } = open(), n = wallsOf(sim); sim.move([...sim.near(347000, 362000, 3000, 'rock')][0], P.Pwall.x, P.Pwall.z); expect(wait('q3.g', 2)).toBe(true); expect([sim.gods[0].flags.grit, wallsOf(sim)]).toEqual([1, n]);
      go(20); tell('built', { id: 1, building: 'wall', god: 0, town: [...sim.all('town')].find((t) => t.god === 0).id }); go(5); expect(done('thrift')).toBe(true);
    });
    it('the clamp pulled out: decided at once, the wall comes down, nobody dies, she stays; the trick comes with the delivery and not before', () => {
      const o = open(), { sim, P, go, tell, put, done } = o, n = wallsOf(sim), e = relicOf(sim, 'clamp'), folk = sim.count('person'); tell('grabbed', { id: e.id, god: 0, x: e.x, z: e.z }); go(10); expect(done('q3.b')).toBe(true); expect(lines(o)).toContain('l3.q3.b');
      expect([wallsOf(sim), sim.count('person'), sim.gods[0].flags?.grit]).toEqual([n - 1, folk, undefined]); put(e, P.Pwall, 0, 30); go(30); expect(done('copied')).toBe(false); put(e, P.town, 6, 12); go(30); expect(done('copied')).toBe(true);
    });
  });
  describe('the drum', () => {
    const lift = () => { const o = begin('fjell'); o.go(2); o.over('q1', 'q2', 'q3'); o.sim.sys.goals.raids = 2; o.go(20); expect([o.done('drum'), o.state('q4')]).toEqual([true, 0]); relicOf(o.sim, 'drum').heldBy = 0; o.sim.gods[0].hand.holds = relicOf(o.sim, 'drum').id; expect(o.wait('q4', 1)).toBe(true); return o; };
    it('nobody speaks of it before it is lifted; then Ulf, the girl and Soot do', () => { const o = lift(); o.go(60); expect(lines(o).filter((l) => /q4\.ask|relief|clever/.test(l))).toEqual(['l3.q4.ask', 'l3.relief', 'l3.clever']); });
    it('before the guardhouse the guards go to the fire for a while, and it is no sin; the first blow ends it', () => {
      const { sim, P, go, tell, done } = lift(), grim = [...sim.all('town')].find((t) => t.name === 'grim'), d = relicOf(sim, 'drum'), a = sim.gods[0].alignment; go(300); delete d.heldBy; sim.gods[0].hand.holds = 0; sim.move(d, P.Pguard.x, P.Pguard.z); go(10); expect(done('q4.b')).toBe(true); expect(sim.gods[0].alignment).toBe(a);
      expect(sim.sys.rival.off[grim.id]).toBeGreaterThan(sim.tick + 1000); go(400); const guards = [...sim.all('platoon')].filter((q) => q.town === grim.id); expect(guards.length).toBeGreaterThan(0); for (const q of guards) expect(dist(q.x, q.z, P.Pfire.x, P.Pfire.z)).toBeLessThan(25 * M);
      tell('damaged', { id: 1, town: grim.id, by: 0, amount: 5, x: grim.x, z: grim.z }); go(10); expect(done('alert')).toBe(true); expect(sim.sys.rival.off[grim.id]).toBe(undefined);
    });
    it('Ulf goes where it goes', () => { const o = begin('fjell'); o.go(2); o.sim.sys.goals.raids = 2; expect(o.wait('drum', 2, 300)).toBe(true); const ulf = named(o.sim, 'ulf'), from = dist(ulf.x, ulf.z, o.P.Pecho.x, o.P.Pecho.z); o.go(900); expect(dist(ulf.x, ulf.z, o.P.Pecho.x, o.P.Pecho.z)).toBeLessThan(from - 40 * M); });
  });
  describe('the neighbour', () => {
    const open = (align = -300) => { const o = begin('fjell'); o.over('q1', 'q2', 'q3', 'q4'); o.sim.sys.goals.challenged = 1; beast(o.sim).align = align; o.minute(16); o.sim.tick += 10; Object.assign(view(o.sim, 0).rows.dawn, { s: 2, at: o.sim.tick }); expect(o.wait('q5', 1)).toBe(true); return { ...o, veit: named(o.sim, 'veit') }; };
    const order = (o) => { const c = beast(o.sim); Object.assign(c, { act: '', order: null, until: 0, trust: 1000, needs: { food: 600, rest: 1000, fun: 1000, safe: 1000 } }); o.sim.move(c, o.veit.x - 20 * M, o.veit.z); return o.sim.command({ type: 'creatureUse', god: 0, target: o.veit.id }); };
    it('the miller asks, Fluff cannot believe it, and by itself the creature never eats Veit', () => {
      const o = open(); o.go(40); expect(lines(o).filter((l) => /q5\.ask|neighbour|pardon|debt/.test(l))).toEqual(['l3.q5.ask', 'l3.neighbour', 'l3.pardon', 'l3.debt']);
      const c = beast(o.sim); c.needs.food = 50; o.sim.move(c, o.veit.x + 4 * M, o.veit.z); o.go(1200); expect(named(o.sim, 'veit')).toBeTruthy();
    });
    it('the order is carried out: ten sacks, a hat before the door, a taste for people, and the wife in the morning', () => {
      const o = open(), { sim, go, wait, types } = o, home = [...sim.all('town')].find((t) => t.god === 0); o.go(20); order(o); expect(wait('eaten', 2, 900)).toBe(true); const food = home.stock.food, lean = beast(sim).lean['eat.person'] ?? 0; expect(types()).toContain('veithat'); expect(wait('q5.b', 2, 200)).toBe(true);
      expect(home.stock.food).toBeGreaterThan(food + 900); expect(sim.gods[0].alignment).toBeLessThan(0); expect(types().filter((t) => t === 'sackrow')).toHaveLength(1); go(5); expect(beast(sim).lean['eat.person']).toBeGreaterThanOrEqual(Math.min(100, lean)); expect(lines(o)).toContain('l3.q5.b'); expect(lines(o)).not.toContain('l3.claim');
      sim.tick = 4 * 4800 - 700; go(900); expect(lines(o)).toContain('l3.claim'); expect(named(sim, 'veitWife')).toBeTruthy();
    });
    it('the first tap on Veit only says what will come of it, the second one gives the order; a gentle creature is asked nothing', () => {
      const tap = (align) => { const o = open(align), sent = [], c = beast(o.sim), g = { sim: o.sim, god: 0, hud: { creature: { id: c.id }, selected: c.id }, handControl: { ground: { x: 1, z: 1 }, entity: null, pointer: { touch: true } }, command: (type, more) => sent.push([type, more.target]) }; return { ...o, g, sent, tap: () => orderCreature(g, o.veit.id) }; };
      const o = tap(-300); o.tap(); expect(o.sent).toEqual([]); expect(foreseen(o.g)).toMatchObject([{ text: 'l3.preview', mark: 1 }]); o.go(10); o.tap(); expect(o.sent).toEqual([['creatureUse', o.veit.id]]);
      const k = tap(900); k.tap(); expect(k.sent).toEqual([['creatureUse', k.veit.id]]); expect(foreseen(k.g)).toEqual([]);
    });
    it('called back on the way it lets him be', () => { const o = open(), { sim, go } = o; o.go(20); order(o); go(25); expect(beast(sim).act).toBe('eat.person'); sim.command({ type: 'creatureGo', god: 0, x: o.veit.x - 60 * M, z: o.veit.z }); go(300); expect(named(sim, 'veit')).toBeTruthy(); expect(o.state('q5')).toBe(1); });
    it('a gentle creature greets him instead', () => { const o = open(900), { sim, go } = o; o.go(20); order(o); go(300); expect(named(sim, 'veit')).toBeTruthy(); });
    it('at sunset all twenty sacks lie on his cart, and nobody is blamed', () => { const o = open(), { sim, go, types } = o; sim.tick = 4800 * 2 + 3845; go(30); expect(o.state('q5')).toBe(3); expect(types()).toContain('sackcart'); expect(types()).not.toContain('sackrow'); expect(sim.gods[0].alignment).toBe(0); expect(o.veit.offered).toBe(undefined); });
    it('if he dies in another way, that is no deal', () => { const o = open(), { sim, go } = o; go(20); sim.remove(o.veit); go(20); expect([o.done('bereft'), o.done('eaten'), o.state('q5')]).toEqual([true, false, 3]); });
  });
});

describe('land 4, the High Fjell', () => {
  const walls = (sim) => [...sim.all('building')].filter((b) => b.type === 'strongWall');
  const lines = (o) => o.events.filter((e) => e.type === 'say').map((e) => e.line);
  const down = (o, e, p) => { delete e.on; o.put(e, p); o.tell('setDown', { id: e.id, god: 0, x: p.x, z: p.z }); };
  describe('the messenger', () => {
    const open = (works) => { const o = begin('highfjell'); if (works) { const t = [...o.sim.all('town')].find((q) => q.god === 0); o.works = addBuilding(o.sim, t, 'siegeworks', t.x - 60 * M, t.z - 10 * M, 0); } o.over('q1'); o.minute(20); expect(o.wait('q2', 1)).toBe(true); o.go(10); return o; };
    it('comes only while the wall stands; without it she can still be brought to safety, and nobody can aim at anything', () => {
      const b = begin('highfjell'); for (const w of walls(b.sim)) b.sim.remove(w); b.minute(20); b.go(50); expect([b.state('q2'), !!named(b.sim, 'jorun')]).toEqual([0, false]);
      const a = open(true); for (const w of walls(a.sim)) a.sim.remove(w); a.go(20); expect(a.state('q2')).toBe(1); down(a, relicOf(a.sim, 'wallplan'), a.works); a.go(20); expect(a.state('q2')).toBe(1);
    });
    it('with her plan before the altar of Hromm: the wall stays whole and is roped off', () => {
      const o = open(), { sim, P, go, wait, types } = o, p = named(sim, 'jorun'), hp = walls(sim).map((b) => b.hp); expect(relicOf(sim, 'wallplan').on).toBe(p.id);
      p.heldBy = 0; go(10); expect(relicOf(sim, 'wallplan')).toBe(null); delete p.heldBy; o.put(p, P.Paltar, 4, 0); go(10); expect(relicOf(sim, 'wallplan').on).toBe(p.id); o.tell('setDown', { id: p.id, god: 0, x: p.x, z: p.z }); expect(wait('q2.g', 2)).toBe(true);
      expect(walls(sim).map((b) => b.hp)).toEqual(hp); expect(walls(sim).some((b) => b.marked)).toBe(false); expect(types()).toContain('cordon');
    });
    it('the plan alone, unrolled at the own siege works: the weak piece is known, the guards are still up there, and Soot speaks only where there are works', () => {
      const a = open(false); expect(lines(a)).not.toContain('l4.q2.r'); const o = open(true), { sim, go, wait } = o; expect(lines(o)).toContain('l4.q2.r'); const e = relicOf(sim, 'wallplan'); e.heldBy = 0; go(10); delete e.heldBy; down(o, e, o.works); expect(wait('q2.b', 2)).toBe(true);
      expect(walls(sim).filter((b) => b.marked)).toHaveLength(1); expect(lines(o).filter((l) => /q2\.b|warning/.test(l))).toEqual(['l4.q2.b', 'l4.warning']); expect(sim.gods[0].alignment).toBeLessThan(0); expect(named(sim, 'jorun')).toBeTruthy();
    });
  });
  it('guards stand on the piece with the crack; at the word of Hromm they come down and walk off', () => {
    const { sim, P, go, over, minute } = begin('highfjell'); over('q1'); minute(20); go(20); const men = [1, 2, 3].map((i) => named(sim, `watch${i}`)); expect(men.map((p) => [p.on, sim.get(p.wall)?.type])).toEqual(men.map(() => [1, 'strongWall']));
    expect(new Set(men.map((p) => p.x)).size).toBe(3); view(sim, 0).rows['q2.g'].s = 2; go(8); expect(men.map((p) => [p.on, p.wall])).toEqual(men.map(() => [0, 0]));
    go(200); men.forEach((p, i) => expect(dist(p.x, p.z, P[`Paway${i + 1}`].x, P[`Paway${i + 1}`].z)).toBeLessThan(3 * M));
  });
  it.each([true, false])('the sister waits on the wall; with the bread there she comes to the gate, taken down by the hand she stands on the ground (%s)', (bread) => {
    const { sim, P, go, over, minute, wait } = begin('highfjell'); over('q1', 'q2', 'q3'); minute(40); expect(wait('q4', 1)).toBe(true); go(5); const s = named(sim, 'sister'); expect([s.on, sim.get(s.wall)?.type, s.extra.act]).toEqual([1, 'strongWall', 'wave']);
    if (bread) { view(sim, 0).rows['q4.g'].s = 2; go(700); expect([s.on, s.extra.act]).toEqual([0, 'wave']); expect(dist(s.x, s.z, P.Pgate.x, P.Pgate.z)).toBeLessThan(3 * M); } else { s.act = 'held'; go(2); expect([s.on, s.wall]).toEqual([0, 0]); }
  });
  describe('the ring', () => {
    /** Both stand in the ring, the quest is open */
    const meet = () => {
      const o = begin('highfjell'), { sim, P } = o; o.over('q2', 'q3', 'q4'); o.minute(11); expect(o.wait('q1', 1)).toBe(true); const cow = [...sim.all('creature')].find((c) => c.god === 1), own = beast(sim);
      for (const c of [cow, own]) { Object.assign(c, { act: '', path: null, order: null, until: sim.tick + 5000 }); sim.move(c, P.Pduel.x + (c === own ? 6 * M : 0), P.Pduel.z); } return { ...o, cow, own };
    };
    /** … and one of them has fallen, without wrestling: what follows is up to the story */
    const after = (lost) => { const o = meet(), { sim } = o; o.over('ring'); o.go(5); const fallen = lost ? o.own : o.cow; Object.assign(fallen, { act: 'faint', until: sim.tick + 900 }); o.tell('creatureFaint', { god: fallen.god, id: fallen.id, x: fallen.x, z: fallen.z }); return o; };
    const heal = (o) => { o.tell('miracleHit', { god: 0, miracle: 'heal', x: o.P.Pduel.x, z: o.P.Pduel.z }); o.go(5); };
    it('the truce begins with the first real encounter and not before', () => { const o = begin('highfjell'); o.over('q2', 'q3', 'q4'); o.minute(11); o.go(30); expect(stanceOf(o.sim, 0, 1)).toBe('war'); const m = meet(); m.go(20); expect(m.own.act).toBe('duel'); expect(stanceOf(m.sim, 0, 1)).toBe('truce'); });
    it('soldiers in the ring: he counts legs and calls it off, a miracle as well; once they are gone it begins anew', () => {
      const o = meet(), { sim, P, go } = o, home = [...sim.all('town')].find((t) => t.god === 0); go(20); expect(o.own.act).toBe('duel'); const q = addPlatoon(sim, home, 'sword', 5, P.Pduel.x + 5 * M, P.Pduel.z + 5 * M); go(20); expect(o.own.act).not.toBe('duel'); expect(lines(o).filter((l) => /crowd|magic/.test(l))).toEqual(['l4.crowd']);
      for (const p of [...sim.all('person')]) if (p.platoon === q.id) sim.remove(p); for (const c of [o.cow, o.own]) { Object.assign(c, { act: '', path: null, order: null, until: sim.tick + 5000 }); sim.move(c, P.Pduel.x + (c === o.own ? 6 * M : 0), P.Pduel.z); } go(220); expect(o.own.act).toBe('duel');
      o.tell('miracle', { god: 0, type: 'miracle', miracle: 'heal', x: P.Pduel.x, z: P.Pduel.z }); go(10); expect(o.own.act).not.toBe('duel'); expect(lines(o).filter((l) => /crowd|magic/.test(l))).toEqual(['l4.crowd', 'l4.magic']); expect(o.state('q1')).toBe(1);
    });
    it('lost: Fluff speaks, not Soot; help makes a friend even then', () => { const o = after(true); o.go(50); expect([o.done('lost'), o.done('won')]).toEqual([true, false]); heal(o); expect(o.done('q1.g')).toBe(true); expect(o.sim.gods[0].flags).toMatchObject({ friend: 1 }); expect(landSide(view(o.sim, 0))).toBe('g'); });
    it('won: Soot speaks, not Fluff; whoever does nothing for two minutes may come back', () => { const o = after(false); o.go(50); expect([o.done('lost'), o.done('won')]).toEqual([false, true]); o.go(1250); expect(o.state('q1')).toBe(1); expect(o.sim.gods[0].flags?.vassal).toBe(undefined); heal(o); expect(o.state('q1')).toBe(1); });
    const back = (o) => { o.sim.tick += 1; o.own.told = { x: o.cow.x, z: o.cow.z, at: o.sim.tick }; o.own.order = null; o.own.act = ''; o.sim.move(o.own, o.cow.x + 5 * M, o.cow.z); };
    it('sent at her again and called back at once: nothing has happened', () => { const o = after(false); o.go(60); back(o); o.go(15); expect(lines(o)).toContain('l4.stop'); o.own.told = { x: o.cow.x + 40 * M, z: o.cow.z, at: o.sim.tick }; o.go(60); expect(o.state('q1')).toBe(1); expect(lines(o)).not.toContain('l4.q1.b'); });
    it('held down for three more seconds he says please, sends half of his guard home and never becomes a friend', () => {
      const o = after(false); o.go(60); back(o); o.go(50); expect(o.done('q1.b')).toBe(true); const said = lines(o).filter((l) => /stop|q1\.b|e4b/.test(l)); expect(said).toEqual(['l4.stop', 'l4.q1.b', 'l4.e4b']); expect(o.sim.gods[0].flags).toMatchObject({ vassal: 1 }); expect(dist(o.own.told.x, o.own.told.z, o.cow.x, o.cow.z)).toBeGreaterThan(12 * M);
      const w = view(o.sim, 0); w.god.alignment = 900; expect(landSide(w)).toBe('b'); heal(o); expect(o.sim.gods[0].flags.friend).toBe(undefined);
    });
    it('with the ring left open the alignment decides the farewell', () => { const o = begin('highfjell'), w = view(o.sim, 0); expect(landSide(w)).toBe('n'); w.god.alignment = 400; expect(landSide(w)).toBe('g'); w.god.alignment = -400; expect(landSide(w)).toBe('b'); });
    it.each([['friend', false, 'e4g'], ['friend', true, 'conquered'], ['vassal', false, 'yields'], ['', false, 'e4n']])('Thunderstead is gone, %s, taken by force %s: %s', (flag, force, row) => {
      const o = begin('highfjell'), { sim, go } = o, thun = [...sim.all('town')].find((t) => t.name === 'thun'); go(5); if (flag) sim.gods[0].flags = { [flag]: 1 }; if (force) o.tell('townTaken', { town: thun.id, name: 'thun', from: 1, god: 0, x: thun.x, z: thun.z }); thun.god = 0; go(20);
      expect(['e4g', 'conquered', 'yields', 'e4n'].filter((id) => o.done(id))).toEqual([row]); expect(lines(o).filter((l) => /e4|conquered/.test(l))).toEqual(flag === 'vassal' ? [] : [`l4.${row}`]);
    });
  });
  describe('the bath', () => {
    const open = () => { const o = begin('highfjell'); o.over('q1', 'q2', 'q4', 'march', 'raids', 'raids2'); o.minute(28); expect(o.wait('q3', 1)).toBe(true); for (const r of [...o.sim.near(o.P.Pspring.x, o.P.Pspring.z, 9 * M, 'rock')]) o.put(r, o.P.town, 60, 0); expect(o.wait('q3.g', 2)).toBe(true); return o; };
    it('the water runs, the arms rest; a soldier whispers, and if nobody listens it is over with the truce', () => { const o = open(); expect(o.wait('q5', 1, 400)).toBe(true); o.go(60); expect(lines(o)).toEqual(expect.arrayContaining(['l4.q3.g', 'l4.q5.ask', 'l4.orders'])); o.go(2300); expect(o.state('q5')).toBe(3); expect(o.sim.gods[0].alignment).toBeGreaterThan(0); expect(o.types()).not.toContain('bathbolt'); });
    it('the book on the own map table: he copies it, the truce goes on, and the host keeps them out from then on', () => {
      const o = open(); expect(o.wait('q5', 1, 400)).toBe(true); const steam = [...o.sim.all('town')].find((t) => t.name === 'steam'); down(o, relicOf(o.sim, 'marchbook'), o.P.Pmap); o.go(10); expect(o.done('q5.b')).toBe(true); expect(stanceOf(o.sim, 0, 1)).toBe('truce'); expect(steam.favour?.[0]).toBe(undefined); expect(o.types()).toContain('bathbolt');
      o.go(250); expect(lines(o)).not.toContain('l4.barred'); o.sim.command({ type: 'watch', god: 0, x: o.P.Pspring.x, z: o.P.Pspring.z }); o.go(30); expect(lines(o).filter((l) => l === 'l4.barred')).toHaveLength(1);
    });
  });
  it('Bero laughs on the peak only if he got over his fear', () => { for (const flags of [{}, { beroBrave: 1 }]) { const o = begin('highfjell', { land: 'fjell', tribute: 0, unlocked: [], alignment: 0, flags }); o.go(5); o.put(named(o.sim, 'bero'), o.P.Ppeak); o.go(5); expect(o.done('summit')).toBe(!!flags.beroBrave); } });
  it('the gates open after the first loaf: the people carry the rest inside themselves', () => {
    const run = (n) => { const o = begin('highfjell'), high = [...o.sim.all('town')].find((t) => t.name === 'high'); o.over('q1', 'q2', 'q3'); o.minute(40); expect(o.wait('q4', 1)).toBe(true); for (let i = 0; i < n; i++) o.tell('setDown', { id: 1, god: 0, kind: 'pile', res: 'food', amount: 400, x: high.x + 5 * M, z: high.z + 14 * M }); o.go(10); high.god = 0; o.go(10); return o.state('q4'); };
    expect([run(0), run(1), run(2)]).toEqual([3, 2, 2]);
  });
  it('the neighbour speaks when the player looks there for a moment, not in passing', () => {
    const { sim, P, go, done } = begin('highfjell'); go(50); expect(done('neighbour')).toBe(false); const eye = (x) => sim.command({ type: 'watch', god: 0, x: P.Pquarrel.x + x * M, z: P.Pquarrel.z }); eye(10); go(10); eye(60); go(30); expect(done('neighbour')).toBe(false); eye(10); go(30); expect(done('neighbour')).toBe(true);
  });
  it('whoever lifts a sheep has Bero coming to the hut', () => {
    const { sim, P, go } = begin('highfjell'), bero = named(sim, 'bero'); go(20); const ewe = tagged(sim, 'ewe2'); sim.command({ type: 'hand', god: 0, x: ewe.x, z: ewe.z }); sim.command({ type: 'grab', god: 0, target: ewe.id }); go(900);
    expect(dist(bero.x, bero.z, P.Phut.x, P.Phut.z)).toBeLessThan(25 * M);
  });
});

it.each(['cove', 'fjell', 'highfjell'])('%s: the people of the scenes leave the land as it was, and a saved game goes on the same way', (land) => {
  const { sim, go } = begin(land); go(400); const copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim)))); for (const s of [sim, copy]) s.run(400); expect(copy.hash()).toBe(sim.hash());
  const def = LANDS[land]; for (const p of def.props) for (const k of [p.since, p.until]) if (k) expect(def.table.map((r) => r.id), k).toContain(k);
});
