// The story as blocks: nothing is ever lost on the way there and back.
import { beforeAll, describe, expect, it } from 'vitest';
import { DICTS } from '../../../src/i18n/index.js';
import { FOLLOWING, linesOf } from '../../../src/sim/systems/goals/talk.js';
import { LINES } from '../../../src/sim/data/lines.js';
import { LANDS, LAND_ORDER } from '../../../src/sim/lands/index.js';
import { buildLand } from '../../../src/sim/scripting/land.js';
import { sourceOf } from '../../../src/sim/scripting/sources.js';
import { argOf, blockText, call, insert, num, parse, print, readStory, storyText, str, withArg, withTexts, without } from '../../../src/sim/editor/story.js';

const MISSIONS = LAND_ORDER.map((id) => [id, sourceOf(id, 'mission')]);
const same = (text) => expect(storyText(readStory(text))).toBe(text);

describe('text → blocks → text', () => {
  it.each(MISSIONS)('%s', (id, source) => {
    const story = readStory(source);
    same(source); same(source.replaceAll('\n', '\r\n')); same(source.trimEnd());
    expect(story.blocks.filter((b) => b.node).length).toBeGreaterThan(10);
    // The trees alone say everything, too
    for (const b of story.blocks) if (b.node) expect(print(b.node) + b.rest).toBe(b.text);
  });
  it('odd texts', () => {
    for (const t of ['', '\n\n', '# only a note', '# a\n\n# b\n', 'x = 1', 'event("a")  # why\n\n\n# end', 'event("a"); event("b")\n', '@on("start")\n@every("3s")\ndef f():\n    pass\n\n\n# note\nevent("e", win())\n',
      'if True:\n    event("a")\nelse:\n    event("b")\n# x\n\nintro(\n    line("mira", "a", "b"),  # first\n    # second\n    line("oda", "c", "d"),\n)\n', 'event("a", f"x", *z)\nevent("b", when=done("a") , again = "3s")\n', 'quest(\n', '"""doc\n"""\nevent("ä", "ö" "ü")\n', 'event("e", 1 < 2 < 3, lambda a, b: a)\n', 'for i in range(3):\n\tevent(f"e{i}")\n\n\tx = 1\n\nevent("z", win(),)']) same(t);
  });
  it('what blocks cannot show is one piece of code', () => {
    const { blocks } = readStory('import math\nx = 3\n\ndef f():\n    pass\n\nevent("a", win())\nfor i in [1]:\n    event("b")\n');
    expect(blocks.map((b) => !!b.node)).toEqual([false, true, false]);
    expect(readStory('event("a"\n')).toMatchObject({ blocks: [{ node: null, text: 'event("a"\n' }], broken: { line: 1 } });
  });
  it('a change touches only its place', () => {
    const text = '# Start\nquest("q1", when=after("5m"),\n      # why\n      good=way(near("rock", "P", 8) >= 1, win()),  # who\n      evil=way(night(), win()))\n', story = readStory(text), [b] = story.blocks;
    const good = argOf(b.node, 'good');
    b.node = withArg(b.node, 'good', withArg(good, 'at', str('Q'), ['condition']));
    expect(storyText(story)).toBe(text.replace('win()),  #', 'win(), at="Q"),  #'));
    b.node = without(b.node, 1);
    expect(blockText(b)).toMatch(/^quest\("q1",\n {6}# why\n/);
  });
});

describe('trees', () => {
  it('expressions', () => {
    for (const t of ['people("town") >= 30', 'not all_of(night(), done("q1.g"))', 'count("built", building="villa", at="P", r=8) + 3 * mana() >= -2.5', '("Pspit", 12)', '["a", "b", ]', 'BALANCE["x"]', '(night())', 'near("rock", (176, 176), 3) == 1']) expect(print(parse(t))).toBe(t);
    expect(parse('BALANCE["x"]')).toEqual({ t: 'raw', src: 'BALANCE["x"]' });
    for (const t of ['', 'a b', '1 +', 'f(', 'x = 3', 'f())', '"a', 'a) + (b', 'a, b']) expect(parse(t), t).toBeNull();
  });
  it('made by hand', () => {
    const n = call('attack', [str('a"b\\\n'), str('town'), num(5), str('sword')], { take: num(1), who: null }), order = ['start', 'to', 'number', 'arm', 'who', 'take'];
    expect(print(n)).toBe('attack("a\\"b\\\\\\n", "town", 5, "sword", take=1)');
    expect(print(withArg(n, 'to', null, order))).toBe('attack("a\\"b\\\\\\n", number=5, arm="sword", take=1)');
    expect(print(withArg(call('raids'), 'x', num(1), ['x']))).toBe('raids(1)');
    expect(print(insert(call('all_of', [num(1)]), 0, { node: num(2) }))).toBe('all_of(2, 1)');
    expect(print(insert(parse('[1, 2,\n]'), 2, { node: num(3) }))).toBe('[1, 2, 3\n]');
    expect(parse(print(str('Grüß "Gott"\t\\n')))).toMatchObject({ t: 'str', v: 'Grüß "Gott"\t\\n' });
  });
});

describe('our missions with their lines', () => {
  beforeAll(() => { for (const id of LAND_ORDER) LANDS[id].table; });
  it.each(MISSIONS)('%s: same story, its texts can be read', (id, source) => {
    const land = LANDS[id], text = withTexts(source, `l${land.no}`, { ...DICTS, who: LINES }), mine = buildLand({ ...land.script.spec, id: `own_${id}`, world: land.script.spec.world.replace(/no=\d, /, ''), mission: text });
    same(text);
    expect(mine.table).toEqual(land.table);
    const said = (key) => [LINES[key], DICTS.de[key], DICTS.en[key]];
    for (const key in mine.lines) { const old = key.replace(`lown_${id}`, `l${land.no}`); if (!/\.s\d+$/.test(key)) expect([mine.lines[key], mine.texts.de[key], mine.texts.en[key]], key).toEqual(said(old)); }
    // What the mission says by its key (say, react, scene) stays a line of the campaign; replies and last words belong to the campaign alone
    const named = [...source.matchAll(/\b(say|react|scene)\("(l\d\.[\w.]+)"/g)].flatMap(([, how, key]) => (how === 'scene' ? linesOf(key) : [key]));
    const left = Object.keys(LINES).filter((k) => k.startsWith(`l${land.no}.`) && !named.includes(k) && !FOLLOWING.includes(k) && !(k.replace(`l${land.no}.`, `lown_${id}.`) in mine.lines));
    expect(left).toEqual([]);
  });
});

it('nesting without end stays code and exhausts nothing', () => {
  for (const deep of [`1${' + 1'.repeat(40000)}`, `${'not '.repeat(40000)}1`, `${'('.repeat(80000)}1${')'.repeat(80000)}`, `${'f('.repeat(60000)}1${')'.repeat(60000)}`, `${'['.repeat(90)}1${']'.repeat(90)}`]) {
    const text = `event("a", ${deep})\nevent("b", night())\n`, story = readStory(text);
    expect(storyText(story)).toBe(text);
    expect(story.blocks.at(-1).node?.name).toBe('event');
  }
});
