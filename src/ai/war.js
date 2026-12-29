// Armies of a computer god: muster, choose whom to attack, announce it, march, retreat, defend. Only commands of a player.
// Saved: s.war = { phase: '' | 'warn' | 'march', target: town id, at: tick of the phase, next: no attack before, units: platoon ids,
//   best: strength at the start, sent: tick of the last orders }

import { MINDS, RIVAL as R } from '../sim/data/rival.js';
import { BUILDINGS } from '../sim/data/buildings.js';
import { M, dist, dist2, heading, idiv, rotate, toward } from '../sim/fixed.js';
import { hostile } from '../sim/relations.js';
import { walkable } from '../sim/nav.js';
import { menOf, platoonsOf, strengthAt } from '../sim/systems/army.js';
import { creatureOf, maxHp } from '../sim/systems/creature.js';
import { inInfluence } from '../sim/systems/influence.js';
import { gravest, stepOf } from '../sim/systems/rival/watch.js';
import { armyShare, lacking, mindOf } from './town.js';
import { errand } from './hand.js';
import { beastAt, centreOf, defenceOf, evenOf, mightiest, planned, preyOf, threatsTo, townsOf, valueOf, worthOf } from './view.js';

export const newWar = () => ({ phase: '', target: 0, at: 0, next: 0, units: [], best: 0, sent: 0 });
const HOUSE = { sword: 'armoury', bow: 'archery', catapult: 'siegeworks' };

/** Open ground for a flag near a town, on the side of a place; in a dense town farther round it. */
function flagSpot(sim, god, town, to, k, first = 34 * M) {
  const turn = heading(to.x - town.x, to.z - town.z) + (k % 2 ? 340 : -340) * idiv(k % 6 + 1, 2);
  for (const more of [0, 512, -512, 1024, -1024, 2048]) for (const r of [first, 44 * M, 27 * M, 54 * M, 18 * M]) {
    const o = rotate(0, r, turn + more), x = town.x + o.x, z = town.z + o.z;
    if (sim.terrain.inside(x, z) && walkable(sim, x, z) && inInfluence(sim, god, x, z)) return { x, z };
  }
  return null;
}

/** Raise one more platoon if the mind wants more people under arms. @returns {boolean} errand */
export function recruit(sim, god, s, v, alarm) {
  const share = alarm ? 600 : armyShare(sim, god, s), { done, adults, town } = v;
  if (!share || adults < 12 || (!alarm && planned(sim, god) && !s.lost.length)) return false;
  let men = 0, engines = 0;
  const own = platoonsOf(sim, god).filter((p) => p.town === town.id), used = { sword: 0, bow: 0, catapult: 0 };
  for (const p of own) {
    used[p.arm]++;
    if (p.arm === 'catapult') engines++; else men += p.ready ? menOf(sim, p).length : p.want;
  }
  const list = [];
  if (!alarm && men >= 20 && engines < R.engines && done.siegeworks && v.idle.length >= 10) list.push(['catapult', 1]);
  const size = Math.min(R.platoon, idiv(adults * share, 1000) - men, v.idle.length + 2);
  if (size >= R.squad && v.idle.length >= 4) list.push(...(used.bow < used.sword ? [['bow', size], ['sword', size]] : [['sword', size], ['bow', size]]));
  if (!list.length) return false;
  const need = lacking(v), [prey] = preyOf(sim, god).sort((a, b) => a.d2 - b.d2 || a.town.id - b.town.id), to = prey?.town ?? { x: town.x, z: town.z + 40 * M };
  for (const [arm, n] of list) {
    if (!done[HOUSE[arm]] || (arm === 'catapult' && need.wood > town.stock.wood)) continue;
    const at = flagSpot(sim, god, town, to, own.length), b = done[HOUSE[arm]][0];
    if (!at) continue;
    const cmd = { type: 'muster', town: town.id, arm, size: n, ...at };
    if (!sim.check({ ...cmd, god })) return errand(s, [{ go: [b.x, b.z] }, { wait: 4 }, { go: [at.x, at.z] }, { do: cmd }]);
  }
  return false;
}

