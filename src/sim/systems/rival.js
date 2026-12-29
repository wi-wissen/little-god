// Gods played by the computer: they send the same commands as a player and get nothing for free (section 13). src/ai/ thinks,
// this system keeps the state, carries out the raids that a land has planned (rule R8) and judges free play.
//
// god.rival = { mind: 'splendid'|'warlike'|'cunning', skill: 0 … 2 } turns one on.
// Saved: gods: id → mind (ai/think.js), plan: next tick per planned raid of the land, raids: raids under way
//   { god, town, victim, x, z, arm, n, start, units: ids, known: platoons before the muster, sent, take,
//   enough: 1 when a house has fallen, back: tick of the return or 0 },
//   guards: town id → platoons that never leave it, out: gods without a town,
//   results: playing together, god → 'won'|'lost', brought: people who came with a wave from far away, [id, town] and, once they have given up
//   and leave the land, [id, town, x, z, tick at which they are gone at the latest]. god.quiet: no attacks before this tick.
// A land may list what is sure: raids: [{ at, every?, god, from, to, arm, n, warn? }] (then this god starts no wars of its own accord, only
// to win back what was his), garrisons: [{ god, town: name, n, arm? }]. Raids of an easy god (skill 0) tear down one house and go
// home again; the others mean to take the town (take: 0 or 1 in the raid decides otherwise).

import { MINDS, RAISED, RIVAL as R, SKIRMISH as F } from '../data/rival.js';
import { BUILDINGS } from '../data/buildings.js';
import { PEOPLE } from '../data/people.js';
import { DAY, M, TRIG, dist2, icos, idiv, isin, toward } from '../fixed.js';
import { allied, hostile } from '../relations.js';
import { reachable, walkTo, walkable } from '../nav.js';
import { newMind, think } from '../../ai/think.js';
import { advance, announce } from '../../ai/war.js';
import { centreOf, threatsTo } from '../../ai/view.js';
import { addPlatoon, menOf, platoonsOf } from './army.js';
import { dissolve } from './army/muster.js';
import { ARMS } from '../data/army.js';
import { bareOf } from './impress.js';
import { creatureOf, retire } from './creature.js';
import { isFree, townOf } from '../town.js';
import { leaveTown } from './people/life.js';
import { watch } from './rival/watch.js';

const fresh = () => ({ gods: {}, plan: [], raids: [], guards: {}, out: [] });
const listOf = (sim) => sim.def.raids ?? [];
const isNight = (sim) => sim.tick % DAY >= PEOPLE.nightAt;
const quiet = (sim, god) => sim.tick < (sim.gods[god]?.quiet ?? 0);

// ---------- raids ----------

const townNamed = (sim, name, god) => { for (const t of sim.all('town')) if ((t.name === name || t.id === name) && (god === undefined || t.god === god)) return t; return null; };
const placeOf = (sim, to) => (typeof to === 'object' ? to : townNamed(sim, to) ?? sim.def.places?.[to] ?? null);

/**
 * An attack beyond what the mind plans: warning, muster with the normal command, march.
 * @param {{ god: number, from: string|number, to: string|number|{ x: number, z: number }, n?: number, arm?: string, warn?: number, take?: number, bring?: number }} spec
 *   from: name or id of a town, to: name of a town or place,
 *   bring: 1 = they come from far away, nobody of the town is called up, and who is left goes back there @returns {boolean} does it take place?
 */
export function raid(sim, { god, from, to, n, arm = 'sword', warn = R.warn, take, bring = 0 }) {
  const g = sim.gods[god], town = townNamed(sim, from, god), at = placeOf(sim, to), s = sim.sys.rival;
  if (!g || !town || !at) return false;
  let victim = null;
  for (const t of sim.all('town')) if (t.god !== god && t.god >= 0 && (!victim || dist2(t.x, t.z, at.x, at.z) < dist2(victim.x, victim.z, at.x, at.z))) victim = t;
  if (!victim || !hostile(sim, god, victim.god)) return false;
  const men = Math.max(1, idiv((n ?? 10) * R.raid[g.rival?.skill ?? 1], 1000));
  let spot = null;
  for (let d = 40; d >= 12 && !spot; d -= 7) { const p = toward(town, at, d * M); if (walkable(sim, p.x, p.z)) spot = p; }
  if (!spot) return false;
  // Without the house for this arm they come with swords
  const muster = (kind) => ({ type: 'muster', god, town: town.id, arm: kind, size: men, x: spot.x, z: spot.z });
  if (!bring && sim.check(muster(arm)) && !sim.check(muster('sword'))) arm = 'sword';
  // Nobody to call up: no attack, and no warning of one
  if (!bring && sim.check(muster(arm)) === 'err.army.people') return false;
  s.raids.push({ god, town: town.id, victim: victim.id, x: at.x, z: at.z, arm, n: men, start: sim.tick + warn, units: [], back: 0, known: platoonsOf(sim, god).map((p) => p.id), sent: 0, take: take ?? (g.rival?.skill ? 1 : 0), ...(bring ? { bring } : {}) });
  announce(sim, god, victim, warn);
  if (bring) {
    const q = addPlatoon(sim, town, arm, arm === 'catapult' ? ARMS.catapult.crew : men, spot.x, spot.z);
    s.raids.at(-1).units = [q.id];
    (s.brought ??= []).push(...menOf(sim, q).map((p) => [p.id, town.id]));
  } else if (!sim.check(muster(arm))) sim.command(muster(arm));
  return true;
}

