// The campaign engine: its conditions, the six agreements of docs/KAMPAGNE.md, victory and defeat, saving, what is carried over.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { M } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { ANY } from '../../src/sim/data/anylines.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { AIMS } from '../../src/sim/data/tribute.js';
import { GOALS as G } from '../../src/sim/data/goals.js';
import { LANDS, LAND_ORDER } from '../../src/sim/lands/index.js';
import { LINES } from '../../src/sim/data/lines.js';
import { stanceOf } from '../../src/sim/relations.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { addBuilding, townOf } from '../../src/sim/town.js';
import { creatureOf } from '../../src/sim/systems/creature.js';
import { carryOver, propsOf, questsOf, resultOf, tag, wayWon } from '../../src/sim/systems/goals.js';
import { act } from '../../src/sim/systems/goals/actions.js';
import { checkTable, unspoken } from '../../src/sim/systems/goals/check.js';
import { addNamed, named as whoIs } from '../../src/sim/systems/people.js';
import { addRelic } from '../../src/sim/systems/relics.js';
import { begin, look, tally } from '../../src/sim/systems/goals/look.js';
import { nodes, number } from '../../src/sim/systems/goals/tree.js';
import { VALUES } from '../../src/sim/systems/goals/values.js';
import { view } from '../../src/sim/systems/goals/world.js';
import { DICTS } from '../../src/i18n/index.js';
import { after, all, any, around, ask, calc, chain, deed, event, is, lasting, m, more, not, num, plan, row, s, sum } from './conditions.js';
import { nonIntegers } from './integerGuard.js';

const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : [`${dir}/${f.name}`]));
/** Every event name the simulation can emit */
const EVENTS = new Set(files('src/sim').flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/emit\(([^{]*)\{/g)].flatMap((m) => [...m[1].matchAll(/'(\w+)'/g)].map((x) => x[1]))));
const story = (land = 'beach', options = {}) => new Sim({ land, seed: 1, options: { story: 1, ...options } });
const run = (sim, n, seen = []) => { for (let i = 0; i < n; i++) { sim.step(); seen.push(...sim.events); } return seen; };
const lines = (seen) => seen.filter((e) => e.type === 'say').map((e) => e.line);
const quest = (sim, id) => questsOf(sim).find((q) => q.id === id);
const relic = (sim, key) => [...sim.all('relic')].find((r) => r.relic === key);

/** A condition on its own; fire(events) plays one tick. */
function watch(sim, tree) {
  const p = plan(tree), n = begin(view(sim), p);
  return { n, see: () => look(view(sim), p, n), fire(...events) { sim.events = events; tally(view(sim), p, n); sim.events = []; return look(view(sim), p, n); } };
}
/** Another table in the place of land 1. */
function play(table, body, more = {}) {
  const old = { ...LANDS.beach };
  Object.assign(LANDS.beach, { table, guides: undefined, ...more });
  try { return body(story()); } finally { for (const k in more) delete LANDS.beach[k]; Object.assign(LANDS.beach, old); }
}

