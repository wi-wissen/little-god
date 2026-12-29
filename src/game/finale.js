// The end of the story takes over the camera and the world (src/render/ending) and gives them back when the player goes on. Its models are
// fetched as soon as the land is won and only the last deed is missing, and prepared in small steps while the game goes on.

import { sideOf } from '../sim/systems/goals/actions.js';
import { isUntold } from './epilogue.js';

/** Which end is near, by what was written down when the last door opened (lands/lindra, record)? '' as long as the land is not decided or when its story has no ending. @param {any} sim @param {number} god */
export function nearEnd(sim, god) {
  return sim?.sys?.goals?.result === 'won' && isUntold(sim) ? sideOf({ god: { alignment: sim.sys.goals.own?.nature ?? sim.gods[god].alignment } }) : '';
}
/** Seconds between two looks at that */
const LOOK = 1;

export class Finale {
  /** @param {any} engine @param {() => Promise<any>} [fetch] tests bring their own */
  constructor(engine, fetch = () => import('../render/ending/index.js')) { this.engine = engine; this.fetch = fetch; this.way = ''; this.stage = null; this.failed = false; this.soon = ''; this.look = 0; /** The curtain is closed and has been drawn so: no need to draw what is behind it */ this.black = this.shut = false; }

  /** Once per frame, after the camera of the player has moved. */
  update(dt) {
    const shut = this.black; this.show(dt); const dark = this.stage?.state === 'on' && this.stage.dark >= 1; this.black = dark && (this.shut || shut); this.shut = dark;
  }
  show(dt) {
    const { engine } = this, { hud } = engine, way = engine.net ? '' : hud.ending;
    if (way !== this.way) {
      if (way && this.soon === way && !this.failed) { this.way = way; this.soon = ''; this.stage?.go(); } else { this.stop(); this.way = way; if (way) this.begin(way); }
    } else if (!way && !engine.net && (this.look -= dt) <= 0) {
      this.look = LOOK; const soon = nearEnd(engine.sim, engine.god);
      if (soon !== this.soon) { this.stop(); this.soon = soon; if (soon) this.begin(soon); }
    }
    if (!this.stage) return;
    if (!way) { this.stage.update(dt, '', !!(hud.held || hud.paused || hud.dialog?.scene)); if (this.stage.state === 'failed') this.drop(); return; }
    const line = ['end', 'after'].includes(hud.dialog?.scene) ? hud.dialog.text : '';
    this.stage.update(dt, line);
    if (this.stage.state === 'failed') { this.drop(); hud.staged = true; } else if (this.stage.state === 'on') hud.staged = true;
  }

  /** For the end that has come (this.way) or for one that is near (this.soon) */
  async begin(way) {
    const wanted = () => (this.way || this.soon) === way && !this.stage;
    try { const { createEnding } = await this.fetch(); if (wanted()) this.stage = createEnding(this.engine.world, way, { ahead: !this.way }); } catch (e) { console.warn('[ending] not staged:', e); if (wanted()) { this.failed = true; if (this.way) this.engine.hud.staged = true; } }
  }
  drop() { this.stage.dispose(); this.stage = null; this.failed = true; }

  /** The world as it was. */
  stop() { this.stage?.dispose(); this.stage = null; this.way = this.soon = ''; this.failed = false; this.engine.hud.staged = false; }
}
