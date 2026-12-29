// Words that lands bring along in their scripts: line(), text(), title= and say() with de= and en=. Who says a line goes into data/lines.js
// like for every line of the campaign, the words stay here, and src/i18n looks them up by the same keys (l<no>.q1.ask, quest.<land>.q1).

import { LINES } from '../data/lines.js';

const WORDS = { de: new Map(), en: new Map() };
/** Key → id of the land that brought it; id → beginning of its keys */
const OWNER = new Map(), STORIES = new Map();
const headOf = (key) => key.slice(0, key.indexOf('.') + 1);

/** @param {string} key @param {string} lang @returns {string|undefined} */
export const wordsOf = (key, lang) => WORDS[lang]?.get(key);
/** Is this a key of a land that was made out of scripts? Its author may have left it without words. */
export const isTold = (key) => { const head = headOf(key); for (const h of STORIES.values()) if (h === head) return true; return false; };
/** Does another land have a line under this key? A title only has to keep away from the numbers of the campaign. */
export function isTaken(key, id) {
  if (key.endsWith('.name')) return Object.keys(LINES).some((k) => !OWNER.has(k) && k.startsWith(headOf(key)));
  return Object.hasOwn(LINES, key) && OWNER.get(key) !== id;
}
/** Nothing of an older version of a land stays behind. @returns {() => void} takes it back, for a new version that cannot be read */
export function forgetWords(id) {
  const old = [...OWNER].filter(([, land]) => land === id).map(([key]) => ({ key, who: LINES[key], de: WORDS.de.get(key), en: WORDS.en.get(key) })), head = STORIES.get(id);
  for (const { key } of old) { delete LINES[key]; WORDS.de.delete(key); WORDS.en.delete(key); OWNER.delete(key); }
  STORIES.delete(id);
  return () => {
    if (head) STORIES.set(id, head);
    for (const { key, who, de, en } of old) { if (who !== undefined) LINES[key] = who; if (de !== undefined) { WORDS.de.set(key, de); WORDS.en.set(key, en); } OWNER.set(key, id); }
  };
}
/** @param {{ id: string, no: number|string, lines: Record<string, string>, texts: { de: Record<string, string>, en: Record<string, string> } }} land */
export function learnWords({ id, no, lines, texts }) {
  forgetWords(id);
  STORIES.set(id, `l${no}.`);
  for (const key in lines) { LINES[key] = lines[key]; OWNER.set(key, id); }
  for (const key in texts.de) {
    // The feed names a quest by its land: quest.<land>.q1
    const title = /^[^.]+\.(\w+)\.name$/.exec(key);
    for (const k of title ? [key, `quest.${id}.${title[1]}`] : [key]) { WORDS.de.set(k, texts.de[key]); WORDS.en.set(k, texts.en[key]); OWNER.set(k, id); }
  }
}
