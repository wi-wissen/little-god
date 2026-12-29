import { describe, it, expect, vi, afterEach } from 'vitest';
import { Engine } from '../../src/game/Engine.js';
import { newHud } from '../../src/game/hud.js';
import { makeEngine } from './helpers.js';
import { AGAIN, AUTO, Saves } from '../../src/game/saves.js';
import { Sim } from '../../src/sim/sim.js';

/** localStorage with a limit */
function storage(limit = Infinity) {
  const m = new Map();
  return { m, getItem: (k) => m.get(k) ?? null, setItem(k, v) { if (v.length > limit) throw new Error('QuotaExceededError'); m.set(k, v); }, removeItem: (k) => m.delete(k) };
}
const game = () => { const sim = new Sim({ land: 'beach', seed: 4, options: { story: 1, species: 'cow', name: 'Olga' } }); sim.run(30); return sim; };
const env = (localStorage) => ({ indexedDB: null, localStorage });
afterEach(() => vi.restoreAllMocks());

describe('Engine.load', () => {
  it('goes on with another game: camera, hand, tools and lines', () => {
    const g = makeEngine({ sim: game() }), next = game();
    g.hud = Object.assign(newHud(), { over: 'won', paused: true });
    g.tools = { stop: vi.fn(), refresh() {} };
    g.tour = { stop: vi.fn(), show: vi.fn(), open: vi.fn() };
    g.world.setSim = vi.fn();
    g.look = Engine.prototype.look;
    const hand = g.handControl, view = { x: 200, z: 210, dist: 50, yaw: 1, pitch: 0.8 };
    Engine.prototype.load.call(g, next, { view, lines: [{ who: 'mira', text: 'say.x' }] });
    expect(g.sim).toBe(next); expect(g.world.setSim).toHaveBeenCalledWith(next, 0); expect(g.handControl).not.toBe(hand);
    expect(g.hud).toMatchObject({ over: '', paused: false, land: 'beach', dialog: { who: 'mira' } });
    expect(Engine.prototype.extra.call(g).view).toMatchObject({ x: 200, z: 210, dist: 50, yaw: 1 });
    Engine.prototype.load.call(g, next, { view: { ...view, x: NaN } });
    expect(Number.isFinite(g.rig.x)).toBe(true);
  });
});

describe('saved games', () => {
  it.each(['wolf', 'cow', 'tiger', 'deer', 'panda', 'penguin'])('keeps a %s and its upbringing when loading', async (species) => {
    const saves = new Saves(env(storage())), sim = new Sim({ land: 'beach', seed: 4, options: { story: 1, species, name: 'Bo' } });
    const companion = (s) => [...s.all('creature')].find((c) => c.god === 0);
    Object.assign(companion(sim), { grow: 523, align: -311, trust: 789 });
    expect(await saves.write('1', sim)).toBe(true);
    const back = await saves.read('1');
    expect(companion(back.sim)).toMatchObject({ species, name: 'Bo', grow: 523, align: -311, trust: 789 });
    sim.run(20); back.sim.run(20);
    expect(back.sim.hash()).toBe(sim.hash());
  });
  it('come back exactly and go on the same', async () => {
    const s = storage(), sim = game(), extra = { view: { x: 1, z: 2 }, lines: [{ who: 'mira', text: 'say.x' }] };
    expect(await new Saves(env(s)).write('1', sim, extra)).toBe(true);
    const back = await new Saves(env(s)).read('1');
    expect(back.extra).toEqual(extra);
    expect(back.sim.hash()).toBe(sim.hash());
    sim.run(20); back.sim.run(20);
    expect(back.sim.hash()).toBe(sim.hash());
  });
  it('are listed newest first; damaged and foreign ones stand last and do no harm', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const s = storage(), saves = new Saves(env(s)), sim = game(), now = vi.spyOn(Date, 'now');
    now.mockReturnValue(1000); await saves.write('1', sim);
    now.mockReturnValue(2000); await saves.write(AUTO, sim);
    now.mockReturnValue(3000); await saves.write('2', sim); await saves.write('3', sim);
    const key = [...s.m.keys()].find((k) => k.endsWith('head:2'));
    s.m.set(key, '{oops');
    s.m.set(key.replace('head:2', 'head:3'), JSON.stringify({ land: 'beach', version: 999, at: 9e9 }));
    s.m.set(key.replace('head:2', 'data:1'), JSON.stringify({ version: 1, land: 'beach' }));
    const list = await saves.list();
    expect(list.map((e) => [e.slot, e.broken])).toEqual([[AUTO, false], ['1', false], ['3', true], ['2', true]]);
    expect(list[0]).toMatchObject({ land: 'beach', tick: 30, at: 2000 });
    expect(list[0].people).toBeGreaterThan(0);
    expect(await saves.read('1')).toBe(null);
    expect(await saves.read('nothing')).toBe(null);
  });
  it('a full or forbidden store is reported, not thrown', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await new Saves(env(storage(100))).write('1', game())).toBe(false);
    const forbidden = new Saves({ indexedDB: { open() { throw new Error('no'); } }, localStorage: { setItem() { throw new Error('no'); } } });
    expect(await forbidden.list()).toEqual([]);
    expect(await forbidden.write('1', game())).toBe(true); // for this visit
    expect((await forbidden.list())).toHaveLength(1);
  });
});

