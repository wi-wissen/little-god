// Whatever comes over the line may be made by a hostile program. Here it is decided what gets through, in every world alike: nothing
// in here may depend on who is asking. What does not fit is dropped without a word.

import { SYSTEMS } from '../sim/systems/index.js';
import { SIZE } from '../sim/terrain.js';
import { cleanCargo } from './world.js';
import { COMMANDS, GREETINGS, RULES } from './protocol.js';

/** Fields of a command (type and god included), largest number (places are mm, ids far below) */
const FIELDS = 14, MOST = 1e8;
const KEY = /^[a-z][A-Za-z0-9]{0,15}$/, WORD = /^[A-Za-z][A-Za-z0-9_.-]{0,39}$/;
/** Words every object knows: a table asked with them would answer */
const INNATE = new Set(['constructor', 'hasOwnProperty', 'isPrototypeOf', 'propertyIsEnumerable', 'toLocaleString', 'toString', 'valueOf', 'prototype']);
/** Only the server may say who plays a god */
const NEVER = new Set(['seat']);
const TYPES = new Set(SYSTEMS.flatMap((s) => Object.keys(s.commands ?? {})).filter((t) => !NEVER.has(t)));

export const plain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const isWord = (v) => typeof v === 'string' && (v === '' || (WORD.test(v) && !INNATE.has(v)));

/** @param {any} cmd @param {number} god the sender @returns {any|null} a new command of this god or null */
export function cleanCommand(cmd, god) {
  if (!plain(cmd) || typeof cmd.type !== 'string' || !TYPES.has(cmd.type)) return null;
  const keys = Object.keys(cmd), out = { type: cmd.type, god };
  if (keys.length > FIELDS) return null;
  for (const k of keys) {
    if (k === 'type' || k === 'god') continue;
    const v = cmd[k];
    if (!KEY.test(k) || INNATE.has(k)) return null;
    if (typeof v === 'number' ? !Number.isSafeInteger(v) || Math.abs(v) > MOST : !isWord(v)) return null;
    out[k] = typeof v === 'number' ? v + 0 : v;
  }
  return out;
}

/** The commands of a bundle for the world. @param {any} c [[seat, cmd] | [seat, null, news]] @param {Map<number, number>} gods seat → god */
export function cleanBundle(c, gods) {
  const out = [], given = new Map();
  if (!Array.isArray(c)) return out;
  for (const e of c.slice(0, RULES.seats * (COMMANDS + 2))) {
    if (!Array.isArray(e)) continue;
    const [seat, cmd, news] = e, god = gods.get(seat);
    if (god === undefined) continue;
    if (cmd === null) { if (news === 'gone' || news === 'back') out.push({ type: 'seat', god, on: news === 'gone' ? 'computer' : 'human' }); continue; }
    const n = (given.get(seat) ?? 0) + 1;
    if (n > COMMANDS) continue;
    given.set(seat, n);
    const good = cleanCommand(cmd, god);
    if (good) out.push(good);
  }
  return out;
}
/** Would a command upset the world instead of being refused? Then nobody runs it. */
export function holds(sim, cmd) { try { sim.check(cmd); return true; } catch { return false; } }

const near = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi;
const ROOM = /^[0-9a-z]{12}$/;
/** Pictures and signs, outside of the simulation. room: code of a new room for the same people; never shown, only offered as a button
 *  @returns {{ hand?: { x: number, y: number, z: number, p: number }, greet?: string, room?: string, ask?: any, piece?: any } | null} ask, piece: of a world (world.js) */
export function cleanCast(d) {
  if (!plain(d)) return null;
  if (d.g !== undefined) return typeof d.g === 'string' && GREETINGS.includes(d.g) ? { greet: d.g } : null;
  if (d.r !== undefined) return typeof d.r === 'string' && ROOM.test(d.r) ? { room: d.r } : null;
  if (d.w !== undefined) return cleanCargo(d);
  if (!near(d.x, 0, SIZE) || !near(d.z, 0, SIZE) || !near(d.y, -1e5, 1e6)) return null;
  return { hand: { x: Math.round(d.x), y: Math.round(d.y), z: Math.round(d.z), p: near(d.p, 0, 15) ? Math.trunc(d.p) : 0 } };
}
