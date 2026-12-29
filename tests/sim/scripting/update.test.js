// Saved games survive a newer version of their land: what is the same goes on where it was, the rest begins with what can be taken over.
import { describe, expect, it } from 'vitest';
import { t } from '../../../src/i18n/index.js';
import { LANDS } from '../../../src/sim/lands/index.js';
import { buildLand } from '../../../src/sim/scripting/land.js';
import { fingerprint } from '../../../src/sim/scripting/update.js';
import { loadGame, saveGame } from '../../../src/sim/serialize.js';
import { Sim } from '../../../src/sim/sim.js';
import { nonIntegers } from '../integerGuard.js';
import { WORLD } from './helper.js';

const release = (mission, id = 'updated') => (LANDS[id] = buildLand({ id, world: WORLD.replace('no="test"', `no="${id}"`), mission }));
const errors = (sim) => (sim.sys.script?.errors ?? []).map((e) => e.params?.what ?? e.code);
/** Play the old version for n ticks, save it, bring out the new one. @returns {any} plain JSON as in the storage */
function saved(before, after, n = 60, prepare = (/** @type {any} */ _sim) => {}) {
  const sim = new Sim({ land: release(before).id, seed: 3, options: { story: 1 } });
  prepare(sim); sim.run(n);
  const data = JSON.parse(JSON.stringify(saveGame(sim)));
  release(after);
  return data;
}
/** Two computers load the same save and play on, one of them saves in between. @returns {{ sim: any, events: any[] }} */
function goOn(data, n = 300, act = (/** @type {any} */ _sim) => {}) {
  const play = (again) => {
    let sim = loadGame(structuredClone(data));
    const hashes = [sim.hash()], events = [];
    act(sim);
    for (let i = 1; i <= n; i++) { sim.step(); events.push(...sim.events); if (i % 25 === 0) hashes.push(sim.hash()); if (again && i === 110) sim = loadGame(JSON.parse(JSON.stringify(saveGame(sim)))); }
    return { sim, events, hashes };
  }, a = play(false), b = play(true);
  expect(b.hashes).toEqual(a.hashes);
  expect(nonIntegers(JSON.parse(JSON.stringify(a.sim.sys)))).toEqual([]);
  return a;
}
const told = (events) => events.filter((e) => e.type === 'scriptUpdated').length;

const STORY = `
count_up = 0
name = "none"
LIMIT = 3
seen = []

@on("start")
def begin():
    set_flag("starts", flag("starts") + 1)
    answer = choice(good=(lambda: flag("g") == 1, line("flaum", de="Alt", en="Old")), evil=lambda: flag("b") == 1)
    say("mira", de="Alter Satz", en="Old line")
    set_flag("answered", 1)

@every("1s")
def beat():
    global count_up, name
    count_up += 1
    name = "beat"
    seen.append(count_up)
    set_flag("count", count_up)
    set_flag("seen", len(seen))
    set_flag("limit", LIMIT)

quest("q1", when=after(1), good=way(flag("never"), add_mana(1)), evil=way(count("impact", kind="rock") >= 9))
quest("q2", when=after(1), good=way(flag("two"), set_flag("won", 1)))
event("late", after("20s"), set_flag("late", 1))
`;

