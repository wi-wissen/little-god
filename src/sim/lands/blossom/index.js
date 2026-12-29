// Land 5, the blossom coast: world.py and mission.py (docs/SKRIPTE.md), its numbers in data/lands/blossom.js. Here the deeds that
// only this land knows and the raids its story calls.

import { HOME, LION, TOWNS } from '../../data/lands/blossom.js';
import { M, dist } from '../../fixed.js';
import { scriptLand } from '../../scripting/land.js';
import { creatureOf } from '../../systems/creature.js';
import { stopFlight } from '../../systems/physics.js';
import { speak } from '../../systems/goals/talk.js';
import { number } from '../../systems/goals/tree.js';
import { godId, placeOf, thing, townBy } from '../../systems/goals/world.js';
import { isFree } from '../../town.js';
import { ACTS, calledRaids, command, finishRow, sit } from '../cast.js';
import { ACTS as TRIFLES } from '../trifles.js';

/** What the middle of Silkhaven adds to its impress */
const splendour = (w) => [...w.sim.all('building')].find((b) => b.type === 'centre' && w.sim.get(b.town)?.name === 'silk')?.place ?? 0;

export default scriptLand('blossom', {
  balance: { ...TOWNS, home: HOME, lion: LION },
  acts: {
    ...ACTS,
    /** Ioshi is embarrassed: a tenth less splendour, given back by proud after 20 minutes */
    shame(w, [row]) { const had = splendour(w); ACTS.shine(w, ['silk', '-10', 'percent']); w.state.shame = had - splendour(w); finishRow(w, row); },
    proud(w) { ACTS.shine(w, ['silk', String(w.state.shame ?? 0)]); delete w.state.shame; },
    /** The land is won before anybody has seen the portrait: the talk about it goes before the farewell */
    gallery(w) {
      if (w.rows.e5?.s === 2) return;
      for (const id of ['e5', 'portrait', 'portrait2', 'portrait3']) speak(w, `l5.${id}`, { scene: 'out' });
      finishRow(w, 'e5');
    },
    /** rest(ioshi,15s): the own creature and hers sit down together, unless one of them has an order or a fight */
    rest(w, [god, time]) {
      for (const c of [w.creature, creatureOf(w.sim, godId(w, god))]) {
        if (!c || c.order || c.fight || c.grip || c.tantrum || c.frantic || c.leg?.ordered || ['faint', 'duel'].includes(c.act) || c.heldBy !== undefined) continue;
        if (c.holds || c.carry) continue;
        Object.assign(c, { act: '', thought: '', target: 0, step: 0, path: null, leg: null, anim: 'sit', until: w.sim.tick + number(time) });
      }
    },
    /** keepTrees(Pback,22): no forester fells what stands around there */
    keepTrees(w, [place, r]) { const p = placeOf(w, place); if (p) for (const t of w.sim.near(p.x, p.z, Number(r) * M, 'tree')) if (!t.uprooted) t.kept = 1; },
    /** arrow(relic:arrow,Pfork,astray,Pwet,tour1 …): whoever takes the signpost and lets go of it anywhere has turned it round, it stands in its place again.
     *  While it points the wrong way the row is done and the others walk there, otherwise they come back to where they stood */
    arrow(w, [what, place, row, wrong, ...tour]) {
      const { sim } = w, e = thing(w, what), p = placeOf(w, place), o = placeOf(w, wrong), st = w.rows[row];
      if (!e || !p || !o || e.heldBy !== undefined || (e.x === p.x && e.z === p.z && !e.fly)) return;
      if (e.fly) stopFlight(sim, e);
      sim.move(e, p.x, p.z); delete e.y; e.rot = 0; e.stage = e.stage ? 0 : 1; e.home = [p.x, p.z];
      Object.assign(st, { s: e.stage ? 2 : 1, at: sim.tick });
      tour.forEach((key, i) => TRIFLES.walk(w, [key, 'stand', e.stage ? wrong : `Ptour${i + 1}`, place]));
    },
    sit,
    /** perform(Pstage,14,q2): sent there by the player since the quest began, the creature hears the music and dances as soon as somebody is there to see it */
    perform(w, [place, r, id]) {
      const { sim, creature: c } = w, p = placeOf(w, place), R = Number(r) * M, sent = (q) => q && dist(q.x, q.z, p.x, p.z) <= R;
      if (!c || !p || c.order || c.fight || c.act === 'dance' || c.act === 'go' || dist(c.x, c.z, p.x, p.z) > R) return;
      if (!(c.told?.at >= w.rows[id].at && sent(c.told)) && !(c.leash?.laid && sent(c.leash))) return;
      const next = sim.nearest(c.x, c.z, R, 'person', (q) => isFree(q) && !q.door && !q.named);
      if (next) command(w, w.me, { type: 'creatureUse', target: next.id, deed: 'dance' }); else if (!c.act) c.until = Math.max(c.until, sim.tick + 15); // nobody there yet
    },
  },
  /** Taken by force it is always the deal about the boats of the fishermen; the long farewell is for friends, the short one for everybody else */
  more: { farewell: (w, side) => { const t = townBy(w, 'silk'); return t && t.god === w.me ? 'b' : side === 'g' ? 'g' : 'n'; }, raids: calledRaids(1, [['silk', 'bow'], ['silk', 'sword']]) },
});
