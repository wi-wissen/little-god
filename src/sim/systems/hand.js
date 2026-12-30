// The hand of each god: carry, throw, set down, scoop and pour. Its state is god.hand (types.js), its input commands.

import { HAND } from '../data/hand.js';
import { BUILDINGS } from '../data/buildings.js';
import { NATURE } from '../data/nature.js';
import { WORK } from '../data/resources.js';
import { TRIG, dist2, icos, idiv, isin, isqrt } from '../fixed.js';
import { clearFields } from '../shape.js';
import { allied } from '../relations.js';
import { contents, draw } from '../work/draw.js';
import { edgeDist } from '../work/shape.js';
import { deed } from './alignment.js';
import { launch, massOf, stopFlight, limitSpeed, groundOf, onLand } from './physics.js';
import { eachHook } from './hooks.js';
import * as flora from './flora.js';
import { divineRange, reach } from './influence.js';

/** May the god act at this place? Everywhere until the influence map exists. */
export function mayAct(sim, god, x, z) {
  const map = sim.cache.influence;
  return map ? !!map.has(god, x, z) : true;
}

const whole = (cmd, ...keys) => keys.every((k) => Number.isSafeInteger(cmd[k]));
const onOff = (cmd) => cmd.on === 0 || cmd.on === 1;
const handOf = (sim, cmd) => sim.gods[cmd.god].hand;
/** Everything really held by the god, the first thing first; what vanished meanwhile is left out. */
export function heldAll(sim, god) {
  const { holds, more } = god.hand;
  return (more ? [holds, ...more] : [holds]).map((id) => (id ? sim.get(id) : null)).filter((e) => e && e.heldBy === god.id);
}
/** The first held thing or null. */
const heldBy = (sim, god) => heldAll(sim, god)[0] ?? null;
/** hand.more exists only while the hand holds more than one thing. */
function keep(hand, list) {
  hand.holds = list[0]?.id ?? 0;
  if (list.length > 1) hand.more = list.slice(1).map((e) => e.id); else delete hand.more;
}

/** Has the god bought this ability of the hand? */
export const hasAbility = (sim, god, item) => !!sim.options?.free || !!sim.gods[god]?.unlocked.includes(item);
const within = (h, e, r) => dist2(h.x, h.z, e.x, e.z) <= r * r;

/** Relics and the people of the story may be lifted and set down everywhere. */
const anywhere = (e) => e.kind === 'relic' || !!e.named;

/** Nobody lifts the people of an ally. */
const ofAlly = (sim, god, e) => e.kind === 'person' && allied(sim, god, sim.get(e.town)?.god);

/** What the hand could scoop from a pile, a ripe field, a tree or an ore rock: { res, left } or null */
const sourceOf = (e) => (e?.kind === 'pile' ? { res: e.res, left: e.amount } : contents(e));
/** May the hand scoop from this now? Error code or null. */
function scoopError(sim, god, e) {
  const h = god.hand, from = sourceOf(e);
  if (!from) return 'err.hand.target';
  if (e.heldBy !== undefined || e.fly) return 'err.hand.held';
  if (e.kept && e.named) return 'err.hand.target'; // somebody's own: only as a whole
  if (h.amount && h.res !== from.res) return 'err.hand.otherRes';
  if (h.amount >= HAND.maxLoad) return 'err.hand.full';
  if (e.kind === 'building' ? edgeDist(e, h.x, h.z) > HAND.scoopReach : !within(h, e, HAND.scoopReach)) return 'err.hand.far';
  if (e.kind === 'pile') return reach(sim, god.id, e.x, e.z) ? null : 'err.influence';
  // Harvesting needs the own land, without the moment of grace; fields also the own town
  return divineRange(sim, god.id, e.x, e.z) && (e.kind !== 'building' || sim.get(e.town)?.god === god.id) ? null : 'err.influence';
}

/** Lay down resources: they join piles nearby or form new ones; in water they are lost. */
export function dropResource(sim, res, amount, x, z) {
  if (sim.terrain.isWater(x, z)) return;
  while (amount > 0) {
    const pile = sim.nearest(x, z, HAND.mergeRadius, 'pile', (p) => p.res === res && p.heldBy === undefined && !p.fly && !p.kept && p.amount < NATURE.pileMax)
      ?? sim.add({ kind: 'pile', x, z, res, amount: 0 });
    const n = Math.min(amount, NATURE.pileMax - pile.amount);
    pile.amount += n; amount -= n;
  }
}

