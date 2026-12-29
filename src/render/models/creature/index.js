import { createHero } from './hero/index.js';
import { HEROES } from './hero/species/index.js';

export const KINDS = Object.keys(HEROES);

/**
 * The body of a species comes from public/creatures/, its habits from hero/species/<name>.js, see scripts/creatures/README.md.
 * @param {'ape'|'lion'|'deer'|'panda'|'penguin'|'wolf'|'cow'|'tiger'|'turtle'} species
 * @param {{quality?:'low'|'medium'|'high', seed?:number}} [opts]
 */
export function createCreature(species, { quality = 'high', seed = 11 } = {}) {
  if (!HEROES[species]) throw new Error('unknown species ' + species);
  return createHero(species, { quality, seed });
}
