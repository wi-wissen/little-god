// Balance of the land highfjell (docs/kampagne/land-4.md): thresholds, people at the start (soldiers included) and what lies in the stores.
// The page says 12 000, 30 000 and 6000. The test player reaches 14 000 in minute 30 and 18 000 in minute 60, and a town is empty
// after about 25 minutes when it is outshone twice: with these numbers both ways end after 73 to 89 minutes (seeds 1 to 3).
export const TOWNS = {
  thun: { threshold: 6500, people: 45, swords: 12, stock: { food: 3000, wood: 3000, ore: 1500 } },
  high: { threshold: 17000, people: 70, swords: 20, bows: 10, stock: { food: 6000, wood: 5000, ore: 4000 } },
  steam: { threshold: 5000, people: 20, stock: { food: 900, wood: 400 } },
};
export const HOME = { n: 36, stock: { food: 4000, wood: 6000, ore: 2000 } };
/** Buttercup: she is only a cow, but she is his cow */
export const COW = { grow: 300, muscle: 450 };
