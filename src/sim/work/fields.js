// Fields: size, fertility, growth and harvest. A field ripens (ripe 0 … 1000) under the hands of its farmers and then holds a crop:
// b.crop = units left; b.care = work below one step of growth; b.fert = fertility in permille.

import { fieldWorkers } from '../data/buildings.js';
import { FERTILITY as F, TEND, WORK } from '../data/resources.js';
import { M, TRIG, clamp, icos, idiv, isin } from '../fixed.js';
import { growthOf } from '../weather.js';
import { placeOn } from './shape.js';

/** Fertility of a place, 700 … 1300 permille: best near water, low down and on flat ground. For the preview, too. */
export function fertility(sim, x, z) {
  const t = sim.terrain;
  let near = 0;
  for (let r = 4 * M; r <= F.waterReach && !near; r += 4 * M) for (let a = 0; a < 4096; a += 512) {
    const wx = x + idiv(isin(a) * r, TRIG), wz = z + idiv(icos(a) * r, TRIG);
    if (t.inside(wx, wz) && t.isWater(wx, wz)) { near = F.waterReach + 4 * M - r; break; }
  }
  const low = clamp(F.lowBelow - t.heightAt(x, z), 0, F.lowBelow), flat = clamp(F.flatBelow - t.slopeAt(x, z), 0, F.flatBelow);
  return F.base + idiv(F.water * near, F.waterReach) + idiv(F.low * low, F.lowBelow) + idiv(F.flat * flat, F.flatBelow);
}

/** Food of one harvest. */
export const harvestOf = (sim, b) => idiv(WORK.crop * fieldWorkers(b) * (b.fert ??= fertility(sim, b.x, b.z)), 1000);
/** Take from a ripe field. */
export function reap(sim, b, n = 1) {
  b.crop -= n;
  b.ripe = Math.ceil((b.crop * 1000) / harvestOf(sim, b));
  if (!b.crop) { b.crop = undefined; b.ripe = 0; }
}
/** Tend with a pace in permille. A small crew looks after a part of the field only, so it can harvest just as often.
 *  @returns {boolean} ripe */
export function tend(sim, b, pace, crew) {
  const step = TEND * fieldWorkers(b);
  b.care = (b.care ?? 0) + idiv(pace * growthOf(sim), 1000);
  const n = idiv(b.care, step);
  if (n) { b.care -= n * step; b.ripe = Math.min(1000, b.ripe + n); }
  if (b.ripe * fieldWorkers(b) < 1000 * Math.min(crew, fieldWorkers(b))) return false;
  b.crop = idiv(harvestOf(sim, b) * b.ripe, 1000);
  return true;
}
/** Every farmer has a part of the field and wanders about in it. */
export function plot(b, slot, turn) {
  const n = fieldWorkers(b), cols = clamp(Math.round(b.w / 5300), 1, n), rows = Math.ceil(n / cols), i = slot % cols, j = idiv(slot, cols) % rows;
  const dx = [-1200, 1200, 1200, -1200][turn % 4], dz = [-900, -900, 900, 900][turn % 4], hw = idiv(b.w, 2) - 500, hd = idiv(b.d, 2) - 500;
  return placeOn(b, clamp(idiv(b.w * (2 * i + 1), 2 * cols) - idiv(b.w, 2) + dx, -hw, hw), clamp(idiv(b.d * (2 * j + 1), 2 * rows) - idiv(b.d, 2) + dz, -hd, hd));
}
