// Land 2, the small bay: world.py and mission.py (docs/SKRIPTE.md), its numbers in data/lands/cove.js. Here the deeds that only this land
// knows: who carries what where, the scales of the fishmonger, the sheet of a speech.

import { M, dist, idiv } from '../../fixed.js';
import { BUILDINGS } from '../../data/buildings.js';
import { TOWNS } from '../../data/lands/cove.js';
import { scriptLand } from '../../scripting/land.js';
import { addRelic, relicOf } from '../../systems/relics.js';
import { quench } from '../../systems/fire.js';
import { named } from '../../systems/people.js';
import { embark, tell } from '../../systems/trifles.js';
import { nearCount, placeOf, thing, townBy } from '../../systems/goals/world.js';
import { isAdult, isDone, isFree } from '../../town.js';
import { walkTo } from '../../nav.js';
import { ACTS, command, sit } from '../cast.js';
import { openGround } from '../parts.js';

const HOLE = 9 * M, HOLDER = 6 * M, GUARD = 12 * M, STALL = 3500;
/** Two carriers from below and two guides from above: where each of them waits, and the first landing where he turns round */
const TEAM = [['carrier1', 'Plow', [371, 300]], ['carrier2', 'Plow2', [373, 301]], ['guide1', 'Phigh', [357, 229]], ['guide2', 'Phigh2', [355, 228]]];
const isMarket = (b) => b.type.endsWith('Market') && !!BUILDINGS[b.type];

/** An empty holder for a sign (mission.py puts it into the world with the first market) stands beside the first own market. @returns {any} null as long as there is no market */
function holder(w) {
  const { sim } = w, home = townBy(w, 'town'), market = home && [...sim.all('building')].find((b) => b.town === home.id && isMarket(b) && isDone(b)), e = relicOf(sim, 'holder');
  if (!market || !e) return null;
  if (e.by !== market.id) { const p = openGround(sim, market.x + idiv(Math.max(market.w, market.d), 2) + 2 * M, market.z); sim.move(e, p.x, p.z); e.by = market.id; }
  return e;
}
/** Where do baskets change hands? meet: on the landing, toll: at the own market, round: the stair is blocked, own: nowhere, both turn back */
function trade(w, sign, stand) {
  const P = w.sim.def.places, c = w.creature, at = (e, r) => sign && isFree(sign) && !sign.fly && e && dist(sign.x, sign.z, e.x, e.z) <= r;
  if (at(stand, HOLDER)) return 'toll';
  if (nearCount(w, 'rock', 'Pstair', 8 * M) >= 4 || (c && c.act !== 'faint' && !c.path && dist(c.x, c.z, P.Pstair.x, P.Pstair.z) <= GUARD)) return 'round';
  return at(P.Pstair, HOLE) ? 'meet' : 'own';
}

