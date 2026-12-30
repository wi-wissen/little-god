// Arguments of commands: names, optional ones, and what the simulation gets out of them. Every number is made whole here, every word is
// checked, so nothing but plain values ever crosses the border into the simulation.

import { ARMS } from '../data/army.js';
import { BUILDINGS } from '../data/buildings.js';
import { JOBS } from '../data/people.js';
import { SCRIPTS } from '../data/scripts.js';
import { PRICES } from '../data/tribute.js';
import { M, TICKS_PER_SECOND, TURN } from '../fixed.js';
import { currentItem } from '../gods.js';
import { UNIT } from '../systems/goals/tree.js';
import { gameError, machine } from './machine.js';

const fail = (code, params) => { throw new (machine().ScriptError)(code, params); };
const wrong = (what, name, v) => fail('type', { what, name, type: machine().typeName(v) });

const SPECS = new Map();
/** 'town goods amount:number? *rest' → [{ name, kind, maybe, rest }] */
export function specOf(spec) {
  let list = SPECS.get(spec);
  if (!list) SPECS.set(spec, list = spec.split(' ').filter(Boolean).map((p) => { const [name, kind] = p.replace(/[?*]/g, '').split(':'); return { name, kind: kind ?? name, maybe: p.endsWith('?'), rest: p.startsWith('*') }; }));
  return list;
}

/** Arguments by their names. @param {string} spec see specOf() @param {string[]} [extra] more that only go by name */
export function bind(command, spec, args, kw, extra = []) {
  const list = specOf(spec), plain = list.filter((p) => !p.rest), rest = list.find((p) => p.rest), names = plain.map((p) => p.name), out = Object.create(null);
  if (args.length > plain.length && !rest) fail('argCount', { name: command, max: plain.length, given: args.length });
  plain.forEach((p, i) => { if (i < args.length) out[p.name] = args[i]; });
  if (rest) out[rest.name] = args.slice(plain.length);
  for (const key of Object.keys(kw)) {
    // Words that Python keeps for itself may be written with a line behind them: from_
    const k = key.replace(/_$/, '');
    if (!names.includes(k) && !extra.includes(k)) fail('argUnexpected', { name: command, arg: key, suggestion: machine().suggest(k, [...names, ...extra]) });
    if (k in out) fail('argDuplicate', { name: command, arg: key });
    out[k] = kw[key];
  }
  // None for something that may be missing means: not given
  for (const k of extra) if (out[k] === null) delete out[k];
  for (const p of plain) { if (p.maybe && out[p.name] === null) out[p.name] = undefined; if (!p.maybe && out[p.name] === undefined) fail('argMissing', { name: command, arg: p.name }); }
  return out;
}

/** A finite number as JavaScript has it; big integers and texts are refused. */
export function real(v, name) {
  const { isNum, num } = machine();
  if (!isNum(v)) wrong('numberNeeded', name, v);
  const n = Number(num(v));
  if (!Number.isFinite(n) || Math.abs(n) > 1e9) fail('value', { what: 'gameNumber', name, max: 1e9, value: String(n) });
  return n;
}
export const whole = (v, name) => Math.round(real(v, name)) || 0;
/** Metres → mm */
export const length = (v, name) => Math.round(real(v, name) * M) || 0;
/** Degrees → 1/4096 of a turn */
export const angle = (v, name) => ((Math.round((real(v, name) * TURN) / 360) % TURN) + TURN) % TURN;
export function string(v, name) { if (typeof v !== 'string') wrong('strNeeded', name, v); return v; }
export function word(v, name, re = /^\w+$/) { if (!re.test(string(v, name)) || v.length > 80) throw gameError('word', { name, value: v.slice(0, 40) }); return v; }
export const list = (v) => { const { PyList, PyTuple } = machine(); return v === undefined || v === null ? [] : v instanceof PyList || v instanceof PyTuple ? v.items : [v]; };

/** Seconds, "40s" or "8m" → ticks */
export function ticks(v, name) {
  const m = typeof v === 'string' ? /^(\d{1,6})([ms])$/.exec(v) : null;
  if (typeof v === 'string' && !m) throw gameError('time', { name, value: v.slice(0, 40) });
  const n = m ? Number(m[1]) * UNIT[m[2]] : Math.round(real(v, name) * TICKS_PER_SECOND);
  if (n < 0) throw gameError('time', { name, value: String(n) });
  return n;
}
/** The same as deeds are told it: "40s", "8m" */
export function time(v, name) { const n = ticks(v, name); return typeof v === 'string' ? v : n % TICKS_PER_SECOND ? String(n) : `${n / TICKS_PER_SECOND}s`; }

