// A land out of two scripts. world.py: how it looks and what stands in it; mission.py: what happens. Both are read once and give the same
// plain description as a land in JavaScript (lands/index.js): places, terrain, props, table, setup(sim). So a story made only of quests and
// events costs nothing extra during the game. Only when it also has functions of its own (@on, @every) does each game get a machine: host.js.
//
//   lands/<id>/index.js   export default scriptLand('<id>', { balance, acts, more });
//   balance  numbers from data/lands/<id>.js, in the scripts as BALANCE
//   acts     deeds of this land in JavaScript: { name(w, [args], row) }, in the script as deed("name", …)
//   more     fields a script cannot say yet: raids, garrisons …

import { SCRIPTS } from '../data/scripts.js';
import { limited, programOf } from './api.js';
import { ACTS } from './ask.js';
import { gameError, machine } from './machine.js';
import { sourceOf } from './sources.js';
import { forgetWords, isTaken, learnWords } from './texts.js';
import { fingerprint } from './update.js';

const PARTS = /** @type {const} */ (['world', 'mission']);

/** A mistake in a script as an error of JavaScript, with everything the editor needs. */
export class LandError extends Error {
  constructor(land, part, script) { super(`${land}/${part}.py, line ${script.line}: ${script.code} ${JSON.stringify(script.params)}`); this.name = 'LandError'; this.part = part; this.script = script; }
}

const blank = ({ id, acts = {} }) => ({ id, no: id, look: { style: id }, places: {}, terrain: { shapes: [] }, view: undefined, props: [], table: [], lines: {}, texts: { de: {}, en: {} }, acts: { ...ACTS, ...acts } });

/** What the commands work with: the land they describe, the world they change, the functions that wait. */
export function makeEnv(spec, land, more = {}) {
  let n = 0;
  const env = {
    sim: null, land, balance: spec.balance, handlers: /** @type {any[]} */ ([]),
    listen(kind, what, type, fn) { if (env.handlers.length >= SCRIPTS.handlers) throw gameError('handlers', { max: SCRIPTS.handlers }); env.handlers.push({ kind, what, type, fn }); },
    /** Lines of the campaign come from docs/kampagne/texte.md and stay as they are */
    write(key, { de, en }) { if (isTaken(key, env.land.id)) throw gameError('lineTaken', { id: key }); env.land.texts.de[key] = de; env.land.texts.en[key] = en; },
    speak({ who, de, en }, key = `l${env.land.no}.s${++n}`) {
      env.write(key, { de, en }); env.land.lines[key] = who;
      return key;
    },
    ...more,
  };
  return env;
}

/** Read a script from top to bottom. @returns {any} its VM, with all functions */
export function read(part, source, env) {
  const { VM, ScriptError } = machine();
  return limited(SCRIPTS.oneBuild, () => {
    const { program, opts } = programOf(part, source, env), vm = new VM(program, opts), task = vm.start({ kind: 'main' });
    vm.syncBudget = SCRIPTS.build;
    const { status } = vm.run(task, SCRIPTS.build);
    if (status === 'budget') vm.fail(task, new ScriptError('tooLong', {}), task.frames.at(-1));
    if (task.state === 'error') throw Object.assign(new Error(task.error.code), { script: task.error });
    vm.prune();
    return vm;
  });
}
/** … with the part in the message */
function tryRead(spec, part, env) {
  try { return read(part, spec[part], env); } catch (e) { const s = e.script ?? (e instanceof machine().ScriptError ? e.toJSON() : null); throw s ? new LandError(spec.id, part, s) : e; }
}

/**
 * Two scripts → a land.
 * @param {{ id: string, world: string, mission: string, balance?: any, acts?: any, more?: any }} spec
 * @returns {any} as in lands/index.js, also `lines` (key → speaker), `texts` ({ de, en }) and `script` for host.js
 */
export function buildLand(spec) {
  const land = blank(spec), restore = forgetWords(land.id), env = makeEnv(spec, land);
  try { tryRead(spec, 'world', makeEnv(spec, land)); tryRead(spec, 'mission', env); } catch (e) { restore(); throw e; }
  // The engine of the goals needs one row at least; this one does nothing
  if (!land.table.length) land.table.push({ id: 'nothing' });
  learnWords(land);
  let print = /** @type {string|null} */ (null);
  return Object.assign(land, { setup: (sim) => setUp(spec, land, sim), script: { spec, on: env.handlers.length > 0, /** What the program does, see update.js */ get hash() { return (print ??= fingerprint(spec.mission)); } } }, spec.more);
}

/** Put everything into a new world. */
function setUp(spec, land, sim) {
  const env = makeEnv(spec, blank(spec)), vm = tryRead(spec, 'world', env), { ScriptError } = machine();
  Object.assign(env, { land, sim });
  for (const { what: story, fn } of env.handlers) {
    if (story && !sim.options?.story) continue;
    limited(SCRIPTS.oneBuild, () => {
      const task = vm.spawn(fn, [], { kind: 'build' });
      vm.syncBudget = SCRIPTS.build;
      if (vm.run(task, SCRIPTS.build).status === 'budget') vm.fail(task, new ScriptError('tooLong', {}), task.frames.at(-1));
      if (task.state === 'error') throw new LandError(spec.id, 'world', task.error);
    });
  }
}
/** The functions of a mission.py for one game. @returns {{ vm: any, env: any }} */
export function readMission(land, sim, print) {
  const { spec } = land.script, env = makeEnv(spec, { ...blank(spec), no: land.no, places: land.places }, { print }), vm = tryRead(spec, 'mission', env);
  Object.assign(env, { land, sim });
  return { vm, env };
}

/** One of our own lands. It is read when somebody first looks into it, so the list of lands needs no machine. */
export function scriptLand(id, more = {}) {
  const land = { id }, keys = ['no', 'look', 'places', 'terrain', 'volcano', 'atmosphere', 'view', 'props', 'table', 'lines', 'texts', 'acts', 'setup', 'script', ...Object.keys(more.more ?? {})];
  const open = () => {
    const [world, mission] = PARTS.map((p) => sourceOf(id, p)), full = buildLand({ id, world, mission, ...more });
    for (const k of keys) Object.defineProperty(land, k, { value: full[k], writable: true, enumerable: true, configurable: true });
  };
  for (const k of keys) Object.defineProperty(land, k, { get() { open(); return land[k]; }, set(v) { open(); land[k] = v; }, enumerable: true, configurable: true });
  return land;
}

/** A land that is another one with some fields of its own (test lands). The other one is still read only when somebody looks into it. */
export function landLike(base, own) {
  const land = {};
  for (const k of Object.keys(base)) Object.defineProperty(land, k, { get: () => base[k], set(v) { Object.defineProperty(land, k, { value: v, writable: true }); }, enumerable: true, configurable: true });
  return Object.defineProperties(land, Object.getOwnPropertyDescriptors(own));
}
