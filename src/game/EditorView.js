// World editor: shows a world with the picture, camera and pointers of the game and lets tools work on it. The simulation it shows
// never ticks (sim/editor/show.js). Every finished action is one step of the History, which belongs to the caller and outlives the view.
//
// Tools: { kind: 'brush', name: 'land'|'raise'|'lower'|'smooth'|'level'|'shore'|'river'|'path'|'road'|'wipe', r (m), strength, dry }
//        { kind: 'put', what: { kind, god?, … } }   one thing where the press ends
//        { kind: 'sow', what: 'tree'|'rock', species?, r }   { kind: 'clear', r }   while the press lasts
// null: the plain hand, which lifts, moves and selects.

import { World } from '../render/World.js';
import { pickQuality } from '../render/quality.js';
import { check } from '../sim/editor/check.js';
import { change, clear, homeOf, move, place, remove, sow, thingOf, turn } from '../sim/editor/edit.js';
import { PAINTS, Stroke, lay } from '../sim/editor/ground.js';
import { footprints, planOf, reachOf } from '../sim/editor/plans.js';
import { Show } from '../sim/editor/show.js';
import { ofScript } from '../sim/editor/starts.js';
import { SIZE } from '../sim/terrain.js';
import { overlaps } from '../sim/work/shape.js';
import { CameraRig } from './CameraRig.js';
import { EditorHand } from './EditorHand.js';
import { EditorMarks, GOLD, GREEN, RED, circle, edgeOf } from './editorMarks.js';
import { Input } from './Input.js';
import { FaultGuard, frameTimes } from './loop.js';

/** A brush works in beats of this length (s), so it is as strong on a slow computer; at most so many per picture */
const BEAT = 0.05, BEATS = 8;
/** Per beat and step of strength: mm, permille */
const LAND = 130, RAISE = 55, SMOOTH = 70, LEVEL = 50, SHORE = 60;
/** After so many ms of rest the world is checked */
const CHECK_MS = 500;
/** Painted ground is laid out anew at most this often while drawing (ms) */
const PAINT_MS = 250;
/** These tools stay in the hand after use */
const STAYS = new Set(['tree', 'rock']);
const mm = (v) => Math.round(v * 1000);

export class EditorView {
  /**
   * @param {HTMLCanvasElement} canvas @param {import('../sim/editor/edit.js').History} history
   * @param {{ names?: HTMLElement, labelOf?: (thing: any) => string, view?: any, on?: { change?: () => void, select?: (id: number) => void, tool?: () => void, problems?: (list: any[]) => void, refused?: (code: string) => void, broken?: (e: Error) => void } }} [o]
   *   names: element over the canvas for the names; view: camera() of an earlier view
   */
  constructor(canvas, history, { names, labelOf = (t) => t.name, view, on = {} } = {}) {
    this.canvas = canvas; this.history = history; this.on = on; this.labelOf = labelOf;
    this.show = new Show(history.world, history.grids);
    if (history.grids.paint.some(Boolean)) this.show.paint();
    this.world = new World(canvas, this.sim, pickQuality());
    // The own town wishes for nothing here (views/wish.js)
    this.world.quiet = true;
    /** What Input knows as the engine: god, tools, HUD */
    this.god = 0; this.tools = null; this.hud = null;
    this.tool = null; this.selected = 0;
    /** Somebody waits for a tap on a place: { answer, nameIn } */
    this.asking = null;
    /** Running press of a tool: { stroke, last: [x, z] in mm, y: height at its beginning, time, from: world before } */
    this.work = null;
    this.onResize = () => this.world.resize(canvas.clientWidth, canvas.clientHeight);
    this.observer = new ResizeObserver(this.onResize);
    this.observer.observe(canvas);
    this.onResize();
    this.rig = new CameraRig(this.world.camera, () => this.sim.terrain, () => this.sim);
    this.world.arrival = () => this.rig.arrival();
    this.marks = new EditorMarks(this.world, names);
    this.handControl = new EditorHand(this);
    this.input = new Input(canvas, this);
    this.look(view);
    this.refreshNames();
    this.laid = 0; this.checkAt = 1;
    this.guard = new FaultGuard();
    this.last = performance.now();
    this.loop = (now) => { this.raf = requestAnimationFrame(this.loop); this.guard.run('editor', () => this.frame(now), (fatal) => { if (fatal) { cancelAnimationFrame(this.raf); on.broken?.(this.guard.fatal); } }); };
    this.raf = requestAnimationFrame(this.loop);
  }

  get sim() { return this.show.sim; }
  thing(id) { return thingOf(this.history.world, id); }

  // ---------- camera ----------