describe('conditions', () => {
  it('reads values of towns, comparisons, sums and brackets', () => {
    const sim = story(), town = townOf(sim, 0), see = (c) => watch(sim, c).see();
    expect(see(is(ask('people', 'town'), '>=', 20))).toMatchObject({ done: true, progress: 20, goal: 20 });
    expect(see(is(ask('people', 'town'), '>=', 30))).toMatchObject({ done: false, progress: 20, goal: 30, parts: [{ is: 'people', progress: 20, goal: 30 }] });
    expect(see(is(ask('stock', 'town', 'food'), '<', 200)).done).toBe(false);
    expect(see(is(calc('+', ask('stock', 'town', 'food'), calc('*', num(2), calc('-', ask('people', 'town'), num(10)))), '=', 1220)).done).toBe(true);
    expect(see(any(is(ask('people', 'town'), '>=', 99), all(is(ask('people', 'town'), '>=', 5), not(is(ask('mood', 'town'), '>', 99))))).done).toBe(true);
    expect(see(all(is(ask('built', 'town', 'villa'), '=', 2), is(ask('built', '*', 'home'), '>=', 2), is(around(ask('built', 'town', 'villa'), 'Poven', 8), '=', 1))).done).toBe(true);
    expect(see(all(ask('gone', 'town'), is(ask('align'), '=', 0), ask('role', 'free'))).done).toBe(true);
    // The closest alternative speaks for all
    expect(see(any(is(ask('people', 'town'), '>=', 40), is(ask('stock', 'town', 'wood'), '>=', 1300)))).toMatchObject({ done: false, progress: 1200, goal: 1300 });
    const grown = watch(sim, is(more(ask('stock', 'town', 'ore')), '>=', 5));
    town.stock.ore += 4; expect(grown.see().done).toBe(false);
    town.stock.ore += 1; expect(grown.see().done).toBe(true);
  });

  it('counts events since the start, with fields, place and sum; other gods do not count', () => {
    const sim = story(), { Poven, town } = LANDS.beach.places, rock = [...sim.all('rock')][0], hit = (p, god = 0) => ({ type: 'impact', id: rock.id, god, x: p.x, z: p.z });
    expect(watch(sim, around(event('impact', { kind: 'rock' }), 'Poven', 8)).fire(hit(town), hit(Poven, 1)).done).toBe(false);
    expect(watch(sim, around(event('impact', { kind: 'rock' }), 'Poven', 8)).fire(hit(town), hit(Poven)).done).toBe(true);
    expect(watch(sim, around(event('impact', { kind: 'rock', god: '*' }), 'Poven', 8)).fire(hit(Poven, 1)).done).toBe(true);
    const wood = watch(sim, is(sum(event('stored', { res: 'wood' }), 'amount'), '>=', 400));
    expect(wood.fire({ type: 'stored', res: 'wood', amount: 250, god: 0 }, { type: 'stored', res: 'food', amount: 900, god: 0 })).toMatchObject({ done: false, progress: 250 });
    expect(wood.fire({ type: 'stored', res: 'wood', amount: 150, god: 0 }).done).toBe(true);
    // Whose building was finished?
    const villa = [...sim.all('building')].find((b) => b.type === 'villa'), built = { type: 'built', id: villa.id, building: 'villa', town: villa.town };
    expect(watch(sim, event('built', { building: 'villa' })).fire(built).done).toBe(true);
    townOf(sim, 0).god = -1;
    expect(watch(sim, event('built', { building: 'villa' })).fire(built).done).toBe(false);
  });

  it('things near a place, but not in the hand', () => {
    const sim = story(), { Ptable } = LANDS.beach.places, table = relic(sim, 'table'), see = (c) => watch(sim, c).see().done;
    expect(see(is(ask('near', 'relic:table', 'Ptable', 5), '=', 1))).toBe(true);
    table.heldBy = 0; sim.gods[0].hand.holds = table.id;
    expect([see(is(ask('near', 'relic:table', 'Ptable', 5), '=', 1)), see(ask('held', 'relic:table'))]).toEqual([false, true]);
    sim.add({ kind: 'pile', x: Ptable.x, z: Ptable.z, res: 'food', amount: 450 });
    expect([see(is(ask('near', 'food', 'Ptable', 6), '>=', 450)), see(is(ask('near', 'food', 'Ptable', 6), '>', 450)), see(ask('near', 'food', '(252,342)', 6))]).toEqual([true, false, true]);
    sim.add({ kind: 'rock', x: Ptable.x, z: Ptable.z, size: 1100 });
    expect([see(is(ask('near', 'rock', 'Ptable', 3), '=', 1)), see(ask('near', 'rock:1200', 'Ptable', 3))]).toEqual([true, false]);
    expect([see(is(ask('near', 'who:bero', 'Poven', 12), '=', 1)), see(is(ask('near', 'who:mira', 'Ppeak', 10), '=', 0))]).toEqual([true, true]);
  });

  it('for starts again after a break, then goes link by link', () => {
    const sim = story(), hold = watch(sim, lasting(is(ask('mana'), '>=', 5), s(2)));
    sim.gods[0].mana = 5; sim.tick = 100; expect(hold.see()).toMatchObject({ done: false, goal: 2 });
    sim.tick = 115; expect(hold.see()).toMatchObject({ done: false, progress: 1 });
    sim.gods[0].mana = 0; sim.tick = 117; hold.see();
    sim.gods[0].mana = 5; sim.tick = 120; hold.see();
    sim.tick = 139; expect(hold.see().done).toBe(false);
    sim.tick = 140; expect(hold.see().done).toBe(true);
    const id = whoIs(sim, 'bero').id, both = watch(sim, chain(event('grabbed', { who: 'bero' }), event('setDown', { who: 'bero' })));
    const down = { type: 'setDown', id, god: 0 };
    both.fire(down);
    expect(both.fire({ type: 'grabbed', id, god: 0 }).done).toBe(false);
    expect(both.see().done).toBe(false);
    expect(both.fire(down).done).toBe(true);
  });

  it('times: alone they mean time in the land, otherwise a length', () => {
    const sim = story();
    sim.tick = 599; expect(watch(sim, after(m(1))).see().done).toBe(false);
    sim.tick = 600; expect(watch(sim, after(s(60))).see().done).toBe(true);
    expect(plan(is(ask('idle'), '>=', m(3))).tree.b.v).toBe(1800);
    expect([deed('silver', 3000), deed('give', 'town', 'food', 300)]).toEqual([{ name: 'silver', args: ['3000'] }, { name: 'give', args: ['town', 'food', '300'] }]);
    expect([number('120s'), number('3m'), number('+1'), number('-5')]).toEqual([1200, 1800, 1, -5]);
    for (const bad of ['3 m', 'x', '', '1.5']) expect(() => number(bad)).toThrow();
  });
  it('a number alone means at least 1, the question stands on the left, counters are numbered from left to right', () => {
    expect(plan(ask('raids')).tree).toEqual(is(ask('raids'), '>=', 1));
    expect(is(3, '<', ask('raids'))).toEqual(is(ask('raids'), '>', 3));
    const both = chain(lasting(event('a'), 5), more(event('b'))), p = plan(both);
    expect([p.slots, [...p.waits], [...nodes(p.tree)].map((n) => n.slot).filter((n) => n !== undefined).sort()]).toEqual([5, ['a', 'b'], [0, 1, 2, 3, 4]]);
    // The same part in two places counts twice, and the condition itself stays as it was
    const one = event('a'), twice = plan(all(one, one));
    expect([twice.slots, one.slot, JSON.stringify(both).includes('slot')]).toEqual([2, undefined, false]);
  });

});

