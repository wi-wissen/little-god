// Functions of a script during the game: when they run, what they cost, how they are saved.
import { describe, expect, it } from 'vitest';
import { SCRIPTS } from '../../../src/sim/data/scripts.js';
import { loadGame, saveGame } from '../../../src/sim/serialize.js';
import { land, mistake, play, printed } from './helper.js';

const again = (sim) => loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
const errors = (sim) => sim.sys.script.errors.map((e) => `${e.code}${e.params.what ? `.${e.params.what}` : ''}`.replace('err.script.', ''));

describe('functions of a mission', () => {
  it('@on("start") once, @every again and again, wait() lets the game go on', () => {
    const sim = play('@on("start")\ndef a():\n    print("start", time())\n    wait("2s")\n    print("later", time())\n\n@every(3)\ndef b():\n    print("tick", time())');
    sim.run(65);
    expect(printed(sim)).toEqual(['start 0', 'later 2', 'tick 3', 'tick 6']);
  });
  it('@on(event) with filters, places and the event itself', () => {
    const sim = play('@on("impact", kind="rock", at="stone", r=8)\ndef a(e):\n    print(e["kind"], e["x"], e["speed"])\n\n@on("impact")\ndef b():\n    print("any")');
    sim.step();
    // Systems of this tick come before the script: put the events where they would be
    const feed = (e) => { const s = sim.systems.find((x) => x.id === 'goals'), tick = s.tick; s.tick = (x) => { x.emit('impact', e); tick.call(s, x); }; try { sim.step(); } finally { s.tick = tick; } };
    feed({ kind: 'rock', x: 296500, z: 256000, speed: 7 });
    feed({ kind: 'rock', x: 100000, z: 256000, speed: 8 });
    feed({ kind: 'tree', x: 296500, z: 256000, speed: 9 });
    expect(printed(sim).filter((l) => l === 'any').length).toBe(3);
    expect(printed(sim).filter((l) => l !== 'any')).toEqual(['rock 296.5 7']);
  });
  it('deeds happen at once and as whole numbers, questions answer now', () => {
    const sim = play('@on("start")\ndef a():\n    before = stock("home", "food")\n    give("home", "food", 10.4)\n    print(stock("home", "food") - before, people("home"), night(), weather(), type(near("creature", "town", 100)))\n    set_flag("met", 7 / 2)\n    add_mana(55)\n    say("mira", de="Hallo", en="Hello")\n    c = creature()\n    print(c.species, c.growth, town("home").wood, town("nowhere"))');
    const mana = sim.gods[0].mana;
    sim.step();
    expect(errors(sim)).toEqual([]);
    expect(printed(sim)[0]).toBe("10 6 0 clear <class 'int'>");
    expect(printed(sim)[1]).toMatch(/^\w+ \d+ \d+ None$/);
    expect(sim.gods[0].flags.met).toBe(4);
    expect(sim.gods[0].mana - mana).toBeGreaterThanOrEqual(55);
    expect(sim.events.find((e) => e.type === 'say')).toEqual({ type: 'say', god: 0, who: 'mira', line: { de: 'Hallo', en: 'Hello' } });
  });
  it('choice() waits for what the player does, wait_until() until something is true or the time is over', () => {
    const code = '@on("start")\ndef a():\n    print(wait_until(lambda: flag("x") == 1, timeout="2s"))\n    print(choice(good=(lambda: flag("good") == 1, line("flaum", de="Hilf", en="Help")), evil=(lambda: flag("evil") == 1, line("russ", de="Nimm", en="Take"))))';
    const sim = play(code);
    sim.run(30);
    expect(printed(sim)).toEqual(['False']);
    sim.gods[0].flags = { evil: 1 };
    sim.run(10);
    expect(printed(sim)).toEqual(['False', 'evil']);
  });
  it('win, lose, weather and the acts of a land', () => {
    const sim = play('@on("start")\ndef a():\n    set_weather("rain", strength=80, time="4m")\n    deed("dance", 3)\n    lose()', { acts: { dance: (w, [n]) => { w.god.mana = 1000 + Number(n); } } });
    sim.step();
    expect([errors(sim), sim.weather.kind, sim.gods[0].mana, sim.sys.goals.result]).toEqual([[], 'rain', 1003, 'lost']);
  });
});

