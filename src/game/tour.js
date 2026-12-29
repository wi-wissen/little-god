// Journeys of the camera that the story asks for (event look). Whoever touches the camera ends them at once. Only looks, never acts.

/** Seconds a place is shown; metres per second and limits of the flight; width of the opening */
const STAY = 2.4, SPEED = 70, TIME = [1.4, 4], WIDE = 1.7, OPENING = 7;

export class Tour {
  /** @param {any} engine rig, input, handControl, hud, sim */
  constructor(engine) { this.engine = engine; this.stop(); }

  stop() { this.places = []; this.home = null; this.flight = null; this.left = 0; this.on = false; }

  /** The player has the hands full or reads a card: then a message is enough. */
  get busy() {
    const { hud, input, handControl: h } = this.engine;
    return !!(hud.tool || hud.selected || hud.menu || hud.duel || h?.carrying || h?.loaded || h?.charged || input?.main || input?.cam?.size);
  }
  /** Show places one after the other. @param {{ x: number, z: number }[]} places metres @param {boolean} [back] return to where the player was */
  show(places, back = false) {
    const { rig } = this.engine;
    if (back) this.home ??= { x: rig.x, z: rig.z, dist: rig.dist }; else this.stop();
    this.places.push(...places);
    if (!this.on) { this.on = true; this.next(); }
  }
  /** A land begins: from far away down to the town. */
  open() {
    const { rig } = this.engine, { x, z, dist } = rig;
    this.stop();
    rig.lookAt(x, z, { dist: dist * WIDE, instant: true });
    this.places = [{ x, z, dist, time: OPENING }];
    this.on = true;
    this.next();
  }
  next() {
    const { rig } = this.engine, p = this.places.shift() ?? this.home;
    if (!p) { this.stop(); return; }
    if (p === this.home) this.home = null;
    rig.lookAt(p.x, p.z, { dist: p.dist ?? Math.min(rig.dist, 90), time: p.time ?? Math.min(TIME[1], Math.max(TIME[0], Math.hypot(p.x - rig.x, p.z - rig.z) / SPEED)) });
    this.flight = rig.flight; this.left = STAY;
    this.last = !this.home && !this.places.length;
  }
  /** @param {number} dt seconds */
  update(dt) {
    if (!this.on) return;
    const { rig, input } = this.engine, own = !rig.flight || rig.flight === this.flight;
    if (!own || rig.grab || rig.wheel || rig.glide || input?.main || Object.values(rig.drive).some(Boolean)) {
      if (rig.flight && rig.flight === this.flight) rig.flight = null;
      this.stop();
      return;
    }
    if (rig.flight) return;
    if (this.last || (this.left -= dt) <= 0) this.next();
  }
}
