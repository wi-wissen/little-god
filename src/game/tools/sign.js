// Drawing the sign of a miracle: while this tool is on, the pointer leaves a line and the camera rests (two fingers still move it).

import { recognise } from '../signs.js';
import { hint } from '../hud.js';

/** Ability that has to be bought first */
export const SIGNS_ITEM = 'hand.signs';
export const canSign = (sim, god) => !!sim.options?.free || !!sim.gods[god]?.unlocked.includes(SIGNS_ITEM);

export class SignTool {
  pose = 'point';
  constructor(engine, box) {
    this.engine = engine; this.box = box;
    /** Way in px of the page; ui/hud/SignPad.vue draws it. @type {{ x: number, y: number }[]} */
    this.points = [];
  }
  add(ev) { if (ev) this.points.push({ x: ev.clientX, y: ev.clientY }); }
  down(_ground, _entity, ev) { this.points = []; this.add(ev); return true; }
  move(_ground, _entity, ev, pressed) { if (pressed) this.add(ev); }
  up(_ground, _entity, ev) {
    this.add(ev);
    const found = recognise(this.points), { engine } = this;
    this.points = [];
    if (!found) { hint(engine, 'ui.sign.unknown'); return; }
    const code = engine.sim.check({ type: 'prepare', god: engine.god, miracle: found.key });
    if (code) hint(engine, code); else this.box.prepare(found.key);
  }
  cancel() { this.points = []; }
  info() { return { name: 'sign', type: '', code: '', placed: false, touch: false, turn: false, rot: 0, view: 0, keep: false, confirm: false, target: 0 }; }
  dispose() { this.points = []; }
}
