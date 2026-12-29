// Shaking the hand: the pointer goes quickly to and fro. Pure, in pixels and milliseconds.

/** Shortest stroke (px), longest one (ms), turns that make a shake; so four strokes, while a throw with a run-up has two */
export const SHAKE = { leg: 34, ms: 280, turns: 3 };
/** A turn goes back: at most this much sideways, as a share of the way back. Curves and circles do not count. */
const ASIDE = 0.6;

export class ShakeDetector {
  constructor(limits = SHAKE) { this.limits = limits; this.reset(); }

  reset() { this.on = false; this.turns = 0; this.far = 0; }

  /** Begin a stroke at a place. */
  from(t, x, y) { this.on = true; this.t0 = t; this.x0 = this.x1 = x; this.y0 = this.y1 = y; this.t1 = t; this.far = 0; }

  /** Next place of the pointer. @returns {boolean} true once per shake */
  add(t, x, y) {
    const { leg, ms, turns } = this.limits;
    if (!this.on) { this.from(t, x, y); return false; }
    const d = Math.hypot(x - this.x0, y - this.y0);
    if (d >= this.far) { this.far = d; this.x1 = x; this.y1 = y; this.t1 = t; }
    // too slow for a stroke: whatever began is over
    if (t - this.t0 > ms * 2 || (this.far < leg && t - this.t0 > ms)) { this.turns = 0; this.from(t, x, y); return false; }
    if (this.far < leg) return false;
    // way back from the farthest point, along and across the stroke
    const ux = (this.x1 - this.x0) / this.far, uy = (this.y1 - this.y0) / this.far, bx = this.x1 - x, by = this.y1 - y;
    const back = bx * ux + by * uy, aside = Math.abs(bx * uy - by * ux);
    if (Math.hypot(bx, by) < leg / 2) return false;
    const { x1, y1, t1 } = this, good = back > 0 && aside <= back * ASIDE && t1 - this.t0 <= ms;
    this.turns = good ? this.turns + 1 : 0;
    this.from(t1, x1, y1);
    this.far = Math.hypot(x - x1, y - y1); this.x1 = x; this.y1 = y; this.t1 = t;
    if (this.turns < turns) return false;
    this.reset();
    return true;
  }
}
