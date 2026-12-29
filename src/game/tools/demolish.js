// Pulling buildings down: tap one, then confirm.

import { GroundTool } from './base.js';

export class DemolishTool extends GroundTool {
  target = 0;

  building(id = this.target) { const b = this.sim.get(id); return b?.kind === 'building' ? b : null; }
  mark() { const b = this.building(); if (b) this.ghost.rect('foot', b, 'bad'); else { this.target = 0; this.ghost.hide('foot'); } }

  down() { return true; }
  move(_ground, entity) {
    // a hint of what would be hit
    if (entity?.kind === 'building' && entity.id !== this.target) this.ghost.rect('hover', entity, ''); else this.ghost.hide('hover');
  }
  up(_ground, entity) {
    if (entity?.kind !== 'building') { this.choose(0); return; }
    const code = this.check('demolish', { target: entity.id });
    if (code) { this.refuse(code); this.choose(0); } else this.choose(entity.id);
    this.box.report();
  }
  choose(id) { this.target = id; this.ghost.hide('hover'); this.mark(); }
  confirm() {
    if (!this.building()) return;
    this.engine.command('demolish', { target: this.target });
    this.choose(0);
  }
  refresh() { this.mark(); }
  info() { return { name: 'demolish', type: this.building()?.type ?? '', code: '', placed: !!this.target, touch: false, turn: false, rot: 0, keep: false, confirm: !!this.target, target: this.target }; }
}
