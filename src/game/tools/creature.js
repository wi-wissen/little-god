// The hand and the creature: orders by tapping, the call, its blanket, strokes, nudges and the hand that holds it.

import { CREATURE } from '../../sim/data/creature.js';
import { creatureOf } from '../../sim/systems/creature.js';
import { forecastOf, foretell } from '../forecast.js';
import { hint } from '../hud.js';
import { GroundTool, mm } from './base.js';

/** While the own creature is selected, a tap in the world is an order. @param {number} id tapped thing or 0 @returns {boolean} the tap is used up */
export function orderCreature(engine, id) {
  const { sim, god, hud } = engine, c = creatureOf(sim, god), ground = engine.handControl.ground, e = id ? sim.get(id) : null;
  if (!c || hud.selected !== c.id || id === c.id || !ground) return false;
  if (e && !sim.check({ type: 'creatureUse', god, target: id })) { const order = { type: 'creatureUse', target: id }, deed = forecastOf(engine, order)?.deed; if (!foretell(engine, order)) engine.command('creatureUse', { target: id, ...(deed ? { deed } : {}) }); return true; }
  // what it has no use for can still be looked at
  if (e && ['person', 'building', 'creature'].includes(e.kind)) return false;
  const go = { x: mm(ground.x), z: mm(ground.z) }, code = sim.check({ type: 'creatureGo', god, ...go });
  if (code) hint(engine, code); else engine.command('creatureGo', go);
  return true;
}

/** Its window opens: if it is only strolling about, it waits a little and looks up at the camera, where that will be once it has arrived. */
export function lookUp(engine) {
  const { sim, god, rig } = engine, { x, z } = rig.arrival() ?? rig.camera.position, at = { x: Math.round(x * 1000), z: Math.round(z * 1000) };
  if (!sim.check({ type: 'creatureLook', god, ...at })) engine.command('creatureLook', at);
}

/** So long the hand beckons after a call */
const CALL_MS = 1100;
/** Come here: to the hand, or without a pointer over the land (finger, button) to the middle of the view. @param {any} [at] metres */
export function callCreature(engine, at) {
  const { sim, god, rig } = engine;
  if (!creatureOf(sim, god)) { hint(engine, 'ui.way.noCreature'); return; }
  const to = { x: mm((at ?? rig).x), z: mm((at ?? rig).z) }, code = sim.check({ type: 'creatureCall', god, ...to });
  if (code) hint(engine, code); else { engine.command('creatureCall', to); if (engine.tools?.ambient) engine.tools.ambient.called = performance.now() + CALL_MS; }
}

/** Choose the place or building where its blanket lies. */
export class BlanketTool extends GroundTool {
  code = '';
  order(ground, entity) { return entity?.kind === 'building' ? { target: entity.id } : { x: mm(ground.x), z: mm(ground.z) }; }

  down() { return true; }
  move(ground, entity) {
    if (!ground) return;
    const at = entity?.kind === 'building' ? entity : { x: mm(ground.x), z: mm(ground.z) };
    this.code = this.check('creatureLeash', this.order(ground, entity));
    this.ghost.ring('circle', at.x, at.z, CREATURE.leashRadius, this.code ? 'bad' : 'ok');
  }
  up(ground, entity) {
    if (!ground) return;
    const cmd = this.order(ground, entity), code = this.check('creatureLeash', cmd);
    if (code) { this.refuse(code); return; }
    this.engine.command('creatureLeash', cmd);
    this.box.stop();
  }
  info() { return { name: 'blanket', type: '', code: this.code, placed: false, touch: false, turn: false, rot: 0, keep: false, confirm: false, target: 0 }; }
}

// ---------- strokes, nudges, holding ----------

/** Speeds in heights of the picture per second: slower than SLOW is stroking, faster than FAST a nudge, after a nudge it must fall below CALM */
const REST = 0.02, SLOW = 1.1, FAST = 1.8, CALM = 0.8;
/** A nudge needs this much way (heights) within the time looked at (ms) */
const NUDGE_WAY = 0.09, LOOK_MS = 110;
/** Points per second of stroking (more does not count for the creature), points sent at once */
const RATE = 100, SEND = 30;
/** What StrokeMeter says for a fast swipe */
const NUDGE = -1;
/** Pressed and kept still this long (s) the hand closes around it; the ring starts a little later than the press. Farther than STILL (px) is a stroke */
const HOLD_S = 0.6, RING_S = 0.2, STILL = { mouse: 5, touch: 9 };
/** Moved this far (heights) the hand opens again and strokes */
const OPENS = 0.06;
/** How quickly the view catches up with the creature that is being stroked (per second) */
const FOLLOW = 5;

/** Tells slow strokes from fast swipes. Pure, in shares of the picture's height. */
export class StrokeMeter {
  constructor() { this.reset(); }
  reset() { this.samples = []; this.points = 0; this.struck = false; }

  /** @param {number} t ms @param {number} x @param {number} y @param {boolean} on the hand is on the creature @returns {number} points of praise, NUDGE for a fast swipe, 0 nothing yet */
  push(t, x, y, on) {
    const list = this.samples, last = list.at(-1);
    if (last && t <= last.t) return 0;
    list.push({ t, x, y });
    while (list.length > 2 && list[1].t <= t - LOOK_MS) list.shift();
    if (!last) return 0;
    let way = 0;
    for (let i = 1; i < list.length; i++) way += Math.hypot(list[i].x - list[i - 1].x, list[i].y - list[i - 1].y);
    const speed = (way * 1000) / Math.max(16, t - list[0].t);
    if (speed > FAST && way > NUDGE_WAY && !this.struck) { this.struck = true; this.points = 0; return NUDGE; }
    if (speed < CALM) this.struck = false;
    if (on && !this.struck && speed > REST && speed < SLOW) this.points += (Math.min(100, t - last.t) * RATE) / 1000;
    return this.points >= SEND ? this.take() : 0;
  }
  /** Whole points gathered so far. */
  take() { const n = Math.floor(this.points); this.points -= n; return n; }
}

