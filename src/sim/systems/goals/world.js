// What the campaign tables look at: towns, places, gods and things by their names. One view per evaluation, caches included.

import { GOALS as G } from '../../data/goals.js';
import { M, dist2 } from '../../fixed.js';
import { hostile } from '../../relations.js';
import { creatureOf as creatureOfGod } from '../creature.js';
import { named } from '../people.js';
import { relicOf } from '../relics.js';
import { isDone, isFree } from '../../town.js';

/** The player of the campaign. Playing together, everybody has quests of their own (personsOf). */
export const GOD = 0;
/** Whose story it is: the player, or all people at the table (god.seat, systems/seats.js), also while a computer stands in for one of them. @returns {number[]} */
export function personsOf(sim) {
  if (!sim.gods[GOD]?.seat) return [GOD];
  const out = sim.gods.filter((g) => g.seat === 'human').map((g) => g.id);
  return out.length ? out : [GOD];
}
/** What the engine keeps for a player: tick of the last sign of life, place of the hand, attacks that were announced (see goals.js) */
export const fresh = () => ({ moved: 0, hand: [0, 0], alarm: 0, raids: 0, raided: 0 });

/** The world as one god sees it: own town, hand, creature, enemies. me: his number. @param {any} sim @param {number} [me] */
export function view(sim, me = GOD) {
  const w = {
    sim, me, def: sim.def, state: sim.sys.goals, god: sim.gods[me], memo: /** @type {any} */ ({}),
    /** God 0 has it in the state itself, other people who play along in state.seats; computer gods need none */
    get own() { return me ? w.state.seats?.[me] ?? (w.memo.own ??= fresh()) : w.state; },
    /** The state of the quests of this god; a computer god sees that of the player */
    get rows() { return w.own.rows ?? w.state.rows; },
    /** The same moment for another god, null if there is none */
    as(god) { return god === me ? w : sim.gods[god] ? ((w.memo.as ??= {})[god] ??= view(sim, god)) : null; },
    get towns() { return (w.memo.towns ??= sim.list('town')); },
    get heads() { return (w.memo.heads ??= countBy(sim, false)); },
    /** … without the named ones: those stay where they are, whoever wins the town */
    get folk() { return (w.memo.folk ??= countBy(sim, true)); },
    get creature() { return creatureOf(w, me); },
  };
  return w;
}
/** Town id → people. People of a town mostly follow each other. */
function countBy(sim, unnamed) {
  const out = new Map();
  let town = -1, n = 0;
  for (const p of sim.list('person')) {
    if (unnamed && p.named) continue;
    if (p.town !== town) { if (n) out.set(town, (out.get(town) ?? 0) + n); town = p.town; n = 0; }
    n++;
  }
  if (n) out.set(town, (out.get(town) ?? 0) + n);
  return out;
}
export const creatureOf = (w, god) => creatureOfGod(w.sim, god);

/** An attack on the player is announced; the second warning, when the troops come close, belongs to the same one. */
export function alarm({ sim, own }, ticks) {
  if (!own.raided || sim.tick - own.raided > G.sameRaid) own.raids++;
  own.raided = sim.tick;
  own.alarm = Math.max(own.alarm, sim.tick + ticks);
}

/** 'hromm' or '1' → id of the god, −1 if there is none */
export function godId(w, name) { const g = /^\d+$/.test(name) ? w.sim.gods[Number(name)] : w.sim.gods.find((x) => x.name === name); return g?.id ?? -1; }

const first = (w, god) => w.towns.find((t) => t.god === god) ?? null;
/** 'town' or 'home' is the first town of the god who looks, 'town:hromm' or 'town:1' that of another one, everything else a town by its name; null when it has vanished. */
export function townBy(w, name) {
  if (name === 'town' || name === 'home') return first(w, w.me);
  if (name.startsWith('town:')) { const g = godId(w, name.slice(5)); return g < 0 ? null : first(w, g); }
  return w.towns.find((t) => t.name === name) ?? null;
}
export const headsOf = (w, t) => (t ? w.heads.get(t.id) ?? 0 : 0);