/** Place and speed of a release within the limits; gentle = it is set down instead of thrown. */
function aim(sim, cmd) {
  const x = onLand(cmd.x), z = onLand(cmd.z), g = groundOf(sim, x, z), y = Math.max(cmd.y, g), v = limitSpeed(cmd);
  const slow = v.vx * v.vx + v.vy * v.vy + v.vz * v.vz < HAND.gentle.speed * HAND.gentle.speed;
  return { x, y, z, ...v, gentle: slow && g >= 0 && y - g < HAND.gentle.height };
}

/** May this thing join those in the hand? Error code or null. */
function addError(sim, god, e, held) {
  const S = HAND.several;
  if (!hasAbility(sim, god.id, S.item)) return 'err.hand.several';
  if (e.kind !== held[0].kind || !S.max[e.kind] || e.named) return 'err.hand.otherKind';
  if (held.length >= S.max[e.kind]) return 'err.hand.full';
  return within(god.hand, e, S.reach) ? null : 'err.hand.far';
}

/** Places for the things after the first one: around it on dry ground of the god, or all at one place where something takes them in. */
function sideBySide(sim, god, things, x, z) {
  const S = HAND.several, { kind } = things[0], houses = [...sim.near(x, z, WORK.pourReach + 40000, 'building')];
  const takes = (b) => (kind === 'person' ? edgeDist(b, x, z) <= S.house : (b.site || BUILDINGS[b.type].store) && edgeDist(b, x, z) <= WORK.pourReach);
  if (houses.some(takes)) return things.map(() => ({ x, z }));
  const free = [];
  for (let k = 0; k < 18 && free.length < things.length - 1; k++) {
    const far = k >= 6, a = idiv(4096 * k, far ? 12 : 6), r = S.gap[kind] * (far ? 2 : 1), px = onLand(x + idiv(isin(a) * r, TRIG)), pz = onLand(z + idiv(icos(a) * r, TRIG));
    if (groundOf(sim, px, pz) >= 0 && reach(sim, god.id, px, pz) && !houses.some((b) => !edgeDist(b, px, pz))) free.push({ x: px, z: pz });
  }
  return things.map((_, i) => (i ? free[i - 1] ?? { x, z } : { x, z }));
}

/** A tree or rock let go where it was taken (root: [x, z, cost of the deed]) stands there again, whatever its neighbours. Only a building in its place prevents that. */
function putBack(sim, god, e, at, root) {
  if (!root || dist2(at.x, at.z, root[0], root[1]) > HAND.sameSpot * HAND.sameSpot || sim.nearest(root[0], root[1], NATURE.buildingReach, 'building', (b) => !edgeDist(b, root[0], root[1]))) return false;
  sim.move(e, root[0], root[1]);
  if (e.kind === 'tree') { delete e.uprooted; delete e.y; }
  // shaken: no store nearby takes it in either
  sim.emit('setDown', { id: e.id, god: god.id, x: e.x, z: e.z, shaken: 1, back: 1, ...(root.length > 2 ? { cost: root[2] } : {}) });
  return true;
}

/** Open the hand: throw or set down what it holds. @param {any} [more] for the event setDown; shaken: it is not given to anything there */
function letGo(sim, god, a, more) {
  const all = heldAll(sim, god);
  keep(god.hand, []);
  const roots = all.map((e) => { const r = e.root; delete e.root; return r; });
  for (const e of all) clearFields(e, 'heldBy');
  if (!a.gentle) {
    const s = idiv(isqrt(a.vx * a.vx + a.vy * a.vy + a.vz * a.vz) * HAND.several.scatter, 1000), off = () => sim.rng.range(-s, s);
    all.forEach((e, i) => {
      launch(sim, e, i ? { ...a, vx: a.vx + off(), vy: a.vy + off(), vz: a.vz + off() } : a, god.id);
      sim.emit('thrown', { id: e.id, god: god.id, x: e.x, z: e.z });
    });
    return;
  }
  const at = all.length > 1 ? sideBySide(sim, god, all, a.x, a.z) : [a];
  all.forEach((e, i) => {
    if (putBack(sim, god, e, at[i], roots[i])) return;
    sim.move(e, at[i].x, at[i].z);
    if (e.kind === 'tree') flora.replant?.(sim, e);
    sim.emit('setDown', { id: e.id, god: god.id, x: e.x, z: e.z, ...more });
  });
}

