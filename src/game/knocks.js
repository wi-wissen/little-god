// Two knocks, a short one, a small pause, one more (docs/kampagne/heimkehr/v2/drehbuch.md): Oda and Mira on the wood of the cart, the thumb of Tezca on the stone,
// Mira under the table and whoever answers. The line on the card waits for them: the voice begins after the thumb, and the story goes on after the answer.

import clips from '../audio/clips.json';

/** Seconds between the first and the second knock, the same everywhere: that is how they recognise each other */
export const PAUSE = 0.65;
const twice = (at, key, gain, rate) => [[at, key, gain, rate], [at + PAUSE, key, gain, rate]];
/** Line → knocks [second, clip of audio/clips.json, gain, pitch]; first: before the line is spoken, else after it. lasts: seconds in all */
export const KNOCKS = {
  'l3.window4': { hits: [...twice(0.1, 'wood', 0.5, 0.9), ...twice(1.8, 'wood', 0.42, 1.06)], lasts: 3.3 },
  'end.0l': { first: 1, hits: twice(0.2, 'stone', 0.6, 0.72), lasts: 1.5 },
  'end.n9': { hits: [...twice(0.1, 'wood', 0.5, 1.02), ...twice(2.2, 'wood', 0.55, 0.7)], lasts: 4 },
};
/** Without a recorded voice: seconds until a line has been read */
const read = (hud) => 5 + (hud.dialog?.more ? 0 : 1);

export class Knocks {
  /** @param {any} engine @param {() => void} next goes on to the next line */
  constructor(engine, next) { this.engine = engine; this.next = next; this.clear(''); }
  clear(id) { this.id = id; this.age = 0; this.t = -1; this.go = false; if (this.engine.world) this.engine.world.knock = null; }

  /** The line on the card, if it is one of these */
  get plan() { const { text } = this.engine.hud.dialog ?? {}; return typeof text === 'string' && Object.hasOwn(KNOCKS, text) ? KNOCKS[text] : null; }

  /** Once per frame. @param {number} dt real seconds, below PAUSE */
  update(dt) {
    const { hud, sound, world } = this.engine, line = hud.dialog, id = this.plan ? line.id : '';
    if (id !== this.id) { this.clear(id); for (const [, key] of this.plan?.hits ?? []) sound?.mix?.load(clips[key].bank); }
    const p = this.plan; if (!p || hud.paused || (hud.ending && !hud.staged)) return;
    this.age += dt;
    if (this.t < 0) { if (!p.first && (sound?.speech?.speaking || this.age < read(hud))) return; this.t = 0; }
    const from = this.t; this.t += dt;
    for (const [at, key, gain, rate] of p.hits) if (at >= from && at < this.t) sound?.mix?.play(key, null, gain, { gap: 0.05, priority: 4, rate });
    world.knock = { text: line.text, t: this.t, hits: p.hits.map(([at]) => at) };
    if (this.go && this.t >= p.lasts) { this.go = false; this.next(); }
  }
  /** Is the voice to wait, because somebody knocks first? */
  get early() { const p = this.plan; return !!p?.first && (this.id !== this.engine.hud.dialog.id || this.t < p.lasts); }
  /** The voice has said the line. @returns {boolean} true: there is something to hear yet, afterwards it goes on by itself */
  after() {
    const p = this.plan; if (!p || p.first || this.t >= p.lasts) return false;
    if (this.t < 0) this.t = 0;
    this.go = true; return true;
  }
}
/** How strongly the wood jumps just now, 0 … 1. @param {any} knock world.knock @param {string} text of the line */
export function jolt(knock, text) {
  if (knock?.text !== text) return 0;
  let k = 0; for (const at of knock.hits) { const d = knock.t - at; if (d > 0 && d < 0.42) k = Math.max(k, Math.sin((d / 0.42) * Math.PI)); }
  return k;
}
