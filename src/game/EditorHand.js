// The hand in the world editor. It has the same grips as in the game and is driven by the same Input: hold or drag a thing = lift it,
// drag the ground = pull the land, tap = select. With a tool the press belongs to the tool. Nothing here asks the simulation: what the
// hand lets go of becomes an edit of the world (EditorView).

import { SIZE } from '../sim/terrain.js';
import { fitAt, restAt } from './handPlace.js';
import { pickEntity, pickGround, sizeOf, surfaceAt } from './pick.js';

/** Radius around the pointer that still counts, in px */
const REACH = { mouse: 5, touch: 24 };
const LAND = SIZE / 1000, NONE = new Map();
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class EditorHand {
  /** @param {import('./EditorView.js').EditorView} view */
  constructor(view) {
    this.view = view;
    this.pointer = { nx: 0, ny: 0, touch: false, on: false, down: false, idle: 0 };
    /** Under the pointer: ground { x, y, z, s }; entity { x, y, z, s, id (0 for marks without a body), thing (id in the world) } */
    this.ground = this.entity = null;
    /** Entity and thing the press began on */
    this.target = 0; this.on = 0;
    /** '' | 'tool' | 'carry' | 'land', as in HandControl */
    this.act = '';
    /** { id: thing, entity, from: place where the press began, dx, dz: way so far, grip, stay: null (Input asks) } */
    this.carry = null;
    this.start = null;
    this.staying = 0;
    this.at = { x: 256, y: 0, z: 256 };
    this.off = { x: 0, y: 0, z: 0 };
    this.source = 0;
    Object.assign(view.world.hand, { at: this.at, more: NONE, stay: 0 });
  }

  get carrying() { return !!this.carry; }
  /** Never holds goods */
  get loaded() { return false; }
  get tool() { return this.view.tool; }
  /** Escape puts a tool away (Input) */
  setTool(tool) { this.view.setTool(tool); }
  copies() { return false; }
  copyReady() {}
  copy() { return 'pull'; }

  // ---------- pointer (called by Input) ----------

  point(nx, ny, { touch = false } = {}) {
    Object.assign(this.pointer, { nx, ny, touch, on: true, idle: 0 });
    this.look();
    if (this.act === 'tool') this.view.drag(this.ground);
  }
  leave() { if (!this.pointer.down) this.pointer.on = false; }

  look() {
    const { rig, sim, canvas } = this.view, p = this.pointer, ray = this.ray = rig.ray(p.nx, p.ny), pixel = rig.pixel(Math.max(1, canvas.clientHeight)) * REACH[p.touch ? 'touch' : 'mouse'];
    this.ground = pickGround(ray, sim.terrain);
    this.entity = null;
    if (this.carry || this.tool || this.act === 'land') return;
    const hit = pickEntity(ray, sim, { ground: this.ground, slack: pixel }), thing = hit ? this.view.show.thingAt(hit.id) : 0;
    if (thing) { this.entity = { ...hit, thing }; return; }
    // Named places and boats have no body in the simulation
    const mark = this.ground && this.view.markAt(this.ground, Math.max(2, pixel * this.ground.s));
    if (mark) this.entity = { ...this.ground, id: 0, thing: mark };
  }

  /** @returns {'tool'|'thing'|'land'} */
  press() {
    this.pointer.down = true;
    this.target = this.entity?.id ?? 0; this.on = this.entity?.thing ?? 0;
    this.start = this.ground;
    if (this.tool && this.ground) { this.act = 'tool'; this.view.begin(this.ground); return 'tool'; }
    return this.on ? 'thing' : 'land';
  }

  /** The press lasts or moves: lift the thing. */
  begin() {
    const thing = this.view.thing(this.on);
    if (!thing) return false;
    const entity = ['tree', 'rock', 'relic'].includes(thing.kind) ? this.view.sim.get(this.target) : null, { h } = entity ? sizeOf(entity) : { h: 1.5 };
    this.carry = { id: thing.id, kind: thing.kind, entity: entity?.id ?? 0, from: { x: thing.x / 1000, z: thing.z / 1000 }, press: this.start ?? { x: thing.x / 1000, z: thing.z / 1000 }, x: thing.x / 1000, z: thing.z / 1000, grip: thing.kind === 'tree' ? h * 0.45 : h, stay: null };
    this.act = 'carry';
    this.settle();
    this.view.lifted();
    return true;
  }

  end() {
    const { act, carry } = this;
    this.rest();
    if (act === 'tool') this.view.finish(this.ground);
    else if (carry) {
      this.carry = null;
      this.settle();
      this.view.dropped(carry.id, carry.x, carry.z);
    }
  }
  /** A short press selects. @returns {boolean} always a selection, so that a second one flies there */
  tap() { this.rest(); if (!this.view.picked(this.on, this.start)) this.view.select(this.on); return true; }
  /** A second finger or a lost pointer: as if nothing had been done */
  abort() {
    const { act, carry } = this;
    this.rest();
    if (act === 'tool') this.view.cancel();
    if (carry) { this.carry = null; this.settle(); this.view.dropped(carry.id, carry.from.x, carry.from.z); }
  }
  rest() { this.act = ''; this.pointer.down = false; this.pointer.idle = 0; }

  // ---------- every frame ----------

  goal() {
    const { ground: g, entity, carry, view } = this;
    if (carry) return { x: carry.x, y: surfaceAt(view.sim.terrain, carry.x, carry.z) + clamp((g?.s ?? 60) * 0.035, 2.2, 9) + carry.grip, z: carry.z };
    // free: on the line of sight of the pointer
    const s = (entity ?? g)?.s;
    return s === undefined ? null : restAt(this.ray, s, view.sim.terrain);
  }
  /** Glide from here to the next goal instead of jumping. */
  settle() { const g = this.carry && this.goal(); if (!g) this.off = { x: 0, y: 0, z: 0 }; else this.off = { x: this.at.x - g.x, y: this.at.y - g.y, z: this.at.z - g.z }; }

  /** @param {number} dt seconds */
  update(dt) {
    const { pointer: p, view } = this, { hand } = view.world, fade = Math.exp(-dt * 15);
    p.idle += dt;
    if (p.touch && !p.down && p.idle > 0.5) p.on = false;
    if (p.on) this.look();
    if (this.carry && this.ground) {
      const c = this.carry;
      c.x = clamp(c.from.x + this.ground.x - c.press.x, 0, LAND - 0.1); c.z = clamp(c.from.z + this.ground.z - c.press.z, 0, LAND - 0.1);
    }
    for (const k in this.off) this.off[k] *= fade;
    const g = this.goal(), source = this.carry?.id ?? this.entity?.thing ?? 0;
    if (source !== this.source) { this.source = source; if (hand.visible) this.settle(); }
    if (g) for (const k in this.at) this.at[k] = g[k] + this.off[k];
    hand.x = this.at.x; hand.y = this.at.y - (this.carry?.grip ?? 0); hand.z = this.at.z;
    const e = view.rig.eye, spot = (!this.carry && (this.entity ?? this.ground)) || this.at;
    hand.mark = spot; hand.free = !this.carry; hand.fit = this.carry ? 1 : fitAt(p.nx, p.ny, Math.hypot(this.at.x - e.x, this.at.y - e.y, this.at.z - e.z), view.rig.camera);
    hand.holding = this.carry?.entity ?? 0;
    hand.pose = this.tool ? 'point' : this.carry || this.act === 'land' ? 'grab' : 'open';
    hand.cursor = !this.carry && hand.pose !== 'grab' ? p : null;
    hand.visible = !!g && (p.on || !!this.carry);
  }
}
