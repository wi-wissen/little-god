// Positions between two steps of the simulation, in metres.

/** Kinds that only move while they are held or fly (they have a height y then). */
const FIXED = new Set(['tree', 'rock', 'pile', 'building']);

export class Interpolator {
  constructor(sim) { this.sim = sim; this.last = new Map(); this.now = new Map(); this.step(); }

  step() {
    [this.last, this.now] = [this.now, this.last];
    this.now.clear();
    for (const [kind, list] of this.sim.kinds) { const fixed = FIXED.has(kind); for (const e of list.values()) if (!fixed || e.y !== undefined) this.now.set(e.id, [e.x, this.height(e), e.z]); }
  }

  /** Entities may carry their own height y (mm above sea level); otherwise they stand on the ground. */
  height(e) { return e.y ?? this.sim.terrain.heightAt(e.x, e.z); }

  /** @returns {{ x: number, y: number, z: number }|null} */
  pos(id, alpha) {
    const b = this.now.get(id);
    if (!b) { const e = this.sim.get(id); return e ? { x: e.x / 1000, y: this.height(e) / 1000, z: e.z / 1000 } : null; }
    const a = this.last.get(id) ?? b, k = alpha / 1000, q = (1 - alpha) / 1000;
    return { x: a[0] * q + b[0] * k, y: a[1] * q + b[1] * k, z: a[2] * q + b[2] * k };
  }
}