/** Fastest push for a thing (mm per tick). */
const paceOf = (e) => Math.min(HAND.ghost.speed, idiv(HAND.ghost.power, Math.max(1, massOf(e))));

function scoop(sim, god) {
  const h = god.hand, e = sim.get(h.scoop);
  if (scoopError(sim, god, e)) { h.scoop = 0; return; }
  const { res, left } = sourceOf(e), n = Math.min(HAND.scoopRate, left, HAND.maxLoad - h.amount);
  h.res = res; h.amount += n;
  if (e.kind !== 'pile') { if (draw(sim, e, n, god.id) && !e.pulled) { e.pulled = 1; deed(sim, god.id, 'treeUprooted'); } }
  else if (!(e.amount -= n)) sim.remove(e);
  if (n === left || h.amount >= HAND.maxLoad) h.scoop = 0;
}

function pour(sim, god) {
  const h = god.hand, { x, z, res } = h;
  if (!h.amount || !reach(sim, god.id, x, z)) { h.pouring = 0; return; }
  const n = Math.min(HAND.pourRate, h.amount);
  let left = n;
  eachHook(sim, 'pour', (s) => { left -= Math.max(0, Math.min(left, s.pour(sim, god.id, res, left, x, z) || 0)); return !left; });
  dropResource(sim, res, left, x, z);
  h.amount -= n;
  if (!h.amount) { h.res = ''; h.pouring = 0; }
}