const acts = {
  sit, post: ACTS.post,
  /** Every second: the sign slides into the hole or the holder it is set down at, and everybody knows his way */
  porters(w) {
    const { sim } = w, P = sim.def.places, sign = relicOf(sim, 'sign'), stand = holder(w), how = trade(w, sign, stand), met = w.rows['q1.g']?.s === 2;
    const spot = how === 'toll' ? stand : how === 'meet' ? P.Pstair : null;
    if (spot && (sign.x !== spot.x || sign.z !== spot.z)) { sim.move(sign, spot.x, spot.z); sign.rot = 0; }
    TEAM.forEach(([key, place, turn], i) => {
      const p = named(sim, key), from = P[place], low = i < 2, side = (i % 2 ? 1 : -1) * 1200;
      if (!p?.extra || !isFree(p) || p.act === 'down') return;
      // Until the first exchange they wait for each other on the landing
      const wait = how === 'meet' && !met, key2 = wait ? 'wait' : how, there = [P.Pstair.x + side, P.Pstair.z + (low ? 2 : -2) * M];
      if (wait) {
        if (p.extra.act !== 'go' && dist(p.x, p.z, there[0], there[1]) > 3 * M) { tell(sim, p, 'go', [there, [P.Pstair.x, P.Pstair.z]]); p.extra.then = 'stand'; }
      } else if (p.extra.how !== key2 || p.extra.act !== 'stroll') {
        const to = how === 'meet' ? there : how === 'toll' ? [stand.x + side, stand.z + (low ? 2 : -2) * M] : how === 'round' ? [P.Pround.x + side, P.Pround.z + (low ? 2 : -2) * M] : turn.map((n) => n * M);
        tell(sim, p, 'stroll', [to, [from.x, from.z]]);
      }
      p.extra.how = key2;
    });
  },

  // ---------- the honest pound ----------
  /** Lotte waits at the quay for Hein, who gets into his boat; when the first fish is gutted she comes to buy one, and goes back with it */
  quay(w) {
    const { sim, rows } = w, hein = named(sim, 'hein'), boat = relicOf(sim, 'fisher1'), P = sim.def.places, since = rows.stamp?.s === 2 ? sim.tick - rows.stamp.at : -1;
    ACTS.post(w, ['lotte', since >= 750 && rows.sold?.s !== 2 && rows.fair?.s !== 2 ? 'Pbuyer' : 'Pquay']);
    if (!hein || !boat || boat.crew) return;
    if (dist(hein.x, hein.z, P.Pquay.x, P.Pquay.z) <= 5 * M && isFree(hein)) embark(sim, boat, [hein]); else ACTS.post(w, ['hein', 'Pquay']);
  },
  /** Both weights back to their places: the full one on the pan, the hollow one beside it */
  stall(w) { lay(w, 'full', 'Ppan'); lay(w, 'hollow', 'Pside'); },
  /** Set down at the stand, the hollow weight goes onto the pan, and the other one aside; back beside it or carried off, the full one is on again */
  weigh(w) {
    const { sim } = w, P = sim.def.places, e = relicOf(sim, 'hollow');
    if (!e || !isFree(e) || e.fly) { lay(w, 'full', 'Ppan'); return; }
    if (e.y !== undefined) return;
    const a = dist(e.x, e.z, P.Ppan.x, P.Ppan.z), b = dist(e.x, e.z, P.Pside.x, P.Pside.z), on = a <= b && a <= STALL;
    if (on || b <= STALL) lay(w, 'hollow', on ? 'Ppan' : 'Pside');
    lay(w, 'full', on ? 'Pside' : 'Ppan');
  },

  /** pour(relic:tub,16): the water goes over everything that burns so many metres around; the tub is empty from now on */
  pour(w, [what, r]) { const e = thing(w, what); if (!e || e.stage) return; e.stage = 1; quench(w.sim, e.x, e.z, Number(r) * M); w.sim.emit('poured', { id: e.id, x: e.x, z: e.z }); },

  // ---------- Pim ----------
  /** fetch(sheet,Psheet,Pspeech): the sheet flies there, the creature goes for it and brings it to the speaker. An order of its god comes first */
  fetch(w, [key, from, to]) {
    const { sim, state } = w, c = w.creature, a = placeOf(w, from), b = placeOf(w, to);
    if (!a || !b) return;
    // Afterwards it stays and listens, as long as nobody wants anything else of it
    if (state.sheet) { if (c && !c.act && !c.order && dist(c.x, c.z, b.x, b.z) <= 14 * M) c.until = Math.max(c.until, sim.tick + 15); return; }
    const e = relicOf(sim, key) ?? addRelic(sim, key, a.x, a.z, { mass: 20 });
    if (!c || c.act === 'faint' || dist(c.x, c.z, b.x, b.z) > 25 * M || !isFree(e) || e.fly) return;
    const reach = 4 * M + idiv(c.grow * M, 250);
    if (e.on === c.id) { if (dist(c.x, c.z, b.x, b.z) <= reach + 2 * M) { state.sheet = 1; sim.remove(e); } else if (c.act !== 'go') command(w, w.me, { type: 'creatureGo', x: b.x, z: b.z + 4 * M }); return; }
    if (dist(c.x, c.z, e.x, e.z) <= reach) e.on = c.id; else if (c.act !== 'go') command(w, w.me, { type: 'creatureGo', x: e.x, z: e.z });
  },
  /** meeting(over,Pspeech): the people of a town stand in two rows before the stone, with a wide gap in the middle of the first one. If it is free and near, the creature sits down there */
  meeting(w, [name, place]) {
    const { sim } = w, t = townBy(w, name), p = placeOf(w, place), c = w.creature;
    if (!t || !p) return;
    const folk = [...sim.all('person')].filter((q) => q.town === t.id && !q.named && !q.platoon && isFree(q) && isAdult(sim, q) && !['sleep', 'eat', 'down', 'flee', 'held'].includes(q.act)).slice(0, ROWS.length);
    folk.forEach((q, i) => {
      const x = p.x + ROWS[i][0] * M, z = p.z + ROWS[i][1] * M;
      if (dist(q.x, q.z, x, z) <= 1500) { Object.assign(q, { act: 'wait', anim: 'stand', step: 1, aim: 0, path: null, rot: 1024 * 2, until: sim.tick + 15 }); return; }
      if ((q.act !== 'wander' || !q.path) && walkTo(sim, q, x, z, { near: M }) && q.path) Object.assign(q, { act: 'wander', anim: 'walk', step: 0, aim: 0, until: 0 });
    });
    if (c && !c.act && !c.order && !c.leash && !c.fight && dist(c.x, c.z, p.x, p.z) <= 80 * M) {
      if (dist(c.x, c.z, p.x, p.z + 8 * M) > 4 * M) command(w, w.me, { type: 'creatureGo', x: p.x, z: p.z + 8 * M }); else c.until = Math.max(c.until, sim.tick + 15);
    }
  },
};
/** Metres from the stone, before it and to the side */
const ROWS = [[-6, 8], [6, 8], [-8, 8], [8, 8], [-5, 12], [-2, 12], [2, 12], [5, 12]];
const TABLE = 1020;
function lay(w, key, place) {
  const e = relicOf(w.sim, key), p = placeOf(w, place), y = p && w.sim.terrain.heightAt(p.x, p.z) + TABLE;
  if (!e || !p || (e.x === p.x && e.z === p.z && e.y === y)) return;
  w.sim.move(e, p.x, p.z); e.y = y; e.rot = 0;
}

export default scriptLand('cove', { balance: TOWNS, acts });
