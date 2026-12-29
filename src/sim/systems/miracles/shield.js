// Domes: catch damage and flying things. A dome is a miracle { type: 'shield', mode: 'pour', hp } on the ground.

import { IMPACT } from '../../data/buildings.js';
import { PHYSICS } from '../../data/hand.js';
import { dist2, idiv, isqrt } from '../../fixed.js';
import { allied } from '../../relations.js';

const isDome = (m) => m.type === 'shield' && m.mode === 'pour' && !m.air && m.hp > 0;
const within = (m, x, z) => dist2(m.x, m.z, x, z) <= m.r * m.r;
function domes(sim) { const out = []; for (const m of sim.all('miracle')) if (isDome(m)) out.push(m); return out; }

/** Shelter without spending shield strength. */
export function underDome(sim, x, z) {
  for (const m of sim.all('miracle')) if (isDome(m) && within(m, x, z)) return true;
  return false;
}

/** Roots cannot reach the ground under a foreign dome. */
export function underForeignDome(sim, god, x, z) {
  return domes(sim).some((m) => m.god !== god && !allied(sim, god, m.god) && within(m, x, z));
}

function wear(sim, m, amount, x, z) {
  m.hp -= amount;
  if (m.hp <= 0) m.until = Math.min(m.until, sim.tick);
  sim.emit('shieldHit', { id: m.id, god: m.god, amount, left: m.hp, x, z });
}

/**
 * Damage that is left behind the domes over a place. Ask before every harm from outside.
 * @param {{ x: number, z: number }|null} [from] where the attack comes from: under the same dome it is not caught
 */
export function shielded(sim, x, z, amount, from = null) {
  if (amount <= 0 || !sim.count('miracle')) return amount;
  for (const m of domes(sim)) {
    if (!within(m, x, z) || (from && within(m, from.x, from.z))) continue;
    const n = Math.min(m.hp, amount);
    wear(sim, m, n, x, z);
    amount -= n;
    if (amount <= 0) return 0;
  }
  return amount;
}

/** Foreign dome that a way through the air enters, or null. a, b: { x, y, z }, y above sea level. */
export function domeOnWay(sim, god, a, b) {
  const inside = (m, p, g) => dist2(m.x, m.z, p.x, p.z) + (p.y - g) * (p.y - g) <= m.r * m.r;
  for (const m of domes(sim)) {
    if (m.god === god || allied(sim, god, m.god)) continue;
    const g = sim.terrain.heightAt(m.x, m.z);
    if (inside(m, b, g) && !inside(m, a, g)) return m;
  }
  return null;
}

/** Thrown rocks and trees bounce off foreign domes. */
export function deflect(sim) {
  if (!sim.count('miracle')) return;
  const { bodies } = sim.sys.physics;
  for (const id in bodies) {
    const e = sim.get(Number(id)), by = bodies[id].by;
    if (!e || by < 0 || bodies[id].roll) continue;
    const m = domeOnWay(sim, by, { x: e.x - e.vx, y: e.y - e.vy, z: e.z - e.vz }, e);
    if (!m) continue;
    const speed = isqrt(e.vx * e.vx + e.vy * e.vy + e.vz * e.vz), mass = e.kind === 'rock' ? idiv(PHYSICS.mass.rock * e.size, 1000) : PHYSICS.mass[e.kind] ?? 100;
    wear(sim, m, Math.min(m.hp, Math.max(1, idiv(mass * speed, IMPACT.divisor))), e.x, e.z);
    e.vx = idiv(-e.vx, 3) + 0; e.vz = idiv(-e.vz, 3) + 0; e.vy = Math.abs(idiv(e.vy, 3));
  }
}