export default {
  id: 'hand',
  commands: {
    hand: {
      check: (sim, cmd) => (whole(cmd, 'x', 'z') ? null : 'err.number'),
      run(sim, cmd) { const h = handOf(sim, cmd); h.x = onLand(cmd.x); h.z = onLand(cmd.z); },
    },
    /** { target, add: 1 }: together with what the hand already holds (hand.more) */
    grab: {
      check(sim, cmd) {
        const e = sim.get(cmd.target), god = sim.gods[cmd.god];
        if (!e || !HAND.grabs.includes(e.kind)) return 'err.hand.target';
        if (e.vines || e.heldBy !== undefined) return 'err.hand.held';
        if (e.moored || e.sail) return 'err.hand.target';
        if (ofAlly(sim, god.id, e)) return 'err.hand.ally';
        if (god.hand.amount || god.hand.miracle) return 'err.hand.full';
        const held = heldAll(sim, god), code = !held.length ? null : cmd.add === 1 ? addError(sim, god, e, held) : 'err.hand.full';
        return code ?? (anywhere(e) || reach(sim, god.id, e.x, e.z, e) ? null : 'err.influence');
      },
      run(sim, cmd) {
        const e = sim.get(cmd.target), god = sim.gods[cmd.god], held = heldAll(sim, god);
        delete e.root;
        if (!e.fly && (e.kind === 'rock' || (e.kind === 'tree' && !e.uprooted))) e.root = [e.x, e.z];
        stopFlight(sim, e);
        if (e.kind === 'tree') e.uprooted = 1;
        e.heldBy = god.id;
        Object.assign(god.hand, { scoop: 0, pouring: 0 });
        keep(god.hand, [...held, e]);
        sim.emit('grabbed', { id: e.id, god: god.id, x: e.x, z: e.z });
      },
    },
    release: {
      check(sim, cmd) {
        const god = sim.gods[cmd.god], all = heldAll(sim, god);
        if (!all.length) return 'err.hand.empty';
        if (!whole(cmd, 'x', 'y', 'z', 'vx', 'vy', 'vz')) return 'err.number';
        const a = aim(sim, cmd);
        return a.gentle && !all.every(anywhere) && !reach(sim, god.id, a.x, a.z) ? 'err.influence' : null;
      },
      run: (sim, cmd) => letGo(sim, sim.gods[cmd.god], aim(sim, cmd)),
    },
    /** Never mind: what the hand holds is set down where it is, without entering anything; a load is laid down, a miracle put back. */
    shake: {
      check(sim, cmd) {
        const god = sim.gods[cmd.god], h = god.hand, all = heldAll(sim, god);
        if (!all.length && !h.amount && !h.miracle && !h.scoop && !h.pouring) return 'err.hand.empty';
        return (h.amount || !all.every(anywhere)) && !reach(sim, god.id, h.x, h.z) ? 'err.influence' : null;
      },
      run(sim, cmd) {
        const god = sim.gods[cmd.god], h = god.hand, { x, z, res, amount } = h;
        Object.assign(h, { scoop: 0, pouring: 0, res: '', amount: 0 });
        delete h.miracle;
        if (amount) dropResource(sim, res, amount, x, z);
        if (h.holds) letGo(sim, god, aim(sim, { x, y: 0, z, vx: 0, vy: 0, vz: 0 }), { shaken: 1 });
      },
    },
    /** The ghost hand: push a loose thing away without taking hold { target, vx, vz }. */
    push: {
      check(sim, cmd) {
        const e = sim.get(cmd.target), god = sim.gods[cmd.god], h = god.hand, G = HAND.ghost;
        if (!hasAbility(sim, god.id, G.item)) return 'err.hand.ghost';
        if (!whole(cmd, 'vx', 'vz') || (!cmd.vx && !cmd.vz)) return 'err.number';
        // rooted trees stand firm
        if (!e || !G.kinds.includes(e.kind) || e.door || (e.kind === 'tree' && !e.uprooted)) return 'err.hand.target';
        if (e.vines || e.heldBy !== undefined) return 'err.hand.held';
        if (ofAlly(sim, god.id, e)) return 'err.hand.ally';
        if (h.amount || h.miracle || heldBy(sim, god)) return 'err.hand.full';
        if (!within(h, e, G.reach)) return 'err.hand.far';
        return anywhere(e) || reach(sim, god.id, e.x, e.z, e) ? null : 'err.influence';
      },
      run(sim, cmd) {
        const e = sim.get(cmd.target), v = limitSpeed({ vx: cmd.vx, vy: 0, vz: cmd.vz }, paceOf(e)), pace = isqrt(v.vx * v.vx + v.vz * v.vz);
        const y = e.y ?? groundOf(sim, e.x, e.z);
        launch(sim, e, { x: e.x, y, z: e.z, vx: v.vx, vy: idiv(pace * HAND.ghost.hop, 1000), vz: v.vz }, cmd.god);
        sim.emit('pushed', { id: e.id, god: cmd.god, x: e.x, z: e.z });
      },
    },
    /** { target, on: 1 | 0 } */
    scoop: {
      check(sim, cmd) {
        const god = sim.gods[cmd.god];
        if (!onOff(cmd)) return 'err.number';
        if (!cmd.on) return null;
        return god.hand.miracle || heldBy(sim, god) ? 'err.hand.full' : scoopError(sim, god, sim.get(cmd.target));
      },
      run(sim, cmd) { const h = handOf(sim, cmd); h.scoop = cmd.on ? cmd.target : 0; if (cmd.on) h.pouring = 0; },
    },
    pour: {
      check(sim, cmd) {
        const h = handOf(sim, cmd);
        if (!onOff(cmd)) return 'err.number';
        if (!cmd.on) return null;
        if (!h.amount) return 'err.hand.empty';
        return reach(sim, cmd.god, h.x, h.z) ? null : 'err.influence';
      },
      run(sim, cmd) { const h = handOf(sim, cmd); h.pouring = cmd.on; if (cmd.on) h.scoop = 0; },
    },
  },
  tick(sim) {
    for (const god of sim.gods) {
      const h = god.hand;
      if (h.holds || h.more) {
        const all = heldAll(sim, god);
        keep(h, all);
        for (const e of all) if (e.x !== h.x || e.z !== h.z) sim.move(e, h.x, h.z);
      }
      if (h.scoop) scoop(sim, god);
      if (h.pouring) pour(sim, god);
    }
  },
};
