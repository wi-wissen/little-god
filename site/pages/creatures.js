// Pages that fill the window (site/deck/): the five as cubs, as giants and after a wicked god, then each at what it does best, how they learn and work.
import text from '../text/creatures.js';
import { aside, page, play } from './parts.js';

const SPECIES = ['lion', 'deer', 'panda', 'penguin', 'ape'], FACES = { lion: 'happy', deer: 'calm', panda: 'happy', penguin: 'worried', ape: 'against' };

export default {
  text,
  body(c) {
    const { t } = c;
    return `<div class="deck">
${page(c, 'start', 'p-cubs', { alt: t('grow.alt'), h: t('h'), p: t('p'), first: true })}
${page(c, 'big', 'p-five', { alt: t('grow.alt'), h: t('big.h'), p: t('big.p') })}
${page(c, 'likeyou', 'p-spoiled', { alt: t('grow.alt'), h: t('soul.h'), p: t('soul.p') })}
${SPECIES.map((s) => page(c, s, `p-${s}`, { alt: t(`${s}.alt`), h: t(s), p: t(`${s}.p`), more: aside(c, 'russ', FACES[s], t(`${s}.russ`)) })).join('\n')}
${page(c, 'learn', 'p-learn', { alt: t('learn.alt'), h: t('learn.h'), p: t('learn.p'), more: `<div class="acts"><a class="second" href="${c.to('guide-creature')}">${t('learn.go')}</a></div>` })}
${page(c, 'jobs', 'p-work', { alt: t('jobs.alt'), h: t('jobs.h'), p: t('jobs.p') })}
${page(c, 'end', 'shore', { h: t('end.h'), p: t('end.p'), more: `<div class="acts">${play(c)}</div>` })}
</div>`;
  },
};
