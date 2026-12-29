// The functions of a mission.py during the game (@on, @every, wait …). A system like all others: its state sim.sys.script is saved and
// counts for the hash, and it exists only for lands that have such functions:
//   { source: what the program does (update.js), start: 1 when @on("start") has run, vm: state of the machine, errors: [mistakes], carry: [events] }
// A save with another version of the program goes on with the new one; whoever listens hears scriptUpdated.
// Playing together, a function runs once, for the world. It is about the person whose deed has started it, otherwise about everybody; with
// each=True it runs for every person, and is about him. The god lies in the meta data of its task (ask.js: aboutOf).
// Functions that listen lie in the variable .on of the machine as [kind: 'on' | 'every' | 'on.each' | 'every.each', what, event, next tick, function], so they are saved with it.
// Every tick has a budget of instructions; whatever is not finished goes on in the next one, so no script can hold up the game.

import { M } from '../fixed.js';
import { SCRIPTS as S } from '../data/scripts.js';
import { begin, tally } from '../systems/goals/look.js';
import { plan } from '../systems/goals/tree.js';
import { personsOf, view } from '../systems/goals/world.js';
import { limited, programOf } from './api.js';
import { makeEnv, readMission } from './land.js';
import { gameError, machine } from './machine.js';
import { LISTEN, readVm, takeOver } from './update.js';


/** Give the state its machine. The state of the machine is written down only when somebody saves or hashes. */
function attach(sim, vm, env, state) {
  vm.random32 = () => sim.rng.next();
  Object.defineProperty(state, 'vm', { get: () => machine().saveVm(vm), enumerable: true, configurable: true });
  sim.sys.script = state;
  sim.cache.script = { vm, env, types: new Set(vm.globals.get(LISTEN).items.map((h) => h.items[2]).filter(Boolean)) };
}
const printer = (sim) => (text) => { const l = (sim.cache.printed ??= []); l.push({ tick: sim.tick, text: text.slice(0, 500) }); if (l.length > 200) l.shift(); };

function load(sim) {
  const land = sim.def, state = sim.sys.script, on = land.script?.on && sim.options?.story;
  if (!state && !on) return;
  // The new version has no functions any more: quests and events are all there is
  if (!on) { delete sim.sys.script; sim.cache.storyUpdated = true; return; }
  if (state) {
    const same = state.source === land.script.hash, env = makeEnv(land.script.spec, land, { sim, print: printer(sim) }), { program, opts } = programOf('mission', land.script.spec.mission, env), vm = readVm(program, state, opts, same);
    if (same) { attach(sim, vm, env, state); return; }
    // Another program: its functions are registered anew, @on("start") has been. Running functions and open choices end here.
    sim.cache.storyUpdated = true;
    enter(sim, land, { source: land.script.hash, start: state.start, errors: [], carry: state.carry }, vm);
    return;
  }
  // A new game, or one that was saved before the land had functions: they begin now
  enter(sim, land, { source: land.script.hash, start: 0, errors: [], carry: [] });
}
/** @param {any} [old] machine whose variables go along */
function enter(sim, land, state, old) {
  const { vm, env } = readMission(land, sim, printer(sim)), { PyList } = machine();
  if (old) takeOver(old, vm);
  vm.globals.set(LISTEN, new PyList(env.handlers.map((h) => new PyList([h.kind, h.what, h.type, h.kind.startsWith('every') ? sim.tick + h.what : 0, h.fn]))));
  attach(sim, vm, env, state);
}

/** An event as a dictionary: words, whole numbers, places in metres */
function told(e) {
  const { PyDict, PyFloat } = machine(), d = new PyDict();
  for (const k of Object.keys(e)) {
    const v = e[k];
    if ((k === 'x' || k === 'z') && typeof v === 'number') d.set(k, new PyFloat(v / M));
    else if (typeof v === 'string' || typeof v === 'boolean' || Number.isSafeInteger(v)) d.set(k, v);
  }
  return d;
}
const PLANS = new WeakMap();
const planOf = (tree) => { let p = PLANS.get(tree); if (!p) PLANS.set(tree, p = plan(tree)); return p; };
/** The same fields and places as count() in a condition: one event is shown to the engine of the goals. */
function heard(sim, what, e, god) {
  const w = view(Object.create(sim, { events: { value: [e] } }), god), p = planOf(what), n = begin(w, p);
  tally(w, p, n);
  return n[0] > 0;
}

/** Is this waiting task due? Then with which answer? `look`: it is its turn to look at its conditions. */
function answer(sim, vm, task, look) {
  const { until, cond, good, evil } = task.wait, late = until && sim.tick >= until;
  if (cond || good) {
    if (look || late) {
      vm.syncBudget = S.sync;
      const { truthy } = machine(), holds = (fn) => truthy(vm.callSync(fn, [], null, task));
      if (cond && holds(cond)) return { value: true };
      if (good && holds(good)) return { value: 'good' };
      if (evil && holds(evil)) return { value: 'evil' };
    }
    return late ? { value: cond ? false : null } : null;
  }
  return late ? { value: null } : null;
}

function mistake(sim, state, error) {
  // What JavaScript itself says to a mistake of ours differs from browser to browser and must not get into the state
  if (error.kind === 'RuntimeError' && error.params?.message) error = { ...error, params: { ...error.params, message: '?' } };
  if (state.errors.length < S.errors) state.errors.push({ tick: sim.tick, ...JSON.parse(JSON.stringify(error)) });
  sim.emit('scriptError', { error });
}

