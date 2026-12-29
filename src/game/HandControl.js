// The hand of the player: pointer → place in the world, grab, carry, throw, scoop, pour, select.
//
// Input tells what the pointer does (point, press, begin, end, tap, abort); this class turns it into commands and writes
// engine.world.hand every frame. Besides the shared fields { x, y, z, pose, holding, visible } it sets `at` { x, y, z }, the
// place where the hand itself is drawn: x, y, z belong to the foot of the held thing, which hangs below the hand and
// for a moment flies on alone after a throw. A free hand is always on the line of sight of the pointer (handPlace.js), whatever its height;
// `mark` { x, z } is the place on the ground it means, `fit` the share of its size for which the edge of the picture leaves room.
//
// Staying still: a tree, a rock with ore or a ripe field gives its wood, ore or grain to a hand that rests on it for STAY_S without
// moving. A tree or rock is taken hold of as always and stays where it is until the pointer moves (then it is lifted and carried)
// or the time is over (then the hand lets go and scoops); a moving pointer on a field pulls the land. hand.stay (0 … 1) shows the wait.
//
// Tools (building preview, gestures, stroking the creature) get the pointer first, see setTool().

import { HAND, PHYSICS } from '../sim/data/hand.js';
import { hasAbility } from '../sim/systems/hand.js';
import { SIZE } from '../sim/terrain.js';
import { pickFloat, tapFloat } from './floats.js';
import { PARTS } from '../sim/systems/clock.js';
import { dayTick } from '../sim/clock.js';
import { DAY, rotate } from '../sim/fixed.js';
import { BUILDINGS } from '../sim/data/buildings.js';
import { WALL } from '../sim/data/influence.js';
import { BOWL, aimAt } from './aim.js';
import { Ahead } from './handAhead.js';
import { fitAt, leadOf, restAt } from './handPlace.js';
import { hint } from './hud.js';
import { timeKey } from './timeWord.js';
import { footOf, pickEntity, pickGround, sizeOf, surfaceAt } from './pick.js';
import { chosenPlatoon } from './tools/army.js';
import { ShakeDetector } from './shake.js';
import { isShared } from '../sim/systems/seats.js';

/** Time looked back at for a throw (ms) */
export const THROW_MS = 100;
/** Fastest throw in m/s */
const TOP = PHYSICS.maxSpeed / 100;
/** Slower than this is putting down: in m/s, and in pixels per second */
const SLOW = HAND.gentle.speed / 100, SLOW_PX = 130;
/** Radius around the pointer that still counts, in px */
const REACH = { mouse: 5, touch: 24 };
/** Seconds the hand needs to put a thing down */
const LOWER_S = 0.16;
/** Seconds a pressed hand must rest until its miracle pours */
const POUR_REST_S = 0.35;
/** Seconds a hand must stay still on a tree, rock or field to scoop from it, and the way (px) that still counts as still */
export const STAY_S = 1;
const STAY_PX = { mouse: 5, touch: 9 };
/** Way (px) of the pointer from which on a thing just lifted can be given into the bowl under it */
const LIFTED_PX = { mouse: 12, touch: 24 };
const STILL = { vx: 0, vy: 0, vz: 0 };
const ONLY_BUILDINGS = ['building'];
/** Several held things kept still this long (s) are all set down, and when the ring begins to show it */
const SET_S = 1.2, SET_SHOW_S = 0.4;
/** Sweeping collects things this close to the hand (m) */
const SWEEP = 3;
/** Distance of further held things from the first one, in radii of the thing */
const RING = { person: 1.4, tree: 0.75, rock: 1.6 };

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const whole = (m) => Math.round(m * 1000);
const inLand = (m) => clamp(whole(m), 0, SIZE - 1);
const copy = (p) => ({ x: p.x, y: p.y, z: p.z });

/**
 * Throw from the way of the pointer over the last moment.
 * @param {{ t: number, nx: number, ny: number }[]} samples oldest first @param {number} now ms
 * @param {(nx: number, ny: number) => { x: number, z: number }} toWorld both ends are projected with the same camera, so that
 *   a moving camera does not throw
 * @param {{ w: number, h: number }} view size of the picture in px
 * @returns {{ vx: number, vy: number, vz: number }} m/s; all 0: put down
 */
export function throwFrom(samples, now, toWorld, view) {
  const still = { vx: 0, vy: 0, vz: 0 }, last = samples.at(-1);
  if (!last || samples.length < 2) return still;
  // the place where the pointer was THROW_MS ago
  let first = samples[0];
  for (const s of samples) { if (s.t <= now - THROW_MS) first = s; else break; }
  const ms = Math.max(30, Math.min(THROW_MS, now - first.t));
  const px = (Math.hypot(((last.nx - first.nx) * view.w) / 2, ((last.ny - first.ny) * view.h) / 2) * 1000) / ms;
  const a = toWorld(first.nx, first.ny), b = toWorld(last.nx, last.ny);
  const x = ((b.x - a.x) * 1000) / ms, z = ((b.z - a.z) * 1000) / ms, v = Math.hypot(x, z);
  if (v < SLOW || px < SLOW_PX) return still;
  // direct while slow, bending softly towards the fastest throw; quick flicks also go upwards
  const flat = v / Math.sqrt(1 + (v / TOP) ** 2), up = 0.45 * flat * clamp((flat - 4) / 14, 0, 1);
  const k = Math.min(1, TOP / Math.hypot(flat, up));
  return { vx: (x / v) * flat * k, vy: up * k, vz: (z / v) * flat * k };
}

