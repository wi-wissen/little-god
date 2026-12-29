// What the plain hand can do besides grabbing: stroke and hold the own creature, and pull the flag of a waiting group
// inwards (welcome) or outwards (send away). It also shows what an order to the selected platoon would mean.

import { townOf } from '../../sim/town.js';
import { surfaceAt } from '../pick.js';
import { hint } from '../hud.js';
import { mm } from './base.js';
import { StrokeTool } from './creature.js';
import { OrderPreview } from './army.js';
import { Ghost } from './ghost.js';

/** The flag must come this much nearer to the town or go this much farther away (m) */
const SWAY = 4;

export class AmbientTool extends StrokeTool {
  /** Gives way to a miracle in the hand */
  ambient = true;
  constructor(engine) {
    super(engine);
    this.ghost = new Ghost(engine.world, (x, z) => surfaceAt(engine.sim.terrain, x, z));
    this.preview = new OrderPreview(engine, this.ghost);
    /** Id of the group whose flag is held */
    this.flag = 0; this.answer = '';
  }
  get pose() { return this.flag ? 'grab' : super.pose; }

  /** Where the flag would go: accept, decline or '' (not far enough). */
  judge(ground) {
    const { sim, god } = this.engine, g = sim.get(this.flag), t = townOf(sim, god);
    if (!g || !t || !ground) return '';
    const far = (x, z) => Math.hypot(x - t.x / 1000, z - t.z / 1000), way = far(ground.x, ground.z) - far(g.x / 1000, g.z / 1000);
    return way < -SWAY ? 'accept' : way > SWAY ? 'decline' : '';
  }
  down(ground, entity, ev) {
    if (entity?.kind !== 'group' || entity.god !== this.engine.god) return super.down(ground, entity, ev);
    this.flag = entity.id; this.answer = '';
    return true;
  }
  move(ground, entity, ev, pressed) {
    if (!this.flag) {
      super.move(ground, entity, ev, pressed);
      if (pressed) this.preview.hide(); else this.preview.move(ground, entity, this.engine.handControl.pointer.touch);
      return;
    }
    if (!pressed || !ground) return;
    this.answer = this.judge(ground);
    // one fine hoop until it means something, two for welcome, stripes for no: gold and green alone look the same to some
    this.ghost.ring('flag', mm(ground.x), mm(ground.z), 2500, { accept: 'ok', decline: 'bad' }[this.answer] ?? '', this.answer ? 1 : 0.4, { accept: 2, decline: 0 }[this.answer] ?? 1);
  }
  up(ground, entity, ev) {
    const { flag, engine } = this;
    if (!flag) { super.up(ground, entity, ev); return; }
    const answer = this.judge(ground);
    this.cancel();
    if (!answer) { engine.hud.selected = flag; return; }
    const code = engine.sim.check({ type: answer, god: engine.god, target: flag });
    if (code) hint(engine, code); else engine.command(answer, { target: flag });
  }
  cancel() { super.cancel(); this.flag = 0; this.answer = ''; this.ghost.hide('flag'); }
  refresh() { const { ground, entity, pointer: p } = this.engine.handControl; if (p.down || !p.on) this.preview.hide(); else this.preview.move(ground, entity?.entity ?? null, p.touch); }
  dispose() { this.letGo(); this.preview.hide(); this.ghost.dispose(); }
}