  camera() { const { x, z, dist, yaw, pitch } = this.rig; return { x, z, dist, yaw, pitch }; }
  look(view) {
    if (view && Object.values(view).every(Number.isFinite)) { this.rig.yaw = view.yaw; this.rig.pitch = view.pitch; this.rig.lookAt(view.x, view.z, { dist: view.dist, instant: true }); return; }
    const home = homeOf(this.history.world) ?? { x: SIZE / 2, z: SIZE / 2 };
    this.rig.lookAt(home.x / 1000, home.z / 1000, { dist: 120, instant: true });
  }
  fly(x, z) { this.rig.lookAt(x / 1000, z / 1000, { dist: Math.min(this.rig.dist, 110) }); }

  // ---------- steps ----------

  /** Take over a new world as one step. @param {any} world @param {any} [patch] of a stroke */
  commit(world, patch = null) {
    if (!this.history.add(world, patch)) return false;
    this.renew(patch);
    return true;
  }
  /** Show the state of the history. */
  renew(patch = null) {
    const { history: h, show } = this;
    if (show.world !== h.world) { if (show.setWorld(h.world)) { if (patch?.paint) show.paint(); this.world.setSim(this.sim); } } else show.ground();
    if (patch?.paint) show.paint();
    this.settle();
    if (this.selected && !this.thing(this.selected)) this.select(0);
    this.refreshNames();
    this.outline();
    this.checkAt = performance.now() + CHECK_MS;
    this.on.change?.();
  }
  /** Everything stands where the simulation says, without gliding there. */
  settle() { this.show.poke(); this.world.interp.step(); this.world.interp.step(); }
  undo() { this.cancel(); const s = this.history.undo(); if (s) this.renew(s.patch); }
  redo() { this.cancel(); const s = this.history.redo(); if (s) this.renew(s.patch); }

  change(id, patch) { this.commit(change(this.history.world, id, patch)); }
  turn(id, by) { this.commit(turn(this.history.world, id, by)); }
  remove(id) { this.commit(remove(this.history.world, [id])); }
  /** Name, style, weather … of the world itself */
  setLand(patch) { this.commit({ ...this.history.world, ...patch }); }

  check() { this.checkAt = 0; const list = check(this.history.world, this.sim); this.on.problems?.(list); return list; }

  // ---------- selection and moving ----------

  select(id) { if (id !== this.selected) { this.selected = id; this.on.select?.(id); this.refreshNames(); } this.outline(); }
  /** A right click has no meaning here. */
  order() {}
  /** A place or boat close to a point on the ground (metres) */
  markAt(ground, reach) {
    let best = 0, least = reach;
    for (const t of this.history.world.things) if (['place', 'prop', 'guest'].includes(t.kind) && !this.aside(t)) { const d = Math.hypot(t.x / 1000 - ground.x, t.z / 1000 - ground.z) - (t.kind === 'prop' ? 1.5 : 0); if (d < least) { least = d; best = t.id; } }
    return best;
  }
  lifted() { this.settle(); this.marks.chosen.hide(); }
  dropped(id, x, z) {
    const thing = this.thing(id);
    this.marks.brush.hide();
    if (!this.commit(move(this.history.world, id, mm(x), mm(z)))) this.settle();
    if (thing) this.select(id);
  }

  /** The next tap answers with a town, thing or place of the world instead of selecting it; free ground becomes a place with a name.
   *  @param {((name: string) => void)|null} answer null: nobody waits any more @param {(thing: any) => string} [nameIn] '' when a thing cannot be the answer
   *  @param {boolean} [towns] only a town will do */
  pick(answer, nameIn = (t) => t.name ?? '', towns = false) { this.setTool(null); this.select(0); this.asking = answer && { answer, nameIn, towns }; this.refreshNames(); }
  /** @param {number} id thing under the tap @param {any} ground @returns {boolean} was somebody waiting for it? */
  picked(id, ground) {
    const { asking } = this, thing = id ? this.thing(id) : null;
    if (!asking) return false;
    if (asking.towns && thing?.kind !== 'town') return true;
    let name = thing ? asking.nameIn(thing) : '';
    if (!name) {
      if (!ground) return true;
      const put = place(this.history.world, { kind: 'place', x: mm(ground.x), z: mm(ground.z) });
      if (put.code) { this.on.refused?.(put.code); return true; }
      this.commit(put.world);
      name = this.thing(put.id).name;
    }
    this.asking = null; this.refreshNames();
    asking.answer(name);
    return true;
  }
  /** Picture of the world as it is seen now, for the file that is given away. @returns {Promise<Uint8Array|null>} JPEG */
  async picture(wide = 640, high = 360) {
    const { canvas } = this, paper = document.createElement('canvas'), pen = paper.getContext('2d'), k = Math.min(canvas.width / wide, canvas.height / high);
    paper.width = wide; paper.height = high;
    // Names, lines and the hand are not part of the world. What WebGL has drawn is only there until the browser shows it
    const { chosen, brush, pole, cloth } = this.marks, { hand } = this.world, all = [chosen.mesh, brush.mesh, pole, cloth, hand], was = all.map((o) => o.visible);
    all.forEach((o) => { o.visible = false; });
    this.world.frame(0, 1);
    pen.drawImage(canvas, (canvas.width - wide * k) / 2, (canvas.height - high * k) / 2, wide * k, high * k, 0, 0, wide, high);
    all.forEach((o, i) => { o.visible = was[i]; });
    const blob = await /** @type {Promise<Blob|null>} */ (new Promise((done) => paper.toBlob(done, 'image/jpeg', 0.82)));
    return blob && new Uint8Array(await blob.arrayBuffer());
  }

