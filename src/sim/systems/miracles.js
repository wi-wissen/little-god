// Miracles in the hand and in the world (section 8). god.hand.miracle = key of the prepared one (missing: none); mana is taken when it is
// cast. In the world it is an entity (types.js: Miracle) with, besides: mode throw | pour | patch (flames), air: 1 while it flies,
// way: mm that water was moved while it is poured.
// Poured ones follow the hand that cast them as long as they last. sim.sys.miracles.last[god] = key of the last one.

import { MIRACLES, MIRACLE_KEYS, SACRIFICE } from '../data/miracles.js';
import { YEAR } from '../data/people.js';
import { M, dist, heading } from '../fixed.js';
import { ageOf } from '../town.js';
import { edgeDist } from '../work/shape.js';
import { manaCap } from '../work/crew.js';
import { deed } from './alignment.js';
import { asked } from './goals/help.js';
import { divineRange } from './influence.js';
import { groundOf, limitSpeed, onLand } from './physics.js';
import { EFFECTS, burnPatch, flames } from './miracles/effects.js';
import { fly } from './miracles/flight.js';
import { alarm } from './miracles/harm.js';
import { deflect } from './miracles/shield.js';

export { shielded } from './miracles/shield.js';

const known = (key) => typeof key === 'string' && Object.hasOwn(MIRACLES, key);
/** Mana of a miracle. */
export const manaOf = (key) => (known(key) ? MIRACLES[key].mana : 0);
/** Is it bought? Water is free from the start; the option `free` opens all. */
export const hasMiracle = (sim, god, key) => known(key) && (!MIRACLES[key].tribute || !!sim.options.free || sim.gods[god].unlocked.includes(key));
/** For the UI: { key, mana, tribute, unlocked, ready } of every miracle. */
export const miraclesOf = (sim, god) => MIRACLE_KEYS.map((key) => ({ key, mana: MIRACLES[key].mana, tribute: MIRACLES[key].tribute, unlocked: hasMiracle(sim, god, key), ready: hasMiracle(sim, god, key) && sim.gods[god].mana >= MIRACLES[key].mana }));
/** Key of the last miracle of a god or ''. */
export const lastMiracle = (sim, god) => sim.sys.miracles.last[god] ?? '';

function prepareError(sim, god, key) {
  const { hand, mana } = sim.gods[god];
  if (!known(key)) return 'err.miracle.unknown';
  if (!hasMiracle(sim, god, key)) return 'err.miracle.locked';
  if (hand.holds || hand.more || hand.amount) return 'err.hand.full';
  return mana >= MIRACLES[key].mana ? null : 'err.miracle.mana';
}
function prepare(sim, god, key) {
  const { hand } = sim.gods[god];
  hand.miracle = key; hand.scoop = 0;
  sim.emit('prepared', { god, miracle: key, x: hand.x, z: hand.z });
}

/** Let a miracle loose, without asking for mana (gods pay in the command; also for the creature). @returns {any} entity */
export function cast(sim, god, type, { x, y, z, vx = 0, vy = 0, vz = 0, mode }) {
  x = onLand(x); z = onLand(z);
  const g = Math.max(0, groundOf(sim, x, z)), m = sim.add({ kind: 'miracle', type, mode, x, z, rot: heading(vx, vz), r: M, god, from: sim.tick, until: 0, n: 0, seen: [] });
  if (mode === 'throw') Object.assign(m, { air: 1, t: 0, y: Math.max(y ?? g, g), ...limitSpeed({ vx, vy, vz }) });
  // Poured, the meteor drops straight down
  else if (type === 'meteor') Object.assign(m, { air: 1, t: 0, y: g + MIRACLES.meteor.height, vx: 0, vy: -3000, vz: 0 });
  sim.emit('miracle', { id: m.id, miracle: type, god, mode, x, z, y: m.y ?? g });
  if (!m.air) open(sim, m);
  return m;
}

/** It comes down and begins to work. */
function open(sim, m) {
  const y = m.y ?? Math.max(0, groundOf(sim, m.x, m.z));
  for (const k of ['air', 'y', 'vx', 'vy', 'vz', 't']) delete m[k];
  const fx = EFFECTS[m.type];
  if (m.type === 'fire' && m.mode === 'throw') {
    flames(sim, m.god, m.x, m.z, MIRACLES.fire.throw.r);
    sim.emit('miracleHit', { id: m.id, miracle: 'fire', god: m.god, x: m.x, z: m.z, y, r: MIRACLES.fire.throw.r });
    end(sim, m);
    return;
  }
  m.from = sim.tick; m.until = sim.tick + fx.ticks(m); m.n = 0;
  const area = MIRACLES[m.type][m.mode];
  m.r = Array.isArray(area.r) ? area.r[0] : area.r ?? area.jump;
  sim.emit('miracleHit', { id: m.id, miracle: m.type, god: m.god, x: m.x, z: m.z, y, r: m.r });
  fx.land?.(sim, m);
}
function end(sim, m) { sim.remove(m); sim.emit('miracleEnd', { id: m.id, miracle: m.type, god: m.god, x: m.x, z: m.z }); }

