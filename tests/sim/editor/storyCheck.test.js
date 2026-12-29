// Mistakes in stories are found before anybody plays them.
import { describe, expect, it } from 'vitest';
import { DICTS } from '../../../src/i18n/index.js';
import { LINES } from '../../../src/sim/data/lines.js';
import { LAND_ORDER } from '../../../src/sim/lands/index.js';
import { check, mayTry } from '../../../src/sim/editor/check.js';
import { place } from '../../../src/sim/editor/edit.js';
import { landOfWorld } from '../../../src/sim/editor/land.js';
import { startWorld } from '../../../src/sim/editor/starts.js';
import { checkStory } from '../../../src/sim/editor/storyCheck.js';
import { M, simOf } from './helper.js';

let base = startWorld('island').world;
for (const o of [{ kind: 'town', name: 'alder', x: 330 * M, z: 256 * M, size: 'small' }, { kind: 'place', name: 'hill', x: 200 * M, z: 180 * M }, { kind: 'relic', relic: 'bowl', x: 270 * M, z: 300 * M }]) base = place(base, o).world;
const GOAL = 'objective("goal", gone("alder"), win())\n', T = 'title=text("a", "b"), ask=line("mira", "a", "b")';
const found = (story, world = base) => checkStory({ ...world, story }).map((p) => [p.code, p.params.row, p.params.name ?? p.params.side].filter(Boolean).join(' '));

describe('stories', () => {
  it('fine or empty: nothing to say', () => {
    expect(found('')).toEqual([]); expect(found('# later\n')).toEqual(['noGoal']);
    expect(found(`${GOAL}quest("q1", ${T}, good=way(near("relic:bowl", "hill", 5) >= 1, win()), evil=way(count("destroyed", at="alder", r=30) >= 1, win()))`)).toEqual([]);
  });
  it('mistakes in the script come with their line and keep the world from being tried', () => {
    const world = { ...base, story: `${GOAL}event("a", peopel("town") >= 3)` }, list = checkStory(world);
    expect(list).toMatchObject([{ level: 'error', code: 'storyError', part: 'story', params: { script: { line: 2, params: { suggestion: 'people' } } } }]);
    expect(mayTry(check(world, simOf(startWorld('island')), { ways: false }))).toBe(false);
    for (const s of ['x = (', 'while True:\n    pass\n', 'x = "a" * 10 ** 9', 'import os', 'event("goal", win())']) expect(found(s)[0]).toBe('storyError');
  });
  it('names that nobody bears', () => {
    expect(found(`${GOAL}event("a", people("elder") >= 3, look_at("dale"), when=done("b"), at="who:tim")\nevent("c", near("relic:spoon", "hill", 3) == 1, attack("alder", "town", 3, "bow", "grumm"))`)).toEqual(['storyRow a b', 'storyTown a elder', 'storyThing a who:tim', 'storyPlace a dale', 'storyThing c relic:spoon', 'storyGod c grumm']);
  });
  it('quests without an end, a beginning or one of their ways', () => {
    const q = (good, evil, more = '') => found(`${GOAL}quest("q1", ${T}, ${more}good=way(${good}), evil=way(${evil}))`).filter((s) => /^(quest|way)/.test(s));
    expect(q('held("relic:spoon") == 1', 'people("elder") > 4')).toEqual(['questEndless q1']);
    expect(q('held("relic:bowl") == 1', 'time() < 0')).toEqual(['wayClosed q1 evil']);
    expect(q('done("q1")', 'done("q1.g")')).toEqual(['questEndless q1']);
    expect(q('night()', 'night()', 'when=done("goal2"), ')).toEqual(['questNever q1']);
    expect(q('night()', 'near("rock", "hill", 5) == 0')).toEqual([]);
    expect(found(`${GOAL}quest("q1", good=way(night()))`)).toEqual(['questSilent q1', 'questNameless q1']);
    // brought along by the story itself
    expect(q('held("relic:spoon") == 1', 'near("who:tim", "hill", 5) == 1', 'when=done("x"), ')).toEqual(['questNever q1']);
    expect(found(`${GOAL}event("x", night(), spawn("relic:spoon", "hill"))\nquest("q1", ${T}, when=done("x"), good=way(held("relic:spoon") == 1), evil=way(night()))`)).toEqual([]);
  });
  it('a world that can never be won', () => {
    expect(found('event("a", night(), add_mana(5))')).toEqual(['noGoal']);
    expect(found('objective("goal", all_of(gone("alder"), done("x")), win())\nevent("x", time() < 0)')).toEqual(['goalNever goal']);
    expect(found('@every("5s")\ndef look():\n    if people("town") > 40:\n        win()\n')).toEqual([]);
    const { world } = place(base, { kind: 'town', god: 1, x: 150 * M, z: 290 * M });
    expect(found('event("a", night(), add_mana(5))', world)).toEqual([]);
    expect(found('event("a", time() < 0, win())', world)).toEqual(['goalNever a']);
  });
  it.each(LAND_ORDER)('%s, opened with its story, has nothing against it', (id) => {
    const { world, grids } = startWorld(id, { texts: { ...DICTS, who: LINES } });
    expect(checkStory(world)).toEqual([]);
    const sim = simOf({ world, grids }, { story: 1 });
    expect(sim.def.table.length).toBeGreaterThan(20);
    sim.run(1500);
    expect(sim.sys.goals.result).toBe('');
  });
  it('against rivals the last one wins, unless the story has a goal of its own', () => {
    const { world, grids } = startWorld('chance', { seed: 4 }), free = (story) => landOfWorld({ ...world, story }, grids, 'own_test').free;
    expect(free('')).toBe(1);
    expect(free('event("a", after("1m"), add_mana(5))')).toBe(1);
    expect(free('objective("goal", after("9m"), win())')).toBeUndefined();
  });
});
