// A land of the walkthrough as a page: puts the content of beach.js and the others into the pieces of the special issue (site/guide/parts.js).
// Pictures (heft-<land>-<name>, opening: -opening-good and -evil, map: heft-map-<land>) show up as soon as public/site/pictures.json knows them.

import { readFileSync } from 'node:fs';
import { PICTURES, chapter, glance, h2, h3, map, mistake, num, photo, sides, spoiler, steps, table, tip } from '../guide/parts.js';
import { fill } from './facts.js';
import { mark } from './where.js';

const MAPS = JSON.parse(readFileSync(new URL('./maps.json', import.meta.url), 'utf8'));
const WORDS = {
  de: {
    before: 'Diese Seite verrät alle Aufträge dieses Landes. Wie es ausgeht, steht zugeklappt ganz unten.', map: 'Die Karte', quests: 'Die Nebenaufträge', questsLead: 'Bei manchen hast du die Wahl, bei anderen gibt es nur eine Art, sie zu Ende zu bringen. Du kannst auch jeden liegen lassen, das nimmt dir niemand übel.',
    when: 'Der Auftrag kommt', reward: 'Lohn', good: 'So geht es gut', evil: 'So geht es böse', what: 'Wofür', tribute: 'Tribut', sum: 'Zusammen', tips: 'Tipps', mistakes: 'Häufige Fehler', wrong: 'Wenn es schiefgeht', missed: 'Was man leicht verpasst', trifles: 'Kleinigkeiten am Wegrand', triflesLead: 'Auf jeder Insel verstecken sich zwei Kleinigkeiten. Niemand kündigt sie an, und wer sie selbst finden will, liest hier nicht weiter. Beide Wege zählen.', trifleGood: 'Lieb', trifleEvil: 'Gemein', on: 'Karte',
  },
  en: {
    before: 'This page gives away every quest of this land. How it ends stays folded up at the very bottom.', map: 'The map', quests: 'The side quests', questsLead: 'Some leave you a choice, others can only be finished one way. You may also leave any of them alone, and nobody will hold it against you.',
    when: 'The quest comes', reward: 'Reward', good: 'The good way', evil: 'The evil way', what: 'What for', tribute: 'Tribute', sum: 'In all', tips: 'Advice', mistakes: 'Common mistakes', wrong: 'If things go wrong', missed: 'Easily missed', trifles: 'Little things by the wayside', triflesLead: 'Two little things are hidden on every island. Nobody announces them, and if you want to find them yourself, stop reading here. Both ways count.', trifleGood: 'Kind', trifleEvil: 'Mean', on: 'Map',
  },
};

const dot = (s) => (/[?.]$/.test(s) ? s : `${s}.`);
/** Named, so that the printed issue leaves them out: paper cannot be folded, and nobody should come across them by turning a page */
const trifles = (html) => html.replace('class="spoiler"', 'class="spoiler trifles"');
/** What a land pays, with the sum of the side quests on one way through it, for {q1} … {quests}
 *  @param {Record<string, number>} pays @param {Record<string, 'good'|'evil'>} [only] quests with a single solution, by the side they belong to @param {'good'|'evil'} [way] */
export const payments = (pays, only = {}, way = 'good') => ({ ...pays, quests: Object.entries(pays).reduce((n, [k, v]) => n + (k[0] === 'q' && (only[k] ?? way) === way ? v : 0), 0) });

