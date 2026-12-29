// The ghost hand (bought): while this tool is on, a swipe pushes loose things away instead of taking hold of them. The camera
// rests then for the first pointer; two fingers, keys and the other mouse buttons still move it.

import { HAND } from '../../sim/data/hand.js';
import { GroundTool, mm } from './base.js';

const G = HAND.ghost;
/** The swipe catches things this close to the pointer (mm) */
const NEAR = 2500;
/** At most so many things per movement, and the same one again only after this many ticks */
const MOST = 5, AGAIN = 4;

export class PushTool extends GroundTool {
  constructor(engine, box) {
    super(engine, box);
    this.pressed = false; this.told = false;
    /** @type {Map<number, number>} thing → tick of its last push */
    this.done = new Map();
  }
  get pose() { return this.pressed ? 'slap' : 'open'; }

  down() { this.pressed = true; this.told = false; this.done.clear(); return true; }
  move(ground, entity, ev, pressed) {
    if (!pressed || !ground || !ev) return;
    const { sim, engine } = this, hand = engine.handControl, v = hand.flick(ev.timeStamp), vx = Math.round(v.vx * 100), vz = Math.round(v.vz * 100);
    if (!vx && !vz) return;
    const x = mm(hand.spot.x), z = mm(hand.spot.z), list = new Set([...(entity ? [entity] : []), ...sim.near(mm(ground.x), mm(ground.z), NEAR)]);
    let left = MOST;
    for (const e of list) {
      if (!left || !G.kinds.includes(e.kind) || Math.hypot(e.x - x, e.z - z) > G.reach - 500 || sim.tick - (this.done.get(e.id) ?? -AGAIN) < AGAIN + (engine.net?.state.delay ?? 0)) continue;
      // the place of the hand is on its way: only the simulation still thinks it is far
      const code = this.check('push', { target: e.id, vx, vz });
      if (code === 'err.influence' && !this.told) { this.told = true; this.refuse(code); }
      if (code && code !== 'err.hand.far') continue;
      hand.report();
      engine.command('push', { target: e.id, vx, vz });
      this.done.set(e.id, sim.tick);
      left--;
    }
  }
  up() { this.pressed = false; }
  cancel() { this.pressed = false; }
  info() { return { name: 'push', type: '', code: '', placed: false, touch: false, turn: false, rot: 0, view: 0, keep: false, confirm: false, target: 0 }; }
}
