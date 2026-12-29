// One file per creature, so that several people can work side by side.
import ape from './ape.js';
import cow from './cow.js';
import lion from './lion.js';
import tiger from './tiger.js';
import turtle from './turtle.js';
import wolf from './wolf.js';

/** @type {Record<string, import('./lion.js').default>} */
export const HEROES = { ape, cow, lion, tiger, turtle, wolf };
