// Is a thing in the air, and how? The hand of the player is ahead of the simulation: what it has just taken or let go looks so at once.

/** Moves by itself and is drawn elsewhere than the simulation says (game/handAhead.js): { x, y, z (metres), fly, vx, vy, vz (mm per tick) } or undefined */
export const letGo = (hand, id) => hand.loose?.get(id);
/** @returns {''|'held'|'fly'} */
export function airOf(hand, e) {
  const l = letGo(hand, e.id);
  if (l) return l.fly ? 'fly' : '';
  return e.heldBy !== undefined || (e.id === hand.holding && e.id > 0) ? 'held' : e.fly ? 'fly' : '';
}