export class HandControl {
  /** @param {import('./Engine.js').Engine} engine uses engine.command, engine.sim, engine.world.hand, engine.rig */
  constructor(engine) {
    this.engine = engine;
    this.pointer = { nx: 0, ny: 0, touch: false, on: false, down: false, idle: 0 };
    this.samples = [];
    /** What lies under the pointer, renewed every frame and with every event */
    this.ground = null; this.entity = null;
    /** Id of the thing the press began on (it may walk away meanwhile) */
    this.target = 0;
    /** What the pressed pointer does: '' | 'tool' | 'carry' | 'scoop' | 'pour' | 'land' | 'miracle' (ready to throw) | 'cast' (it runs, the hand leads it) |
     *  'float' (on a floating thing) | 'pull' (an outline was pulled out of the wish or a building) | 'sky' (it turns the day) */
    this.act = '';
    /** Held thing. asked: grab sent, not confirmed; held; lower: on the way to the ground. stay: seconds it has been held still where it stands (see above), else null;
     *  lifted: pointer place where it was taken, until it has moved away from there */
    this.carry = null;
    /** Released thing until the simulation shows it: moves from … to */
    this.loose = null;
    /** Where the held thing hangs and who gets it when it is set down now (aim.js); null: it stays put, would be thrown, or there is only sky */
    this.aimed = null;
    /** Further held things: id → { x, y, z shown, k: place around the first one, off: what is left of the way there, from, to: just let go } */
    this.bundle = new Map();
    /** Thing asked for to join them, until the next step; grip: of the first one; shift: the key is down */
    this.adding = 0; this.grip = 0; this.shift = false;
    /** Pointer place at which several held things rest, and for how long; told: they may not be set down here */
    this.calm = { nx: 0, ny: 0, s: 0, told: false };
    /** Sky in the hand: { way: ±1 or 0, sent: parts of the day turned so far, cmd: last command, ahead: parts it turns, word } */
    this.sky = null;
    /** Building that was copied by pulling, until the press ends; ends of the wall that is pulled on */
    this.copied = this.ends = null;
    this.pour = null;
    this.scoop = 0;
    /** Seconds the hand has rested with a miracle; cast: the command is on its way */
    this.rest = 0; this.cast = false;
    this.tool = null;
    /** Floating thing under the pointer, and the one the press began on (floats.js) */
    this.float = this.pressed = null;
    this.shaker = new ShakeDetector();
    /** The command is on its way: what the hand holds falls out of it */
    this.shaken = false;
    /** Where the press began; share of the wait on a field, written by Input */
    this.start = null; this.staying = 0;
    /** Where the hand is drawn, and what is left of the last jump (fades away; of a free hand only its height) */
    this.at = { x: 256, y: 0, z: 256 };
    this.off = { x: 0, y: 0, z: 0 };
    /** Over what it is: a change lets it glide. @type {number|string} */
    this.source = 0;
    /** Line of sight of the pointer; the pointer of a held thing is outside, the thing waits at the edge */
    this.ray = null; this.out = false;
    this.sent = null;
    /** Only when playing together: what the hand shows before its commands have run */
    this.ahead = engine.net ? new Ahead(this) : null;
    engine.world.hand.at = this.at;
    engine.world.hand.more = this.bundle;
  }

  get god() { return this.engine.sim.gods[this.engine.god]; }
  get view() { const c = this.engine.canvas; return { w: Math.max(1, c?.clientWidth || 1), h: Math.max(1, c?.clientHeight || 1) }; }
  /** The hand holds a thing (also right after the grab, before the simulation has confirmed it). */
  get carrying() { return !!this.carry; }
  /** The hand contains a resource. */
  get loaded() { return !(this.ahead && this.shaken) && this.god?.hand.amount > 0; }

  /** Further held things: ids */
  get more() { return this.ahead ? this.ahead.more : this.god?.hand.more ?? NONE; }
  /** Something of its own is on its way here, or a step has not run yet. */
  get joining() { return this.ahead ? this.ahead.adds.size > 0 : !!this.adding; }

  /** Things swept over join what the hand holds: switched on in the UI, or while Shift is down. */
  get several() { return (this.shift || !!this.engine.hud?.several) && hasAbility(this.engine.sim, this.engine.god, HAND.several.item); }

  /** Key of the miracle in the hand or ''. */
  get charged() { return this.ahead ? this.ahead.miracle : this.cast ? '' : this.god?.hand.miracle ?? ''; }

  // ---------- tools ----------

  /**
   * Give the pointer to a tool first, or null for the plain hand.
   * @param {null|{ pose?: string,
   *   down?: (ground: any, entity: any, ev: any) => boolean|void, move?: (ground: any, entity: any, ev: any, pressed: boolean) => void,
   *   up?: (ground: any, entity: any, ev: any) => void, cancel?: () => void }} tool
   *   ground: { x, y, z } in metres or null; entity: of the simulation or null; ev: the pointer event, or null when only the
   *   camera moved. down returns true if it takes the press: then move and up follow, or cancel if it is broken off (second
   *   finger, Escape, other tool). move also comes without a press.
   */
  setTool(tool) {
    if (this.act === 'tool') this.abort();
    this.tool = tool;
  }

  // ---------- pointer (called by Input) ----------

  /** The pointer is there. @param {number} nx @param {number} ny −1 … 1 @param {{ touch?: boolean, t?: number, ev?: any }} [o] */
  point(nx, ny, { touch = false, t = 0, ev = null } = {}) {
    Object.assign(this.pointer, { nx, ny, touch, on: true, idle: 0 });
    if (ev) this.shift = !!ev.shiftKey;
    this.samples.push({ t, nx, ny });
    while (this.samples.length > 2 && this.samples[1].t < t - 2 * THROW_MS) this.samples.shift();
    this.look(t);
    this.feel(t);
    if (this.act === 'sky') this.turnSky();
    if (this.ends && this.act === 'tool') this.chooseEnd();
    this.tool?.move?.(this.ground, this.entity?.entity ?? null, ev, this.act === 'tool');
  }

  /** The mouse has left the picture. */
  leave() { if (!this.pointer.down) this.pointer.on = false; }

  /** @param {number} [now] ms, clock of the pointer events */
  look(now = (this.samples.at(-1)?.t ?? 0) + this.pointer.idle * 1000) {
    const { rig, sim } = this.engine, p = this.pointer, lead = this.carry ? leadOf(p) : p, ray = this.ray = rig.ray(lead.nx, lead.ny);
    this.out = !!lead.out;
    this.ground = pickGround(ray, sim.terrain);
    this.entity = pickEntity(ray, sim, { ground: this.ground, slack: rig.pixel(this.view.h) * REACH[p.touch ? 'touch' : 'mouse'], kinds: this.carry ? ONLY_BUILDINGS : null, skip: this.god?.hand.holds, open: this.plain && !chosenPlatoon(this.engine) });
    this.float = this.act !== 'land' && this.plain ? pickFloat(ray, this.engine.world, { pixel: rig.pixel(this.view.h), touch: p.touch, end: this.ground?.s, entity: this.entity }) : null;
    if (this.carry?.phase !== 'lower') this.aim(ray, now);
  }

