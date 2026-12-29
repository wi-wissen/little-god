import { describe, it, expect } from 'vitest';
import { reactive } from 'vue';
import { DAY } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { addTown, addBuilding, addPerson } from '../../src/sim/town.js';
import { addCreature } from '../../src/sim/systems/creature.js';
import { hudEvent, linesOf, message, newHud, nextLine, questList, refreshHud, resetHud, say, sync } from '../../src/game/hud.js';

/** Counts every write into the object and what it contains. */
function watched(o, log, path = '') {
  return new Proxy(o, {
    get(t, k) { const v = t[k]; return v && typeof v === 'object' && !Array.isArray(v) ? watched(v, log, `${path}${String(k)}.`) : v; },
    set(t, k, v) { log.push(path + String(k)); t[k] = v; return true; },
    deleteProperty(t, k) { log.push(`-${path}${String(k)}`); delete t[k]; return true; },
  });
}
function setup() {
  const sim = new Sim({ land: 'empty', seed: 3 }), town = addTown(sim, { god: 0, x: 256000, z: 256000, stock: { food: 500, wood: 300 } });
  const home = addBuilding(sim, town, 'villa', 240000, 270000), people = [0, 1, 2].map((i) => addPerson(sim, town, 250000 + i * 1000, 270000, { days: 6, sex: 1 }));
  sim.step();
  const log = [], hud = newHud(), engine = { sim, god: 0, speed: 1, hud: watched(hud, log) };
  return { sim, town, home, people, log, hud, engine };
}

describe('hud', () => {
  it('writes only what has changed', () => {
    const { sim, engine, log, hud, town } = setup();
    refreshHud(engine, 0);
    expect(hud.town).toMatchObject({ people: 3, adults: 3, food: town.stock.food });
    log.length = 0;
    refreshHud(engine, 0);
    expect(log).toEqual([]);
    town.stock.wood += 3;
    refreshHud(engine, 0);
    expect(log).toEqual(['town.wood']);
    log.length = 0;
    sim.gods[0].mana = 12;
    refreshHud(engine, 0);
    expect(log).toEqual(['god.mana']);
  });
  it('contains plain data only', () => {
    const { sim, engine, hud, home } = setup();
    addCreature(sim, { x: 262000, z: 262000 });
    hud.selected = home.id;
    refreshHud(engine, 0);
    expect(JSON.parse(JSON.stringify(hud))).toEqual(hud);
    expect(hud.picked).not.toBe(home);
  });
  it('shows trends of the stock', () => {
    const { sim, engine, hud, town } = setup();
    refreshHud(engine, 0);
    expect(hud.town.trend).toEqual({ food: 0, wood: 0, ore: 0 });
    sim.tick += 100; town.stock.food -= 100; town.stock.wood += 100;
    refreshHud(engine, 0);
    expect(hud.town.trend).toEqual({ food: -1, wood: 1, ore: 0 });
  });
  it('describes the selected person, building, town and creature; a vanished one is dropped', () => {
    const { sim, engine, hud, people, home, town } = setup();
    const show = (id) => { hud.selected = id; refreshHud(engine, 0); return hud.picked; };
    expect(show(people[0].id)).toMatchObject({ kind: 'person', stage: 'adult', mine: true, sex: 1 });
    expect(show(people[0].id).years).toBe(Math.floor((6 * DAY + 1) / 1200));
    expect(show(home.id)).toMatchObject({ kind: 'building', type: 'villa', beds: 9, site: null });
    home.site = { wood: 40, ore: 0, work: 0 };
    expect(show(home.id).site).toMatchObject({ wood: 40, needWood: 320, work: 0 });
    const tower = addBuilding(sim, town, 'highrise', 290000, 270000);
    tower.grow = { wood: 10, ore: 0, work: 0 };
    expect(show(tower.id)).toMatchObject({ hp: 100, storeys: 1, site: { wood: 10, work: 0 } });
    const centre = [...sim.all('building')].find((b) => b.type === 'centre');
    expect(show(centre.id)).toMatchObject({ kind: 'town', id: town.id, people: 3, sites: 1 });
    const c = addCreature(sim, { species: 'cow', x: 262000, z: 262000 });
    c.lean['eat.rock'] = -100;
    expect(show(c.id)).toMatchObject({ kind: 'creature', species: 'cow', mine: true });
    expect(hud.picked.lean.find((l) => l.deed === 'eat.rock')).toEqual({ deed: 'eat.rock', word: 'never', value: -100, why: 'temper' });
    expect(hud.picked.lean.some((l) => l.deed === 'quirk.howl')).toBe(false);
    expect(hud.picked.lean).not.toBe(hud.creature.lean);
    sim.remove(c);
    expect(show(c.id)).toBe(null);
    expect(hud.selected).toBe(0);
  });
  it('works without town, people and creature', () => {
    const sim = new Sim({ land: 'empty' }), engine = { sim, god: 0, hud: reactive(newHud()) };
    refreshHud(engine);
    expect(engine.hud.town).toBe(null); expect(engine.hud.wish).toBe('');
  });
  it('sync keeps objects and removes what is gone', () => {
    const inner = { x: 1, y: 2 }, t = { a: inner, b: [1] };
    sync(t, { a: { x: 3 }, b: [1] });
    expect(t).toEqual({ a: { x: 3 }, b: [1] }); expect(t.a).toBe(inner);
  });
});