  // ---------- tools ----------

  setTool(tool) {
    this.cancel();
    this.tool = tool;
    if (tool) this.select(0); else this.marks.brush.hide();
    this.refreshNames();
    this.on.tool?.();
  }

  begin(g) {
    const { tool } = this;
    this.work = { stroke: tool.kind === 'brush' ? new Stroke(this.history.grids) : null, last: [mm(g.x), mm(g.z)], y: this.sim.terrain.heightAt(mm(g.x), mm(g.z)), time: 0, world: this.history.world };
    if (tool.kind !== 'put') { this.beat([mm(g.x), mm(g.z)]); this.shown(); }
  }
  drag(g) {
    const w = this.work;
    if (!w || !g) return;
    const to = [mm(g.x), mm(g.z)];
    // Lines follow the pointer, not the clock
    if (w.stroke && ['river', 'path', 'road', 'wipe'].includes(this.tool.name) && Math.hypot(to[0] - w.last[0], to[1] - w.last[1]) > 700) { this.draw([w.last, to]); w.last = to; w.dirty = true; }
  }
  draw(points) {
    const { name, r } = this.tool, { stroke } = this.work;
    if (name === 'river') stroke.river({ points, r: mm(r), dry: this.tool.dry }); else { stroke.paint({ points, r: mm(r), value: PAINTS[name === 'wipe' ? 'none' : name] }); this.work.painted = true; }
  }

  /** One beat of the running tool at a place (mm) */
  beat([x, z]) {
    const { tool, work: w } = this, r = mm(tool.r), k = tool.strength ?? 3;
    if (tool.kind === 'sow') { w.world = sow(w.world, { kind: tool.what, species: tool.species, x, z, r, n: 1 + Math.round(tool.r / 12) }, (a, b) => this.sim.terrain.heightAt(a, b)); return; }
    if (tool.kind === 'clear') { w.world = clear(w.world, x, z, r); return; }
    if (tool.name === 'land') w.stroke.land({ x, z, r, amount: LAND * k });
    else if (tool.name === 'raise') w.stroke.raise({ x, z, r, amount: RAISE * k });
    else if (tool.name === 'lower') w.stroke.raise({ x, z, r, amount: -RAISE * k });
    else if (tool.name === 'smooth') w.stroke.smooth({ x, z, r, amount: SMOOTH * k });
    else if (tool.name === 'level') w.stroke.level({ x, z, r, y: w.y, amount: LEVEL * k });
    else if (tool.name === 'shore') w.stroke.shore({ x, z, r, amount: SHORE * k });
    else this.draw([[x, z]]);
    w.dirty = true;
  }
  /** Show what the running press has done so far. */
  shown(now = performance.now()) {
    const w = this.work;
    if (w.world !== this.show.world) { this.show.setWorld(w.world); this.settle(); }
    if (!w.dirty) return;
    w.dirty = false;
    if (w.painted) { if (now - this.laid > PAINT_MS) { this.laid = now; this.show.paint(); } else w.dirty = true; } else { this.show.ground(); this.world.interp.step(); this.world.interp.step(); }
  }

  /** The press ends. @param {any} g ground under the pointer or null */
  finish(g) {
    const { work: w, tool } = this;
    this.work = null;
    if (!w) return;
    if (tool.kind === 'put') {
      if (!g) return;
      const put = place(this.history.world, { ...tool.what, x: mm(g.x), z: mm(g.z) });
      if (put.code) { this.on.refused?.(put.code); return; }
      if (!STAYS.has(tool.what.kind)) this.setTool(null);
      this.commit(put.world);
      if (!this.tool) this.select(put.id);
    } else this.commit(w.world, w.stroke?.end() ?? null);
  }
  /** Broken off: nothing has happened. */
  cancel() {
    const { work: w } = this;
    this.work = null;
    if (!w) return;
    const patch = w.stroke?.end();
    if (patch) lay(this.history.grids, patch, 'before');
    if (w.painted) this.show.paint();
    if (this.show.world !== this.history.world) this.show.setWorld(this.history.world); else this.show.ground();
    this.settle();
  }

