// Quick ways: keys and the small panel (ui/hud/Places.vue) that take the view to the own centre, the creature, the towns, nine
// remembered places and nine numbered platoons, and the key that empties the hand.
//
//   Z centre · K creature · N calls it · , . own towns · U I platoons · X the strongest opponent · Alt + 1 … 9 remember · Shift + 1 … 9 go there ·
//   Ctrl + 1 … 9 platoon · Backspace lay down: so at first, the player can change them (keymap.js).
//   The same key twice within a moment: closer.
//
// Places and numbers belong to the player, not to the world: they are saved beside it (Engine.extra) and the simulation never sees them.

import { creatureOf } from '../sim/systems/creature.js';
import { platoonsOf } from '../sim/systems/army.js';
import { townOf } from '../sim/town.js';
import { allied, stanceOf } from '../sim/relations.js';
import { FlagNumbers } from './flagNumbers.js';
import { hint } from './hud.js';
import { callCreature } from './tools/creature.js';
import { actionOf, heldOf } from './keymap.js';

export const SLOTS = 9;
/** The same way again within this time (ms) goes closer */
const TWICE_MS = 500;
/** Distance of a flight (m): the present one within these limits, and the close one */
const FAR = [40, 90], NEAR = { centre: 26, enemy: 26, creature: 14, thing: 18, platoon: 26 };
/** Things that move are remembered themselves, everything else as a place */
const MOVES = ['person', 'creature', 'platoon', 'animal', 'group', 'engine'];

const typing = (el) => !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName ?? '') || el.isContentEditable);
const whole = (...n) => n.every(Number.isSafeInteger);
const slotOk = (n) => Number.isSafeInteger(n) && n >= 1 && n <= SLOTS;

/** Whoever is not an ally, friend or vassal and has the most people, soldiers counted twice; and his largest town. @returns {any} town or null */
export function strongestEnemy(sim, god) {
  const people = new Map(), power = new Map();
  for (const p of sim.all('person')) if (p.town) people.set(p.town, (people.get(p.town) ?? 0) + (p.platoon ? 2 : 1));
  const towns = sim.list('town').filter((t) => t.god >= 0 && t.god !== god && !allied(sim, god, t.god) && ['war', 'truce'].includes(stanceOf(sim, god, t.god)));
  for (const t of towns) power.set(t.god, (power.get(t.god) ?? 0) + (people.get(t.id) ?? 0));
  return towns.sort((a, b) => power.get(b.god) - power.get(a.god) || a.god - b.god || (people.get(b.id) ?? 0) - (people.get(a.id) ?? 0) || a.id - b.id)[0] ?? null;
}

export class QuickWays {
  /** @param {any} engine sim, god, hud, rig, handControl @param {any} [target] window */
  constructor(engine, target = globalThis.window) {
    this.engine = engine;
    this.flags = new FlagNumbers(engine);
    this.load();
    this.onKey = (e) => this.key(e);
    target?.addEventListener('keydown', this.onKey, { capture: true });
    this.off = () => target?.removeEventListener('keydown', this.onKey, true);
  }

  // ---------- saved with the game ----------

  /** @param {any} [data] of extra(); older games have none, damaged entries are dropped */
  load(data) {
    /** Slot → { x, z, dist (mm), id: thing or 0, type: building or '' } @type {Map<number, any>} */
    this.marks = new Map();
    /** Platoon → number @type {Map<number, number>} */
    this.numbers = new Map();
    /** Last way and its time; town shown last */
    this.last = { what: '', t: 0 }; this.town = 0;
    for (const m of Array.isArray(data?.marks) ? data.marks : []) if (slotOk(m?.n) && whole(m.x, m.z, m.dist, m.id)) this.marks.set(m.n, { x: m.x, z: m.z, dist: m.dist, id: m.id, type: String(m.type ?? '') });
    for (const [id, n] of Array.isArray(data?.numbers) ? data.numbers.filter(Array.isArray) : []) if (whole(id) && slotOk(n) && ![...this.numbers.values()].includes(n)) this.numbers.set(id, n);
  }
  extra() { return { marks: [...this.marks].map(([n, m]) => ({ n, ...m })), numbers: [...this.numbers] }; }

