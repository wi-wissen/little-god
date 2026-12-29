// The own hand in a game played together: a command runs some turns after it was given, but the hand answers at once. What it takes
// hangs at it, what it lets go leaves it, a miracle it casts is out of the palm. When the turn has come the simulation has the last word,
// and what is shown glides to where things really are. Only pictures: nothing here ever reaches the simulation.
//
// Something thrown takes its first way at half speed, on the course it is going to have. The simulation begins later and flies at
// full speed, so both meet after twice the delay, without a jump. (Playing alone, the first tick is stretched in the same way.)

import { PHYSICS } from '../sim/data/hand.js';
import { BUILDINGS } from '../sim/data/buildings.js';
import { ROAD } from '../sim/data/nav.js';
import { lastMiracle } from '../sim/systems/miracles.js';
import { Ghost } from './tools/ghost.js';
import { angleOf } from './tools/snap.js';
import { footOf, surfaceAt } from './pick.js';

const TICKS_PER_S = 10, SLOW = 0.5;
/** How fast what is left of a difference fades (per second), and from when on it cannot be seen (m) */
const FADE = 9, NEAR = 0.03;
/** Refusals that the delay itself brings about: the hand is not empty yet, or not there yet */
const BUSY = 'err.hand.full', FAR = 'err.hand.far', HELD = 'err.hand.held';
const NONE = [];
const AXES = ['x', 'y', 'z'];

export class Ahead {
  /** @param {any} hand HandControl */
  constructor(hand) {
    this.hand = hand;
    this.engine = hand.engine;
    /** What was let go: id → { x, y, z shown (m), fly, vx, vy, vz (mm per tick), cmd, from, s: ticks of its way shown, ran: tick or −1, off: what is left of a difference, or null }
     *  @type {Map<number, any>} */
    this.things = new Map();
    /** Last command that empties the hand; last one that changes the miracle in it, and to what */
    this.letting = null;
    this.magic = { cmd: null, miracle: '' };
    /** Further things asked for: id → command; tick of the last one @type {Map<number, any>} */
    this.adds = new Map();
    this.swept = -1;
    /** Outlines of what was ordered, until it is there: [{ cmd, ghost }] */
    this.marks = [];
    this.engine.world.hand.loose = this.things;
  }

  get sim() { return this.engine.sim; }
  waits(cmd) { return this.engine.waits(cmd); }
  /** Does the hand only seem to be full? */
  get emptying() { return this.waits(this.letting); }
  /** The miracle in the hand as it will be. */
  get miracle() { return this.waits(this.magic.cmd) ? this.magic.miracle : this.hand.god?.hand.miracle ?? ''; }
  /** Further things in the hand as they will be. */
  get more() { const sure = this.emptying ? NONE : this.hand.god?.hand.more ?? NONE; return this.adds.size ? [...new Set([...sure, ...this.adds.keys()])] : sure; }

  /** Would the command be accepted when its turn comes? Error code or null. */
  judge(cmd) {
    const code = this.sim.check({ god: this.engine.god, ...cmd });
    if (code === BUSY && (this.emptying || (this.waits(this.magic.cmd) && !this.magic.miracle))) return null;
    if (code === HELD && this.things.has(cmd.target) && this.sim.get(cmd.target)?.heldBy === this.engine.god) return null;
    return code === FAR ? null : code;
  }

  /** A command of the player goes out (Engine.command). @param {any} cmd */
  noticed(cmd) {
    const { sim, engine: { god } } = this;
    if (cmd.type === 'prepare' || cmd.type === 'repeat') { if (!this.judge(cmd)) this.magic = { cmd, miracle: cmd.type === 'repeat' ? lastMiracle(sim, god) : cmd.miracle }; } else if (cmd.type === 'miracle') this.magic = { cmd, miracle: '' };
    else if (cmd.type === 'shake') { this.letting = cmd; this.magic = { cmd, miracle: '' }; } else if (cmd.type === 'release') this.letting = cmd;
    else this.outline(cmd);
  }

  // ---------- outlines of what was ordered ----------

  outline(cmd) {
    const make = OUTLINES[cmd.type];
    if (!make || !this.engine.world.scene) return;
    const ghost = new Ghost(this.engine.world, (x, z) => surfaceAt(this.sim.terrain, x, z));
    make(ghost, cmd);
    this.marks.push({ cmd, ghost });
  }

  // ---------- letting go ----------

  /** Things leave the hand. @param {{ id: number, x: number, y: number, z: number }[]} list places in metres @param {any} cmd @param {{ vx: number, vy: number, vz: number }} v mm per tick
   *  @param {boolean} [fall] shaken: they drop to the ground */
  let(list, cmd, { vx, vy, vz }, fall = false) {
    for (const { id, x, y, z } of list) this.things.set(id, { x, y, z, vx, vy, vz, cmd, from: { x, y, z }, s: 0, ran: -1, off: null, fly: fall || !!(vx || vy || vz) });
  }
  /** The simulation does not let the hand have it: it glides from there to where it is. */
  home(id, from) { const e = this.sim.get(id); if (e) this.things.set(id, { ...copy(from), vx: 0, vy: 0, vz: 0, cmd: null, from: null, s: 0, ran: this.sim.tick, off: {}, fly: false }); }