describe('the same program', () => {
  it('(a) comments, empty lines and the wording of texts change nothing: an open choice goes on and speaks the new words', () => {
    const next = `# A comment\n\n${STORY.replace('Alter Satz', 'Neuer Satz').replace('Old line', 'None').replace('"Alt", en="Old"', '"Neu", en="none"').replace('@every', '# another\n\n\n@every').replace('good=way(flag("two")', 'title=text(de="Zwei", en="Two"), good=way(flag("two")').replace('title=text(de="Zwei", en="Two"), ', '')}`;
    expect(fingerprint(next)).toBe(fingerprint(STORY));
    const data = saved(STORY, next), { sim, events } = goOn(data, 300, (s) => { s.gods[0].flags.g = 1; });
    expect([told(events), errors(sim), sim.gods[0].flags]).toEqual([0, [], expect.objectContaining({ starts: 1, answered: 1, count: 36, seen: 36, late: 1 })]);
    expect(events.find((e) => e.type === 'say' && e.who === 'mira').line).toEqual({ de: 'Neuer Satz', en: 'None' });
    // … exactly as if there had been no new version
    release(STORY);
    expect(goOn(data, 300, (s) => { s.gods[0].flags.g = 1; }).sim.hash()).toBe(sim.hash());
  });
  it('what a program does decides, not how it is written', () => {
    const same = [['say("mira", "a", "b")', 'say("mira",  "c", "b") # x'], ['say("mira", de=f"a {1}", en="b")', 'say("mira", de=f"z {1}", en="q")'], ['text("a", "b")', 'text("b", "b")'], ['"""a"""\nx = 1', '"""b"""\n\nx = 1']];
    const other = [['say("mira", "a", "b")', 'say("oda", "a", "b")'], ['x = "a"', 'x = "b"'], ['x = 1', 'x = 2'], ['x = 1', 'x = 1.0'], ['say("mira", de=f"a {1}", en="b")', 'say("mira", de=f"a {2}", en="b")'], ['print("a")', 'print("b")']];
    for (const [a, b] of same) expect([a, fingerprint(a) === fingerprint(b)]).toEqual([a, true]);
    for (const [a, b] of other) expect([a, fingerprint(a) === fingerprint(b)]).toEqual([a, false]);
  });
});