  // ---------- lines and names ----------

  refreshNames() { this.marks.setNames(this.history.world.things.filter((t) => t.name && !this.aside(t)).map((t) => ({ id: t.id, x: t.x / 1000, z: t.z / 1000, text: this.labelOf(t), flag: t.kind === 'place', high: 15 }))); }
  /** A place that came along with one of our lands. Its name is a word of the script (Pspare), so it shows only to whoever works on the story, sets or picks places, or has found it by its list. */
  aside(t) { return !this.places && !this.asking && this.tool?.what?.kind !== 'place' && t.id !== this.selected && ofScript(this.history.world, t); }
  /** @param {boolean} on show the places of the script as well */
  showPlaces(on) { this.places = on; this.refreshNames(); }
  /** Width of the lines so that they are seen from every height */
  get wide() { return Math.min(2.2, Math.max(0.16, this.rig.dist * 0.0045)); }

  /** What a thing covers, as lines */
  shapeOf(t) {
    if (t.kind === 'town') return footprints(t).map(edgeOf);
    const r = { herd: 13, place: 2.5, guest: 1.5, prop: 3, tree: 2, rock: 1.8, relic: 1.8 }[t.kind];
    return [circle(t.x / 1000, t.z / 1000, r)];
  }
  outline() {
    const t = this.thing(this.selected);
    if (!t || this.handControl.carry) { this.marks.chosen.hide(); return; }
    this.lineAt = this.rig.dist;
    this.marks.chosen.draw(t.kind === 'town' ? [circle(t.x / 1000, t.z / 1000, reachOf(t) / 1000 + 1)] : this.shapeOf(t), this.wide, GOLD, this.sim.terrain);
  }
  /** Could a thing stand there? Only a look, the check says it in words. */
  fits(t) {
    const { terrain } = this.sim, prints = t.kind === 'town' ? footprints(t) : [t];
    if (prints.some((b) => !terrain.inside(b.x, b.z) || (t.kind !== 'place' && t.kind !== 'prop' && terrain.isWater(b.x, b.z)))) return false;
    return t.kind !== 'town' || !this.history.world.things.some((o) => o.kind === 'town' && o.id !== t.id && !(o.god === 0 && t.god === 0) && footprints(o).some((p) => prints.some((q) => overlaps(p, q, 1000))));
  }
  /** Brush, or outline of what is about to be put down */
  preview() {
    const { handControl: hand, tool, marks } = this, { carry, ground: g } = hand, { terrain } = this.sim;
    let t = null;
    if (carry) t = { ...this.thing(carry.id), x: mm(carry.x), z: mm(carry.z) };
    else if (tool && g && this.world.hand.visible) {
      if (tool.kind !== 'put') { marks.brush.draw([circle(g.x, g.z, tool.r)], this.wide, GOLD, terrain); return; }
      const { what } = tool;
      t = { id: 0, rot: 0, ...what, x: mm(g.x), z: mm(g.z), ...(what.kind === 'town' ? { size: what.size ?? 'medium', god: what.god ?? -1 } : {}) };
      if (what.kind === 'town' && !planOf(t)) t = null;
    }
    if (t) marks.brush.draw(this.shapeOf(t), this.wide, this.fits(t) ? GREEN : RED, terrain, !this.fits(t)); else marks.brush.hide();
  }

  // ---------- every frame ----------

  frame(now) {
    const { dt } = frameTimes(now, this.last), { handControl: hand, work: w } = this;
    const real = Math.min(0.5, Math.max(0, now - this.last) / 1000); // as in Engine.frame
    this.last = now;
    this.input.update(dt);
    this.rig.update(real);
    hand.update(dt);
    if (w && this.tool?.kind !== 'put' && hand.ground) {
      w.time += dt;
      const line = ['river', 'path', 'road', 'wipe'].includes(this.tool.name);
      for (let n = 0; w.time >= BEAT; n++) { w.time -= BEAT; if (n < BEATS && !line) this.beat([mm(hand.ground.x), mm(hand.ground.z)]); }
      this.shown(now);
    }
    this.preview();
    if (this.selected && Math.abs(this.rig.dist - (this.lineAt ?? 0)) > this.rig.dist * 0.15) this.outline();
    this.world.camera.updateMatrixWorld();
    this.marks.update(hand.carry);
    this.world.frame(dt, 1);
    if (this.checkAt && now >= this.checkAt && !w && !hand.carry) this.check();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.cancel();
    this.observer.disconnect(); this.input.dispose(); this.marks.dispose(); this.world.dispose();
    // The game wants a picture of its own next; browsers allow only a few at a time
    this.world.renderer.forceContextLoss();
  }
}
