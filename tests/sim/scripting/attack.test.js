// Scripts that try to stop, fill or break a game (docs/SKRIPTE.md, "Grenzen"). Each of these did so once.
import { describe, expect, it } from 'vitest';
import { SCRIPTS } from '../../../src/sim/data/scripts.js';
import { loadGame, saveGame } from '../../../src/sim/serialize.js';
import { suggest } from '../../../src/script/errors.js';
import { land, mistake, play, printed } from './helper.js';

const start = (body) => `import random\n@on("start")\ndef f():\n    ${body.replaceAll('\n', '\n    ')}`;
const error = (sim) => sim.sys.script.errors[0];
/** A game that was saved is the same game, and stays it. */
function sound(sim) {
  const copy = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
  expect(copy.hash()).toBe(sim.hash());
  sim.run(20); copy.run(20);
  expect(copy.hash()).toBe(sim.hash());
}

describe('time', () => {
  it.each([
    ['copies of dictionaries', 'd = {i: i for i in range(5000)}\nwhile True:\n    e = dict(d)\n    e.update(d)\n    e = d.copy()'],
    ['named arguments', 'd = {str(i): 1 for i in range(9000)}\nwhile True:\n    e = dict(**d)'],
    ['looking through lists', 'x = list(range(15000))\nwhile True:\n    x.index(14999)\n    x.count(3)\n    x.reverse()'],
    ['shuffling', 'x = list(range(9000))\nwhile True:\n    random.shuffle(x)'],
    ['writing out large numbers', 'x = 7 ** 9000\nwhile True:\n    y = str(x)'],
    ['dividing large numbers', 'x = 3 ** 5000\nwhile True:\n    y = (x * x) % (x - 1)'],
    ['an endless iterator', 'x = list(iter(range(10 ** 12)))'],
    ['patterns in texts', 'x = "1" * 300000\ny = float(x + "x")'],
    ['patterns in formats', 'x = "%" + "0" * 200000\ny = x % 1'],
    ['rounding far beyond', 'print(round(1.5, -10 ** 9), round(1234567, -10 ** 9))'],
  ])('%s', (_, body) => {
    const sim = play(start(body)), t = performance.now();
    sim.run(100);
    expect(performance.now() - t).toBeLessThan(4000);
    expect(error(sim)?.code).not.toBe('err.script.internal');
  });
  it('rounding, dividing and splitting still give what Python gives', () => {
    const sim = play(start('print(round(1.5, -400), round(1234567, -30), round(1234567, -3), round(-15, -1))\nprint(float("1."), float(".5e1"), "a  b c ".split(None, 1), "%05d|%-5d|%+.1f" % (7, 7, 2))\nprint(f"{1234567:,}|{12:,}|{10 ** 20:,}|{1234.5:,.1f}")'));
    sim.run(2);
    expect(printed(sim)).toEqual(['0.0 0 1235000 -20', "1.0 5.0 ['a', 'b c'] 00007|7    |+2.0", '1,234,567|12|100,000,000,000,000,000,000|1,234.5']);
  });
});

describe('room', () => {
  it('goods beyond all measure', () => {
    for (const c of ['spawn("food", "stone", 10 ** 9)', 'give("home", "food", 10 ** 9)']) { const sim = play(start(c)); sim.run(3); expect([c, error(sim).params.what]).toEqual([c, 'range']); }
    expect(mistake(() => land('event("a", give("home", "food", 10 ** 9))')).params.what).toBe('range');
  });
  it('people and flags without end', () => {
    const many = play(start('while True:\n    arrive("home", 60, "stone")'));
    for (let i = 0; i < 100 && !error(many); i++) many.step();
    expect(error(many).params.what).toBe('full');
    expect(many.count('person')).toBeLessThan(SCRIPTS.folk + 100);
    const flags = play(start('i = 0\nwhile True:\n    i += 1\n    set_flag("f" + str(i))'));
    flags.run(400);
    expect([error(flags).params.what, Object.keys(flags.gods[0].flags).length]).toEqual(['memory', SCRIPTS.flags]);
  });
  it('… nor from the table, which has no budget', () => {
    const sim = play('for i in range(100):\n    event("e" + str(i), arrive("home", 60, "stone"), again="1s")');
    sim.run(20);
    expect(sim.count('person')).toBeLessThan(SCRIPTS.folk + 100);
    const size = (body) => mistake(() => land(body)).params;
    expect(size('for i in range(9999):\n    event("e" + str(i), night())')).toEqual({ what: 'table', part: 'rows', max: SCRIPTS.rows });
    expect(size('event("e", *[arrive("home", 60, "stone")] * 9999)').part).toBe('deeds');
    expect(size('for i in range(99):\n    event("e" + str(i), near("tree", "home", 1000) > 5000)').part).toBe('parts');
  });
});

describe('words of JavaScript', () => {
  it('are no rows and no places', () => {
    for (const n of ['constructor', 'toString', '__proto__', 'valueOf']) {
      expect(mistake(() => land(`event("${n}", night())`)).params.what, n).toBe('rowId');
      const table = play(`event("a", spawn("rock", "${n}"), arrive("home", 2, "${n}"))\nevent("b", gained(height("${n}")) > 3, when=after("1s"))\nevent("c", gained(flag("${n}")) > 3)`), now = play(start(`spawn("rock", "${n}")\narrive("home", 2, "${n}")\nprint(height("${n}"), flag("${n}"))`));
      for (const sim of [table, now]) { sim.run(20); for (const e of sim.entities.values()) expect([n, Number.isInteger(e.x), Number.isInteger(e.z)]).toEqual([n, true, true]); sound(sim); }
      expect(printed(now)).toEqual(['0 0']);
    }
  });
});

describe('the state', () => {
  it('holds whole numbers, whatever a condition calculates', () => {
    const sim = play(`event("a", gained(mana()${' * 1000000000'.repeat(40)}) > 5, add_mana(3), when=after("1s"))\nevent("m", add_mana(1), again="1s")`);
    sim.run(60);
    sound(sim);
  });
  it('knows nothing of what a browser says to an error of its own', () => {
    const own = play('@every("1s")\ndef f():\n    raids()');
    own.cache.script.vm.natives.raids = () => { throw new TypeError('Firefox and Chrome put this differently'); };
    own.run(15);
    expect(error(own)).toMatchObject({ code: 'err.script.internal', params: { message: '?' } });
  });
});

it('"Did you mean …?" names the more plausible word', () => {
  const all = ['far', 'near', 'fear', 'wait', 'win', 'lose', 'say', 'town'];
  expect(['nar', 'ner', 'fr', 'feer', 'wni', 'sya', 'twon', 'xyz'].map((w) => suggest(w, all))).toEqual(['near', 'near', 'far', 'fear', 'win', 'say', 'town', null]);
  expect(mistake(() => land('event("a", nar("creature", "home", 5) == 1)')).params.suggestion).toBe('near');
});