/** Send an order if it makes sense. */
function order(sim, god, send, p, x, z, at) {
  const cmd = { type: 'order', target: p.id, x, z, ...(at ? { at } : {}) };
  if (!sim.check({ ...cmd, god })) send(cmd);
}
/** Send a platoon home, spread around the flag place. */
function home(sim, god, send, p, k) {
  const t = sim.get(p.town)?.god === god ? sim.get(p.town) : townsOf(sim, god)[0];
  if (!t || dist2(p.x, p.z, t.x, t.z) < 60 * M * 60 * M) return;
  const at = flagSpot(sim, god, t, p, k) ?? t;
  order(sim, god, send, p, at.x, at.z);
}
/** Whom a god watches everybody can see: his idle guards stand on that side of the town, the more he is annoyed the farther out. */
function post(sim, god, send, p, k, watched) {
  const t = sim.get(p.town), foe = t?.god === god && !p.busy ? townsOf(sim, watched.of).sort((a, b) => dist2(a.x, a.z, t.x, t.z) - dist2(b.x, b.z, t.x, t.z) || a.id - b.id)[0] : null;
  const at = foe && flagSpot(sim, god, t, foe, k, R.watch.post[watched.step]);
  if (!at) return false;
  if (dist2(p.x, p.z, at.x, at.z) > 14 * M * 14 * M) order(sim, god, send, p, at.x, at.z);
  return true;
}
/** Forward to the centre of a town c; engines break the walls, or shell the houses. */
export function advance(sim, god, p, town, c, send) {
  if (p.arm !== 'catapult') { if (p.target !== c.id || p.order !== 'conquer') order(sim, god, send, p, c.x, c.z, c.id); return; }
  if (p.order === 'siege') return;
  let best = null, bd = 0;
  for (const b of sim.all('building')) if (b.town === town.id && b.type !== 'centre' && b.type !== 'field') {
    const d = dist(b.x, b.z, p.x, p.z) + (BUILDINGS[b.type].line ? 0 : 80 * M);
    if (!best || d < bd) { best = b; bd = d; }
  }
  if (best) order(sim, god, send, p, best.x, best.z, best.id);
}

const taken = (sim) => [...sim.sys.rival.raids.flatMap((r) => r.units), ...Object.values(sim.sys.rival.guards).flat()];
/** RIVAL.even weighs the computer gods against each other; a person is not attacked sooner or more boldly for it. */
const evenTo = (sim, s, prey, what) => (sim.gods[prey].rival ? evenOf(sim, s, what) : Math.max(1000, evenOf(sim, s, what)));
/** The mind makes bold or careful, but not a god whose wars the land has planned. */
const courage = (sim, god, s, prey) => Math.max(R.least, idiv(idiv(R.courage[s.skill] * (planned(sim, god) ? 1000 : MINDS[s.mind].bold ?? 1000), 1000) * evenTo(sim, s, prey, 'bold'), 1000) - idiv(Math.max(0, sim.tick - R.patience) * R.haste, 600));

/** The closer the neighbours of free play live, the longer they leave each other alone, permille. */
export const truceOf = (sim) => (sim.def.free ? R.truce[sim.options?.size ?? 1] ?? 1000 : 1000);

/** Free play: how much longer a mind waits before it attacks a person, and how much stronger it wants to be, permille. */
const mildTo = (sim, s, prey, what) => (sim.def.free && !sim.gods[prey].rival ? R.mild[what][s.skill] : 1000);

/** Whom to attack now: weak, close, valuable. */
function chooseTarget(sim, god, s, all, held) {
  const m = mindOf(s), first = idiv(R.firstAttack[s.skill] * (m.rush ?? 1000), 1000), truce = idiv(first * truceOf(sim), 1000);
  const big = mightiest(sim, god);
  let best = null, most = 0;
  for (const p of preyOf(sim, god)) {
    const foreign = p.town.god >= 0, step = foreign ? stepOf(sim, god, p.town.god) : 0, free = step >= R.watch.free;
    if (planned(sim, god) && !s.lost.includes(p.town.id)) continue;
    // Villages may be taken earlier than another god is attacked
    if (sim.tick < (s.lost.includes(p.town.id) ? 0 : foreign ? idiv(idiv(idiv(truce * evenTo(sim, s, p.town.god, 'calm'), 1000) * R.watch.sooner[s.skill][step], 1000) * mildTo(sim, s, p.town.god, 'wait'), 1000) : idiv(first * (m.villages ?? 660), 1000)) || (!foreign && s.mind === 'splendid')) continue;
    // Who is cunning lets the others fight first
    if (foreign && !free && big && m.waits && sim.tick < valueOf(m.waits, big, s.skill) && !s.lost.includes(p.town.id)) continue;
    // Nobody helps the mightiest of the others by felling a third, except to win back a town
    if (foreign && !free && big && big.god !== p.town.god && sim.tick < idiv(R.patience * evenOf(sim, s, 'league'), 1000) && !s.lost.includes(p.town.id)) continue;
    const force = foreign ? all - held : all;
    const need = idiv(defenceOf(sim, p.town) * (foreign ? idiv(courage(sim, god, s, p.town.god) * mildTo(sim, s, p.town.god, 'need'), 1000) : 1000), 1000) + R.bold + idiv(foreign ? p.impress * R.awed : 0, 1000);
    if (force < need) continue;
    const gain = 1000 + p.folk * 10 + idiv(p.impress, 20) + (s.lost.includes(p.town.id) ? 2000 : 0) + (foreign ? (m.rush < 1000 ? 4000 : 800) : 0);
    const w = idiv(idiv(gain * R.watch.prefer[step], 1000) * 100 * M, 100 * M + dist(p.near.x, p.near.z, p.town.x, p.town.z));
    if (w > most) { most = w; best = p.town; }
  }
  return best;
}

