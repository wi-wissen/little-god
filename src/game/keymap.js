// The keys as the player has set them, kept in the browser. Everything that listens to keys asks here what a key means: actionOf(event).
//
// A place on the keyboard counts first, then the printed letter, so that W A S D stay together on every keyboard and Z is the Z.
// A key belongs to one action only; the moves of a fight are the exception, they go first while it lasts.

import { reactive } from 'vue';
import { BRAND } from '../brand.js';
import { KEYS, NAMES, WORDS, capAtFirst, placeOf } from '../ui/keys.js';

const STORE = `${BRAND.storage}.keys`;
/** Action → { when, slots, fixed, first: keys it has at first } */
const ACTIONS = new Map(KEYS.flatMap((r) => Object.entries(r.keys).map(([action, first]) => [action, { when: r.when ?? '', slots: !!r.slots, fixed: !!r.fixed, first }])));
export const HELD = ['Alt', 'Shift', 'Ctrl'];
/** The interface goes on with these, the browser or the system keep the others */
const KEPT = /^(Escape|Enter|NumpadEnter|Tab|F\d+|CapsLock|NumLock|ScrollLock|ContextMenu|PrintScreen|Pause|Meta.*|OS.*|Fn.*|Lang\d|Browser.*|Media.*|Audio.*|Launch.*|Power|Sleep|WakeUp|)$/;

const read = () => { try { return JSON.parse(globalThis.localStorage?.getItem(STORE) ?? 'null'); } catch { return null; } };
/** own: action → its keys, only where the player has changed something; caps: place → what is printed there on this keyboard */
export const keymap = reactive({ own: {}, caps: {} });
load(read());

/** @param {any} data { own, caps } as it was stored; what is damaged or unknown is left out, no key stays with two actions */
export function load(data) {
  const own = {}, taken = new Set(), mark = (o, k) => `${o.when}${k}`;
  for (const [action, list] of Object.entries(data?.own ?? {})) {
    const o = ACTIONS.get(action);
    if (!o || o.fixed || !Array.isArray(list)) continue;
    const good = list.filter((k) => typeof k === 'string' && !taken.has(mark(o, k)) && (o.slots ? HELD.includes(k) : okKey(k)));
    if (!good.length && list.length) continue;
    own[action] = good;
    for (const k of good) taken.add(mark(o, k));
  }
  // what the player has chosen goes before a key the game has given to something else
  for (const [action, o] of ACTIONS) if (!own[action] && o.first.some((k) => taken.has(mark(o, k)))) own[action] = o.first.filter((k) => !taken.has(mark(o, k)));
  keymap.own = own;
  keymap.caps = Object.fromEntries(Object.entries(data?.caps ?? {}).filter(([k, v]) => okKey(k) && typeof v === 'string' && v.length <= 3));
}
function okKey(k) { return /^([a-z,.]|[A-Z][A-Za-z0-9]{1,24})$/.test(k) && !HELD.includes(k) && !KEPT.test(k); }
function store() { try { if (changed()) globalThis.localStorage?.setItem(STORE, JSON.stringify(keymap)); else globalThis.localStorage?.removeItem(STORE); } catch { /* private mode */ } }

export const keysOf = (action) => keymap.own[action] ?? ACTIONS.get(action)?.first ?? [];
export const changed = () => Object.keys(keymap.own).length > 0;
export function resetKeys() { keymap.own = {}; store(); }

/** Printed letter, by its place where the keyboard writes no Latin. */
function letter(e) {
  const k = e.key?.length === 1 ? e.key.toLowerCase() : '';
  return /^[a-z,.]$/.test(k) ? k : k && k < '\u0080' ? '' : { Comma: ',', Period: '.' }[e.code] ?? (/^Key[A-Z]$/.test(e.code) ? e.code[3].toLowerCase() : '');
}
/** What a key does. @param {any} e KeyboardEvent @param {string} [when] 'duel': only the moves of a fight @returns {string} action or '' */
export function actionOf(e, when = '') { return holder(e, when)?.action ?? ''; }
function holder(e, when) {
  for (const key of [e.code, letter(e)]) if (key) for (const [action, o] of ACTIONS) if (!o.slots && o.when === when && keysOf(action).includes(key)) return { action, key };
  return null;
}
/** 'mark', 'recall' or 'platoon' while exactly its key is held. */
export function heldOf(e) {
  const down = [['Alt', e.altKey], ['Shift', e.shiftKey], ['Ctrl', e.ctrlKey]].filter(([, on]) => on);
  if (down.length !== 1 || e.metaKey) return '';
  return [...ACTIONS].find(([action, o]) => o.slots && keysOf(action).includes(down[0][0]))?.[0] ?? '';
}

