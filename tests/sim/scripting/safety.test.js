// A script reaches our commands and nothing else.
import { describe, expect, it } from 'vitest';
import { weigh } from '../../../src/sim/scripting/host.js';
import { land, mistake, play, printed } from './helper.js';

const inGame = (body) => { const sim = play(`event("z", set_flag("z"), when=after(9999))\n@on("start")\ndef f():\n    ${body.replaceAll('\n', '\n    ')}\n    print("reached")`); sim.run(3); const e = sim.sys.script.errors[0]; return e ? e.code.replace('err.script.', '') : printed(sim); };

describe('safety', () => {
  it('no name leads out of the language', () => {
    for (const n of ['globalThis', 'window', 'document', 'process', 'require', 'fetch', 'eval', 'Function', 'exec', 'open', '__import__', 'constructor', '__proto__', 'toString', 'hasOwnProperty', 'compile', 'globals', 'getattr', 'setattr', 'vars', 'sim', 'env', 'self', 'XMLHttpRequest', 'localStorage', 'setTimeout', 'Math', 'Date'])
      expect([n, mistake(() => land(`x = ${n}`)).code]).toEqual([n, 'err.script.nameUnknown']);
    for (const m of ['os', 'sys', 'fs', 'constructor', '__proto__', 'toString', 'node:fs']) expect(mistake(() => land(`import ${m.replace(/\W/g, '_')}`)).code).toBe('err.script.importUnknown');
  });
  it('attributes of JavaScript do not exist, on no value', () => {
    for (const v of ['1', '1.5', '"a"', '[1]', '(1,)', '{"a": 1}', 'None', 'True', 'len', 'f', 'range(3)', 'creature()', 'town("home")', 'people', 'BALANCE', '(lambda: 1)', 'int'])
      for (const a of ['constructor', '__proto__', 'prototype', '__class__', '__globals__', '__dict__', 'hasOwnProperty', 'toString', 'valueOf', 'id', 'cls', 'items_', 'sim', 'call', 'apply'])
        expect([v, a, inGame(`x = (${v}).${a}`)]).toEqual([v, a, 'attr']);
  });
  it('… and cannot be called or written', () => {
    for (const code of ['creature().constructor("return 1")()', '"a".constructor.constructor("return process")()', '[].constructor()', '{}.__proto__()']) expect([code, inGame(code)]).toEqual([code, 'attr']);
    for (const code of ['creature().species = "x"', 'town("home").god = 1', '"a".x = 1', 'len.x = 1', '[].length = 9']) expect([code, typeof inGame(code)]).toEqual([code, 'string']);
    expect(mistake(() => land('import math\nx = math.constructor')).code).toBe('err.script.attr');
  });
  it('names of the prototype are ordinary keys and arguments', () => {
    expect(inGame('d = {}\nd["__proto__"] = 1\nd["constructor"] = 2\nassert d.get("toString") is None and len(d) == 2 and "valueOf" not in d')).toEqual(['reached']);
    expect(inGame('give("home", "food", __proto__=5)')).toBe('argUnexpected');
    expect(inGame('give(**{"__proto__": 1, "town": "home"})')).toBe('argUnexpected');
    expect(inGame('x = "{0.constructor}".format(1)')).not.toEqual(['reached']);
    expect(inGame('print("%(constructor)s" % {})')).toEqual(['%(constructor)s', 'reached']);
    expect({}.polluted).toBe(undefined);
  });
  it('commands take plain values only: no function, no list, no number the simulation cannot hold', () => {
    for (const v of ['10 ** 30', '1e300 * 1e300', '[1]', 'None', 'len', '{"a": 1}', '"5"', 'creature()']) expect([v, typeof inGame(`give("home", "food", ${v})`)]).toEqual([v, 'string']);
    for (const v of ['"constructor"', '"__proto__"', '"a b"', '"a,b"', '7']) expect([v, typeof inGame(`give("home", ${v}, 1)`)]).toEqual([v, 'string']);
    for (const c of ['set_job("mira", "constructor")', 'unlock("__proto__")', 'set_weather("constructor")', 'deed("constructor")', 'attack("home", "stone", 5, "toString")']) expect([c, inGame(c)]).toEqual([c, 'game']);
    const sim = play('@on("start")\ndef f():\n    set_flag("__proto__", 5)\n    set_flag("n", 2.6)');
    sim.run(2);
    expect([sim.gods[0].flags.n, {}.n, Number.isInteger(sim.gods[0].flags.n)]).toEqual([3, undefined, true]);
  });
  it('one instruction cannot be huge, during the game or while reading', () => {
    for (const code of ['x = [0] * 10 ** 9', 'x = "a" * 10 ** 9', 'x = 10 ** 10 ** 6', 'x = list(range(10 ** 9))', 'x = sum(range(10 ** 9))', 'x = [1]\nwhile True:\n    x = x + x', 'x = "ab"\nwhile True:\n    x = x + x', 'x = f"{1:>999999999}"', 'x = 3\nwhile True:\n    x = x * x', 'x = sorted(range(10 ** 7))', 'x = "a".zfill(10 ** 9)', 'x = "a".ljust(10 ** 9)', 'x = "a".center(10 ** 9)', 'x = "a" .replace("", "b" * 9999) * 99999', 'x = 1 << 10 ** 9', 'x = max(range(10 ** 9))', 'x = "a" in ("b" * 10 ** 9)']) {
      const t = performance.now(), r = inGame(code);
      expect([code, typeof r === 'string' || !r.length]).toEqual([code, true]);
      const e = (() => { try { land(code); } catch (x) { return x.script?.code; } return 'none'; })();
      expect([code, /^err\.script\./.test(e ?? '')]).toEqual([code, true]);
      expect([code, performance.now() - t < 4000]).toEqual([code, true]);
    }
  });
  it('endless calls, nesting and huge texts', () => {
    expect(inGame('def g():\n    return g()\ng()')).toBe('recursion');
    for (const src of [`x = ${'('.repeat(5000)}1${')'.repeat(5000)}`, `x = ${'['.repeat(5000)}${']'.repeat(5000)}`, `x = ${'-'.repeat(20000)}1`, `x = ${'not '.repeat(20000)}1`, `x = ${'lambda: '.repeat(5000)}1`, `x = 1${' + 1'.repeat(20000)}`, `x = 1${' ** 1'.repeat(9000)}`, `x = len${'()'.repeat(9000)}`, `if 1:\n    pass\n${'elif 1:\n    pass\n'.repeat(5000)}`, `x = ${'1 if 1 else '.repeat(5000)}1`, Array.from({ length: 300 }, (_, i) => `${' '.repeat(i)}if 1:`).join('\n')])
      expect([src.slice(0, 20), mistake(() => land(src)).code]).toEqual([src.slice(0, 20), 'err.script.recursion']);
    expect(mistake(() => land('x'.repeat(300000))).params.what).toBe('long');
    expect(inGame('x = []\nx.append(x)\nprint(x)')).toEqual(['[[...]]', 'reached']);
  });
  it('memory is weighed wherever it hides', () => {
    const heavy = (body) => { const sim = play(`import random\nkeep = {}\n${body}\n@every(99)\ndef z():\n    pass`); return weigh(sim.cache.script.vm, 5000); };
    expect(heavy('')).toBeLessThan(200);
    for (const body of ['keep["a"] = list(range(9000))', 'keep["a"] = "x" * 90000', 'def f(a=[1] * 9000):\n    return a', 'def mk():\n    big = [1] * 9000\n    return lambda: big\nkeep["f"] = mk()', 'keep["r"] = reversed([1] * 9000)', 'keep["b"] = [1] * 9000 and [[1] * 300 for i in range(40)]']) expect([body, heavy(body) > 5000]).toEqual([body, true]);
  });
  it('randomness comes from the simulation alone', () => {
    const roll = (seed) => { const sim = play('import random\nx = random.random()\n@on("start")\ndef f():\n    print(x, random.randint(1, 10 ** 6))'); sim.rng.setState(seed); sim.step(); return printed(sim)[0].split(' '); };
    const s = play('@every(9)\ndef f():\n    pass').rng.getState(), other = Array.isArray(s) ? s.map((v) => (v ^ 5) >>> 0) : (s ^ 5) >>> 0, a = roll(s), b = roll(s), c = roll(other);
    expect(a).toEqual(b);
    // Read once like the land itself, but rolled anew in the game
    expect([a[0] === c[0], a[1] === c[1]]).toEqual([true, false]);
  });
});
