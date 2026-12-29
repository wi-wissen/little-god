// A whole world on its way to another player: packing, checking, comparing. A state from outside goes into the own game, so it is
// taken only if it is bounded, plain, belongs to this game and runs.

import { deflateSync, Inflate } from 'fflate';
import { Hasher } from '../sim/hash.js';
import { loadGame, saveGame } from '../sim/serialize.js';
import { GRID } from '../sim/terrain.js';
import { isWord, plain } from './trust.js';

/** Bytes unpacked, values, depth, largest number, things, steps on trial */
const MOST = { bytes: 24e6, values: 1e6, depth: 24, number: 2 ** 32, things: 20000, trial: 20, chars: 4e5, errors: 20_000 };
/** Base64 of the height map */
const HEIGHTS = Math.ceil((GRID * GRID * 4) / 3) * 4;
/** Names are shown to people. In a shared game all come from the land; a world of somebody's own brings its words along. */
const NAMES = new Set(['', 'home', 'east', 'south', 'west', 'alder', 'brook', 'clover', 'dune', 'elder']);

/** @param {import('../sim/sim.js').Sim} sim between two steps: what computer gods have already queued for the next one belongs to it */
export const packState = (sim) => deflateSync(new TextEncoder().encode(JSON.stringify(saveGame(sim))), { level: 6 });

function unpack(bytes) {
  const parts = [];
  let size = 0;
  const inflate = new Inflate((chunk) => { size += chunk.length; if (size > MOST.bytes) throw new Error('state: too large'); parts.push(chunk); });
  for (let i = 0; i < bytes.length; i += 4096) inflate.push(bytes.subarray(i, i + 4096), i + 4096 >= bytes.length);
  const all = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { all.set(p, at); at += p.length; }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(all));
}

const need = (ok, what) => { if (!ok) throw new Error(`state: ${what}`); };
const NUMBER = /^-?\d+$/;
/** A word, or several put together with numbers as keys are ('fear 704 0'); never a sentence. */
function isLabel(v, words) {
  if (words?.has(v)) return true;
  if (v.length > 60) return false;
  if (isWord(v)) return v !== '';
  const parts = v.split(/[ :|,]/);
  return parts.some((p) => NUMBER.test(p)) && parts.every((p) => NUMBER.test(p) || (p && (isWord(p) || !!words?.has(p))));
}
/** Plain, whole and without free text, all the way down. */
function checkValues(root, words, most = MOST.number) {
  let n = 0;
  const look = (v, depth) => {
    need(++n <= MOST.values && depth <= MOST.depth, 'too much');
    if (typeof v === 'number') { need(Number.isSafeInteger(v) && Math.abs(v) <= most, 'number'); return; }
    if (typeof v === 'string') { need(v === '' || isLabel(v, words), `text ${v.slice(0, 60)}`); return; }
    if (v === null || typeof v === 'boolean') return;
    if (Array.isArray(v)) { for (const e of v) look(e, depth + 1); return; }
    for (const k of Object.keys(v)) {
      need(isLabel(k, words), `field ${k.slice(0, 60)}`);
      need(k !== 'name' || NAMES.has(v[k]) || !!words?.has(v[k]), `name ${String(v[k]).slice(0, 60)}`);
      look(v[k], depth + 1);
    }
  };
  look(root, 0);
}
/** Functions of a story (sim/scripting/host.js): their variables may be sentences of this story. Mistakes are for its author, nobody here sees them. */
function checkScript({ errors, ...script }, speech) {
  let chars = 0;
  /** Handles to texts and conditions are JSON: every word in it counts */
  const inside = (v, depth) => { if (typeof v === 'string') return speech(v) || isLabel(v); if (v === null || typeof v !== 'object') return true; return depth < MOST.depth && Object.keys(v).every((k) => (Array.isArray(v) || speech(k) || isLabel(k)) && inside(v[k], depth + 1)); };
  const handle = (v) => { if (!/^[[{]/.test(v)) return false; try { return inside(JSON.parse(v), 0); } catch { return false; } };
  const known = { has: (v) => (chars += v.length) < MOST.chars && (speech(v) || handle(v)) };
  need(Array.isArray(errors) && errors.length <= 5 && JSON.stringify(errors).length < MOST.errors, 'mistakes');
  checkValues(script, known, Number.MAX_SAFE_INTEGER);
}
const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : plain(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));

/** Unpack and check. Throws whenever anything is not as it should be.
 *  @param {Uint8Array} bytes @param {{ tick: number, seed: number, options: any, land?: string, words?: Set<string>, speech?: (text: string) => boolean, marks?: any }} game what all agreed on at the start; words, speech, marks: of a world of somebody's own (world.js) @returns {import('../sim/sim.js').Sim} */
export function readState(bytes, { tick, seed, options, land = 'skirmish', words, speech, marks }) {
  const data = unpack(bytes), s = data?.state;
  need(plain(data) && plain(s) && data.land === land && data.seed === seed && data.tick === tick, 'another game');
  need(plain(s.options) && same(s.options, options), 'options');
  need(typeof s.heights === 'string' && s.heights.length === HEIGHTS && /^[A-Za-z0-9+/]+=*$/.test(s.heights), 'heights');
  const { heights: _heights, ...rest } = s;
  // Only stories have functions
  if (speech && plain(s.sys) && plain(s.sys.script)) { const { script, ...sys } = s.sys; checkScript(script, speech); checkValues({ ...rest, sys }, words); } else checkValues(rest, words);
  need(Array.isArray(s.gods) && s.gods.length > 0 && s.gods.length <= 4 && s.gods.every((g, i) => plain(g) && g.id === i && plain(g.hand)), 'gods');
  need(plain(s.sys) && Array.isArray(s.queue) && s.queue.length < 500 && s.queue.every((c) => plain(c) && typeof c.type === 'string'), 'systems');
  need(Array.isArray(s.entities) && s.entities.length <= MOST.things && Number.isSafeInteger(s.nextId), 'things');
  // Small hidden things have numbers of their own (systems/trifles.js), so the numbers do not have to rise, only differ
  const ids = new Set(), end = Math.max(s.nextId, Number.isSafeInteger(s.sys.goals?.extraId) ? s.sys.goals.extraId : 0);
  for (const e of s.entities) { need(plain(e) && Number.isSafeInteger(e.id) && e.id > 0 && !ids.has(e.id) && e.id < end && typeof e.kind === 'string' && Number.isSafeInteger(e.x) && Number.isSafeInteger(e.z), 'thing'); ids.add(e.id); }
  data.extra = {}; data.story = marks;
  // Does it live? This copy is thrown away
  const trial = loadGame(data);
  trial.run(MOST.trial);
  trial.hash();
  return loadGame(data);
}

/** Hash for each part of the world. @returns {Record<string, number>} */
export function hashParts(sim) {
  const h = (v) => new Hasher().value(v).value32, out = { ids: sim.nextId, rng: h(sim.rng.getState()), terrain: h(sim.terrain.heights), gods: h(sim.gods) };
  for (const id of Object.keys(sim.sys).sort()) out[`sys.${id}`] = h(sim.sys[id]);
  for (const kind of [...sim.kinds.keys()].sort()) if (sim.count(kind)) out[`kind.${kind}`] = h(sim.list(kind));
  out.queue = h(sim.queue);
  return out;
}
/** The first part in which two worlds differ, '' if none does. */
export function firstDifference(a, b) { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (a[k] !== b[k]) return k; return ''; }