/** Would this key do for the action? Changes nothing.
 *  @returns {{ key: string, why: ''|'same'|'kept'|'held'|'plain'|'taken', by: string, cap: string }} by: the action that has it; its key there: `at` */
export function tryKey(action, e) {
  const o = ACTIONS.get(action), held = { Alt: 'Alt', Shift: 'Shift', Control: 'Ctrl' }[e.key] ?? '', out = (why, more = {}) => ({ key: e.code, why, by: '', at: '', cap: printed(e), ...more });
  if (o.slots) {
    if (!held) return out('held');
    const by = [...ACTIONS].find(([a, x]) => x.slots && keysOf(a).includes(held))?.[0] ?? '';
    return out(by === action ? 'same' : by ? 'taken' : '', { key: held, by, at: held, cap: '' });
  }
  if (held || e.key === 'AltGraph') return out('plain');
  if (!okKey(e.code ?? '')) return out('kept');
  const h = holder(e, o.when);
  return out(!h ? '' : h.action === action ? 'same' : 'taken', h ? { by: h.action, at: h.key } : {});
}
/** Give the key to the action; whoever had it gets the old one. @param {ReturnType<typeof tryKey>} found */
export function setKey(action, found) {
  if (found.why === 'same') {
    // one of the others in the row comes to the front
    keymap.own[action] = [found.at, ...keysOf(action).filter((k) => k !== found.at)];
  } else if (!found.why || found.why === 'taken') {
    const [old, ...rest] = keysOf(action);
    if (found.by) keymap.own[found.by] = keysOf(found.by).flatMap((k) => (k !== found.at ? [k] : old ? [old] : []));
    keymap.own[action] = [found.key, ...rest];
    if (found.cap) keymap.caps[found.key] = found.cap;
  } else return false;
  // the place where the letter of the start lies on this keyboard is that letter: nothing has changed then
  const plain = (k, first) => first.find((f) => f.length === 1 && placeOf(f) === k && (keymap.caps[k] ?? f.toUpperCase()) === f.toUpperCase()) ?? k;
  for (const [a, list] of Object.entries(keymap.own)) keymap.own[a] = list.map((k) => plain(k, ACTIONS.get(a).first));
  for (const [a, list] of Object.entries(keymap.own)) if (String(list) === String(ACTIONS.get(a).first)) delete keymap.own[a];
  store();
  return true;
}

// ---------- what is printed on the keys ----------

function printed(e) { const k = e.key ?? ''; return k.length === 1 && k.trim() ? k.toUpperCase() : ''; }
/** @returns {string} the cap, or one of WORDS (text menu.keys.cap.*) */
export function capOf(key) {
  const first = capAtFirst(key);
  if (key.length === 1 || WORDS.includes(first) || /^Numpad(Add|Subtract)$/.test(key)) return first;
  return keymap.caps[key] ?? NAMES[key] ?? (/^Numpad/.test(key) ? `Num ${key.slice(6)}` : first);
}
/** Keys that are shown for an action: the main one, and those that came to it by a change. */
export const shownKeys = (action) => keysOf(action).filter((k, i) => i === 0 || !ACTIONS.get(action).first.includes(k));
/** Where the browser tells what is printed on this keyboard, the list says it. */
export async function learnCaps(keyboard = /** @type {any} */ (globalThis.navigator)?.keyboard) {
  try { for (const [code, cap] of await keyboard.getLayoutMap()) if (okKey(code) && cap.trim() && cap.length <= 3) keymap.caps[code] = cap.toUpperCase(); } catch { /* the places have names as well */ }
}

