// The journey as a sea chart: the eight lands of the campaign, taken from above in the game, on one dotted course.

import { DICTS } from '../texts.js';
import { esc, pic } from '../html.js';

export const LANDS = ['beach', 'cove', 'fjell', 'highfjell', 'blossom', 'lake', 'black', 'lindra'];
/** Places of the islands in share of the chart; upright for phones, lying for wide screens. The course follows from them. */
const WIDE = [[9, 74], [23, 40], [36, 72], [48, 34], [61, 70], [73, 32], [84, 72], [93, 30]], TALL = [[26, 7], [72, 17], [28, 30], [70, 42], [28, 54], [72, 66], [30, 79], [68, 92]];
const course = (at) => at.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = at[i - 1]; return `C${a + (x - a) * 0.5} ${b} ${x - (x - a) * 0.5} ${y} ${x} ${y}`; }).join('');
export const landName = (id, lang) => DICTS[lang][`land.${id}`];
/** The boat of the family, on its way */
const SHIP = `<svg class="ship" viewBox="0 0 90 84" aria-hidden="true"><path d="M44 6C58 14 72 32 74 54H46Z" fill="#fbf9f3"/><path d="M62 24C69 33 73 43 74 54H64Z" fill="#c9d5de"/><path d="M40 14C30 26 20 40 17 54H40Z" fill="#eeb34a"/><path d="M43 4V62" stroke="#22262c" stroke-width="3.5" stroke-linecap="round"/><path d="M8 59C28 64 62 64 84 57C79 71 70 78 58 78H32C20 78 12 71 8 59Z" fill="#22262c"/><path d="M8 59C28 64 62 64 84 57L82 62C62 69 28 69 10 64Z" fill="#fbf9f3"/><path d="M2 80q8-7 16 0t16 0 16 0 16 0 16 0" fill="none" stroke="#fdf8ec" stroke-opacity=".7" stroke-width="2.5" stroke-linecap="round"/></svg>`;
export function chart(c) {
  const line = (at, cls) => `<svg class="course ${cls}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${course(at)}" vector-effect="non-scaling-stroke"/></svg>`;
  return `<div class="chart">${line(WIDE, 'lying')}${line(TALL, 'upright')}${SHIP}<ol>${LANDS.map((id, i) => `<li style="--x:${WIDE[i][0]}%;--y:${WIDE[i][1]}%;--tx:${TALL[i][0]}%;--ty:${TALL[i][1]}%">${pic(c.root, `land-${id}`, { alt: esc(c.t('map.alt', { land: landName(id, c.lang) })), sizes: '(max-width: 860px) 106px, 260px' })}<b>${landName(id, c.lang)}</b></li>`).join('')}</ol></div>`;
}
