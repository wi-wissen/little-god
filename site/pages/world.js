// The world: what there is to see, not what happens when. No land has its name here and no story is told; that is for playing (the walkthrough may tell it).
import { PEOPLES } from '../../src/sim/data/peoples.js';
import text from '../text/world.js';
import { pic } from '../html.js';
import { page, play, screen } from './parts.js';

const SIGHTS = { snow: 'p-fjell', blossom: 'p-blossom', city: 'p-city', wonder: 'p-lake', giants: 'p-highfjell' };

export default {
  text,
  body(c) {
    const { t, root } = c;
    return `<div class="deck">
${page(c, 'sail', 'shore', { h: t('h'), p: t('p'), first: true })}
${Object.entries(SIGHTS).map(([id, name]) => page(c, id, name, { alt: t(`${id}.alt`), h: t(`${id}.h`), p: t(`${id}.p`) })).join('\n')}
<section class="page folk" id="folk"><div class="say"><h2>${t('folk.h')}</h2><ul>${PEOPLES.map((f) => `<li>${pic(root, `folk-${f}`, { alt: t('folk.alt', { who: t(f) }), sizes: '(max-width: 860px) 28vw, 20vw' })}<h3>${t(f)}</h3><p>${t(`${f}.p`)}</p></li>`).join('')}</ul></div></section>
<section class="page build" id="build"><div class="say"><div><h2>${t('build.h')}</h2><p>${t('build.p')}</p><div class="acts">${play(c)}<a class="second" href="${c.to('play')}?editor=1">${t('build.go')}</a></div></div>${screen(c, 'editor', t('build.alt'))}</div></section>
</div>`;
  },
};