/** The closest shore or edge of the land that can be reached from a place; without one the place itself. */
function wayOut(sim, x, z) {
  const { terrain } = sim;
  let best = { x, z }, near = Infinity;
  for (let a = 0; a < 16; a++) {
    let at = null;
    for (let d = 4 * M; d < Math.min(near, 320 * M); d += 4 * M) {
      const px = x + idiv(isin(a * 256) * d, TRIG), pz = z + idiv(icos(a * 256) * d, TRIG), out = !terrain.inside(px, pz) || terrain.isWater(px, pz);
      if (!out) { if (walkable(sim, px, pz)) at = { x: px, z: pz }; continue; }
      if (at && reachable(sim, x, z, at.x, at.z)) { best = at; near = d; }
      break;
    }
  }
  return best;
}
const BUSY = new Set(['down', 'held', 'flee', 'eat', 'sleep']);
/** Whoever came with a wave was never one of the town. If he lays down his weapons before a gentle creature he leaves the land: on foot to the shore. */
function goBack(sim, s) {
  s.brought = s.brought.filter((row) => {
    const [id, from] = row, p = sim.get(id);
    // Dead, gone home with his platoon, or sent home by his own god: an inhabitant like the others
    if (p?.kind !== 'person' || (!p.platoon && !p.spared)) return false;
    if (p.platoon || !isFree(p) || BUSY.has(p.act)) return true;
    if (row.length < 3) {
      if (p.town !== from) return false; // somebody has won him meanwhile
      const to = wayOut(sim, p.x, p.z);
      leaveTown(sim, p, 0);
      row.push(to.x, to.z, sim.tick + R.leaving);
    }
    if (p.town) return false;
    if (sim.tick >= row[4] || dist2(p.x, p.z, row[2], row[3]) < 9 * M * M) { sim.remove(p); return false; }
    if (p.act !== 'march' || !p.path) { const ok = walkTo(sim, p, row[2], row[3], { near: M }); Object.assign(p, { act: 'march', anim: ok ? 'walk' : 'stand', step: 0, aim: 0, until: row[4] }); }
    return true;
  });
  if (!s.brought.length) delete s.brought;
}

/** The next attacks of a god, planned ones and its own, come this much later. */
export function delay(sim, god, ticks) {
  const s = sim.sys.rival;
  const g = sim.gods[god];
  if (g) g.quiet = Math.max(g.quiet ?? 0, sim.tick) + ticks;
  for (const r of s.raids) if (r.god === god && !r.sent) r.start += ticks;
}

