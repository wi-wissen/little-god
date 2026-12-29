// Before a deed that nobody can undo: what will come of it, at the thing it is about, while there is still time to leave it.
//
// Two kinds of deeds, one look (ui/hud/Notes.vue, a label with a pointer):
//   something in the hand   an entry in NOTES (notes.js) that looks at `holds`: visible from the grip to the release, close: Infinity, mark: 1
//   an order                an entry here. With the mouse the label is there as soon as the hand points at the target, and the order itself is
//                           asked for once more: the first tap only shows the label, the second one on the same target gives the order.
//                           So a finger, which cannot point without touching, sees it in time, too.
//
// FORECASTS: land → functions (engine, { sim, rows, places, order }) → null or { text, at, high, params }, as in notes.js; order: { type, target }.
// A text with a dot is a whole key ('l3.preview'), any other one stands under note.… Ask here again whether everybody and everything is still there.

import { creatureOf } from '../sim/systems/creature.js';
import { useOf } from '../sim/systems/creature/deeds.js';

/** Ticks a shown forecast waits for the second tap, and how long the first one does not count as the second */
export const WAITS = 100, TWICE = 4;
//            deed: what the order shall be, whatever the creature would make of such a tap otherwise
/** @type {Record<string, ((engine: any, more: any) => any)[]>} */
export const FORECASTS = {
  fjell: [
    // The miller's bargain: Veit, and only if the creature would really do it
    (_, { sim, rows, order, god }) => {
      const p = rows.q5?.s === 1 && order.type === 'creatureUse' ? sim.get(order.target) : null, c = p?.offered && creatureOf(sim, god);
      return c && useOf(sim, c, p) === 'eat.person' ? { text: 'l3.preview', at: p } : null;
    },
  ],
  blossom: [
    // Before the show has begun: a tap on the own fountain takes the audience away from the players
    (engine, { sim, rows, order }) => {
      const b = rows.q2?.s === 1 && order.type === 'creatureUse' && sim.get(order.target), god = engine.god ?? 0;
      return b && b.type === 'centre' && !b.site && sim.get(b.town)?.god === god && !sim.check({ type: 'creatureUse', god, target: b.id, deed: 'dance' }) ? { text: 'square', at: b, high: 6, deed: 'dance' } : null;
    },
  ],
};

/** @param {any} engine @param {{ type: string, target?: number }} order @returns {any} the label for this order, or null */
export function forecastOf(engine, order) {
  const { sim, god = 0 } = engine, { goals } = sim.sys, list = FORECASTS[sim.land];
  if (!list || !goals?.on || !goals.rows) return null;
  const more = { sim, rows: goals.seats?.[god]?.rows ?? goals.rows, places: sim.def.places ?? {}, order, god };
  for (const f of list) { const n = f(engine, more); if (n?.at) return { high: 2.4, ...n, close: Infinity, mark: 1 }; }
  return null;
}
const isShown = ({ sim, foretold: f }) => !!f && sim.tick >= f.tick && sim.tick - f.tick <= WAITS;

/** Is this order to wait, because its forecast has not been seen yet? Asks and remembers. @returns {boolean} true: only shown, do not give the order */
export function foretell(engine, order) {
  const n = forecastOf(engine, order), key = n && `${order.type} ${order.target} ${n.text}`, { tick } = engine.sim;
  if (!n) { engine.foretold = null; return false; }
  if (isShown(engine) && engine.foretold.key === key) { if (tick - engine.foretold.tick < TWICE) return true; engine.foretold = null; return false; }
  engine.foretold = { key, order, tick };
  return true;
}
/** What is to be seen now: the order that was asked for, or the one the hand points at while the own creature is chosen */
export function foreseen(engine) {
  if (isShown(engine)) { const n = forecastOf(engine, engine.foretold.order); if (n) return [{ ...n, more: 'note.again' }]; }
  engine.foretold = null;
  const { hud, handControl: hand } = engine, e = hand?.entity?.entity ?? null, own = hud?.creature?.id;
  if (!own || hud.selected !== own || !e?.id || hand.pointer?.touch) return [];
  const n = forecastOf(engine, { type: 'creatureUse', target: e.id });
  return n && !engine.sim.check({ type: 'creatureUse', god: engine.god, target: e.id }) ? [n] : [];
}
