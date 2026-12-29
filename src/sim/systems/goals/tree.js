// What the stories of the lands are made of: conditions are trees, deeds are { name, args }. Scripts (scripting/) build them with the functions
// below, so do the general lines (data/anylines.js); there is no other way to write them down.
//
//   { t: 'num', v }                                     a whole number, times in ticks
//   { t: 'fn', name, args, place?, r?, god? }           a value of goals/values.js; place and r (mm) for those that look around, god: who asks,
//                                                       without it the one whose row it is
//   { t: 'ev', type, where, add?, place?, r? }          so many events since the row holds; add: sum of a field instead
//   { t: 'more', a }                                    how much a value has grown since then
//   { t: 'bin', op: '+' | '-' | '*', a, b }
//   { t: 'cmp', op, a, b }   { t: 'row', id, god? }     a comparison; a row is done
//   { t: 'not', a }   { t: 'for', a, ticks }            … holds so long without a break
//   { t: 'and' | 'or' | 'then', of: [ … ] }             then: one after the other
//
// Arguments of values and deeds are words: names, numbers, times as "40s" or "8m".

import { M, idiv } from '../../fixed.js';

/** Ticks per unit */
export const UNIT = { s: 10, m: 600 };
export const secs = (ticks) => idiv(ticks, UNIT.s);
/** "40s", "8m", "12" → whole number (ticks for times) */
export function number(text) {
  const m = /^([+-]?\d+)([ms])?$/.exec(text);
  if (!m) throw new Error(`Not a number: ${text}`);
  return Number(m[1]) * (m[2] ? UNIT[m[2]] : 1);
}

// ---------- building ----------

const words = (args) => args.map(String);
export const num = (v) => ({ t: 'num', v });
/** value('people', 'town') */
export const value = (name, ...args) => ({ t: 'fn', name, args: words(args) });
/** event('impact', { kind: 'rock' }) */
export const event = (type, where = {}) => ({ t: 'ev', type, where });
/** … within so many metres of a place */
export const around = (e, place, metres) => ({ ...e, place, r: metres * M });
export const sum = (ev, field) => ({ ...ev, add: field });
export const more = (a) => ({ t: 'more', a });
export const calc = (op, a, b) => ({ t: 'bin', op, a, b });
const TURNED = { '<': '>', '>': '<', '<=': '>=', '>=': '<=' };
/** The question stands on the left, where the progress display looks for it: 3 < raids becomes raids > 3 */
export const compare = (op, a, b) => (a.t === 'num' && b.t !== 'num' ? { t: 'cmp', op: TURNED[op] ?? op, a: b, b: a } : { t: 'cmp', op, a, b });
const NUMBERS = new Set(['num', 'fn', 'ev', 'more', 'bin']);
/** A number alone means "at least 1" */
export const truth = (e) => (NUMBERS.has(e.t) ? compare('>=', e, num(1)) : e);
export const row = (id) => ({ t: 'row', id });
/** So long into the land */
export const after = (ticks) => compare('>=', value('time'), num(ticks));
export const not = (a) => ({ t: 'not', a: truth(a) });
export const lasting = (a, ticks) => ({ t: 'for', a: truth(a), ticks });
const joined = (t) => (...of) => (of.length === 1 ? truth(of[0]) : { t, of: of.map(truth) });
export const all = joined('and'), any = joined('or'), chain = joined('then');
/** deed('give', 'town', 'food', 300) */
export const deed = (name, ...args) => ({ name, args: words(args) });

// ---------- reading ----------

/** The parts of a node */
export const parts = (e) => e.of ?? (e.b ? [e.a, e.b] : e.a ? [e.a] : []);
/** All nodes of a tree */
export function* nodes(e) { yield e; for (const k of parts(e)) yield* nodes(k); }

const PLANS = new WeakMap();
/**
 * A condition ready to be watched: every node that counts gets its place in a flat list of whole numbers, which is what a row saves.
 * @returns {{ tree: any, slots: number, waits: Set<string> }} waits: types of the events it counts
 */
export function plan(tree) {
  let p = PLANS.get(tree);
  if (p) return p;
  p = { tree: null, slots: 0, waits: new Set() };
  const copy = (e) => {
    const out = { ...e };
    if (e.a) out.a = copy(e.a);
    if (e.b) out.b = copy(e.b);
    if (e.of) out.of = e.of.map(copy);
    if (e.t === 'ev') p.waits.add(e.type);
    if (e.t === 'ev' || e.t === 'more' || e.t === 'for' || e.t === 'then') out.slot = p.slots++;
    return out;
  };
  p.tree = copy(truth(tree));
  PLANS.set(tree, p);
  return p;
}
