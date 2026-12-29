// Land 6, the silent lake: world.py and mission.py (docs/SKRIPTE.md), its numbers in data/lands/lake.js. Here are only the deeds of its own.

import { M, dist, dist2, icos, idiv, isin, TRIG } from '../../fixed.js';
import { ENVOYS, HOME, LION, TOWNS } from '../../data/lands/lake.js';
import { BUILDINGS } from '../../data/buildings.js';
import { walkTo } from '../../nav.js';
import { isAdult, isFree } from '../../town.js';
import { addPlatoon, menOf } from '../../systems/army.js';
import { dissolve } from '../../systems/army/muster.js';
import { isWall } from '../../systems/army/fight.js';
import { addFavour, addFear } from '../../systems/convert.js';
import { named } from '../../systems/people.js';
import { leaveTown } from '../../systems/people/life.js';
import { number } from '../../systems/goals/tree.js';
import { speak } from '../../systems/goals/talk.js';
import { godId, placeOf, tag, tagged, thing, townBy } from '../../systems/goals/world.js';
import { scriptLand } from '../../scripting/land.js';
import { ACTS, addGuest, calledRaids, command, fair, finishRow } from '../cast.js';
import { ACTS as TRIFLES } from '../trifles.js';

/** Soldiers of a god */
const troops = (w, god) => [...w.sim.all('platoon')].filter((q) => q.god === god);
const close = (a, b, r) => dist2(a.x, a.z, b.x, b.z) <= r * M * r * M;
/** What a catapult reaches first of a town, its middle excepted: walls before houses; swords harm houses only */
function outermost(sim, t, q, engine) {
  let best = 0, top = 0;
  for (const b of sim.all('building')) {
    if (b.town !== t.id || b.site || b.type === 'centre' || (isWall(b) && !engine) || BUILDINGS[b.type].group === 'decor') continue;
    const d = dist(b.x, b.z, q.x, q.z) + (isWall(b) ? 0 : 1000 * M);
    if (!best || d < top) { best = b.id; top = d; }
  }
  return best;
}
/** The own creature goes along the circle, unless it has an order, a fight or a place of its own */
function trot(w, t, a) {
  const c = w.creature;
  if (!c || c.order || c.fight || c.leash || c.leg?.ordered && c.act !== 'go' || ['faint', 'duel'].includes(c.act)) return;
  command(w, w.me, { type: 'creatureGo', x: t.x + idiv(isin(a) * 13 * M, TRIG), z: t.z + idiv(icos(a) * 13 * M, TRIG) });
}
const acts = {
  ...ACTS,
  /** thanks(moon,25): favour, or fear for those who are feared anyway */
  thanks(w, [name, n]) { const t = townBy(w, name); if (t) (w.god.alignment < 0 ? addFear : addFavour)(w.sim, t, 0, Number(n) * 10); },

  // ---------- Captain Bo ----------
  /** So many people of a town stand at the border with a flag, for so long. */
  deserters(w, [name, place, n, wait]) {
    const { sim } = w, t = townBy(w, name), p = placeOf(w, place), home = townBy(w, 'town');
    if (!t || !home) return;
    const men = [...sim.all('person')].filter((q) => q.town === t.id && !q.named && !q.platoon && isFree(q) && isAdult(sim, q)).slice(0, Number(n));
    men.forEach((q, i) => { leaveTown(sim, q, 0); sim.move(q, p.x + (i % 4) * M, p.z + idiv(i, 4) * M); Object.assign(q, { path: null, act: 'wait', step: 1, until: sim.tick + 100 }); });
    addGuest(sim, 'bo', { x: p.x - 2 * M, z: p.z }, { age: 41, sex: 0 });
    if (!men.length) return;
    const g = sim.add({ kind: 'group', x: p.x, z: p.z, rot: 0, town: t.id, god: 0, people: men.map((q) => q.id), since: sim.tick, to: [p.x, p.z], next: sim.tick + number(wait) });
    g.tale = 1; // sent away or forgotten they are none of the player's sins
    tag(sim, g, 'bo');
    w.state.bo = men.map((q) => q.id);
    sim.emit('groupComes', { id: g.id, town: t.id, god: 0, n: men.length, x: g.x, z: g.z });
  },
  /** The captain lives with the player from now on. */
  moveIn(w) { const p = named(w.sim, 'bo'), t = townBy(w, 'town'); if (p && t) p.town = t.id; },
  /** The falcon is in the air with the list: nobody can take them in any more, and what the captain says about it he says when they are led away */
  sold(w) { const g = tagged(w.sim, 'bo'); if (g) { g.refused = 1; g.next = 0; } (w.own.told ??= []).push('l6.q2.b'); },
  /** depart(Pfield): the captain and his people go there … departed: and are gone */
  depart(w, [place]) {
    const { sim } = w, g = tagged(sim, 'bo'), p = placeOf(w, place), bo = named(sim, 'bo'); if (!p) return;
    if (g) sim.remove(g);
    [bo, ...(w.state.bo ?? []).map((id) => sim.get(id))].forEach((q, i) => { if (q?.kind === 'person' && !q.town && isFree(q) && walkTo(sim, q, p.x + (i % 3) * M, p.z + idiv(i, 3) * M, { near: 2 * M }) && q.path) Object.assign(q, { act: 'wander', anim: 'walk', step: 0, aim: 0, until: 0 }); });
  },
  departed(w) { const { sim } = w, g = tagged(sim, 'bo'); if (g) sim.remove(g); for (const q of [named(sim, 'bo'), ...(w.state.bo ?? []).map((id) => sim.get(id))]) if (q?.kind === 'person' && !q.town && q.heldBy === undefined) sim.remove(q); },
  /** guards(Pguard1 …, Pferry2): soldiers of Ioshi stand there and look across */
  guards(w, places) { const look = places.at(-1); places.slice(0, -1).forEach((p, i) => { TRIFLES.extra(w, [`guard${i + 1}`, String(27 + i * 3), String(i % 2), 'stand', p, look]); TRIFLES.guard(w, [`guard${i + 1}`]); }); },
  /** Round and round the square, beautifully: the captain, his people, and a creature that has nothing else to do */
  parade(w) {
    const { sim } = w, t = townBy(w, 'town');
    if (!t) return;
    const first = idiv(sim.tick * 14, 10), bo = named(sim, 'bo');
    trot(w, t, first - 90);
    [bo?.id, ...(w.state.bo ?? [])].forEach((id, i) => {
      const p = sim.get(id), a = first + 440 - i * 40;
      if (p?.kind !== 'person' || p.town !== t.id || !isFree(p) || p.platoon || ['sleep', 'eat', 'down', 'flee'].includes(p.act)) return;
      if (walkTo(sim, p, t.x + idiv(isin(a) * 13 * M, TRIG), t.z + idiv(icos(a) * 13 * M, TRIG), { near: 2 * M }) && p.path) Object.assign(p, { act: 'wander', anim: 'walk', step: 0, aim: 0, until: 0 });
    });
  },
  /** All of them stand; the creature notices it a step later. */
  halt(w) {
    const { sim } = w, t = townBy(w, 'town');
    for (const id of [named(sim, 'bo')?.id, ...(w.state.bo ?? [])]) { const p = sim.get(id); if (p?.kind === 'person' && p.act === 'wander' && isFree(p)) Object.assign(p, { act: 'wait', step: 1, aim: 0, path: null, anim: 'stand', until: sim.tick + 80 }); }
    if (t) trot(w, t, idiv(sim.tick * 14, 10));
  },
  /** The lake runs across to the other side; the picture is drawn by render/views/story.js */
  swell(w) { w.state.swell = w.sim.tick; },
  /** The bar at the shore goes up. What has been begun comes to its end: the twelve who were sold, the children on the water or on the wrong side of the lake.
   *  Whoever wins before the first boats came sees their sails pass by and the landing sway */
  farewell(w) {
    const { sim, rows } = w, P = sim.def.places, out = (line) => speak(w, line, { scene: 'out' }), look = (p) => sim.emit('look', { god: w.me, x: p.x, z: p.z });
    if (rows.flown?.s === 2 && rows.arrest?.s !== 2) { out('l6.q2.b'); look(P.Pbo); finishRow(w, 'arrest'); acts.departed(w); }
    if (rows.reunion?.s !== 2) {
      const boat = thing(w, 'relic:boat'), kids = ['nuri', 'ferry1', 'ferry2', 'ferry3', 'ferry4'], aboard = rows.aboard?.s === 2;
      if (boat && aboard) { delete boat.sail; if (isFree(boat)) sim.move(boat, P.Pboat1.x, P.Pboat1.z); TRIFLES.ashore(w, ['relic:boat', 'Pferry1']); }
      kids.forEach((key, i) => { const p = named(sim, key); if (p && isFree(p)) { delete p.y; sim.move(p, P.Pferry1.x + (i - 2) * 1100, P.Pferry1.z - (i % 2) * 900); if (p.extra) TRIFLES.turn(w, [key, 'stand', 'Pferry1', 'Psouth2']); } });
      finishRow(w, 'reunion');
      // On foot, with Mira: the last bit she was pulled along
      if (!aboard) { out('l6.path1'); look(P.Pferry1); out('l6.path2'); finishRow(w, 'path1'); finishRow(w, 'path2'); }
    }
    if (rows.e2?.s === 2) return;
    w.state.swell = w.state.sails = sim.tick;
    for (const p of [P.Pash, P.Pferry1]) look(p);
  },
  /** aid(moon,12): archers of a town come to help and stand before the own town */
  aid(w, [name, n]) {
    const t = townBy(w, name), home = townBy(w, 'town'), known = new Set(troops(w, t?.god ?? -1).map((q) => q.id));
    if (!t || !home) return;
    ACTS.arm(w, [name, 'bow', n, '-20', '20']);
    for (const q of troops(w, t.god)) if (!known.has(q.id)) command(w, t.god, { type: 'order', target: q.id, x: home.x + 40 * M, z: home.z - 24 * M });
  },

  // ---------- envoys of the ash ----------
  /** boats(tezca,town): grey sails, a minute before they land */
  boats(w, [god, to]) {
    const { sim } = w, { Pash } = sim.def.places, b = (w.state.boats ??= { n: 0, list: [], met: 0 }), t = townBy(w, to), g = godId(w, god);
    if (!t || g < 0) return;
    b.list.push({ at: sim.tick + ENVOYS.warn, n: Math.min(ENVOYS.most, ENVOYS.first + ENVOYS.more * b.n++), to });
    if (t.god >= 0) sim.emit('warning', { god: t.god, town: t.id, by: g, x: Pash.x, z: Pash.z, in: ENVOYS.warn });
  },
  /** Who is due steps ashore; those who stand about are sent on. An attack on `guarded` that was beaten off with help finishes a row: `row` when that town belonged to somebody else as it came, `own` when it was the player's */
  landing(w, [god, guarded, row, own]) {
    const { sim, state } = w, { Pash, Pcamp } = sim.def.places, b = state.boats, g = godId(w, god), camp = [...sim.all('town')].find((t) => t.name === 'ash');
    if (!b || !camp) return;
    for (const s of b.list.filter((x) => x.at <= sim.tick)) {
      b.list.splice(b.list.indexOf(s), 1);
      camp.god = g; delete camp.ruin;
      camp.stock.food = Math.max(camp.stock.food, 1500);
      const n = s.to === 'town' ? fair(w, s.n, ENVOYS) : s.n, troop = [addPlatoon(sim, camp, 'sword', n, Pcamp.x - 14 * M, Pcamp.z + 4 * M, { level: 1 })];
      if (n >= ENVOYS.engineWith && sim.tick >= ENVOYS.engineFrom && s.to === 'town') troop.push(addPlatoon(sim, camp, 'catapult', 10, Pcamp.x - 14 * M, Pcamp.z - 12 * M));
      for (const q of troop) (b.out ??= {})[q.id] = [s.to, sim.tick + ENVOYS.stay];
      sim.emit('landed', { god: g, n, x: Pash.x, z: Pash.z });
    }
    const moon = townBy(w, guarded), all = troops(w, g);
    for (const q of all) {
      const [to, until] = b.out?.[q.id] ?? ['town', 0], target = townBy(w, to);
      if (sim.tick < until) {
        // At home it is houses they are after, the town itself they leave to the player
        if (target && target.god !== g && !q.order && !q.busy) command(w, g, { type: 'order', target: q.id, at: q.arm === 'catapult' || !target.god ? outermost(sim, target, q, q.arm === 'catapult') : target.id });
      } else if (!close(q, Pcamp, 34)) {
        if (q.order !== 'move') command(w, g, { type: 'order', target: q.id, x: Pcamp.x - 14 * M, z: Pcamp.z });
      } else {
        // The boat is waiting
        const men = menOf(sim, q);
        dissolve(sim, q);
        for (const p of men) sim.remove(p);
        delete b.out[q.id];
      }
    }
    for (const id in b.out) if (!sim.get(Number(id))) delete b.out[id];
    if (!moon) return;
    const foes = all.some((q) => close(q, moon, 60)), helped = foes && (troops(w, 0).some((q) => close(q, moon, 60)) || (w.creature && w.creature.act !== 'faint' && close(w.creature, moon, 60)));
    if (foes) b.whose ??= moon.god;
    if (helped) b.met = 1; else if (!foes) { if (b.met) { const id = b.whose === 0 ? own : row; if (w.rows[id]?.s !== 2) finishRow(w, id); } b.met = 0; delete b.whose; }
  },
};

export default scriptLand('lake', {
  balance: { towns: TOWNS, home: HOME, envoys: ENVOYS, lion: LION },
  acts,
  more: { raids: calledRaids(1, [['moon', 'bow'], ['moon', 'sword']]) },
});
