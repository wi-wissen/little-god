// Colours of the signs: the good side warm (bronze, gold), the evil side a cold wet moor (moss, peat, pale candle light), no neon.
// Every colour comes with a form or a glyph, so that nobody has to tell colours apart.

import * as T from 'three';

const c = (good, evil) => ({ good: new T.Color(good), evil: new T.Color(evil) });
export const SIGN = {
  /** Fine, short of something, enemy, friend; stone of the discs and lines on them */
  well: c('#e8b55c', '#93a07c'), low: c('#e07a3c', '#b56a48'), foe: c('#c4452f', '#8a4539'), friend: c('#cfc3a4', '#a9a793'),
  stone: c('#3a2f27', '#262a26'), line: c('#fff3da', '#d9dccb'),
};
/** @param {{ good: T.Color, evil: T.Color }} tone @param {number} evil 0 … 1 */
export const mix = (tone, evil, out = new T.Color()) => out.copy(tone.good).lerp(tone.evil, evil);

/** Playing together: colour of each seat (god.colour, 0 … 5). Apart from each other by lightness as well, for those who see colours differently */
export { BANNERS as SEATS } from '../../net/banners.js';

/** Colour of each role of the creature: its sign in the interface and its blanket. dash: pieces of the ring that belong together, gap: how many of them are pale */
export const ROLES = {
  free: { tone: c('#f0d9a0', '#b9b493'), dash: 4, gap: 2 }, gather: { tone: c('#86c05a', '#7f9a66'), dash: 8, gap: 2 },
  build: { tone: c('#5fa9d6', '#7d98a6'), dash: 16, gap: 3 }, entertain: { tone: c('#c994dc', '#a28fae'), dash: 2, gap: 1 },
  fight: { tone: c('#e0633a', '#b45a48'), dash: 96, gap: 0 },
};
/** For style sheets. */
export const roleColour = (role, evil = 0) => `#${mix((ROLES[role] ?? ROLES.free).tone, evil).getHexString()}`;
