// After a shower the roofs near the camera drip. Only medium and high; few particles, quiet pictures get a third of them.

import { BUILDINGS } from '../../sim/data/buildings.js';
import { seeded } from '../kit/random.js';
import { reducedMotion } from '../nature/material.js';
import { dripsOf, eaveAt } from '../nature/drips.js';

/** Metres, seconds between two looks at the houses, houses that drip, tries for a drop per second and house */
const FAR = 50, EVERY = 1.5, MOST = 3, RATE = 90;

export function createDrips(ctx) {
  if (!ctx.quality.detail) return {};
  const { rnd } = seeded(771), rate = RATE * (reducedMotion() ? 0.35 : 1);
  let near = [], wait = 0, due = 0;
  return {
    /** For tests */
    get near() { return near; },
    update({ dt, sim }) {
      const w = ctx.world.weather, p = ctx.world.particles, k = w ? dripsOf(w) : 0;
      if (!p || k < 0.02) { near = []; wait = 0; return; }
      if ((wait -= dt) <= 0) {
        wait = EVERY;
        const { x, z } = ctx.camera.position;
        near = [...sim.all('building')].filter((b) => BUILDINGS[b.type]?.group === 'home').map((b) => ({ b, d: Math.hypot(b.x / 1000 - x, b.z / 1000 - z) })).filter((e) => e.d < FAR).sort((a, b) => a.d - b.d).slice(0, MOST);
      }
      due = Math.min(due + dt * rate * k * near.length, 24);
      for (; due >= 1; due--) {
        const { b } = near[Math.floor(rnd() * near.length)], e = eaveAt(b, rnd()), eye = ctx.camera.position;
        if (Math.hypot(e.x - eye.x, e.z - eye.z) > Math.hypot(b.x / 1000 - eye.x, b.z / 1000 - eye.z)) continue; // the far side is not seen
        const y = sim.terrain.heightAt(Math.round(e.x * 1000), Math.round(e.z * 1000)) / 1000, fall = e.up / 1.05;
        p.emit({ x: e.x, y: y + e.up, z: e.z, count: 1, colour: '#dfe9ec', spread: 0.02, speed: 0, up: 0, size: 0.1, grow: 1.1, life: Math.sqrt((2 * fall) / 9.8), gravity: 9.8, soft: 0.4, alpha: 0.85 });
        // It bursts on the ground
        if (rnd() < 0.4) p.emit({ x: e.x, y: y + 0.05, z: e.z, count: 2, colour: '#dfe9ec', spread: 0.05, speed: 0.5, up: 0.9, size: 0.05, grow: 0.8, life: 0.25, gravity: 9.8, soft: 0.4, alpha: 0.7 });
      }
    },
    rebuild() { near = []; wait = 0; },
  };
}
