// Whose firewood is it? The house of the stack that the hand holds or touches is marked in the world (render/views/hearths.js). Only reads the simulation.

/** After a finger has gone the mark stays for a while, so that a tap shows it (ms) */
export const STAYS_MS = 2600;

/** Household to which this stack belongs. @param {any} sim @param {any} e entity or null @returns {number} id of the house or 0 */
export function houseOf(sim, e) {
  const b = e?.kind === 'pile' && /^firewood/.test(e.named ?? '') ? sim.get(e.kept) : null;
  return b?.hearth ? b.id : 0;
}

export class Marking {
  /** @param {any} engine */
  constructor(engine) { this.engine = engine; this.house = 0; this.until = 0; }

  /** Once per frame, after the hand: writes world.marked. @param {number} [now] ms */
  update(now = performance.now()) {
    const { hud, handControl: h, world, sim } = this.engine, p = h.pointer, id = h.carry?.id ?? (p.on && h.plain && h.act !== 'land' ? h.entity?.id : 0);
    const house = id && !hud.held && !hud.paused ? houseOf(sim, sim.get(id)) : 0;
    if (house) { this.house = house; this.until = now + (p.touch ? STAYS_MS : 0); } else if (now >= this.until || hud.held) this.house = 0;
    world.marked = sim.get(this.house) ? this.house : 0;
  }
}
