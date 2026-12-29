// The small worlds that come with the editor, in the order of the start panel. Texts: editor.start.<id>.text, <id>.name and <id>.about in src/i18n.

import { exampleWorld } from './example.js';
import { napWorld } from './nap.js';
import { starWorld } from './star.js';

/** @type {Record<string, (o?: { name?: string, about?: string }) => { world: any, grids: any }>} */
export const EXAMPLES = { example: exampleWorld, nap: napWorld, star: starWorld };
