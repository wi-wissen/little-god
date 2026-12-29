// What the two lands of Tezca have in common: figures of the story who belong to no town, his waves, peace, signs for the renderer.
// The state of a land lies in sim.sys.goals.own (plain JSON, saved).
//
// Event scenery { god, what, x, z, side }: something the pages describe in prose and only the renderer shows.

import { GOALS as G } from '../data/goals.js';
import { M, TURN, dist2, idiv } from '../fixed.js';
import { setStance } from '../relations.js';
import { platoonsOf } from '../systems/army.js';
import { claimOf } from '../systems/convert.js';
import { dissolve } from '../systems/army/muster.js';
import { landSide, sideOf } from '../systems/goals/actions.js';
import { number } from '../systems/goals/tree.js';
import { creatureOf, godId, placeOf } from '../systems/goals/world.js';
import { addNamed, named } from '../systems/people.js';
import { raid as attack } from '../systems/rival.js';
import { begin } from '../systems/people/day.js';
import { isFree, townOf } from '../town.js';
import { stanceOf } from '../relations.js';

export const at = (x, z) => ({ x: x * M, z: z * M });
export const line = (...p) => p.map(([x, z]) => [x * M, z * M]);

/** Own state of the land */
export const own = (w) => (w.state.own ??= {});

/** Somebody of the story who is at home nowhere and keeps to a place, wherever the hand puts them. */
export function addFigure(sim, key, { x, z, age = 40 }) {
  const old = named(sim, key), p = old ?? addNamed(sim, (townOf(sim, 0) ?? [...sim.all('town')][0]).id, key, { x, z, age });
  if (old && isFree(old)) { begin(sim, old, 'rest', x, z); old.path = null; sim.move(old, x, z); }
  Object.assign(p, { town: 0, home: 0, stay: [x, z] });
  return p;
}
const STAY = 5 * M, RESTING = new Set(['sleep', 'flee', 'down', 'held']);
function posts(sim) {
  for (const p of sim.all('person')) {
    if (p.stay === undefined) continue;
    if (!isFree(p) || p.act === 'held') p.stay = 0;
    else if (!p.stay) p.stay = [p.x, p.z];
    else if (!p.path && !RESTING.has(p.act) && dist2(p.x, p.z, ...p.stay) > STAY * STAY) begin(sim, p, 'wander', ...p.stay);
  }
}

/** May this god attack the player now? */
export function ready(w, god, warn = 0) {
  const g = w.sim.gods[god];
  return !!g && !w.state.result && w.sim.tick + warn >= (g.quiet ?? 0) && stanceOf(w.sim, god, 0) === 'war';
}
/** An attack on the own town from the first of these towns that is still his. take: 0 they burn a house and go home, 1 they want the town. bring: 1 = they come from far away. */
export function raid(w, towns, n, arm, { take = 0, warn = G.warn, bring = 0 } = {}) {
  const from = towns.find((name) => w.towns.some((t) => t.name === name && t.god === 1));
  return !!from && attack(w.sim, { god: 1, from, to: 'town', n, arm, warn, take, bring });
}
/** Far in the future: tells the mind (ai/view.js) that the table plans his wars, so that he starts none of his own. */
export const planned = (from) => [{ at: 1e9, god: 1, from, to: 'town', arm: 'sword', n: 20 }];

/** Whoever packs has no children: in a town that people leave for the player nobody is born, else large towns never empty. */
function packing(w) {
  const left = new Set(w.towns.filter((t) => t.god !== 0 && claimOf(w.sim, t, 0).ratio > 1000).map((t) => t.id));
  if (left.size) for (const b of w.sim.all('building')) if (b.breed && left.has(b.town)) b.breed = 0;
}

/** What is lost he lets go: he raises no army to win it back (his waves are enough), and raiders without a town lay down their arms.
 *  Garrisons, whoever is on the way and whoever is called while the enemy stands at the wall stay. */
function letGo({ sim }) {
  // Whoever was won does not run back to him, however large Highforge is
  for (const t of sim.all('town')) if (t.god === 0 && !t.threshold && sim.def.towns[t.name]) t.threshold = 2 * sim.def.towns[t.name].threshold;
  const { guards = {}, raids = [], gods = {} } = sim.sys.rival ?? {}, mind = gods[1], busy = new Set(raids.flatMap((r) => r.units));
  if (mind) mind.lost = [];
  if ((mind?.alarm ?? 0) > sim.tick) return;
  for (const [id, list] of Object.entries(guards)) if (sim.get(Number(id))?.god === 1) for (const q of list) busy.add(q);
  for (const q of platoonsOf(sim, 1)) if (q.ready && !q.order && !q.busy && !busy.has(q.id)) dissolve(sim, q, 'surrender');
}

/** Actions both tables use */
export const acts = {
  /** figure(ixa,Pvent1,40): somebody appears */
  figure(w, [key, place, age]) { const p = placeOf(w, place); if (p) addFigure(w.sim, key, { x: p.x, z: p.z, age: Number(age) }); },
  /** wait(mira,Pflank,34s,180): she stands there so long, looking that way (0 south, 180 north), then the day goes on */
  wait(w, [key, place, t, deg]) {
    const p = named(w.sim, key), at = placeOf(w, place);
    if (!p || !at || !isFree(p)) return;
    delete p.door;
    w.sim.move(p, at.x, at.z);
    Object.assign(p, { act: 'wait', anim: 'stand', step: 1, aim: 0, path: null, until: w.sim.tick + number(t), ...(deg ? { rot: idiv(Number(deg) * TURN, 360) } : {}) });
  },
  posts: (w) => posts(w.sim),
  packing,
  letGo,
  /** show(name,place?): for the renderer only */
  show(w, [what, place]) { const p = placeOf(w, place) ?? w.def.view; w.sim.emit('scenery', { god: 0, what, x: p.x, z: p.z, side: w.state.ending || (what === 'out' ? landSide(w) : sideOf(w)) }); },
  /** peace(friend?): the war is over for good, nobody attacks any more, the last soldiers go home. */
  peace(w, [is = 'truce']) {
    for (const { id } of w.sim.gods.slice(1)) {
      for (const q of platoonsOf(w.sim, id)) dissolve(w.sim, q, 'surrender');
      if (['war', 'truce'].includes(stanceOf(w.sim, 0, id))) setStance(w.sim, 0, id, is);
    }
  },
};
/** Garrisons keep to their town, whoever walks past. @param {{ [town: string]: { guard: number, bows?: number } }} towns */
export const garrisons = (towns) => Object.entries(towns).flatMap(([town, { guard, bows }]) => (guard ? [{ god: 1, town, n: bows ? guard / 2 : guard, arm: 'sword' }, ...(bows ? [{ god: 1, town, n: guard, arm: 'bow' }] : [])] : []));
/** The wolf Later */
export const wolfOf = (w) => creatureOf(w, godId(w, 'tezca'));
export const tie = (c, p, r) => { c.leash = { target: 0, x: p.x, z: p.z, r: r * M }; };