  // ---------- ways ----------

  /** Is it the second time in a row? @param {string} what @param {number} t ms */
  twice(what, t) {
    const yes = this.last.what === what && t - this.last.t < TWICE_MS;
    this.last = { what: yes ? '' : what, t };
    return yes;
  }
  /** @param {number} x @param {number} z mm @param {number} near close distance, 0: as it is */
  fly(x, z, near = 0) { const { rig } = this.engine; rig.lookAt(x / 1000, z / 1000, { dist: near || Math.max(FAR[0], Math.min(FAR[1], rig.dist)) }); }

  centre(t = performance.now()) {
    const { sim, god } = this.engine, town = townOf(sim, god);
    if (!town) { hint(this.engine, 'ui.way.noTown'); return; }
    this.town = town.id;
    this.fly(town.x, town.z, this.twice('centre', t) ? NEAR.centre : 0);
  }
  creature(t = performance.now()) {
    const c = creatureOf(this.engine.sim, this.engine.god);
    if (!c) { hint(this.engine, 'ui.way.noCreature'); return; }
    this.fly(c.x, c.z, this.twice('creature', t) ? NEAR.creature + (c.h ?? 0) / 4000 : 0);
  }
  /** The creature shall come to the hand. */
  call() { const { pointer, ground } = this.engine.handControl; callCreature(this.engine, pointer.on && !pointer.touch ? ground : null); }
  get towns() { return this.engine.sim.list('town').filter((t) => t.god === this.engine.god); }
  /** Next or previous own town, in a circle. @param {1|-1} by */
  step(by) {
    const list = this.towns, at = list.findIndex((t) => t.id === this.town);
    if (!list.length) { hint(this.engine, 'ui.way.noTown'); return; }
    const t = list[((at < 0 ? 0 : at) + by + list.length) % list.length];
    this.town = t.id;
    this.last.what = '';
    this.fly(t.x, t.z);
  }

  /** Next or previous platoon, by its number, in a circle: chosen, and the view goes along. @param {1|-1} by */
  troop(by) {
    const { sim, god, hud } = this.engine, no = (q) => this.numbers.get(q.id) ?? SLOTS + 1, list = platoonsOf(sim, god).sort((a, b) => no(a) - no(b) || a.id - b.id), at = list.findIndex((q) => q.id === hud.selected);
    if (!list.length) { hint(this.engine, 'ui.way.noTroop'); return; }
    const q = list[at < 0 ? (by > 0 ? 0 : list.length - 1) : (at + by + list.length) % list.length];
    hud.selected = q.id;
    this.last.what = '';
    this.fly(q.x, q.z);
  }
  /** To the strongest opponent, wherever he has moved up since. */
  enemy(t = performance.now()) {
    const town = strongestEnemy(this.engine.sim, this.engine.god);
    if (!town) { hint(this.engine, 'ui.way.noEnemy'); return; }
    this.fly(town.x, town.z, this.twice('enemy', t) ? NEAR.enemy : 0);
  }

  /** Remember the selected thing or building, otherwise what the camera looks at. */
  mark(n) {
    const { sim, hud, rig } = this.engine, e = hud.selected ? sim.get(hud.selected) : null, dist = Math.round(rig.dist * 1000);
    if (!slotOk(n)) return;
    this.marks.set(n, e ? { x: e.x, z: e.z, dist, id: MOVES.includes(e.kind) ? e.id : 0, type: e.kind === 'building' ? e.type : '' } : { x: Math.round(rig.x * 1000), z: Math.round(rig.z * 1000), dist, id: 0, type: '' });
    this.show();
    hint(this.engine, 'ui.mark.set');
  }
  recall(n, t = performance.now()) {
    const m = this.marks.get(n), e = m?.id ? this.engine.sim.get(m.id) : null;
    if (!m || (m.id && !e)) { hint(this.engine, 'ui.mark.none'); return; }
    this.fly((e ?? m).x, (e ?? m).z, this.twice(`mark ${n}`, t) ? Math.min(NEAR.thing, m.dist / 1000) : m.dist / 1000);
  }
  forget(n) { this.marks.delete(n); this.show(); }

