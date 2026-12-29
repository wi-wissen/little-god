// What a hand is for: four deeds in four pictures, then the sky as a sheet of paper: signs of the miracles, recognised by the same code as in the game (site/sky.js).
import { KEYS, WORDS } from '../../src/ui/keys.js';
import { MIRACLE_KEYS } from '../../src/sim/data/miracles.js';
import { SIGNS } from '../../src/game/signs.js';
import text from '../text/how.js';
import { DICTS } from '../texts.js';
import { esc } from '../html.js';
import { play, scene } from './parts.js';

/** The list of the game itself (src/ui/menu/KeyList.vue), so that nothing here goes out of date */
const MOUSE = [['left', 'grab'], ['left', 'pull'], ['right', 'turn'], ['wheel', 'zoom'], ['double', 'fly']], TOUCH = [['hold', 'grab'], ['drag', 'pull'], ['pinch', 'zoom'], ['twist', 'turn'], ['tilt', 'tilt'], ['double', 'fly']];
/** The line of a sign in a field of 100 units height, and where it begins */
const sign = ({ points, aspect }) => { const at = points.map((p) => `${(p.x * aspect * 100).toFixed(1)} ${(p.y * 100).toFixed(1)}`), [x, y] = at[0].split(' '); return `<svg viewBox="-14 -14 ${(aspect * 100 + 28).toFixed(0)} 128" aria-hidden="true"><path pathLength="1" d="M${at.join('L')}"/><circle cx="${x}" cy="${y}" r="8"/></svg>`; };

export default {
  text,
  body(c) {
    const { t } = c, dict = DICTS[c.lang], g = (k) => { const v = dict[k]; if (!v) throw new Error(`text of the game ${k}`); return v; }, k = (s) => g(`menu.keys.${s}`), list = (kind, all) => `<div><h3>${t(kind)}</h3><dl>${all.map(([how, what]) => `<div><dt>${k(`${kind}.${how}`)}</dt><dd>${k(`do.${what}`)}</dd></div>`).join('')}</dl></div>`;
    return `<header class="title"><h1>${t('h')}</h1><p>${t('p')}</p><p class="acts"><a class="plate" href="${c.to('guide')}">${t('book')}</a></p></header>
<ol class="deeds">${['lift', 'give', 'eat', 'pray'].map((s, i) => `<li class="${s}"><div class="shot">${scene(c, `how-${s}`, { alt: t(`${i + 1}.alt`), eager: !i })}</div><div class="say"><h2>${t(`${i + 1}.h`)}</h2><p>${t(`${i + 1}.p`)}</p></div></li>`).join('')}</ol>
<section class="sky" id="sky"><div class="say"><h2>${t('sign.h')}</h2><p>${t('sign.p')}</p></div><div class="field"><div class="views">${scene(c, 'sign-none', { alt: t('sign.alt') })}${MIRACLE_KEYS.map((m) => scene(c, `sign-${m}`, { late: true, cls: m })).join('')}</div>
<canvas aria-label="${esc(t('sign.pad'))}" role="img"></canvas><p class="echo" role="status" data-no="${esc(t('sign.no'))}"></p>
<div class="signs">${MIRACLE_KEYS.map((m) => `<button type="button" data-sign="${m}" data-says="${esc(t(`sign.${m}`))}">${sign(SIGNS[m])}<b>${g(`miracle.${m}`)}</b></button>`).join('')}</div></div></section>
<p class="under">${t('sign.air')}</p>
<section class="ways2"><h2>${t('win.h')}</h2><div><div><h3>${t('win.fair.h')}</h3><p>${t('win.fair.p')}</p></div><div><h3>${t('win.force.h')}</h3><p>${t('win.force.p')}</p></div></div><p class="both">${t('win.both')}</p></section>
<section class="keys" id="keys"><h2>${t('keys.h')}</h2><div class="cols">${list('mouse', MOUSE)}${list('touch', TOUCH)}<details class="board" open><summary><h3>${t('board')}</h3></summary><dl>${KEYS.map(({ caps, what }) => `<div><dt>${caps.map((s) => `<kbd>${WORDS.includes(s) ? k(`cap.${s}`) : s}</kbd>`).join('')}</dt><dd>${k(`do.${what}`)}</dd></div>`).join('')}</dl></details></div></section>
<section class="faq"><h2>${t('faq.h')}</h2><div>${[1, 2, 3, 4, 5].map((n) => `<details${n === 1 ? ' open' : ''}><summary>${t(`faq.${n}.q`)}</summary><p>${t(`faq.${n}.a`)}</p></details>`).join('')}</div></section>
<section class="last"><h2>${t('book.h')}</h2><p>${t('book.p')}</p><p class="acts"><a class="plate" href="${c.to('guide')}">${t('book')}</a></p>${play(c)}</section>`;
  },
};