/** Announce an attack to everybody (60 s before it begins). */
export function announce(sim, by, town, ticks) {
  sim.emit('warning', { god: town.god, by, town: town.id, x: town.x, z: town.z, in: ticks });
  const s = sim.sys.rival.gods[town.god];
  if (s) s.alarm = sim.tick + ticks + R.warn;
}

/** Orders for all platoons; once a second. @param {(cmd: any) => void} send */
export function command(sim, god, s, send) {
  const w = s.war, busy = taken(sim), own = platoonsOf(sim, god).filter((p) => !busy.includes(p.id));
  // Nobody comes, or there is nothing to arm them with
  for (const p of own) if (!p.ready && sim.tick - p.since > 1500) send({ type: 'disband', target: p.id });
  const all = own.filter((p) => p.ready && p.order !== 'flee' && menOf(sim, p).length > 0), towns = townsOf(sim, god);
  if (!all.length) { if (w.phase) s.war = { ...newWar(), next: sim.tick + R.pause[s.skill] }; return; }
  // An enemy before the own town goes before everything
  for (const t of towns) {
    const foes = threatsTo(sim, god, t), beast = beastAt(sim, god, t);
    // A creature is met only by enough men, else it just frightens them
    if (beast) { let men = 0; for (const p of all) men += worthOf(sim, p); if (men * 5 > beast.hp) foes.push(beast); }
    if (!foes.length) continue;
    let threat = 0;
    for (const f of foes) threat += f.kind === 'creature' ? idiv(f.hp, 10) : worthOf(sim, f);
    const near = foes.reduce((a, b) => (dist2(b.x, b.z, t.x, t.z) < dist2(a.x, a.z, t.x, t.z) ? b : a)), here = strengthAt(sim, god, t.x, t.z, R.threat);
    // Against archers one platoon after the other would run into the arrows: they gather before the centre and strike together once the enemy is close
    const wait = sim.def.free && near.kind === 'platoon' && near.arm === 'bow' && dist2(near.x, near.z, t.x, t.z) > R.meet * R.meet, spot = wait ? toward(t, near, R.muster) : null;
    for (const p of all) {
      if ((w.phase === 'march' && w.units.includes(p.id) && here > threat) || dist2(p.x, p.z, t.x, t.z) > 260 * M * 260 * M) continue;
      if (spot) { if (!p.busy && dist2(p.x, p.z, spot.x, spot.z) > 100 * M * M && !(p.order === 'move' && dist2(p.to[0], p.to[1], spot.x, spot.z) < 100 * M * M)) order(sim, god, send, p, spot.x, spot.z); continue; }
      if (p.arm !== 'catapult' && p.target !== near.id && !p.busy) order(sim, god, send, p, near.x, near.z, near.id);
    }
    if (w.phase !== 'march') return;
    break;
  }
  const beat = idiv(sim.tick, 10) % 10;
  // At home the rest of several platoons becomes one
  if (beat === 5 && !w.phase) for (const p of all) {
    const small = (q) => q.arm !== 'catapult' && !q.busy && menOf(sim, q).length * 2 <= R.platoon + 4, at = small(p) && all.find((q) => q.id < p.id && q.arm === p.arm && q.town === p.town && small(q));
    if (at) { send({ type: 'mergeTroops', target: p.id, with: at.id }); return; }
  }
  if (!w.phase) {
    if (beat || !towns.length) return;
    let force = 0;
    for (const p of all) force += worthOf(sim, p);
    // The creature comes along (magic.js), rested, and never without soldiers
    const c = creatureOf(sim, god), beast = c && !planned(sim, god) && c.act !== 'faint' && c.hp * 2 > maxHp(c) ? Math.min(idiv(c.hp, 10), force) : 0;
    // With two or more rivals alive some stay behind as guards when a god is attacked
    const guards = [], big = mightiest(sim, god), stay = big ? idiv(idiv(force * valueOf(R.stay, big, s.skill), 1000) * evenOf(sim, s, 'stay'), 1000) : 0;
    let held = 0;
    for (const p of [...all].sort((a, b) => worthOf(sim, a) - worthOf(sim, b) || a.id - b.id)) { const n = worthOf(sim, p); if (held + n <= stay) { guards.push(p.id); held += n; } }
    const t = sim.tick >= w.next && sim.tick >= (sim.gods[god].quiet ?? 0) ? chooseTarget(sim, god, s, force + beast, held) : null;
    const watched = gravest(sim, god);
    if (!t) { all.forEach((p, k) => { if (!p.order && !(watched.step && post(sim, god, send, p, k, watched))) home(sim, god, send, p, k); }); return; }
    const go = t.god < 0 ? all : all.filter((p) => !guards.includes(p.id));
    s.war = { ...newWar(), phase: 'warn', target: t.id, at: sim.tick, units: go.map((p) => p.id), best: t.god < 0 ? force : force - held };
    announce(sim, god, t, R.warn);
    // Gather on the own side of the border
    go.forEach((p, k) => { const from = sim.get(p.town), at = from && flagSpot(sim, god, from, t, k); if (at) order(sim, god, send, p, at.x, at.z); });
    return;
  }
  const t = sim.get(w.target), units = all.filter((p) => w.units.includes(p.id));
  const end = (pause) => { units.forEach((p, k) => home(sim, god, send, p, k)); s.war = { ...newWar(), next: sim.tick + idiv(pause * R.watch.sooner[s.skill][t?.kind === 'town' ? stepOf(sim, god, t.god) : 0], 1000) }; };
  if (!t || t.ruin || t.god === god || !units.length || !hostile(sim, god, t.god)) { end(idiv(R.pause[s.skill], 2)); return; }
  if (w.phase === 'warn') { if (sim.tick - w.at < R.warn) return; w.phase = 'march'; w.at = sim.tick; }
  let left = 0;
  for (const p of units) left += worthOf(sim, p);
  if (sim.tick - w.at > R.campaign || left * 3 < w.best) { end(R.pause[s.skill]); return; }
  const c = centreOf(sim, t);
  if (!c || (w.sent && sim.tick - w.sent < 100)) return;
  w.sent = sim.tick;
  for (const p of units) if (!p.busy) advance(sim, god, p, t, c, send);
}

