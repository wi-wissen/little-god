// Tools: what the hand does while something is being placed, drawn or removed. ToolBox starts and ends them, listens to the
// keys they need and tells the UI about them in hud.tool (name) and hud.toolInfo:
//   { name, type, code: err.* or '', placed: outline lies somewhere, touch, turn: can be turned, rot, view: rot as seen by the player, keep, confirm: needs ✓, target }; muster also size
//   build also: impress { now, add, parts { base, place } }, yield (fertility of a field in permille or null), around { up, down } (homes and workshops that gain or lose)
//
// A tool: handed to HandControl.setTool() (pose, down, move, up, cancel, see there), plus
//   info() → toolInfo, confirm?(), turn?(by), setRot?(rot), refresh?() four times per second, dispose()

import { BuildTool, FieldTool } from './build.js';
import { BUILDINGS, drawnSize } from '../../sim/data/buildings.js';
import { EraseTool, RoadTool, WallTool } from './road.js';
import { DemolishTool } from './demolish.js';
import { AmbientTool } from './ambient.js';
import { MusterTool, chosenPlatoon } from './army.js';
import { BlanketTool } from './creature.js';
import { WonderTool } from './wonder.js';
import { MOVES } from '../../sim/data/duel.js';
import { SignTool, canSign } from './sign.js';
import { PushTool } from './push.js';
import { HAND } from '../../sim/data/hand.js';
import { hasAbility } from '../../sim/systems/hand.js';
import { lastMiracle } from '../../sim/systems/miracles.js';
import { hint, sync } from '../hud.js';
import { actionOf } from '../keymap.js';

const TOOLS = { build: BuildTool, field: FieldTool, road: RoadTool, wall: WallTool, unroad: EraseTool, demolish: DemolishTool, blanket: BlanketTool, muster: MusterTool, sign: SignTool, push: PushTool, wonder: WonderTool };
/** Tools that go on with the selected thing */
const WITH_CARD = ['blanket'];
/** Turn per key press or notch of the wheel, 1/4096 */
export const TURN_STEP = 128;
const typing = (el) => !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName ?? '') || el.isContentEditable);

export class ToolBox {
  /** @param {import('../Engine.js').Engine} engine @param {any} [target] window */
  constructor(engine, target = globalThis.window) {
    this.engine = engine;
    this.tool = null;
    /** Strokes and flags, whenever there is an own creature or a group waits, and nothing else is going on */
    this.ambient = null;
    const on = (type, fn) => target?.addEventListener(type, fn, { capture: true, passive: false });
    this.onKey = (e) => this.key(e); this.onWheel = (e) => this.wheel(e);
    on('keydown', this.onKey); on('wheel', this.onWheel);
    this.off = () => { target?.removeEventListener('keydown', this.onKey, true); target?.removeEventListener('wheel', this.onWheel, true); };
  }

  /** @param {'build'|'field'|'road'|'unroad'|'demolish'|'blanket'|'muster'|'sign'|'push'|'wonder'} name @param {any} [options] build: { type, touch } */
  start(name, options = {}) {
    this.clear();
    this.putBack();
    if (!WITH_CARD.includes(name)) this.engine.hud.selected = 0;
    this.tool = new TOOLS[name](this.engine, this, options);
    this.engine.handControl.setTool(this.tool);
    this.borders(name !== 'sign' && name !== 'blanket');
    this.report();
  }
  /** Begin with a building from the menu; fields and walls are drawn. */
  place(type, options = {}) { this.start(drawnSize(type) ? 'field' : BUILDINGS[type].line ? 'wall' : 'build', { type, ...options }); }
  stop() { this.clear(); this.report(); }

  /** The border of the influence is drawn while something is built. */
  borders(on) { if (this.engine.world) this.engine.world.showBorders = on; }

  clear() {
    const { handControl } = this.engine;
    this.borders(false);
    if (handControl.tool) handControl.setTool(null);
    this.tool?.dispose();
    this.ambient?.dispose();
    this.tool = this.ambient = null;
  }

  confirm() { this.tool?.confirm?.(); this.report(); }
  turn(by) { this.tool?.turn?.(by); this.report(); }
  setRot(rot) { this.tool?.setRot?.(rot); this.report(); }
  toggleKeep() { if (this.tool) this.tool.keep = !this.tool.keep; this.report(); }

  // ---------- miracles ----------

  /** Take a miracle into the hand. */
  prepare(miracle) { this.stop(); this.engine.command('prepare', { miracle }); }
  putBack() { if (this.engine.handControl.charged) this.engine.command('prepare', { miracle: '' }); }
  repeat() { this.stop(); this.engine.command('repeat'); }
  /** Draw a sign, or stop it. */
  sign() {
    const { sim, god } = this.engine;
    if (this.tool instanceof SignTool) this.stop(); else if (canSign(sim, god)) this.start('sign'); else hint(this.engine, 'ui.sign.locked');
  }

