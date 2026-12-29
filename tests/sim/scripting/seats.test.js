// Stories for several people: questions and deeds with god=, results of everybody (options.seats, see tests/sim/seats.test.js).
import { afterAll, describe, expect, it } from 'vitest';
import { LANDS } from '../../../src/sim/lands/index.js';
import { loadGame, saveGame } from '../../../src/sim/serialize.js';
import { Sim } from '../../../src/sim/sim.js';
import { checkTable } from '../../../src/sim/systems/goals/check.js';
import { propsOf, questsOf, resultOf } from '../../../src/sim/systems/goals.js';
import { landLike } from '../../../src/sim/scripting/land.js';
import { townOf } from '../../../src/sim/town.js';
import { WORLD, land, printed } from './helper.js';

const H = (o = {}) => ({ kind: 'human', ...o }), C = (o = {}) => ({ kind: 'computer', ...o });
const PAIR = [H({ team: 0 }), H({ team: 1 })], made = [];
/** The free land with a story that decides itself (free: 0) */
function game(mission, seats = PAIR) {
  const { table, lines, texts, acts, script, no } = land(mission, { world: WORLD.replace('no="test"', `no="seats${made.length}"`) }), id = `shared${made.length}`;
  made.push(id);
  LANDS[id] = landLike(LANDS.skirmish, { table, lines, texts, acts, script, no, free: 0 });
  return new Sim({ land: id, seed: 4, options: { seats, story: 1 } });
}
afterAll(() => { for (const id of made) delete LANDS[id]; });
const run = (sim, n) => { const seen = []; for (let i = 0; i < n; i++) { sim.step(); seen.push(...sim.events); } return seen; };
const errors = (sim) => (sim.sys.script?.errors ?? []).map((e) => e.params?.what ?? e.code);
const results = (sim) => sim.gods.map((g) => resultOf(sim, g.id));

describe('conditions and deeds with god=', () => {
  it('look at the towns, the mana and the flags of that god, and change them', () => {
    const sim = game('event("a", all_of(people("town", god=1) >= 1, flag("b", god=1) == 2, mana(god=1) >= 900), give("town", "ore", 77, god=1), add_alignment(-5, god=1), set_flag("seen", god=1))\nevent("c", flag("b") == 2, set_flag("c"))');
    expect(checkTable(sim).filter((l) => !/line/.test(l))).toEqual([]);
    const ore = () => sim.gods.map((g) => townOf(sim, g.id).stock.ore), before = ore();
    sim.gods[1].mana = 1000; run(sim, 20);
    expect(sim.gods[1].flags?.seen).toBe(undefined);
    sim.gods[1].flags = { b: 2 }; run(sim, 20);
    expect(ore()).toEqual([before[0], before[1] + 77]);
    // Event c asks nobody in particular: it is for each of them, and only god 1 has the flag
    expect(sim.gods.map((g) => [g.flags?.seen ?? 0, g.flags?.c ?? 0])).toEqual([[0, 0], [1, 1]]);
    expect(sim.gods.map((g) => g.alignment)).toEqual([0, -50]);
  });
  it('town:1 is the town of another god, and a line reaches only the one it is for', () => {
    const sim = game('event("a", people("town:1") == people("town", god=1), say("mira", de="Du", en="You", god=1), when=after(1))\nevent("b", people("town:0", god=1) == people("town"), look_at("town", god=1), when=after(1))');
    const seen = run(sim, 30), home = townOf(sim, 1);
    expect(seen.filter((e) => e.type === 'say').map((e) => e.god)).toEqual([1]);
    expect(seen.find((e) => e.type === 'look')).toMatchObject({ god: 1, x: home.x, z: home.z });
  });
  it('idle and raids are counted for every person at the table', () => {
    const sim = game('event("a", idle(god=1) >= 4, set_flag("slow", god=1))\nevent("b", idle() >= 4, set_flag("slow"))\nevent("c", raids(god=1) >= 1, set_flag("war", god=1), until=raids() >= 1)');
    for (let i = 0; i < 60; i++) { if (i % 10 === 0) sim.gods[0].hand.x += 1000; sim.step(); }
    expect(sim.gods.map((g) => g.flags?.slow ?? 0)).toEqual([0, 1]);
    sim.emit('warning', { god: 1, in: 100 }); sim.sys.goals.seats[1].raids = 1; run(sim, 10);
    expect(sim.gods.map((g) => g.flags?.war ?? 0)).toEqual([0, 1]);
  });
  it('works for functions as well: questions, deeds, objects of towns', () => {
    const sim = game('@on("start")\ndef a():\n    set_flag("n", people("town", god=1), god=1)\n    t = town(god=1)\n    print(t.people == people("town", god=1), t == town(), t.god, town().god)\n    add_mana(500, god=1)\n    say("mira", de="Du", en="You", god=1)\n    give(t, "wood", 50)');
    const wood = townOf(sim, 1).stock.wood, mana = sim.gods[1].mana, seen = run(sim, 3);
    expect(errors(sim)).toEqual([]);
    expect(sim.gods[1].flags.n).toBe([...sim.all('person')].filter((p) => p.town === townOf(sim, 1).id).length);
    expect(printed(sim)[0]).toMatch(/^True False 1 0/);
    expect(sim.gods[1].mana - mana).toBeGreaterThanOrEqual(450);
    expect(townOf(sim, 1).stock.wood).toBe(wood + 50);
    expect(seen.filter((e) => e.type === 'say').map((e) => e.god)).toEqual([1]);
  });
  it('a god who is not there is a mistake in a function and nothing in a condition', () => {
    const sim = game('@on("start")\ndef a():\n    add_mana(5, god=7)\nevent("x", people("town", god=7) >= 1, set_flag("no"))');
    run(sim, 20);
    expect(errors(sim)).toEqual(['noGod']);
    expect(sim.gods[0].flags?.no).toBe(undefined);
    expect(checkTable(sim).join()).toMatch(/7/);
  });
});

