// A saved game outside of the game: one envelope for files and for the server. What comes back is input from strangers, so
// everything is looked at before anything is used: size, form, version, numbers, texts. Then the world has to run for a moment, in a
// worker, so that a file made to break or to block costs nothing but a message.

import { BRAND } from '../brand.js';
import { SAVE_VERSION, canRead } from '../sim/saveVersion.js';
import { loadMachine } from '../sim/scripting/machine.js';

/** @typedef {{ game: string, version: number, savedAt: number, head: any, data: any }} Envelope */

/** Bytes of JSON; the largest real games stay below 1 MB */
export const MAX_BYTES = 2_000_000;
/** The envelope around the data */
export const AROUND = 4096;
/** Real ones: 10 deep, 1000 things, texts of 40 letters */
const MAX_DEPTH = 32, MAX_THINGS = 20_000, MAX_TEXT = 2000, MAX_NUMBER = 2 ** 45, MAX_NAME = 16;
/** One text in a variable of a script (sys.script.vm) */
const MAX_SCRIPT_TEXT = 100_000;
/** Time for the trial (saveTrial.js) */
const TRIAL_MS = 30_000;

/** Why a game is refused: size, foreign (not a saved game of this game), newer, broken */
export class SaveError extends Error {
  /** @param {'size'|'foreign'|'newer'|'broken'} code */
  constructor(code, detail = '') { super(`Saved game refused: ${code} ${detail}`); this.code = code; }
}

export const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const count = (n, most = Number.MAX_SAFE_INTEGER) => (Number.isFinite(n) ? Math.min(most, Math.max(0, Math.trunc(n))) : 0);
/** One line without control characters and without signs that turn the direction of the text around it */
const line = (s, most) => String(s).replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '').slice(0, most);

/** Head from outside: only what the menu knows, and nothing but numbers and an id. */
export function cleanHead(h, version = h?.version) {
  return { version, land: line(h?.land ?? '', 40), tick: count(h?.tick), people: count(h?.people, 1e6), story: !!h?.story, at: count(h?.at, 8.64e15) };
}
/** @param {any} data of saveGame() @param {any} head of headOf() @returns {Envelope} */
export const wrap = (data, head) => { const h = cleanHead(head, data.version); return { game: BRAND.storage, version: data.version, savedAt: h.at, head: h, data }; };

/** Depth, numbers and texts, without recursion: a file may be nested deeper than the stack. */
function walk(root, numbers, most = MAX_TEXT) {
  const todo = [[root, 0]];
  while (todo.length) {
    const [v, depth] = todo.pop();
    if (typeof v === 'number') { if (numbers && !(Number.isSafeInteger(v) && Math.abs(v) <= MAX_NUMBER)) throw new SaveError('broken', 'number'); }
    else if (typeof v === 'string') { if (v.length > most) throw new SaveError('broken', 'text'); }
    else if (v && typeof v === 'object') {
      if (depth >= MAX_DEPTH) throw new SaveError('broken', 'depth');
      for (const k of Object.keys(v)) { if (k === '__proto__') throw new SaveError('broken', 'key'); todo.push([v[k], depth + 1]); }
    }
  }
}

/** What the engine keeps beside the world: camera, lines not read yet, quick ways (these check themselves). */
function cleanExtra(x) {
  const out = {}, view = x?.view, keys = ['x', 'z', 'dist', 'yaw', 'pitch'];
  if (plain(view) && keys.every((k) => Number.isFinite(view[k]))) out.view = Object.fromEntries(keys.map((k) => [k, view[k]]));
  const text = (t) => typeof t === 'string' || (plain(t) && typeof t.en === 'string' && typeof t.de === 'string');
  if (Array.isArray(x?.lines)) {
    out.lines = x.lines.filter((l) => plain(l) && typeof l.who === 'string' && text(l.text)).slice(0, 100).map((l) => {
      const at = Array.isArray(l.look) ? l.look.filter((p) => plain(p) && Object.values(p).every(Number.isFinite)) : [];
      return { who: l.who, text: l.text, scene: typeof l.scene === 'string' ? l.scene : '', ...(at.length ? { look: at } : {}) };
    });
  }
  if (plain(x?.quick)) out.quick = x.quick;
  return out;
}

