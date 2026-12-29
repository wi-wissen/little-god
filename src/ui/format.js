// Numbers and texts for the UI.

import { BUILDINGS } from '../sim/data/buildings.js';
import { wayOf } from './journey.js';
import { has, i18n, t, tr } from '../i18n/index.js';

const cut = (v) => (v < 100 ? v.toFixed(1).replace(/\.0$/, '') : String(Math.floor(v)));
const local = (s) => (i18n.lang === 'de' ? s.replace('.', ',') : s);
/** Short number for narrow places: 9999, 12.3k, 1.2M */
export const short = (n) => local(n < 10_000 ? String(n) : n < 1_000_000 ? `${cut(Math.floor(n / 100) / 10)}k` : `${cut(Math.floor(n / 100_000) / 10)}M`);
/** −100 … 100 with its sign */
export const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
/** Word for good or evil in percent, see GOALS.side */
export const nature = (n) => t(`ui.align.${{ g: 'good', b: 'evil', n: 'between' }[wayOf(n * 10)]}`);
export const full = (n) => n.toLocaleString(i18n.lang === 'de' ? 'de-DE' : 'en-GB');
/** What goals count in time: `time`, `since`, `open` and `idle` in ticks, `for` in whole seconds (systems/goals/look.js) */
const PER_SECOND = { time: 10, since: 10, open: 10, idle: 10, for: 1 };
const two = (n) => String(n).padStart(2, '0');
/** How far something that is counted is: "31/50", of a time "2:32 of 20 min". @param {{ is?: string, progress: number, goal: number }} p @param {boolean} [brief] short numbers, for the button */
export function countOf({ is = '', progress, goal }, brief = false) {
  const per = Object.hasOwn(PER_SECOND, is) ? PER_SECOND[is] : 0;
  if (!per) { const f = brief ? short : full; return `${f(progress)}/${f(goal)}`; }
  const s = Math.floor(progress / per), all = Math.ceil(goal / per), clock = (n) => `${Math.floor(n / 60)}:${two(n % 60)}`;
  return all < 60 ? t('goal.clock', { done: s, all: t('goal.clock.s', { n: all }) }) : t('goal.clock', { done: clock(s), all: t('goal.clock.min', { n: all % 60 ? clock(all) : all / 60 }) });
}
/** Text of a key, or of another key if there is none. */
export const textOr = (key, other, params) => t(has(key) ? key : other, params);
/** Title that is a key or a pair { de, en }. */
export const title = (v, params) => (typeof v === 'string' && has(v) ? t(v, params) : tr(v, params));
/** What a building costs, in words: "700 Holz, 20 Erz" */
export const costOf = (type) => ['wood', 'ore'].filter((r) => BUILDINGS[type]?.[r]).map((r) => `${full(BUILDINGS[type][r])} ${t(`ui.${r}`)}`).join(', ') || t('ui.free');
export const buildingName = (type) => t(`building.${type}`);
export const landName = (land) => textOr(`land.${land}`, 'ui.land');
