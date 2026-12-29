// The Python machine (src/script) is not needed for menus and lands without scripts, so it is only loaded when asked for. Everything
// here gets it through machine(); a static import of src/script would put it into the first download.

/** @type {typeof import('../../script/index.js') | null} */
let loaded = null;
/** Load the machine once; every land with scripts needs it before its first use. */
export async function loadMachine() { return (loaded ??= await import('../../script/index.js')); }
export function machine() { if (!loaded) throw new Error('Scripts are not loaded yet: await loadMachine()'); return loaded; }
export const gameError = (what, params = {}) => new (machine().ScriptError)('game', { what, ...params });
