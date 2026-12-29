// Saved games in the browser: IndexedDB, otherwise localStorage, otherwise only for this visit. Every slot has a small head
// for the menu and the data; a damaged one is shown as such and never stops the start.

import { BRAND } from '../brand.js';
import { loadMachine } from '../sim/scripting/machine.js';
import { SAVE_VERSION } from '../sim/saveVersion.js';
import { townOf } from '../sim/town.js';
import { cleanHead, wrap } from './saveFile.js';

/** The simulation comes after the menu (ui/play.js asks for it): what turns a world into data and back */
let coder = null;
export const prepare = async () => (coder ??= await import('../sim/serialize.js'));

/** AUTO: the story as it goes on; AGAIN: a land that is played once more, so that it never costs the story */
/** … ANEW: only while the page is loaded once more for another level of graphics (App.vue) */
export const AUTO = 'auto', AGAIN = 'again', ANEW = 'anew', SLOTS = ['1', '2', '3'];
const STORE = 'saves', OPEN_MS = 3000;
/** Everything that may lie in the stand-in while the database is late. `head:` of a slot always travels with its `data:`. */
const ALL = [AUTO, AGAIN, ANEW, ...SLOTS], OTHERS = ['journey', 'cloud', 'persist'];

/** Key/value stores with { get(key), set({ key: value }), remove([keys]) }, all may reject. */
function memoryStore(map = new Map()) {
  return { get: async (k) => map.get(k), set: async (o) => { for (const k in o) map.set(k, o[k]); }, remove: async (l) => { for (const k of l) map.delete(k); } };
}
function localStore(storage) {
  const p = `${BRAND.storage}.save.`;
  storage.setItem(`${p}test`, '1'); storage.removeItem(`${p}test`);
  return { get: async (k) => JSON.parse(storage.getItem(p + k) ?? 'null') ?? undefined, set: async (o) => { for (const k in o) storage.setItem(p + k, JSON.stringify(o[k])); }, remove: async (l) => { for (const k of l) storage.removeItem(p + k); } };
}
function idbStore(idb) {
  return new Promise((done, fail) => {
    const r = idb.open(BRAND.storage, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onerror = () => fail(r.error);
    r.onsuccess = () => {
      const db = r.result;
      db.onversionchange = () => db.close();
      const run = (mode, work) => new Promise((ok, bad) => { const t = db.transaction(STORE, mode), q = work(t.objectStore(STORE)); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => bad(t.error); });
      done({ get: (k) => run('readonly', (s) => s.get(k)), set: (o) => run('readwrite', (s) => { for (const k in o) s.put(o[k], k); }), remove: (l) => run('readwrite', (s) => { for (const k of l) s.delete(k); }) });
    };
  });
}
/** What was kept in the stand-in goes into the database: a slot when it is newer than the one there, lands won are added. */
async function adopt(from, into) {
  const read = (k) => from.get(k).catch(() => undefined); // a damaged one stays behind and holds up nothing
  for (const slot of ALL) {
    const head = await read(`head:${slot}`), old = await into.get(`head:${slot}`);
    if (!head || old?.at >= head.at) continue;
    const data = await read(`data:${slot}`);
    if (data) await into.set({ [`data:${slot}`]: data, [`head:${slot}`]: head });
  }
  for (const key of OTHERS) {
    const here = await read(key), there = await into.get(key);
    if (here !== undefined) await into.set({ [key]: key === 'journey' ? { ...here, ...there } : there ?? here });
  }
  await from.remove([...ALL.flatMap((slot) => [`data:${slot}`, `head:${slot}`]), ...OTHERS]);
}
/**
 * The database of the browser, whenever it answers. A slow start (weak phone, busy machine) must not look as if all games were gone:
 * after OPEN_MS a stand-in serves, and the database takes over with everything in it as soon as it is there. `late` is told then.
 */
async function openStore({ indexedDB: idb = globalThis.indexedDB, localStorage: storage, openMs = OPEN_MS } = {}, late = () => {}) {
  const local = () => { try { const s = storage ?? globalThis.localStorage; return s ? localStore(s) : null; } catch { return null; /* forbidden */ } };
  const base = idb ? new Promise((done, fail) => { try { idbStore(idb).then(done, fail); } catch (e) { fail(e); } }) : Promise.reject(new Error('no IndexedDB'));
  const ready = base.then(async (db) => { const l = local(); if (l) await adopt(l, db).catch((e) => console.warn('Older games stay where they are', e)); return db; });
  const slow = new Promise((done) => { ready.then(() => done(null), () => done(null)); if (idb) setTimeout(() => done('slow'), openMs); });
  if (await slow !== 'slow') return ready.catch(() => local() ?? memoryStore());
  let now = local() ?? memoryStore();
  const away = now;
  ready.then(async (db) => { await adopt(away, db); now = db; late(); }).catch(() => { /* it never came: the stand-in stays */ });
  return { get: (k) => now.get(k), set: (o) => now.set(o), remove: (l) => now.remove(l) };
}

/** What the menu shows of a game. */
export function headOf(sim, god = 0, at = Date.now()) {
  let people = 0;
  const t = townOf(sim, god);
  for (const p of sim.all('person')) if (p.town === t?.id) people++;
  return { version: SAVE_VERSION, land: sim.land, tick: sim.tick, people, story: !!sim.options.story, at };
}

export class Saves {
  /** @param {any} [env] other stores for tests @param {() => void} [late] the games were slow to come: list them again */
  constructor(env, late) { this.store = openStore(env, late); }

  /** All filled slots, newest first; never rejects. @returns {Promise<{ slot: string, land: string, tick: number, people: number, at: number, broken: boolean }[]>} */
  async list() {
    const out = [];
    for (const slot of [AUTO, AGAIN, ...SLOTS]) {
      try {
        const h = await (await this.store).get(`head:${slot}`);
        if (h) out.push({ slot, land: String(h.land ?? ''), tick: Number(h.tick) || 0, people: Number(h.people) || 0, at: Number(h.at) || 0, broken: !(h.version <= SAVE_VERSION) || typeof h.land !== 'string' });
      } catch { out.push({ slot, land: '', tick: 0, people: 0, at: 0, broken: true }); }
    }
    return out.sort((a, b) => Number(a.broken) - Number(b.broken) || b.at - a.at);
  }
  /** @param {import('../sim/sim.js').Sim} sim @param {any} [extra] of the engine @returns {Promise<boolean>} kept? */
  async write(slot, sim, extra = {}, god = 0) {
    // copied at once: the game goes on while the browser writes
    const data = (coder ?? await prepare()).saveGame(sim, extra), head = headOf(sim, god);
    try { await (await this.store).set({ [`data:${slot}`]: data, [`head:${slot}`]: head }); return true; } catch (e) { console.warn('Saving failed', e); return false; }
  }
  /** A game as one envelope, for a file or the server; null: gone. @returns {Promise<import('./saveFile.js').Envelope|null>} */
  async take(slot) {
    try { const s = await this.store, data = await s.get(`data:${slot}`), head = await s.get(`head:${slot}`); return data && head ? wrap(data, head) : null; } catch (e) { console.warn('Loading failed', e); return null; }
  }
  /** An envelope that was checked (saveFile.js) goes into a slot. @param {import('./saveFile.js').Envelope} box @returns {Promise<boolean>} kept? */
  async put(slot, box) {
    try { await (await this.store).set({ [`data:${slot}`]: box.data, [`head:${slot}`]: cleanHead(box.head, box.version) }); return true; } catch (e) { console.warn('Saving failed', e); return false; }
  }
  /** What this browser knows about the games on the server: { [slot]: { rev, at } }, `at` of the game that was the same on both sides. */
  async synced() { try { const m = await (await this.store).get('cloud'); return m && typeof m === 'object' ? m : {}; } catch { return {}; } }
  async setSynced(map) { try { await (await this.store).set({ cloud: JSON.parse(JSON.stringify(map)) }); } catch { /* asks once more next time */ } }
  /** The browser shall not clear the games when space is short. Asked once, with the first save by hand. */
  async persist(storage = globalThis.navigator?.storage) {
    try { const s = await this.store; if (await s.get('persist')) return; await s.set({ persist: 1 }); await storage?.persist?.(); } catch { /* not offered here */ }
  }
  /** @returns {Promise<{ sim: import('../sim/sim.js').Sim, extra: any }|null>} null: damaged or gone */
  async read(slot) {
    try { await loadMachine(); const { loadGame } = await prepare(), data = await (await this.store).get(`data:${slot}`); return data ? { sim: loadGame(data), extra: data.extra ?? {} } : null; } catch (e) { console.warn('Loading failed', e); return null; }
  }
  /** Lands that are won: { [land]: { way: 'g'|'b'|'n', seed, options } }; never rejects. */
  async journey() { try { const j = await (await this.store).get('journey'); return j && typeof j === 'object' ? j : {}; } catch { return {}; } }
  /** A land is won; it can be begun again as it was. */
  async mark(sim, way) {
    const all = { ...await this.journey(), [sim.land]: { way, seed: sim.seed, options: JSON.parse(JSON.stringify(sim.options)) } };
    try { await (await this.store).set({ journey: all }); } catch (e) { console.warn('Saving failed', e); }
    return all;
  }
  async remove(slot) { try { await (await this.store).remove([`data:${slot}`, `head:${slot}`]); } catch { /* stays */ } }
}