describe('journey', () => {
  it('remembers how a land was won and with what it began, and keeps replays apart', async () => {
    const saves = new Saves({ indexedDB: null, localStorage: null }), from = { land: 'beach', tribute: 5, unlocked: [], alignment: 1, flags: {}, creature: null };
    expect(await saves.journey()).toEqual({});
    const sim = new Sim({ land: 'cove', seed: 9, options: { story: 1, from } });
    expect(await saves.mark(sim, 'b')).toEqual({ cove: { way: 'b', seed: 9, options: { story: 1, from } } });
    await saves.write(AUTO, sim); await saves.write(AGAIN, sim);
    expect([Object.keys(await saves.journey()), (await saves.list()).map((s) => s.slot).sort()]).toEqual([['cove'], [AGAIN, AUTO]]);
  });
});

describe('a slow or strange database', () => {
  /** As much of IndexedDB as saves.js uses; opens after `ms` */
  const database = (ms, m = new Map()) => ({ m, open() {
    const r = {}, req = (v) => ({ result: v });
    const db = { createObjectStore() {}, close() {}, transaction() { const t = { objectStore: () => ({ get: (k) => req(m.get(k)), put: (v, k) => m.set(k, structuredClone(v)), delete: (k) => m.delete(k) }) }; queueMicrotask(() => t.oncomplete()); return t; } };
    if (ms < Infinity) setTimeout(() => { r.result = db; r.onsuccess(); }, ms);
    return r;
  } });
  const slots = async (saves) => (await saves.list()).map((e) => [e.slot, e.tick]);

  it('comes late: the games in it appear, and what was saved meanwhile is kept', async () => {
    const db = database(0), sim = game(); await new Saves({ indexedDB: db, localStorage: storage() }).write('1', sim);
    const s = storage(), late = vi.fn(), saves = new Saves({ indexedDB: database(60, db.m), localStorage: s, openMs: 5 }, late);
    expect(await slots(saves)).toEqual([]);
    sim.run(5); expect(await saves.write('2', sim)).toBe(true);
    await vi.waitFor(() => expect(late).toHaveBeenCalledTimes(1));
    expect((await slots(saves)).sort()).toEqual([['1', 30], ['2', 35]]);
    expect((await saves.read('2')).sim.hash()).toBe(sim.hash());
    expect([...s.m.keys()]).toEqual([]);
  });
  it('games left in the stand-in by an earlier visit come home; the newer one of a slot wins', async () => {
    const db = database(0), s = storage(), sim = game(), now = vi.spyOn(Date, 'now'), away = new Saves(env(s));
    now.mockReturnValue(2000); await new Saves({ indexedDB: db, localStorage: null }).write('1', sim);
    now.mockReturnValue(1000); await away.write('1', sim); now.mockReturnValue(3000); sim.run(5); await away.write('3', sim); await away.mark(sim, 'g');
    s.m.set([...s.m.keys()].find((k) => k.endsWith('head:3')).replace('head:3', 'head:2'), '{oops');
    const saves = new Saves({ indexedDB: db, localStorage: s });
    expect(await slots(saves)).toEqual([['3', 35], ['1', 30]]);
    expect((await saves.list())[1].at).toBe(2000);
    expect(Object.keys(await saves.journey())).toEqual(['beach']);
  });
  it('never comes: the stand-in serves', async () => {
    const saves = new Saves({ indexedDB: database(Infinity), localStorage: storage(), openMs: 5 });
    expect(await saves.write('1', game())).toBe(true);
    expect(await slots(saves)).toEqual([['1', 30]]);
  });
});
