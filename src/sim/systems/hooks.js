// Optional hooks of the systems (impact, pour …), see systems/index.js.

/** Call fn for every system that has the hook, in their order. Stops early when fn returns true. */
export function eachHook(sim, name, fn) { for (const s of sim.systems) if (s[name] && fn(s)) return; }