  /** Whom would the held thing be given to? Nobody while the pointer swings: letting go would throw it. */
  aim(ray, now) {
    const { engine: { sim, god, rig }, carry, pointer: p } = this, thing = carry && carry.stay === null && sim.get(carry.id), v = thing && this.flick(now);
    this.aimed = !thing || v.vx || v.vy || v.vz ? null : aimAt(ray, sim, god, thing, { ground: this.ground, wall: this.entity, slack: rig.pixel(this.view.h) * REACH[p.touch ? 'touch' : 'mouse'], clear: (s) => clearOf(s, p.touch), lifted: !!carry.lifted });
  }

  /** Nothing in the hand and no tool that needs the pointer: floating things can be touched. */
  get plain() { return !this.carry && !this.charged && !this.loaded && (!this.tool || this.tool.ambient); }

  /** Shaken, or moved away from where it stayed still? @param {number} t ms */
  feel(t) {
    const { w, h } = this.view, p = this.pointer, { carry } = this, l = carry?.lifted;
    if (l && Math.hypot(((p.nx - l.nx) * w) / 2, ((p.ny - l.ny) * h) / 2) > LIFTED_PX[p.touch ? 'touch' : 'mouse']) carry.lifted = null;
    if (carry && carry.stay !== null && this.start && Math.hypot(((p.nx - this.start.nx) * w) / 2, ((p.ny - this.start.ny) * h) / 2) > STAY_PX[p.touch ? 'touch' : 'mouse']) { carry.stay = null; this.settleFrom(copy(this.at)); }
    const holds = (carry && carry.phase !== 'lower') || this.act === 'scoop' || (this.loaded && !this.pour);
    if (!holds || this.shaken) this.shaker.reset(); else if (this.shaker.add(t, (p.nx * w) / 2, (-p.ny * h) / 2)) this.shake();
  }

  /** Let go of everything where the hand is. */
  shake() {
    const code = this.engine.sim.check({ type: 'shake', god: this.engine.god });
    // the grab may still be on its way: then the simulation decides
    if (code && (code === 'err.unknown' || this.carry?.phase !== 'asked')) return;
    this.report();
    const cmd = this.engine.command('shake');
    this.shaken = true;
    if (this.carry) this.carry.stay = null;
    this.scoop = 0;
    if (this.ahead) this.part(cmd, { vx: 0, vy: 0, vz: 0 }, this.foot(), true);
  }

  /** Could the thing under the pointer be lifted? */
  liftable(e = this.entity?.entity) { return !!e && !e.vines && HAND.grabs.includes(e.kind) && (e.heldBy === undefined || !!this.ahead?.things.has(e.id)) && !this.loaded; }

  /**
   * The primary pointer goes down (after point()). What does it mean?
   * @returns {'tool'|'carry'|'pour'|'thing'|'float'|'sky'|'land'} tool and carry (also of a miracle) have begun; pour, thing, float and sky wait for begin() or tap()
   */
  press(ev) {
    this.pointer.down = true;
    this.samples = this.samples.slice(-1);
    this.target = this.entity?.id ?? 0;
    this.start = { nx: this.pointer.nx, ny: this.pointer.ny };
    this.pressed = this.sky = this.copied = this.ends = null;
    this.calm.s = 0;
    if (this.carry) {
      // a thing the simulation did not let go: the next press takes it along again
      if (this.carry.phase === 'lower') this.carry.phase = 'held';
      this.act = 'carry';
      return 'carry';
    }
    if (this.charged && (!this.tool || this.tool.ambient)) { this.act = 'miracle'; this.rest = 0; return 'carry'; }
    if (this.float) { this.pressed = this.float; this.act = 'float'; return 'float'; }
    if (this.tool?.down?.(this.ground, this.entity?.entity ?? null, ev)) { this.act = 'tool'; return 'tool'; }
    if (this.loaded) return this.scoopable() || !this.ground ? 'thing' : 'pour';
    if (!this.ground && !this.entity && this.engine.sim.handler('dayTime') && !isShared(this.engine.sim)) { this.sky = { way: 0, sent: 0, cmd: null, ahead: 0, word: '' }; return 'sky'; }
    return this.liftable() || this.bears() ? 'thing' : 'land';
  }

  /** Could the hand take a resource from there? */
  scoopable(e = this.entity?.entity) {
    const h = this.god.hand;
    // with something of the same kind in the hand there is nothing to grab, so a tree or field gives more at once
    // a pile of the story is carried as a whole: a load could be laid down in the own land only
    return e?.kind === 'pile' && !e.named ? !h.amount || (h.res === e.res && h.amount < HAND.maxLoad) : h.amount > 0 && this.bears(e);
  }

  /** Is this a tree, rock, mine or field that would give something to a hand that stays on it? The simulation knows. */
  bears(e = this.entity?.entity) {
    if (!e || !(e.kind === 'tree' || (e.kind === 'rock' && e.ore > 0) || (e.type === 'field' && e.crop > 0 && !e.site) || e.kind === 'mine')) return false;
    const code = this.engine.sim.check({ type: 'scoop', god: this.engine.god, target: e.id, on: 1 });
    // the hand is on its way there
    return !code || code === 'err.hand.far';
  }

  startScoop(e) {
    this.report();
    this.scoop = e.id;
    this.scooping = this.engine.command('scoop', { target: e.id, on: 1 });
    this.act = 'scoop';
  }

