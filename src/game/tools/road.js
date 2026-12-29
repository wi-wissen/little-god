// Roads: drag a line; the eraser takes them away.

import { ROAD } from '../../sim/data/nav.js';
import { BUILDINGS } from '../../sim/data/buildings.js';
import { WALL } from '../../sim/data/influence.js';
import { M, rotate } from '../../sim/fixed.js';
import { GroundTool, mm } from './base.js';
import { angleOf, snapToRoadEnd } from './snap.js';

/** Shorter lines are a slip of the hand (mm) */
const SHORT = 2 * M;
/** Radius of the eraser and way between two strokes of it (mm) */
const RUBBER = 3 * M, STEP = 2 * M;

/** A wall joins the end of another one within this distance (mm) */
const JOIN = 3 * M;

const info = (name, code, placed) => ({ name, type: '', code, placed, touch: false, turn: false, rot: 0, keep: false, confirm: false, target: 0 });

export class RoadTool extends GroundTool {
  /** Command, and the longest and shortest line (mm) */
  command = 'road'; most = ROAD.maxLength; least = SHORT; half = ROAD.half;
  from = null; to = null; code = '';

  /** The line in pieces that the simulation accepts. */
  pieces() {
    const { from: a, to: b } = this, n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (this.most - 100))), at = (i) => ({ x: Math.round(a.x + ((b.x - a.x) * i) / n), z: Math.round(a.z + ((b.z - a.z) * i) / n) });
    return Array.from({ length: n }, (_, i) => { const p = at(i), q = at(i + 1); return { x0: p.x, z0: p.z, x1: q.x, z1: q.z, ...this.more }; });
  }
  get length() { return this.from && this.to ? Math.hypot(this.to.x - this.from.x, this.to.z - this.from.z) : 0; }

  /** Joins on to what is there. */
  snap(ground) { return snapToRoadEnd(this.sim, mm(ground.x), mm(ground.z)); }

  settle() {
    const { from: a, to: b, length } = this;
    if (!a || length < this.least) { this.code = ''; this.ghost.hide('line'); return; }
    this.code = this.pieces().map((p) => this.check(this.command, p)).find(Boolean) ?? '';
    this.ghost.rect('line', { x: Math.round((a.x + b.x) / 2), z: Math.round((a.z + b.z) / 2), w: 2 * this.half, d: Math.round(length), rot: angleOf(b.x - a.x, b.z - a.z) }, this.code ? 'bad' : 'ok');
  }
  mark(p) { this.ghost.ring('start', p.x, p.z, this.half, ''); }

  down(ground) { if (ground) { this.from = this.to = this.snap(ground); this.mark(this.from); } return true; }
  move(ground, _entity, _ev, pressed) {
    if (!ground) return;
    const p = this.snap(ground);
    this.mark(p);
    if (!pressed || !this.from) return;
    this.to = p;
    this.settle();
  }
  up() {
    if (this.length >= this.least) { this.settle(); if (this.code) this.refuse(this.code); else for (const p of this.pieces()) this.engine.command(this.command, p); }
    this.cancel();
  }
  cancel() { this.from = this.to = null; this.settle(); }
  refresh() { if (this.from) this.settle(); }
  info() { return info('road', this.code, !!this.from); }
}

/** Walls are drawn like roads; a new one begins at the end of the last. */
export class WallTool extends RoadTool {
  command = 'wall'; most = WALL.maxLength; least = WALL.minLength; half = 1500;
  constructor(engine, box, { type = 'wall' } = {}) { super(engine, box); this.type = type; this.more = { building: type }; }
  snap(ground) {
    const x = mm(ground.x), z = mm(ground.z);
    let best = { x, z }, near = JOIN;
    for (const b of this.sim.near(x, z, WALL.piece + JOIN, 'building')) {
      if (!BUILDINGS[b.type].line) continue;
      for (const s of [-1, 1]) {
        const o = rotate(Math.round((s * (b.w - WALL.lap)) / 2), 0, b.rot), far = Math.hypot(b.x + o.x - x, b.z + o.z - z);
        if (far < near) { near = far; best = { x: b.x + o.x, z: b.z + o.z }; }
      }
    }
    return best;
  }
  info() { return { ...info('wall', this.code, !!this.from), type: this.type }; }
}

export class EraseTool extends GroundTool {
  last = null;

  rub(x, z, first) {
    const { last } = this;
    if (last && Math.hypot(x - last.x, z - last.z) < STEP) return;
    this.last = { x, z };
    const cmd = { x, z, r: RUBBER }, code = this.check('unroad', cmd);
    if (!code) this.engine.command('unroad', cmd); else if (first) this.refuse(code);
  }
  show(ground) { if (ground) this.ghost.ring('rub', mm(ground.x), mm(ground.z), RUBBER, 'bad'); }

  down(ground) { this.last = null; this.show(ground); if (ground) this.rub(mm(ground.x), mm(ground.z), true); return true; }
  move(ground, _entity, _ev, pressed) { this.show(ground); if (ground && pressed) this.rub(mm(ground.x), mm(ground.z), false); }
  up() { this.last = null; }
  info() { return info('unroad', '', false); }
}
