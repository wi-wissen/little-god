// Thrown miracles: a ball on its own arc until it meets the ground, water, a wall or a foreign dome. Fire skips on like a stone.
// While in the air m = { air: 1, y, vx, vy, vz, n: touches, last }.

import { PHYSICS } from '../../data/hand.js';
import { MIRACLES as W, ORB } from '../../data/miracles.js';
import { idiv, isqrt } from '../../fixed.js';
import { edgeDist } from '../../work/shape.js';
import { onLand } from '../physics.js';
import { flames } from './effects.js';
import { domeOnWay } from './shield.js';

/** One tick of flight. @returns {boolean} true: it has come down here */
export function fly(sim, m) {
  if (++m.t > ORB.maxTicks) return true;
  const a = { x: m.x, y: m.y, z: m.z }, dy = m.vy - idiv(PHYSICS.gravity, 2), n = Math.max(1, Math.ceil(isqrt(m.vx * m.vx + dy * dy + m.vz * m.vz) / ORB.subStep));
  m.vy -= PHYSICS.gravity;
  const walls = [];
  sim.grid.scan(a.x, a.z, PHYSICS.maxSpeed + 33000, 'building', (b) => walls.push(b));
  let b = a;
  for (let k = 1; k <= n; k++) {
    const p = { x: onLand(a.x + idiv(m.vx * k, n)), y: a.y + idiv(dy * k, n), z: onLand(a.z + idiv(m.vz * k, n)) };
    const g = Math.max(0, sim.terrain.heightAt(p.x, p.z));
    if (p.y <= g) { sim.move(m, p.x, p.z); m.y = g; return !skip(sim, m); }
    const wall = walls.some((w) => p.y < sim.terrain.heightAt(w.x, w.z) + w.h && edgeDist(w, p.x, p.z) === 0);
    if (wall || domeOnWay(sim, m.god, b, p)) { sim.move(m, p.x, p.z); m.y = p.y; return true; }
    b = p;
  }
  sim.move(m, b.x, b.z); m.y = b.y;
  return false;
}

/** Fire leaves flames at every touch and jumps on. @returns {boolean} still flying */
function skip(sim, m) {
  const w = W.fire.throw;
  if (m.type !== 'fire' || sim.terrain.isWater(m.x, m.z)) return false;
  if (++m.n >= w.touches) return false;
  const vx = idiv(m.vx * w.on, 1000) + 0, vz = idiv(m.vz * w.on, 1000) + 0, up = idiv(-m.vy * w.up, 1000) + 0;
  if (up < w.least && vx * vx + vz * vz < w.least * w.least) return false;
  flames(sim, m.god, m.x, m.z, w.r);
  sim.emit('miracleHit', { id: m.id, miracle: m.type, god: m.god, x: m.x, z: m.z, y: m.y, r: w.r });
  m.vx = vx; m.vz = vz; m.vy = Math.max(up, w.least);
  return true;
}
