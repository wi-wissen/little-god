// What the creature feels when its people are in danger: despair, and the rare moment in which it is beside itself (docs/SPIELREGELN.md, section 11).
// A system of its own, because it has to see what armies and fires have done in this tick; it has no state of its own.
//
// c.despair 0 … 1000; c.frantic: { until, kind: 'shield'|'wild', calm: ticks of comfort, n } while it lasts; c.wild: day of the last time;
// c.numb: tick until which it is quiet afterwards, c.grieves: strokes it still needs before that is over (0: comforted), c.after: kind of the last time.

import { CHARACTER, DESPAIR as D } from '../data/creature.js';
import { DAY, dist2, idiv } from '../fixed.js';
import { allied, hostile } from '../relations.js';
import { yieldTo } from './army/muster.js';
import { hurtCreature, maxHp, trust } from './creature/body.js';
import { vex } from './creature/vices.js';

const near = (c, x, z, r) => dist2(c.x, c.z, x, z) <= r * r;
export const isFrantic = (c) => !!c.frantic;

/** Its people die before its eyes. */
function witness(sim, c) {
  if (c.align < D.evil || c.act === 'faint' || c.frantic) return;
  const armed = new Set();
  for (const e of sim.events) if (e.type === 'fell' && e.platoon) armed.add(e.id);
  for (const e of sim.events) {
    if (e.type !== 'died' || !(e.by >= 0) || e.by === c.god || !hostile(sim, c.god, e.by) || !near(c, e.x, e.z, D.sight) || sim.get(e.town)?.god !== c.god) continue;
    c.despair = Math.min(1000, c.despair + (armed.has(e.id) ? D.soldier : D.person));
  }
  const day = idiv(sim.tick, DAY);
  if (c.despair < 1000 || c.wild === day) return;
  c.wild = day; c.despair = 0;
  c.frantic = { until: sim.tick + D.ticks, kind: c.align >= CHARACTER.pure ? 'shield' : 'wild', calm: 0, n: 0 };
  Object.assign(c, { order: null, grip: null, halted: null });
  sim.emit('creatureFrantic', { id: c.id, god: c.god, kind: c.frantic.kind, x: c.x, z: c.z });
}

/** The roar: whoever is armed and hears it lets his weapons fall. It costs the creature much. */
export function roar(sim, c) {
  let left = D.roar.most;
  for (const p of sim.near(c.x, c.z, D.roar.r, 'person')) {
    const god = p.platoon ? sim.get(p.platoon)?.god ?? -1 : -1;
    if (left <= 0 || p.recruit || !hostile(sim, c.god, god)) continue;
    yieldTo(sim, p, c.god); left--;
    hurtCreature(sim, c, idiv(maxHp(c) * D.roar.cost, 1000), god);
  }
  c.frantic.n++;
  sim.emit('creatureRoar', { id: c.id, god: c.god, x: c.x, z: c.z });
}

/** It is over: by itself, by comfort, or because it has fainted. */
export function calmDown(sim, c, soothed = false) {
  const { kind } = c.frantic;
  c.frantic = null;
  c.needs.rest = Math.min(c.needs.rest, D.tired);
  c.after = kind; c.numb = sim.tick + DAY; c.grieves = D.grieves;
  if (kind === 'wild') c.align = Math.max(-1000, c.align - D.guilt);
  // the town has seen who stood before it
  else for (const p of sim.near(c.x, c.z, D.sight, 'person')) if (sim.get(p.town)?.god === c.god && p.needs) { p.needs.faith = Math.min(1000, p.needs.faith + D.love); p.needs.fun = Math.min(1000, p.needs.fun + D.love); }
  if (kind === 'shield') sim.emit('awe', { god: c.god, x: c.x, z: c.z, amount: D.awe });
  sim.emit('creatureCalm', { id: c.id, god: c.god, kind, soothed: soothed ? 1 : 0, x: c.x, z: c.z });
}

/** Comfort on the same day brings trust. @param {number} n points of a stroke */
export function comforted(sim, c, n) {
  if (c.frantic || c.tantrum) { (c.frantic ?? c.tantrum).calm += idiv(n, 10); return; }
  if (!(c.numb > sim.tick) || !c.grieves) return;
  c.grieves = Math.max(0, c.grieves - n);
  if (c.grieves) return;
  c.numb = sim.tick;
  trust(c, D.trust);
  sim.emit('creatureConsoled', { id: c.id, god: c.god, x: c.x, z: c.z });
}

export default {
  id: 'feelings',
  tick(sim) {
    // Whoever is close behind a creature that shields its people is safe (people/life.js)
    sim.cache.shields = undefined;
    for (const c of sim.all('creature')) {
      if (c.despair === undefined) continue; // from an older game, before its first tick
      if (sim.events.length || c.despair >= 1000) witness(sim, c);
      if (sim.tick % 10 === 0 && c.despair) c.despair = Math.max(0, c.despair - D.fade);
      const f = c.frantic;
      if (f) {
        if (c.grip) f.calm++;
        if (sim.tick >= f.until || f.calm >= D.calm || c.act === 'faint') calmDown(sim, c, f.calm >= D.calm);
        else if (f.kind === 'shield') (sim.cache.shields ??= []).push({ id: c.id, god: c.god, x: c.x, z: c.z });
      } else if (c.grieves && c.numb <= sim.tick) { // nobody came
        c.grieves = 0; vex(sim, c, 'defiance', D.alone);
      }
    }
  },
};
/** Takes a blow for somebody of its own. @returns {boolean} */
export function shields(sim, p, amount, by) {
  const list = sim.cache.shields;
  if (!list || by < 0) return false;
  const god = sim.get(p.town)?.god;
  for (const s of list) {
    const c = sim.get(s.id);
    if (s.god !== god || by === god || !c?.frantic || allied(sim, by, god) || !near(c, p.x, p.z, D.cover)) continue;
    hurtCreature(sim, c, amount * D.share, by);
    return true;
  }
  return false;
}
