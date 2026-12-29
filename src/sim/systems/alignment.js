// Good and evil of the gods (section 9). Every deed adds a small amount that fades with repetition.
// sim.sys.alignment[god] = { fine: millionths of a percentage point, deeds: { [key]: [weight in millionths, tick] }, uprooted trees … }

import { ALIGN as A, DEEDS } from '../data/alignment.js';
import { BUILDINGS } from '../data/buildings.js';
import { GOALS } from '../data/goals.js';
import { DAY, clamp, idiv } from '../fixed.js';
import { inInfluence } from './influence.js';

const FULL = 1000000;
/** god.alignment 1000 = 100 % = 10^8 millionths of a point */
const UNIT = 100000;

function stateOf(sim, god) {
  const s = (sim.sys.alignment[god] ??= { fine: 0, deeds: {} }), a = sim.gods[god].alignment;
  // Set from outside (land, test)
  if (idiv(s.fine, UNIT) !== a) s.fine = a * UNIT;
  return s;
}

/** How much the next deed of this kind counts, permille (for the UI). */
export function weightOf(sim, god, key) {
  const d = sim.sys.alignment[god]?.deeds[key];
  return d ? idiv(Math.min(FULL, d[0] + idiv((sim.tick - d[1]) * A.recover * 1000, DAY)), 1000) : 1000;
}

/** Deeds reported in this tick, so that the ones read from events do not count twice. */
function today(sim) {
  if (sim.cache.deeds?.tick !== sim.tick) sim.cache.deeds = { tick: sim.tick, count: {} };
  return sim.cache.deeds.count;
}

/** One of the eight lands, whose alignment goes along from land to land */
export const inCampaign = (sim) => Object.hasOwn(GOALS.won, sim.land);

/** What of a deed stays: everyday life carries only a little way to either side (ALIGN.everyday). */
function lasting(sim, key, fine, add) {
  const E = A.everyday;
  if (!inCampaign(sim) || !E.keys.includes(key)) return add;
  const side = add < 0 ? -1 : 1, all = side * add, full = Math.min(all, Math.max(0, E.reach * UNIT - side * fine));
  return side * (full + idiv((all - full) * E.beyond, 1000)) + 0;
}

/** A deed counts for a god, less with every repetition. key of DEEDS in data/alignment.js, n = how many. */
export function deed(sim, god, key, n = 1) {
  if (!sim.gods[god] || !DEEDS[key] || n <= 0) return;
  const s = stateOf(sim, god), d = (s.deeds[key] ??= [FULL, sim.tick]), count = today(sim), k = `${god}.${key}`;
  count[k] = (count[k] ?? 0) + n;
  let w = Math.min(FULL, d[0] + idiv((sim.tick - d[1]) * A.recover * 1000, DAY)), sum = 0;
  for (let i = Math.min(n, A.most); i > 0; i--) { sum += w; w = Math.max(A.least * 1000, idiv(w * A.repeat, 1000)); }
  s.deeds[key] = [w, sim.tick];
  const add = lasting(sim, key, s.fine, idiv(DEEDS[key] * sum, 1000));
  s.fine = clamp(s.fine + add, -1000 * UNIT, 1000 * UNIT);
  sim.gods[god].alignment = idiv(s.fine, UNIT) + 0;
  sim.emit('deed', { god, key, n, amount: idiv(add, 1000) + 0 });
}

/** The last deed of this kind, or n of them, never happened: give back what it cost and the weight. */
function undo(sim, god, key, cost, n = 1) {
  const s = stateOf(sim, god), d = s.deeds[key];
  if (d) for (let i = 0; i < n; i++) d[0] = Math.min(FULL, Math.ceil((d[0] * 1000) / A.repeat));
  s.fine = clamp(s.fine - cost, -1000 * UNIT, 1000 * UNIT);
  sim.gods[god].alignment = idiv(s.fine, UNIT) + 0;
}

const godOf = (sim, town) => sim.get(town)?.god ?? -1;

