// Which saved games can be read. Apart from serialize.js, because the menu asks for it before there is a simulation.

export const SAVE_VERSION = 1;
/** Steps from version n to n + 1: (data) → data. */
export const MIGRATIONS = {};
/** Is there a way from this version to ours? @param {any} version */
export function canRead(version) {
  let v = version;
  while (Number.isSafeInteger(v) && v < SAVE_VERSION && Object.hasOwn(MIGRATIONS, v)) v++;
  return v === SAVE_VERSION;
}