/** @param {any} data beach.js and the others @returns {{ text: any, body: (c: any) => string }} a page (site/shell.js) */
export function land({ land: id, text: texts, points, pays, only }) {
  const paid = payments(pays, only);
  const has = (name) => name in PICTURES, own = (name) => `heft-${id}-${name}`;
  const head = (t, lang) => ({ title: t.head, description: t.description, h: t.title, intro: fill(t.lead, lang, paid), alt: t.opening[0], caption: t.opening[1] });
  return {
    text: Object.fromEntries(Object.entries(texts).map(([lang, t]) => [lang, head(t, lang)])),
    body(c) {
      const t = texts[c.lang], w = WORDS[c.lang], $ = (s) => fill(s, c.lang, paid).replaceAll('{name}', c.name), spots = MAPS[id], mapped = !!spots && has(`heft-map-${id}-good`);
      const shot = (name) => (name && has(own(name)) && t.pics[name] ? photo(c, own(name), $(t.pics[name][0]), $(t.pics[name][1])) : '');
      const on = (at) => (mapped && at ? ` <span class="on">${w.on} ${at.join(', ')}</span>` : '');
      const todo = (part, first = '') => h2(part.h, $(part.lead)) + first + steps(part.steps.map((s) => [dot(s.h), `${$(s.p)}${on(s.at)} <span class="why">${$(s.why)}</span>${shot(s.pic)}`]));
      const pairs = (list) => `<ul>${list.map(([h, p]) => `<li><b>${h}.</b> ${$(p)}</li>`).join('')}</ul>`;
      // Both pictures or none, so that the two sides stay equal
      const twin = (name) => !!t.pics[`${name}-evil`] && has(own(name)) && has(own(`${name}-evil`)), both = (name, side = '') => (twin(name) ? { pic: own(name + side), alt: $(t.pics[name + side][0]) } : {});
      // names: what the two solutions are called where neither of them is good or evil; many a quest has one solution only
      const solutions = (q) => (q.good && q.evil ? sides(c, { h: q.names?.[0] ?? w.good, p: $(q.good), ...both(q.pic) }, { h: q.names?.[1] ?? w.evil, p: $(q.evil), ...both(q.pic, '-evil') }) : `<p><b>${q.good ? q.names?.[0] ?? w.good : q.names?.[1] ?? w.evil}:</b> ${$(q.good ?? q.evil)}</p>`);
      const quest = (q) => `${h3(q.h, `quest-${q.id}`)}<p>${$(q.ask)}${on(q.at)} ${w.when} ${q.when}.</p>${solutions(q)}<p><b>${w.reward}:</b> ${$(q.reward)}</p>${twin(q.pic) ? '' : shot(q.pic)}`;
      const rows = t.tribute.rows, all = rows.reduce((n, r) => n + r[1], 0), cell = (n) => ({ v: n, s: num(c, n).replace('-', '−') });
      const marks = mapped ? points.map((p) => ({ ...mark(spots, p.pin ?? [p.x, p.z]), ...(Array.isArray(p.pin) ? { to: mark(spots, [p.x, p.z]) } : {}), h: t.map[p.id], p: $(t.spots[p.id] ?? ''), side: p.side })) : [];
      const more = (x) => `${h2(x.h, $(x.lead))}${x.rows ? table(c, x.h, x.head.map((h, i) => (i ? { h, num: true } : h)), x.rows.map((r) => r.map((v) => (typeof v === 'number' ? cell(v) : $(v))))) : ''}${x.steps ? steps(x.steps.map((s) => [dot(s.h), `${$(s.p)}${on(s.at)}`])) : ''}<p>${$(x.p)}</p>${shot(x.pic)}`;
      return chapter(c, [
        `<p>${w.before}</p>`,
        glance(c, t.glance.map(([n, what]) => [$(n), $(what)])),
        `<p>${$(t.about)}</p>`,
        mapped ? h2(w.map) + map(c, `heft-map-${id}-good`, t.mapAlt, marks) : '',
        todo(t.start), ...(t.extra ?? []).map(more), todo(t.good), todo(t.evil, has(own('opening-evil')) && t.pics.evil ? photo(c, own('opening-evil'), $(t.pics.evil[0]), $(t.pics.evil[1])) : ''),
        h2(w.quests, w.questsLead), ...t.quests.map(quest),
        h2(t.tribute.h, $(t.tribute.p)), table(c, t.tribute.h, [w.what, { h: w.tribute, num: true }], [...rows.map(([h, n]) => [h, cell(n)]), [w.sum, cell(all)]]), tip(c, $(t.tribute.but)),
        h2(w.tips), `<ul>${t.tips.map((s) => `<li>${$(s)}</li>`).join('')}</ul>`, mistake(c, pairs(t.mistakes)),
        h2(w.wrong), pairs(t.wrong), h2(w.missed), pairs(t.missed), shot('peak'), t.trifles ? trifles(spoiler(c, w.trifles, `<p>${w.triflesLead}</p>${t.trifles.map((x) => `<p><b>${x.h}.</b> ${$(x.p)}</p><p><b>${w.trifleGood}:</b> ${$(x.good)} <b>${w.trifleEvil}:</b> ${$(x.evil)}</p>`).join('')}`)) : '', spoiler(c, t.end.h, $(t.end.p)),
      ].join('\n'), { top: has(`${own('opening')}-good`) ? own('opening') : 'heft-town', alt: c.t('alt'), caption: c.t('caption') });
    },
  };
}