/** @returns {boolean} still under way */
function lead(sim, r) {
  const send = (cmd) => { if (!sim.check({ ...cmd, god: r.god })) sim.command({ ...cmd, god: r.god }); }, home = sim.get(r.town), ours = home?.kind === 'town' && home.god === r.god;
  if (!r.units.length && sim.tick - (r.start - R.warn) < 2 * R.warn) r.units = platoonsOf(sim, r.god).filter((p) => !r.known.includes(p.id) && p.town === r.town && p.arm === r.arm && !guardsOf(sim).has(p.id)).slice(0, 1).map((p) => p.id);
  if (sim.tick < r.start) return true;
  const units = r.units.map((id) => sim.get(id)).filter((p) => p?.kind === 'platoon' && menOf(sim, p).length > 0);
  // Back home they lay down their arms
  if (r.back) {
    for (const p of units) if (r.bring && (!ours || dist2(p.x, p.z, home.x, home.z) < 60 * M * 60 * M || sim.tick - r.back > 3000)) { const men = menOf(sim, p); dissolve(sim, p); for (const q of men) sim.remove(q); } else if (!ours || dist2(p.x, p.z, home.x, home.z) < 60 * M * 60 * M || sim.tick - r.back > 3000) send({ type: 'disband', target: p.id });
    return units.length > 0 && sim.tick - r.back <= 3000;
  }
  const victim = sim.get(r.victim), foe = victim?.kind === 'town' && victim.god !== r.god && hostile(sim, r.god, victim.god);
  if (!units.length || !foe || r.enough || sim.tick - r.start >= (r.take ? R.campaign : R.plunder)) {
    if (!units.length) return false;
    r.back = sim.tick;
    if (ours) for (const p of units) send({ type: 'order', target: p.id, x: home.x, z: home.z + 20 * M });
    return true;
  }
  if (r.sent && sim.tick - r.sent < 300) return true;
  const c = centreOf(sim, victim);
  for (const p of units) {
    if (p.busy) continue;
    if (r.take || p.arm === 'catapult') { if (c) advance(sim, r.god, p, victim, c, send); continue; }
    // The closest house on their way
    const b = sim.nearest(p.x, p.z, 400 * M, 'building', (o) => o.town === victim.id && o.type !== 'centre' && o.type !== 'field' && !BUILDINGS[o.type].line);
    if (!b || p.target === b.id) continue;
    const cmd = { type: 'order', target: p.id, x: b.x, z: b.z, at: b.id };
    // Bows of low levels cannot harm houses: they stand before it and shoot at whoever comes
    if (!sim.check({ ...cmd, god: r.god })) send(cmd); else if (p.order !== 'move' && dist2(p.x, p.z, b.x, b.z) > 40 * M * 40 * M) send({ type: 'order', target: p.id, x: b.x, z: b.z + 12 * M });
  }
  r.sent = sim.tick;
  return true;
}

// ---------- garrisons ----------

const guardsOf = (sim) => new Set(Object.values(sim.sys.rival.guards).flat());

/** A town keeps so many armed people behind its walls; they are mustered anew when some have fallen. */
function guard(sim, s, { god, town: name, n, arm = 'sword' }) {
  const t = townNamed(sim, name, god);
  // Called away by a false signal (lands/fjell): nobody sends them back before it is found out
  if (!t || sim.tick < (s.off?.[t.id] ?? 0)) return;
  const send = (cmd) => { if (!sim.check({ ...cmd, god })) sim.command({ ...cmd, god }); }, list = (s.guards[t.id] ?? []).map((id) => sim.get(id)).filter((p) => p?.kind === 'platoon' && p.god === god && p.town === t.id);
  const ids = list.map((p) => p.id), all = new Set([...guardsOf(sim), ...s.raids.flatMap((r) => r.units)]);
  let men = 0;
  for (const p of list) men += p.ready ? menOf(sim, p).length : p.want;
  // The flag set up last time
  for (const p of platoonsOf(sim, god)) if (men < n && p.town === t.id && p.arm === arm && !all.has(p.id) && !s.raids.some((r) => !r.units.length && r.town === t.id)) { ids.push(p.id); list.push(p); men += p.want; }
  s.guards[t.id] = ids;
  const foe = threatsTo(sim, god, t).find((f) => dist2(f.x, f.z, t.x, t.z) < R.guard * R.guard);
  for (const p of list) {
    if (!p.ready || p.busy || p.order === 'flee') continue;
    if (foe) { if (p.target !== foe.id) send({ type: 'order', target: p.id, x: foe.x, z: foe.z, at: foe.id }); } else if (!p.order && dist2(p.x, p.z, t.x, t.z) > R.guard * R.guard) send({ type: 'order', target: p.id, x: t.x, z: t.z + 18 * M });
  }
  if (n - men < 5 || s.raids.some((r) => !r.units.length && r.town === t.id)) return;
  for (const [x, z] of [[0, 18], [0, 24], [14, 18], [-14, 18], [18, 0], [-18, 0], [0, -18]]) {
    const cmd = { type: 'muster', town: t.id, arm, size: Math.min(R.platoon, n - men), x: t.x + x * M, z: t.z + z * M };
    if (!sim.check({ ...cmd, god })) { send(cmd); return; }
  }
}

function raids(sim, s) {
  if (s.brought && sim.tick % 10 === 0) goBack(sim, s);
  const list = listOf(sim);
  if (list.length && sim.count('town')) list.forEach((a, i) => {
    s.plan[i] ??= a.at;
    if (!s.plan[i] || sim.tick < s.plan[i] || quiet(sim, a.god) || isNight(sim)) return;
    raid(sim, a);
    s.plan[i] = a.every ? sim.tick + a.every : 0;
  });
  if (s.raids.length) s.raids = s.raids.filter((r) => lead(sim, r));
  if (sim.def.garrisons && sim.tick % 50 === 0) for (const g of sim.def.garrisons) guard(sim, s, g);
}

