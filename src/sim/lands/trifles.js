// Deeds for the small hidden things of a land: trifle() in its mission.py says when one is found, these set the scene. Every land with a
// script knows them (scripting/ask.js). What the extras do then: systems/trifles.js.

import { TRIFLES as K } from '../data/trifles.js';
import { finishRow } from './cast.js';
import { named } from '../systems/people.js';
import { isFree } from '../town.js';
import { launch, stopFlight } from '../systems/physics.js';
import { plantTree } from '../systems/flora.js';
import { dist, heading, idiv } from '../fixed.js';
import { placeOf, tag, tagged, thing } from '../systems/goals/world.js';
import { addExtra, addSheep, apart, disembark, embark, isPerched, perch, piled, pileUp, setRolling, setSail, tell } from '../systems/trifles.js';

const spots = (w, names) => names.map((n) => placeOf(w, n)).filter(Boolean).map((p) => [p.x, p.z]);

export const ACTS = {
  /** extra(seeker,8,1,seek,Pa,Pb,Pc): somebody for the scene, so many years old (sex 1: a woman), stands at the first place and does this, with those places */
  extra(w, [key, age, sex, act, ...places]) {
    const at = spots(w, places);
    if (at.length) tell(w.sim, addExtra(w.sim, key, { x: at[0][0], z: at[0][1] }, { age: Number(age), sex: Number(sex) }), act, at);
  },
  /** turn(seeker,romp,Pa,Pb): from now on it does something else */
  turn(w, [key, act, ...places]) { const p = named(w.sim, key); if (p?.extra) tell(w.sim, p, act, spots(w, places)); },
  /** folk(ash,shepherd,dozer): what people they are of, for those who belong to no town; only for the picture */
  folk(w, [people, ...keys]) { for (const key of keys) { const p = named(w.sim, key); if (p) p.folk = people; } },
  /** guard(dozer): this one carries the arms of a soldier; he belongs to no troop */
  guard(w, [key]) { const p = named(w.sim, key); if (p?.extra) p.job = 'soldier'; },
  /** hang(relic:shirt,Ptree,430,80,100): a thing hangs so many centimetres above a place, so many aside and to the south, until the hand takes it */
  hang(w, [what, place, high, aside = '0', south = '0']) {
    const e = thing(w, what), p = placeOf(w, place);
    if (!e || !p || !isFree(e)) return;
    w.sim.move(e, p.x + Number(aside) * 10, p.z + Number(south) * 10);
    e.y = w.sim.terrain.heightAt(p.x, p.z) + Number(high) * 10;
  },
  /** drop(relic:shirt): what hangs falls down */
  drop(w, [what]) { const e = thing(w, what); if (e && isFree(e) && e.y !== undefined) launch(w.sim, e, { x: e.x, y: e.y, z: e.z, vx: 60, vy: 0, vz: 60 }); },
  /** plant(shirttree,Ptree,700,oak): a tree with this name */
  plant(w, [name, place, size, species]) {
    const p = placeOf(w, place);
    if (!p || tagged(w.sim, name)) return;
    const t = apart(w.sim, () => plantTree(w.sim, p.x, p.z, { size: Number(size), species }));
    /** @type {any} */ (t).named = name; // nobody fells it for its wood
    tag(w.sim, t, name);
  },
  /** perch(ewe,Phut,295): a sheep with this name stands so many centimetres above the place, unless there is one already; with 0 it grazes there */
  perch(w, [name, place, high]) {
    const p = placeOf(w, place);
    if (!p || tagged(w.sim, name)) return;
    const a = addSheep(w.sim, p.x, p.z);
    tag(w.sim, a, name);
    perch(w.sim, a, p.x, p.z, Number(high) * 10);
  },
  /** roof(Phut,295,two): animals the hand has set down there stand on top; with a second one the named row is done */
  roof(w, [place, high, id]) {
    const p = placeOf(w, place), { sim } = w;
    if (!p) return;
    for (const a of [...sim.near(p.x, p.z, K.roof, 'animal')]) if (isFree(a) && !isPerched(a)) {
      const other = [...sim.near(p.x, p.z, K.roof, 'animal')].some((b) => b !== a && isPerched(b));
      perch(sim, a, other ? p.x + 1300 : p.x, other ? p.z + 300 : p.z, Number(high) * 10);
      if (other) finishRow(w, id);
    }
  },
  /** snow(relic:snowball,Pbody,125,head,big): let go above this place it rolls down there and grows, and the second row is done when it has arrived;
   *  brought there small it lies so many centimetres above the place, and the first row is done */
  snow(w, [what, place, high, small, big]) {
    const e = thing(w, what), p = placeOf(w, place), { sim } = w, S = K.snow;
    if (!e || !p || !isFree(e) || e.fly || e.roll || e.y !== undefined) return;
    const d = dist(e.x, e.z, p.x, p.z);
    if (d > S.stop + 2500) { if (d <= S.far && sim.terrain.heightAt(e.x, e.z) - sim.terrain.heightAt(p.x, p.z) >= S.high) setRolling(sim, e, p.x, p.z); return; }
    if (e.stage) { if (w.rows[big]?.s !== 2) finishRow(w, big); return; }
    sim.move(e, p.x, p.z);
    Object.assign(e, { y: sim.terrain.heightAt(p.x, p.z) + Number(high) * 10, rot: 0 });
    finishRow(w, small);
  },
  /** pile(Ptower,relic:stone1,relic:stone2): these stones lie on each other there, the first one at the bottom */
  pile(w, [place, ...stones]) { const p = placeOf(w, place); if (p) stones.map((n) => thing(w, n)).filter(Boolean).forEach((e, i) => pileUp(w.sim, e, p.x, p.z, i)); },
  /** stack(Ptower,6,done,fallen): a stone set down there lies on top; with so many the first row is done. Whoever pulls one out from below others brings
   *  them down, and the second row is done */
  stack(w, [place, all, done, fallen]) {
    const p = placeOf(w, place), { sim } = w, H = K.pile.high;
    if (!p) return;
    const floor = sim.terrain.heightAt(p.x, p.z), stones = piled(sim, p.x, p.z), gap = stones.findIndex((e, i) => e.y !== floor + i * H);
    if (gap >= 0) {
      stones.slice(gap).forEach((e, i) => { const [vx, vz] = [[340, 150], [-260, 260], [90, -350], [-330, -110], [250, -240]][i % 5]; launch(sim, e, { x: e.x, y: e.y, z: e.z, vx, vy: 120 + 30 * i, vz }, -1, true); e.fell = 1; });
      if (w.rows[fallen]?.s !== 2) finishRow(w, fallen);
      return;
    }
    let n = stones.length;
    for (const e of [...sim.near(p.x, p.z, K.pile.reach, 'relic')]) if (isFree(e) && !e.fly && e.y === undefined && !e.fell) pileUp(sim, e, p.x, p.z, n++);
    if (n >= Number(all) && w.rows[done]?.s !== 2) finishRow(w, done);
  },
  /** mount(relic:lantern,Phook,190,done,1): set down near this place a thing hangs or lies there, so many centimetres high, in this stage; the row is done */
  mount(w, [what, place, high, id, stage]) {
    const e = thing(w, what), p = placeOf(w, place);
    if (!e || !p || !isFree(e) || e.fly || e.y !== undefined || dist(e.x, e.z, p.x, p.z) > K.hook) return;
    w.sim.move(e, p.x, p.z);
    e.y = w.sim.terrain.heightAt(p.x, p.z) + Number(high) * 10;
    if (stage !== undefined) e.stage = Number(stage);
    if (id && w.rows[id]?.s !== 2) finishRow(w, id);
  },
  /** stage(relic:lantern,0): a thing looks different from now on */
  stage(w, [what, n]) { const e = thing(w, what); if (e) e.stage = Number(n); },
  /** load(relic:skiff,skipper,row): a thing lies on somebody's head and goes along; with a row only when the hand has put it back there */
  load(w, [what, who, id]) {
    const e = thing(w, what), p = named(w.sim, who);
    if (!e || !p || e.on || !isFree(e) || !isFree(p) || e.fly || (id && dist(e.x, e.z, p.x, p.z) > K.hook)) return;
    e.on = p.id;
    if (id && w.rows[id]?.s !== 2) finishRow(w, id);
  },
  /** swing(relic:swing,Pswing,60,gentle,hard): it always comes back to its ropes, so many centimetres above the place. Let go near by it swings gently, thrown
   *  or from far away it goes right round; the row for that is done */
  swing(w, [what, place, high, gentle, hard]) {
    const e = thing(w, what), p = placeOf(w, place), { sim } = w;
    if (!e || !p || e.heldBy !== undefined) return;
    const y = sim.terrain.heightAt(p.x, p.z) + Number(high) * 10;
    if (e.y === y && e.x === p.x && e.z === p.z) return;
    // A house next to it has levelled the ground
    if (!e.fly && e.x === p.x && e.z === p.z && e.y !== undefined) { e.y = y; return; }
    const wild = !!e.fly || dist(e.x, e.z, p.x, p.z) > K.hook, first = e.push === undefined && e.y === undefined && e.x === p.x && e.z === p.z;
    if (e.fly) stopFlight(sim, e);
    sim.move(e, p.x, p.z); e.y = y; e.rot = 0;
    if (first) return;
    e.push = sim.tick; e.stage = wild ? 1 : 0;
    const id = wild ? hard : gentle;
    if (w.rows[id]?.s !== 2) finishRow(w, id);
  },
  /** walk(painter,paint,Pview,Pmodel): goes there on foot, turns to the second place and does this */
  walk(w, [key, act, to, look]) {
    const p = named(w.sim, key), at = spots(w, look ? [to, look] : [to]);
    if (!p?.extra || !at.length || !isFree(p) || (p.extra.act === 'go' && dist(...p.extra.at[0], ...at[0]) < K.there)) return;
    tell(w.sim, p, 'go', at);
    p.extra.then = act;
  },
  /** leave(sister): somebody of a scene is not needed any more */
  leave(w, [key]) { const p = named(w.sim, key); if (p?.extra) w.sim.remove(p); },
  /** moor(relic:boat,1): it lies there and is not for the hand; with 0 it is */
  moor(w, [what, n]) { const e = thing(w, what); if (!e) return; if (n === '0') delete e.moored; else e.moored = 1; e.home = [e.x, e.z]; },
  /** sail(relic:boat,250,Pa,Pb): along these places, so many millimetres per tick */
  sail(w, [what, speed, ...places]) { const e = thing(w, what), at = spots(w, places); if (e && isFree(e) && at.length) setSail(e, at, Number(speed)); },
  /** embark(relic:boat,nuri,ferry1): they sit in the boat from now on; ashore(relic:boat,Pferry1): they get off there */
  embark(w, [what, ...who]) { const e = thing(w, what); if (e && isFree(e)) embark(w.sim, e, who.map((k) => named(w.sim, k)).filter((p) => p && isFree(p))); },
  ashore(w, [what, place]) { const e = thing(w, what), p = placeOf(w, place); if (e && p) disembark(w.sim, e, p.x, p.z); },
  /** easel(relic:easel,Pmodel,painter): the canvas looks away from the model, and whoever paints on it comes along */
  easel(w, [what, model, who]) {
    const e = thing(w, what), m = placeOf(w, model), p = named(w.sim, who);
    if (!e || !m || !isFree(e) || e.fly) return;
    const d = Math.max(1, dist(e.x, e.z, m.x, m.z)), dx = e.x - m.x, dz = e.z - m.z;
    // A little beside it: the canvas is seen, and the hand can take it past whoever paints
    const x = e.x + idiv(dx * K.stool - dz * K.aside, d), z = e.z + idiv(dz * K.stool + dx * K.aside, d);
    e.rot = heading(e.x - m.x, e.z - m.z);
    if (!p?.extra || !isFree(p) || p.extra.act === 'go' || dist(p.x, p.z, x, z) <= K.there) return;
    tell(w.sim, p, 'go', [[x, z], [m.x, m.z]]);
    p.extra.then = 'paint';
  },
};
