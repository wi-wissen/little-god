// How two gods stand to each other (rule R7 of docs/KAMPAGNE.md): 'war' (default), 'truce' (until a tick), 'friend', 'vassal'.
// State: god.stance = { [other god]: { is, until } }, always kept on both sides. Everything that fights, attacks, opens
// gates or counts thresholds asks here.

import { SKIRMISH } from './data/rival.js';

/** @typedef {'war'|'truce'|'friend'|'vassal'} Stance */

/** @param {any} sim @param {number} a god @param {number} b god (−1 = nobody) @returns {Stance} */
export function stanceOf(sim, a, b) {
  if (a === b) return 'friend';
  const s = sim.gods[a]?.stance?.[b];
  if (!s || (s.until && sim.tick >= s.until)) return 'war';
  return s.is;
}

/** @param {any} sim @param {number} a @param {number} b @param {Stance} is @param {number} [ticks] how long, 0 = for good */
export function setStance(sim, a, b, is, ticks = 0) {
  if (a === b || !sim.gods[a] || !sim.gods[b]) return;
  const until = ticks ? sim.tick + ticks : 0;
  for (const [x, y] of [[a, b], [b, a]]) sim.gods[x].stance = { ...sim.gods[x].stance, [y]: { is, until } };
  sim.emit('stance', { god: a, other: b, is, until });
}

/** Allies for the whole game (seats of free play, god.team): what one does never harms the other. Friends of the story are not meant. */
export const allied = (sim, a, b) => a !== b && sim.gods[a]?.team !== undefined && sim.gods[a].team === sim.gods[b]?.team;

/** Ticks until the armies of two gods may fight in free play (option peace); villages have no such peace. */
export const peaceLeft = (sim, a, b) => (sim.def?.free && a >= 0 && b >= 0 && a !== b ? Math.max(0, (sim.options?.peace ?? SKIRMISH.peace) - sim.tick) : 0);

/** May a attack b? Neutral towns and nobody (−1) have no stance: always true. */
export const hostile = (sim, a, b) => a !== b && (a < 0 || b < 0 || stanceOf(sim, a, b) === 'war');
