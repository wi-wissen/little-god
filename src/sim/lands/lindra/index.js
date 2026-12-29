// Land 8, Lindra: world.py and mission.py (docs/SKRIPTE.md), its numbers in data/lands/lindra.js. Here are only the deeds of its own.

import { BUILDINGS } from '../../data/buildings.js';
import { HELP, OFFER, START, TOWNS, WAVES } from '../../data/lands/lindra.js';
import { M, dist2 } from '../../fixed.js';
import { platoonsOf } from '../../systems/army.js';
import { calm, lava, quake } from '../../systems/ash.js';
import { stopFlight } from '../../systems/physics.js';
import { overlaps } from '../../systems/build.js';
import { ACTIONS } from '../../systems/goals/actions.js';
import { number } from '../../systems/goals/tree.js';
import { placeOf } from '../../systems/goals/world.js';
import { named } from '../../systems/people.js';
import { addRelic, relicOf } from '../../systems/relics.js';
import { addExtra, tell } from '../../systems/trifles.js';
import { setStance, stanceOf } from '../../relations.js';
import { addBuilding, isDone, isFree } from '../../town.js';
import { scriptLand } from '../../scripting/land.js';
import { ACTS, fair, finishRow } from '../cast.js';
import { acts as shared, garrisons, own, planned, raid, ready, tie, wolfOf } from '../tezca.js';