describe('tables of the lands', () => {
  it.each(LAND_ORDER)('%s: every name is known and every line is spoken', (id) => {
    const def = LANDS[id], sim = story(id);
    expect(checkTable(sim, EVENTS)).toEqual([]);
    expect(def.no).toBe(LAND_ORDER.indexOf(id) + 1);
    if (id === 'beach') expect(unspoken(def, LINES).filter((l) => !l.endsWith('.name'))).toEqual([]);
    for (const t of sim.all('town')) for (const lang of ['de', 'en']) expect(DICTS[lang]).toHaveProperty([`town.${t.name}`]);
    sim.run(5);
    for (const q of questsOf(sim)) for (const lang of ['de', 'en']) expect(DICTS[lang]).toHaveProperty([q.title]);
    for (const r of def.raids ?? []) { expect(def.places).toHaveProperty(r.to); expect([...sim.all('town')].find((t) => t.name === r.from)?.god).toBe(r.god); }
  });
  it('general lines exist', () => { for (const r of ANY) { expect(LINES).toHaveProperty([`any.${r.id}`]); expect([r.when, r.if].filter(Boolean).flatMap((c) => [...nodes(c)]).filter((n) => n.t === 'fn' && !VALUES[n.name])).toEqual([]); expect(plan(r.if).slots).toBeGreaterThanOrEqual(0); } });
  it('sites that have all they need but no hands count when at least half of the grown-ups bear arms', () => {
    const sim = story('lake'), home = townOf(sim, 0), men = [...sim.all('person')].filter((p) => p.town === home.id), count = () => VALUES.unmanned.of(view(sim), []);
    const [a, b] = [0, 1].map((n) => addBuilding(sim, home, 'altar', home.x + n * 40 * M, home.z + 90 * M, 0, { site: { wood: BUILDINGS.altar.wood, ore: BUILDINGS.altar.ore, work: 0 } }));
    for (const p of men) p.place = 0;
    expect(count()).toBe(0);
    for (const p of men.slice(1)) p.platoon = 999999;
    expect(count()).toBe(2); men[0].place = a.id; expect(count()).toBe(1); b.site.wood = 0; expect(count()).toBe(0);
  });
  it('the check finds mistakes', () => play([
    { id: 'goal', if: ask('gone', 'nowhere'), do: [deed('win')] }, { id: 'q1', when: row('t9') }, { id: 'q1.g', if: ask('near', 'rock', 'Pwhere', 3), do: [deed('silver')] }, { id: 'x', if: event('nothing'), do: [deed('dance'), deed('unlock', 'cake')] },
  ], (sim) => {
    const all = checkTable(sim, EVENTS).join('\n');
    for (const word of ['nowhere', 't9', 'Pwhere', 'silver takes', 'nothing', 'dance', 'cake']) expect(all).toContain(word);
  }));
  it('without the story the land stays bare', () => {
    const sim = new Sim({ land: 'beach' });
    sim.run(20);
    expect([sim.count('town'), sim.count('person'), questsOf(sim), resultOf(sim)]).toEqual([0, 0, [], '']);
  });
});

