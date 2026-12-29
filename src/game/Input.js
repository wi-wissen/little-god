// Mouse, keyboard and touch → camera and hand. The hand decides what a press means (HandControl), this class
// keeps track of pointers and moves the camera.
//
// Mouse:  left: hold or drag a thing = grab, drag the ground = pull the land, click = select, double click = fly there;
//         staying still on a tree, ore rock or ripe field for a second = scoop from it;
//         held on an own building until the ring is full, then pulled away: the outline of another one; the sky pulled sideways: time of day;
//         right or middle drag = turn and tilt (right pulls the land while the hand is loaded, since left pours then);
//         wheel = zoom to the pointer; keys as in game/keymap.js, Escape. How fast and which way round: game/steering.js.
// Touch:  one finger: long press = grab, drag = pull the land (or lift a small thing), tap, double tap;
//         two fingers = pull, zoom, turn, both up or down = tilt. While the hand carries something with one finger, the
//         other fingers move the camera. The building and the sky work as with the mouse.

import { pinchMode, twistUnlocked, wrapAngle } from './gestures.js';
import { STAY_S } from './HandControl.js';
import { actionOf } from './keymap.js';
import { PACE, pulls, steering, tilts, turns, zooms } from './steering.js';
import { wheelKind } from './wheelKind.js';

/** Way (px) from which on a press is a drag */
const DRAG_PX = { mouse: 5, touch: 9 };
/** Seconds a press must rest until the hand acts */
const HOLD_S = { mouse: 0.16, touch: 0.22 };
/** An own building held this long (s) can be pulled away as an outline of another one; the ring starts a little later than the press */
const COPY_S = 0.65, RING_S = 0.2;
/** A finger waits this long before it pours: a second finger may follow */
const POUR_S = 0.12;
const DOUBLE_MS = 350, DOUBLE_PX = { mouse: 12, touch: 40 };
/** Strip at the edge of the picture (px) that moves the camera while carrying */
const EDGE_PX = { mouse: 14, touch: 40 };
const TURN = 0.0055, TILT = 0.004;

/** Actions that move the camera as long as their key is down: axis and way */
const DRIVE = {
  forward: ['z', -1], back: ['z', 1], left: ['x', -1], right: ['x', 1], turnLeft: ['turn', 1], turnRight: ['turn', -1],
  tiltUp: ['tilt', 1], tiltDown: ['tilt', -1], closer: ['zoom', -1], farther: ['zoom', 1],
};
const typing = (el) => !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName ?? '') || el.isContentEditable);

export class Input {
  /** @param {HTMLCanvasElement} canvas @param {import('./Engine.js').Engine} engine uses engine.rig, engine.handControl, engine.select(id|0) */
  constructor(canvas, engine) {
    this.canvas = canvas;
    this.engine = engine;
    /** Primary pointer: { id, kind, x, y, x0, y0, what, state: 'wait'|'stay'|'hand'|'land'|'none', time, moved } */
    this.main = null;
    /** Pointers that move the camera @type {Map<any, { x: number, y: number }>} */
    this.cam = new Map();
    this.pinch = null;
    /** Mouse: pressed buttons (bits), last place, button that turns the camera */
    this.buttons = 0;
    this.last = null;
    /** Keys that are down: place → what they drive @type {Map<string, [string, number]>} */
    this.keys = new Map();
    this.click = null;
    this.edge = 0;
    this.wheelState = { pad: false, at: 0 };
    this.off = [];
    const on = (target, type, fn, opts) => { target?.addEventListener(type, fn, opts); this.off.push(() => target?.removeEventListener(type, fn, opts)); };
    const win = globalThis.window;
    on(canvas, 'pointerdown', (e) => this.down(e));
    on(canvas, 'pointermove', (e) => this.move(e));
    on(canvas, 'pointerup', (e) => this.up(e));
    on(canvas, 'pointercancel', (e) => this.up(e, true));
    on(canvas, 'pointerleave', (e) => { if (e.pointerType !== 'touch') { this.engine.handControl.leave(); this.cursor(); } });
    on(canvas, 'wheel', (e) => this.wheel(e), { passive: false });
    on(canvas, 'contextmenu', (e) => e.preventDefault());
    // no selection, no automatic scrolling with the middle button; the focus goes back to the page
    on(canvas, 'mousedown', (e) => { e.preventDefault(); /** @type {any} */ (globalThis.document?.activeElement)?.blur?.(); });
    on(win, 'keydown', (e) => this.keydown(e));
    on(win, 'keyup', (e) => this.keys.delete(e.code));
    on(win, 'blur', () => this.keys.clear());
  }

