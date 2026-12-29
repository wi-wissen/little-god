// Evaluates conditions (goals/tree.js, prepared by plan()). Counters of a row lie in a flat list of whole numbers.

import { idiv, isqrt, dist2, M } from '../../fixed.js';
import { parts, secs } from './tree.js';
import { VALUES } from './values.js';
import { godId, within } from './world.js';

const DONE = 2;

/** Counters at the beginning. @returns {number[]} */
export function begin(w, { tree, slots }) { const n = Array(slots).fill(0); reset(w, tree, n); return n; }
function reset(w, e, n) {
  if (e.t === 'more') { n[e.slot] = 0; n[e.slot] = value(w, e.a, n); return; }
  if (e.slot !== undefined) n[e.slot] = 0;
  // Only the first link of a chain; the others begin when it is their turn
  if (e.t === 'then') { reset(w, e.of[0], n); return; }
  for (const k of parts(e)) reset(w, k, n);
}

// ---------- events ----------

/** Events that belong to the owner of the town or person, not to a god that did them */
const OWNED = new Set(['built', 'born', 'died', 'disciple', 'dismissed']);
/** One event with everything that is known about its thing: { type, god, kind, who, relic, tag, amount, size, flew, from, x, z, town } */
function facts(w, e) {
  const { sim, state } = w, o = e.id === undefined ? undefined : sim.get(e.id), f = state.flights[e.id], town = sim.get(e.town ?? o?.town);
  const x = e.x ?? o?.x ?? town?.x, z = e.z ?? o?.z ?? town?.z;
  return {
    ...e, x, z, town: town?.name ?? '', god: e.god ?? (OWNED.has(e.type) ? town?.god : undefined), owner: town?.god ?? -1,
    kind: e.kind ?? o?.kind ?? f?.[2], who: o?.named ?? f?.[3] ?? '', relic: o?.relic ?? '', tag: state.tags[e.id] ?? '', job: e.job ?? o?.job ?? '', res: e.res ?? o?.res,
    min: e.amount ?? o?.amount ?? 0, size: o?.size ?? 0, laid: state.laid[e.target ?? e.id] ?? 0, quenched: e.quenched ? 1 : 0, flew: f && f[4] ? idiv(isqrt(dist2(f[0], f[1], x, z)), M) : 0, from: f,
  };
}
/** Fields with a lower limit; all others have to be equal */
const LEAST = new Set(['min', 'size', 'flew', 'speed']);
function fits(w, node, f) {
  const { where } = node;
  if (where.god === undefined ? f.god !== undefined && f.god !== w.me : where.god !== '*' && f.god !== godId(w, where.god)) return false;
  for (const k in where) {
    const v = where[k];
    if (k === 'god') continue;
    if (LEAST.has(k)) { if (!(f[k] >= Number(v))) return false; }
    else if (k === 'from') { const [p, r] = v.split('/'); if (!f.from || !within(w, p, Number(r) * M, f.from[0], f.from[1])) return false; }
    else if (k === 'by' || k === 'owner' || k === 'was' || k === 'winnerGod') { if (f[k] !== godId(w, v)) return false; }
    else if (k === 'id') { if (f.tag !== v && f.who !== v) return false; }
    else if (k === 'type') { if (f.miracle !== v && f.building !== v) return false; }
    else if (!v.split('|').includes(String(f[k]))) return false;
  }
  return !node.place || (f.x !== undefined && within(w, node.place, node.r, f.x, f.z));
}
/** Every tick: count what has just happened. */
export function tally(w, { tree, waits }, n) {
  if (waits.size) for (const e of w.sim.events) if (waits.has(e.type)) { count(w, tree, n); return; }
}
function count(w, e, n) {
  if (e.t === 'ev') {
    for (const ev of w.sim.events) if (ev.type === e.type) {
      const f = facts(w, ev);
      if (fits(w, e, f)) n[e.slot] = whole(n[e.slot] + (e.add ? Math.max(0, Math.trunc(f[e.add]) || 0) : 1));
    }
  } else if (e.t === 'then') { if (e.of[n[e.slot]]) count(w, e.of[n[e.slot]], n); }
  else for (const k of parts(e)) count(w, k, n);
}

// ---------- values and conditions ----------

