// The mind of a computer god. It looks at one of its towns at a time, does the most urgent thing with its one hand and gives
// orders in menus at a human pace. The three minds differ only by data (MINDS in sim/data/rival.js).

import { useWonder } from './wonders.js';
import { MINDS, RIVAL as R } from '../sim/data/rival.js';
import { priceOf, unlockError } from '../sim/systems/tribute.js';
import { driveHand, idleHand, newHand, paceOf } from './hand.js';
import { bless, guide, offer, rescue, strike } from './magic.js';
import { collect, develop, dismiss, fetch, lookFurther, marry, pave, plant, staff } from './town.js';
import { lookAt, peopleArmed, townsOf } from './view.js';
import { command, fortify, newWar, recruit } from './war.js';

/** Saved state of a mind. nowhere: things not to be tried again before a tick */
export const newMind = ({ mind = 'splendid', skill = 1 }) => ({
  mind: MINDS[mind] ? mind : 'splendid', skill: Math.max(0, Math.min(2, skill)), n: 0, hand: newHand(), search: null, spot: null, nowhere: {}, roads: [],
  menu: 0, strikeAt: 0, offerAt: 0, creatureAt: 0, alarm: 0, arc: 0, lost: [], war: newWar(),
});

/** One thing in a menu. @returns {boolean} */
function menu(sim, god, s, v, send) {
  for (const g of sim.all('group')) {
    if (g.god !== god || g.refused || (!g.since && s.skill < 2)) continue;
    // Nobody is sent into hunger
    const poor = v.days < 1 && v.homeless * 4 > v.heads;
    if (!poor || sim.tick - (g.since || sim.tick) > 900) { send({ type: poor ? 'decline' : 'accept', target: g.id }); return true; }
  }
  if (!(s.tends > sim.tick) && useWonder(sim, god, s, v, send)) return true;
  // Who only stands in for somebody (systems/seats.js) spends nothing
  const shop = MINDS[s.mind].shop, armed = ['armoury', 'archery'].some((k) => sim.gods[god].unlocked.includes(k));
  // First of all something to meet the people who arm
  if (!(s.tends > sim.tick)) for (const item of !armed && peopleArmed(sim, god).foe ? ['armoury', ...shop] : shop) if (priceOf(item) !== undefined && !unlockError(sim, god, item)) { send({ type: 'unlock', item }); return true; }
  return guide(sim, god, s, v, send);
}

/** What the hand does next; the first that finds something to do wins. */
function act(sim, god, s, v) {
  const alarm = s.alarm > sim.tick;
  if (rescue(sim, god, s, v)) return;
  if (alarm && recruit(sim, god, s, v, true)) return;
  if (collect(sim, god, s, v) || (s.spot && develop(sim, god, s, v))) return;
  // Hands and material in turn, so that neither waits for the other
  // (shifted, because the towns change with every look too)
  const turn = (s.n + (s.n >> 2)) % 4;
  if (turn === 0 && (strike(sim, god, s, v) || offer(sim, god, s, v) || recruit(sim, god, s, v, false) || fortify(sim, god, s, v))) return;
  if (turn === 1 && (pave(sim, god, s, v) || dismiss(sim, god, s, v) || marry(sim, god, s, v))) return;
  if (turn !== 2 && staff(sim, god, s, v)) return;
  if (fetch(sim, god, s, v) || staff(sim, god, s, v)) return;
  if (turn === 3 && bless(sim, god, s, v)) return;
  if (plant(sim, god, s, v)) return;
  fetch(sim, god, s, v, true);
}

/** Every tick; most of the time only the hand moves. @param {any} sim @param {number} god @param {any} s saved mind @param {(cmd: any) => void} send */
export function think(sim, god, s, send) {
  driveHand(sim, god, s, send);
  if (s.search) lookFurther(sim, god, s);
  // The gods take turns within the second
  const phase = (sim.tick + god * 3) % R.every;
  if (phase === 5 && sim.count('platoon')) command(sim, god, s, send);
  if (phase) return;
  const idle = idleHand(s), open = sim.tick >= s.menu;
  if (!idle && !open) return;
  const towns = townsOf(sim, god);
  if (!towns.length) return;
  s.n++;
  // Every other look goes to the capital
  const v = lookAt(sim, towns.length === 1 || s.n % 2 ? towns[0] : towns[1 + (s.n >> 1) % (towns.length - 1)]);
  if (open && menu(sim, god, s, v, send)) s.menu = sim.tick + paceOf(sim).menu[s.skill];
  if (!idle) return;
  if (!s.search && !s.spot) develop(sim, god, s, v);
  act(sim, god, s, v);
}
