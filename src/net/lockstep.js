// The turns of one player: own commands on their way out, bundles waiting to be run, and how far ahead to give commands.
// No network, no clock, no world: whoever uses it passes in what has happened (session.js).

import { COMMANDS, DELAY, RULES } from './protocol.js';

/** Characters of commands in one message; the server takes 4 kB */
const ROOM = 3000;
/** Samples of the line kept (two a second), ms before the delay may shrink by one more turn */
const SAMPLES = 24, CALM = 6000;

export class Lockstep {
  /** @param {{ delay?: number, tickMs?: number }} [o] */
  constructor({ delay = RULES.delay, tickMs = RULES.tickMs } = {}) {
    this.delay = Math.max(DELAY.least, Math.min(DELAY.most, delay));
    this.tickMs = tickMs;
    /** Ways there and back, ms, newest last */
    this.line = [];
    this.changed = 0;
    /** Own commands not yet sent */
    this.waiting = [];
    this.reset(0);
  }

  /** Begin anew after turn `tick`: nothing has been sent beyond it. `keep`: own commands stay, resume() follows. */
  reset(tick, keep = false) {
    this.tick = tick;
    this.sent = tick;
    /** Bundles by turn */
    this.bundles = new Map();
    this.last = tick;
    this.note = undefined;
    if (keep) return;
    /** Own commands on their way: [turn, cmd] */
    this.away = [];
    this.waiting = [];
  }
  /** Back in the game after bundle n: own turns begin anew with n + 1, commands that are in no bundle are given again. */
  resume(n) {
    this.sent = n;
    this.waiting.unshift(...this.away.filter(([m]) => m > n).map(([, c]) => c));
    this.away = this.away.filter(([m]) => m <= n);
  }
  /** A loaded world stands after `tick`; what has been sent stays valid. */
  jump(tick) {
    this.tick = tick;
    for (const n of this.bundles.keys()) if (n <= tick) this.bundles.delete(n);
    this.last = Math.max(this.last, tick);
    this.away = this.away.filter(([n]) => n > tick);
  }

  command(cmd) { this.waiting.push(cmd); }
  /** Is an own command still on its way? */
  waits(cmd) { return this.waiting.includes(cmd) || this.away.some(([, c]) => c === cmd); }

  /** Does it still lie here, so that it may be changed? */
  unsent(cmd) { return this.waiting.includes(cmd); }

  /** A bundle has come. @returns {boolean} false: one is missing before it */
  receive(n, c, now = 0) {
    if (n <= this.last) return true;
    if (n !== this.last + 1) return false;
    this.last = n;
    this.bundles.set(n, { c, now });
    return true;
  }
  get ready() { return this.bundles.has(this.tick + 1); }
  /** Bundles that could be run at once */
  get behind() { return this.last - this.tick; }
  /** When the bundle for the next step came. */
  get waitsSince() { return this.bundles.get(this.tick + 1)?.now ?? Infinity; }
  /** The bundle for the next step. */
  take() {
    const n = this.tick + 1, c = this.bundles.get(n)?.c;
    this.bundles.delete(n);
    this.away = this.away.filter(([m]) => m > n);
    return c;
  }
  /** The next step is done. @param {any} [note] goes along with the next message: [tick, hash] */
  ended(note) { this.tick++; if (note) this.note = note; }

  /** Own turns that are due now, each exactly once: none, one or several. @param {number} [floor] turn from which on the delay counts, if the world is behind it */
  due(floor = 0) {
    const out = [], upTo = Math.max(this.tick, floor) + this.delay;
    while (this.sent < upTo) {
      const n = ++this.sent, c = [];
      let size = 0;
      while (this.waiting.length && c.length < COMMANDS) {
        const cmd = this.waiting[0], { god: _god, ...rest } = cmd, length = JSON.stringify(rest).length;
        if (length > ROOM) { this.waiting.shift(); continue; }
        if ((size += length + 1) > ROOM) break;
        c.push(rest);
        this.away.push([n, this.waiting.shift()]);
      }
      out.push({ n, c, ...(this.note ? { h: this.note } : {}) });
      this.note = undefined;
    }
    return out;
  }

  /** How long the way to the server and back took. The single worst sample does not count: one late packet is no bad line. */
  measured(ms, now) {
    this.line.push(ms);
    if (this.line.length > SAMPLES) this.line.shift();
    this.adapt(now);
  }
  /** Turns wanted for this line. */
  get wanted() {
    if (!this.line.length) return this.delay;
    const l = [...this.line].sort((a, b) => b - a), ms = l[Math.min(1, l.length - 1)];
    return Math.max(DELAY.least, Math.min(DELAY.most, Math.ceil((ms + DELAY.spare) / this.tickMs)));
  }
  /** Longer at once, shorter by one turn now and then. */
  adapt(now) {
    const w = this.wanted;
    if (w > this.delay) { this.delay = w; this.changed = now; } else if (w === this.delay) this.changed = now; else if (now - this.changed >= CALM) { this.delay--; this.changed = now; }
  }
  pace(tickMs, now) { this.tickMs = tickMs; this.adapt(now); }
  /** Typical way there and back, ms */
  get ping() { const l = [...this.line].sort((a, b) => a - b); return Math.round(l[l.length >> 1] ?? 0); }
}
