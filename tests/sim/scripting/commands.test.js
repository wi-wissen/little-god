// Every condition and every action of the engine has a command, every command its help; what they write down is what the engine reads.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DICTS, scriptErrorText } from '../../../src/i18n/index.js';
import { LANDS } from '../../../src/sim/lands/index.js';
import { LINES } from '../../../src/sim/data/lines.js';
import { Sim } from '../../../src/sim/sim.js';
import { ACTIONS } from '../../../src/sim/systems/goals/actions.js';
import { checkTable } from '../../../src/sim/systems/goals/check.js';
import { VALUES } from '../../../src/sim/systems/goals/values.js';
import { commandNames } from '../../../src/sim/scripting/api.js';
import { ALSO, DEEDS, QUESTIONS } from '../../../src/sim/scripting/ask.js';
import { SHAPE_NAMES } from '../../../src/sim/scripting/world.js';
import { SHAPES } from '../../../src/sim/terrain.js';
import { after, all, any, around, ask, calc, chain, deed, event, is, lasting, m, more, not, num, plan, row as done, s, sum } from '../conditions.js';
import { WORLD, land, mistake, sameTable } from './helper.js';
import { COVE } from './coveTable.js';

const PARTS = ['world', 'mission'], row = (mission, id) => land(mission).table.find((r) => r.id === id);
const cond = (code) => row(`event("x", ${code})`, 'x').if;
const bad = (mission, more) => { const e = mistake(() => land(mission, more)); return [e.code.replace('err.script.', ''), e.params?.what]; };