const STORY = `
seen = []
def talk(name):
    for i in range(3):
        seen.append((name, i, random.randint(1, 1000)))
        wait(1 + i / 2)
    return len(seen)

@on("start")
def begin():
    total = talk("a")
    answer = choice(good=lambda: flag("g") == 1, evil=lambda: flag("b") == 1)
    seen.append((answer, total))
    add_mana(total)

@every("1s")
def beat():
    n = 0
    while n < 400:
        n += 1
    seen.append(n)
    if len(seen) > 20:
        del seen[0]
`;
describe('save and hash', () => {
  it('a story goes on in the middle of a dialogue as if it had never been saved', () => {
    const run = (saves) => {
      let sim = play(`import random\n${STORY}`);
      const hashes = [];
      for (let i = 1; i <= 120; i++) {
        if (i === 70) sim.gods[0].flags = { g: 1 };
        sim.step();
        hashes.push(sim.hash());
        if (saves && i % 7 === 0) sim = again(sim);
      }
      expect(errors(sim)).toEqual([]);
      return { hashes, state: JSON.stringify(sim.sys.script) };
    }, a = run(false), b = run(true);
    // Each play() makes a land of its own; only its name differs and that is not hashed
    expect(b.hashes).toEqual(a.hashes);
    expect(b.state).toBe(a.state);
    expect(a.state).toMatch(/good/);
  });
  it('the variables of a script count for the hash', () => {
    const at = (n) => { const sim = play(`x = ${n}\n@every(9)\ndef f():\n    pass`); sim.step(); sim.sys.script.source = 0; return sim.hash(); };
    expect(at(1)).toBe(at(1));
    expect(at(1)).not.toBe(at(2));
  });
  it('a save from before the story had functions goes on', () => {
    const sim = play('@every(1)\ndef f():\n    print("now")'), def = sim.def;
    sim.run(5);
    const old = saveGame(sim);
    delete old.state.sys.script;
    const back = loadGame(old);
    back.run(12);
    expect([def.script.on, printed(back)]).toEqual([true, ['now']]);
  });
  it('only the story has functions, not the bare land', () => {
    const sim = play('@every(1)\ndef f():\n    pass');
    expect(sim.sys.script).toBeTruthy();
    expect(new (sim.constructor)({ land: sim.land }).sys.script).toBe(undefined);
  });
});

describe('budget', () => {
  it('long work goes on in the next tick, and nobody is starved', () => {
    const sim = play('@on("start")\ndef long():\n    n = 0\n    while n < 5000:\n        n += 1\n    print("done", n)\n\n@on("start")\ndef short():\n    print("short")');
    sim.step();
    expect(printed(sim)).toEqual(['short']);
    sim.run(5);
    expect(printed(sim)).toEqual(['short']);
    sim.run(60);
    expect([printed(sim), errors(sim)]).toEqual([['short', 'done 5000'], []]);
  });
  it('an endless loop neither stops the game nor the other functions', () => {
    const sim = play('@on("start")\ndef f():\n    while True:\n        pass\n\n@every(1)\ndef g():\n    print("alive")');
    const t = performance.now();
    sim.run(100);
    expect(printed(sim).length).toBe(10);
    expect((performance.now() - t) / 100).toBeLessThan(30);
  });
  it('many that wait take turns, and none is turned away for it', () => {
    const sim = play(Array.from({ length: 30 }, (_, i) => `@on("start")\ndef f${i}():\n    print(choice(good=lambda: flag("go") == 1 and near("rock", "stone", 9) >= 0, evil=lambda: near("rock", "stone", 9) > 90))`).join('\n\n'));
    sim.run(50);
    sim.gods[0].flags = { go: 1 };
    sim.run(35);
    expect([errors(sim), printed(sim).length]).toEqual([[], 30]);
  });
  it('sorting with a function of its own costs its share', () => {
    const sim = play('@on("start")\ndef f():\n    while True:\n        sorted([3, 1, 2], key=lambda n: -n)\n        set_flag("n", flag("n") + 1)');
    sim.run(20);
    expect(errors(sim)).toEqual([]);
    expect(sim.gods[0].flags.n).toBeGreaterThan(20);
    expect(sim.gods[0].flags.n).toBeLessThan(20 * 30);
  });
  it('mistakes stop one function, are kept with their line and told', () => {
    const sim = play('@on("start")\ndef f():\n    x = [1]\n    print(x[4])\n\n@every(1)\ndef g():\n    print("alive")');
    sim.step();
    expect(sim.events.find((e) => e.type === 'scriptError').error).toMatchObject({ code: 'err.script.index', line: 4 });
    sim.run(20);
    expect([errors(sim), printed(sim).length]).toEqual([['index.listRange'], 2]);
  });
  it('too many functions at once, and too much memory', () => {
    const many = play('@every(0.1)\ndef f():\n    wait("9m")');
    many.run(SCRIPTS.tasks + 20);
    expect(errors(many)).toEqual(Array(SCRIPTS.errors).fill('game.tasks'));
    const fat = play('x = []\n@on("start")\ndef f():\n    while True:\n        x.append([1, 2, 3, 4, 5, 6, 7, 8] * 20)\n\nevent("late", set_flag("late"), when=after(200))');
    fat.run(1000);
    expect(errors(fat)).toEqual(['game.memory']);
    expect(JSON.stringify(fat.sys.script).length).toBeLessThan(2000);
    fat.run(1100);
    expect(fat.gods[0].flags.late).toBe(1);
  });
  it('a script that never finishes to be read is a mistake, not a frozen page', () => {
    expect(mistake(() => land('while True:\n    pass')).code).toBe('err.script.tooLong');
    expect(mistake(() => play('x = 1', { world: 'land(no="w")\n@build\ndef f():\n    while True:\n        pass' })).code).toBe('err.script.tooLong');
  });
});