  /** Its real place in metres; right after the turn that let it go it comes from the hand, so the end of that step counts. */
  real(e, first) {
    const { world, acc } = this.engine;
    return (!first && world.interp?.pos(e.id, Math.min(1, (acc ?? 0) / 100))) || { x: e.x / 1000, y: footOf(e, this.sim.terrain), z: e.z / 1000 };
  }

  /** After every step. */
  stepped() {
    const { sim } = this, h = this.hand.god?.hand;
    for (const [id, cmd] of this.adds) if (!this.waits(cmd)) this.adds.delete(id);
    for (const [id, l] of this.things) {
      if (!sim.get(id)) this.things.delete(id);
      else if (l.ran < 0 && !this.waits(l.cmd) && h?.holds !== id && !h?.more?.includes(id)) l.ran = sim.tick;
    }
    // the grab of something already thrown was refused
    for (const e of sim.events) if (e.type === 'reject' && e.god === this.engine.god && e.cmd.type === 'grab') { const l = this.things.get(e.cmd.target); if (l && l.ran < 0 && h?.holds !== e.cmd.target) this.home(e.cmd.target, l); }
  }

  /** Every frame. @param {number} dt seconds */
  update(dt) {
    const { sim } = this, { state } = this.engine.net, ds = state.hold ? 0 : dt * TICKS_PER_S * state.speed * SLOW, fade = Math.exp(-dt * FADE);
    if (this.marks.length) this.marks = this.marks.filter((m) => { if (this.waits(m.cmd)) return true; m.ghost.dispose(); return false; });
    for (const [id, l] of this.things) {
      const e = sim.get(id);
      if (!e) { this.things.delete(id); continue; }
      const first = sim.tick === l.ran;
      if (!l.off) {
        if (l.fly) this.fly(l, ds);
        if (l.ran < 0) continue;
        const age = sim.tick - l.ran + Math.min(1, (this.engine.acc ?? 0) / 100);
        if (e.fly && l.fly && age < l.s) continue;
        const r = this.real(e, first);
        l.off = { x: l.x - r.x, y: l.y - r.y, z: l.z - r.z };
      } else if (l.off.x === undefined) { const r = this.real(e, false); l.off = { x: l.x - r.x, y: l.y - r.y, z: l.z - r.z }; }
      const r = this.real(e, first && l.from);
      let left = 0;
      for (const k of AXES) { l.off[k] *= fade; l[k] = r[k] + l.off[k]; left = Math.max(left, Math.abs(l.off[k])); }
      l.fly = !!e.fly; l.vx = e.vx ?? 0; l.vy = e.vy ?? 0; l.vz = e.vz ?? 0;
      if (left < NEAR && !first) this.things.delete(id);
    }
  }
  /** On its course (physics.js: speed and gravity per tick), until it meets the ground. */
  fly(l, ds) {
    const { from: a } = l, s = l.s + ds, x = a.x + (l.vx * s) / 1000, z = a.z + (l.vz * s) / 1000, y = a.y + (l.vy * s - (PHYSICS.gravity * s * s) / 2) / 1000, low = surfaceAt(this.sim.terrain, x, z);
    if (y < low && s > 0 && l.vy - PHYSICS.gravity * s <= 0) l.fly = false;
    l.s = s; l.x = x; l.y = Math.max(y, low); l.z = z;
  }

  dispose() { for (const m of this.marks) m.ghost.dispose(); this.marks = []; this.things.clear(); }
}

const copy = (p) => ({ x: p.x, y: p.y, z: p.z });
const line = (half) => (g, { x0, z0, x1, z1 }) => g.rect('at', { x: Math.round((x0 + x1) / 2), z: Math.round((z0 + z1) / 2), w: 2 * half, d: Math.round(Math.hypot(x1 - x0, z1 - z0)), rot: angleOf(x1 - x0, z1 - z0) }, 'ok');
/** @type {Record<string, (ghost: Ghost, cmd: any) => void>} */
const OUTLINES = {
  build: (g, { building, x, z, rot, w, d }) => { const b = BUILDINGS[building]; if (b) g.rect('at', { x, z, rot, w: w ?? b.w, d: d ?? b.d }, 'ok', true); },
  road: line(ROAD.half), wall: line(1500),
  muster: (g, { x, z }) => g.ring('at', x, z, 2500, 'ok'),
  order: (g, { x, z }) => { if (x !== undefined) g.ring('at', x, z, 1500, 'ok'); },
  creatureGo: (g, { x, z }) => g.ring('at', x, z, 1500, 'ok'),
};