/** Was the death a deed of the god? Defence within one's own border costs nothing. */
function isKill(sim, e) {
  if (!sim.gods[e.by] || A.exempt.includes(e.cause)) return false;
  const god = godOf(sim, e.town);
  return god < 0 || god === e.by || !sim.cache.influence || !inInfluence(sim, e.by, e.x, e.z);
}

/** What other systems reported in this tick. Trees carry `pulled` from being uprooted until they are planted again. */
function readEvents(sim) {
  const sums = new Map(), add = (god, key, n = 1) => { if (sim.gods[god]) sums.set(`${god}.${key}`, [god, key, (sums.get(`${god}.${key}`)?.[2] ?? 0) + n]); };
  // Trees taken in this tick; and those that are already back in their place
  const taken = [], built = [], back = new Set();
  for (const e of sim.events) if (e.back) back.add(e.id);
  for (const e of sim.events) {
    switch (e.type) {
      case 'grabbed': case 'setDown': case 'treeFelled': {
        const t = sim.get(e.id);
        if (t?.kind !== 'tree') break;
        if (e.back) { if (e.cost !== undefined) { delete t.pulled; undo(sim, e.god, 'treeUprooted', e.cost); } break; }
        if (e.type === 'grabbed' && back.has(e.id) && !t.root) break;
        if (e.type === 'setDown') { if (!t.uprooted && t.pulled) { delete t.pulled; add(e.god, 'treePlanted'); } break; }
        // Trees that people or creatures fell are no deed of the god
        if (!t.pulled && (e.type === 'grabbed' || sim.get(e.by)?.kind === 'rock')) { add(e.god, 'treeUprooted'); if (t.root) taken.push([e.god, t]); }
        t.pulled = 1;
        break;
      }
      case 'burnt': if (e.kind === 'tree') add(e.god, 'treeUprooted'); break;
      case 'died':
        if (e.cause === 'hunger') add(godOf(sim, e.town), 'starved');
        else if (isKill(sim, e)) add(e.by, 'killed');
        break;
      case 'buildStart': {
        const a = BUILDINGS[e.building]?.align ?? 0, key = a > 0 ? 'buildGood' : 'buildEvil', b = sim.get(e.id);
        if (a) { add(e.god, key, Math.abs(a)); if (b) built.push([e.god, key, b, Math.abs(a)]); }
        break;
      }
      // Torn down by the own god: as if it had never been built
      case 'demolished': if (e.deed && sim.gods[e.god]) undo(sim, e.god, BUILDINGS[e.building].align > 0 ? 'buildGood' : 'buildEvil', e.deed, Math.abs(BUILDINGS[e.building].align)); break;
      default:
    }
  }
  const done = today(sim);
  for (const [k, [god, key, n]] of sums) {
    const mine = key === 'treeUprooted' ? taken.filter(([g]) => g === god) : [], homes = built.filter((b) => b[0] === god && b[1] === key), was = stateOf(sim, god).fine;
    deed(sim, god, key, n - (done[k] ?? 0));
    // What it cost, in case the tree is put back
    const each = idiv(sim.sys.alignment[god].fine - was, n) + 0;
    for (const [, t] of mine) t.root[2] = each;
    for (const [, , b, k] of homes) if (each) b.deed = each * k;
  }
}

/** Once a day: how do the people of a god fare? */
function judge(sim) {
  const moods = new Map();
  for (const p of sim.all('person')) { const m = moods.get(p.town) ?? [0, 0]; m[0] += p.mood ?? 0; m[1]++; moods.set(p.town, m); }
  for (const g of sim.gods) {
    let sum = 0, heads = 0, poor = 0;
    for (const t of sim.all('town')) {
      const m = t.god === g.id ? moods.get(t.id) : null;
      if (!m) continue;
      sum += m[0]; heads += m[1];
      if (t.hungry || m[0] < A.neglectedBelow * m[1]) poor++;
    }
    if (poor) deed(sim, g.id, 'neglected', poor);
    else if (sum > A.happyAbove * heads) deed(sim, g.id, 'happy');
  }
}

export default {
  id: 'alignment',
  init: () => ({}),
  tick(sim) {
    if (sim.events.length) readEvents(sim);
    if (sim.tick % DAY === 0) judge(sim);
  },
};
