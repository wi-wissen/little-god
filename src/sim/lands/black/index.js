// Land 7, the black shore: world.py and mission.py (docs/SKRIPTE.md), its numbers in data/lands/black.js. Here are only the deeds of its own.

import { ARMS } from '../../data/army.js';
import { M, TURN, dist2, idiv } from '../../fixed.js';
import { START, TOWNS, WAVES, WOLF } from '../../data/lands/black.js';
import { menOf } from '../../systems/army.js';
import { lift } from '../../systems/army/roster.js';
import { calm, enrich, lava, quake } from '../../systems/ash.js';
import { nearCount, placeOf, tag, tagged, thing, townBy, within } from '../../systems/goals/world.js';
import { stopFlight } from '../../systems/physics.js';
import { delay } from '../../systems/rival.js';
import { addSheep, tell } from '../../systems/trifles.js';
import { buildingsOf, isDone, isFree } from '../../town.js';
import { walkTo, walkable } from '../../nav.js';
import { named } from '../../systems/people.js';
import { scriptLand } from '../../scripting/land.js';
import { command, fair, finishRow } from '../cast.js';
import { openGround } from '../parts.js';
import { acts as shared, garrisons, own, planned, raid, ready, tie, wolfOf } from '../tezca.js';

const acts = {
  ...shared,
  /** wave(k): the k-th wave, 0 = one of the later ones. The mountain trembles with every one of them. */
  wave(w, [k]) {
    const { sim } = w, tezca = 1, i = Number(k), o = own(w);
    if (!ready(w, tezca, ATTACK)) return;
    let n = i ? WAVES.first[i - 1] : sim.rng.range(...WAVES.later);
    if (o.hungry) { o.hungry--; n = idiv(n * WAVES.hunger, 1000); }
    n = fair(w, n, WAVES);
    raid(w, CAMP, n, 'sword', { take: i && i < WAVES.takeFrom ? 0 : 1, bring: 1 });
    if (n >= WAVES.engineWith && (!i || i >= WAVES.engineFrom)) raid(w, CAMP, 1, 'catapult', { bring: 1 });
    tremble(sim);
    if (i && i < 5) o.shook = (o.shook ?? 0) + 1;
  },
  /** Ixa has heard it four times: first the earth, then the wave. */
  counted(w) { if (own(w).shook === 4) finishRow(w, 'four'); },
  /** Announced in the north … */
  feint(w) {
    const { Pnorth } = w.sim.def.places;
    if (!ready(w, 1, ATTACK)) return;
    finishRow(w, 'feinted');
    w.sim.emit('warning', { god: 0, town: placeOf(w, 'town').id, by: 1, x: Pnorth.x, z: Pnorth.z, in: ATTACK });
  },
  /** … and they come from the east */
  strike(w) {
    if (!ready(w, 1)) return;
    raid(w, CAMP, fair(w, own(w).hungry ? idiv(WAVES.feint * WAVES.hunger, 1000) : WAVES.feint, WAVES), 'sword', { warn: 0, bring: 1 });
    tremble(w.sim);
  },
  /** lunch(300,600,Pcamp): food for a camp, taken from the own stores, so much at a time until so much has arrived there. It lies farther out than the carriers of
   *  the town go, and like everything of the story the hand may lift it everywhere. */
  lunch(w, [part, all, camp]) {
    const { sim } = w, { Plunch } = sim.def.places, t = townBy(w, 'town'), n = Number(part);
    if (!t || t.stock.food < 2 * n || nearCount(w, 'food', camp, 12 * M) >= Number(all) || [...sim.all('pile')].some((p) => p.named === 'lunch' && (p.heldBy !== undefined || !within(w, camp, 12 * M, p.x, p.z)))) return;
    t.stock.food -= n;
    sim.add({ kind: 'pile', ...openGround(sim, Plunch.x, Plunch.z), res: 'food', amount: n, named: 'lunch' });
  },
  hunger(w, [n]) { own(w).hungry = Number(n); },
  calm: (w, [t]) => calm(w.sim, minutes(t)),
  lava: (w, [lane]) => lava(w.sim, lane),
  quake: (w, [n]) => quake(w.sim, /** @type {any} */ (Number(n))),
  enrich: (w, [n]) => enrich(w.sim, Number(n)),
  /** Soldiers who slept well endure more, permille; 0: as before */
  rested(w, [more]) {
    for (const q of w.sim.all('platoon')) if (q.god === 0) for (const p of menOf(w.sim, q)) {
      const top = idiv(lift(q.level, q.arm === 'catapult' ? 100 : ARMS[q.arm].hp) * (1000 + Number(more)), 1000);
      p.hp = Math.max(1, idiv(p.hp * top, p.maxHp)); p.maxHp = top;
    }
  },
  /** Later sneaks around the herd and runs from the creature of the player. */
  prowl(w) {
    const { ember, Pherd } = w.sim.def.places, wolf = wolfOf(w), c = w.creature, r = WOLF.flee * M;
    if (!wolf || w.state.result) return;
    const o = own(w), afraid = c && dist2(c.x, c.z, wolf.x, wolf.z) < r * r;
    if (afraid) o.scared = w.sim.tick + WOLF.away;
    tie(wolf, (o.scared ?? 0) > w.sim.tick ? ember : Pherd, WOLF.leash);
  },
  /** The farewell is over: the creature sits down beside her, wherever it was. */
  beside(w, [key]) {
    const { sim } = w, c = w.creature, m = named(sim, key);
    if (!c || !m || c.heldBy !== undefined || c.act === 'faint') return;
    const at = [4, 6, 9, 13].flatMap((r) => [[r, 1], [-r, 1], [1, r], [1, -r], [r, r], [-r, r], [r, -r], [-r, -r]]).map(([x, z]) => ({ x: m.x + x * M, z: m.z + z * M })).find((p) => walkable(sim, p.x, p.z));
    if (!at) return;
    sim.move(c, at.x, at.z);
    Object.assign(c, { act: '', thought: '', target: 0, path: null, anim: 'sit', until: sim.tick + 200, rot: m.rot });
  },
  /** hush(3m): attacks that were announced wait so long */
  hush: (w, [t]) => delay(w.sim, 1, minutes(t)),
  /** runs(ixa,Pixa): a figure hurries to its new place */
  runs(w, [key, place]) {
    const p = named(w.sim, key), to = placeOf(w, place);
    if (!p || !to) return;
    p.stay = [to.x, to.z];
    if (isFree(p) && walkTo(w.sim, p, to.x, to.z, { near: M }) && p.path) Object.assign(p, { act: 'wander', anim: 'run', step: 0, aim: 0, until: 0 });
  },
  /** come(Pflank): the creature is called there */
  come(w, [place]) { const p = placeOf(w, place); if (p) command(w, 0, { type: 'creatureGo', x: p.x + 4 * M, z: p.z + M }); },
  face(w, [what, deg]) { const e = thing(w, what); if (e) e.rot = idiv(Number(deg) * TURN, 360); },
  /** freight(relic:evac,relic:chest): it stands on the middle bench of the boat from now on */
  freight(w, [boat, what]) { const e = thing(w, boat), o = thing(w, what); if (e && o && isFree(o)) { stopFlight(w.sim, o); o.moored = 1; e.freight = o.id; } },
  /** getoff(relic:evac,Pcase,oldwoman,oldman): these two leave the boat; the first one sits down, the other one stays beside her */
  getoff(w, [boat, place, ...who]) {
    const { sim } = w, e = thing(w, boat), at = placeOf(w, place);
    if (!e?.crew || !at) return;
    who.forEach((key, i) => {
      const p = named(sim, key);
      if (!p || !e.crew.includes(p.id)) return;
      e.crew = e.crew.filter((id) => id !== p.id);
      delete p.y;
      sim.move(p, at.x + i * 1300, at.z + i * 500);
      tell(sim, p, i ? 'stand' : 'sit', [[p.x, p.z], [e.x, e.z]]);
    });
  },
  hail(w, [boat]) { const e = thing(w, boat); if (e) e.hail = w.sim.tick + 14; },
  /** The boat is out of sight, with everybody in it. */
  sink(w, [boat]) { const e = thing(w, boat); if (!e) return; for (const id of [...(e.crew ?? []), e.freight]) { const p = w.sim.get(id); if (p) w.sim.remove(p); } w.sim.remove(e); },
  /** cart(relic:handcart,carter): he pulls it to the workshop, without one to the centre */
  cart(w, [what, who]) {
    const { sim } = w, e = thing(w, what), p = named(sim, who), t = townBy(w, 'town');
    if (!e || !p?.extra || !t) return;
    const list = buildingsOf(sim, t.id).filter(isDone), b = ['siegeworks', 'armoury', 'centre'].map((k) => list.find((o) => o.type === k)).find(Boolean) ?? t, to = openGround(sim, b.x, b.z + idiv(b.d ?? 0, 2) + 5 * M);
    e.tow = p.id; own(w).cargo = [to.x, to.z];
    tell(sim, p, 'go', [[to.x, to.z], [b.x, b.z]]); p.extra.then = 'stand';
  },
  arriving(w, [what, id]) { const e = thing(w, what), to = own(w).cargo; if (e && to && dist2(e.x, e.z, ...to) < (7 * M) ** 2) finishRow(w, id); },
  /** strays(Pa,Pb): sheep that stand all alone on the slope, tagged stray1, stray2 … */
  strays(w, names) { names.forEach((n, i) => { const p = placeOf(w, n); if (p) tag(w.sim, addSheep(w.sim, p.x, p.z), `stray${i + 1}`); }); },
  /** The wolf is behind them, so they run to the herd and belong to it from now on. */
  gather(w, [to]) {
    const { sim } = w, p = placeOf(w, to);
    for (const key of ['stray1', 'stray2']) {
      const a = tagged(sim, key), r = 8 * M * (key === 'stray1' ? 1 : -1);
      if (!a || !p || !isFree(a) || dist2(a.x, a.z, p.x, p.z) < (20 * M) ** 2) continue;
      a.home = [p.x, p.z];
      if (!(a.act === 'flee' && a.path) && walkTo(sim, a, p.x + r, p.z + 4 * M)) { a.act = 'flee'; a.anim = 'run'; a.until = sim.tick + 600; }
    }
  },
};
/** They gather in front of Slag, where the camp is; without Slag they come from Ember. */
const CAMP = ['slag', 'ember'], ATTACK = 600, minutes = (t) => Number(t.replace('m', '')) * 600;
function tremble(sim) {
  quake(sim, 2);
  if (sim.rng.int(100) < WAVES.lava) lava(sim, Object.keys(sim.def.volcano.lanes)[sim.rng.int(3)], { delay: ATTACK });
}

export default scriptLand('black', {
  balance: { towns: TOWNS, start: START, wolf: WOLF },
  acts,
  more: { raids: planned('slag'), garrisons: garrisons(TOWNS), towns: TOWNS, renamed: { feint: 'e4' } },
});
