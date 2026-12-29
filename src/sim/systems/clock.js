// The player may set the time of day (docs/SPIELREGELN.md, section 2). See ../clock.js for what that does not change.

import { settleClock, turnClock, dayTick } from '../clock.js';
import { DAY, idiv } from '../fixed.js';
import { isShared } from './seats.js';

/** Parts of the day the command knows */
export const PARTS = 96;
const PART = idiv(DAY, PARTS);

export default {
  id: 'clock',
  commands: {
    /** { to: 0 … 95 }: forward to this part of the day; within the same part nothing happens. Refused where several people share the world */
    dayTime: {
      check: (sim, { to }) => (isShared(sim) ? 'err.dayTime.shared' : Number.isSafeInteger(to) && to >= 0 && to < PARTS ? null : 'err.number'),
      run(sim, { god, to }) {
        if (idiv(dayTick(sim), PART) === to) return;
        turnClock(sim, to * PART);
        sim.emit('dayTime', { god, to });
      },
    },
  },
  tick(sim) { if (sim.sys.clock) settleClock(sim); },
};