describe('the end of a story for several people', () => {
  it('win(god=1) is the victory of that god and the defeat of the other', () => {
    const sim = game('event("a", flag("go", god=1), win(god=1))');
    run(sim, 20); expect(results(sim)).toEqual(['', '']);
    sim.gods[1].flags = { go: 1 };
    const seen = run(sim, 20);
    expect(results(sim)).toEqual(['lost', 'won']);
    expect(sim.sys.goals.result).toBe('');
    expect(seen.filter((e) => e.type === 'landWon' || e.type === 'landLost').map((e) => [e.type, e.god])).toEqual([['landLost', 0], ['landWon', 1]]);
    run(sim, 100); expect(results(sim)).toEqual(['lost', 'won']);
  });
  it('allies win together, and lose() leaves the rest at the table', () => {
    const seats = [H({ team: 0 }), H({ team: 1 }), H({ team: 0 }), C({ team: 2 })];
    const a = game('event("a", after(1), win(god=2))', seats); run(a, 20);
    expect(results(a)).toEqual(['won', 'lost', 'won', 'lost']);
    const b = game('event("a", after(1), lose(god=1))\nevent("b", after(3), lose(god=3))', seats); run(b, 20);
    expect(results(b)).toEqual(['', 'lost', '', '']);
    run(b, 20); expect(results(b)).toEqual(['won', 'lost', 'won', 'lost']);
  });
  it('is the same after loading in the middle, and in a second run', () => {
    const story = '@every("1s")\ndef a():\n    set_flag("n", flag("n", god=1) + 1, god=1)\n@on("start")\ndef b():\n    pass\n@on("say", god="*")\ndef c():\n    set_flag("heard")\nevent("a", lasting(people("town", god=1) >= 1, 3), say("mira", de="Du", en="You", god=1), add_mana(9, god=1))';
    const one = game(story); run(one, 25);
    const two = loadGame(saveGame(one));
    run(one, 60); run(two, 60);
    expect(two.hash()).toBe(one.hash());
    expect([errors(one), one.gods[1].flags.n > 5, one.sys.goals.rows.a.s, one.gods[0].flags?.heard]).toEqual([[], true, 2, 1]);
  });
  it('alone, nothing is kept for other gods', () => {
    const sim = new Sim({ land: 'cove', options: { story: 1 } }); run(sim, 30);
    expect('seats' in sim.sys.goals).toBe(false);
  });
});

