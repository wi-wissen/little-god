// May light flash, over the whole sky or land? A choice of the player (ui/settings.js); whoever wants little motion gets no flashes at all.

import { reducedMotion } from './nature/material.js';

export const flashes = { on: true };
export const flashesOn = () => flashes.on && !reducedMotion();
