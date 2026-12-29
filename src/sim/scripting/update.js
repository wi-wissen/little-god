// A saved game and a newer version of its mission.py. Two versions are the same program when only comments, empty lines or the wording of player
// texts differ: then everything goes on where it was. Otherwise the new script begins with what can be taken over (docs/SKRIPTE.md).

import { SCRIPTS } from '../data/scripts.js';
import { commandNames } from './api.js';
import { machine } from './machine.js';

/** Commands with player texts without a name, and where those begin: line("mira", "Hallo", "Hello") */
const TEXTS = { line: 1, say: 1, text: 0 };
/** Take the wording out of a program that has been read, but leave its shape: the same instructions stand in the same places. */
function wordless(tree) {
  const blank = (e) => {
    if (e?.type === 'Const' && typeof e.value === 'string') e.value = '~';
    if (e?.type === 'JoinedStr') e.parts = e.parts.map((p) => (typeof p === 'string' ? '~' : p));
  };
  const todo = [tree];
  while (todo.length) {
    const e = todo.pop();
    if (!e || typeof e !== 'object') continue;
    if (e.type === 'Expr' && e.value?.type === 'Const') blank(e.value);
    if (e.type === 'Call') {
      const from = e.func.type === 'Name' && Object.hasOwn(TEXTS, e.func.id) ? TEXTS[e.func.id] : -1;
      if (from >= 0) for (const a of e.args.slice(from, from + 2)) blank(a);
      for (const k of e.keywords) if (k.name === 'de' || k.name === 'en') blank(k.value);
    }
    for (const v of Array.isArray(e) ? e : Object.values(e)) if (v && typeof v === 'object') todo.push(v);
  }
  return tree;
}
/** What the program does, as a short word @param {string} source of a mission.py */
export function fingerprint(source) {
  const { compile, sourceHash } = machine(), { codes } = compile(source, { known: [...commandNames('mission'), 'BALANCE'], edit: wordless });
  return sourceHash(JSON.stringify(codes, (k, v) => (k === 'lines' || k === 'line' ? undefined : typeof v === 'bigint' ? `${v}n` : v)));
}

// ---------- is it whole? ----------

export const damaged = () => new Error('Save game is damaged: the state of the script cannot be read');
const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v), int = (v) => Number.isSafeInteger(v) && v >= 0;
/** Read the machine of a save, or say that it is damaged. @param {any} state sim.sys.script @param {boolean} running its tasks shall go on, so they have to fit the program */
export function readVm(program, state, opts, running) {
  const ok = plain(state) && typeof state.source === 'string' && int(state.start) && Array.isArray(state.errors) && state.errors.every(plain) && Array.isArray(state.carry) && state.carry.every((e) => plain(e) && typeof e.type === 'string')
    && plain(state.vm) && ['globals', 'tasks', 'objs', 'rng'].every((k) => Array.isArray(state.vm[k])) && int(state.vm.nextTask) && state.vm.tasks.length <= SCRIPTS.tasks;
  if (!ok) throw damaged();
  // Every number of an object has to lead somewhere
  const todo = [state.vm.globals, state.vm.tasks, state.vm.objs], { objs } = state.vm;
  while (todo.length) {
    const v = todo.pop();
    if (!v || typeof v !== 'object') continue;
    // { o } is a plain object with names of its own; its r may be a radius: @on("impact", at="home", r=20)
    if (plain(v.o)) { todo.push(Object.values(v.o)); continue; }
    if (Object.hasOwn(v, 'r') && !(int(v.r) && v.r < objs.length)) throw damaged();
    for (const x of Array.isArray(v) ? v : Object.values(v)) if (x && typeof x === 'object') todo.push(x);
  }
  const { loadVm, PyFunction, PyList } = machine(), code = (n) => int(n) && n < program.codes.length;
  let vm;
  try { vm = loadVm(program, state.vm, opts); } catch { throw damaged(); }
  if (!running) return vm;
  const heard = vm.globals.get(LISTEN);
  if (!(heard instanceof PyList) || !heard.items.every((h) => h instanceof PyList && h.items.length === 5 && ['on', 'every', 'on.each', 'every.each'].includes(h.items[0]) && h.items[4] instanceof PyFunction)) throw damaged();
  if (!objs.every((o) => o.t !== 'fn' || code(o.code))) throw damaged();
  for (const t of vm.tasks.values()) {
    if (!['ready', 'waiting'].includes(t.state) || (t.state === 'waiting' && !plain(t.wait)) || !t.frames.length) throw damaged();
    for (const f of t.frames) if (!code(f.code) || !int(f.pc) || f.pc >= program.codes[f.code].ops.length || f.locals.length !== program.codes[f.code].varnames.length) throw damaged();
  }
  return vm;
}
/** Variable of the machine that holds the functions that listen (host.js) */
export const LISTEN = '.on';

// ---------- what goes along ----------

const numeric = (v) => machine().isNum(v) && typeof v !== 'boolean', simple = (v) => v === null || typeof v === 'string' || typeof v === 'boolean' || numeric(v);
const alike = (a, b) => a === null || b === null || typeof a === typeof b || (numeric(a) && numeric(b));
/**
 * Variables that functions of the new version change (global …) keep their value when they are simple ones and still of that kind. All others
 * are constants of the script or lists, which are taken from the new version.
 */
export function takeOver(old, vm) {
  const { OP } = machine(), written = new Set();
  for (const c of vm.codes) if (!c.module) c.ops.forEach((op, i) => { if (op === OP.STORE_GLOBAL) written.add(c.names[c.args[i]]); });
  for (const [name, now] of vm.globals) if (written.has(name) && old.globals.has(name)) { const was = old.globals.get(name); if (simple(was) && simple(now) && alike(was, now)) vm.globals.set(name, was); }
}
