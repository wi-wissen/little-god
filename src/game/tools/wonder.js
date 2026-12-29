// Letting a great miracle loose: a place, and for earthquake and hurricane the direction they run in. Pressing sets the place,
// pulling turns it; the mouse lets it go at once, a finger confirms with ✓.

import { WONDERS } from '../../sim/data/wonders.js';
import { wrap } from '../../sim/fixed.js';
import { GroundTool, isTouch, mm } from './base.js';

/** These run in a direction; a pull shorter than this (m) keeps it */
const RUNS = ['earthquake', 'hurricane'], PULL = 5;
/** Strip that is hit (mm); from: 0 it lies around the place, 1 it begins there. The storm wanders, its strip is only the first direction. */
const { earthquake: Q, hurricane: H } = WONDERS, STRIP = { earthquake: { w: 2 * Q.edge, d: Q.length, from: 0 }, hurricane: { w: 2 * H.r, d: (H.speed * H.ticks) / 2, from: 1 } };

export class WonderTool extends GroundTool {
  code = ''; at = null; from = null; touch = false;
  /** @param {any} engine @param {any} box @param {{ building: number, type: string }} o building that does it */
  constructor(engine, box, { building, type }) {
    super(engine, box);
    Object.assign(this, { building, type, runs: RUNS.includes(type), rot: wrap(Math.round((engine.rig.yaw * 2048) / Math.PI) + 2048) });
    // only those with a direction can be turned with keys and ring
    if (!this.runs) this.turn = this.setRot = undefined;
  }

  get order() { return { target: this.building, x: this.at.x, z: this.at.z, dir: this.rot }; }
  settle() {
    const { at, ghost, rot } = this;
    if (!at) return;
    this.code = this.check('wonder', this.order);
    const tone = this.code ? 'bad' : '', a = (rot * Math.PI) / 2048;
    if (this.type !== 'earthquake') ghost.ring('place', at.x, at.z, WONDERS[this.type].r, tone);
    if (!this.runs) return;
    const { w, d, from } = STRIP[this.type], by = (from * d) / 2;
    ghost.rect('way', { w, d, x: Math.round(at.x + Math.sin(a) * by), z: Math.round(at.z + Math.cos(a) * by), rot }, tone, true);
  }
  put(ground) { this.at = { x: mm(ground.x), z: mm(ground.z) }; this.settle(); }
  setRot(rot) { this.rot = wrap(Math.round(rot)); this.settle(); }
  turn(by) { this.setRot(this.rot + by); }

  down(ground, _entity, ev) { this.touch = isTouch(ev); if (ground) { this.from = { ...ground }; this.put(ground); this.box.report(); } return true; }
  move(ground, _entity, ev, pressed) {
    if (!ground) return;
    if (!pressed) { if (ev ? !isTouch(ev) : !this.touch) { this.touch = false; this.put(ground); } return; }
    if (!this.from) return;
    const dx = ground.x - this.from.x, dz = ground.z - this.from.z;
    if (this.runs) { if (Math.hypot(dx, dz) > PULL) this.setRot((Math.atan2(dx, dz) * 2048) / Math.PI); } else this.put(ground);
  }
  up() { if (this.from && !this.touch) this.confirm(); this.from = null; }
  cancel() { this.from = null; }
  confirm() {
    if (!this.at) return;
    this.settle();
    if (this.code) { this.refuse(this.code); return; }
    this.engine.command('wonder', this.order);
    this.box.stop();
  }
  refresh() { this.settle(); }
  info() { return { name: 'wonder', type: this.type, code: this.at ? this.code : '', placed: !!this.at, touch: this.touch, turn: this.runs && this.touch, rot: this.rot, view: wrap(this.rot - Math.round((this.engine.rig.yaw * 2048) / Math.PI)), keep: false, confirm: this.touch, target: 0 }; }
}