  /** @returns {boolean} is there a platoon with this number? */
  platoon(n, t = performance.now()) {
    const { sim, hud } = this.engine, id = [...this.numbers].find(([, k]) => k === n)?.[0], q = id ? sim.get(id) : null;
    if (!q) return false;
    hud.selected = id;
    if (this.twice(`platoon ${n}`, t)) this.fly(q.x, q.z, NEAR.platoon);
    return true;
  }

  /** Empty the hand where it is, like shaking it. */
  layDown() {
    const { sim, god, handControl: hand } = this.engine, h = sim.gods[god]?.hand;
    if (!hand.carrying && !h?.amount && !h?.miracle && !h?.scoop) return;
    // on its way to the ground already
    if (hand.carry?.phase === 'lower') return;
    const code = sim.check({ type: 'shake', god });
    if (code && hand.carry?.phase !== 'asked') { hint(this.engine, code); return; }
    hand.shake();
    // letting go of the button must not cast it any more
    if (hand.act === 'miracle') hand.act = '';
  }

  // ---------- keys, before tools and camera get them ----------

  /** A scene, a window or the end of the land has the word. */
  get quiet() { const { hud } = this.engine; return !!(hud.dialog?.scene || hud.over || hud.ending || globalThis.document?.querySelector?.('dialog[open]')); }

  key(e) {
    if (typing(e.target) || e.metaKey || e.defaultPrevented || e.target?.closest?.('dialog') || this.quiet) return;
    const mine = (act) => { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) act(); }, t = e.timeStamp || performance.now();
    const n = /^Digit[1-9]$/.test(e.code) ? Number(e.code[5]) : 0, held = n ? heldOf(e) : '';
    if (held === 'mark') { mine(() => this.mark(n)); return; }
    if (held === 'recall') { mine(() => this.recall(n, t)); return; }
    // without platoons the browser keeps its key
    if (held === 'platoon') { if (this.numbers.size) mine(() => this.platoon(n, t)); return; }
    if (e.altKey || e.ctrlKey) return;
    const act = { laydown: () => this.layDown(), centre: () => this.centre(t), creature: () => this.creature(t), call: () => this.call(), townBefore: () => this.step(-1), townNext: () => this.step(1), troopBefore: () => this.troop(-1), troopNext: () => this.troop(1), enemy: () => this.enemy(t) }[actionOf(e)];
    if (act) mine(act);
  }

  // ---------- state ----------

  /** Four times per second: new platoons get the lowest free number and keep it, lost ones give it back; what is gone is forgotten. */
  refresh() {
    const { sim, god } = this.engine, list = platoonsOf(sim, god), { numbers } = this;
    for (const id of numbers.keys()) if (!list.some((q) => q.id === id)) numbers.delete(id);
    for (const q of list) {
      if (numbers.size >= SLOTS) break;
      if (numbers.has(q.id)) continue;
      const used = new Set(numbers.values());
      let n = 1;
      while (used.has(n)) n++;
      numbers.set(q.id, n);
    }
    for (const [n, m] of this.marks) if (m.id && !sim.get(m.id)) this.marks.delete(n);
  }
  /** For the UI: [{ n, kind: 'place' or that of the thing, type, name }] */
  list() {
    const { sim } = this.engine;
    return [...this.marks].sort((a, b) => a[0] - b[0]).map(([n, { id, type }]) => { const e = id ? sim.get(id) : null; return { n, kind: e?.kind ?? (type ? 'building' : 'place'), type: e?.arm ?? type, name: e?.kind === 'creature' ? e.name ?? '' : '' }; });
  }
  show() { this.engine.hud.marks = this.list(); }
  /** Every frame. */
  frame() { this.flags.update(this.numbers); }
  dispose() { this.off(); this.flags.dispose(); }
}