  /**
   * The press lasts ('hold'), lasts for STAY_S on a field ('stay') or moves ('drag'): begin to act.
   * @returns {boolean|'stay'} false: nothing to do here, let the land follow; 'stay': wait on, then begin('stay')
   */
  begin(how) {
    if (this.pressed) return this.pull();
    if (this.sky) { this.act = 'sky'; return true; }
    const e = this.engine.sim.get(this.target);
    if (how === 'stay') { if (!e) return false; this.startScoop(e); return true; }
    if (how === 'hold' && this.scoopable(e)) { this.startScoop(e); return true; }
    if (this.loaded) {
      this.report();
      if (this.pour) this.pour.end = false; else { this.pour = { ticks: 0, end: false, cmd: null }; this.pour.cmd = this.engine.command('pour', { on: 1 }); }
      this.act = 'pour';
      return true;
    }
    const bears = how === 'hold' && this.bears(e ?? null);
    if (!this.liftable(e ?? null)) return bears && 'stay';
    const grab = { type: 'grab', god: this.engine.god, target: e.id }, refused = this.ahead ? this.ahead.judge(grab) : this.engine.sim.check(grab);
    // dragging across things that cannot be lifted here (foreign land) moves the land; holding asks and shows the reason
    if (refused && how === 'drag') return false;
    this.report();
    const cmd = this.engine.command('grab', { target: e.id });
    if (refused) { this.act = ''; return true; }
    this.loose = null;
    const shown = this.ahead?.things.get(e.id), stand = shown ? copy(shown) : this.real(e);
    this.ahead?.things.delete(e.id);
    this.carry = { id: e.id, phase: 'asked', cmd, grip: gripOf(e), t: 0, base: null, stay: bears ? 0 : null, stand, lifted: { nx: this.pointer.nx, ny: this.pointer.ny } };
    this.act = 'carry';
    // the hand takes hold where the thing stands and lifts it from there
    const from = { x: stand.x, y: stand.y + this.carry.grip, z: stand.z };
    this.aimed = null;
    this.source = `${e.id} 0`;
    this.settleFrom(from);
    this.write();
    return true;
  }

  /** The press on a floating thing moves: the wish is pulled out as an outline. */
  pull() {
    const { kind, type } = this.pressed, { tools } = this.engine;
    this.pressed = null;
    if (kind !== 'wish' || !tools) return false;
    tools.place(type);
    tools.tool.pulled = true;
    this.act = 'pull';
    return true;
  }

  // ---------- the sky and the time of day ----------

  /** Sideways through the whole picture is a day. The first direction counts as forward; the clock never goes back, so neither does the sky. */
  turnSky() {
    const { sky } = this, { sim } = this.engine, dx = (this.pointer.nx - this.start.nx) / 2;
    if (!sky.way) sky.way = Math.sign(dx);
    const n = Math.floor(dx * sky.way * PARTS);
    if (n <= sky.sent) return;
    const now = Math.floor((dayTick(sim) * PARTS) / DAY), waits = this.ahead ? this.engine.unsent(sky.cmd) : sim.queue.includes(sky.cmd), done = waits ? sky.ahead : 0;
    // one command turns less than a whole day; it is made longer as long as it waits for the next step
    const ahead = Math.min(PARTS - 1, done + n - sky.sent);
    sky.sent += ahead - done;
    if (waits) sky.cmd.to = (sky.cmd.to + ahead - done) % PARTS; else { const cmd = this.engine.command('dayTime', { to: (now + ahead) % PARTS }); sky.cmd = this.ahead ? cmd : sim.queue.at(-1); }
    sky.ahead = ahead;
    const word = timeKey(sky.cmd.to / PARTS);
    if (word !== sky.word) { sky.word = word; hint(this.engine, word); }
  }

  // ---------- another building of the same kind ----------

  /** Can the pressed building be pulled out as an outline of another one? */
  copies() {
    const { sim, god, tools } = this.engine, b = sim.get(this.target), def = b?.kind === 'building' && BUILDINGS[b.type];
    return !!def && !!tools && this.plain && def.buildable !== 0 && sim.get(b.town)?.god === god && (!def.tribute || this.god.unlocked.includes(b.type));
  }
  /** A wall that is pulled on begins at the end that lies closer to the pointer. */
  chooseEnd() {
    const { ground: g, ends: [a, b] } = this, far = (p) => Math.hypot(p.x - g.x * 1000, p.z - g.z * 1000);
    if (g) this.tool.from = far(a) <= far(b) ? a : b;
  }
  copyReady() { hint(this.engine, BUILDINGS[this.engine.sim.get(this.target)?.type]?.line ? 'ui.copy.wall' : 'ui.copy'); }
  /** @returns {'tool'|'pull'} a wall is drawn on from one of its ends, everything else hangs under the pointer */
  copy() {
    const { sim, tools } = this.engine, b = sim.get(this.target), g = this.ground;
    this.act = 'pull';
    if (!b) return 'pull';
    tools.place(b.type);
    const { tool } = tools;
    if (!BUILDINGS[b.type].line) { tool.at.rot = b.rot; tool.pulled = true; this.copied = { x: b.x, z: b.z, r: Math.max(b.w, b.d) / 2 }; return 'pull'; }
    this.ends = [-1, 1].map((s) => { const o = rotate(Math.round((s * (b.w - WALL.lap)) / 2), 0, b.rot); return { x: b.x + o.x, z: b.z + o.z }; });
    tool.down({ x: this.ends[0].x / 1000, z: this.ends[0].z / 1000 });
    this.act = 'tool';
    return 'tool';
  }

  /** The thing was held still long enough: it stays where it stands, and the hand takes from it. */
  giveBack() {
    const { stand, id } = this.carry, x = inLand(stand.x), z = inLand(stand.z);
    const cmd = this.engine.command('release', { x, y: this.engine.sim.terrain.heightAt(x, z), z, vx: 0, vy: 0, vz: 0 });
    if (this.ahead) this.part(cmd, STILL, stand); else this.loose = { id, from: copy(stand), to: copy(stand), ran: false, start: this.alpha };
    this.carry = null;
    this.settleFrom(copy(this.at));
    this.startScoop({ id });
  }

  /** The press ends. @param {any} ev @param {number} [t] ms */
  end(ev, t = 0) {
    const { act } = this;
    this.act = '';
    this.pointer.down = false;
    this.pointer.idle = 0;
    if (act === 'tool') this.tool?.up?.(this.ground, this.entity?.entity ?? null, ev);
    else if (act === 'pull') {
      const doc = globalThis.document, { copied: c, engine: { tools } } = this;
      this.copied = null;
      // hardly moved away from the building: a slip of the hand
      if (c && tools.tool && Math.hypot(tools.tool.at.x - c.x, tools.tool.at.z - c.z) < c.r) { tools.stop(); return; }
      this.engine.tools.drop(ev, !doc?.elementFromPoint || doc.elementFromPoint(ev.clientX, ev.clientY) === this.engine.canvas);
    } else if (act === 'miracle') this.castMiracle(this.flick(t));
    else if (act === 'scoop') this.stopScoop();
    else if (act === 'pour') { if (this.pour) this.pour.end = true; } else if (act === 'carry' && this.carry && !this.shaken) this.letGo(t);
  }

