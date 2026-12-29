// The years between land 7 and Lindra: three short pictures of the same channel (docs/kampagne/heimkehr/v2/drehbuch.md, "Einstieg"). The world of Lindra stands
// still meanwhile, before its first tick, and draws them itself (render/views/story.js, lindra). Whoever touches anything goes ashore at once.

/** Seconds of one picture, and where the eye is: metres */
export const WINTER = 2.7, CHANNEL = { x: 388, z: 470, dist: 52 };

export class Winters {
  /** @param {any} engine */
  constructor(engine) { this.engine = engine; this.on = false; this.t = 0; this.shown = -1; this.sim = null; this.skip = () => this.stop(); }

  /** A game of the campaign that has not begun yet shows them, once. */
  due() { const { sim, net } = this.engine; return !net && sim !== this.sim && sim.land === 'lindra' && sim.tick === 0 && !!sim.sys.goals?.on; }

  /** Once per frame, before the simulation. @param {number} dt seconds @returns {boolean} the world waits */
  update(dt) {
    const { engine } = this;
    if (!this.on) {
      if (!this.due()) return false;
      Object.assign(this, { on: true, t: 0, shown: -1, sim: engine.sim });
      if (typeof window !== 'undefined') for (const e of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(e, this.skip, { once: true, passive: true });
    } else if (engine.sim !== this.sim) { this.stop(); return false; }
    this.t += Math.min(dt, 0.1);
    const n = Math.floor(this.t / WINTER);
    if (n > 2) { this.stop(); return false; }
    if (n !== this.shown) { this.shown = n; engine.rig.lookAt(CHANNEL.x, CHANNEL.z, { dist: CHANNEL.dist - n * 5, instant: true }); }
    engine.world.winter = { n, t: this.t - n * WINTER };
    return true;
  }
  /** Ashore: the camera where the land wants it. */
  stop() {
    if (!this.on) return;
    const { engine } = this; this.on = false; engine.world.winter = null;
    if (typeof window !== 'undefined') for (const e of ['pointerdown', 'keydown', 'wheel']) window.removeEventListener(e, this.skip);
    if (engine.sim === this.sim) engine.look();
  }
}