/** 'relic:table', 'who:bero', 'tag:smokehouse', 'creature', 'creature:hromm' → the thing, null when there is none, undefined when the name means something else */
export function thing(w, name) {
  const [kind, key] = name.split(':');
  if (kind === 'tag') return tagged(w.sim, key);
  if (kind === 'relic') return relicOf(w.sim, key);
  if (kind === 'who') return named(w.sim, key);
  if (kind === 'creature') return creatureOf(w, key ? godId(w, key) : w.me);
  return undefined;
}

/** A place can be several points: all own altars. @returns {{ x: number, z: number }[]} in mm */
export function placesOf(w, name) {
  const xz = /^\(\s*(\d+)\s*,\s*(\d+)\s*\)$/.exec(name);
  if (xz) return [{ x: Number(xz[1]) * M, z: Number(xz[2]) * M }];
  if (name === 'altar') return (w.memo.altars ??= [...w.sim.all('building')].filter((b) => b.type === 'altar' && isDone(b) && w.sim.get(b.town)?.god === w.me));
  if (name === 'hand') return [w.god.hand];
  const e = thing(w, name);
  if (e !== undefined) return e ? [e] : [];
  const p = townBy(w, name) ?? (Object.hasOwn(w.def.places ?? {}, name) ? w.def.places[name] : null);
  return p ? [p] : [];
}
export const placeOf = (w, name) => (name ? placesOf(w, name)[0] ?? null : null);
export const within = (w, place, r, x, z) => placesOf(w, place).some((p) => dist2(p.x, p.z, x, z) <= r * r);

const PILE = new Set(['food', 'wood', 'ore']);
/** What near() can count: [name, …] or name:…; rock:1300 at least so large, rock:market the named ones of the story @returns {number} */
export function nearCount(w, what, place, r) {
  const [kind, more] = what.split(':');
  if (kind === 'hand') return within(w, place, r, w.god.hand.x, w.god.hand.z) ? 1 : 0;
  const e = thing(w, what);
  if (e !== undefined) return e && isFree(e) && within(w, place, r, e.x, e.z) ? 1 : 0;
  const seen = new Set();
  let n = 0;
  for (const p of placesOf(w, place)) for (const o of w.sim.near(p.x, p.z, r, PILE.has(kind) ? 'pile' : kind === 'enemy' ? 'person' : kind)) {
    // sim.near() counts from the edge of large things, a quest from their middle
    if (seen.has(o.id) || !isFree(o) || dist2(p.x, p.z, o.x, o.z) > r * r) continue;
    if (PILE.has(kind)) { if (o.res !== kind) continue; n += o.amount; }
    else if (kind === 'enemy') { if (!isEnemy(w, o)) continue; n++; }
    else if (kind === 'rock' && more ? (/^\d/.test(more) ? o.size < Number(more) : !o.named?.startsWith(more)) : kind === 'building' && more && o.type !== more) continue;
    else n++;
    seen.add(o.id);
  }
  return n;
}
export const NEAR = new Set(['tree', 'rock', 'person', 'animal', 'building', 'enemy', 'hand', 'relic', 'who', 'creature', 'pile', 'group', 'fire', 'tag', ...PILE]);

/** Soldier of a god who is at war with the one who looks */
export function isEnemy(w, p) {
  if (!p.platoon) return false;
  const god = w.sim.get(p.platoon)?.god ?? w.sim.get(p.town)?.god;
  return god !== undefined && god !== w.me && god >= 0 && hostileTo(w, god);
}
const hostileTo = (w, god) => hostile(w.sim, god, w.me);

/** Give a thing a name for ev(…{id:name}); lands do that for buildings and groups. It outlives the thing. */
export const tag = (sim, e, name) => { sim.sys.goals.tags[e.id] = name; };
/** The first living thing with this name */
export const tagged = (sim, name) => { for (const id in sim.sys.goals.tags) if (sim.sys.goals.tags[id] === name && sim.get(Number(id))) return sim.get(Number(id)); return null; };
