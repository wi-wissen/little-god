// What builders work on: building sites, further storeys and repairs. Each holds { wood, ore, work }: delivered material and work done.
// Work counts thousandths of a builder's tick. addWork() finishes; the
// system 'build' also looks after sites whose numbers somebody raised directly.

import { BUILDINGS, BUILD, workOf } from '../data/buildings.js';
import { idiv } from '../fixed.js';

/** Counts up whenever a building appears, changes its state or vanishes (path finding and the lists of a town follow it). */
export const touch = (sim) => { sim.cache.buildingsChanged = (sim.cache.buildingsChanged ?? 0) + 1; };
export const maxHp = (b) => BUILDINGS[b.type].hp * (b.storeys ?? 1);
/** Material that stands in a finished building. */
export const costOf = (b, res) => BUILDINGS[b.type][res] * (b.storeys ?? 1);
export const isDamaged = (b) => !b.site && b.hp < maxHp(b);
export const newSite = () => ({ wood: 0, ore: 0, work: 0 });
export const siteHp = (type) => idiv(BUILDINGS[type].hp * BUILD.startHp, 1000);

/** Start repairing: 30 % of the cost for the missing share. */
export function openRepair(b) {
  if (b.site || b.grow || b.repair || !isDamaged(b)) return;
  const gain = maxHp(b) - b.hp, part = (res) => idiv(costOf(b, res) * BUILD.repairCost * gain, 1000 * maxHp(b));
  b.repair = { ...newSite(), needWood: part('wood'), needOre: part('ore'), gain };
}

/** The open job on a building or null: { s: progress, wood, ore: material in all, total: work in all, gain: life that comes with the work } */
export function jobOf(b) {
  const t = BUILDINGS[b.type], s = b.site ?? b.grow;
  if (s) return { s, wood: t.wood, ore: t.ore, total: workOf(b.type), gain: b.site ? t.hp - siteHp(b.type) : 0 };
  const r = b.repair;
  // Repairing goes at the pace of building
  return r ? { s: r, wood: r.needWood, ore: r.needOre, total: Math.max(100000, idiv(workOf(b.type) * r.gain, t.hp)), gain: r.gain } : null;
}
/** Material that is still missing. */
export const needOf = (j, res) => (res === 'food' ? 0 : Math.max(0, j[res] - j.s[res]));
/** Work that the delivered material allows. */
export function workLimit(j) { const all = j.wood + j.ore; return all ? Math.min(j.total, idiv(j.total * (j.s.wood + j.s.ore), all)) : j.total; }

/** Put material in; returns what was taken. */
export function supply(b, res, amount) {
  const j = jobOf(b), n = j ? Math.max(0, Math.min(amount, needOf(j, res))) : 0;
  if (n) j.s[res] += n;
  return n;
}
/** Poured by the hand: a share is wasted. @returns {{ taken: number, wasted: number }} */
export function pourIn(b, res, amount) {
  const j = jobOf(b), need = j ? needOf(j, res) : 0, keep = 1000 - BUILD.pourWaste, taken = Math.min(amount, Math.ceil((need * 1000) / keep));
  if (taken <= 0) return { taken: 0, wasted: 0 };
  const used = Math.min(need, Math.max(1, idiv(taken * keep, 1000)));
  j.s[res] += used;
  return { taken, wasted: taken - used };
}

/** Life for new work; completes the job when work and material are there. @returns {boolean} finished */
export function settleWork(sim, b) {
  const j = jobOf(b);
  if (!j) return false;
  const { s, total, gain } = j, was = s.given ?? 0;
  // Nobody can work ahead of the material
  if (s.work > workLimit(j)) s.work = workLimit(j);
  // s.given: life already given for the work
  const now = idiv(gain * s.work, total);
  if (now > was) { s.given = now; b.hp = Math.min(maxHp(b), b.hp + now - was); }
  if (s.work < total || needOf(j, 'wood') || needOf(j, 'ore')) return false;
  if (b.site) {
    b.site = undefined;
    touch(sim);
    sim.emit('built', { id: b.id, building: b.type, town: b.town });
  } else if (b.grow) {
    b.grow = undefined;
    b.storeys++;
    b.h += BUILDINGS[b.type].h;
    b.hp += BUILDINGS[b.type].hp;
    touch(sim);
    sim.emit('storey', { id: b.id, building: b.type, town: b.town, storeys: b.storeys });
  } else {
    b.repair = undefined; b.scar = undefined;
    sim.emit('repaired', { id: b.id, building: b.type, town: b.town });
  }
  return true;
}

/** Hammer. @param {number} n thousandths of a builder's tick @returns {boolean} finished */
export function addWork(sim, b, n) {
  const j = jobOf(b);
  if (!j) return true;
  j.s.work += Math.max(0, n);
  return settleWork(sim, b);
}