describe('another program', () => {
  it('(b) a new function: it runs, "start" does not come again, variables that functions change go along, the open choice is over', () => {
    const next = `${STORY.replace('LIMIT = 3', 'LIMIT = 5').replace('name = "none"', 'name = ["none"]')}\n@every("2s")\ndef more():\n    set_flag("more", flag("more") + 1)\n@on("scriptUpdated")\ndef news():\n    set_flag("news", 1)\n`;
    const { sim, events } = goOn(saved(STORY, next), 300, (s) => { s.gods[0].flags.g = 1; });
    expect([told(events), errors(sim)]).toEqual([1, []]);
    // Counted on from 6; the list and the constant are those of the new version
    expect(sim.gods[0].flags).toMatchObject({ starts: 1, count: 36, seen: 30, limit: 5, more: 15, news: 1, late: 1 });
    expect(sim.gods[0].flags.answered).toBe(undefined);
    expect([t('msg.scriptUpdated', null, 'de'), t('msg.scriptUpdated', null, 'en')].join()).not.toMatch(/msg\./);
  });
  it('(c) a quest that is gone drops out, a new one waits for its turn, the others keep what was counted', () => {
    const next = STORY.replace(/quest\("q1".*\n/, '').replace('flag("two"), set', 'count("impact", god="*") >= 3, set') + 'quest("q3", when=after("10s"), good=way(flag("three"), set_flag("third", 1)))\n';
    const data = saved(STORY, next);
    expect(Object.keys(data.state.sys.goals.rows)).toContain('q1.b');
    const { sim, events } = goOn(data, 300, (s) => { s.gods[0].flags.three = 1; }), { rows } = sim.sys.goals;
    expect([told(events), errors(sim), Object.keys(rows)]).toEqual([1, [], ['q2', 'q2.g', 'late', 'q3', 'q3.g']]);
    expect([rows.q2.s, rows['q2.g'].n, rows.q3.s, sim.gods[0].flags.third]).toEqual([1, [0], 2, 1]);
  });
  it('a way that is new belongs to its open quest at once, one of a finished quest stays closed', () => {
    const before = 'quest("q1", when=after(0), good=way(flag("a")))\nquest("q2", when=after(0), good=way(flag("b")))';
    const after = before.replace('flag("a"))', 'flag("a")), evil=way(count("impact", god="*") >= 1)').replace('flag("b"))', 'flag("b")), evil=way(flag("c"))');
    const { sim } = goOn(saved(before, after, 60, (s) => { s.gods[0].flags = { a: 1 }; }), 100, (s) => { s.gods[0].flags.c = 1; }), { rows } = sim.sys.goals;
    expect(['q1', 'q1.g', 'q1.b', 'q2', 'q2.g', 'q2.b'].map((id) => rows[id].s)).toEqual([2, 2, 3, 2, 3, 2]);
    expect([rows.q1.way, rows.q2.way]).toEqual(['q1.g', 'q2.b']);
  });
  it('counters go on when only the limit moves, and begin again when they mean something else, with functions or without', () => {
    const row = (cond) => `event("x", ${cond}, set_flag("x", 1))`, drop = (s) => { s.run(20); s.sys.goals.rows.x.n[0] = 4; };
    const flagOf = (cond) => goOn(saved(row('count("impact", god="*") >= 9'), row(cond), 20, drop), 40).sim.gods[0].flags?.x;
    expect(flagOf('count("impact", god="*") >= 4')).toBe(1);
    expect(flagOf('count("splash", god="*") >= 4')).toBe(undefined);
    // Four rocks are not four ticks of patience
    expect(flagOf('lasting(people("home") >= 1, "20s")')).toBe(undefined);
    // Saves from before the marks: the number of counters decides
    const old = saved(row('count("impact", god="*") >= 9'), row('all_of(count("impact", god="*") >= 4, count("splash", god="*") >= 0)'), 20, drop);
    delete old.story;
    expect(goOn(old, 40).sim.sys.goals.rows.x.n).toEqual([0, 0]);
  });
  it('counters that a deed of the land left in a row without any are no new version', () => {
    const story = 'event("x", time() < 0)\nevent("y", count("impact") >= 5)', data = saved(story, story, 20, (s) => { s.run(20); s.sys.goals.rows.x.n = [0, 0, 0, 0]; }), bare = structuredClone(data);
    delete bare.story;
    for (const d of [data, bare]) { const { sim, events } = goOn(d, 40); expect([told(events), sim.sys.goals.rows.x.n]).toEqual([0, [0, 0, 0, 0]]); }
  });
  it('functions that are all gone leave nothing behind, new ones begin', () => {
    const plain = 'event("late", after("20s"), set_flag("late", 1))', { sim, events } = goOn(saved(STORY, plain));
    expect([told(events), sim.sys.script, sim.gods[0].flags.late, sim.gods[0].flags.count]).toEqual([1, undefined, 1, 6]);
    const back = goOn(saved(plain, STORY));
    expect([errors(back.sim), back.sim.gods[0].flags.count]).toEqual([[], 30]);
  });
});

describe('(d) a damaged save', () => {
  it('a listener with a place and a radius is whole: r of its condition is no number of an object', () => {
    const story = '@on("impact", kind="rock", at="home", r=20)\ndef a():\n    set_flag("hit")\n', data = saved(story, story);
    const { sim } = goOn(data, 120);
    expect(errors(sim)).toEqual([]);
    // A number inside of such an object that leads nowhere is still found
    const listener = data.state.sys.script.vm.objs.find((e) => e.items?.some((i) => i?.o));
    listener.items.find((i) => i?.o).o.where = { r: 999 };
    expect(() => loadGame(data)).toThrow(/^Save game is damaged/);
  });
  it('is refused with a message of its own, whichever version it meets', () => {
    const next = `${STORY}\nx = 1\n`, whole = saved(STORY, STORY);
    const break_ = (change) => { const d = structuredClone(whole); change(d.state.sys); return d; };
    const wrong = [
      (s) => { s.script.vm = null; }, (s) => { s.script.vm.objs.length = 1; }, (s) => { s.script.vm.globals = {}; }, (s) => { s.script.vm.objs[0] = { t: 'zz' }; }, (s) => { s.script.vm.objs[0] = null; }, (s) => { s.script.carry = 5; }, (s) => { s.script.source = 7; }, (s) => { s.script = 'x'; },
    ], own = [(s) => { s.script.vm.tasks[0].frames[0].pc = 99999; }, (s) => { s.script.vm.tasks[0].frames[0].code = 77; }, (s) => { s.script.vm.globals = s.script.vm.globals.filter(([k]) => k !== '.on'); }];
    const quests = [(s) => { s.goals.rows = null; }, (s) => { s.goals.rows.q1 = 3; }, (s) => { s.goals.rows.q1.s = 9; }, (s) => { s.goals.rows['q1.b'].n = ['a']; }];
    for (const change of [...wrong, ...own]) expect(() => loadGame(break_(change))).toThrow(/^Save game is damaged: the state of the script/);
    for (const change of quests) expect(() => loadGame(break_(change))).toThrow(/^Save game is damaged: the state of the quests/);
    release(next);
    for (const change of wrong) expect(() => loadGame(break_(change))).toThrow(/^Save game is damaged/);
    // Its functions end anyway, so it does not matter where they stood
    expect(errors(goOn(break_(own[0])).sim)).toEqual([]);
  });
});