const MINUTE = 600, DONE = 2;
/** Out of every hand */
function release(sim, e) {
  for (const { hand } of sim.gods) if (hand.holds === e.id) hand.holds = 0;
  for (const c of sim.all('creature')) if (c.holds === e.id) c.holds = 0;
  delete e.heldBy; delete e.y;
  if (e.fly) stopFlight(sim, e);
}
/** It stands here, whoever has it and wherever it is; the only one of its kind. */
function put(sim, key, { x, z }) {
  const e = relicOf(sim, key) ?? addRelic(sim, key, x, z);
  release(sim, e); sim.move(e, x, z); e.home = [x, z];
}
/** Who comes to the altar, in the order in which they have come: name, age, 1 for a woman. The first one is the scribe. */
const SHOWN = [['scribe', 44, 0], ['barrowWoman', 47, 1], ['trader', 52, 0], ['asker1', 29, 1], ['asker2', 36, 0], ['asker3', 63, 1]];
/** Ticks for one tablet; what a group pays that goes first; height of his bench (mm) */
const SERVE = 700, TIP = '2000', SEAT = 480;
/** What happens once he takes money: ticks, who, what they do */
const TILL = [[10, 'trader', 'pays'], [110, 'barrowWoman', 'tips'], [150, 'barrowWoman', 'lifts'], [155, 'barrowWoman', 'home'], [240, 'trader', 'home'], [260, 'asker2', 'pays'], [330, 'asker3', 'home'], [480, 'asker2', 'home'], [500, 'asker1', 'pays'], [720, 'asker1', 'home']];
const acts = {
  ...shared,
  weary: ACTS.weary,
  /** wave(1): the first attack, wave(0): the later ones, from Sootgate while it stands, then from Ashground, then from Highforge itself. He sends his own men, no more than the town can stand; they burn a house and go home. */
  wave(w, [k]) {
    const { sim } = w, o = own(w), from = ['gate', 'ash', 'forge'].find((n) => w.towns.some((t) => t.name === n && t.god === 1));
    if (!from || !ready(w, 1, 600)) return;
    o.waves = (o.waves ?? 0) + 1;
    const n = fair(w, Number(k) ? WAVES.first : sim.rng.range(...WAVES.later), WAVES);
    raid(w, [from], n, 'sword', { take: 0, bring: 1 });
    if (o.waves % 3 === 0 && n >= WAVES.engineWith) for (let i = 0; i < WAVES.third; i++) raid(w, [from], 1, 'catapult', { bring: 1 });
  },
  /** The truce he offered comes once the own army has kept still for a minute, and only once. */
  offer(w) {
    const { sim } = w, o = own(w);
    if (o.deal || w.state.result) return;
    const from = (o.offer ??= sim.tick), at = platoonsOf(sim, 0).some((q) => q.busy || ['attack', 'conquer', 'siege'].includes(q.order));
    o.calm = at ? sim.tick : o.calm ?? sim.tick;
    if (sim.tick - o.calm >= OFFER.calm) { o.deal = sim.tick + 5 * MINUTE; ACTIONS.truce.run(w, ['tezca', '5m']); } else if (sim.tick - from >= OFFER.open) o.deal = 1;
  },
  /** Whoever hurts his people or towns meanwhile ends it. */
  breach(w) { const { sim } = w, o = own(w); if (o.deal > sim.tick && stanceOf(sim, 0, 1) === 'truce') { o.deal = 1; setStance(sim, 0, 1, 'war'); } },
  /** still(5m): as long as his fingers rest the mountain does not shake. */
  still(w, [t]) { own(w).still = w.sim.tick + number(t); },
  tremble(w) {
    const { still } = own(w);
    // Saved when it was a promise for ever
    if (still === 1 || still > w.sim.tick || w.state.result) return;
    quake(w.sim, 2);
    // Mira counts the quakes only until somebody has given him a hand
    if (w.rows.shook?.s !== DONE && w.rows.q2?.way !== 'q2.g') finishRow(w, 'shook');
  },
  quake: (w, [n]) => quake(w.sim, /** @type {any} */ (Number(n))),
  lava: (w, [lane]) => lava(w.sim, lane),
  /** pose(oda,Pslab): whoever is close by sits down there for a moment */
  pose(w, [key, place]) {
    const p = named(w.sim, key), at = placeOf(w, place);
    if (p && at && isFree(p) && dist2(p.x, p.z, at.x, at.z) < (12 * M) ** 2) { w.sim.move(p, at.x, at.z); Object.assign(p, { act: 'wait', anim: 'sit', rot: 0, step: 1, aim: 0, path: null, until: w.sim.tick + 30 }); }
  },
  /** home(oda,q4): back into the own town, unless that quest has called them somewhere else meanwhile */
  home(w, [key, but]) {
    const { sim } = w, p = named(sim, key), t = placeOf(w, 'town');
    if (!p || t?.kind !== 'town' || !isFree(p) || (but && w.rows[but]?.s)) return;
    Object.assign(p, { town: t.id, act: '', anim: 'stand', path: null, until: 0 }); delete p.stay;
    sim.move(p, t.x + 3 * M, t.z + 13 * M);
  },
  // ---------- the scribe ----------
  /** office(): he sits down before the altar, and those who want something line up */
  office(w) {
    const { sim } = w, P = sim.def.places;
    for (const key of ['desk', 'casket', 'barrow']) { const e = relicOf(sim, key); if (e) e.moored = 1; }
    SHOWN.forEach(([key, age, sex], i) => addExtra(sim, key, i ? P[`Pwait${i}`] : P.Pscribe, { age, sex }));
    tell(sim, named(sim, 'scribe'), 'sit', [[P.Pscribe.x, P.Pscribe.z], [P.Pwait1.x, P.Pwait1.z]]);
    own(w).line = { left: SHOWN.slice(1).map(([key]) => key), at: 0 };
  },
  /** line(): once a second. Without the casket on his bench he reads the tablets as they lie there. As long as it hangs in the hand, everybody sees where the woman
   *  with the barrow would stand then. Afterwards those with money go to the altar, and the others go home. */
  line(w) {
    const { sim } = w, o = own(w).line, P = sim.def.places, casket = relicOf(sim, 'casket'), up = casket?.heldBy !== undefined;
    if (!o) return;
    const who = (key) => { const p = named(sim, key); return p?.extra && isFree(p) ? p : null; };
    const go = (key, place, look, then = 'stand') => { const p = who(key), a = P[place], b = P[look]; if (p && a && (p.extra.act !== 'go' || p.extra.at[0][0] !== a.x) && dist2(p.x, p.z, a.x, a.z) > 1500 * 1500) { tell(sim, p, 'go', [[a.x, a.z], [b.x, b.z]]); p.extra.then = then; } };
    const barrow = relicOf(sim, 'barrow'), woman = who('barrowWoman');
    if (barrow && woman && !barrow.stage) { barrow.tow = woman.id; barrow.shaft = -1300; } else if (barrow) delete barrow.tow;
    if (o.till) {
      const t = sim.tick - o.till, step = TILL.findIndex((e, i) => i >= o.i && t >= e[0]);
      if (step >= 0) {
        const [, key, how] = TILL[step]; o.i = step + 1; o.left = o.left.filter((k) => k !== key);
        if (how === 'pays') { go(key, 'Pserve', 'Pdesk'); ACTIONS.bronze.run(w, [TIP], { kind: 'event' }); } else if (how === 'tips' && barrow) barrow.stage = 1; else if (how === 'lifts' && barrow) barrow.stage = 0; else if (how === 'home') go(key, 'Pwait6', 'Pmole', 'stroll');
      }
    } else if (!up && w.rows.q5?.s === 1) {
      o.at ||= sim.tick + SERVE;
      if (sim.tick >= o.at) {
        const key = o.left.shift(); o.at = sim.tick + SERVE;
        if (o.last) go(o.last, 'Pwait6', 'Pmole', 'stroll');
        if (key) { go(key, 'Pserve', 'Pdesk'); o.last = key; if (key === 'trader' && casket) { casket.moored = 1; casket.on = named(sim, key)?.id; } }
        if (!o.left.length) finishRow(w, 'served');
      }
    }
    const row = up && !o.till ? [...o.left.filter((k) => k !== 'barrowWoman'), ...o.left.filter((k) => k === 'barrowWoman')] : o.left;
    // … and a step behind all the others
    row.forEach((key, i) => go(key, `Pwait${i + (up && key === 'barrowWoman' && !o.till ? 2 : 1)}`, 'Pdesk'));
  },
  /** till(): the casket stands beside him */
  till(w) {
    const { sim } = w, e = relicOf(sim, 'casket'), o = own(w).line, { Pdesk } = sim.def.places;
    if (e) { put(sim, 'casket', Pdesk); Object.assign(e, { moored: 1, y: sim.terrain.heightAt(Pdesk.x, Pdesk.z) + SEAT, stage: 1 }); }
    if (o) Object.assign(o, { till: sim.tick, i: 0 });
  },
  // ---------- the last door ----------
  /** record(): how the player has lived until the door opens, the last town included; what happens on the way with the table no longer changes it */
  record(w) { own(w).nature ??= w.god.alignment; },
  verdict(w) { const { nature } = own(w); if (nature !== undefined) w.god.alignment = nature; },
  /** A store of the own town next to Oda's house: from here the hand reaches it, whether Ashground was taken or left. If it has been smashed, a new one stands there. */
  outpost(w) {
    const { sim } = w, home = placeOf(w, 'town'), { Phouse } = sim.def.places, { w: wide, d } = BUILDINGS.storehouse, box = { x: Phouse.x + 19 * M, z: Phouse.z + 2 * M, rot: 1024, w: wide, d };
    if (home?.kind === 'town' && !sim.near(box.x, box.z, 40 * M, 'building').some((b) => overlaps(box, b, 0))) addBuilding(sim, /** @type {any} */ (home), 'storehouse', box.x, box.z, box.rot);
  },
  /** For a while Tezca throws nothing across the border: he wants to see what becomes of the house. */
  watch({ sim }) { const mind = sim.sys.rival?.gods?.[1]; if (mind) mind.strikeAt = Math.max(mind.strikeAt ?? 0, sim.tick + 10 * MINUTE); },
  /** Ioshi's help: decoration counts twice for twenty minutes. */
  petals(w) {
    const { sim } = w, o = own(w), decor = (b) => BUILDINGS[b.type].group === 'decor' && isDone(b);
    if (o.faded) return;
    const list = (o.petals ??= []), over = sim.tick >= HELP.petal;
    if (over) { for (const id of list) { const b = sim.get(id); if (b) b.place -= BUILDINGS[b.type].impress; } o.petals = []; o.faded = 1; return; }
    for (const b of sim.all('building')) if (b.place !== undefined && !list.includes(b.id) && sim.get(b.town)?.god === 0 && decor(b)) { b.place += BUILDINGS[b.type].impress; list.push(b.id); }
  },
  /** Later stays with his god: his mind would send him out to burn what others have won. */
  keeper(w) { const c = wolfOf(w), { forge } = w.sim.def.places; if (c && c.leash?.x !== forge.x) tie(c, forge, 35); },
  /** Tezca puts the stone back with his last strength, and the lava runs dry. */
  hush(w) { put(w.sim, 'keystone', w.sim.def.places.Pkey); calm(w.sim, 1e9); },
  /** Bero and the bearers put the table down on the threshold, lengthwise beside the wall: there is just room enough. */
  threshold(w) { put(w.sim, 'table', w.sim.def.places.Pentry8); Object.assign(relicOf(w.sim, 'table'), { rot: 1024, keep: 1 }); },
  /** The table of the first beach on its last way; the sea brings it back to where it was put down last (keep). Games from the time when a spoon was the
   *  last thing to lay down have the table on its spot already: there it goes back to the threshold, once. */
  table(w) {
    const { sim } = w, spoon = relicOf(sim, 'spoon'), e = relicOf(sim, 'table');
    if (w.rows.last?.s === DONE) return;
    if (spoon) { release(sim, spoon); sim.remove(spoon); }
    if (spoon || !e) acts.threshold(w);
  },
  /** After the end nobody is an enemy any more. */
  reign(w) {
    const t = relicOf(w.sim, 'table'); if (t) t.rot = 0; // lengthwise before the stone, however it was carried
    acts.peace(w, [w.state.ending === 'b' ? 'vassal' : 'friend']);
  },
};

export default scriptLand('lindra', {
  balance: { towns: TOWNS, start: START, help: HELP },
  acts,
  more: { raids: planned('gate'), garrisons: garrisons(TOWNS), towns: TOWNS, renamed: { first: 'e2', second: 'e5', gate_won: 'e6', forge_won: 'e7' } },
});