  /** Forget all pointers: another game begins. */
  reset() { this.main = this.pinch = this.click = null; this.cam.clear(); this.keys.clear(); this.edge = 0; }

  dispose() { for (const f of this.off) f(); this.canvas.style.cursor = ''; }

  /** Point of the page → −1 … 1, y upwards. @returns {[number, number]} */
  ndc(x, y) {
    const r = this.canvas.getBoundingClientRect();
    return [((x - r.left) / (r.width || 1)) * 2 - 1, 1 - ((y - r.top) / (r.height || 1)) * 2];
  }

  /** Take hold of the land there; from then on `led` says where the land shall be. */
  hold(x, y) { this.from = this.ndc(x, y); this.engine.rig.startDrag(...this.from); }
  /** Point of the page → point of the picture to which the held land comes: faster, slower or the other way than the pointer goes */
  led(x, y) { const [nx, ny] = this.ndc(x, y), [ax, ay] = this.from ?? [nx, ny], k = pulls(); return k === 1 ? [nx, ny] : [ax + (nx - ax) * k, ay + (ny - ay) * k]; }

  aim(e, kind) { this.engine.handControl.point(...this.ndc(e.clientX, e.clientY), { touch: kind === 'touch', t: e.timeStamp, ev: e }); }

  // ---------- pointers ----------

  down(e) {
    // a pointer that is gone already (or a synthetic one) cannot be captured
    try { this.canvas.setPointerCapture?.(e.pointerId); } catch { /* not needed */ }
    if (e.pointerType !== 'touch') { this.mouse(e); return; }
    const { main } = this;
    if (!main && !this.cam.size) { this.press(e, 'touch'); return; }
    // the hand is busy: this finger moves the camera; otherwise both fingers do
    if (main && !(main.state === 'hand' && main.what !== 'tool' && this.engine.handControl.carrying)) {
      if (main.state === 'hand' || main.state === 'none') this.engine.handControl.abort();
      this.cam.delete('main'); // it held the land alone; a finger must not count twice
      this.cam.set(main.id, { x: main.x, y: main.y });
      this.engine.handControl.act = '';
      this.engine.handControl.pointer.down = false;
      this.main = null;
    }
    this.cam.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.camChanged(e);
  }

  move(e) {
    if (e.pointerType !== 'touch') { this.mouse(e); return; }
    if (this.main?.id === e.pointerId) this.moveMain(e, 'touch');
    else if (this.cam.has(e.pointerId)) this.moveCam(e.pointerId, e);
  }

  up(e, cancelled = false) {
    if (e.pointerType !== 'touch') { this.mouse(e, cancelled); return; }
    if (this.main?.id === e.pointerId) this.release(e, 'touch', cancelled);
    if (this.cam.delete(e.pointerId)) this.camChanged(e);
  }

