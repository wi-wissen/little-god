// What the hand holds is drawn hanging below the place it is held at. Close to the ground, while it is set down or still stands
// where it was taken hold of, it is held so much higher that it stands on the ground instead of sinking into it.

import { surfaceAt } from '../game/pick.js';
import { HANG, sizeOfAnimal } from './heldAnimal.js';

/** Metres from the place it is held at down to its lower end, as the views draw it (people.js, nature.js, props.js) */
export function hangOf(e, tick) {
  const k = (e.size ?? 1000) / 1000;
  if (e.kind === 'person') return 1.45;
  if (e.kind === 'animal') return HANG * sizeOfAnimal(e, tick);
  return e.kind === 'tree' ? 2.2 * k : e.kind === 'rock' ? 1.25 * k : 0.7;
}
/** Height at which a held thing is drawn. @param {{ x: number, y: number, z: number }} at */
export const hungAt = (at, e, sim) => Math.max(at.y, surfaceAt(sim.terrain, at.x, at.z) + hangOf(e, sim.tick));
