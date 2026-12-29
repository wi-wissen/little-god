// Owns renderer, scene and camera; draws the simulation through the views. Reads the simulation, never changes it.

import * as T from 'three';
import { LAND, VIEW_NAMES, VIEWS } from './views/index.js';
import { Interpolator } from './interpolate.js';
import { AlignMap } from './alignMap.js';
import { globalAlign } from './kit/material.js';
import { Finish, partsOf } from './finish.js';
import { hungAt } from './hang.js';
import { airOf } from './inHand.js';
import { release, watch } from './tether.js';
import { createGpuTimer } from './gpuTimer.js';
import { gpuName } from './quality.js';

export class World {
  /** @param {HTMLCanvasElement} canvas @param {import('../sim/sim.js').Sim} sim @param {any} quality @param {number} [god] of the player before this picture */
  constructor(canvas, sim, quality, god = 0) {
    const parts = partsOf(quality), twice = !!parts && (!!parts.shade || !!parts.glow || !!parts.tone);
    // With a finish the soft edges belong to its own picture, the screen needs none
    watch();
    this.renderer = new T.WebGLRenderer({ canvas, antialias: quality.antialias && !twice });
    this.renderer.shadowMap.enabled = quality.shadows;
    this.renderer.shadowMap.type = T.PCFShadowMap;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.scene = new T.Scene();
    this.finish = parts && new Finish(this.renderer, this.scene, parts, quality.antialias);
    this.camera = new T.PerspectiveCamera(40, 1, 0.5, 2500);
    this.quality = quality;
    this.sim = sim;
    this.god = god;
    this.interp = new Interpolator(sim);
    this.time = 0;
    /** Share of the resolution, see game/pace.js */
    this.scale = 1; this.size = [1, 1];
    /** Takes the times (game/meter.js), set by the Engine. @type {any} */ this.meter = null; this.gpu = gpuName();
    this.align = new AlignMap();
    this.align.update(sim, 0, true, god);
    /** The visible hand; HandControl writes it every frame before drawing. */
    this.hand = { x: 256, y: 0, z: 256, pose: 'open', holding: 0, visible: false };
    /** Where the camera flies to, if it does: set by who holds it. @type {() => { x: number, y: number, z: number } | null} */ this.arrival = () => null;
    this.ctx = { god, scene: this.scene, camera: this.camera, renderer: this.renderer, quality, sim, world: this, align: this.align, hand: this.hand };
    /** While the end of the campaign is staged (ending/): its time of day, goodness, weather and free places; else null */
    this.staged = null; this.hidden = [];
    /** Views that sleep while an ending is staged, and what stays in sight: the land */
    this.games = new Set(); this.land = new Set(this.scene.children);
    this.views = VIEWS.map((create) => { const had = new Set(this.scene.children), view = create(this.ctx); if (!LAND.has(create)) this.games.add(view); else for (const o of this.scene.children) if (!had.has(o)) this.land.add(o); return view; });
  }

