// How a sheep or deer hangs in a hand: used by the view that draws it (views/props.js) and by the hand that closes its fingers on its back (views/hand.js).

import { HERD } from '../sim/data/animals.js';
import { clamp, lerp } from './kit/random.js';

/** Even spread 0 … 1 out of a number */
export const share = (id) => (Math.imul(id ^ (id >>> 5), 2654435761) >>> 0) / 4294967296;
/** Size of an animal against a grown one: it grows up, and no two are equally large */
export const sizeOfAnimal = (a, tick) => lerp(0.5, 1, clamp((tick - (a.born ?? 0)) / HERD.adultAt)) * (0.94 + 0.12 * share(a.id ?? 0));
/** So far below the place it is held at stand its feet, metres of a grown one */
export const HANG = 0.9;
/** Height of the back above the feet, metres of a grown one, as the models have it */
const BACK = { sheep: 0.68, deer: 0.8 };
/** Where its back is, metres above the place it is held at (mostly below it) */
export const backOf = (a, tick) => ((BACK[a.species] ?? BACK.sheep) - HANG) * sizeOfAnimal(a, tick);