/** A press that begins on the own creature strokes or nudges it, whether it is selected or not; one that rests holds it, a short one selects it (taps), and what is in the hand is poured first. Everything else stays as usual. */
export class StrokeTool {
  constructor(engine) { this.engine = engine; this.meter = new StrokeMeter(); this.on = false; this.pressed = false; this.nudged = 0; /** The hand beckons until then (ms) */ this.called = 0;
    /** The press: where it began { x, y, px } while it has not moved, how long it rests (s), has it held the creature, does it still */
    this.from = null; this.rest = 0; this.held = false; this.holding = false; this.felt = false; /** Where the creature was for the view that follows it, or null */ this.led = null; }

  /** undefined: as the plain hand */
  get pose() {
    const { carry, loaded, act, scoop } = this.engine.handControl;
    if (!this.pressed && (carry || loaded || scoop || act === 'land')) return undefined;
    const now = performance.now();
    if (this.holding) return 'hold';
    return now < this.nudged ? 'nudge' : now < this.called ? 'call' : this.pressed || this.on ? 'stroke' : undefined;
  }
  /** The press has not become a stroke: if it did not move either, it is an ordinary tap (Input.release) */
  get taps() { return this.pressed && !this.held; }
  isMine(entity) { return entity?.kind === 'creature' && entity.god === this.engine.god; }

  push(ev) {
    if (this.holding) return;
    const h = this.engine.handControl.view.h, n = this.meter.push(ev.timeStamp, ev.clientX / h, ev.clientY / h, this.on);
    if (n) this.send(n);
  }
  send(n) {
    if (n > 0) { this.engine.command('stroke', { amount: n }); return; }
    this.nudged = performance.now() + 350;
    this.engine.command('creatureNudge');
  }

  /** Every frame while it is pressed: the hand that rests closes. Counted in frames, so that a stall of the page is not a long press */
  wait(dt) {
    const { sim, god, world, handControl: hand } = this.engine;
    if (world.hand) world.hand.hugs = this.holding ? creatureOf(sim, god)?.id ?? 0 : 0;
    if (this.holding) {
      const c = creatureOf(sim, god);
      if (c?.grip) this.felt = true; else if (this.felt || !c) this.holding = false; // it has wriggled free
      return;
    }
    if (!this.pressed || !this.from || !this.on || this.held) return;
    this.rest += Math.min(dt, 0.1);
    hand.staying = Math.min(1, Math.max(0, (this.rest - RING_S) / (HOLD_S - RING_S)));
    if (this.rest < HOLD_S) return;
    hand.staying = 0;
    this.held = true; // not twice with one press
    if (sim.check({ type: 'creatureHold', god, on: 1 })) return;
    this.holding = true; this.felt = false;
    this.meter.reset();
    this.engine.command('creatureHold', { on: 1 });
  }
  letGo() { if (this.holding) { this.holding = false; this.engine.command('creatureHold', { on: 0 }); } }
  /** The pointer has moved: a little while resting is nothing, more is a stroke, and opens a hand that holds */
  stir(ev) {
    const { from } = this;
    if (!from) return;
    const way = Math.hypot(ev.clientX - from.x, ev.clientY - from.y);
    if (this.holding ? way > OPENS * this.engine.handControl.view.h : !this.held && way > from.px) { this.letGo(); this.from = null; }
  }

  /** Every frame: if the creature walks on while the hand is on it, the view goes softly along */
  follow(dt) {
    this.wait(dt);
    const { sim, god, rig, input, world } = this.engine, c = this.pressed && !rig.flight && !input?.cam.size ? creatureOf(sim, god) : null, p = c && world.pos(c.id, 1);
    if (!p) { this.led = null; return; }
    const led = this.led ??= { x: p.x, z: p.z }, k = 1 - Math.exp(-dt * FOLLOW), dx = (p.x - led.x) * k, dz = (p.z - led.z) * k;
    led.x += dx; led.z += dz;
    rig.along(dx, dz, dt);
  }

  down(_ground, entity, ev) {
    this.on = this.isMine(entity);
    if (!this.on || this.engine.handControl.loaded) return false;
    this.pressed = true;
    this.from = { x: ev.clientX, y: ev.clientY, px: STILL[ev.pointerType === 'touch' ? 'touch' : 'mouse'] };
    this.rest = 0; this.held = this.holding = false;
    this.meter.reset();
    this.push(ev);
    return true;
  }
  move(_ground, entity, ev, pressed) { this.on = this.isMine(entity); if (pressed && ev) { this.stir(ev); this.push(ev); } }
  up(_ground, _entity, ev) {
    if (this.holding) { this.cancel(); return; }
    if (ev) this.push(ev);
    const rest = this.meter.take();
    if (rest > 0 && !this.meter.struck) this.send(rest);
    this.pressed = false;
  }
  cancel() { this.letGo(); this.pressed = false; this.from = null; this.meter.reset(); }
}
