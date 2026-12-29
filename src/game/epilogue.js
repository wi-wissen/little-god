// A land that is won but not told to its end: in Lindra the table still has to be put beside Tezca, only then comes the ending.

import { isShared } from '../sim/systems/seats.js';

/** Ways of a row of a story, see sim/systems/goals.js */
const DONE = 2;
/** Is the last deed of the story still to be done? Only where the table has a row `last` that brings the ending; never where several play. @param {any} sim */
export function isUntold(sim) {
  const goals = sim?.sys?.goals, row = goals?.on && !goals.ending && sim.def.table?.find((r) => r.id === 'last');
  return !!row?.do?.some((d) => d.name === 'end') && (goals.rows?.last?.s ?? 0) < DONE && !isShared(sim);
}