/** These follow the hand while they are poured. */
const FOLLOWS = ['water', 'heal', 'fire'];
/** In the own land everything, where a quest asks for help the rain (R13) */
const mayCast = (sim, god, key, x, z) => divineRange(sim, god, x, z) || (key === 'water' && asked(sim, god, x, z));
function follow(sim, m) {
  const h = sim.gods[m.god]?.hand;
  if (h && (h.x !== m.x || h.z !== m.z) && mayCast(sim, m.god, m.type, h.x, h.z)) { if (m.type === 'water') m.way = (m.way ?? 0) + dist(m.x, m.z, h.x, h.z); sim.move(m, h.x, h.z); }
}

/** The finished altar of this god whose basin somebody at this place would lie in. Beside it people only pray. */
export const basinAt = (sim, x, z, god) => sim.nearest(x, z, SACRIFICE.basin, 'building', (b) => b.type === 'altar' && !b.site && sim.get(b.town)?.god === god);
/** Mana that a victim gives. */
export function lifeOf(sim, e) {
  if (e.kind === 'animal') return SACRIFICE.animal;
  const years = Math.trunc(ageOf(sim, e) / YEAR), step = e.born === undefined ? undefined : SACRIFICE.ages.findLast(([from]) => years >= from);
  return step ? step[1] : SACRIFICE.person;
}
/** A person or animal in the basin of the god's own altar. @returns {boolean} */
function sacrifice(sim, e, god) {
  const mana = lifeOf(sim, e);
  if (!['person', 'soldier', 'animal'].includes(e.kind) || e.named || !sim.gods[god] || sim.get(e.id) !== e) return false;
  const altar = basinAt(sim, e.x, e.z, god);
  if (!altar) return false;
  const g = sim.gods[god], more = Math.max(0, Math.min(mana, manaCap(sim, god) - g.mana));
  g.mana += more;
  sim.remove(e);
  sim.emit('sacrifice', { id: e.id, kind: e.kind, god, altar: altar.id, mana: more, x: altar.x, z: altar.z });
  if (e.kind === 'person') sim.emit('died', { id: e.id, cause: 'sacrifice', by: god, x: e.x, z: e.z, town: e.town });
  deed(sim, god, e.kind === 'animal' ? 'sacrificedAnimal' : 'sacrificed');
  alarm(sim, altar.x, altar.z, SACRIFICE.fright);
  return true;
}

export default {
  id: 'miracles',
  init: () => ({ last: {} }),
  commands: {
    /** Take a miracle into the hand { miracle }; '' puts it back. */
    prepare: {
      check: (sim, { god, miracle }) => (miracle === '' ? null : prepareError(sim, god, miracle)),
      run(sim, { god, miracle }) { if (miracle) prepare(sim, god, miracle); else delete sim.gods[god].hand.miracle; },
    },
    /** The last one again */
    repeat: {
      check: (sim, { god }) => (lastMiracle(sim, god) ? prepareError(sim, god, lastMiracle(sim, god)) : 'err.miracle.none'),
      run(sim, { god }) { prepare(sim, god, lastMiracle(sim, god)); },
    },
    /** Let go what was prepared { x, y, z, vx, vy, vz, mode }: from inside the own border, but it may fly out */
    miracle: {
      check(sim, { god, mode, ...c }) {
        const { hand, mana } = sim.gods[god], keys = mode === 'throw' ? ['x', 'y', 'z', 'vx', 'vy', 'vz'] : ['x', 'z'];
        if (!hand.miracle) return 'err.miracle.none';
        if ((mode !== 'throw' && mode !== 'pour') || !keys.every((k) => Number.isSafeInteger(c[k]))) return 'err.number';
        if (mana < manaOf(hand.miracle)) return 'err.miracle.mana';
        return mayCast(sim, god, hand.miracle, onLand(c.x), onLand(c.z)) ? null : 'err.influence';
      },
      run(sim, cmd) {
        const g = sim.gods[cmd.god], key = g.hand.miracle;
        delete g.hand.miracle;
        g.mana -= manaOf(key);
        sim.sys.miracles.last[cmd.god] = key;
        g.hand.x = onLand(cmd.x); g.hand.z = onLand(cmd.z);
        cast(sim, cmd.god, key, cmd);
      },
    },
  },
  tick(sim) {
    for (const e of [...sim.events]) if (e.type === 'setDown' && !e.shaken) { const p = sim.get(e.id); if (p) sacrifice(sim, p, e.god); }
    if (!sim.count('miracle')) return;
    deflect(sim);
    for (const m of [...sim.all('miracle')]) {
      if (m.air) { if (fly(sim, m)) open(sim, m); if (m.air || sim.get(m.id) !== m) continue; }
      if (m.mode === 'patch') burnPatch(sim, m);
      else if (sim.tick < m.until) {
        if (m.mode === 'pour' && FOLLOWS.includes(m.type)) follow(sim, m);
        EFFECTS[m.type].tick?.(sim, m);
      }
      if (sim.tick >= m.until) end(sim, m);
    }
  },
  /** Thrown into the basin from above */
  impact(sim, body, hit) { if (hit?.type === 'altar' && edgeDist(hit, body.x, body.z) === 0) sacrifice(sim, body, sim.sys.physics.bodies[body.id]?.by ?? -1); },
};