describe('commands', () => {
  it('there is one for every value, every action and every shape of the terrain', () => {
    const asked = new Set(Object.values(QUESTIONS).map((q) => q[0])), done = new Set([...Object.values(DEEDS).map((d) => d[0]), ...Object.values(ALSO)]);
    expect(Object.keys(VALUES).filter((v) => !asked.has(v))).toEqual([]);
    expect(Object.keys(ACTIONS).filter((a) => !done.has(a))).toEqual([]);
    expect([...asked].filter((v) => !VALUES[v])).toEqual([]);
    expect([...done].filter((a) => !ACTIONS[a])).toEqual([]);
    expect(Object.keys(SHAPES).filter((s) => s !== 'flat' && !SHAPE_NAMES.includes(s))).toEqual([]);
    const names = commandNames('mission');
    for (const n of [...Object.keys(QUESTIONS), ...Object.keys(DEEDS), ...Object.keys(ALSO)]) expect(names).toContain(n);
  });
  it('they take as many arguments as the engine does', () => {
    const count = (spec) => { const l = spec.split(' ').filter(Boolean); return [l.length, l.filter((p) => !p.endsWith('?')).length]; };
    for (const [name, [v, spec]] of Object.entries(QUESTIONS)) expect([name, count(spec)]).toEqual([name, count(VALUES[v].args)]);
    for (const [name, [a, spec]] of Object.entries(DEEDS)) expect([name, count(spec)]).toEqual([name, count(ACTIONS[a].args)]);
  });
  it('each has short help in German and English, and stands in docs/SKRIPTE.md; nothing else does', () => {
    const doc = readFileSync(new URL('../../../docs/SKRIPTE.md', import.meta.url), 'utf8'), want = PARTS.flatMap((p) => commandNames(p).map((n) => [p, n]));
    for (const [p, n] of want) {
      for (const lang of ['de', 'en']) for (const k of [`cmd.${p}.${n}`, `cmd.${p}.${n}.use`]) { expect([k, !!DICTS[lang][k]]).toEqual([k, true]); expect(DICTS[lang][k].length).toBeLessThan(160); }
      expect([n, new RegExp(`\\b${n}\\(|@${n}\\b`).test(doc)]).toEqual([n, true]);
    }
    expect(Object.keys(DICTS.en).filter((k) => k.startsWith('cmd.')).length).toBe(want.length * 2);
  });
  it('every mistake has a text of its own in both languages', () => {
    const src = ['api', 'args', 'ask', 'host', 'land', 'story', 'world'].map((f) => readFileSync(new URL(`../../../src/sim/scripting/${f}.js`, import.meta.url), 'utf8')).join();
    const codes = new Set([...src.matchAll(/gameError\('(\w+)'/g)].map((m) => m[1]));
    expect(codes.size).toBeGreaterThan(30);
    for (const c of codes) for (const l of ['de', 'en']) expect([c, !!DICTS[l][`err.script.game.${c}`]]).toEqual([c, true]);
    const e = mistake(() => land('x = 1\nquest("q1", good=way(flag("a") == 1, advice=line("russ", de="a", en="b")))'));
    expect(scriptErrorText(e).text).toMatch(/Flaum/);
    expect(e.line).toBe(2);
  });
});

describe('conditions', () => {
  it('are written down the way the engine reads them', () => {
    for (const [code, tree] of [
      ['near("relic:sign", "Pstair", 4) == 1', is(ask('near', 'relic:sign', 'Pstair', 4), '=', 1)],
      ['people("home") + 3 >= 2 * people("salt")', is(calc('+', ask('people', 'home'), num(3)), '>=', calc('*', num(2), ask('people', 'salt')))],
      ['3 < people("home")', is(ask('people', 'home'), '>', 3)],
      ['all_of(gone("salt"), any_of(raids() > 1, flag("a")))', all(ask('gone', 'salt'), any(is(ask('raids'), '>', 1), ask('flag', 'a')))],
      ['any_of(all_of(raids(), foes()), attacked())', any(all(ask('raids'), ask('foes')), ask('attacked'))],
      ['lasting(all_of(raids(), not done("goal")), "40s")', lasting(all(ask('raids'), not(done('goal'))), s(40))],
      ['not lasting(raids() == 1, 5)', not(lasting(is(ask('raids'), '=', 1), s(5)))],
      ['in_turn(raids() >= 1, any_of(foes() == 0, night()))', chain(ask('raids'), any(is(ask('foes'), '=', 0), ask('night')))],
      ['count("impact", kind="rock", at=(30, 40), r=12, by=0, flew=120) >= 2', is(around(event('impact', { kind: 'rock', by: '0', flew: '120' }), '(30,40)', 12), '>=', 2)],
      ['count("release", kind=["rock", "tree"], start=("Pa", 118), id=None)', event('release', { kind: 'rock|tree', from: 'Pa/118', id: 'undefined' })],
      ['total("groupJoins", "n", town="salt") >= 5', is(sum(event('groupJoins', { town: 'salt' }), 'n'), '>=', 5)],
      ['gained(people("home")) >= 5', is(more(ask('people', 'home')), '>=', 5)],
      ['built("*", ["home", "wall"], at="Pa", r=30) >= 2', is(around(ask('built', '*', 'home|wall'), 'Pa', 30), '>=', 2)],
      ['after("8m")', after(m(8))], ['time() >= "8m"', after(m(8))], ['since("goal") > 30', is(ask('since', 'goal'), '>', s(30))], ['since("goal") > time() - 60', is(ask('since', 'goal'), '>', calc('-', ask('time'), num(m(1))))],
      ['open_for("goal") >= 0', is(ask('open', 'goal'), '>=', 0)], ['time() < 0', is(ask('time'), '<', 0)],
    ]) expect([code, plan(cond(code))]).toEqual([code, plan(tree)]);
  });
  it('a condition for later is not true or false now, and says so', () => {
    expect(bad('event("x", raids() > 1 and foes() > 1)')).toEqual(['type', 'conditionTruth']);
    expect(bad('if night():\n    pass')).toEqual(['type', 'conditionTruth']);
    expect(bad('x = (raids() > 1) + 1')).toEqual(['game', 'conditionMath']);
    expect(bad('x = raids() > "a"')).toEqual(['game', 'conditionWith']);
  });
  it('nothing can be smuggled into them', () => {
    for (const code of ['people("a) = 1 or gone(b")', 'near("relic:sign", "P,1) or (", 4)', 'count("a{b", kind="rock")', 'count("a", kind="rock}")', 'done("a or b")', 'after("4m or 1")', 'deed("win(x)", 1)'])
      expect([code, bad(`event("x", ${code})`)[0]]).toEqual([code, 'game']);
    expect(bad('event("a b", win())')[0]).toBe('game');
  });
});

describe('quests', () => {
  it('one way is enough; a neutral one is marked and may not move the alignment', () => {
    const { table } = land('quest("q1", good=way(flag("a") == 1, neutral=True))');
    expect(table.map((r) => [r.id, r.even])).toEqual([['q1', undefined], ['q1.g', 1]]);
    expect(bad('quest("q1", good=way(flag("a") == 1, add_alignment(1), neutral=True))')).toEqual(['game', 'sense']);
  });
  it('Flaum always advises the good way, Ruß always the evil one', () => {
    const q = (good, evil) => `quest("q1", good=way(flag("a") == 1${good}), evil=way(flag("b") == 1${evil}))`, tip = (who) => `, advice=line("${who}", de="Tu es", en="Do it")`;
    expect(land(q(tip('flaum'), tip('russ'))).lines).toEqual({ 'ltest.q1.f': 'flaum', 'ltest.q1.r': 'russ' });
    expect(bad(q(tip('russ'), ''))).toEqual(['game', 'advice']);
    expect(bad(q('', tip('flaum')))).toEqual(['game', 'advice']);
    expect(bad(q(', add_alignment(-1)', ''))).toEqual(['game', 'sense']);
    expect(bad(q('', ', add_alignment(2)'))).toEqual(['game', 'sense']);
    const wait = (good, evil) => `@on("start")\ndef f():\n    choice(good=(lambda: False, line("${good}", de="a", en="b")), evil=(lambda: False, line("${evil}", de="a", en="b")))`;
    for (const [good, evil, code] of [['flaum', 'russ', []], ['russ', 'russ', ['advice']], ['flaum', 'flaum', ['advice']]]) {
      const sim = new Sim({ land: land(wait(good, evil)).id, options: { story: 1 } });
      sim.run(3);
      expect(sim.sys.script.errors.map((e) => e.params.what)).toEqual(code);
    }
  });
  it('the whole campaign keeps to it', () => {
    for (const id in LINES) { const m = /^l\w+\.q\d+\.([fr])$/.exec(id); if (m) expect([id, LINES[id]]).toEqual([id, m[1] === 'f' ? 'flaum' : 'russ']); }
  });
  it('texts are needed in both languages and end up in the land', () => {
    expect(bad('say("mira", de="Hallo")')).toEqual(['game', 'bothLanguages']);
    const l = land('event("x", say("mira", de="Hallo", en="Hello"), when=after(5))\nstep("t1", flag("a") == 1, title=text(de="Los", en="Go"), line=line("flaum", de="Komm", en="Come"))');
    expect(l.texts).toEqual({ de: { 'ltest.s1': 'Hallo', 'ltest.t1.name': 'Los', 'ltest.t1': 'Komm' }, en: { 'ltest.s1': 'Hello', 'ltest.t1.name': 'Go', 'ltest.t1': 'Come' } });
    expect(l.table[0]).toEqual({ id: 'x', when: after(s(5)), do: [deed('say', 'ltest.s1')] });
    expect(bad('say("l1.nothing")')).toEqual(['game', 'noLine']);
  });
  it('mistakes are found while the script is read', () => {
    for (const [code, what] of [
      ['quest("q1")', 'noWay'], ['quest("x", good=way(raids()))', 'rowId'], ['event("q1", win())', 'rowId'], ['event("a", win())\nevent("a", win())', 'twice'], ['wait(1)', 'onlyInside'],
      ['give("home", "gold", 5)', 'choice'], ['unlock("moon")', 'choice'], ['spawn("king", "Pa")', 'choice'], ['near("rock", (1, 2, 3), 4)', 'spot'], ['people("home", god=-1)', 'noGod'], ['deed("dance")', 'noDeed'],
      ['set_weather("frogs")', 'choice'], ['arrive("home", 5000, "Pa")', 'range'], ['hint("q7", at="Pa")', 'noRow'], ['x = @on', undefined],
    ]) expect([code, bad(code)[1]]).toEqual([code, what]);
    expect(bad('spawn("wood", "Pa")')[0]).toBe('argMissing');
    expect(bad('town = place("a", 1, 2)')[0]).toBe('nameUnknown');
  });
});

describe('land 2 as a script', () => {
  it('says exactly what its table said, and the check of the engine finds nothing', () => {
    sameTable(LANDS.cove.table, COVE);
    expect(checkTable(new Sim({ land: 'cove', options: { story: 1 } }))).toEqual([]);
    expect(LANDS.cove.script.on).toBe(false);
  });
  it('needs no state: old saves fit', () => {
    const sim = new Sim({ land: 'cove', options: { story: 1 } });
    expect(sim.sys.script).toBe(undefined);
    expect(sim.cache.script).toBe(undefined);
  });
});

describe('docs/SKRIPTE.md', () => {
  it('its examples work as they stand there', () => {
    const doc = readFileSync(new URL('../../../docs/SKRIPTE.md', import.meta.url), 'utf8'), codes = [...doc.matchAll(/```python\n([\s\S]*?)```/g)].map((m) => m[1]);
    expect(codes.length).toBe(4);
    for (const [i, code] of codes.entries()) {
      const sim = new Sim({ land: land(code, { world: WORLD.replace('no="test"', `no="doc${i}"`) }).id, seed: 2, options: { story: 1 } });
      expect(checkTable(sim).filter((l) => !/(line|\.ask) is missing/.test(l))).toEqual([]);
      sim.run(3100);
      expect(sim.sys.script?.errors ?? []).toEqual([]);
    }
  });
});
