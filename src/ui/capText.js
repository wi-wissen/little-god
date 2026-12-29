// What is printed on the key of an action as it is set now, in the language of the player.

import { capOf, shownKeys } from '../game/keymap.js';
import { t } from '../i18n/index.js';
import { WORDS } from './keys.js';

export const capName = (key) => { const c = capOf(key); return WORDS.includes(c) ? t(`menu.keys.cap.${c}`) : c; };
/** @param {string} action */
export const capText = (action) => shownKeys(action).map(capName)[0] ?? t('menu.keys.none');