/** An arc of wall with a gate towards the closest enemy; only who likes walls. @returns {boolean} errand */
export function fortify(sim, god, s, v) {
  const m = MINDS[s.mind], { town } = v;
  if (!m.walls || s.skill < 1 || v.adults < 40 || v.sites.length || town.stock.ore < 900 || s.arc >= 6) return false;
  const [prey] = preyOf(sim, god).filter((p) => p.town.god >= 0).sort((a, b) => a.d2 - b.d2 || a.town.id - b.town.id);
  if (!prey) return false;
  const k = s.arc++, base = heading(prey.town.x - town.x, prey.town.z - town.z), at = (i) => { const o = rotate(0, 66 * M, base + (i - 3) * 260); return [town.x + o.x, town.z + o.z]; };
  const [a, b] = [at(k), at(k + 1)], type = sim.gods[god].unlocked.includes('strongWall') && town.stock.ore > 2500 ? 'strongWall' : 'wall', cmd = { type: 'wall', building: type, x0: a[0], z0: a[1], x1: b[0], z1: b[1] };
  if (sim.check({ ...cmd, god })) return false;
  const steps = [{ go: a }, { do: cmd }, { go: b }, { wait: 5 }];
  // The way out leads through the middle
  if (k === 2 || k === 3) steps.push({ do: { type: 'build', building: 'gate', x: idiv(a[0] + b[0], 2), z: idiv(a[1] + b[1], 2), rot: 0 } });
  return errand(s, steps);
}