/** Counters are saved as whole numbers: a story may not calculate its way out of what they can hold. */
const MOST = Number.MAX_SAFE_INTEGER, whole = (v) => Math.max(-MOST, Math.min(MOST, v));
const isDone = (w, e) => (e.god === undefined ? w : w.as(e.god))?.rows[e.id]?.s === DONE;
function value(w, e, n) {
  switch (e.t) {
    case 'num': return e.v;
    case 'ev': return n[e.slot];
    case 'more': return whole(value(w, e.a, n) - n[e.slot]);
    case 'bin': { const a = value(w, e.a, n), b = value(w, e.b, n); return whole(e.op === '+' ? a + b : e.op === '-' ? a - b : a * b); }
    case 'row': return isDone(w, e) ? 1 : 0;
    default: {
      const f = VALUES[e.name], v = e.god === undefined ? w : w.as(e.god);
      if (!f) throw new Error(`Unknown value ${e.name}`);
      // A god who does not play has nothing
      return v ? f.of(v, e.args, e.place ? e : null) : 0;
    }
  }
}
const TEST = { '>=': (a, b) => a >= b, '<=': (a, b) => a <= b, '=': (a, b) => a === b, '!=': (a, b) => a !== b, '<': (a, b) => a < b, '>': (a, b) => a > b };
/** What is counted, for the texts of the UI: goal.<is> and building.<what>, res.<what> */
function label(e) {
  if (e.t === 'more' || e.t === 'bin') return label(e.a);
  if (e.t === 'ev') return { is: 'event', what: e.where.building ?? e.where.res ?? '' };
  if (e.t === 'fn') return { is: e.name, what: e.name === 'stock' || e.name === 'built' ? e.args[1].split('|')[0] : e.name === 'gone' ? e.args[0] : '' };
  return { is: 'event', what: '' };
}
/**
 * How far is it? Also moves `for` and `then` on, so call it once per evaluation unless `peek` is set.
 * @returns {{ done: boolean, progress: number, goal: number, parts: { is: string, what: string, progress: number, goal: number }[] }}
 */
export function look(w, { tree }, n, peek = false) { return see(w, tree, peek ? [...n] : n); }

const yes = (done) => ({ done, progress: done ? 1 : 0, goal: 1, parts: [] });
function see(w, e, n) {
  switch (e.t) {
    case 'cmp': {
      const a = value(w, e.a, n), b = value(w, e.b, n), done = TEST[e.op](a, b), up = e.op === '>=' || e.op === '>' || (e.op === '=' && b > 0);
      const goal = up ? Math.max(1, e.op === '>' ? b + 1 : b) : 1, progress = done ? goal : up ? Math.max(0, Math.min(goal - 1, a)) : 0;
      return { done, progress, goal, parts: [{ ...label(e.a), progress, goal }] };
    }
    case 'row': return yes(isDone(w, e));
    case 'not': return yes(!see(w, e.a, n).done);
    case 'for': {
      const r = see(w, e.a, n), goal = Math.max(1, secs(e.ticks));
      if (!r.done) { n[e.slot] = 0; return r; }
      n[e.slot] ||= w.sim.tick;
      const past = w.sim.tick - n[e.slot], progress = Math.min(goal, secs(past));
      return { done: past >= e.ticks, progress, goal, parts: [{ is: 'for', what: '', progress, goal }] };
    }
    case 'then': {
      const last = e.of.length - 1;
      let r = see(w, e.of[Math.min(n[e.slot], last)], n);
      while (r.done && n[e.slot] < last) { reset(w, e.of[++n[e.slot]], n); r = see(w, e.of[n[e.slot]], n); }
      return r;
    }
    case 'or': {
      // The closest alternative stands for all
      const all = e.of.map((k) => see(w, k, n));
      let best = all.find((r) => r.done) ?? all[0];
      if (!best.done) for (const r of all) if (r.progress * best.goal > best.progress * r.goal) best = r;
      return best;
    }
    case 'and': {
      const all = e.of.map((k) => see(w, k, n)), ready = all.filter((r) => r.done).length;
      return { done: ready === all.length, progress: ready, goal: all.length, parts: all.flatMap((r) => r.parts) };
    }
    default: throw new Error(`A condition is missing: ${e.t}`);
  }
}
