// Disciples carry a fine glimmer on the ground, a colour for each trade and its sign for those who do not see the colours well.
// Near and middle only, one draw call. The colours are those of the gems over their heads (town/folkMaterial.js).

import * as T from 'three';
import { clamp, ss } from '../kit/random.js';
import { commonUniforms, evilOf, selfOf } from '../effects/shared.js';
import { reducedMotion } from '../nature/material.js';
import { glyphOf } from '../signs/atlas.js';
import { Medals } from '../signs/medals.js';
import { SIGN, mix } from '../signs/tones.js';
import { JOB_SASH, SASH } from '../town/folkMaterial.js';

/** Metres up to which it is seen */
export const REACH = { low: 45, medium: 75, high: 95 };
/** Sign of each trade */
export const TRADE = { builder: 'build', farmer: 'food', forester: 'wood', miner: 'ore', worshipper: 'need_faith', breeder: 'need_home', refiner: 'gear' };
const MOOR = new T.Color('#6f7466'), GOOD = SASH.map((c) => new T.Color(c));

export function createTrades(ctx) {
  const common = commonUniforms(), medals = new Medals(ctx.scene, common, { capacity: 128, lying: true, order: 3, name: 'trades' }), reach = REACH[ctx.quality.tier] ?? REACH.medium, calm = reducedMotion();
  const born = new Map(), tone = new T.Color(), stone = new T.Color(), line = new T.Color(), n = new T.Vector3();
  let list = [], tick = -1, sim = null;
  const ground = (x, z) => ctx.sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000;
  function sync() {
    const S = ctx.sim, own = new Set();
    for (const t of S.list('town')) if (t.god === selfOf(ctx)) own.add(t.id);
    list = S.list('person').filter((p) => p.disciple && !p.platoon && !p.door && own.has(p.town) && TRADE[p.job]);
    if (born.size > list.length) { const ids = new Set(list.map((p) => p.id)); for (const id of born.keys()) if (!ids.has(id)) born.delete(id); }
  }
  return {
    get stats() { return { medals, reach }; },
    update(frame) {
      const { camera } = ctx;
      if (sim !== ctx.sim || tick !== ctx.sim.tick) { sim = ctx.sim; tick = sim.tick; sync(); }
      const evil = evilOf(sim, selfOf(ctx));
      common.uTime.value = calm ? 0 : frame.time;
      medals.begin(camera, mix(SIGN.stone, evil, stone), mix(SIGN.line, evil, line));
      for (const p of list) {
        if (p.heldBy !== undefined || p.fly) continue;
        const at = frame.pos(p.id), d = at ? Math.hypot(at.x - camera.position.x, at.y - camera.position.y, at.z - camera.position.z) : Infinity;
        if (d > reach) continue;
        const show = clamp((born.get(p.id) ?? 0) + frame.dt * 2.5), y = ground(at.x, at.z);
        born.set(p.id, show);
        n.set(ground(at.x - 0.8, at.z) - ground(at.x + 0.8, at.z), 1.6, ground(at.x, at.z - 0.8) - ground(at.x, at.z + 0.8)).normalize();
        tone.copy(GOOD[JOB_SASH[p.job]]).lerp(MOOR, evil * 0.62);
        // a little larger in the middle distance, where it is read as a spot of colour
        medals.add(at.x, y + 0.07, at.z, (0.85 + d * 0.011) * (0.6 + 0.4 * show), glyphOf(TRADE[p.job]), evil, 0, 0, tone, show * (1 - ss(reach * 0.75, reach, d)) * 0.92, n);
      }
      medals.end();
    },
    rebuild() { born.clear(); sim = null; },
    dispose() { medals.dispose(); },
  };
}
