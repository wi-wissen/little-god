// What the miracles do. Each { land?(sim, m): where it comes down or is poured out, tick?(sim, m): while it lasts }.
// m.n counts portions, m.seen the ids already counted.

import { FIRE, MIRACLES as W } from '../../data/miracles.js';
import { NATURE } from '../../data/nature.js';
import { PEOPLE } from '../../data/people.js';
import { TRIG, TURN, dist, dist2, heading, icos, idiv, isin } from '../../fixed.js';
import { allied } from '../../relations.js';
import { edgeDist } from '../../work/shape.js';
import { deed } from '../alignment.js';
import { maxHp } from '../creature.js';
import { igniteAround, isYard, kindle, kindleGround, quench } from '../fire.js';
import { isRooted, plantTree, treeFits, waterTrees } from '../flora.js';
import { launch, onLand } from '../physics.js';
import { alarm, harm, isTarget, ownerOf } from './harm.js';

/** Largest half footprint that counts for areas (mm) */
const FAR = 33000;
/** Targets in a circle; buildings by their walls. */
function targets(sim, x, z, r) {
  const out = sim.near(x, z, r).filter((e) => e.kind !== 'building' && isTarget(e));
  for (const b of sim.near(x, z, r + FAR, 'building')) if (edgeDist(b, x, z) <= r) out.push(b);
  return out;
}
const portion = (sim, m, every) => (sim.tick - m.from) % every === 0;

/** Water: grows trees and fields, puts out fires, brings seedlings. */
function rain(sim, m) {
  const w = W.water, pour = m.mode === 'pour', { r: [a, b], ticks, strength } = w[m.mode], [grown, all] = pour ? [m.way ?? 0, w.pour.widen] : [sim.tick - m.from, ticks];
  m.r = a + idiv((b - a) * Math.min(all, grown), all);
  const part = idiv(idiv(strength * w.every, ticks) * (pour ? a : m.r), m.r);
  if (!portion(sim, m, w.every)) return;
  quench(sim, m.x, m.z, m.r);
  let wet = 0;
  for (const t of sim.near(m.x, m.z, m.r, 'tree')) if (isRooted(t) && !m.seen.includes(t.id)) { m.seen.push(t.id); wet++; }
  if (wet) deed(sim, m.god, 'treeWatered', wet);
  waterTrees(sim, m.x, m.z, m.r, part);
  for (const f of sim.near(m.x, m.z, m.r + FAR, 'building')) if (f.type === 'field' && !f.site && !f.crop && edgeDist(f, m.x, m.z) <= m.r) f.ripe = Math.min(1000, f.ripe + idiv(w.field * part, 1000));
  if (sim.rng.int(1000) < w.sprout && sim.count('tree') < NATURE.maxTrees) {
    const turn = sim.rng.int(TURN), d = sim.rng.int(m.r), x = onLand(m.x + idiv(isin(turn) * d, TRIG)), z = onLand(m.z + idiv(icos(turn) * d, TRIG));
    if (treeFits(sim, x, z)) { const t = plantTree(sim, x, z); sim.emit('sprout', { id: t.id, x, z, god: m.god }); }
  }
}

function heal(sim, m) {
  const { hp } = W.heal[m.mode];
  let n = 0;
  for (const e of sim.near(m.x, m.z, m.r)) {
    const human = e.kind === 'person' || e.kind === 'soldier';
    if (!human && (e.kind !== 'creature' || e.act === 'faint')) continue;
    const top = human ? Math.max(PEOPLE.hp, e.maxHp ?? 0) : maxHp(e), add = Math.min(top - e.hp, human ? hp : hp * W.heal.creature);
    if (!(add > 0)) continue;
    e.hp += add;
    sim.emit('healed', { id: e.id, god: m.god, amount: add, x: e.x, z: e.z });
    if (human && !m.seen.includes(e.id)) { m.seen.push(e.id); n++; }
  }
  if (n) deed(sim, m.god, 'healed', n);
}

/** Wind that blows foreign people off their feet, away from where the god threw it. */
function gust(sim, m) {
  const { out, up } = W.shield.throw;
  for (const e of sim.near(m.x, m.z, m.r)) {
    if (!['person', 'soldier', 'animal'].includes(e.kind) || !isTarget(e) || e.fly || ownerOf(sim, e) === m.god || allied(sim, m.god, ownerOf(sim, e))) continue;
    const a = e.x === m.x && e.z === m.z ? m.rot : heading(e.x - m.x, e.z - m.z);
    launch(sim, e, { x: e.x, y: sim.terrain.heightAt(e.x, e.z) + 300, z: e.z, vx: idiv(isin(a) * out, TRIG) + 0, vy: up, vz: idiv(icos(a) * out, TRIG) + 0 }, m.god);
  }
}

/** Flames on one place; a miracle entity of its own for as long as they burn. */
export function flames(sim, god, x, z, r) {
  if (sim.terrain.isWater(x, z)) return;
  const f = sim.add({ kind: 'miracle', type: 'fire', mode: 'patch', x, z, rot: 0, r, god, from: sim.tick, until: sim.tick + W.fire.ticks });
  sim.emit('flames', { id: f.id, x, z, r, god });
  kindleGround(sim, x, z, god);
  igniteAround(sim, x, z, r, W.fire.lights, god);
  alarm(sim, x, z);
}

