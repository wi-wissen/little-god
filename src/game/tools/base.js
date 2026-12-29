// Common parts of the tools that draw something on the ground.

import { SIZE } from '../../sim/terrain.js';
import { surfaceAt } from '../pick.js';
import { hint } from '../hud.js';
import { Ghost } from './ghost.js';

export const isTouch = (ev) => ev?.pointerType === 'touch';
/** Metres → mm on the land. */
export const mm = (m) => Math.max(0, Math.min(SIZE - 1, Math.round(m * 1000)));

export class GroundTool {
  pose = 'point';
  keep = false;
  constructor(engine, box) {
    this.engine = engine;
    this.box = box;
    this.ghost = new Ghost(engine.world, (x, z) => surfaceAt(engine.sim.terrain, x, z));
  }

  get sim() { return this.engine.sim; }
  /** Error code of a command, '' if it would be accepted now. */
  check(type, data) { return this.sim.check({ type, god: this.engine.god, ...data }) ?? ''; }
  refuse(code) { hint(this.engine, code || 'err.unknown'); }
  dispose() { this.ghost.dispose(); }
}