describe('everybody has quests of his own', () => {
  const flag = (sim, god, name, n = 1) => { sim.gods[god].flags = { ...sim.gods[god].flags, [name]: n }; };
  const of = (seen, ...types) => seen.filter((e) => types.includes(e.type)), tribute = (sim) => sim.gods.map((g) => g.tribute);
  const QUEST = `quest("q1", when=after(1), title=text(de="A", en="A"), ask=line("mira", de="Na?", en="Well?"),
      good=way(flag("kind") == 1, give_tribute(500), add_alignment(3), line=line("mira", de="Gut", en="Good")),
      evil=way(flag("mean") == 1, give_tribute(700), add_alignment(-3), line=line("oda", de="Weh", en="Ouch")))
event("after", done("q1"), say("bero", de="Danke", en="Thanks"), when=after(1))
step("t1", flag("step") == 1, give_tribute(50, kind="bronze"), line=line("flaum", de="Los", en="Go"))
`;
  const state = (sim, god) => questsOf(sim, god).map((q) => [q.id, q.state, q.way]);

  it('open, done and paid for each of them, and every event says whose it is', () => {
    const sim = game(QUEST), first = run(sim, 20), before = tribute(sim);
    expect(of(first, 'questNew').map((e) => [e.id, e.god])).toEqual([['t1', 0], ['t1', 1], ['q1', 0], ['q1', 1]]);
    expect(of(first, 'say').map((e) => e.god).sort()).toEqual([0, 0, 1, 1]);
    flag(sim, 1, 'mean');
    const one = run(sim, 20);
    expect(state(sim, 0)).toEqual([['q1', 'active', ''], ['t1', 'active', '']]);
    expect(state(sim, 1)).toEqual([['q1', 'done', 'b'], ['t1', 'active', '']]);
    expect([...new Set(of(one, 'questDone', 'say', 'tribute').map((e) => e.god))]).toEqual([1]);
    expect(of(one, 'say').map((e) => e.who)).toEqual(['oda', 'bero']);
    expect([tribute(sim)[0] - before[0], tribute(sim)[1] - before[1] >= 700, sim.gods[0].alignment, sim.gods[1].alignment]).toEqual([0, true, 0, -30]);
    flag(sim, 0, 'kind'); flag(sim, 0, 'step');
    const two = run(sim, 20);
    expect(of(two, 'questDone').map((e) => [e.id, e.way, e.god])).toEqual([['q1', 'g', 0], ['t1', '', 0]]);
    expect(state(sim, 0)).toEqual([['q1', 'done', 'g'], ['t1', 'done', '']]);
    expect(state(sim, 1)[1]).toEqual(['t1', 'active', '']);
  });
  it('two machines agree in every tick, one of them loaded in the middle, with different states of the quests', () => {
    const a = game(QUEST), b = new Sim({ land: a.land, seed: 4, options: { seats: PAIR, story: 1 } });
    let c = null;
    for (let i = 0; i < 90; i++) {
      for (const s of [a, b, c]) if (s) { if (i === 12) flag(s, 1, 'mean'); if (i === 50) flag(s, 0, 'step'); if (i === 70) flag(s, 0, 'kind'); s.step(); }
      expect(b.hash()).toBe(a.hash());
      if (c) expect(c.hash()).toBe(a.hash());
      if (i === 40) { expect(state(a, 0)).not.toEqual(state(a, 1)); c = loadGame(JSON.parse(JSON.stringify(saveGame(a)))); }
    }
    expect([state(c, 0), state(c, 1)]).toEqual([[['q1', 'done', 'g'], ['t1', 'done', '']], [['q1', 'done', 'b'], ['t1', 'active', '']]]);
  });
  it('a game saved when only god 0 had quests: the others begin now, he keeps his', () => {
    const sim = game(QUEST); run(sim, 10); flag(sim, 0, 'kind'); run(sim, 10);
    const old = saveGame(sim);
    for (const k of ['rows', 'any', 'spoken']) delete old.state.sys.goals.seats[1][k];
    const now = loadGame(old); run(now, 20);
    expect([state(now, 0)[0], state(now, 1)[0]]).toEqual([['q1', 'done', 'g'], ['q1', 'active', '']]);
  });
  it('what changes the world happens once, for whoever is first; everybody hears of it and gets a share', () => {
    const sim = game('event("a", flag("go") == 1, spawn("relic:sign", (256, 256)), set_weather("rain"), give_tribute(100), give("town", "ore", 7), say("mira", de="Da", en="There"))');
    run(sim, 20);
    const ore = () => sim.gods.map((g) => townOf(sim, g.id).stock.ore), before = ore();
    flag(sim, 1, 'go');
    const seen = run(sim, 20);
    flag(sim, 0, 'go');
    const later = run(sim, 40);
    expect([sim.count('relic'), of([...seen, ...later], 'weather').length, of([...seen, ...later], 'say').map((e) => e.god)]).toEqual([1, 1, [0, 1]]);
    expect(ore().map((n, i) => n - before[i])).toEqual([7, 7]);
    expect(of([...seen, ...later], 'tribute').filter((e) => e.reason === 'event').map((e) => [e.god, e.amount])).toEqual([[0, 100], [1, 100]]);
  });
  it('… also when a quest does it, and god="*" is for all of them', () => {
    const sim = game('quest("q1", spawn("wood", (256, 256), 300), when=after(1), good=way(flag("a") == 1, spawn("fire", (250, 250)), set_flag("all", god="*"), set_flag("own")))'), piles = sim.count('pile');
    run(sim, 20);
    expect(sim.count('pile') - piles).toBe(1);
    flag(sim, 1, 'a'); run(sim, 10);
    expect(sim.gods.map((g) => [g.flags?.all ?? 0, g.flags?.own ?? 0])).toEqual([[1, 0], [1, 1]]);
    expect(checkTable(sim).filter((l) => /god/.test(l))).toEqual([]);
  });
  it('done(…, god=1) asks for somebody else', () => {
    const sim = game('event("b", flag("x") == 1)\nevent("c", done("b", god=1), set_flag("saw"))\n@every("1s")\ndef f():\n    print(done("b"), done("b", god=1))');
    flag(sim, 1, 'x'); run(sim, 30);
    expect(sim.gods.map((g) => g.flags?.saw)).toEqual([1, 1]);
    expect(printed(sim).at(-1)).toBe('False True');
  });
  it('boats leave when anybody has done what they wait for', () => {
    const sim = game('event("sail", flag("x") == 1)');
    Object.defineProperty(LANDS[sim.land], 'props', { value: [{ type: 'boat', x: 0, z: 0, until: 'sail' }], configurable: true });
    run(sim, 10); expect(propsOf(sim)).toHaveLength(1);
    flag(sim, 1, 'x'); run(sim, 10); expect(propsOf(sim)).toHaveLength(0);
  });
  it('… and come when anybody has done what brings them, written in a script', () => {
    const def = land('event("sail", flag("x") == 1)\nevent("home", flag("y") == 1)', { world: `${WORLD}\nprop("boat", (10, 10), 0, since="sail", until="home")` }), sim = new Sim({ land: def.id, seed: 3, options: { story: 1 } });
    expect(propsOf(sim)).toHaveLength(0);
    flag(sim, 0, 'x'); run(sim, 10); expect(propsOf(sim).map((p) => p.type)).toEqual(['boat']);
    flag(sim, 0, 'y'); run(sim, 10); expect(propsOf(sim)).toHaveLength(0);
  });
  it('a computer at the first place has no quests, the person at the second one has', () => {
    const sim = game(QUEST, [C({ team: 0 }), H({ team: 1 })]), seen = run(sim, 20);
    expect([...new Set(of(seen, 'questNew', 'say').map((e) => e.god))]).toEqual([1]);
    flag(sim, 1, 'kind'); run(sim, 20);
    expect([questsOf(sim, 0), state(sim, 1)[0]]).toEqual([[], ['q1', 'done', 'g']]);
  });
});

