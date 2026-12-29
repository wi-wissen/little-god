// Prepares the rows of a land. A row: { id, when?, if?, until?: conditions, do?: [deeds], again?: ticks, at?: place }, see goals/tree.js.
//
// The id decides what a row is:
//   t1, t2 …    step: speaks lN.t1; hint lN.t1.tip after 40 s without progress; praise lN.t1.ok. Counts from the start of the land:
//               whoever does it before its turn only hears the praise
//   q1          quest: asks with .ask, .f, .r once `when` is met; at most three young ones are open, none begins during an attack
//   q1.g, q1.b  its solutions; the first one that is met counts and speaks its line
//               even: a solution that is neither kind nor cruel, it moves neither the alignment nor whose advice comes first. One solution is enough
//   k1          trifle: like a quest with its solutions k1.g and k1.b, only that nobody hears of it before it is found
//   goal, hold, last  duty (gold), shown from the start or once `when` is met
//   all others  event: when `when` was met, `if` is watched, then `do`; speaks the line lN.<id> if there is one. again: may return after that
// `skip` of a step: the player may leave it out, with all others that say so (command skipSteps).
// `stuck` of a step: its hint comes only while this holds. `until` closes an open row without a result. `at` is the place the UI points to, otherwise the first one that `if` names.

import { nodes, plan } from './tree.js';

const KINDS = [[/^t\d+$/, 'step'], [/^q\d+$/, 'quest'], [/^k\d+$/, 'trifle'], [/^[qk]\d+\.\w+$/, 'way'], [/^(goal|hold|last)$/, 'goal']];
const CACHE = new WeakMap();
const planned = (c) => (c ? plan(c) : null);

/** @returns {{ rows: any[], by: Record<string, any> }} */
export function rowsOf(table, prefix) {
  let t = CACHE.get(table);
  if (t) return t;
  const rows = table.map((r) => {
    const kind = KINDS.find(([re]) => re.test(r.id))?.[1] ?? 'event';
    return { id: r.id, kind, line: `${prefix}.${r.id}`, quest: r.id.split('.')[0], when: planned(r.when), cond: planned(r.if), until: planned(r.until), stuck: planned(r.stuck), again: r.again ?? 0, even: r.even ?? 0, skip: r.skip ?? 0, acts: r.do ?? [], at: r.at ?? (r.if ? placesIn(r.if)[0] ?? '' : ''), to: r.to ?? '', ways: [], places: kind === 'way' ? [...new Set([r.at, r.to, ...placesIn(r.if)].filter(Boolean))] : [] };
  });
  t = { rows, by: Object.fromEntries(rows.map((r) => [r.id, r])) };
  for (const r of rows) {
    if (r.kind !== 'way') continue;
    if (!t.by[r.quest]) throw new Error(`${r.id} has no quest`);
    t.by[r.quest].ways.push(r);
  }
  for (const r of rows) if (r.kind === 'quest') r.at ||= r.ways.map((x) => x.at).find(Boolean) ?? '';
  CACHE.set(table, t);
  return t;
}
/** The places in a condition, in the order in which it names them */
function placesIn(tree) {
  const out = [];
  for (const n of tree ? nodes(tree) : []) {
    if (n.place) out.push(n.place);
    else if (n.t === 'fn' && n.name === 'near') out.push(n.args[1]);
    // Where a throw begins
    if (typeof n.where?.from === 'string') out.push(n.where.from.split('/')[0]);
  }
  return out;
}