  /** A short press that did not move: pour a little, or select. @returns {boolean} true if it was a selection */
  tap(ev, t) {
    if (this.pressed) {
      const f = this.pressed;
      this.pressed = null; this.pointer.down = false; this.pointer.idle = 0;
      tapFloat(this.engine, f, this.pointer.touch);
      return false;
    }
    const e = this.engine.sim.get(this.target);
    if (this.loaded && this.ground && !this.scoopable(e ?? null)) { this.begin('drag'); this.end(ev, t); return false; }
    this.pointer.down = false;
    this.pointer.idle = 0;
    if (e?.vines && !this.loaded && !this.engine.sim.check({ type: 'cutVines', target: e.id, god: this.engine.god })) {
      this.engine.command('cutVines', { target: e.id });
      return false;
    }
    this.engine.select(e?.id ?? 0);
    return true;
  }

  /** The press was broken off (second finger, lost pointer). A held thing is put down. */
  abort() {
    const { act } = this;
    this.act = '';
    this.pointer.down = false;
    this.pressed = null;
    if (act === 'tool') this.tool?.cancel?.();
    else if (act === 'pull') { const { tools } = this.engine; if (this.pointer.touch && tools.tool) tools.tool.pulled = false; else tools.stop(); }
    else if (act === 'scoop') this.stopScoop();
    else if (act === 'pour') { if (this.pour) this.pour.end = true; } else if (act === 'carry' && this.carry && !this.shaken) this.lower();
  }

  /** Several things held still long enough are all set down here. @param {number} dt seconds */
  settleAll(dt) {
    const { calm, carry, pointer: p, engine } = this, { w, h } = this.view, { x: dx = 0, z: dz = 0 } = engine.rig.drive;
    if (this.act !== 'carry' || !p.down || carry?.phase !== 'held' || !this.more.length || this.joining || this.shaken || dx || dz || Math.hypot(((p.nx - calm.nx) * w) / 2, ((p.ny - calm.ny) * h) / 2) > STAY_PX[p.touch ? 'touch' : 'mouse']) { Object.assign(calm, { nx: p.nx, ny: p.ny, s: 0, told: false }); return; }
    if (calm.told || (calm.s += dt) < SET_S) return;
    const { sim, god } = engine, x = inLand(this.at.x), z = inLand(this.at.z), code = sim.check({ type: 'release', god, x, y: sim.terrain.heightAt(x, z), z, vx: 0, vy: 0, vz: 0 });
    if (code) { calm.told = true; hint(engine, code); return; }
    this.act = '';
    this.lower();
  }
  /** Share of that wait, for the ring. */
  get settling() { const { s, told } = this.calm; return told ? 0 : clamp((s - SET_SHOW_S) / (SET_S - SET_SHOW_S), 0, 1); }

  /** While the hand carries something, take along the closest thing of the same kind. One per step. */
  sweep() {
    const { sim, god } = this.engine, { carry } = this, held = sim.get(carry?.id);
    if (this.ahead ? this.ahead.swept === sim.tick || this.more.length + 1 >= HAND.several.max[held?.kind] : this.adding) return;
    if (carry?.phase !== 'held' || carry.stay !== null || !this.several || !HAND.several.max[held?.kind]) return;
    const x = inLand(this.at.x), z = inLand(this.at.z), e = sim.nearest(x, z, SWEEP * 1000, held.kind, (o) => o.heldBy === undefined && !o.fly && !o.named && !o.door && o.act !== 'down' && !this.asked(o.id) && !(this.ahead ?? sim)[this.ahead ? 'judge' : 'check']({ type: 'grab', god, target: o.id, add: 1 }));
    if (!e) return;
    this.report();
    const cmd = this.engine.command('grab', { target: e.id, add: 1 });
    if (this.ahead) { this.ahead.adds.set(e.id, cmd); this.ahead.swept = sim.tick; } else this.adding = e.id;
    this.bundle.set(e.id, { ...this.real(e), k: 0, off: null, from: null, to: null });
  }

  asked(id) { return !!this.ahead?.adds.has(id); }

  /** Further held things hang around the first one; what was let go glides to its first place in the air or on the ground. */
  hang(dt) {
    const { hand } = this.engine.world, { sim } = this.engine, ids = this.more, fade = Math.exp(-dt * 9);
    if (this.carry) this.grip = this.carry.grip;
    ids.forEach((id, i) => {
      const e = sim.get(id);
      if (!e) return;
      const { r } = sizeOf(e), a = 0.6 + i * 2.4, way = r * (RING[e.kind] ?? 1.5) * (i < 3 ? 1 : 1.25);
      const g = { x: hand.x + Math.sin(a) * way, y: hand.y + this.grip - gripOf(e) - 0.12 * i, z: hand.z + Math.cos(a) * way };
      let b = this.bundle.get(id);
      // e.g. after loading
      if (!b) this.bundle.set(id, b = { ...g, k: i, off: null, from: null, to: null });
      if (!b.off || b.k !== i) { b.k = i; b.off = { x: b.x - g.x, y: b.y - g.y, z: b.z - g.z }; }
      for (const k of ['x', 'y', 'z']) { b.off[k] *= fade; b[k] = g[k] + b.off[k]; }
    });
    for (const b of this.bundle.values()) if (b.to) for (const k of ['x', 'y', 'z']) b[k] = b.from[k] + (b.to[k] - b.from[k]) * this.alpha;
  }
  /** After a step: which of them does the simulation still hold? */
  sort() {
    const ids = this.god?.hand.more ?? NONE;
    this.adding = 0;
    for (const [id, b] of this.bundle) {
      const e = this.engine.sim.get(id);
      if (ids.includes(id)) b.to = null; else if (!e || !b.off || b.to || this.carry?.id === id || this.god?.hand.holds === id) this.bundle.delete(id); else Object.assign(b, { from: copy(b), to: this.real(e) });
    }
  }

