// Models that were made before somebody asked for them (ahead.js). Each one is given away once.

/** @type {Map<string, any[]>} */
const spare = new Map();
export function keep(key, model) { spare.set(key, [...(spare.get(key) ?? []), model]); }
/** The one that lies ready, else a new one. @template M @param {string} key @param {() => M} make @returns {M} */
export function taken(key, make) { return spare.get(key)?.pop() ?? make(); }
export const lying = (key) => spare.get(key)?.length ?? 0;
export function clear() { spare.clear(); }

/** What the running picture has already and will use again for the next game: [key → how many] */
const standing = new Map();
export const has = (key) => standing.get(key) ?? 0;
/** @param {string} key @param {number} n made (+1) or thrown away (−1) by a view */
export function count(key, n) { standing.set(key, Math.max(0, has(key) + n)); }
