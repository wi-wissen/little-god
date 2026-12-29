// The four great miracles (docs/SPIELREGELN.md, section 8): worshippers charge a finished wonder (work/charge.js), its god lets it loose
// at a place, ten seconds later it comes. In the world: entity { kind: 'wonder', type, x, z, rot: direction, r, god,
// from: tick at which it begins (until then it only announces itself), until, n: parts done, … }.

import { BUILDINGS } from '../data/buildings.js';
import { CHARGE, ESCAPE, WONDERS } from '../data/wonders.js';
import { dist2, heading, icos, idiv, isin, TRIG, wrap } from '../fixed.js';
import { SIZE } from '../terrain.js';
import { rulerOf } from './influence.js';
import { ownerOf } from './miracles/harm.js';
import { scare } from './people.js';
import { onLand } from './physics.js';
import { EFFECTS } from './wonders/effects.js';

const isWonder = (b) => b?.kind === 'building' && !!BUILDINGS[b.type]?.wonder && !b.site;

/** Finished wonders of a god: [{ building: id, type, x, z, charge, need, ready }] */
export function wondersOf(sim, god) {
  const out = [];
  for (const b of sim.all('building')) if (isWonder(b) && sim.get(b.town)?.god === god) out.push({ building: b.id, type: b.type, x: b.x, z: b.z, charge: b.charge ?? 0, need: CHARGE.need, ready: (b.charge ?? 0) >= CHARGE.need });
  return out;
}
/** Why a great miracle cannot be let loose at a place, or null: not over water, not within the border of another god. */
export function wonderError(sim, god, x, z) {
  if (!Number.isSafeInteger(x) || !Number.isSafeInteger(z)) return 'err.number';
  if (x < 0 || z < 0 || x >= SIZE || z >= SIZE || sim.terrain.isWater(x, z)) return 'err.wonder.water';
  const ruler = sim.sys.influence.towns ? rulerOf(sim, x, z) : -1;
  return ruler >= 0 && ruler !== god ? 'err.wonder.foe' : null;
}

/** Whoever has something in its reach is warned: gods by the closest of their towns, people and creatures. */
function warn(sim, m) {
  const hit = new Set(), w = WONDERS[m.type];
  // Warn along the entire projected track, including towns outside the initial cloud.
  const path = m.type === 'hailstorm' ? w.speed * w.ticks : 0;
  for (const e of sim.near(m.x, m.z, w.r + path)) if (['building', 'person', 'soldier', 'creature', 'platoon'].includes(e.kind)) {
    if (path) {
      const dx = e.x - m.x, dz = e.z - m.z, s = isin(m.rot), c = icos(m.rot);
      const along = Math.max(0, Math.min(path, idiv(dx * s + dz * c, TRIG)));
      if (dist2(dx, dz, idiv(along * s, TRIG), idiv(along * c, TRIG)) > w.r * w.r) continue;
    }
    const g = ownerOf(sim, e);
    if (g >= 0 && g !== m.god) hit.add(g);
  }
  for (const god of [...hit].sort((a, b) => a - b)) sim.emit('warning', { god, by: m.god, wonder: m.type, x: m.x, z: m.z, in: m.from - sim.tick });
}

/** Creatures walk out of danger if their state allows, as if they were told to. */
function escape(sim, m, places) {
  const h = sim.handler('creatureGo');
  for (const c of sim.all('creature')) {
    const p = places.find(([x, z]) => dist2(c.x, c.z, x, z) < ESCAPE.creature * ESCAPE.creature);
    if (!p || c.act === 'faint' || c.act === 'duel' || c.fight || c.order || c.god < 0) continue;
    const a = heading(c.x - p[0], c.z - p[1]);
    for (const turn of [0, 700, -700]) {
      const cmd = { type: 'creatureGo', god: c.god, x: onLand(c.x + idiv(isin(a + turn) * ESCAPE.creature, TRIG)), z: onLand(c.z + idiv(icos(a + turn) * ESCAPE.creature, TRIG)) };
      if (!h || sim.check(cmd)) continue;
      h.run(sim, cmd);
      break;
    }
  }
}

export default {
  id: 'wonders',
  commands: {
    /** Let a charged wonder loose { target: building, x, z, dir: direction in 1/4096 turn } */
    wonder: {
      check(sim, { god, target, x, z, dir = 0 }) {
        const b = sim.get(target);
        if (!isWonder(b) || sim.get(b.town)?.god !== god) return 'err.wonder.target';
        if ((b.charge ?? 0) < CHARGE.need) return 'err.wonder.charge';
        return Number.isSafeInteger(dir) ? wonderError(sim, god, x, z) : 'err.number';
      },
      run(sim, { god, target, x, z, dir = 0 }) {
        const b = sim.get(target), type = BUILDINGS[b.type].wonder, from = sim.tick + WONDERS[type].warn;
        b.charge = undefined; b.chargeRest = undefined;
        const m = sim.add({ kind: 'wonder', type, x, z, rot: wrap(dir), r: WONDERS[type].r, god, from, until: from + EFFECTS[type].ticks() });
        if (type === 'worldtree') { m.source = b.id; m.sx = b.x; m.sz = b.z; }
        sim.emit('wonder', { id: m.id, wonder: type, god, x, z, rot: m.rot, in: m.from - sim.tick, building: b.id });
        warn(sim, m);
      },
    },
  },
  tick(sim) {
    if (!sim.count('wonder')) return;
    for (const m of [...sim.all('wonder')]) {
      if (!sim.get(m.id)) continue;
      const fx = EFFECTS[m.type], t = sim.tick - m.from;
      fx.evacuate?.(sim, m, t);
      if ((t + 100 * ESCAPE.every) % ESCAPE.every === 0) {
        const places = fx.danger(m);
        if (!fx.evacuate) for (const [x, z] of places) scare(sim, x, z, ESCAPE.people);
        escape(sim, m, places);
      }
      if (t < 0) continue;
      if (!t) { fx.start?.(sim, m); sim.emit('wonderBegins', { id: m.id, wonder: m.type, god: m.god, x: m.x, z: m.z }); }
      if (sim.tick < m.until) { fx.tick(sim, m, t); continue; }
      fx.end?.(sim, m);
      sim.remove(m);
      sim.emit('wonderEnd', { id: m.id, wonder: m.type, god: m.god, x: m.x, z: m.z });
    }
  },
};