describe('messages', () => {
  it('counts equal messages and lets them fade', () => {
    const { engine, hud, town } = setup();
    for (let i = 0; i < 3; i++) hudEvent(engine, { type: 'born', id: 1, town: town.id });
    hudEvent(engine, { type: 'built', id: 1, building: 'well', town: town.id });
    hudEvent(engine, { type: 'born', id: 1, town: 999 });
    expect(hud.messages.map((m) => [m.key, m.count])).toEqual([['msg.born', 3], ['msg.built', 1]]);
    for (let i = 0; i < 9; i++) message(engine, 'msg.died', { i });
    expect(hud.messages).toHaveLength(4);
    refreshHud(engine, performance.now() + 60_000);
    expect(hud.messages).toEqual([]);
  });
  it('rejections of the own god become a hint near the hand', () => {
    const { engine, hud } = setup();
    engine.handControl = { pointer: { nx: 0.5, ny: 0.5 } };
    hudEvent(engine, { type: 'reject', god: 1, cmd: { type: 'grab' }, code: 'err.influence' });
    hudEvent(engine, { type: 'reject', god: 0, cmd: { type: 'hand' }, code: 'err.number' });
    expect(hud.hint).toBe(null);
    hudEvent(engine, { type: 'reject', god: 0, cmd: { type: 'grab' }, code: 'err.influence' });
    expect(hud.hint).toMatchObject({ key: 'err.influence', x: 0.75, y: 0.25 });
  });
  it('lines of the advisors queue up', () => {
    const { engine, hud } = setup();
    say(engine, { who: 'mira', text: { de: 'Hallo', en: 'Hello' } });
    say(engine, { who: 'russ', text: { de: 'Na toll', en: 'Oh great' } });
    expect(hud.dialog).toMatchObject({ who: 'mira', more: true });
    nextLine(engine);
    expect(hud.dialog).toMatchObject({ who: 'russ', more: false });
    nextLine(engine);
    expect(hud.dialog).toBe(null);
  });
  it('quests get their place in metres', () => {
    expect(questList([{ id: 'boat', kind: 'bronze', title: 'l1.t2.name', x: 5000, z: 7000 }, { id: 'look', kind: 'bronze', title: 'l1.t1.name' }])).toMatchObject([{ id: 'boat', at: { x: 5, z: 7 }, ways: [] }, { id: 'look', at: null, ways: [] }]);
  });
  it('story, quests and the end of a land', () => {
    const { engine, hud } = setup();
    hudEvent(engine, { type: 'say', who: 'russ', line: 'say.beach.hello.russ' });
    expect(hud.dialog).toMatchObject({ who: 'russ', text: 'say.beach.hello.russ' });
    hudEvent(engine, { type: 'questDone', id: 'boat', god: 1 });
    expect(hud.messages).toEqual([]);
    hudEvent(engine, { type: 'questDone', id: 'boat', tribute: 2000 }); hudEvent(engine, { type: 'tribute', god: 0, amount: 2000, reason: 'quest.beach.boat' });
    expect(hud.messages.map((m) => [m.key, m.params])).toEqual([['msg.questDone.pay', { quest: 'quest.empty.boat', n: 2000 }]]);
    hudEvent(engine, { type: 'landWon' }); hudEvent(engine, { type: 'landLost' });
    expect(hud).toMatchObject({ over: 'won', paused: true });
  });
  it('another game starts with a clean slate and the lines that were still open', () => {
    const { engine, hud } = setup();
    say(engine, { who: 'mira', text: 'a' }); say(engine, { who: 'russ', text: 'b' });
    const open = linesOf(engine);
    Object.assign(hud, { over: 'won', paused: true, selected: 5 });
    resetHud(engine, open);
    expect(hud).toMatchObject({ over: '', paused: false, selected: 0, dialog: { who: 'mira', more: true } });
    expect(linesOf(engine)).toEqual(open);
  });
  it('side quests show the words of their description and whatever the advisors have to say, afterwards the way that was taken', () => {
    const q = { id: 'q2', kind: 'silver', title: 'l5.q2.name', text: 'l5.q2.ask', done: false, way: '' }, [now] = questList([q]);
    expect(now.text).toBe('l5.q2.description');
    expect(now.ways).toEqual([{ id: 'g', who: 'flaum', text: 'l5.q2.f', parts: [] }, { id: 'b', who: 'russ', text: 'l5.q2.r', parts: [] }]);
    expect(questList([{ ...q, done: true, way: 'b' }])[0].ways).toEqual([{ id: 'b', who: 'russ', text: 'l5.q2.b', parts: [] }]);
    // Nobody advises: only what is asked for. A neutral way has no colour of good or evil
    expect(questList([{ ...q, title: 'l1.q1.name' }])[0].ways).toEqual([]); expect(questList([{ ...q, title: 'l6.q1.name', done: true, way: 'g', even: true }])[0].ways).toEqual([{ id: 'n', who: 'flaum', text: 'l6.q1.g', parts: [] }]);
  });
  it('the closing words of the last quest come before the end screen, said just before or just after the victory', () => {
    const { sim, engine, hud } = setup(), line = (id, scene) => hudEvent(engine, { type: 'say', god: 0, who: 'oda', line: id, scene });
    line('l1.q3.b'); sim.tick += 100; line('l1.t1.tip'); line('l1.q1.g'); hudEvent(engine, { type: 'landWon', god: 0 }); line({ de: 'Geschafft', en: 'Done' }); line('l1.out.g1', 'out');
    expect(linesOf(engine).map((l) => [l.text, l.scene])).toEqual([['l1.q1.g', 'last'], [{ de: 'Geschafft', en: 'Done' }, 'last'], ['l1.out.g1', 'out']]);
    expect(hud.dialog.scene).toBe('last');
    nextLine(engine); nextLine(engine); nextLine(engine); sim.tick += 100; line('l1.t2.tip');
    expect(hud.dialog.scene).toBe('');
  });
  it('a story that talks without end does not fill the queue', () => {
    const { engine } = setup();
    for (let i = 0; i < 500; i++) hudEvent(engine, { type: 'say', god: 0, who: 'oda', line: `l1.x${i}` });
    expect(linesOf(engine)).toHaveLength(60); expect(linesOf(engine)[0].text).toBe('l1.x0');
  });
  it('a won land keeps only the lines of its scene; the story ends as the simulation says', () => {
    const { engine, hud } = setup(), line = (id, scene) => hudEvent(engine, { type: 'say', god: 0, who: 'oda', line: id, scene });
    line('l1.t1.tip'); hudEvent(engine, { type: 'landWon', god: 0 }); line('l1.out.g1', 'out');
    expect([hud.over, hud.dialog.text, hud.dialog.scene, hud.dialog.more]).toEqual(['won', 'l1.out.g1', 'out', false]);
    hudEvent(engine, { type: 'ending', god: 0, ending: 'n' });
    expect([hud.ending, hud.paused]).toEqual(['n', true]);
  });
  it('foreign towns show what is missing', () => {
    const { sim, engine, hud } = setup(), t = addTown(sim, { god: -1, x: 330000, z: 256000 });
    t.threshold = 900; t.favour = { 0: 420 }; t.fear = { 0: 70 };
    hud.selected = [...sim.all('building')].find((b) => b.type === 'centre' && b.town === t.id).id;
    refreshHud(engine, 0);
    expect(hud.picked).toMatchObject({ kind: 'town', mine: false });
    expect(hud.picked.claim.threshold).toBeGreaterThan(0);
    expect(hud.picked.claim).toMatchObject({ favour: 42, fear: 7 });
    expect(hud.picked.claim.awe).toEqual({ help: 17, joy: 0, fear: 0 }); // 42 of 100 favour, at most 40 % off;
  });
  it('miracles and waiting groups', () => {
    const { sim, engine, hud, town } = setup();
    sim.gods[0].mana = 800;
    const g = sim.add({ kind: 'group', x: 300000, z: 256000, rot: 0, town: town.id, god: 0, people: [1, 2, 3], since: 0 });
    hud.selected = g.id;
    refreshHud(engine, 0);
    expect(hud.miracles.find((m) => m.key === 'water')).toMatchObject({ unlocked: true, ready: true });
    expect(hud.miracles.find((m) => m.key === 'overgrowth')).toMatchObject({ unlocked: false, ready: false });
    expect(hud.groups).toEqual([{ id: g.id, count: 3 }]);
    expect(hud.picked).toMatchObject({ kind: 'group', mine: true, count: 3 });
  });
});