describe('the six agreements', () => {
  it('a quest asks, the first solution counts, pays once and closes the other', () => play([
    { id: 'q3', when: after(s(1)) }, { id: 'q3.g', if: ask('near', 'rock', 'Poven', 8), do: [deed('silver', 2000), deed('align', 1)] }, { id: 'q3.b', if: is(ask('mana'), '>=', 100), do: [deed('silver', 2000), deed('align', -1)] },
  ], (sim) => {
    const seen = run(sim, 15);
    expect(lines(seen).filter((l) => l.startsWith('l1.q'))).toEqual(['l1.q3.ask']);
    expect(seen.filter((e) => e.type === 'questNew')).toEqual([{ type: 'questNew', god: 0, id: 'q3', kind: 'silver', title: 'l1.q3.name' }]);
    expect(quest(sim, 'q3')).toMatchObject({ state: 'active', title: 'l1.q3.name', text: 'l1.q3.ask', tribute: 2000, ...LANDS.beach.places.Poven });
    sim.gods[0].mana = 100;
    const end = run(sim, 5);
    expect(lines(end)).toEqual(['l1.q3.b']);
    expect(end.find((e) => e.type === 'questDone')).toMatchObject({ id: 'q3', way: 'b', tribute: 2000 });
    expect(end.filter((e) => e.type === 'tribute')).toEqual([{ type: 'tribute', god: 0, amount: 2000, reason: 'quest.beach.q3' }]);
    const { Poven } = LANDS.beach.places;
    sim.add({ kind: 'rock', x: Poven.x, z: Poven.z, size: 900 });
    expect(lines(run(sim, 20))).toEqual([]);
    expect(sim.gods[0].tribute).toBe(2000);
    expect(quest(sim, 'q3')).toMatchObject({ done: true, way: 'b' });
  }));

  const four = [1, 2, 3, 4].flatMap((i) => [{ id: `q${i}` }, { id: `q${i}.g`, if: is(ask('mana'), '>=', i * 100), do: [deed('silver', 1)] }]);
  it('three are open at most; the fourth comes when one is done', () => play(four, (sim) => {
    run(sim, 20);
    expect(questsOf(sim).map((q) => q.id)).toEqual(['q1', 'q2', 'q3']);
    sim.gods[0].mana = 100;
    run(sim, 10);
    expect(questsOf(sim).filter((q) => !q.done).map((q) => q.id)).toEqual(['q2', 'q3', 'q4']);
  }));
  it('… or when one is six minutes old', () => play(four, (sim) => {
    run(sim, 10);
    for (const id of ['q1', 'q1.g']) sim.sys.goals.rows[id].at -= G.young;
    run(sim, 5);
    expect(quest(sim, 'q4')).toBeTruthy();
  }));
  it('none begins during an attack', () => play([{ id: 'q1', when: after(s(2)) }, { id: 'q1.g', if: is(ask('mana'), '>=', 100) }], (sim) => {
    run(sim, 5);
    sim.sys.goals.alarm = 60;
    run(sim, 50);
    expect(quest(sim, 'q1')).toBeUndefined();
    run(sim, 10);
    expect(quest(sim, 'q1')).toBeTruthy();
  }));

  it('events speak their line if there is one, may return, and until closes them', () => play([
    { id: 'e1', if: is(ask('mana'), '>=', 5), do: [deed('flag', 'seen'), deed('bronze', 50)], again: s(3) }, { id: 'silent', when: row('e1'), do: [deed('flag', 'two')] }, { id: 'e2', if: is(ask('mana'), '>=', 9), until: is(ask('mana'), '>=', 5) },
  ], (sim) => {
    run(sim, 5);
    sim.gods[0].mana = 5;
    const seen = run(sim, 5);
    expect(lines(seen)).toEqual(['l1.e1', 'l1.landing']); // with the answer that belongs to it (REPLIES)
    expect(sim.gods[0].flags).toEqual({ seen: 1, two: 1 });
    sim.gods[0].mana = 9;
    expect(lines(run(sim, 60)).filter((l) => l.startsWith('l1'))).toEqual(['l1.e1', 'l1.landing']);
    expect(sim.gods[0].tribute).toBe(100);
  }));

  it('steps: a hint after 40 s, praise, and only praise for whoever is early', () => play([
    { id: 't1', if: is(ask('stock', 'town', 'ore'), '>=', 5), do: [deed('bronze', 1000)] }, { id: 't2', when: row('t1'), if: event('grabbed', { kind: 'tree' }), do: [deed('bronze', 1000)] }, { id: 't3', when: row('t2'), if: is(ask('stock', 'town', 'ore'), '>=', 50) },
  ], (sim) => {
    expect(lines(run(sim, 5)).filter((l) => !l.startsWith('l1.in'))).toEqual(['l1.t1']);
    expect(lines(run(sim, 390)).filter((l) => l.startsWith('l1'))).toEqual([]);
    expect(lines(run(sim, 600)).filter((l) => l.startsWith('l1'))).toEqual(['l1.t1.tip']);
    // The tree before the table
    const town = townOf(sim, 0), tree = sim.near(town.x, town.z, 60 * M, 'tree')[0];
    sim.command({ type: 'grab', god: 0, target: tree.id });
    expect(lines(run(sim, 10))).toEqual(['l1.t2.ok', 'l1.t3']);
    town.stock.ore = 5;
    expect(lines(run(sim, 5))).toEqual(['l1.t1.ok']);
    expect(sim.gods[0].tribute).toBe(2000);
  }));
});

