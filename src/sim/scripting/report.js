// What the scripts of a running game have to tell their author: mistakes and what print() wrote. Read only; src/i18n makes sentences of it
// (scriptReport). A mistake is also an event of its tick: scriptError { error }.

/**
 * @param {any} sim
 * @returns {{ tick: number, error?: any, text?: string }[]} the oldest first; error: ScriptError.toJSON(), text: one print(). Mistakes are
 *   saved with the game (the first few of them), prints are only kept until it is loaded again
 */
export function reportOf(sim) {
  const errors = (sim.sys.script?.errors ?? []).map(({ tick, ...error }) => ({ tick, error })), prints = (sim.cache.printed ?? []).map(({ tick, text }) => ({ tick, text }));
  return [...prints, ...errors].sort((a, b) => a.tick - b.tick);
}