describe('the end for one or for all', () => {
  const GOAL = (win) => `objective("goal", flag("done") == 1, ${win})`;
  it('whoever has reached his goal wins, the others lose; win(god="*") is for everybody', () => {
    for (const [win, want] of [['win()', ['lost', 'won']], ['win(god="*")', ['won', 'won']], ['lose()', ['won', 'lost']], ['lose(god="*")', ['lost', 'lost']]]) {
      const sim = game(GOAL(win)); run(sim, 10); expect(results(sim)).toEqual(['', '']);
      sim.gods[1].flags = { done: 1 }; run(sim, 10);
      expect([win, results(sim)]).toEqual([win, want]);
    }
  });
  it('those who get there in the same moment win or lose together', () => {
    for (const [mission, want] of [['objective("hold", after(1), win())', 'won'], ['event("a", after(1), lose())', 'lost'], ['event("a", after(1), set_weather("rain"), lose())', 'lost'], ['@every("1s")\ndef f():\n    win()', 'won']]) {
      const sim = game(mission); run(sim, 30);
      expect([mission, results(sim)]).toEqual([mission, [want, want]]);
    }
  });
});

describe('functions with several people', () => {
  it('one that somebody has started is about him, one that nobody has started is about everybody', () => {
    const sim = game('@on("sung")\ndef a(e):\n    add_alignment(-5)\n    set_flag("n", people("home"))\n    say("mira", de="Du", en="You")\n@every("2s")\ndef b():\n    say("oda", de="Alle", en="All")\n    spawn("wood", (256, 256), 50)'), piles = sim.count('pile');
    run(sim, 5);
    // An event of the world that comes from god 1
    const step = sim.systems.find((s) => s.id === 'script'); sim.events = [{ type: 'sung', god: 1 }]; step.tick(sim);
    const said = of1(sim.events);
    expect(said).toEqual([['mira', 1]]);
    expect(sim.gods.map((g) => g.alignment)).toEqual([0, -50]);
    expect(of1(run(sim, 17))).toEqual([['oda', 0], ['oda', 1]]);
    expect(sim.count('pile') - piles).toBe(1);
    expect(errors(sim)).toEqual([]);
  });
  const of1 = (events) => events.filter((e) => e.type === 'say').map((e) => [e.who, e.god]);
  it('each=True: a talk with everybody, each with an answer of his own; saved in between', () => {
    const sim = game('@on("start", each=True)\ndef a():\n    r = choice(good=(lambda: flag("yes") == 1, line("flaum", de="Ja", en="Yes")), evil=(lambda: flag("no") == 1, line("russ", de="Nein", en="No")))\n    set_flag("good" if r == "good" else "evil")\n    say("mira", de="Aha", en="I see")');
    expect(of1(run(sim, 5))).toEqual([['flaum', 0], ['russ', 0], ['flaum', 1], ['russ', 1]]);
    sim.gods[1].flags = { no: 1 };
    const two = loadGame(saveGame(sim));
    for (const s of [sim, two]) { expect(of1(run(s, 20))).toEqual([['mira', 1]]); s.gods[0].flags = { yes: 1 }; expect(of1(run(s, 20))).toEqual([['mira', 0]]); }
    expect(two.hash()).toBe(sim.hash());
    expect(sim.gods.map((g) => g.flags)).toEqual([{ yes: 1, good: 1 }, { no: 1, evil: 1 }]);
    expect(errors(sim)).toEqual([]);
  });
  it('alone each=True changes nothing', () => {
    const sim = game('@every("1s", each=True)\ndef a():\n    set_flag("n", flag("n") + 1)', [H({ team: 0 }), C({ team: 1 })]);
    run(sim, 35);
    expect([sim.gods[0].flags.n, sim.gods[1].flags?.n]).toEqual([3, undefined]);
  });
});
