// Which animals live in a town, and where: only for the picture, the simulation knows nothing of them. The same town has the same animals
// each time: every number comes from the land, the town and the place in the list.

/** Animals of a town at most */
export const MOST = { low: 4, medium: 8, high: 22 };
/** Per people [kind, how many, haunt], the most typical first. */
export const MIX = {
  lindra: [['dog', 1, 'home'], ['hen', 3, 'farm'], ['cat', 1, 'tavern'], ['donkey', 1, 'store'], ['pigeon', 3, 'centre'], ['goat', 2, 'rock'], ['rooster', 1, 'farm'], ['gull', 3, 'shore'], ['stork', 1, 'roof'], ['turtle', 1, 'meadow'], ['pig', 1, 'farm'], ['cow', 1, 'pasture'], ['rabbit', 2, 'meadow'], ['horse', 1, 'pasture']],
  fjell: [['dog', 1, 'home'], ['cow', 2, 'pasture'], ['goat', 3, 'rock'], ['hen', 3, 'farm'], ['cat', 1, 'store'], ['horse', 2, 'pasture'], ['rabbit', 2, 'meadow'], ['gull', 3, 'shore'], ['rooster', 1, 'farm'], ['pig', 1, 'farm'], ['donkey', 1, 'store'], ['pigeon', 2, 'centre']],
  seidin: [['cat', 2, 'tavern'], ['hen', 3, 'farm'], ['pigeon', 3, 'centre'], ['stork', 1, 'roof'], ['pig', 2, 'farm'], ['dog', 1, 'home'], ['turtle', 2, 'meadow'], ['rooster', 1, 'farm'], ['cow', 1, 'pasture'], ['rabbit', 2, 'meadow'], ['gull', 2, 'shore'], ['horse', 1, 'pasture'], ['donkey', 1, 'store']],
  kambara: [['donkey', 2, 'store'], ['pigeon', 3, 'centre'], ['goat', 2, 'rock'], ['cat', 1, 'tavern'], ['hen', 3, 'farm'], ['stork', 1, 'roof'], ['dog', 1, 'home'], ['cow', 2, 'pasture'], ['rooster', 1, 'farm'], ['horse', 2, 'pasture'], ['gull', 2, 'shore']],
  ash: [['dog', 1, 'home'], ['hen', 3, 'farm'], ['turtle', 2, 'meadow'], ['donkey', 2, 'store'], ['goat', 2, 'rock'], ['pigeon', 3, 'centre'], ['cat', 1, 'tavern'], ['rooster', 1, 'farm'], ['pig', 2, 'farm'], ['gull', 2, 'shore'], ['rabbit', 1, 'meadow'], ['horse', 1, 'pasture']],
};
/** Room each one needs around it, metres */
export const BODY = { cat: 0.25, hen: 0.2, rooster: 0.22, pigeon: 0.15, gull: 0.22, stork: 0.25, rabbit: 0.18, turtle: 0.25, dog: 0.4, pig: 0.6, goat: 0.5, donkey: 0.75, cow: 0.9, horse: 1 };

/** Whole number 1 … 2147483646 out of a text */
export function numberOf(text) { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return ((h >>> 0) % 2147483645) + 1; }

/** @param {string} land @param {{ id: number, people: string }} town @param {'low'|'medium'|'high'} tier @param {(haunt: string) => boolean} has is there such a place?
 *  @returns {{ key: string, type: string, haunt: string, seed: number, variant: number }[]} */
export function castOf(land, town, tier, has = () => true) {
  const out = [], most = MOST[tier] ?? 0, mix = (MIX[town.people] ?? MIX.lindra).filter(([, , haunt]) => has(haunt));
  const add = (type, haunt, i) => { const seed = numberOf(`${land}|${town.id}|${type}|${i}`); out.push({ key: `${town.id}|${type}|${i}`, type, haunt, seed, variant: (numberOf(`${land}|${town.id}|${type}`) + i) % 4 }); };
  // A small town first gets one of each, so that few animals are not all hens
  for (let round = 0; round < 3; round++) for (const [type, n, haunt] of mix) if (round < n && out.length < most) add(type, haunt, round);
  return out;
}
