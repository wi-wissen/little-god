// Groups of the build menu, in the order of their need.

import { BUILDINGS } from '../../sim/data/buildings.js';

export const GROUPS = [
  { id: 'home', types: ['villa', 'house', 'hut', 'cottage', 'manor', 'highrise'] },
  { id: 'supply', types: ['field', 'storehouse', 'granary', 'sawmill', 'smelter'] },
  { id: 'care', types: ['pen', 'well', 'tavern', 'nursery', 'retirement', 'baths', 'university', 'graveyard', 'amphitheatre'] },
  { id: 'faith', types: ['altar', 'temple', 'siren', 'earthquake', 'hailstorm', 'worldtree'] },
  { id: 'decor', types: ['lamp', 'meadow', 'column', 'fertility', 'potteryMarket', 'plantMarket', 'statueMarket', 'nameWell'] },
  { id: 'dread', types: ['pillory', 'prison', 'cave'] },
  { id: 'war', types: ['wall', 'gate', 'armoury', 'archery', 'siegeworks', 'strongWall'] },
  { id: 'ways', tools: ['road', 'unroad', 'demolish'] },
];
export const groupOf = (type) => GROUPS.find((g) => g.types?.includes(type))?.id ?? 'home';

/** @returns {'free'|'locked'} locked: costs tribute first */
export const stateOf = (type, unlocked) => (BUILDINGS[type].tribute && !unlocked.includes(type) ? 'locked' : 'free');