/** Check a game from outside and hand back a clean envelope. @param {any} box parsed JSON @returns {Envelope} throws SaveError */
export function openBox(box) {
  if (!plain(box) || box.game !== BRAND.storage || !plain(box.data)) throw new SaveError('foreign');
  const { data } = box, { version } = data;
  if (!Number.isSafeInteger(version)) throw new SaveError('foreign');
  // The rest may look different in games of later versions
  if (version > SAVE_VERSION || box.version > SAVE_VERSION) throw new SaveError('newer');
  if (!canRead(version) || !plain(data.state)) throw new SaveError('broken', 'version');
  const { heights, sys, ...state } = data.state, { script, ...systems } = plain(sys) ? sys : {};
  walk([state, systems], true);
  // The variables of the scripts of a land: any number, long texts; the functions themselves are never in the file
  walk(script ?? {}, false, MAX_SCRIPT_TEXT);
  walk(data.extra ?? {}, false);
  walk(data.story ?? {}, true);
  if (typeof heights !== 'string') throw new SaveError('broken', 'heights');
  if (state.entities?.length > MAX_THINGS) throw new SaveError('broken', 'things');
  // The name of a creature is the only free text of a player
  for (const c of [state.options, state.options?.from?.creature, ...(Array.isArray(state.entities) ? state.entities : [])]) if (plain(c) && 'name' in c) c.name = line(c.name, MAX_NAME);
  const clean = { version, land: data.land, seed: data.seed, tick: data.tick, extra: cleanExtra(data.extra), ...(plain(data.story) ? { story: data.story } : {}), state: data.state };
  const head = { ...cleanHead(box.head), version, land: line(data.land ?? '', 40), tick: count(data.tick), at: count(box.savedAt, 8.64e15) };
  return { game: BRAND.storage, version, savedAt: head.at, head, data: clean };
}

/** A game from outside, checked beside the game. @param {Blob} blob a file or an answer of the server @returns {Promise<Envelope>} rejects with SaveError */
export async function readGame(blob, { cloud = false, spawn = spawnReader, ms = TRIAL_MS } = {}) {
  if (blob.size > MAX_BYTES + AROUND) throw new SaveError('size');
  const text = await blob.text(), worker = spawn();
  if (!worker) { await loadMachine(); return (await import('./saveTrial.js')).readText(text, cloud); }
  try {
    return await new Promise((ok, bad) => {
      const timer = setTimeout(() => bad(new SaveError('broken', 'time')), ms), end = (fn, v) => { clearTimeout(timer); fn(v); };
      worker.onmessage = ({ data }) => (data.box ? end(ok, data.box) : end(bad, new SaveError(data.code, data.detail)));
      worker.onerror = (e) => { e.preventDefault?.(); end(bad, new SaveError('broken', 'worker')); };
      worker.postMessage({ text, cloud });
    });
  } finally { worker.terminate(); }
}
/** @returns {Worker|null} null: none here, then the check runs in the page */
function spawnReader() { try { return new Worker(new URL('./saveFile.worker.js', import.meta.url), { type: 'module' }); } catch { return null; } }

// ---------- out ----------

const two = (n) => String(n).padStart(2, '0');
/** little-god-beach-2026-12-25.json, in the time of the player @param {Envelope} box */
export function fileName(box) {
  const d = new Date(box.savedAt);
  return `${BRAND.storage}-${String(box.head.land).replace(/[^a-z0-9-]/gi, '') || 'game'}-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`;
}
/**
 * Give the player the file: share sheet on phones, download otherwise.
 * @param {Envelope} box @returns {Promise<'shared'|'saved'|'cancelled'>}
 */
export async function sendFile(box, { nav = navigator, doc = document, touch = matchMedia('(pointer: coarse)').matches } = {}) {
  const name = fileName(box), file = new File([JSON.stringify(box)], name, { type: 'application/json' });
  if (touch && nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file] }); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return 'cancelled'; /* refused: download */ }
  }
  const url = URL.createObjectURL(file), a = Object.assign(doc.createElement('a'), { href: url, download: name });
  doc.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'saved';
}