describe('actions', () => {
  const does = (sim, deeds) => { sim.events = []; act(view(sim), deeds, { kind: 'event', quest: 'x' }); return sim.events; };
  it('towns, things, player', () => {
    const sim = story('fjell'), town = townOf(sim, 0), hall = [...sim.all('town')].find((t) => t.name === 'grim'), before = sim.count('person');
    does(sim, [deed('favour', 'grim', 20), deed('favour', 'grim', 15), deed('fear', 'grim', 200), deed('join', 'town', 4, 'Pecho'), deed('give', 'town', 'ore', 50), deed('align', -2), deed('mana', 500), deed('flag', 'echo'), deed('unlock', 'armoury')]);
    expect(hall.favour[0]).toBeGreaterThan(0);
    expect(hall.fear[0]).toBeLessThanOrEqual(1000);
    expect(sim.count('person')).toBe(before + 4);
    expect(town.stock.ore).toBe(1050);
    expect(sim.gods[0]).toMatchObject({ alignment: -20, mana: 500, flags: { echo: 1 }, unlocked: ['armoury'] });
    // What the stores cannot take lies in front of the centre
    does(sim, [deed('give', 'town', 'food', 90000)]);
    expect(watch(sim, is(ask('near', 'food', 'town', 30), '>', 50000)).see().done).toBe(true);
    does(sim, [deed('spawn', 'relic:drum', 'Pmayor'), deed('spawn', 'food', 'Pmayor', 300), deed('spawn', 'who:ulf', 'Pmayor')]);
    expect(watch(sim, all(is(ask('near', 'relic:drum', 'Pmayor', 3), '=', 1), is(ask('near', 'food', 'Pmayor', 3), '=', 300), is(ask('near', 'who:ulf', 'Pmayor', 3), '=', 1))).see().done).toBe(true);
    does(sim, [deed('remove', 'relic:drum')]);
    expect(relic(sim, 'drum')).toBeUndefined();
  });
  it('walls lose life but stand, sites with a name are recognised when they fall', () => {
    const sim = story('fjell'), hall = [...sim.all('town')].find((t) => t.name === 'grim'), walls = () => [...sim.all('building')].filter((b) => b.town === hall.id && b.type === 'wall');
    const full = walls()[0].hp;
    does(sim, [deed('wound', 'grim', 'wall', 75, 1)]);
    expect(walls().filter((b) => b.hp < full)).toHaveLength(1);
    const b = addBuilding(sim, townOf(sim, 0), 'storehouse', 150 * M, 330 * M);
    tag(sim, b, 'smokehouse');
    sim.remove(b);
    expect(watch(sim, is(event('destroyed', { id: 'smokehouse' }), '=', 1)).fire({ type: 'destroyed', id: b.id, building: 'storehouse', town: b.town, x: b.x, z: b.z, by: 0 }).done).toBe(true);
  });
  it('a truce ends, friendship lasts and is not replaced by a truce, attacks can be delayed', () => {
    const sim = story('fjell');
    does(sim, [deed('truce', 'hromm', '1m'), deed('delay', 'hromm', '4m')]);
    expect([stanceOf(sim, 0, 1), sim.gods[1].quiet]).toEqual(['truce', 2400]);
    does(sim, [deed('stance', 'hromm', 'friend'), deed('truce', 'hromm', '1m')]);
    sim.tick += 5000;
    expect(watch(sim, ask('stance', 'hromm', 'friend')).see().done).toBe(true);
  });
  it('named people and relics exist only once', () => {
    const sim = story(), town = townOf(sim, 0), n = sim.count('person');
    expect(addNamed(sim, town.id, 'mira', { x: 0, z: 0 })).toBe(whoIs(sim, 'mira'));
    expect(addRelic(sim, 'table', 0, 0)).toBe(relic(sim, 'table'));
    expect(sim.count('person')).toBe(n);
  });
});

