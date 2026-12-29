// A function in the script of a land has failed (event scriptError): it has ended, everything else goes on. The player hears so once for each
// mistake, however often it comes back; in a world tried from the editor its author sees line and words as well (ui/editor/EditorRoot.vue).

/** Per world: key → mistake */
const heard = new WeakMap();
const keyOf = (e) => `${e.code} ${e.line ?? 0} ${e.params?.what ?? ''}`;
function listOf(sim) {
  let list = heard.get(sim);
  if (!list) {
    heard.set(sim, list = new Map());
    // A saved game remembers what was told before
    for (const { tick, ...error } of sim.sys?.script?.errors ?? []) if (tick < sim.tick) list.set(keyOf(error), error);
  }
  return list;
}

/** @param {any} sim @param {any} error ScriptError.toJSON() @returns {boolean} is it a new one? */
export function isNews(sim, error) {
  const list = listOf(sim), key = keyOf(error);
  if (list.has(key)) return false;
  list.set(key, error);
  return true;
}
/** All different mistakes of this game, the oldest first; for scriptErrorText() (src/i18n) @returns {any[]} */
export const stumblesOf = (sim) => [...listOf(sim).values()];
