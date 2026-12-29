import { describe, expect, it, vi } from 'vitest';
import { Saves, headOf } from '../../src/game/saves.js';
import { MAX_BYTES, fileName, readGame, sendFile, wrap } from '../../src/game/saveFile.js';
import { readText } from '../../src/game/saveTrial.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';

const sim = new Sim({ land: 'beach', seed: 3, options: { story: 1, species: 'lion', name: 'Balduin' } });
sim.run(40);
const at = new Date(2026, 11, 25, 9, 5).getTime();
const extra = { view: { x: 200, z: 210.5, dist: 60, yaw: 0.2, pitch: 0.4 }, lines: [{ who: 'mira', text: { de: 'Hallo', en: 'Hello' }, scene: '' }], quick: { marks: [{ n: 1, x: 5, z: 6, dist: 7, id: 0 }], numbers: [] } };
const good = JSON.stringify(wrap(saveGame(sim, extra), headOf(sim, 0, at)));
const code = (fn) => { try { fn(); return 'fine'; } catch (e) { return e.code; } };
const spoilt = (spoil) => { const b = JSON.parse(good); spoil(b, b.data.state); return JSON.stringify(b); };

describe('saved game as a file', () => {
  it('comes back as it went, and the world goes on alike', () => {
    const box = readText(good);
    expect(box).toEqual(JSON.parse(good));
    const back = loadGame(box.data);
    const same = loadGame(saveGame(sim));
    back.run(50); same.run(50);
    expect(back.hash()).toBe(same.hash());
  });
  it('has a name with land and date', () => {
    expect(fileName(readText(good))).toBe('little-god-beach-2026-12-25.json');
    expect(fileName({ head: { land: '../..\\x' }, savedAt: at })).toBe('little-god-x-2026-12-25.json');
  });
  it('says why something is no game', () => {
    for (const t of ['', 'oops', 'null', '5', '[]', '{}', '{"game":"other","data":{"version":1}}', '{"game":"little-god","data":{}}', '[['.repeat(300_000)]) expect([t.slice(0, 40), code(() => readText(t))]).toEqual([t.slice(0, 40), 'foreign']);
    expect(code(() => readText(spoilt((b) => { b.data.version = 3; b.data.state = 'all new'; })))).toBe('newer');
    expect(code(() => readText(spoilt((b) => { b.version = 7; })))).toBe('newer');
  });
  it('hostile games are refused and never thrown about', () => {
    const deep = (n) => { let v = {}; for (let i = 0; i < n; i++) v = { v }; return v; };
    const cases = {
      'old without a way': (b) => { b.data.version = 0; }, 'negative version': (b) => { b.data.version = -5; }, 'no state': (b) => { b.data.state = null; }, 'foreign land': (b) => { b.data.land = 'constructor'; }, 'land is a thing': (b) => { b.data.land = { x: 1 }; },
      'fraction': (b, s) => { s.gods[0].tribute = 1.5; }, 'huge number': (b, s) => { s.gods[0].tribute = 1e300; }, 'too deep': (b, s) => { s.sys.goals.x = deep(200); }, 'long text': (b, s) => { s.options.x = 'x'.repeat(5000); },
      'heights short': (b, s) => { s.heights = 'AAAA'; }, 'heights no text': (b, s) => { s.heights = [1]; }, 'heights no base64': (b, s) => { s.heights = '<>'; }, 'gods': (b, s) => { s.gods = 'zeus'; }, 'no gods inside': (b, s) => { s.gods = [null]; },
      'things': (b, s) => { s.entities = { length: 3 }; }, 'thing null': (b, s) => { s.entities.push(null); }, 'twice': (b, s) => { s.entities.push(s.entities[0]); }, 'thing nowhere': (b, s) => { delete s.entities[0].x; }, 'crowd': (b, s) => { s.entities = Array.from({ length: 30_000 }, (_, i) => ({ id: i + 1, kind: 'tree', x: 0, z: 0 })); },
      'rng': (b, s) => { s.rng = [1, 2]; }, 'sys': (b, s) => { s.sys = null; }, 'queue': (b, s) => { s.queue = {}; }, 'breaks when it runs': (b, s) => { s.sys.goals = 5; s.sys.miracles = 7; s.sys.fire = 1; s.entities = s.entities.map((e) => (e.kind === 'town' ? { id: e.id, kind: 'town', x: e.x, z: e.z } : e)); },
    };
    for (const [name, spoil] of Object.entries(cases)) expect([name, code(() => readText(spoilt(spoil)))]).toEqual([name, 'broken']);
    expect(code(() => readText(good.replace('"options":{', `"options":{"x":${'['.repeat(200_000)}${']'.repeat(200_000)},`)))).toBe('broken');
    expect(code(() => readText(good.replace('"options":{', '"options":{"__proto__":{"x":1},')))).toBe('broken');
    expect(/** @type {any} */ ({}).x).toBeUndefined();
  });
  it('names lose what could do harm, and what is beside the world is only taken when it fits', () => {
    const evil = `<img src=x onerror=alert(1)>\u202e\n${'z'.repeat(500)}`, box = readText(spoilt((b, s) => {
      s.options.name = evil;
      b.head = { land: evil, tick: 'x', people: -4, at: 1e99, more: evil };
      b.data.extra = { view: { x: 1, z: null, dist: 5, yaw: 0, pitch: 0 }, lines: [{ who: 5 }, { who: 'mira', text: 7 }, null, { who: 'mira', text: 'l1.a', look: [{ x: 'a' }, { x: 1, z: 2 }], more: 1 }], quick: 'no', more: evil };
      b.data.more = evil;
    }));
    expect(box.data.state.options.name).toBe('<img src=x onerr');
    expect(box.head).toEqual({ version: 2, land: 'beach', tick: 40, people: 0, story: false, at });
    expect(box.data.extra).toEqual({ lines: [{ who: 'mira', text: 'l1.a', scene: '', look: [{ x: 1, z: 2 }] }] });
    expect(box.data.more).toBeUndefined();
  });
  it('is read beside the game: size first, a worker that hangs or falls is given up', async () => {
    const no = (p) => p.then(() => 'fine', (e) => e.code), blob = new Blob([good]);
    expect(await no(readGame(new Blob([new Uint8Array(MAX_BYTES + 10_000)])))).toBe('size');
    expect((await readGame(blob, { spawn: () => null })).head.land).toBe('beach');
    let ended = 0;
    const worker = (act) => () => { const w = { terminate: () => { ended++; }, postMessage: (m) => queueMicrotask(() => act(w, m)) }; return w; };
    expect(await no(readGame(blob, { spawn: worker(() => {}), ms: 10 }))).toBe('broken');
    expect(await no(readGame(blob, { spawn: worker((w) => w.onerror({})) }))).toBe('broken');
    expect(await no(readGame(blob, { spawn: worker((w) => w.onmessage({ data: { code: 'newer' } })) }))).toBe('newer');
    expect((await readGame(blob, { spawn: worker((w, m) => w.onmessage({ data: { box: readText(m.text, m.cloud) } })) })).head.tick).toBe(40);
    expect(ended).toBe(4);
  });
  it('goes to the share sheet on phones and is downloaded otherwise', async () => {
    const box = readText(good), clicked = [], doc = { createElement: () => ({ click() { clicked.push(this.download); }, remove() {} }), body: { append() {} } };
    vi.useFakeTimers();
    const share = vi.fn(async () => {}), nav = { canShare: () => true, share };
    expect(await sendFile(box, { nav, doc, touch: true })).toBe('shared');
    expect(share.mock.calls[0][0].files[0].name).toBe('little-god-beach-2026-12-25.json');
    expect(await sendFile(box, { nav: { canShare: () => true, share: async () => { throw Object.assign(new Error(), { name: 'AbortError' }); } }, doc, touch: true })).toBe('cancelled');
    expect(clicked).toEqual([]);
    expect(await sendFile(box, { nav: { canShare: () => true, share: async () => { throw Object.assign(new Error(), { name: 'NotAllowedError' }); } }, doc, touch: true })).toBe('saved');
    expect(await sendFile(box, { nav, doc, touch: false })).toBe('saved');
    expect(await sendFile(box, { nav: {}, doc, touch: true })).toBe('saved');
    expect(clicked).toHaveLength(3);
    vi.useRealTimers();
  });
});

describe('slots', () => {
  it('take out, put in, remember the server, ask once for lasting storage', async () => {
    const saves = new Saves({ indexedDB: null, localStorage: null });
    expect(await saves.take('1')).toBe(null);
    expect(await saves.put('1', readText(good))).toBe(true);
    expect((await saves.list())[0]).toMatchObject({ slot: '1', land: 'beach', tick: 40, at, broken: false });
    expect(await saves.take('1')).toEqual(JSON.parse(good));
    expect((await saves.read('1')).sim.tick).toBe(40);
    expect(await saves.synced()).toEqual({});
    await saves.setSynced({ 1: { rev: 'a', at } });
    expect(await saves.synced()).toEqual({ 1: { rev: 'a', at } });
    const persist = vi.fn(async () => true);
    await saves.persist({ persist }); await saves.persist({ persist });
    expect(persist).toHaveBeenCalledTimes(1);
  });
});
