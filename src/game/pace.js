// Keeps the picture fluent: how long frames take is looked at in windows of time; when they are too slow the world is drawn with fewer pixels, when there is
// room for long enough with more again. Pure logic without browser (tests/game/pace.test.js); the Engine asks and World.setScale() does it.

/** Shares of the full resolution in both directions */
export const SCALES = [1, 0.85, 0.7, 0.55];
/** One window; the first seconds do not count, the land is still being finished (ms) */
export const WINDOW_MS = 1500, SETTLE_MS = 4000;
/** Median of a window (ms per frame): above SLOW (under 48 pictures a second) fewer pixels, below ROOM more; above BAD the player is asked for a simpler picture */
export const SLOW = 21, ROOM = 17.6, BAD = 36;
/** Longer gaps are no frames: another tab, a debugger, something that is loaded (ms) */
const GAP = 1500;
/** Windows in a row before something happens: too slow, room, bad */
const NEED = { slow: 2, room: 6, bad: 3 };
/** Fewer pixels must bring at least this share, or the graphics card is not what holds things up */
const WORTH = 0.93;
/** A step that turned out too much is not tried again for so long (ms) */
const REST_MS = 120_000;

export const median = (/** @type {number[]} */ list) => { const a = [...list].sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; };

export class Pace {
  /** @param {{ adapt?: boolean }} [o] adapt: false only watches (the player or the address has chosen) */
  constructor({ adapt = true } = {}) { this.adapt = adapt; this.at = 0; this.bad = false; this.reset(); }

  /** Another land: begin to watch anew, the resolution stays. */
  reset() { this.age = 0; this.list = []; this.sum = 0; this.runs = { slow: 0, room: 0, bad: 0 }; this.before = 0; this.stuck = false; this.barred = 0; this.clock = 0; }
  get scale() { return SCALES[this.at]; }

  /** @param {number} ms since the last frame @returns {boolean} has the scale changed? */
  frame(ms) {
    if (!(ms > 0) || ms > GAP) { this.list = []; this.sum = 0; return false; }
    this.age += ms; this.clock += ms;
    if (this.age < SETTLE_MS) return false;
    this.list.push(ms); this.sum += ms;
    if (this.sum < WINDOW_MS) return false;
    const m = median(this.list); this.list = []; this.sum = 0;
    return this.judge(m);
  }

  judge(m) {
    const { runs } = this, old = this.at;
    runs.slow = m > SLOW ? runs.slow + 1 : 0; runs.room = m < ROOM ? runs.room + 1 : 0; runs.bad = m > BAD ? runs.bad + 1 : 0;
    // Nothing more to gain by fewer pixels
    if (runs.bad >= NEED.bad && (!this.adapt || this.stuck || this.at === SCALES.length - 1)) this.bad = true;
    if (!this.adapt) return false;
    if (this.before) {
      const helped = m < this.before * WORTH; this.before = 0;
      if (!helped && m > SLOW) { this.at = this.back; this.stuck = true; runs.slow = 0; return this.at !== old; }
    }
    if (runs.slow >= NEED.slow && !this.stuck && this.at < SCALES.length - 1) {
      this.back = this.at; this.before = m; this.at = Math.min(SCALES.length - 1, this.at + (m > 2 * SLOW ? 2 : 1)); this.barred = this.clock + REST_MS; runs.slow = 0;
    } else if (runs.room >= NEED.room && this.at > 0 && this.clock > this.barred) { this.at--; runs.room = 0; }
    return this.at !== old;
  }
}