const THING = /^\w+(:\w+)?$/;
/** Towns and places may be given as objects as well; their id is their name. */
const named = (v, ...cls) => (v instanceof machine().PyHost && cls.includes(v.cls) ? (v.cls === 'town' ? townName(seenTown(v.id)) : v.id) : v);
/** Objects of towns know who looks at them: id "salt" for god 0, "salt@1" for god 1; with several people at the table also "salt@0" */
export const townSeen = (name, god, several = false) => (god || several ? `${name}@${god}` : name);
export const seenTown = (id) => { const [name, god] = String(id).split('@'); return { name, god: Number(god ?? 0), said: god !== undefined }; };
const townName = ({ name, god, said }) => (said && (name === 'town' || name === 'home') ? `town:${god}` : name);
const PILES = ['food', 'wood', 'ore'];
export const oneOf = (v, n, all) => { if (!all.includes(string(v, n))) throw gameError('choice', { name: n, list: all.slice(0, 40).join(', ') }); return v; };
const within = (v, n, from, to) => { const k = whole(v, n); if (k < from || k > to) throw gameError('range', { name: n, from, to, value: k }); return String(k); };
/** What an argument of a kind may be, and how it is written down for systems/goals. What the simulation could not digest stops here. */
const KINDS = {
  /** A name, "town" for the own one, "town:hromm" or "town:1" for that of another god */
  town: (v, n) => word(named(v, 'town'), n, /^(town:)?\w+$/),
  anytown: (v, n) => (v === '*' ? v : KINDS.town(v, n)),
  god: (v, n) => (typeof v === 'number' ? String(whole(v, n)) : word(v, n)),
  what: (v, n) => word(v, n, THING),
  /** What spawn() can make: a figure, a relic, a rock, a fire or goods */
  thing(v, n) { oneOf(word(v, n, THING).split(':')[0], n, ['relic', 'who', 'rock', 'fire', ...PILES]); return v; },
  place(v, n) {
    const { PyTuple, PyList } = machine();
    if (v instanceof PyTuple || v instanceof PyList) { if (v.items.length !== 2) throw gameError('spot', { name: n }); const [x, z] = v.items.map((k) => whole(k, n)); if (x < 0 || z < 0) throw gameError('spot', { name: n }); return `(${x},${z})`; }
    return word(named(v, 'town', 'place'), n, THING);
  },
  metres: (v, n) => within(v, n, 0, 1000),
  number: (v, n) => String(whole(v, n)),
  /** So many people at once */
  people: (v, n) => within(v, n, 1, SCRIPTS.people),
  /** An amount or, for a fire, how long it burns */
  amount: (v, n) => (typeof v === 'string' ? time(v, n) : within(Math.max(1, whole(v, n)), n, 1, SCRIPTS.goods)),
  /** Goods given or taken */
  load: (v, n) => within(v, n, -SCRIPTS.goods, SCRIPTS.goods),
  time,
  goods: (v, n) => oneOf(v, n, PILES),
  job: (v, n) => oneOf(v, n, Object.keys(JOBS)),
  arm: (v, n) => oneOf(v, n, Object.keys(ARMS)),
  role: (v, n) => oneOf(v, n, ['free', 'gather', 'build', 'entertain', 'fight']),
  steer: (v, n) => oneOf(v, n, ['move', 'turn', 'zoom']),
  stance: (v, n) => oneOf(v, n, ['war', 'truce', 'friend', 'vassal']),
  types: (v, n) => (typeof v === 'string' ? word(v, n, /^\w+(\|\w+)*$/).split('|') : list(v)).map((k) => (k === 'home' ? k : oneOf(k, n, Object.keys(BUILDINGS)))).join('|'),
  item: (v, n) => oneOf(currentItem(v), n, Object.keys(PRICES)),
  row: (v, n) => word(v, n, /^[A-Za-z]\w*(\.\w+)?$/),
  line: (v, n) => word(v, n, /^\w+(\.\w+)*$/),
};
export const written = (kind, v, name = kind) => (KINDS[kind] ?? word)(v, name);

/** All arguments in their order; one that is missing in the middle is a mistake. */
export function writtenAll(command, spec, a) {
  const out = [];
  let gap = '';
  for (const { name, kind } of specOf(spec)) { if (a[name] === undefined) gap ||= name; else if (gap) fail('argMissing', { name: command, arg: gap }); else out.push(written(kind, a[name], name)); }
  return out;
}
/** at=, r= → { place, r in mm } or null */
export const around = (a) => { if (a.at === undefined && a.r === undefined) return null; if (a.at === undefined || a.r === undefined) throw gameError('around'); return { place: KINDS.place(a.at, 'at'), r: Number(KINDS.metres(a.r, 'r')) * M }; };
/** god=: the number of a god, undefined when it is missing */
export function godOf(a) { if (a.god === undefined) return undefined; const god = whole(a.god, 'god'); if (god < 0) throw gameError('noGod', { god }); return god; }
/** … deeds may also be for all people: "*" */
export const forOf = (a) => (a.god === '*' ? '*' : godOf(a));
