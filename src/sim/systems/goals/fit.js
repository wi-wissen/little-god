// A saved game and a newer version of its story: the rows of the state are fitted to the table of today. What is the same stays as it is.

import { Hasher } from '../../hash.js';
import { begin } from './look.js';
import { nodes } from './tree.js';

const WAIT = 0, OPEN = 1, DONE = 2, CLOSED = 3;

/** What the counters of a condition stand for. Limits do not count: 20 people instead of 30 keep what was counted. */
const meaning = (p) => (p ? [...nodes(p.tree)].filter((e) => e.slot !== undefined).map((e) => (e.t === 'ev' || e.t === 'more' ? e : e.t)) : []);
const MARKS = new WeakMap();
const markOf = (row) => { let m = MARKS.get(row); if (m === undefined) MARKS.set(row, m = new Hasher().value(['when', 'cond', 'until'].map((k) => meaning(row[k]))).value32); return m; };
/** Row → mark of its counters, saved beside the state (serialize.js); it counts for no hash */
export const marksOf = (rows) => Object.fromEntries(rows.map((r) => [r.id, markOf(r)]));

const whole = (n) => Number.isSafeInteger(n), wholes = (l) => Array.isArray(l) && l.every(whole);
const sound = (st) => st && typeof st === 'object' && whole(st.s) && st.s >= WAIT && st.s <= CLOSED && whole(st.at) && wholes(st.n) && wholes(st.w) && (st.u === undefined || wholes(st.u)) && (st.up === undefined || (wholes(st.up) && st.up.length === 2));

/**
 * @param {any} w view of the god whose states they are @param {any[]} rows @param {Record<string, any>} states @param {Record<string, number>|undefined} marks those of the save
 * @param {(w: any, row: any) => any} start a row that waits for its turn
 * @returns {Record<string, any>|null} the new states, null when nothing had to change
 */
export function fitRows(w, rows, states, marks, start) {
  if (!states || typeof states !== 'object' || !Object.values(states).every(sound)) throw new Error('Save game is damaged: the state of the quests cannot be read');
  const out = {}, known = new Set(rows.map((r) => r.id));
  let changed = Object.keys(states).some((id) => !known.has(id));
  // A row that has a new name goes on where it was: def.renamed { new: old }. Both may exist: what one row did is then done by two
  for (const [now, was] of Object.entries(w.sim.def.renamed ?? {})) if (!states[now] && states[was]) { states = { ...states, [now]: structuredClone(states[was]) }; changed = true; }
  for (const r of rows) {
    const st = states[r.id];
    if (!st) { out[r.id] = start(w, r); changed = true; continue; }
    out[r.id] = st;
    // Counters that mean something else now begin again. Saves without marks: their number has to tell. A row that needs none may have some: deeds of a land lay them there.
    const mark = marks?.[r.id], fits = (p, n) => (mark === undefined ? !p?.slots || n.length === p.slots : mark === markOf(r) && n.length >= (p?.slots ?? 0)), fresh = (p) => (p ? begin(w, p) : []);
    if ((st.s === WAIT || r.kind === 'way') && !fits(r.when, st.w)) { st.w = fresh(r.when); changed = true; }
    if ((st.s === OPEN || (st.s === WAIT && r.kind === 'step')) && !fits(r.cond, st.n)) { st.n = fresh(r.cond); changed = true; }
    if (st.u && st.s === OPEN && !fits(r.until, st.u)) { delete st.u; changed = true; }
  }
  for (const q of rows) if (q.kind === 'quest' || q.kind === 'trifle') {
    const st = out[q.id];
    if (st.way && !known.has(st.way)) { delete st.way; changed = true; }
    for (const x of q.ways) {
      const way = out[x.id], want = st.s === OPEN ? OPEN : st.s === WAIT ? WAIT : st.way === x.id ? DONE : CLOSED;
      if (way.s === want || states[x.id]) continue;
      Object.assign(way, { s: want, at: w.sim.tick, n: want === OPEN ? begin(w, x.cond) : [] });
    }
  }
  return changed ? out : null;
}
