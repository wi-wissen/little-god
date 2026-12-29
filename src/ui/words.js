// Lines of the campaign may name the grip and the way to move: {grab}, {move}. They speak of the input that was really used last.

import { reactive } from 'vue';
import { t, tr } from '../i18n/index.js';

/** kind: 'mouse' or 'touch' (a pen works like a mouse, see game/Input.js) */
export const device = reactive({ kind: globalThis.matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'mouse' });
export function noteInput(e) { const kind = e.pointerType === 'touch' ? 'touch' : 'mouse'; if (device.kind !== kind) device.kind = kind; }

/** Text of a line: a key or a pair { de, en }. Every line that reaches the player goes through here. */
export function spoken(text) {
  const params = { grab: t(`ui.input.grab.${device.kind}`), move: t(`ui.input.move.${device.kind}`) };
  return typeof text === 'string' ? t(text, params) : tr(text, params);
}
