// Lines of the campaign may name the grip and the way to move: {grab}, {move}, and in whole sentences how the view is led: {pull}, {turn}, {zoom}.
// They speak of the input that was really used last, and of the keys as the player has set them.

import { reactive } from 'vue';
import { capOf, keysOf } from '../game/keymap.js';
import { t, tr } from '../i18n/index.js';
import { WORDS } from './keys.js';

/** kind: 'mouse' or 'touch' (a pen works like a mouse, see game/Input.js) */
export const device = reactive({ kind: globalThis.matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'mouse' });
export function noteInput(e) { const kind = e.pointerType === 'touch' ? 'touch' : 'mouse'; if (device.kind !== kind) device.kind = kind; }

/** What is printed on the main key of an action; a word (space) by its name */
const cap = (action) => { const [k] = keysOf(action), c = k ? capOf(k) : ''; return WORDS.includes(c) ? t(`menu.keys.cap.${c}`) : c || '?'; };
/** Text of a line: a key or a pair { de, en }. Every line that reaches the player goes through here. */
export function spoken(text) {
  const { kind } = device, how = (name, ...actions) => t(`ui.input.${name}.${kind}`, Object.fromEntries(actions.map((a) => [a, cap(a)])));
  const params = { pull: how('pull', 'forward', 'left', 'back', 'right'), turn: how('turn', 'turnLeft', 'turnRight'), zoom: how('zoom', 'closer'), grab: t(`ui.input.grab.${device.kind}`), move: t(`ui.input.move.${device.kind}`) };
  return typeof text === 'string' ? t(text, params) : tr(text, params);
}
