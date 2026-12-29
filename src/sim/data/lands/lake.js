// Balance of the land lake (docs/kampagne/land-6.md): thresholds, people at the start, stores, the envoys of the ash.
// The page says 30 000 for mirror and 45 000 for moon; the test player reaches 14 000 in minute 30 and 16 500 in minute 60 while houses burn.
export const TOWNS = {
  mirror: { threshold: 12000, people: 60, stock: { food: 6000, wood: 4000, ore: 2000 } },
  moon: { threshold: 14500, people: 60, bows: 12, stock: { food: 6000, wood: 4000, ore: 2500 } },
  reed: { threshold: 5500, people: 18, stock: { food: 700, wood: 400 } },
  mist: { threshold: 8500, people: 22, stock: { food: 800, wood: 400 } },
  fly: { threshold: 11000, people: 26, stock: { food: 900, wood: 400 } },
};
export const HOME = { n: 40, stock: { food: 6000, wood: 12000, ore: 3000 } };
/** Envoys of the ash: men of the first boats, more with every landing, at most, ticks of warning. From engineFrom on a catapult comes
 *  along against the player's town. After `stay` ticks they sail home; no splendour makes them give up. The page says 5 more each time and 40 at most: too much for a town without walls. */
export const ENVOYS = { first: 15, more: 3, most: 30, engineFrom: 41 * 600, stay: 6 * 600, proud: 1000000, warn: 600, share: 380, least: 8, engineWith: 12 };
export const LION = { grow: 520, muscle: 550 };
