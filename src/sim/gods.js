// Gods. All are equal, whoever controls them.

/** Add a god. @param {import('./sim.js').Sim} sim @returns {import('./types.js').God} */
export function addGod(sim, { people = 'lindra', ...more } = {}) {
  const god = { id: sim.gods.length, people, alignment: 0, mana: 0, tribute: 0, unlocked: [], hand: { x: 256000, z: 256000, holds: 0, res: '', amount: 0, scoop: 0, pouring: 0 }, ...more };
  god.unlocked = god.unlocked.map(currentItem);
  sim.gods.push(god);
  return god;
}

/** Also applies to campaign purchases carried into a new land from an old profile. */
export const currentItem = (key) => key === 'meteor' ? 'overgrowth' : key;
