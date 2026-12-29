import { Sim } from '../../../src/sim/sim.js';
import { registerWorld } from '../../../src/sim/editor/land.js';

/** The world as a game */
export const simOf = ({ world, grids }, options = {}) => new Sim({ land: registerWorld(world, grids), seed: world.seed, options });
export const M = 1000;