/** Elements that everything in the machine holds together; stops counting beyond `most`. */
export function weigh(vm, most) {
  const m = machine(), seen = new Set(), todo = [...vm.globals.values()];
  for (const t of vm.tasks.values()) { todo.push(t.wait); for (const f of t.frames) todo.push(...f.locals, ...f.stack, ...f.cells); }
  let n = 0;
  while (todo.length && n <= most) {
    const v = todo.pop();
    n++;
    if (typeof v === 'string') { n += v.length >> 3; continue; }
    if (typeof v === 'bigint') { n += 8; continue; }
    if (!v || typeof v !== 'object' || seen.has(v)) continue;
    seen.add(v);
    const inside = v instanceof m.PyList || v instanceof m.PyTuple ? v.items : v instanceof m.PyDict ? null : Object.values(v);
    if (inside) { if (inside.length > most) return most + 1; for (const x of inside) todo.push(x); }
    else { if (v.size > most) return most + 1; for (const [k, x] of v.entries()) todo.push(k, x); }
  }
  return n;
}

function tick(sim) {
  // Found while loading (here or in systems/goals.js), told once
  if (sim.cache.storyUpdated) { sim.cache.storyUpdated = false; sim.emit('scriptUpdated', { land: sim.land }); }
  const c = sim.cache.script;
  if (!c) return;
  const { vm } = c, state = sim.sys.script, { PyFunction, ScriptError } = machine();
  const people = personsOf(sim), several = people.length > 1;
  const start = (fn, args, god) => {
    if (vm.tasks.size >= S.tasks) { mistake(sim, state, gameError('tasks', { max: S.tasks }).toJSON()); return; }
    // A function that does not want the event need not take it
    try { vm.spawn(fn, args.slice(0, vm.codes[fn.code].params.length), god === undefined ? { kind: 'on' } : { kind: 'on', god }); } catch (e) { if (!(e instanceof ScriptError)) throw e; mistake(sim, state, e.toJSON()); }
  };

  const run = (fn, each, args, who = people) => { if (each && several) for (const g of who) start(fn, args(), g); else start(fn, args()); };
  /** An event for everybody who hears it. Is it the deed of one of them, or did it happen to him alone, then it is about him. */
  const hear = (fn, each, what, e) => {
    const who = people.filter((g) => heard(sim, what, e, g));
    if (!who.length) return;
    const one = !several || what.where.god === '*' ? undefined : who.length === 1 ? who[0] : who.includes(e.god) ? e.god : undefined;
    if (one === undefined) run(fn, each, () => [told(e)], who); else start(fn, [told(e)], one);
  };

  // 1. Whoever waits for something that has happened: first what came after our turn in the last tick
  const news = [...state.carry, ...sim.events], from = sim.events.length, ready = news.filter((e) => c.types.has(e.type)), first = !state.start;
  state.start = 1;
  if (state.carry.length) state.carry = [];
  for (const { items: h } of c.listeners ??= vm.globals.get(LISTEN).items) {
    const [kind, what, type, next, fn] = h;
    if (!(fn instanceof PyFunction)) continue;
    const each = kind.endsWith('.each');
    if (kind.startsWith('every')) { if (sim.tick >= next) { h[3] = sim.tick + what; run(fn, each, () => []); } } else if (type === 'start') { if (first) run(fn, each, () => []); } else for (const e of ready) if (e.type === type) hear(fn, each, what, e);
  }

  // 2. All tasks in order: each one gets its share, then those that need more get what the others left
  if (vm.tasks.size) limited(S.one, () => {
    let left = S.tick;
    // Many that wait for a condition take turns, so the cost per tick stays the same
    const waiting = [...vm.tasks.values()].filter((t) => t.state === 'waiting'), asking = waiting.filter((t) => t.wait.cond || t.wait.good), turn = Math.max(S.every, asking.length);
    for (const t of waiting) try { const a = answer(sim, vm, t, (sim.tick + asking.indexOf(t)) % turn === 0); if (a) vm.resume(t, a.value); } catch (e) { machine().meter.used = 0; vm.fail(t, e, t.frames.at(-1)); }
    const able = [...vm.tasks.values()].filter((t) => t.state === 'ready'), share = Math.max(50, Math.trunc(S.tick / Math.max(1, able.length)));
    for (const most of [share, S.tick]) for (const t of able) if (left > 0 && t.state === 'ready') {
      // Functions called from within a command, as in sorted(key=…), count as well
      vm.syncBudget = S.sync;
      left -= vm.run(t, Math.min(most, left)).used + S.sync - Math.max(0, vm.syncBudget);
    }
    for (const t of vm.tasks.values()) if (t.state === 'error') mistake(sim, state, t.error);
    vm.prune();
  });

  // 3. Our own events were not there when the listeners were asked
  if (sim.events.length > from) { const late = sim.events.slice(from).filter((e) => c.types.has(e.type)); if (late.length) state.carry = structuredClone(late); }
  if (sim.tick % S.weigh === 0 && weigh(vm, S.memory) > S.memory) {
    // Nothing of it can be trusted any more: the functions stop, quests and events of the table go on
    vm.tasks.clear(); vm.globals.clear();
    vm.globals.set(LISTEN, new (machine().PyList)([])); c.listeners = null; c.types.clear();
    mistake(sim, state, gameError('memory', { max: S.memory }).toJSON());
  }
}

export default { id: 'script', load, tick };
