// Placing buildings: an outline follows the mouse and a click builds. With a finger the outline lies on the ground, is
// dragged and turned, and ✓ builds; two fingers move the camera meanwhile.

import { BUILDINGS, drawnSize } from '../../sim/data/buildings.js';
import { M, rotate, wrap } from '../../sim/fixed.js';
import { checkPlace } from '../../sim/systems/build.js';
import { impressOf, previewImpress } from '../../sim/systems/impress.js';
import { townOf } from '../../sim/town.js';
import { pickGround } from '../pick.js';
import { fieldYield, surroundings } from '../../sim/readings.js';
import { GroundTool, isTouch, mm } from './base.js';
import { asksFor, goodSpots } from '../spots.js';
import { WORSE, fertile, fillOf } from './ghost.js';
import { fieldRot, snapToField, snapToRoad } from './snap.js';

/** Can the building stand there? '' = yes */
export const placeError = (sim, god, type, x, z, rot, w, d) => checkPlace(sim, god, type, x, z, rot, w, d) ?? '';
/** Direction of the view in 1/4096: a front at local +z then faces the player. */
const viewRot = (engine) => wrap(Math.round((engine.rig.yaw * 2048) / Math.PI));

/** Marks around a building lie this far outside the walls (mm), so that they are seen */
const RIM = 700;
/** Colour of a place that is recommended: light, not the green of what is possible */
const SPOT = 0xffe9a8;

class Placing extends GroundTool {
  /** @param {any} engine @param {any} box @param {{ type?: string, touch?: boolean }} o touch: chosen with a finger, so the outline waits in the middle of the picture */
  constructor(engine, box, { type = 'field', touch = false } = {}) {
    super(engine, box);
    this.type = type;
    const { w, d } = BUILDINGS[type];
    /** Outline in mm and 1/4096 turn; the front is at local +z */
    this.at = { x: 0, z: 0, w, d, rot: viewRot(engine) };
    this.placed = false;
    this.touch = touch;
    /** Turned by hand: roads do not turn it any more */
    this.manual = false;
    this.pulled = false;
    this.code = '';
    this.before = null;
    /** Good places the story recommends */
    this.spots = [];
    /** Fertility under the outline in permille, null for other buildings */
    this.yield = null;
    /** Homes and workshops that would gain or lose by it, measured four times per second */
    this.around = { up: 0, down: 0, homesUp: 0, homesDown: 0, worksUp: 0, worksDown: 0 };
  }

  centre() { const { rig } = this.engine, p = pickGround(rig.ray(0, 0), this.sim.terrain); return p && { x: mm(p.x), z: mm(p.z) }; }

  /** Draw and judge the outline as it is now. */
  settle() {
    const { at, ghost, type } = this, r = BUILDINGS[type].r;
    if (!this.placed) return;
    this.code = placeError(this.sim, this.engine.god, type, at.x, at.z, at.rot, at.w, at.d);
    this.yield = type === 'field' ? fieldYield(this.sim, at.x, at.z) : null;
    ghost.rect('foot', at, this.code ? 'bad' : this.yield === null ? 'ok' : fertile(this.yield), type !== 'field', this.yield === null ? -1 : fillOf(this.yield));
    if (r) ghost.ring('reach', at.x, at.z, r, '', 0.4);
  }
  refresh() { this.settle(); this.survey(); this.advise(); }

  /** While the story asks for this building, two good places shine (spots.js); the search goes on only when one of them is taken. */
  advise() {
    const { sim, engine: { god, rig }, type } = this, on = asksFor(this.engine, type), taken = (s) => !!placeError(sim, god, type, s.x, s.z, s.rot);
    if (!on) this.spots = []; else if (this.spots.length < 2 || this.spots.some(taken)) this.spots = goodSpots(sim, god, type, { x: rig.x * 1000, z: rig.z * 1000 });
    this.ghost.rects('spots', this.spots, SPOT, 1.9);
  }

  /** Homes and workshops around it: green where it does good, orange where it disturbs. Red and crossed out is only what cannot be built. */
  survey() {
    const { sim, at, ghost } = this, up = [], down = [], signs = [], n = { homesUp: 0, homesDown: 0, worksUp: 0, worksDown: 0 };
    if (this.placed && !this.code) for (const { id, delta } of surroundings(sim, this.type, at.x, at.z, at.rot)) {
      const b = delta ? sim.get(id) : null;
      if (!b) continue;
      n[`${BUILDINGS[b.type].beds ? 'homes' : 'works'}${delta > 0 ? 'Up' : 'Down'}`]++;
      signs.push({ x: b.x, z: b.z, h: BUILDINGS[b.type].h / M + 1.5, good: delta > 0 });
      (delta > 0 ? up : down).push({ x: b.x, z: b.z, w: b.w + RIM, d: b.d + RIM, rot: b.rot });
    }
    // Not by colour alone: a plus or a minus over every house
    ghost.rects('up', up, 'ok'); ghost.rects('down', down, WORSE); ghost.signs('signs', signs, this.engine.world.renderer?.getPixelRatio?.() ?? 1);
    this.around = { up: up.length, down: down.length, ...n };
  }

  setRot(rot) { this.manual = true; this.at.rot = wrap(Math.round(rot)); this.settle(); }
  turn(by) { this.setRot(this.at.rot + by); }

  /** Build what is outlined. @returns {boolean} */
  confirm(keep = this.keep) {
    const { x, z, rot, w, d } = this.at;
    if (!this.placed) return false;
    this.settle();
    if (this.code) { this.refuse(this.code); return false; }
    this.engine.command('build', { building: this.type, x, z, rot, ...(drawnSize(this.type) ? { w, d } : {}) });
    if (keep) this.again(); else this.box.stop();
    return true;
  }
  /** After building, with the outline still in the hand. */
  again() {}

