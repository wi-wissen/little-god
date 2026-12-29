// The farewell of land 1 takes over the camera and the world for its last two lines (src/render/ending/farewell.js) and gives them back before
// the end screen opens. After the last line the clear note is heard and the picture stays for a moment.

import { BEATS } from '../render/ending/farewellPlan.js';
import { CALL } from '../render/views/story.js';

/** Seconds the last picture stays after its line; leaving out leaves at once */
export const LINGER = 3.4;
const LAST = 'l1.depart2';

/** Land 7: to the channel while the voice calls and the headland falls (render/views/story.js), then back to the two of them. Land 8: the door with its bolts, the
 *  swing Oda speaks of; at the end the altar, the open door, and the stone. after: only when this line was read just before. Places with metres of the camera from them, and seconds until the next one.
 *  back: a short flight there and back, the game goes on; without it a cut */
const TURNS = {
  black: [{ line: CALL, to: [['Pstrait', 48]] }, { line: /^l7\.out/, after: CALL, to: [['Pstrait', 48, 1.4], ['who:oda', 24]] }],
  lindra: [{ line: /^l8\.bolts$/, to: [['Pgate8', 30]], back: 1 }, { line: /^l8\.letter3$/, to: [['Pswing', 26]], back: 1 }, { line: /^end\.0k$/, to: [['Phorn', 17, 4.4], ['Pgate8', 26]] }, { line: /^end\.0l$/, to: [['Ptable8', 22]] }],
};

export class Farewell {
  /** @param {any} engine @param {() => Promise<any>} [fetch] tests bring their own */
  constructor(engine, fetch = () => import('../render/ending/farewell.js')) { this.engine = engine; this.fetch = fetch; this.stage = null; this.busy = this.failed = false; this.round = 0; this.line = ''; this.left = 0; this.said = ''; /** @type {any[]} */ this.cuts = []; this.wait = 0; }

  /** Once per frame, after the camera of the player has moved. @param {number} dt seconds */
  update(dt) {
    const { hud, sim } = this.engine, d = hud.held && hud.dialog?.scene === 'out' && sim.land === 'beach' ? hud.dialog : null;
    this.turn(hud.dialog?.text ?? '');
    if (this.wait > 0 && (this.wait -= dt) <= 0) this.cut();
    if (d) {
      this.line = d.text; this.left = 0;
      if (!this.stage && !this.busy && !this.failed) this.begin();
      this.stage?.update(dt, BEATS[d.text] ? d.text : '');
    } else if (this.line) this.stop();
    if (this.left > 0) { this.stage?.update(dt, LAST); if ((this.left -= dt) <= 0) this.stop(); }
    if (this.stage?.state === 'failed') { this.stop(); this.failed = true; }
  }

  /** Where the eyes go with a line of the story, and back again after one that does not stop the game. */
  turn(text) {
    if (text === this.said) return;
    this.wait = 0;
    const { sim, tour } = this.engine, last = this.said, at = (n) => (n.startsWith('who:') ? [...sim.all('person')].find((p) => p.named === n.slice(4)) : sim.def.places[n]);
    this.said = text;
    const t = TURNS[sim.land]?.find((o) => o.line.test(text) && (!o.after || o.after.test(last)));
    if (!t || !tour || (t.back && tour.busy)) return;
    // A picture of its own: cut there, and after some seconds to the next one
    if (!t.back) { tour.stop(); this.cuts = t.to.map(([n, dist, s]) => ({ ...at(n), dist, s })).filter((o) => o.x !== undefined); this.cut(); return; }
    tour.show(t.to.map(([n, dist]) => ({ ...at(n), dist })).filter((o) => o.x !== undefined).map(({ x, z, dist }) => ({ x: x / 1000, z: z / 1000, dist })), !!t.back);
  }

  cut() { const c = this.cuts.shift(); this.wait = c?.s ?? 0; if (c) this.engine.rig.lookAt(c.x / 1000, c.z / 1000, { dist: c.dist, instant: true }); }

  /** A line was read to its end (hud.js): if it was the last one and there is something to see, the end screen waits while the note rings out over the water. */
  read(text) { if (text === LAST && this.stage?.state === 'on') { this.left = LINGER; this.line = ''; this.engine.hud.leaving = true; } }

  async begin() {
    const round = ++this.round; this.busy = true;
    try { const { createFarewell } = await this.fetch(); if (round === this.round) this.stage = createFarewell(this.engine.world); } catch (e) { console.warn('[farewell] not staged:', e); this.failed = true; }
    if (round === this.round) this.busy = false;
  }

  /** The world as it was: left out, over, or another game. */
  stop() { this.round++; this.stage?.dispose(); this.stage = null; this.busy = this.failed = false; this.line = ''; this.left = 0; this.engine.hud.leaving = false; }
}
