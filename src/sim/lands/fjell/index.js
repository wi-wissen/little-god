// Land 3, Fjell: world.py and mission.py (docs/SKRIPTE.md), its numbers in data/lands/fjell.js. Here the deeds that only this land
// knows, the plan of Hromm's raids and the ice on the lake.

import { M, dist, dist2, idiv } from '../../fixed.js';
import { BUILDINGS } from '../../data/buildings.js';
import { THRIFT, TOWNS } from '../../data/lands/fjell.js';
import { platoonsOf } from '../../systems/army/roster.js';
import { damage } from '../../systems/build.js';
import { shift } from '../../systems/creature/mind.js';
import { flee, named } from '../../systems/people.js';
import { number } from '../../systems/goals/tree.js';
import { ACTIONS } from '../../systems/goals/actions.js';
import { godId, placeOf, thing, townBy } from '../../systems/goals/world.js';
import { ACTS, command, finishRow } from '../cast.js';
import { scriptLand } from '../../scripting/land.js';
import { deposit, isDone, isFree } from '../../town.js';

const walls = (w) => { let n = 0; for (const b of w.sim.all('building')) if (b.type === 'wall' && isDone(b) && w.sim.get(b.town)?.god === 0) n++; return n; };
const learn = (w) => { w.state.walls = walls(w); };
const acts = {
  post: ACTS.post,
  /** challenge(grim,town,10,sword): the first attack, once, and not while Hromm holds his people back. A game from before that has heard e1 had it already */
  challenge(w, args) {
    const god = w.sim.gods[godId(w, 'hromm')];
    if (!god || w.state.challenged || w.rows.e1?.s === 2 || w.sim.tick < (god.quiet ?? 0)) return;
    w.state.challenged = 1;
    ACTIONS.raid.run(w, [...args, 'hromm', '0']);
  },
  /** Grit shows how it is done: walls that stand by now are paid for. */
  learn,
  thrift(w) {
    const n = walls(w), more = Math.max(0, n - (w.state.walls ?? n));
    w.state.walls = Math.max(n, w.state.walls ?? 0);
    deposit(w.sim, townBy(w, 'town'), 'ore', idiv(more * BUILDINGS.wall.ore * THRIFT, 1000));
  },
  /** deliver(relic:clamp,copied): set down at a building of one's own, finished or not, it is copied at once, and the row is done */
  deliver(w, [what, id]) {
    const e = thing(w, what), home = townBy(w, 'town');
    if (!e || !home || !isFree(e) || e.fly || w.rows[id]?.s === 2) return;
    if (dist(e.x, e.z, home.x, home.z) <= 20 * M || [...w.sim.near(e.x, e.z, 14 * M, 'building')].some((b) => b.town === home.id)) { learn(w); finishRow(w, id); }
  },
  /** collapse(murr,Pclamp): the piece of the wall that hung on the clamp comes down; everybody around runs, nobody is hurt, and the house below is empty from now on */
  collapse(w, [name, place]) {
    const { sim } = w, t = townBy(w, name), p = placeOf(w, place);
    if (!t || !p) return;
    const near = (type) => [...sim.all('building')].filter((b) => b.town === t.id && (type === 'wall' ? b.type === 'wall' : !!BUILDINGS[b.type].beds)).sort((a, b) => dist2(a.x, a.z, p.x, p.z) - dist2(b.x, b.z, p.x, p.z) || a.id - b.id)[0];
    const piece = near('wall'), house = near('home');
    if (piece) damage(sim, piece, piece.hp, 0);
    if (house) for (const q of sim.all('person')) if (q.home === house.id) q.home = 0;
    for (const q of sim.near(p.x, p.z, 45 * M, 'person')) if (isFree(q) && !q.platoon && !q.door) flee(sim, q, p.x, p.z);
  },
  /** unguarded(grim,Pfire,2m): the guards of a town leave their posts for so long and go to a place; alert(grim): they are back at once */
  unguarded(w, [name, place, t]) {
    const { sim } = w, town = townBy(w, name), p = placeOf(w, place), { rival } = sim.sys;
    if (!town || town.god <= 0 || !p) return;
    (rival.off ??= {})[town.id] = sim.tick + number(t);
    for (const q of platoonsOf(sim, town.god)) if (q.town === town.id && (!q.order || q.order === 'garrison')) command(w, town.god, { type: 'order', target: q.id, x: p.x, z: p.z });
  },
  alert(w, [name]) { const t = townBy(w, name), { off } = w.sim.sys.rival; if (t && off) delete off[t.id]; },

  // ---------- the neighbour ----------
  /** offer(veit,1): the creature may be told to eat him (person.offered); of its own accord it never does */
  offer(w, [key, on]) { const p = named(w.sim, key); if (p) { if (on === '1') p.offered = 1; else delete p.offered; } },
  /** bargain(veit,eaten,bereft): when he is gone, one of the two rows is done: the creature has eaten him, which only an order brings about, or anything else has happened */
  bargain(w, [key, eaten, bereft]) {
    const p = named(w.sim, key), c = w.creature, { state } = w;
    if (p) { state.bargain = c?.act === 'eat.person' && c.leg?.main === p.id ? 1 : 0; return; }
    if (state.bargain === undefined) return;
    finishRow(w, state.bargain ? eaten : bereft);
  },
  /** relish(20): from now on the creature thinks of people sooner when it is hungry */
  relish(w, [n]) { const c = w.creature; if (c) shift(c, 'eat.person', Number(n), 'order'); },

  /** Grimholt takes its own gate off the hinges. */
  open(w) {
    const t = townBy(w, 'grim');
    for (const b of [...w.sim.all('building')]) if (b.type === 'gate' && b.town === t?.id) w.sim.remove(b);
    w.sim.cache.buildingsChanged = (w.sim.cache.buildingsChanged ?? 0) + 1;
  },
  yield(w) { const t = townBy(w, 'murr'); if (t && t.god < 0) t.god = godId(w, 'hromm'); },
};

export default scriptLand('fjell', {
  balance: TOWNS, acts,
  more: {
    /** Around the place "lake" */
    ice: [{ x: 112 * M, z: 192 * M, r: 27 * M }],
    /** What Hromm is sure to do after his first challenge (e1), see addRival(); never at night */
    raids: [
      { at: 24 * 600, god: 1, from: 'grim', to: 'town', arm: 'sword', n: 8, warn: 600, take: 0 },
      { at: 33 * 600, god: 1, from: 'grim', to: 'town', arm: 'sword', n: 10, warn: 600, take: 0 },
      { at: 42 * 600, god: 1, from: 'grim', to: 'town', arm: 'bow', n: 5, warn: 600, take: 0 },
      { at: 51 * 600, every: 9 * 600, god: 1, from: 'grim', to: 'town', arm: 'bow', n: 6, warn: 600, take: 0 },
    ],
    /** These never leave the wall */
    garrisons: [{ god: 1, town: 'grim', n: 14 }, { god: 1, town: 'grim', n: 6, arm: 'bow' }],
  },
});