  /** All mouse events end here: further buttons do not send events of their own, only their bits change. */
  mouse(e, cancelled = false) {
    const now = cancelled ? 0 : e.buttons, was = this.buttons, last = this.last ?? { x: e.clientX, y: e.clientY };
    const pressed = now & ~was, released = was & ~now, { rig, handControl: hand } = this.engine;
    this.buttons = now;
    this.last = { x: e.clientX, y: e.clientY };
    if (pressed & 1) this.press(e, 'mouse');
    else if (this.main && !(released & 1)) this.moveMain(e, 'mouse');
    else if (!this.main) this.aim(e, 'mouse');
    if (released & 1 && this.main) this.release(e, 'mouse', cancelled);
    // right or middle button
    if (pressed & 2 && hand.loaded && !this.cam.size) { this.cam.set('right', { x: e.clientX, y: e.clientY }); this.camChanged(e); }
    if (this.cam.has('right')) {
      this.moveCam('right', e);
      if (!(now & 2)) { this.cam.delete('right'); this.camChanged(e); }
    } else if (was & now & 6) {
      const dx = e.clientX - last.x, dy = e.clientY - last.y;
      if (dx || dy) { rig.rotate(-dx * TURN * turns(), dy * TILT * tilts()); this.regrab(); }
    }
    // a right click that did not turn the picture is an order
    if (pressed & 2) this.right = { x: e.clientX, y: e.clientY };
    if (this.right && Math.hypot(e.clientX - this.right.x, e.clientY - this.right.y) > DRAG_PX.mouse) this.right = null;
    if (released & 2) { if (this.right && !this.main && !hand.loaded && !cancelled) { this.aim(e, 'mouse'); this.engine.order?.(hand.entity?.id ?? 0); } this.right = null; }
    // let go outside the picture or over the interface: no event of its own tells that the pointer has left
    if (!now && (was || cancelled) && !this.over(e)) hand.leave();
    this.cursor();
  }

  /** Is the pointer on the picture, and nothing of the interface in between? */
  over(e) {
    const r = this.canvas.getBoundingClientRect(), doc = globalThis.document;
    if (e.clientX < r.left || e.clientY < r.top || e.clientX >= r.left + r.width || e.clientY >= r.top + r.height) return false;
    return !doc?.elementFromPoint || doc.elementFromPoint(e.clientX, e.clientY) === this.canvas;
  }

  // ---------- primary pointer ----------

  press(e, kind) {
    this.aim(e, kind);
    const m = { id: e.pointerId, kind, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, what: this.engine.handControl.press(e), state: 'wait', time: 0, held: 0, copy: false, moved: false };
    this.main = m;
    this.engine.rig.glide = null;
    if (m.what === 'tool' || m.what === 'carry') m.state = 'hand';
    else if (m.what === 'land') this.pullLand();
    else if (m.what === 'pour' && kind === 'mouse') this.begin('hold');
  }

  /** The hand acts, or if it cannot, the land follows. */
  begin(how) {
    const did = this.engine.handControl.begin(how);
    if (did) this.main.state = did === 'stay' ? 'stay' : 'hand'; else this.pullLand();
  }

  pullLand() {
    const m = this.main;
    m.state = 'land';
    this.engine.handControl.act = 'land';
    this.cam.set('main', { x: m.x0, y: m.y0 });
    this.camChanged();
  }

  /** The building under the press comes along as an outline, a wall goes on from its end. */
  copy() {
    const m = this.main;
    this.engine.rig.grab = null;
    this.cam.delete('main'); this.camChanged();
    if (this.engine.handControl.copy() === 'tool') m.what = 'tool';
    m.state = 'hand';
  }

  moveMain(e, kind) {
    const m = this.main;
    m.x = e.clientX; m.y = e.clientY;
    if (!m.moved && Math.hypot(m.x - m.x0, m.y - m.y0) > DRAG_PX[kind]) {
      m.moved = true;
      if (m.copy) this.copy();
      // the sky turns sideways; up and down it leads the land
      else if (m.what === 'sky' && Math.abs(m.y - m.y0) >= Math.abs(m.x - m.x0)) this.pullLand();
      else if (m.state === 'stay') this.begin('drag');
      else if (m.state === 'wait') {
        // what counts is the thing the press began on, not what lies under the pointer now. A finger on a tree pulls the
        // land: forests are everywhere
        const tree = this.engine.sim.get(this.engine.handControl.target)?.kind === 'tree';
        if (m.what === 'thing' && kind === 'touch' && tree) this.pullLand(); else this.begin('drag');
      }
    }
    if (m.state === 'wait' || m.state === 'stay') return;
    if (m.state === 'land') this.moveCam('main', e);
    this.aim(e, kind);
  }