  /** Impress of the town now, what this building would add here, and that split into the building itself and its place. */
  get impress() {
    const { sim, type, at } = this, town = townOf(sim, this.engine.god);
    if (!town || !this.placed || this.code) return null;
    const p = previewImpress(sim, this.engine.god, type, at.x, at.z, at.rot, at.w, at.d);
    return { now: impressOf(sim, town).total, add: p.base + p.place + p.road + p.trees, parts: { base: p.base, place: p.place } };
  }

  info() { const { type, code, placed, touch, at, keep } = this; return { name: 'build', type, code, placed, touch, turn: true, rot: at.rot, view: wrap(at.rot - viewRot(this.engine)), keep, confirm: touch, target: 0, yield: this.placed ? this.yield : null, around: this.around, impress: this.impress }; }
}

export class BuildTool extends Placing {
  constructor(engine, box, options) {
    super(engine, box, options);
    const c = this.touch ? this.centre() : null;
    if (c) this.put(c.x, c.z);
  }

  /** @param {number} x @param {number} z mm */
  put(x, z) {
    const s = this.manual ? null : snapToRoad(this.sim, x, z, this.at.d);
    Object.assign(this.at, s ?? { x, z });
    this.placed = true;
    this.settle();
  }

  down(ground, _entity, ev) {
    this.touch = isTouch(ev);
    if (!ground || !this.touch) return true;
    const { at } = this, x = mm(ground.x), z = mm(ground.z);
    this.before = { ...at, placed: this.placed };
    // a finger on the outline takes it along where it is; elsewhere the outline comes to the finger
    const near = this.placed && Math.hypot(at.x - x, at.z - z) < Math.max(at.w, at.d) * 0.75;
    this.grip = near ? { x: at.x - x, z: at.z - z } : { x: 0, z: 0 };
    this.put(x + this.grip.x, z + this.grip.z);
    return true;
  }
  move(ground, _entity, ev, pressed) {
    if (!ground) return;
    if (this.pulled) { this.touch = isTouch(ev) || (this.touch && !ev); this.put(mm(ground.x), mm(ground.z)); return; }
    if (this.touch && !pressed && (!ev || isTouch(ev))) return;
    if (ev && !isTouch(ev)) this.touch = false;
    const g = this.touch && this.grip ? this.grip : { x: 0, z: 0 };
    this.put(mm(ground.x) + g.x, mm(ground.z) + g.z);
  }
  up(_ground, _entity, ev) { this.before = null; if (!this.touch) this.confirm(this.keep || !!ev?.shiftKey); }
  cancel() {
    if (!this.before) return;
    const { placed, ...at } = this.before;
    Object.assign(this.at, at); this.placed = placed; this.before = null;
    if (placed) this.settle(); else for (const part of ['foot', 'reach', 'up', 'down']) this.ghost.hide(part);
  }
  /** With a finger the next outline waits beside the last building. */
  again() {
    if (!this.touch) return;
    const o = rotate(this.at.w + 2 * M, 0, this.at.rot);
    this.at.x += o.x; this.at.z += o.z;
    this.settle();
  }
}

/** A shorter drag is a tap and gives a field or meadow of the usual size (mm) */
const TAP = 2 * M;
const fit = (v, [lo, hi]) => Math.max(lo, Math.min(hi, Math.round(Math.abs(v) / M) * M));

/** Fields and meadows are drawn as a rectangle, from corner to corner. */
export class FieldTool extends Placing {
  constructor(engine, box, options) {
    super(engine, box, options);
    this.from = null;
    const c = this.touch ? this.centre() : null;
    if (c) this.hover(c.x, c.z);
  }

  hover(x, z) {
    const { w, d } = BUILDINGS[this.type];
    Object.assign(this.at, { x, z, w, d });
    if (!this.manual) this.at.rot = fieldRot(this.sim, x, z, viewRot(this.engine));
    if (this.type === 'field') Object.assign(this.at, snapToField(this.sim, this.at));
    this.placed = true;
    this.settle();
  }
  down(ground, _entity, ev) {
    this.touch = isTouch(ev);
    if (!ground) return true;
    this.before = { ...this.at, placed: this.placed };
    this.from = { x: mm(ground.x), z: mm(ground.z) };
    this.hover(this.from.x, this.from.z);
    return true;
  }
  move(ground, _entity, ev, pressed) {
    if (!ground) return;
    const x = mm(ground.x), z = mm(ground.z);
    if (this.from && pressed) { this.stretch(x, z); return; }
    if (this.pulled) this.touch = isTouch(ev) || (this.touch && !ev);
    else if (this.touch && (!ev || isTouch(ev))) return;
    else if (ev) this.touch = false;
    this.hover(x, z);
  }
  /** Rectangle from the first corner towards a place. */
  stretch(x, z) {
    const { from, at } = this, l = rotate(x - from.x, z - from.z, -at.rot);
    if (Math.abs(l.x) < TAP && Math.abs(l.z) < TAP) { this.hover(from.x, from.z); return; }
    const size = drawnSize(this.type), w = fit(l.x, size.w), d = fit(l.z, size.d), o = rotate(Math.sign(l.x || 1) * (w / 2), Math.sign(l.z || 1) * (d / 2), at.rot);
    Object.assign(at, { w, d, x: from.x + o.x, z: from.z + o.z });
    if (this.type === 'field') Object.assign(at, snapToField(this.sim, at));
    this.settle();
  }
  up(_ground, _entity, ev) { this.from = this.before = null; if (!this.touch) this.confirm(this.keep || !!ev?.shiftKey); }
  cancel() { BuildTool.prototype.cancel.call(this); this.from = null; }
}