// ---------- free play ----------

/** The towns of gods hold out as long as their own impress keeps up (SKIRMISH). Who has lost the last town is out; the last god wins, for the player it ends earlier. */
function judge(sim, s) {
  const has = new Map(), age = idiv(Math.max(0, sim.tick - F.late) * F.tire, 600), tired = Math.max(F.last, F.own - age), firm = Math.min(F.firm, F.own + age);
  for (const t of sim.all('town')) if (t.god >= 0) has.set(t.god, Math.max(has.get(t.god) ?? 0, bareOf(sim, t)));
  let first = -1;
  for (const [id, n] of has) if (first < 0 || n > has.get(first) || (n === has.get(first) && id < first)) first = id;
  for (const t of sim.all('town')) if (t.god >= 0) { const own = t.god === first || allied(sim, first, t.god) ? firm : tired; t.threshold = Math.max(idiv(F.home * own, F.own), idiv(bareOf(sim, t) * own, 1000)); }
  for (const { id } of sim.gods) if (!has.has(id) && !s.out.includes(id)) { s.out.push(id); sim.emit('godOut', { god: id, people: sim.gods[id].people }); }
  if (sim.gods[0]?.seat) { settle(sim, s); return; }
  const { goals } = sim.sys, left = sim.gods.filter((g) => !s.out.includes(g.id));
  if (goals.result) return;
  const end = (result, type) => { goals.result = result; sim.emit(type, { god: 0, land: sim.land }); };
  if (s.out.includes(0)) end('lost', 'landLost');
  else if (left.every((g) => g.id === 0 || !hostile(sim, 0, g.id))) end('won', 'landWon');
}

/** Playing together: allies win and lose as one, whoever of them still has a town. The world goes on for the others. */
function settle(sim, s) {
  for (const { id, team } of sim.gods) {
    if (s.results?.[id]) continue;
    const alive = sim.gods.filter((g) => !s.out.includes(g.id)), result = !alive.some((g) => g.team === team) ? 'lost' : alive.every((g) => g.team === team) ? 'won' : '';
    if (!result) continue;
    (s.results ??= {})[id] = result;
    sim.emit(result === 'won' ? 'landWon' : 'landLost', { god: id, land: sim.land });
  }
}

/** Free play: id of the last god or −1. */
export const lastGod = (sim) => { const left = sim.gods.filter((g) => !sim.sys.rival.out.includes(g.id)); return left.length === 1 ? left[0].id : -1; };

/** The creature of a computer god comes to the game raised already. The mind itself only sends commands, so this is done here. */
function raised(sim, god, mind) {
  const c = creatureOf(sim, god.id);
  if (!c) return;
  mind.raised = 1;
  for (const [deed, v] of Object.entries(RAISED[MINDS[mind.mind].role])) { c.lean[deed] = v; if (c.why) c.why[deed] = 'praise'; }
  // whoever only stands in for somebody has not raised it
  if (c.trust !== undefined && !god.was) c.trust = Math.max(c.trust, RAISED.trust);
}

export default {
  id: 'rival',
  init: fresh,
  load(sim) { sim.sys.rival ??= fresh(); },
  tick(sim) {
    const s = sim.sys.rival;
    for (const e of sim.events) {
      if (e.type === 'townTaken' && s.gods[e.from]) s.gods[e.from].lost.push(e.town);
      // Who loses the last town loses the creature too: it retires, until there is a town again
      if (e.type === 'townTaken' || e.type === 'townEmpty') for (const g of [e.from ?? e.was, e.god]) if (g >= 0) retire(sim, g, !townOf(sim, g));
      if (e.type === 'destroyed') for (const r of s.raids) if (r.sent && !r.take && r.god === e.by && r.victim === e.town) r.enough = 1;
    }
    if (sim.def.free) {
      const until = sim.options?.peace ?? F.peace;
      if (sim.tick === 20 && until > 20) sim.emit('peace', { left: until - sim.tick });
      if (sim.tick === until && until > 20) sim.emit('peaceOver');
    }
    if (sim.tick % R.every === 0) { raids(sim, s); if (sim.def.free) judge(sim, s); }
    for (const g of sim.gods) {
      if (!g.rival) continue;
      const mind = (s.gods[g.id] ??= newMind(g.rival));
      if (!mind.raised) raised(sim, g, mind);
      if (sim.def.free) watch(sim, g.id, mind);
      think(sim, g.id, mind, (cmd) => sim.command({ ...cmd, god: g.id }));
    }
  },
};
