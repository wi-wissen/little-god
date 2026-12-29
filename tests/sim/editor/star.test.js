// The example for several people: played to its endings by two and by four test players who only give commands, and alone.
import { describe, expect, it } from 'vitest';
import { GOALS } from '../../../src/sim/data/goals.js';
import { check } from '../../../src/sim/editor/check.js';
import { rivalsIn } from '../../../src/sim/editor/script.js';
import { starWorld } from '../../../src/sim/editor/star.js';
import { questsOf, resultOf } from '../../../src/sim/systems/goals.js';
import { loadGame, saveGame } from '../../../src/sim/serialize.js';
import { Player, replay } from '../../../scripts/play/player.js';
import { attend, carryRelic, places, rock, threaten, town } from '../../../scripts/play/story.js';
import { M, simOf } from './helper.js';

const state = starWorld({ name: 'Ein Stern für alle' }), LIMIT = 9000;
const H = (team) => ({ kind: 'human', team }), C = (team) => ({ kind: 'computer', team, mind: 'splendid', skill: 0 });

/** One of several at the table: what he knows and does is about his own god. */
class Guest extends Player {
  /** @param {any} sim @param {number} god @param {{ light: string, crumb: string, pot: string }} way g, b or - for each decision; pot also 'wait': he helps nobody */
  constructor(sim, god, way) { super(sim, { god, limit: LIMIT }); this.way = way; }
  get over() { return !!resultOf(this.sim, this.god) || this.sim.tick >= this.limit; }
  quests() { return questsOf(this.sim, this.god).filter((q) => !q.done); }
  turn() {
    const { sim, way } = this, P = places(this), open = this.quests().map((q) => q.id);
    if (open.includes('q1') && way.light === 'g') this.bringTree();
    if (open.includes('q1') && way.light === 'b') this.appoint(this.buildings('altar')[0]);
    if (sim.tick > 920 && !this.asked) {
      const { x, z } = town(this, 'crumb');
      if (way.crumb === 'g') attend(this, { x: x + 4 * M, z: z + 14 * M });
      if (way.crumb === 'b') threaten(this, { x: x - 4 * M, z: z + 12 * M });
      this.asked = way.crumb !== 'g' || sim.tick > 1800;
    }
    if (open.includes('q2') || (open.includes('goal') && way.pot === 'g')) {
      if (way.pot === 'g') this.hurl(rock(this, P.star_place, 20 * M), P.star_place.x, P.star_place.z);
      if (way.pot === 'b') carryRelic(this, 'pot', this.freeWall(this.buildings('altar')[0]));
    }
    this.wait(10);
  }
}

/** Everybody in turn until the land is decided. @returns {{ sim: any, guests: Guest[], log: any[], told: any[] }} */
function play(seats, ways) {
  const sim = simOf(state, { story: 1, ...(seats ? { seats } : {}) }), log = [], told = [];
  const guests = Object.keys(ways).map((god) => Object.assign(new Guest(sim, Number(god), ways[god]), { log, onStep: () => { for (const e of sim.events) if (['say', 'questDone', 'landWon', 'landLost', 'relicMoved', 'scriptError'].includes(e.type)) told.push({ ...e, tick: sim.tick }); } }));
  guests[0].wait(200);
  while (guests.some((g) => !g.over)) for (const g of guests) if (!g.over) g.turn();
  return { sim, guests, log, told };
}
const results = (sim) => sim.gods.map((g) => resultOf(sim, g.id));
const ways = (told, god) => told.filter((e) => e.type === 'questDone' && e.god === god && /^q/.test(e.id)).map((e) => `${e.id} ${e.way}`);
const no = (sim) => sim.def.no, heard = (told, god) => told.filter((e) => e.type === 'say' && e.god === god).map((e) => (typeof e.line === 'string' ? e.line : e.line.en));
const good = { light: 'g', crumb: 'g', pot: 'g' }, evil = { light: 'b', crumb: 'b', pot: 'b' };
/** Two more machines get the same commands, one of them loaded in the middle. */
function same({ sim, log }, seats) {
  const b = simOf(state, { story: 1, seats }), half = Math.trunc(sim.tick / 2);
  replay(b, log, half);
  const c = loadGame(JSON.parse(JSON.stringify(saveGame(b))));
  replay(b, log, sim.tick); replay(c, log, sim.tick);
  expect(b.hash()).toBe(sim.hash());
  expect(c.hash()).toBe(sim.hash());
}

