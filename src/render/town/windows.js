// Light behind the windows of homes: it goes on when somebody is at home. Only reads the simulation: whoever sleeps in a home has a
// `door`. Goes to the shader with the alignment of the instance (withBatch in material.js), so it costs no draw call.

import { BUILDINGS } from '../../sim/data/buildings.js';
import { candleGlow } from '../models/buildings/arch.js';

/** Share of the light by the number of people at home; three and more light everything */
export const LIT = [0, 0.6, 0.85, 1];
/** Seconds from dark to bright, steps on the way, seconds between two looks at the simulation */
const RISE = 1.6, STEPS = 16, LOOK = 0.5;

/** @returns {Map<number, number>} id of a home → how many people are inside */
export function atHome(sim) {
  const n = new Map();
  for (const p of sim.all('person')) if (p.door && p.home) n.set(p.home, (n.get(p.home) ?? 0) + 1);
  return n;
}
/** Homes with somebody living there, at home or not: on the evil side a candle waits in the evening. */
export function livedIn(sim) { const s = new Set(); for (const p of sim.all('person')) if (p.home) s.add(p.home); return s; }
export const litOf = (count = 0) => LIT[Math.min(count, LIT.length - 1)];

/** @param {{ sim: any }} ctx @param {Map<number, any>} recs of views/buildings.js: { b, own: [pool, index, …] } */
export function createWindows(ctx, recs) {
  let homes = new Map(), lived = new Set(), wait = 0, sim = null; const shown = new Map();
  return {
    shown,
    /** After the buildings are written; a pool that was filled again has forgotten it. */
    update(dt) {
      const fresh = sim !== ctx.sim;
      if (fresh || (wait -= dt) <= 0) { sim = ctx.sim; wait = LOOK; homes = atHome(sim); lived = livedIn(sim); if (fresh) shown.clear(); else for (const id of shown.keys()) if (!recs.has(id)) shown.delete(id); }
      for (const r of recs.values()) {
        if (BUILDINGS[r.b.type]?.group !== 'home') continue;
        const waits = candleGlow.value > 0 && lived.has(r.id) && ctx.align?.at(r.b.x / 1000, r.b.z / 1000) < 0.4 ? 0.85 * candleGlow.value : 0, goal = Math.max(litOf(homes.get(r.id)), waits), now = shown.get(r.id) ?? goal, next = Math.abs(goal - now) <= dt / RISE ? goal : now + Math.sign(goal - now) * dt / RISE, dark = 1 - Math.round(next * STEPS) / STEPS;
        shown.set(r.id, next);
        for (let i = 0; i < r.own.length; i += 2) { const p = r.own[i], k = r.own[i + 1]; if (p.batched && k < p.count && p.dark[k] !== dark) p.darken(k, dark); }
      }
    },
  };
}
