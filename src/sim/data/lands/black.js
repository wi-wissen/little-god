// Balance of the land black: thresholds, people and garrisons of the towns, Tezca's waves.
export const TOWNS = {
  slag: { threshold: 13000, people: 38, guard: 12 },
  ember: { threshold: 27000, people: 50, guard: 60, bows: 1 },
  cold: { threshold: 6500, people: 20 },
};
/** 46 in all: free people, archers; Mira, Oda and Bero come on top of them */
export const START = { people: 28, archers: 15, stock: { food: 8000, wood: 12000, ore: 6000 } };
/** Men of the first waves, an engine from the third on, from the fourth on they mean to take the town; afterwards from … to every nine minutes; the feint. lava: percent per wave, hunger: what is left of a wave without a cook, permille. share: no wave has more men than this part of the player's town (permille), but `least`: who is hit hard gets up again; a wave smaller than engineWith brings no engine */
export const WAVES = { first: [15, 20, 20, 25, 30], engineFrom: 3, takeFrom: 4, later: [12, 24], feint: 25, lava: 40, hunger: 600, share: 330, least: 8, engineWith: 15 };
/** Later, the wolf: runs from the creature of the player within flee (m) and stays away for so many ticks */
export const WOLF = { flee: 30, away: 900, leash: 30 };
