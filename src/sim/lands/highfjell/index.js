// Land 4, the High Fjell: world.py and mission.py (docs/SKRIPTE.md), its numbers in data/lands/highfjell.js. Here the deeds that
// only this land knows and the raids its story calls.

import { COW, HOME, TOWNS } from '../../data/lands/highfjell.js';
import { M, dist2 } from '../../fixed.js';
import { addRelic, relicOf } from '../../systems/relics.js';
import { apart } from '../../systems/trifles.js';
import { isFree } from '../../town.js';
import { named } from '../../systems/people.js';
import { creatureOf, godId, placeOf, thing, townBy } from '../../systems/goals/world.js';
import { scriptLand } from '../../scripting/land.js';
import { ACTS, calledRaids, finishRow } from '../cast.js';

const walls = (w, name) => [...w.sim.all('building')].filter((b) => b.type === 'strongWall' && !b.site && w.sim.get(b.town)?.name === name);
/** The piece of the wall of a town that is closest to falling, and the one closest to a place */
const weakest = (w, name) => walls(w, name).sort((a, b) => a.hp - b.hp || a.id - b.id)[0];
const nearest = (w, name, p) => walls(w, name).sort((a, b) => dist2(a.x, a.z, p.x, p.z) - dist2(b.x, b.z, p.x, p.z) || a.id - b.id)[0];

/** Metres to the fainted cow within which she is held, squared */
const REACH = (10 * M) ** 2;
const again = (w, id) => { const st = w.rows[id]; if (st?.s === 2) Object.assign(st, { s: 1, at: w.sim.tick }); };

export default scriptLand('highfjell', {
  balance: { ...TOWNS, home: HOME, cow: COW },
  acts: {
    ...ACTS,
    /** mark(high): the weakest piece of the wall is known from now on (building.marked, for the renderer) */
    mark(w, [name]) { const b = weakest(w, name); if (b) { b.marked = 1; w.sim.emit('look', { god: 0, x: b.x, z: b.z }); } },
    /** clear(high): the piece with the crack, the closest one to the player as for wound(), is shown and stays whole; nobody is up there any more */
    clear(w, [name]) { const h = townBy(w, 'town'), b = h && nearest(w, name, h); if (b) w.sim.emit('look', { god: 0, x: b.x, z: b.z }); },
    /** referee(hromm,Pduel,16,crowded): soldiers of anybody in the ring while the two of them wrestle: the row is done */
    referee(w, [god, place, r, id]) {
      const a = w.creature, b = creatureOf(w, godId(w, god)), p = placeOf(w, place);
      if (!p || a?.act !== 'duel' || b?.act !== 'duel' || w.rows[id]?.s === 2) return;
      if ([...w.sim.near(p.x, p.z, Number(r) * M, 'person')].some((q) => q.platoon && isFree(q))) finishRow(w, id);
    },
    /** part(hromm,14): he calls it off. Nobody has won; both go apart and may begin again */
    part(w, [god, r]) {
      const a = w.creature, b = creatureOf(w, godId(w, god)), { duel } = w.sim.sys;
      if (!a || !b || a.act !== 'duel') return;
      duel.fights = duel.fights.filter((f) => f.a !== a.id && f.b !== a.id);
      for (const c of [a, b]) Object.assign(c, { act: '', thought: '', fight: null, target: 0, leg: null, path: null, step: 0, anim: 'idle', until: w.sim.tick + 20 });
      ACTS.aside(w, [god, r]);
    },
    /** reopen(crowded): a row that only a deed can finish waits again */
    reopen: (w, [id]) => again(w, id),
    /** hold(hromm,down,held): sent to the fainted one after that row, and there: it holds her, the row is done. Sent anywhere else, or gone, it lets her go, and the row is open again */
    hold(w, [god, from, id]) {
      const c = w.creature, b = creatureOf(w, godId(w, god)), t = c?.told, on = t && b?.act === 'faint' && t.at > (w.rows[from]?.at ?? w.sim.tick) && dist2(t.x, t.z, b.x, b.z) <= REACH && dist2(c.x, c.z, b.x, b.z) <= REACH;
      if (!on) { again(w, id); return; }
      if (w.rows[id]?.s !== 2) finishRow(w, id);
      if (!c.act && !c.order) c.until = Math.max(c.until, w.sim.tick + 15);
    },
    /** spare(hromm,18): after his "please" the own creature lets go of her and steps back; hers may get up */
    spare(w, args) { const c = w.creature, b = creatureOf(w, godId(w, args[0])); if (c) c.told = null; ACTS.aside(w, args); if (b?.act === 'faint') b.until = Math.min(b.until, w.sim.tick + 50); },

    // ---------- the messenger ----------
    /** tube(wallplan,jorun): she carries the plan in an open tube on her back; lifted, she takes it along. Whoever takes it out has the plan alone */
    tube(w, [key, who]) {
      const { sim, state } = w, p = named(sim, who), e = relicOf(sim, key), tie = (plan) => { plan.on = p.id; plan.back = 560; state.tube = 'on'; };
      if (!p || state.tube === 'out') return;
      if (e?.heldBy !== undefined) { state.tube = 'out'; delete e.back; return; } // taken out
      if (!isFree(p)) { if (e) sim.remove(e); state.tube = 'in'; return; }
      if (!e) tie(apart(sim, () => addRelic(sim, key, p.x, p.z, { mass: 20 }))); else if (e.on !== p.id && !e.fly) { sim.move(e, p.x, p.z); tie(e); }
    },
    /** unroll(relic:wallplan,siegeworks,12,unrolled): lying so close to such a building of one's own, the row is done */
    unroll(w, [what, type, r, id]) {
      const e = thing(w, what), home = townBy(w, 'town');
      if (!e || !home || !isFree(e) || e.on || e.fly || w.rows[id]?.s === 2) return;
      if ([...w.sim.near(e.x, e.z, Number(r) * M, 'building')].some((b) => b.type === type && !b.site && w.sim.get(b.town)?.god === 0)) finishRow(w, id);
    },
    /** spurn(steam): whatever this village felt for the player is over */
    spurn(w, [name]) { const t = townBy(w, name); if (t?.favour) delete t.favour[w.me]; },

    /** onwall(sister,high): an extra stands on top of the closest piece of the wall (for the renderer: people.js) */
    onwall(w, [key, name]) {
      const p = named(w.sim, key), b = p?.extra && nearest(w, name, p);
      if (b) { if (dist2(p.x, p.z, b.x, b.z) > 25 * M * M) w.sim.move(p, b.x, b.z); Object.assign(p, { on: 1, wall: b.id }); }
    },
    /** offwall(sister,Pinside): … and comes down behind it, unless the hand has taken her down already */
    offwall(w, [key, place]) { const p = named(w.sim, key), at = placeOf(w, place); if (p?.on && at) { w.sim.move(p, at.x, at.z); p.on = p.wall = 0; } },
  },
  more: {
    /** The ring comes before the alignment (goals/actions.js, landSide) */
    farewell: (w) => (w.god.flags?.vassal ? 'b' : w.god.flags?.friend ? 'g' : ''),
    raids: calledRaids(1, [['thun', 'sword'], ['thun', 'bow'], ['high', 'sword'], ['high', 'catapult']]),
  },
});