  stopScoop() { if (this.scoop) this.engine.command('scoop', { target: this.scoop, on: 0 }); this.scoop = 0; }

  // ---------- letting go ----------

  /** Speed at which something let go now would fly. @param {number} t ms */
  flick(t) {
    const { rig } = this.engine, h = this.ground?.y ?? 0, s = this.ground?.s ?? rig.dist, range = Math.max(s * 1.5, rig.dist * 2);
    return throwFrom(this.samples, t, (nx, ny) => rig.onPlane(nx, ny, h, range), this.view);
  }

  /** Let the miracle loose: a flick throws it, otherwise it pours down here. */
  castMiracle({ vx, vy, vz }) {
    const { sim } = this.engine, { spot } = this, x = inLand(spot.x), z = inLand(spot.z);
    if (!this.ground) return;
    this.report();
    this.engine.command('miracle', { x, y: Math.max(whole(this.at.y), sim.terrain.heightAt(x, z)), z, vx: Math.round(vx * 100), vy: Math.round(vy * 100), vz: Math.round(vz * 100), mode: vx || vy || vz ? 'throw' : 'pour' });
    this.cast = !this.ahead;
  }

  letGo(t) {
    const v = this.flick(t);
    if (v.vx || v.vy || v.vz) this.release(v); else { this.look(t); this.lower(); }
  }

  /** On the way to the ground (or into the bowl), to the place it was aimed at even if it was still gliding there. */
  lower() {
    this.place();
    const g = this.goal() ?? this.at, from = this.foot(), { altar } = this.aimed ?? NOWHERE;
    Object.assign(this.carry, { phase: 'lower', t: 0, base: { x: g.x, y: surfaceAt(this.engine.sim.terrain, g.x, g.z) + (altar ? BOWL.rim : 0), z: g.z, from } });
  }

  foot() { return { x: this.at.x, y: this.at.y - this.carry.grip, z: this.at.z }; }

  /** @param {{ vx: number, vy: number, vz: number }} v m/s @param {any} [p] place of the foot @param {number} [up] height at which it is shown there, if not the same (a bowl) */
  release(v, p = this.foot(), up = p.y) {
    const { sim } = this.engine, x = inLand(p.x), z = inLand(p.z), y = Math.max(whole(p.y), sim.terrain.heightAt(x, z));
    if (this.ahead && this.refusesHere(x, y, z, v)) return;
    const cmd = { x, y, z, vx: Math.round(v.vx * 100), vy: Math.round(v.vy * 100), vz: Math.round(v.vz * 100) };
    const sent = this.engine.command('release', cmd);
    if (this.ahead) this.part(sent, cmd, { x: x / 1000, y: Math.max(up, y / 1000), z: z / 1000 }); else this.loose = { id: this.carry.id, from: { x: x / 1000, y: Math.max(up, y / 1000), z: z / 1000 }, to: { x: (x + cmd.vx) / 1000, y: Math.max(up, y / 1000) + cmd.vy / 1000, z: (z + cmd.vz) / 1000 }, ran: false, start: this.alpha };
    this.carry = null;
    this.settleFrom(copy(this.at));
  }

  /** Playing together: everything in the hand parts from it now, the simulation follows. @param {any} cmd @param {any} v mm per tick @param {any} p place of the first thing (m) */
  part(cmd, v, p, fall = false) {
    const { carry, ahead } = this;
    if (!carry) return;
    ahead.let([{ id: carry.id, ...p }, ...[...this.bundle].map(([id, b]) => ({ id, x: b.x, y: fall || v.vx || v.vy || v.vz ? b.y : p.y, z: b.z }))], cmd, v, fall);
    this.bundle.clear(); ahead.adds.clear();
    this.carry = null;
    if (this.act === 'carry') this.act = '';
    this.settleFrom(copy(this.at));
  }
  /** Is it known already that it may not be set down here? Then it stays in the hand, without waiting for the turn. */
  refusesHere(x, y, z, v) {
    const { carry, engine } = this, still = !v.vx && !v.vy && !v.vz;
    if (!still || carry.phase === 'asked' || this.ahead.waits(carry.cmd) || engine.sim.check({ type: 'release', god: engine.god, x, y, z, vx: 0, vy: 0, vz: 0 }) !== 'err.influence') return false;
    hint(engine, 'err.influence');
    Object.assign(carry, { phase: 'held', t: 0, base: null });
    this.settleFrom(copy(this.at));
    return true;
  }

  /** Share of the next step that has passed. */
  get alpha() { return clamp((this.engine.acc ?? 0) / 100, 0, 1); }

  /** Where the released thing is shown. Its first tick is stretched until two real positions are known. */
  looseAt() {
    const { from: a, to: b, ran, start } = this.loose, k = ran ? this.alpha : Math.max(0, this.alpha - start) / 2;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
  }

  /** The simulation does not let the hand hold it (any more): slide back to its real place. */
  drop() {
    if (this.ahead) this.ahead.home(this.carry.id, this.foot());
    const e = this.engine.sim.get(this.carry.id), from = this.foot();
    this.loose = e && !this.ahead ? { id: e.id, from, to: this.real(e), ran: true, start: 0 } : null;
    this.carry = null;
    if (this.act === 'carry') this.act = '';
    this.settleFrom(copy(this.at));
  }

  real(e) { return { x: e.x / 1000, y: footOf(e, this.engine.sim.terrain), z: e.z / 1000 }; }

  // ---------- every step ----------

