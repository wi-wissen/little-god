// Light or dark side of the interface: as the browser wants it, always one of them, or as the day of the game. One set of colours with two values (styles/main.css) hangs on
// <html data-side>. Good and evil are told by the land, the coin and the lion, never by this.

import { reactive } from 'vue';
import { BRAND } from '../brand.js';
import { NIGHT } from '../game/timeWord.js';

export const SIDES = ['auto', 'light', 'dark', 'day'];
/** A new time of day has to last before the side follows: whoever turns the clock quickly sees no flicker (ms) */
export const SETTLE_MS = 900;
/** Time of the fade (ms), styles/main.css .turning */
const FADE_MS = 700;
const KEY = `${BRAND.storage}.side`;

/** @param {string} choice of the player @param {{ browser: boolean, night: boolean|null }} s browser: it asks for dark; night: null without a game, there the browser decides */
export const sideFor = (choice, { browser, night }) => ((choice === 'auto' || (choice === 'day' && night === null) ? browser : choice === 'day' ? night : choice === 'dark') ? 'dark' : 'light');

const stored = () => { try { const v = globalThis.localStorage?.getItem(KEY); return SIDES.includes(v) ? v : 'auto'; } catch { return 'auto'; } };
const wish = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
/** now: the side in use */
export const side = reactive({ choice: stored(), browser: wish?.matches ?? false, night: /** @type {boolean|null} */ (null), now: /** @type {'light'|'dark'} */ ('light') });
let fading = 0, settling = 0, coming = /** @type {boolean|null} */ (null);

function show(fade = true) {
  side.now = sideFor(side.choice, side);
  const root = globalThis.document?.documentElement;
  if (!root?.dataset || root.dataset.side === side.now) return;
  if (fade && root.dataset.side) { root.classList.add('turning'); clearTimeout(fading); fading = setTimeout(() => root.classList.remove('turning'), FADE_MS); }
  root.dataset.side = side.now;
}
export function setSide(choice) { side.choice = choice; try { globalThis.localStorage?.setItem(KEY, choice); } catch { /* private mode */ } show(); }
export function browserWants(dark) { side.browser = dark; show(); }
/** The clock of the game: share of the day 0 … 1, null when there is no game (any more) */
export function clock(phase) {
  const night = phase === null ? null : phase >= NIGHT;
  if (night === coming) return;
  coming = night;
  clearTimeout(settling);
  const take = () => { side.night = coming; show(); };
  if (night === null || side.night === null) take(); else settling = setTimeout(take, SETTLE_MS);
}
wish?.addEventListener?.('change', (e) => browserWants(e.matches));
show(false);