describe('where a quest is shown', () => {
  it('Bero himself, and the hill as soon as he is in the hand; there he sees far enough', () => {
    const sim = story(), { Phill } = LANDS.beach.places, bero = whoIs(sim, 'bero');
    run(sim, 1); const st = view(sim).rows; for (const id of ['q1', 'q1.g']) Object.assign(st[id], { s: 1, n: Array(8).fill(0) });
    expect(quest(sim, 'q1')).toMatchObject({ x: bero.x, z: bero.z });
    bero.heldBy = 0; expect(quest(sim, 'q1')).toMatchObject({ x: Phill.x, z: Phill.z });
    bero.x = Phill.x; bero.z = Phill.z; expect(VALUES.height.of(view(sim), ['who:bero'])).toBeGreaterThanOrEqual(15);
  });
});

describe('end of a land', () => {
  it('the farewell of every land follows the alignment, whatever was done before', () => {
    for (const land of LAND_ORDER) {
      const sim = story(land); run(sim, 1); const w = view(sim);
      if (w.def.farewell) continue; // lands with special ones say it themselves
      for (const [n, way] of [[-1000, 'b'], [-360, 'b'], [-350, 'b'], [-349, 'n'], [0, 'n'], [349, 'n'], [350, 'g'], [360, 'g'], [1000, 'g']]) { w.god.alignment = n; expect(wayWon(sim), `${land} ${n}`).toBe(way); }
      // Deeds that say the opposite do not count twice
      w.rows.q1.way = 'q1.b'; w.god.alignment = 400; expect(wayWon(sim)).toBe('g');
    }
  });
  it('a land with a farewell of its own goes first, and may leave it to the alignment', () => {
    const sim = story('highfjell'); run(sim, 1);
    const w = view(sim), was = w.def, set = (farewell) => Object.defineProperty(sim, 'def', { value: { ...was, farewell }, configurable: true });
    w.god.alignment = 1000;
    set(() => 'b'); expect(wayWon(sim)).toBe('b');
    set(() => ''); expect(wayWon(sim)).toBe('g');
    set((_, side) => (side === 'g' ? 'n' : side)); expect(wayWon(sim)).toBe('n');
  });
  it.each([[400, 'g'], [-400, 'b'], [0, 'n']])('alignment %i closes with the scene %s', (alignment, side) => play([{ id: 'goal', if: is(ask('mana'), '>=', 7), do: [deed('win')] }], (sim) => {
    run(sim, 5);
    Object.assign(sim.gods[0], { mana: 7, alignment });
    const seen = run(sim, 30);
    expect(resultOf(sim)).toBe('won');
    expect(seen.filter((e) => e.type === 'landWon')).toHaveLength(1);
    // Nobody died and nobody attacked: that pays as well
    expect(sim.gods[0].tribute).toBe(G.won.beach + AIMS.unharmed.tribute + AIMS.peaceful.tribute);
    const said = seen.filter((e) => e.scene === 'out').map((e) => e.line);
    expect(said.length).toBeGreaterThan(0);
    expect(said.splice(-3)).toEqual(['l1.depart1', 'l1.missed', 'l1.depart2']); // once, after whichever farewell it was
    for (const l of said) expect(l).toMatch(new RegExp(`^l1\\.out\\.${side}\\d$`));
  }));
  it('the closing scene of the campaign: Hromm as a friend or grumbling', () => {
    const lines = (flags) => { const sim = story(); Object.assign(sim.gods[0], { alignment: 500, flags }); sim.events = []; act(view(sim), [deed('end')], { kind: 'event' }); expect(sim.sys.goals.ending).toBe('g'); return sim.events.filter((e) => e.type === 'say').map((e) => e.line); };
    const friend = lines({ friend: 1 }), vassal = lines({});
    expect(friend).toHaveLength(10);
    expect(friend[0]).toBe('end.g1');
    expect(friend.at(-1)).toBe('after.g');
    expect([friend[3], vassal[3], vassal.length]).toEqual(['end.g4', 'end.g4v', 10]);
  });
  it('land 1 cannot be lost, but without its centre or people any land is', () => {
    const sim = story();
    run(sim, 5);
    for (const p of [...sim.all('person')].slice(6)) sim.remove(p);
    run(sim, 10);
    expect([sim.count('person'), resultOf(sim)]).toEqual([12, '']);
    const other = story('cove');
    run(other, 5);
    townOf(other, 0).god = -1;
    const seen = run(other, 5);
    expect(resultOf(other)).toBe('lost');
    expect(seen.filter((e) => e.type === 'landLost')).toEqual([{ type: 'landLost', god: 0, land: 'cove' }]);
    expect(lines(seen)).toEqual(['any.lose']);
  });
  it('a village is gone although its speaker stays', () => {
    const sim = story('cove'), salt = [...sim.all('town')].find((t) => t.name === 'salt');
    expect([...sim.all('person')].some((p) => p.town === salt.id && p.named === 'lotte')).toBe(true);
    expect(watch(sim, ask('gone', 'salt')).see().done).toBe(false);
    for (const p of [...sim.all('person')]) if (p.town === salt.id && !p.named) sim.remove(p);
    expect(watch(sim, ask('gone', 'salt')).see().done).toBe(true);
  });
  it('without a goal of its own a land is won when no foreign town has people left', () => {
    const { table } = LANDS.cove;
    LANDS.cove.table = [{ id: 'e1', if: is(ask('mana'), '>=', 99) }];
    try {
      const sim = story('cove');
      run(sim, 5);
      for (const p of [...sim.all('person')]) if (sim.get(p.town).god !== 0) sim.remove(p);
      run(sim, 5);
      expect(resultOf(sim)).toBe('won');
    } finally { LANDS.cove.table = table; }
  });
});