  /** Once after each step of the simulation (notices rejected commands, takes over what the simulation says). */
  stepped() {
    if (this.ahead) { this.steppedAhead(); return; }
    const { sim } = this.engine, holds = this.god?.hand.holds ?? 0;
    this.sent = null; this.cast = this.shaken = false;
    this.sort();
    for (const e of sim.events) {
      if (e.type !== 'reject' || e.god !== this.engine.god) continue;
      if (e.cmd.type === 'scoop' && e.cmd.on) this.scoop = 0;
      if (e.cmd.type === 'pour' && e.cmd.on) this.pour = null;
    }
    const { loose, carry, pour } = this;
    if (loose) {
      const e = sim.get(loose.id);
      if (!e || loose.ran) this.loose = null;
      else if (holds !== loose.id) Object.assign(loose, { from: { ...this.loosePlace() }, to: this.real(e), ran: true });
      else { this.loose = null; this.resume(e); } // may not be put down here: it stays in the hand
    }
    if (carry) {
      if (holds === carry.id && sim.get(carry.id)) { if (carry.phase === 'asked') carry.phase = 'held'; } else if (holds && !sim.get(carry.id) && sim.get(holds)) this.resume(sim.get(holds)); else this.drop(); // the next one of several moves up
    } else if (holds && !this.loose && sim.get(holds)) this.resume(sim.get(holds)); // e.g. after loading
    if (pour) {
      pour.ticks++;
      // also a short click pours for two ticks
      if (pour.end && pour.ticks > 2) { if (this.god.hand.pouring) this.engine.command('pour', { on: 0 }); this.pour = null; }
    }
  }

  /** The same when playing together: only what has had its turn is judged, everything else is still on its way. */
  steppedAhead() {
    const { engine, ahead, god } = this, { sim } = engine, holds = god?.hand.holds ?? 0;
    if (!ahead.waits(ahead.letting)) this.shaken = false;
    for (const e of sim.events) {
      if (e.type !== 'reject' || e.god !== engine.god) continue;
      if (e.cmd.type === 'scoop' && e.cmd.on && !engine.waits(this.scooping)) this.scoop = 0;
      if (e.cmd.type === 'pour' && e.cmd.on && !engine.waits(this.pour?.cmd)) this.pour = null;
    }
    ahead.stepped();
    const ids = this.more;
    for (const [id, b] of this.bundle) if (!ids.includes(id)) { this.bundle.delete(id); if (this.carry?.id !== id && holds !== id) ahead.home(id, b); }
    const { carry, pour } = this;
    if (carry && !engine.waits(carry.cmd)) {
      if (holds === carry.id && sim.get(carry.id)) { if (carry.phase === 'asked') carry.phase = 'held'; } else if (holds && !sim.get(carry.id) && sim.get(holds)) this.resume(sim.get(holds)); else if (!ahead.emptying) this.drop();
    }
    // e.g. after loading, or it may not be put down there: back into the hand it goes
    if (!this.carry && holds && !ahead.emptying && sim.get(holds)) {
      const l = ahead.things.get(holds);
      this.resume(sim.get(holds));
      if (l) { const p = this.foot(); this.carry.off = { x: l.x - p.x, y: l.y - p.y, z: l.z - p.z }; ahead.things.delete(holds); }
    }
    if (pour) {
      pour.ticks++;
      if (pour.end && pour.ticks > 2) { if (god.hand.pouring || engine.waits(pour.cmd)) engine.command('pour', { on: 0 }); this.pour = null; }
    }
  }