  resize(w, h) {
    this.size = [w, h];
    this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, this.quality.maxPixelRatio) * this.scale);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  /** Draw with fewer or more pixels, from the next picture on. @param {number} scale 0 … 1 */
  setScale(scale) { if (scale === this.scale) return; this.scale = scale; this.resize(this.size[0], this.size[1]); }

  setSim(sim, god = this.god) { this.sim = this.ctx.sim = sim; this.god = this.ctx.god = god; this.interp = new Interpolator(sim); this.align.update(sim, 0, true, god); for (const v of this.views) v.rebuild?.(); }

  /** Clear the land for the staging of an ending, or give it back. @param {null | { phase: number, align: number, weather: any, clears(x: number, z: number): boolean, hand?: any, heart?: any }} on hand, heart: of the staging, where a heartbeat shines */
  stage(on) {
    if (on && !this.staged) { this.hidden = this.scene.children.filter((o) => o.visible && !this.land.has(o) && o.userData.ending !== true); for (const o of this.hidden) o.visible = false; }
    if (!on && this.staged) { for (const o of this.hidden) o.visible = true; this.hidden = []; }
    this.staged = on; this.sleeping = on ? this.games : null;
    this.align.hold(on ? on.align : null, this.sim, this.god);
  }

  /** After each step of the simulation. */
  stepped() { this.interp.step(); for (const e of this.sim.events) for (const v of this.views) v.event?.(e); }
  /** Something has happened that the picture shows. */
  tell(e) { for (const v of this.views) v.event?.(e); }

  /** What the player's hand holds follows the hand in the same frame. */
  pos(id, alpha) {
    // Things in the paws of a creature (views/creatures.js)
    const at = this.ctx?.world.attached?.get(id), { hand } = this;
    if (at) return at;
    // Further things in the hand of the player (HandControl), and what it has just let go (game/handAhead.js)
    const more = hand.more?.get(id) ?? hand.loose?.get(id);
    const mine = more ?? (id === hand.holding && id ? hand : null);
    if (!mine) return this.interp.pos(id, alpha);
    const e = this.sim?.get(id);
    return { x: mine.x, y: e && airOf(hand, e) === 'held' ? hungAt(mine, e, this.sim) : mine.y, z: mine.z };
  }

  /** @param {number} dt seconds @param {number} alpha share of the next step 0 … 1 */
  frame(dt, alpha) {
    const { meter } = this, from = performance.now(), timer = meter?.open ? (this.timer ??= createGpuTimer(this.renderer) ?? { begin() {}, end() {}, take() {}, dispose() {} }) : null;
    this.lay(dt, alpha);
    const laid = performance.now();
    timer?.take((ms) => meter.add('gpu', ms)); timer?.begin();
    if (this.finish) this.finish.render(this.camera, this); else this.renderer.render(this.scene, this.camera);
    timer?.end();
    if (meter) { meter.add('lay', laid - from); meter.add('draw', performance.now() - laid); }
  }

  /** Everything where it belongs, without drawing. */
  lay(dt, alpha) {
    this.time += dt;
    this.align.update(this.sim, dt, false, this.god);
    globalAlign.value = this.staged?.align ?? AlignMap.of(this.sim.gods[this.god]);
    const f = { dt, time: this.time, alpha, sim: this.sim, pos: (id) => this.pos(id, alpha) };
    const { meter } = this;
    if (meter?.open) this.views.forEach((v, i) => { if (!v.update || this.sleeping?.has(v)) return; const from = performance.now(); v.update(f); meter.view(VIEW_NAMES[i], performance.now() - from); });
    else for (const v of this.views) if (!this.sleeping?.has(v)) v.update?.(f);
    this.finish?.prepareFrame(this);
  }

  /** Before the first picture: everything is laid out once, then the programs of all that is visible are compiled at the same time instead of one after the other while
   *  drawing. The browser stays awake meanwhile. @param {number} [patience] ms */
  async warm(patience = 10_000) {
    this.lay(0, 0);
    // Three.js would take what is hidden as well, more than twice as many. The lights come from the scene itself
    const { scene } = this, seen = { traverse: (f) => scene.traverseVisible(f), traverseVisible() {} };
    let timer;
    await Promise.race([Promise.all([this.renderer.compileAsync(/** @type {any} */ (seen), this.camera, scene), ...(this.finish?.compile() ?? [])]), new Promise((done) => { timer = setTimeout(done, patience); })]);
    clearTimeout(timer);
  }

  /** A greeting of a god (views/hands.js). */
  greet(god, key) { for (const v of this.views) v.greet?.(god, key); }

  dispose() { this.timer?.dispose(); for (const v of this.views) v.dispose?.(); this.finish?.dispose(); this.renderer.dispose(); release(); this.renderer.forceContextLoss(); }
}
