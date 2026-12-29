// Balance of the land lindra: thresholds, people and garrisons of the towns, Tezca's attacks, help from earlier lands.
export const TOWNS = {
  gate: { threshold: 6500, people: 38, guard: 18 },
  ash: { threshold: 16000, people: 48, guard: 24 },
  forge: { threshold: 27000, people: 170, guard: 104, bows: 1 },
};
/** hold: threshold of the own town, nobody leaves it for large Highforge. 50 in all: free people and two platoons; Mira, Oda and Bero come on top of them */
export const START = { hold: 20000, people: 30, platoon: 10, stock: { food: 10000, wood: 15000, ore: 8000 } };
/** Men of the first attack, afterwards from … to every seven minutes, every third with so many engines; no more than this share of the town (permille), at least so many, engines only along so many men */
export const WAVES = { first: 20, later: [12, 24], third: 1, share: 330, least: 8, engineWith: 15 };
/** Equal help for every history: people of a friend, swords of a vassal, archers of Ioshi or twice the decoration for so many ticks */
export const HELP = { settlers: 30, swords: 30, level: 4, archers: 20, petal: 12000 };
/** Tezca's offer: ticks without an attack until the truce, and how long it stands */
export const OFFER = { calm: 600, open: 3000 };