describe('saving and going on', () => {
  it('opens with its scene and goes on the same way after loading, in whole numbers', () => {
    const a = story(), seen = run(a, 5);
    expect(seen.filter((e) => e.talk === 'in' && !e.scene).map((e) => e.line)).toEqual(['l1.in2', 'l1.in3']); // the other two are said by rows of their own, in1 as Mira's prayer and in4 after the first lesson
    expect(propsOf(a).map((p) => p.type).sort()).toEqual(['boat', 'boat', 'boat', 'oven']);
    const town = townOf(a, 0), bero = whoIs(a, 'bero');
    a.command({ type: 'grab', god: 0, target: bero.id });
    run(a, 40);
    const b = loadGame(JSON.parse(JSON.stringify(saveGame(a))));
    for (const s of [a, b]) { s.command({ type: 'hand', god: 0, x: town.x, z: town.z + 20 * M }); run(s, 500); }
    expect(b.hash()).toBe(a.hash());
    expect(questsOf(b)).toEqual(questsOf(a));
    expect(nonIntegers(a.sys.goals)).toEqual([]);
  });
  it('things of the land come and go with its rows: fingers in the cleft once Sootgate is won, the whole hand when the door is open; the only tomato always stays', () => {
    const DONE = 2, sim = story('lindra'), left = () => propsOf(sim).map((p) => p.type).filter((t) => t.startsWith('cleft')); run(sim, 5); const { rows } = view(sim, 0); expect(left()).toEqual([]);
    rows.gate_won.s = DONE; expect(left()).toEqual(['cleftfingers']); rows.room.s = DONE; expect(left()).toEqual(['clefthand']); rows.last.s = DONE; expect(left()).toEqual(['cleft']);
    const black = story('black'); run(black, 5); view(black, 0).rows['q3.g'].s = DONE; expect(propsOf(black).filter((p) => p.type === 'tomato')).toHaveLength(1);
  });
  it('reading for the UI changes nothing', () => {
    const sim = story();
    run(sim, 50);
    const hash = sim.hash();
    questsOf(sim); propsOf(sim);
    expect(sim.hash()).toBe(hash);
  });
  it('takes tribute, unlocked things, alignment, flags and the creature with its learning along', () => {
    const a = story('beach', { species: 'wolf', name: 'Bo' }), c = creatureOf(a, 0);
    run(a, 50);
    Object.assign(a.gods[0], { tribute: 12345, alignment: -300, unlocked: ['well'], flags: { petal: 1 } });
    Object.assign(c, { grow: 210, align: -40, muscle: 555 });
    c.lean['help.wood'] = 70;
    const from = carryOver(a, 0), b = story('cove', { from: JSON.parse(JSON.stringify(from)) }), d = creatureOf(b, 0);
    expect(b.gods[0]).toMatchObject({ tribute: 12345, alignment: -300, unlocked: ['well'], flags: { petal: 1 }, mana: 0 });
    expect(d).toMatchObject({ species: 'wolf', name: 'Bo', grow: 210, align: -40, muscle: 555, lean: { 'help.wood': 70 } });
    expect(b.tick - d.born).toBe(a.tick - c.born);
    d.lean['help.wood'] = 0;
    expect(from.creature.lean['help.wood']).toBe(70);
  });
  it('what has grown between the creature and its god comes along as well: trust, skill, agreements, vices, its helper', () => {
    const a = story('beach'), c = creatureOf(a, 0);
    run(a, 5);
    const own = { trust: 870, skills: { ...c.skills, build: 640 }, deals: ['eat.person'], why: { dance: 'copy' }, vices: { greed: 510, envy: 0, defiance: 40 }, helper: 'flaum', fit: 300 };
    Object.assign(c, structuredClone(own));
    const from = JSON.parse(JSON.stringify(carryOver(a, 0)));
    // a new land is a new beginning: half of its vices stays behind
    const later = { ...own, vices: { greed: 255, envy: 0, defiance: 20 } };
    expect(creatureOf(story('cove', { from }), 0)).toMatchObject(later);
    // saved and loaded before and after the way over
    const again = (sim) => loadGame(JSON.parse(JSON.stringify(saveGame(sim)))), there = again(story('cove', { from: carryOver(again(a), 0) }));
    expect(creatureOf(there, 0)).toMatchObject(later);
    // a saved game from before all that loads, goes on and changes the land
    const old = JSON.parse(JSON.stringify(saveGame(a))), strip = (o) => { if (!o || typeof o !== 'object') return; if (o.kind === 'creature') for (const k in own) delete o[k]; Object.values(o).forEach(strip); };
    strip(old);
    const b = loadGame(old);
    expect(creatureOf(b, 0).trust).toBeUndefined();
    expect(creatureOf(story('cove', { from: carryOver(b, 0) }), 0)).toMatchObject({ trust: 400, deals: [] });
    run(b, 50);
    expect(creatureOf(b, 0)).toMatchObject({ deals: [], helper: '' }); expect(creatureOf(b, 0).trust).toBeGreaterThanOrEqual(400);
    // from a game before there was any of that: as for anybody
    for (const k in own) delete from.creature[k];
    expect(creatureOf(story('cove', { from }), 0)).toMatchObject({ trust: 400, deals: [], helper: '' });
  });
});