describe('a star for everyone', () => {
  it('has nothing wrong with it, four seats for people, as far from the middle for each of them', () => {
    const sim = simOf(state);
    expect(check(state.world, sim)).toEqual([]);
    expect(sim.def.seats.map((s) => s.human)).toEqual([true, true, true, true]);
    expect(rivalsIn(state.world.things).map((t) => Math.hypot(t.x - 256 * M, t.z - 256 * M))).toEqual([116 * M, 116 * M, 116 * M]);
  });

  it('two people, one good, one evil: whoever keeps the pot wins, the other one loses', () => {
    const seats = [H(0), H(1), C(2), C(3)], game = play(seats, { 0: { ...good, pot: 'wait' }, 1: evil }), { sim, told } = game;
    expect(results(sim)).toEqual(['lost', 'won', 'lost', 'lost']);
    expect([ways(told, 0), ways(told, 1)]).toEqual([['q1 g'], ['q1 b', 'q2 b']]);
    expect([sim.gods[0].alignment > 0, sim.gods[1].alignment <= -350]).toEqual([true, true]);
    // Everybody hears of the star and of the theft (s1, the first line that stands in a say() of a quest), only one of them the ending
    for (const god of [0, 1]) expect(heard(told, god)).toEqual(expect.arrayContaining([`l${no(sim)}.starfall`, `l${no(sim)}.s1`]));
    expect([heard(told, 0).includes('any.lose'), heard(told, 1).includes(`l${no(sim)}.out.b1`), heard(told, 0).includes(`l${no(sim)}.out.b1`)]).toEqual([true, true, false]);
    // Talks of their own, with answers of their own
    expect([heard(told, 0), heard(told, 1)].map((l) => [l.includes('It sat down on the bench. The bench was old.'), l.some((s) => s.startsWith('Thank you, now we'))])).toEqual([[true, false], [false, true]]);
    expect(told.filter((e) => e.type === 'scriptError')).toEqual([]);
    same(game, seats);
  });

  it('four people, two ways, one of them mixed: soup for all, and everybody hears the ending he has earned', () => {
    const seats = [H(0), H(1), H(2), H(3)], game = play(seats, { 0: good, 1: { light: 'g', crumb: '-', pot: 'g' }, 2: { light: 'b', crumb: 'b', pot: 'g' }, 3: { light: 'b', crumb: '-', pot: 'g' } }), { sim, told } = game;
    expect(results(sim)).toEqual(['won', 'won', 'won', 'won']);
    expect([0, 1, 2, 3].map((g) => ways(told, g))).toEqual([['q1 g', 'q2 g'], ['q1 g', 'q2 g'], ['q1 b', 'q2 g'], ['q1 b', 'q2 g']]);
    expect([0, 1, 2, 3].map((g) => ['g1', 'n1', 'b1'].filter((s) => heard(told, g).includes(`l${no(sim)}.out.${s}`)).join())).toEqual(['g1', 'g1', 'n1', 'n1']);
    expect(told.filter((e) => e.type === 'say' && e.line === `l${no(sim)}.starfall`).map((e) => e.god)).toEqual([0, 1, 2, 3]);
    expect(sim.count('relic')).toBe(1);
    same(game, seats);
  });

  it('two against two: the pot of one of them wins for his ally, too', () => {
    const { sim, told } = play([H(0), H(1), H(0), H(1)], { 0: { ...evil, crumb: '-' }, 1: { ...good, pot: 'wait' }, 2: { ...good, crumb: '-', pot: 'wait' }, 3: { ...good, crumb: '-', pot: 'wait' } });
    expect(results(sim)).toEqual(['won', 'lost', 'won', 'lost']);
    expect(['out.b1', 'out.n1', 'out.g1'].map((s) => told.filter((e) => e.line === `l${no(sim)}.${s}`).map((e) => e.god))).toEqual([[0], [2], []]);
    // The farewell follows the alignment: the thief is evil with one quest and the pot (-35), his ally has helped only once (+20) and stays between the sides
    expect(sim.gods[0].alignment).toBeLessThanOrEqual(-GOALS.side); expect(sim.gods[2].alignment).toBeGreaterThan(150); expect(sim.gods[2].alignment).toBeLessThan(GOALS.side);
  });

  it('a stolen pot can be fetched back before the minute is over', () => {
    const sim = simOf(state, { story: 1, seats: [H(0), H(1), C(2), C(3)] }), a = new Guest(sim, 0, good), b = new Guest(sim, 1, evil), P = places(a);
    a.wait(3150);
    carryRelic(b, 'pot', b.freeWall(b.buildings('altar')[0])); a.wait(400);
    carryRelic(a, 'pot', P.star_place); a.wait(900);
    expect(results(sim)).toEqual(['', '', '', '']);
    for (let i = 0; i < 12 && !a.over; i++) { a.hurl(rock(a, P.star_place, 20 * M), P.star_place.x, P.star_place.z); a.wait(20); }
    expect(results(sim).slice(0, 2)).toEqual(['won', 'won']);
  });

  it.each([['g', good, 'won'], ['b', evil, 'won']])('alone from the editor, with computers in the other towns: %s', (side, way, want) => {
    const { sim, told, guests } = play(null, { 0: way });
    expect(sim.sys.goals.result).toBe(want);
    expect(heard(told, 0)).toContain(`l${no(sim)}.out.${side}1`);
    expect(ways(told, 0)).toEqual([`q1 ${side}`, `q2 ${side}`]);
    expect(guests[0].rejects).toEqual({});
    expect(sim.sys.script.errors).toEqual([]);
  });
});
