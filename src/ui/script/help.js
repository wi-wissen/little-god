// Search in the short help of the commands (i18n cmd.mission.*) and in the words the blocks have for them, and what a command is put into the script with.

import { has } from '../../i18n/index.js';
import { argsOf } from '../editor/storyParts.js';
import { DEEDS, QUESTIONS } from '../../sim/scripting/ask.js';

const STORY = new Set(['quest', 'way', 'step', 'objective', 'event', 'hint', 'line', 'text', 'intro', 'outro']), LIVE = new Set(['on', 'every', 'wait', 'wait_until', 'choice', 'weather', 'time_of_day', 'creature', 'town']);
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/_/g, ' ');
export const groupOf = (n) => (STORY.has(n) ? 'story' : LIVE.has(n) ? 'live' : Object.hasOwn(DEEDS, n) || ['say', 'lose', 'set_weather', 'deed'].includes(n) ? 'then' : 'when');
const ORDER = ['story', 'when', 'then', 'live'];

/** Commands that have all the words, the best first: those that are called so, then those whose help says so @param {(key: string) => string} t */
export function found(names, search, t) {
  const words = plain(search).split(/\s+/).filter(Boolean);
  const rated = names.flatMap((n) => {
    const name = plain(n), more = [`story.if.${n}`, `story.do.${n}`, `story.kind.${n}`, ...(argsOf(n) ?? []).map((a) => `story.arg.${a.name}`)].filter(has).map((k) => t(k)), help = plain([t(`cmd.mission.${n}`), t(`cmd.mission.${n}.use`), ...more].join(' '));
    return words.every((w) => name.includes(w) || help.includes(w)) ? [{ n, rate: words.every((w) => name.startsWith(w)) ? 0 : words.every((w) => name.includes(w)) ? 1 : 2 }] : [];
  });
  return rated.sort((a, b) => (words.length ? a.rate - b.rate : 0) || ORDER.indexOf(groupOf(a.n)) - ORDER.indexOf(groupOf(b.n))).map((r) => r.n);
}
/** What the blocks do not know: these are written inside of functions or are parts of a statement */
const LIVELY = {
  way: 'way(night(), give_tribute(1000))', line: 'line("mira", "…", "…")', text: 'text("…", "…")', total: 'total("stored", "amount", res="wood") >= 400', gained: 'gained(mana()) >= 500', open_for: 'open_for("q1") >= "1m"', time: 'time() >= "5m"', zeal: 'zeal() >= 100', waiting: 'waiting() >= 1', foes: 'foes() >= 1', threshold: 'threshold("town")',
  on: '@on("impact", kind="rock")\ndef hit():\n    say("mira", "…", "…")', every: '@every("30s")\ndef look():\n    if mana() >= 500:\n        say("mira", "…", "…")', wait: 'wait("10s")', wait_until: 'wait_until(lambda: night(), "2m")', choice: 'choice(good=(lambda: night(), line("flaum", "…", "…")), evil=(lambda: mana() > 900, line("russ", "…", "…")))',
  weather: 'weather()', time_of_day: 'time_of_day()', creature: 'creature()', town: 'town("town")', ending: 'ending()', scene: 'scene("end.0")', deed: 'deed("name")',
};
export const example = (n) => LIVELY[n] ?? `${n}(${QUESTIONS[n]?.[1] || DEEDS[n]?.[1] ? '"town"' : ''})`;
/** Does it stand in lines of its own? */
export const isWhole = (n) => (STORY.has(n) && !['way', 'line', 'text'].includes(n)) || n === 'on' || n === 'every';
