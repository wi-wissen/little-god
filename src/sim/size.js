// How large a creature is for its growth. Apart from systems/creature/body.js, because walking needs it as well.

import { CREATURE as C } from './data/creature.js';
import { idiv } from './fixed.js';

/** Value between [small, grown] for its size. */
export const bySize = (c, [a, b]) => a + idiv((b - a) * c.grow, 1000);
/** Height in mm. */
export const heightOf = (c) => bySize(c, [C.minHeight, C.maxHeight]);
export const radiusOf = (c) => idiv(heightOf(c), 5);