  // ---------- bought abilities of the hand ----------

  can(ability) { return hasAbility(this.engine.sim, this.engine.god, HAND[ability].item); }
  /** The ghost hand pushes things, or rests again. */
  push() {
    const { handControl: hand } = this.engine;
    if (this.tool instanceof PushTool) this.stop(); else if (!this.can('ghost')) hint(this.engine, 'err.hand.ghost'); else if (hand.carrying || hand.loaded) hint(this.engine, 'err.hand.full'); else this.start('push');
  }
  /** Take several things at once: things swept over join the one in the hand. */
  toggleSeveral() {
    const { hud } = this.engine, ok = this.can('several');
    hud.several = ok && !hud.several;
    hint(this.engine, !ok ? 'err.hand.several' : hud.several ? 'ui.several.on' : 'ui.several.off');
  }

  /** Next move in a fight of the creature. */
  duelMove(move) {
    const { sim, god } = this.engine, code = sim.check({ type: 'duelMove', god, move });
    if (code) hint(this.engine, code); else this.engine.command('duelMove', { move });
  }

  // ---------- pulling an outline out of the menu ----------

  /** The pointer moves with an outline that was pulled from the menu. @param {PointerEvent} ev */
  pull(ev) {
    const { input, handControl } = this.engine;
    if (!this.tool) return;
    this.tool.pulled = true;
    handControl.point(...input.ndc(ev.clientX, ev.clientY), { touch: ev.pointerType === 'touch', t: ev.timeStamp, ev });
    this.report();
  }
  /** It is let go. @param {boolean} inWorld false: over the menu again, forget it */
  drop(ev, inWorld) {
    if (!this.tool) return;
    this.pull(ev);
    this.tool.pulled = false;
    if (!inWorld) this.stop(); else if (ev.pointerType !== 'touch') { this.tool.up?.(this.engine.handControl.ground, null, ev); this.report(); }
  }

  // ---------- keys and wheel, before the camera gets them ----------

  key(e) {
    const { tool } = this, { hud, sim, god, handControl } = this.engine;
    if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || e.target?.closest?.('dialog')) return;
    const mine = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (e.code === 'Escape') {
      if (tool) { mine(); this.stop(); } else if (handControl.charged) { mine(); this.putBack(); } else if (hud.selected) { mine(); hud.selected = 0; this.refresh(); }
      return;
    }
    if (tool?.confirm && e.code === 'Enter' && e.target?.tagName !== 'BUTTON') { mine(); this.confirm(); return; }
    const move = hud.duel ? actionOf(e, 'duel') : '', what = move || actionOf(e);
    if (move) { mine(); this.duelMove(MOVES[Number(move.at(-1)) - 1]); } else if (tool?.turn && (what === 'turnLeft' || what === 'turnRight')) { mine(); this.turn(what === 'turnLeft' ? TURN_STEP : -TURN_STEP); } else if (what === 'sign' && canSign(sim, god)) { mine(); this.sign(); } else if (e.repeat) return;
    else if (what === 'push' && this.can('ghost')) { mine(); this.push(); } else if (what === 'several' && this.can('several')) { mine(); this.toggleSeveral(); } else if (what === 'repeat' && lastMiracle(sim, god)) { mine(); this.repeat(); }
  }
  wheel(e) {
    if (!this.tool?.turn || !e.shiftKey || e.target !== this.engine.canvas) return;
    e.preventDefault(); e.stopImmediatePropagation();
    // with Shift some browsers scroll sideways
    const way = Math.sign(e.deltaY || e.deltaX);
    if (way) this.turn(-way * TURN_STEP);
  }

  // ---------- state ----------

  /** Four times per second: the world may have changed under the outline. */
  refresh() {
    const { handControl, hud } = this.engine;
    // somebody else has taken the tool away
    if (this.tool && handControl.tool !== this.tool) { this.tool.dispose(); this.tool = null; }
    if (!this.tool) {
      const needed = !!hud.creature || hud.groups.length > 0 || !!chosenPlatoon(this.engine);
      if (this.ambient && (!needed || handControl.tool !== this.ambient)) { if (handControl.tool === this.ambient) handControl.setTool(null); this.ambient.dispose(); this.ambient = null; }
      if (needed && !handControl.tool) handControl.setTool(this.ambient = new AmbientTool(this.engine));
    }
    this.tool?.refresh?.();
    this.ambient?.refresh();
    this.report();
  }
  report() { const info = this.tool?.info() ?? null; sync(this.engine.hud, { tool: info?.name ?? '', toolInfo: info }); }
  dispose() { this.clear(); this.off(); }
}
