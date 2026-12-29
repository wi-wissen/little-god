// One file per creature, so that several people can work side by side.
import ape from './ape.js';
import cow from './cow.js';
import deer from './deer.js';
import lion from './lion.js';
import panda from './panda.js';
import penguin from './penguin.js';
import tiger from './tiger.js';
import turtle from './turtle.js';
import wolf from './wolf.js';

/** @type {Record<string, import('./lion.js').default>} */
export const HEROES = { ape, cow, deer, lion, panda, penguin, tiger, turtle, wolf };
