// Controls: whoever comes here is looking for a key. The lists come first and are those of the game itself (src/ui/menu/KeyList.vue), so nothing here goes out of date.
import { KEYS, WORDS } from '../../src/ui/keys.js';
import { MIRACLE_KEYS } from '../../src/sim/data/miracles.js';
import { SIGNS } from '../../src/game/signs.js';
import text from '../text/how.js';
import { DICTS } from '../texts.js';
import { play } from './parts.js';

const MOUSE = [['left', 'grab'], ['left', 'pull'], ['right', 'turn'], ['wheel', 'zoom'], ['double', 'fly']], TOUCH = [['hold', 'grab'], ['drag', 'pull'], ['pinch', 'zoom'], ['twist', 'turn'], ['tilt', 'tilt'], ['double', 'fly']];
/** The line of a sign in a field of 100 units height, and where it begins */
const sign = ({ points, aspect }) => { const at = points.map((p) => `${(p.x * aspect * 100).toFixed(1)} ${(p.y * 100).toFixed(1)}`), [x, y] = at[0].split(' '); return `<svg viewBox="-14 -14 ${(aspect * 100 + 28).toFixed(0)} 128" aria-hidden="true"><path d="M${at.join('L')}"/><circle cx="${x}" cy="${y}" r="8"/></svg>`; };

export default {
  text,
  body(c) {
    const { t } = c, dict = DICTS[c.lang], g = (k) => { const v = dict[k]; if (!v) throw new Error(`text of the game ${k}`); return v; }, k = (s) => g(`menu.keys.${s}`);
    const list = (kind, all) => `<section id="${kind}"><h2>${t(kind)}</h2><dl>${all.map(([how, what]) => `<div><dt>${k(`${kind}.${how}`)}</dt><dd>${k(`do.${what}`)}</dd></div>`).join('')}</dl></section>`;
    return `<div class="controls"><header><h1>${t('h')}</h1><p>${t('p', { guide: c.to('guide') })}</p></header>
<div class="lists">${list('mouse', MOUSE)}${list('touch', TOUCH)}
<section id="keys"><h2>${t('board')}</h2><dl>${KEYS.map(({ caps, what }) => `<div><dt>${caps.map((s) => `<kbd>${WORDS.includes(s) ? k(`cap.${s}`) : s}</kbd>`).join('')}</dt><dd>${k(`do.${what}`)}</dd></div>`).join('')}</dl></section>
<section id="signs"><h2>${t('sign.h')}</h2><p>${t('sign.p')}</p><ul>${MIRACLE_KEYS.map((m) => `<li data-sign="${m}">${sign(SIGNS[m])}<b>${g(`miracle.${m}`)}</b></li>`).join('')}</ul></section>
<section id="needs"><h2>${t('needs.h')}</h2><p>${t('needs.p')}</p></section><section id="saves"><h2>${t('saves.h')}</h2><p>${t('saves.p')}</p></section></div>
<p class="go">${play(c)}</p></div>`;
  },
};
