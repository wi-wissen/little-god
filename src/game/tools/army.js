// The hand and the army: set up a flag, and send a selected platoon somewhere by tapping.

import { ARMS, ARMY } from '../../sim/data/army.js';
import { meaning } from '../../sim/systems/army.js';
import { hint, sync } from '../hud.js';
import { GroundTool, mm } from './base.js';

const [LEAST, MOST] = ARMY.size;
/** Pulling the flag wide: people per metre beyond the first metres */
const PULL_FROM = 4, PULL = 2;
/** The outer line of a target is so much wider (mm) */
const AIM = 2600;
/** Room a platoon of n people takes up (mm) */
const roomOf = (n) => Math.round(Math.sqrt(n) * 900) + 1500;
const fit = (n) => Math.max(LEAST, Math.min(MOST, n));

/** The platoon something belongs to, or its own id. */
export function platoonOf(sim, id) { const e = sim.get(id); return e && (e.kind === 'person' || e.kind === 'engine') && e.platoon && sim.get(e.platoon) ? e.platoon : id; }
/** The selected platoon, if it is the player's. */
export function chosenPlatoon({ sim, god, hud }) { const q = hud?.selected ? sim.get(hud.selected) : null; return q?.kind === 'platoon' && q.god === god ? q : null; }

/**
 * What a tap there would tell the platoon.
 * @param {any} engine @param {any} q @param {{ x: number, z: number }|null} ground m @param {any} e thing there or null
 * @param {boolean} [force] right click: also things that a tap would rather select
 * @returns {{ order: string, code: string, cmd: any }|null} null: the tap is no order
 */
export function orderFor({ sim, god }, q, ground, e, force = false) {
  if (!ground) return null;
  const thing = e ? sim.get(platoonOf(sim, e.id)) : null;
  if (thing && thing.id === q.id) return null;
  const { order = '', target = 0, error } = thing ? meaning(sim, q, thing.id) : { order: 'move' };
  if (thing && !force) {
    const own = thing.kind === 'building' || thing.kind === 'person' ? sim.get(thing.town)?.god === god : thing.god === god;
    if (own && (thing.kind === 'platoon' || (order === 'move' && ['building', 'person', 'group'].includes(thing.kind)))) return null;
  }
  // an order to go is meant for the ground beside the thing
  const cmd = target || error ? { target: q.id, at: thing.id } : { target: q.id, x: mm(ground.x), z: mm(ground.z) };
  return { order, code: error ?? sim.check({ type: 'order', god, ...cmd }) ?? '', cmd };
}

/** While an own platoon is selected, a tap in the world is an order. @returns {boolean} the tap is used up */
export function orderTroops(engine, id, force = false) {
  const q = chosenPlatoon(engine), o = q && orderFor(engine, q, engine.handControl.ground, id ? engine.sim.get(id) : null, force);
  if (!o) return false;
  if (o.code) hint(engine, o.code); else engine.command('order', o.cmd);
  return true;
}

/** Shows under the pointer what a tap would mean; part of the ambient tool. */
export class OrderPreview {
  constructor(engine, ghost) { this.engine = engine; this.ghost = ghost; this.shown = null; }
  move(ground, entity, touch) {
    const { engine, ghost } = this, q = chosenPlatoon(engine), o = q && !touch ? orderFor(engine, q, ground, entity) : null;
    this.tell(o && { order: o.order, code: o.code, type: this.nameOf(o.cmd.at) });
    if (!o) { this.hide(); return; }
    const t = o.cmd.at ? engine.sim.get(o.cmd.at) : null, tone = o.code ? 'bad' : o.order === 'move' || o.order === 'follow' || o.order === 'garrison' ? 'ok' : '';
    if (t?.w) ghost.rect('order', t, tone); else ghost.ring('order', t?.x ?? o.cmd.x, t?.z ?? o.cmd.z, t ? 2500 : roomOf(q.want), tone);
    // Against somebody: a second line around it like a target, not only another colour
    if (tone) ghost.hide('aim'); else if (t.w) ghost.rect('aim', { ...t, w: t.w + AIM, d: t.d + AIM }, tone); else ghost.ring('aim', t.x, t.z, 2500 + AIM / 2, tone);
  }
  nameOf(id) { const e = id ? this.engine.sim.get(id) : null; return e?.kind === 'building' ? e.type : ''; }
  tell(v) { if (v || this.engine.hud.order) sync(this.engine.hud, { order: v }); }
  hide() { this.ghost.hide('order'); this.ghost.hide('aim'); this.tell(null); }
}

/** Set up a flag: a click puts it there, pulling makes the platoon larger or smaller. */
export class MusterTool extends GroundTool {
  code = ''; at = null; from = null;
  constructor(engine, box, { arm, size = 20, town }) { super(engine, box); Object.assign(this, { arm, town, size: arm === 'catapult' ? ARMS.catapult.crew : fit(size), start: size }); }

  get order() { const { arm, size, town, at } = this; return { town, arm, size, x: at.x, z: at.z }; }
  put(ground) { this.at = { x: mm(ground.x), z: mm(ground.z) }; this.settle(); }
  settle() {
    if (!this.at) return;
    this.code = this.check('muster', this.order);
    this.ghost.ring('flag', this.at.x, this.at.z, roomOf(this.size), this.code ? 'bad' : 'ok');
    this.ghost.ring('pole', this.at.x, this.at.z, 500, this.code ? 'bad' : 'ok', 1);
  }
  down(ground) { if (ground) { this.from = { ...ground }; this.start = this.size; this.put(ground); this.box.report(); } return true; }
  move(ground, _entity, _ev, pressed) {
    if (!ground) return;
    if (!pressed) { this.put(ground); return; }
    if (!this.from || this.arm === 'catapult') return;
    const far = Math.hypot(ground.x - this.from.x, ground.z - this.from.z);
    this.size = far < PULL_FROM ? this.start : fit(Math.round((far * PULL) / 5) * 5);
    this.settle();
    this.box.report();
  }
  up() {
    if (!this.from) return;
    this.from = null;
    this.settle();
    if (this.code) { this.refuse(this.code); return; }
    this.engine.command('muster', this.order);
    this.box.stop();
  }
  cancel() { this.from = null; this.size = this.start; }
  refresh() { this.settle(); }
  info() { return { name: 'muster', type: this.arm, code: this.at ? this.code : '', placed: !!this.at, touch: false, turn: false, rot: 0, keep: false, confirm: false, target: 0, size: this.size }; }
}
