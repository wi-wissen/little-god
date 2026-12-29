// What a script knows: the commands of its part (world or mission) and the few things it can look into. A script reaches nothing else:
// the machine finds functions only in this table, objects of the game are a name and a number, their attributes stand below.

import { M, idiv } from '../fixed.js';
import { SCRIPTS } from '../data/scripts.js';
import { creatureOf } from '../systems/creature.js';
import { VALUES } from '../systems/goals/values.js';
import { townBy } from '../systems/goals/world.js';
import { seenTown } from './args.js';
import { makeAsk, operator, viewOf } from './ask.js';
import { gameError, machine } from './machine.js';
import { makeStory } from './story.js';
import { makeWorld } from './world.js';

const metres = (mm) => new (machine().PyFloat)(mm / M);
/** "home" is always the own town of the one who asks */
const callOf = (t, god) => (t.god >= 0 && t.god !== god && (t.name === 'home' || t.name === 'town') ? `town:${t.god}` : t.name);
const value = (name) => (t, env, id) => { const { god } = seenTown(id); return VALUES[name].of(viewOf(env, god), [callOf(t, god)]); };
/** Class → { find(env, id), get: { attribute: (thing, env, id) => … } }; all of them are read only. */
export const THINGS = {
  town: {
    find(env, id) { if (!env.sim) return null; const { name, god } = seenTown(id); return townBy(viewOf(env, god), name); },
    get: {
      name: (t) => t.name, x: (t) => metres(t.x), z: (t) => metres(t.z), god: (t) => t.god, people: value('people'), mood: (t) => t.mood, prosperity: value('impress'), favour: value('favour'), fear: value('fear'),
      food: (t) => t.stock.food, wood: (t) => t.stock.wood, ore: (t) => t.stock.ore,
    },
  },
  creature: {
    find: (env, id) => creatureOf(env.sim, id),
    /** growth in percent */
    get: { name: (c) => c.name, species: (c) => c.species, x: (c) => metres(c.x), z: (c) => metres(c.z), growth: (c) => idiv(c.grow, 10), role: (c) => c.role, god: (c) => c.god },
  },
  place: { find: (env, id) => (Object.hasOwn(env.land.places, id) ? env.land.places[id] : null), get: { x: (p) => metres(p.x), z: (p) => metres(p.z) } },
};
const thingOf = (cls) => (Object.hasOwn(THINGS, cls) ? THINGS[cls] : null);

/** Commands of a part @param {'world'|'mission'} part @param {any} env see land.js */
export const commandsOf = (part, env) => (part === 'world' ? makeWorld(env) : { ...makeAsk(env), ...makeStory(env) });
/** Names without a world, for help, editor and tests */
export const commandNames = (part) => Object.keys(commandsOf(part, {}));

/** Plain JavaScript data → Python */
export function toPython(v) {
  const { PyDict, PyList, PyFloat } = machine();
  if (Array.isArray(v)) return new PyList(v.map(toPython));
  if (v && typeof v === 'object') { const d = new PyDict(); for (const k of Object.keys(v)) d.set(k, toPython(v[k])); return d; }
  return typeof v === 'number' && !Number.isInteger(v) ? new PyFloat(v) : v ?? null;
}

const PROGRAMS = new Map();
/** Source → program; only the last few are kept, an editor compiles often. */
function compiled(source, names) {
  const { compile } = machine(), key = `${names.length}:${source}`;
  let p = PROGRAMS.get(key);
  if (p) return p;
  if (source.length > SCRIPTS.source) throw gameError('long', { name: 'script', max: SCRIPTS.source });
  p = compile(source, { known: names });
  if (PROGRAMS.size > 40) PROGRAMS.clear();
  PROGRAMS.set(key, p);
  return p;
}

/**
 * A program that has not run yet, and what a VM needs to run it.
 * @param {'world'|'mission'} part @param {string} source @param {any} env { sim, land, listen, speak, write, print, balance }
 */
export function programOf(part, source, env) {
  const { PyBuiltin } = machine(), natives = commandsOf(part, env), names = Object.keys(natives);
  const globals = Object.fromEntries(names.map((n) => [n, new PyBuiltin(n)]));
  globals.BALANCE = toPython(env.balance ?? {});
  const host = {
    operator,
    getattr(ctx, obj, name) {
      const c = thingOf(obj.cls);
      if (!c || !Object.hasOwn(c.get, name)) return undefined;
      const o = c.find(env, obj.id);
      if (!o) throw gameError('vanished', { name: String(obj.id) });
      machine().spend(SCRIPTS.command);
      return c.get[name](o, env, obj.id);
    },
    dir: (obj) => Object.keys(thingOf(obj.cls)?.get ?? {}),
    callMethod(ctx, obj, name) { throw new (machine().ScriptError)('attr', { type: obj.cls, name }); },
    repr: (h) => (thingOf(h.cls) ? `<${h.cls} ${h.id}>` : `<${h.cls}>`),
    print: (text) => env.print?.(text),
  };
  return { program: compiled(source, [...names, 'BALANCE']), opts: { host, natives, globals, seed: 1 } };
}
/** Limit what one instruction may cost while `run` works. */
export function limited(most, run) { const { meter } = machine(); meter.used = 0; meter.most = most; try { return run(); } finally { meter.used = 0; meter.most = Infinity; } }