/** Lightning jumps to the closest target: foreign ones first, then trees and animals; own ones only if there is no foe at all. */
function strike(sim, m) {
  const w = W.lightning, { jump, onSame } = w[m.mode], rank = (e) => {
    const god = ownerOf(sim, e);
    return e.kind === 'tree' || e.kind === 'animal' ? 1 : god !== m.god && !allied(sim, m.god, god) ? 0 : m.foe ? 9 : 2;
  };
  const count = (id) => m.seen.reduce((n, i) => n + (i === id ? 1 : 0), 0);
  let best = null, key = 0;
  const from = { x: m.x, z: m.z }, first = m.n === 0;
  const list = targets(sim, from.x, from.z, first ? w.first : jump);
  for (const t of sim.near(from.x, from.z, first ? w.first : jump, 'tree')) if (isRooted(t)) list.push(t);
  for (const e of list) {
    const hits = count(e.id), r = rank(e);
    if (hits >= onSame || r === 9) continue;
    // The first flash strikes what is closest; then rank before fewest hits before distance
    const d = e.w ? edgeDist(e, from.x, from.z) : dist(e.x, e.z, from.x, from.z), k = (first ? 0 : (r * 10 + hits) * 1000000) + d;
    if (!best || k < key || (k === key && e.id < best.id)) { best = e; key = k; }
  }
  if (!best && !first) { m.until = sim.tick; return; }
  const to = best ?? from;
  sim.emit('strike', { id: m.id, god: m.god, n: m.n, target: best?.id ?? 0, fromX: from.x, fromZ: from.z, x: to.x, z: to.z });
  if (++m.n >= w.targets) m.until = sim.tick;
  if (!best) { kindleGround(sim, m.x, m.z, m.god); return; }
  if (rank(best) === 0) m.foe = 1;
  m.seen.push(best.id);
  sim.move(m, best.x, best.z);
  const lit = best.kind === 'tree' ? FIRE.start * 2 : w.lights;
  if (best.kind !== 'tree') harm(sim, best, w.damage, 'lightning', m.god, null);
  if (sim.get(best.id) === best && sim.rng.int(1000) < lit) kindle(sim, best, m.god);
}

function crash(sim, m) {
  const w = W.meteor, { r, damage } = w[m.mode];
  for (const e of targets(sim, m.x, m.z, r)) {
    const d = Math.min(r, e.w ? edgeDist(e, m.x, m.z) : dist(e.x, e.z, m.x, m.z));
    harm(sim, e, damage - idiv(idiv(damage * (1000 - w.rim), 1000) * d, r), 'meteor', m.god);
    if (sim.get(e.id) === e && (e.kind === 'person' || e.kind === 'soldier' || e.kind === 'animal') && !e.fly) {
      const a = heading(e.x - m.x, e.z - m.z);
      launch(sim, e, { x: e.x, y: sim.terrain.heightAt(e.x, e.z) + 300, z: e.z, vx: idiv(isin(a) * w.push, TRIG) + 0, vy: w.push, vz: idiv(icos(a) * w.push, TRIG) + 0 }, m.god);
    }
  }
  for (const t of sim.near(m.x, m.z, idiv(r, 2), 'tree')) if (isRooted(t)) {
    t.uprooted = 1; t.rot = heading(t.x - m.x, t.z - m.z);
    sim.emit('treeFelled', { id: t.id, by: m.id, x: t.x, z: t.z, dir: t.rot, god: m.god });
    // Counted here: alignment only knows rocks as tools of a god
    if (!t.pulled) { t.pulled = 1; deed(sim, m.god, 'treeUprooted'); }
  }
  kindleGround(sim, m.x, m.z, m.god);
  igniteAround(sim, m.x, m.z, r, w.lights, m.god);
  alarm(sim, m.x, m.z, 2 * r);
}

export const EFFECTS = {
  water: { ticks: (m) => W.water[m.mode].ticks, tick: rain },
  heal: { ticks: (m) => W.heal[m.mode].ticks, tick(sim, m) { m.r = W.heal[m.mode].r; if (m.mode === 'throw' ? sim.tick === m.from : portion(sim, m, W.heal.every)) heal(sim, m); } },
  shield: { ticks: (m) => W.shield[m.mode].ticks, land(sim, m) { m.r = W.shield[m.mode].r; if (m.mode === 'pour') m.hp = W.shield.pour.hp; else gust(sim, m); } },
  fire: {
    ticks: () => W.fire.pour.ticks,
    // A carpet: new flames wherever the hand has moved on far enough
    tick(sim, m) {
      const w = W.fire;
      m.r = w.pour.r;
      if (m.last && dist2(m.x, m.z, m.last[0], m.last[1]) < w.gap * w.gap) return;
      m.last = [m.x, m.z];
      flames(sim, m.god, m.x, m.z, m.r);
    },
  },
  lightning: { ticks: () => W.lightning.targets * W.lightning.every, land: (sim, m) => alarm(sim, m.x, m.z), tick(sim, m) { m.r = W.lightning[m.mode].jump; if (portion(sim, m, W.lightning.every)) strike(sim, m); } },
  meteor: { ticks: () => W.meteor.ticks, land(sim, m) { m.r = W.meteor[m.mode].r; crash(sim, m); } },
};

/** Harm of the flames on a patch, once a second. */
export function burnPatch(sim, m) {
  if (sim.tick === m.from || !portion(sim, m, W.fire.every)) return;
  for (const e of targets(sim, m.x, m.z, m.r)) if (!isYard(e)) harm(sim, e, W.fire.damage, 'fire', m.god);
}
