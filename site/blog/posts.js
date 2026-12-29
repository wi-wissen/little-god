// The posts of the blog, newest first. Each is a page of its own: add it here, its address in routes.js. For players: what is new for them, told without technology.
import alternatives from './alternatives.js';
import buy from './buy.js';
import compare from './compare.js';
import fatadeum from './fatadeum.js';
import genre from './genre.js';
import linux from './linux.js';
import psychology from './psychology.js';
import raising from './raising.js';
import windows from './windows.js';

/** id: of the route; date: of the first publication; kind: 'new' (something new in the game) or 'talk' */
/** top: picture in the list, the same as above the post */
/** Later than the first ones */
const DATES = { raising: '2026-12-27', psychology: '2026-12-27', fatadeum: '2026-12-27' };
export const POSTS = Object.entries({ raising, psychology, fatadeum, compare, alternatives, windows, linux, buy, genre }).map(([id, page]) => ({ id, page, date: DATES[id] ?? '2026-12-26', kind: 'talk', top: `top-${id}`, /** a picture out of the game, not a painting */ real: id in DATES }));