  release(e, kind, cancelled) {
    const m = this.main, hand = this.engine.handControl, { rig } = this.engine;
    this.main = null;
    if (m.state === 'land') { if (!m.moved || cancelled) rig.grab = null; this.cam.delete('main'); this.camChanged(e); }
    if (cancelled) { hand.abort(); return; }
    // a press on the creature that did not move is a tap like any other: it selects, twice flies there
    if (m.state === 'hand' && hand.act === 'tool' && !m.moved && hand.tool?.taps) hand.abort();
    else if (m.state === 'hand') { this.aim(e, kind); hand.end(e, e.timeStamp); return; }
    hand.act = '';
    hand.pointer.down = false;
    if (m.moved || m.state === 'none') return;
    const twice = this.click && e.timeStamp - this.click.t < DOUBLE_MS && Math.hypot(m.x - this.click.x, m.y - this.click.y) < DOUBLE_PX[kind];
    this.click = null;
    if (!hand.tap(e, e.timeStamp)) return;
    const thing = this.engine.sim.get(hand.target), goal = thing ? { x: thing.x / 1000, z: thing.z / 1000 } : hand.ground;
    if (twice && goal) {
      rig.lookAt(goal.x, goal.z, { dist: Math.min(rig.dist, Math.max(28, rig.dist * 0.55)) });
    } else this.click = { t: e.timeStamp, x: m.x, y: m.y };
  }

  // ---------- camera pointers ----------

  /** A pointer came or went: one pulls the land, two pinch. */
  camChanged(e) {
    const { rig } = this.engine, list = [...this.cam.values()];
    this.pinch = null;
    if (!list.length) { rig.endDrag(e?.timeStamp); return; }
    if (list.length === 1) { this.hold(list[0].x, list[0].y); return; }
    const [a, b] = list, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, gap = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
    this.pinch = { mode: null, a: { ...a }, b: { ...b }, gap0: gap, gap, least: gap, angle: Math.atan2(b.y - a.y, b.x - a.x), twist: 0, turning: false, y };
    this.hold(x, y);
  }