  /** Last shown place of the released thing at the end of the step that ran the release. */
  loosePlace() { const { from: a, to: b, start } = this.loose, k = (1 - start) / 2; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }; }

  resume(e) { this.carry = { id: e.id, phase: 'held', grip: gripOf(e), t: 0, base: null, stay: null, stand: null }; }

  /** Tell the simulation where the hand is: one command per step, always with the newest place. */
  report() {
    const h = this.god?.hand;
    if (!h) return;
    const { spot } = this, x = inLand(spot.x), z = inLand(spot.z);
    if (this.sent && (this.ahead ? this.engine.unsent(this.sent) : this.engine.sim.queue.includes(this.sent))) { this.sent.x = x; this.sent.z = z; return; }
    // the place told last may still be on its way
    const known = this.ahead && this.engine.waits(this.sent) ? this.sent : h;
    if (known.x === x && known.z === z) return;
    const cmd = this.engine.command('hand', { x, z });
    if (this.ahead) { this.sent = cmd; return; }
    const last = this.engine.sim.queue.at(-1);
    this.sent = last?.type === 'hand' ? last : null;
  }

  // ---------- every frame ----------

  /** The place on the ground that the hand means: under the pointer, or where the held thing goes. */
  get spot() { return this.carry || this.act === 'sky' ? this.at : (this.act !== 'land' && this.entity) || this.ground || this.at; }

  /** Where the hand wants to be: { x, y, z }, or null when the pointer shows the sky. @param {number} [lift] metres a free hand is still higher */
  goal(lift = 0) {
    const { sim } = this.engine, { ground, entity, carry, ray } = this, touch = this.pointer.touch;
    if (this.act === 'sky') { const { rig } = this.engine, r = rig.ray(this.pointer.nx, this.pointer.ny), s = Math.min(rig.dist, 60); return { x: r.ox + r.dx * s, y: r.oy + r.dy * s, z: r.oz + r.dz * s }; }
    if (carry?.stay != null) return { x: carry.stand.x, y: carry.stand.y + carry.grip, z: carry.stand.z };
    if (carry) {
      const { aimed } = this, g = aimed ?? entity ?? ground;
      if (!g) return null;
      return { x: clamp(g.x, 0, LAND), y: g.y + (aimed ? 0 : clearOf(g.s, touch)) + carry.grip, z: clamp(g.z, 0, LAND) };
    }
    // over a thing it is right on it, otherwise above the ground, and always on the line of sight
    const { float: f } = this, to = f ? Math.hypot(f.x - ray.ox, f.y - ray.oy, f.z - ray.oz) : (entity && this.act !== 'land' ? entity : ground)?.s;
    return to === undefined ? null : restAt(ray, to, sim.terrain, { loaded: !!(this.loaded || this.charged), lift });
  }

  /** Let the hand glide from there to its goal instead of jumping. A free hand is under the pointer at once, only its height glides. */
  settleFrom(from) {
    const g = this.goal();
    if (g) this.off = this.carry ? { x: from.x - g.x, y: from.y - g.y, z: from.z - g.z } : { x: 0, y: Math.max(0, from.y - g.y), z: 0 };
    this.at.x = from.x; this.at.y = from.y; this.at.z = from.z;
  }

  place() {
    const { carry } = this, g = this.goal(carry ? 0 : this.off.y);
    if (!g) return false;
    if (!carry) { this.source = 0; Object.assign(this.at, g); return true; }
    const source = `${carry.id} ${this.aimed?.id ?? 0}${this.out ? ' out' : ''}`;
    if (source !== this.source) {
      const back = !this.out && String(this.source).endsWith(' out');
      this.source = source;
      if (this.engine.world.hand.visible) this.settleFrom(copy(this.at));
      // the pointer has come back into the picture: the thing is there at once
      if (back) this.off.x = this.off.z = 0;
    }
    this.at.x = g.x + this.off.x; this.at.y = g.y + this.off.y; this.at.z = g.z + this.off.z;
    return true;
  }

  pose() {
    if (this.tool && (this.tool.pose || !this.tool.ambient)) return this.tool.pose ?? 'point';
    if (this.carry || this.act === 'land' || this.act === 'sky' || this.scoop) return 'grab';
    if (this.pour) return 'pour';
    if (this.loaded) return 'carry';
    if (this.charged || this.act === 'cast') return 'open';
    return this.float || (this.entity && !this.liftable()) ? 'point' : 'open';
  }

  /** Altar whose bowl takes the held thing if it is let go now, else 0: it glows (render/views/bowl.js). */
  offers() {
    const { carry, aimed, engine: { sim, god } } = this;
    if (!carry || !aimed?.altar || this.shaken) return 0;
    const x = inLand(aimed.x), z = inLand(aimed.z), code = sim.check({ type: 'release', god, x, y: sim.terrain.heightAt(x, z), z, vx: 0, vy: 0, vz: 0 });
    // the grab may still be on its way
    return code && code !== 'err.hand.empty' ? 0 : aimed.altar;
  }

  /** Room for the hand at the edge of the picture, see fitAt. */
  fit() {
    const { rig } = this.engine, { nx, ny } = this.pointer, e = rig.eye;
    return fitAt(nx, ny, Math.hypot(this.at.x - e.x, this.at.y - e.y, this.at.z - e.z), rig.camera);
  }

  write() {
    const { hand } = this.engine.world, { loose, carry } = this;
    const p = carry ? shifted(this.foot(), carry.off) : loose ? this.looseAt() : this.at;
    hand.x = p.x; hand.y = p.y; hand.z = p.z;
    hand.at = this.at; hand.mark = this.spot;
    // empty, it gives way at the edge; with something in it, it goes along with the thing
    hand.free = !carry; hand.fit = carry ? 1 : this.fit();
    if (this.ahead) hand.miracle = this.charged;
    hand.holding = carry?.id ?? loose?.id ?? 0;
    hand.pose = this.pose();
    // Aim at the actual pointer, independently of smoothing, terrain height and carry offsets.
    hand.cursor = !hand.holding && (hand.pose === 'point' || (hand.pose === 'open' && !this.charged && this.act !== 'cast')) ? this.pointer : null;
    hand.altar = this.offers();
    hand.stay = carry && carry.stay !== null ? Math.min(1, carry.stay / STAY_S) : this.staying || this.settling;
  }

  /** Every frame before drawing: writes engine.world.hand. @param {number} dt seconds */
  update(dt) {
    const { pointer: p, carry, tool } = this, { hand } = this.engine.world, fade = Math.exp(-dt * 15), quick = Math.exp(-dt * 30);
    if (!this.god) { hand.visible = false; return; }
    // of several things the next one moves up with the next step
    if (carry && !this.engine.sim.get(carry.id) && !this.more.length) { this.carry = null; this.act = this.act === 'carry' ? '' : this.act; }
    p.idle += dt;
    // a finger leaves nothing behind that hovers, except things still in the hand
    if (p.touch && !p.down && p.idle > 0.5) p.on = false;
    let shown = p.on || !!this.carry;
    // to the side a held thing catches up at once with a new aim, it must not trail the pointer
    this.off.x *= quick; this.off.y *= fade; this.off.z *= quick;
    if (this.carry?.phase === 'lower') {
      const c = this.carry, { from, ...to } = c.base, k = (c.t = Math.min(1, c.t + dt / LOWER_S)) ** 2;
      this.at.x = from.x + (to.x - from.x) * k; this.at.z = from.z + (to.z - from.z) * k; this.at.y = from.y + (to.y - from.y) * k + c.grip;
      if (c.t >= 1) this.release({ vx: 0, vy: 0, vz: 0 }, { ...to, y: surfaceAt(this.engine.sim.terrain, to.x, to.z) }, to.y);
    } else if (shown) {
      const before = this.ground;
      this.look();
      if (tool?.move && this.ground && before && Math.hypot(this.ground.x - before.x, this.ground.z - before.z) > 0.01) tool.move(this.ground, this.entity?.entity ?? null, null, this.act === 'tool');
      shown = this.place() || !!this.carry;
    }
    if (this.carry && this.carry.stay !== null && this.act === 'carry') {
      this.carry.stay += dt;
      if (this.carry.stay >= STAY_S && this.carry.phase === 'held') this.giveBack();
    }
    // held still, the miracle pours under the hand, which then leads it; before that a flick can throw it
    if (this.act === 'miracle') {
      const v = this.flick(this.samples.at(-1)?.t ?? 0), still = p.idle > 0.1 || !(v.vx || v.vy || v.vz);
      this.rest = still ? this.rest + dt : 0;
      if (this.rest >= POUR_REST_S) { this.act = 'cast'; this.castMiracle(STILL); }
    }
    hand.visible = shown;
    if (this.carry?.off) { let left = 0; for (const k in this.carry.off) left = Math.max(left, Math.abs(this.carry.off[k] *= Math.exp(-dt * 9))); if (left < 0.03) this.carry.off = null; }
    this.ahead?.update(dt);
    this.settleAll(dt);
    this.sweep();
    this.write();
    this.hang(dt);
    if (shown && this.act !== 'sky') this.report();
  }
}

const NONE = [], NOWHERE = { altar: 0 };
/** How high a carried thing hangs above the place under it (m), by distance: clear of the finger. */
const clearOf = (s, touch) => clamp(s * 0.035, 2.2, 9) * (touch ? 1.7 : 1);
const shifted = (p, off) => (off ? { x: p.x + off.x, y: p.y + off.y, z: p.z + off.z } : p);
const LAND = SIZE / 1000;
/** Height above the foot of a thing where the hand holds it. */
const gripOf = (e) => { const { h } = sizeOf(e); return e.kind === 'tree' ? h * 0.45 : h; };