  moveCam(id, e) {
    const p = this.cam.get(id), { rig } = this.engine;
    if (p.x === e.clientX && p.y === e.clientY) return;
    if (!rig.grab) this.regrab();
    p.x = e.clientX; p.y = e.clientY;
    if (this.cam.size === 1) { rig.drag(...this.led(p.x, p.y), e.timeStamp); return; }
    const g = this.pinch, [a, b] = [...this.cam.values()];
    if (!g || (p !== a && p !== b)) return;
    const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, gap = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), angle = Math.atan2(b.y - a.y, b.x - a.x), at = this.led(x, y);
    g.mode ??= pinchMode({ x: a.x - g.a.x, y: a.y - g.a.y }, { x: b.x - g.b.x, y: b.y - g.b.y }, gap - g.gap0);
    if (!g.mode) return;
    if (g.mode === 'tilt') rig.rotate(0, (y - g.y) * TILT * tilts());
    else {
      rig.drag(...at, e.timeStamp);
      if (gap !== g.gap) rig.zoomNow((g.gap / gap) ** zooms(), ...at, rig.grab.level ? rig.grab.p : undefined);
      let turn = wrapAngle(angle - g.angle);
      if (!g.turning) {
        g.twist += turn;
        g.least = Math.min(g.least, gap);
        g.turning = twistUnlocked(g.twist, g.least);
        turn = 0; // from here on, without catching up on the threshold
      }
      if (turn) rig.rotateAt(turn * turns(), ...at, rig.grab.level ? rig.grab.p : undefined);
    }
    g.gap = gap; g.angle = angle; g.y = y;
  }

  /** The camera moved by other means while a pointer holds the land: hold on to what is under it now. */
  regrab() {
    const list = [...this.cam.values()];
    if (list.length) this.hold(list.length > 1 ? (list[0].x + list[1].x) / 2 : list[0].x, list.length > 1 ? (list[0].y + list[1].y) / 2 : list[0].y);
  }

  // ---------- wheel and keys ----------

  wheel(e) {
    e.preventDefault();
    const { rig } = this.engine, unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1, kind = wheelKind(e, 'auto', this.wheelState, e.timeStamp);
    const at = this.ndc(e.clientX, e.clientY), dx = e.deltaX * unit, dy = Math.max(-300, Math.min(300, e.deltaY * unit));
    // sideways swipe on a touchpad (or Shift and wheel) turns
    if (Math.abs(dx) > Math.abs(dy) * 1.5) rig.rotate(Math.max(-60, Math.min(60, dx)) * 0.004 * turns(), 0);
    else if (kind === 'pinch') rig.zoomNow(Math.exp(dy * (Math.abs(dy) < 50 ? 0.01 : 0.0015) * zooms()), ...at);
    else if (dy) rig.zoomAt(Math.exp(dy * 0.0016 * zooms()), ...at);
    this.regrab();
  }

  keydown(e) {
    if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape') {
      const hand = this.engine.handControl;
      if (hand.act === 'tool') hand.abort(); else if (hand.tool) hand.setTool(null); else this.engine.select(0);
      if (this.main?.what === 'tool') this.main.state = 'none';
      return;
    }
    const drive = DRIVE[actionOf(e)];
    if (!drive) return;
    e.preventDefault?.();
    this.keys.set(e.code, drive);
  }

  /** The system cursor gives way to the hand, and comes back where the edge leaves no room for one. */
  cursor() {
    const { hand } = this.engine.world ?? {}, c = hand?.visible && hand.fit !== 0 && this.engine.handControl.pointer.on ? 'none' : '';
    if (this.canvas.style.cursor !== c) this.canvas.style.cursor = c;
  }

  // ---------- every frame ----------

  /** @param {number} dt seconds */
  update(dt) {
    const { rig, handControl: hand } = this.engine, { drive } = rig, m = this.main;
    for (const k in drive) drive[k] = 0;
    for (const [axis, by] of this.keys.values()) drive[axis] += by;
    for (const k in drive) drive[k] = Math.max(-1, Math.min(1, drive[k])) * steering[PACE[k]];
    // counted in frames, not with a timer: a stall of the page then never looks like a long press
    if (m?.state === 'wait' && m.what !== 'float' && m.what !== 'sky' && (m.time += dt) >= (m.what === 'pour' ? POUR_S : HOLD_S[m.kind])) this.begin('hold');
    else if (m?.state === 'stay' && (m.time += dt) >= STAY_S) this.begin('stay');
    hand.staying = m?.state === 'stay' ? Math.min(1, m.time / STAY_S) : 0;
    // a ripe field gives its grain instead (state 'stay')
    if (m?.state === 'land' && !m.moved && !m.copy && hand.copies()) {
      m.held += dt;
      if (m.held >= COPY_S) { m.copy = true; hand.copyReady(); } else hand.staying = Math.max(0, (m.held - RING_S) / (COPY_S - RING_S));
    }
    let edge = false;
    if (m?.state === 'hand' && hand.carrying && hand.carry.stay === null && !this.cam.size) {
      const r = this.canvas.getBoundingClientRect(), w = EDGE_PX[m.kind], x = m.x - r.left, y = m.y - r.top;
      const dx = x < w ? -1 : x > r.width - w ? 1 : 0, dz = y < w ? -1 : y > r.height - w ? 1 : 0;
      if (dx || dz) { edge = true; this.edge = Math.min(1, this.edge + dt * 2.5); drive.x ||= dx * this.edge * steering.move; drive.z ||= dz * this.edge * steering.move; }
    }
    if (!edge) this.edge = 0;
    this.cursor();
  }
}
