// Texts that stand in a script reach the player, and no key ever does.
import { afterEach, describe, expect, it } from 'vitest';
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { questList } from '../../src/game/hud.js';
import { I18nPlugin, has, i18n, scriptReport, t } from '../../src/i18n/index.js';
import { LINES } from '../../src/sim/data/lines.js';
import { buildLand } from '../../src/sim/scripting/land.js';
import { reportOf } from '../../src/sim/scripting/report.js';
import { questsOf } from '../../src/sim/systems/goals.js';
import { linesOf } from '../../src/sim/systems/goals/talk.js';
import { spoken } from '../../src/ui/words.js';
import Dialogue from '../../src/ui/hud/Dialogue.vue';
import Feed from '../../src/ui/hud/Feed.vue';
import Quests from '../../src/ui/hud/Quests.vue';
import { WORLD, land, mistake, play } from '../sim/scripting/helper.js';

const KEY = /\b(l\w+|quest|ui|who|town|goal|msg)\.\w+/;
/** What stands there, without tags; the quest book is open */
const shown = async (c, props) => (await renderToString(createSSRApp({ ...c, data: () => ({ ...c.data?.(), open: true, all: true }) }, props).use(I18nPlugin))).replace(/<!--.*?-->/gs, '').replace(/<[^>]*>/g, ' ');
const feedOf = (sim, seen) => shown(Feed, { messages: seen.filter((e) => e.type === 'questNew').map((e, id) => ({ id, key: 'msg.questNew', params: { quest: `quest.${sim.land}.${e.id}` }, count: 1 })) });
afterEach(() => { i18n.lang = 'en'; });
const run = (sim, n) => { const seen = []; for (let i = 0; i < n; i++) { sim.step(); seen.push(...sim.events); } return seen; };

const FULL = `
intro(line("mira", de="Willkommen", en="Welcome"), line("flaum", de="Schau", en="Look"))
objective("goal", flag("end"), win(), title=text(de="Das Fest", en="The feast"))
quest("q1", when=after(0), title=text(de="Der Brunnen", en="The well"), ask=line("mira", de="Hilfst du?", en="Will you help?"),
  good=way(flag("a"), advice=line("flaum", de="Sei lieb", en="Be kind")), evil=way(flag("b"), advice=line("russ", de="Nimm alles", en="Take it all")))
step("t1", flag("c"), title=text(de="Los", en="Go"), line=line("flaum", de="Komm", en="Come"))
event("e", after(0), say("strange_man", de="Hu", en="Boo"))`;
const BARE = 'objective("goal", flag("end"))\nquest("q1", when=after(0), good=way(flag("a")), evil=way(flag("b")))\nstep("t1", flag("c"))';

describe('texts of a script', () => {
  it('stand in the quest book, the feed and what is said, in both languages', async () => {
    const sim = play(FULL), seen = run(sim, 20), quests = questList(questsOf(sim), sim);
    for (const [lang, titles, lines, ways] of [['de', ['Das Fest', 'Der Brunnen', 'Los'], ['Willkommen', 'Schau', 'Hilfst du?', 'Komm', 'Hu'], ['Sei lieb', 'Nimm alles']], ['en', ['The feast', 'The well', 'Go'], ['Welcome', 'Look', 'Will you help?', 'Come', 'Boo'], ['Be kind', 'Take it all']]]) {
      i18n.lang = lang;
      const book = await shown(Quests, { quests }), feed = await feedOf(sim, seen);
      for (const text of [...titles, ...ways]) expect(book).toContain(text);
      expect(book).not.toMatch(KEY);
      const said = seen.filter((e) => e.type === 'say').map((e) => spoken(e.line));
      for (const text of lines) expect(said).toContain(text);
      for (const text of titles) expect(feed).toContain(text);
    }
    expect(await shown(Dialogue, { line: { id: 1, who: 'strange_man', text: seen.find((e) => e.who === 'strange_man').line, more: false } })).toMatch(/Strange man.*Boo/s);
  });
  it('that are missing leave a word or nothing, never a key', async () => {
    const sim = play(BARE), seen = run(sim, 20), quests = questList(questsOf(sim), sim);
    expect(quests.map((q) => q.id)).toEqual(['goal', 'q1', 't1']);
    for (const lang of ['de', 'en']) {
      i18n.lang = lang;
      expect(await shown(Quests, { quests })).not.toMatch(KEY);
      expect(await feedOf(sim, seen)).not.toMatch(KEY);
      for (const q of quests) { expect(t(q.title)).not.toMatch(KEY); expect(t(q.title)).not.toBe(''); expect(spoken(q.text)).not.toMatch(KEY); for (const w of q.ways) expect(spoken(w.text)).not.toMatch(KEY); }
    }
  });
  it('do not cover those of the campaign, and a new version forgets the old one', () => {
    const own = (mission, no = 'edit') => buildLand({ id: 'edited', world: WORLD.replace('no="test"', `no="${no}"`), mission });
    own('intro(line("mira", de="a", en="a"), line("mira", de="b", en="b"), line("mira", de="c", en="c"))\nstep("t1", flag("c"), title=text(de="Alt", en="Old"))');
    expect([linesOf('ledit.in'), t('ledit.t1.name', null, 'de')]).toEqual([['ledit.in1', 'ledit.in2', 'ledit.in3'], 'Alt']);
    // A version with a mistake changes nothing
    mistake(() => own('intro(line("mira", de="x", en="x"))\nnonsense()'));
    expect([linesOf('ledit.in').length, t('ledit.in1', null, 'de')]).toEqual([3, 'a']);
    own('intro(line("russ", de="d", en="d"))');
    expect([linesOf('ledit.in'), LINES['ledit.in1'], t('ledit.in1', null, 'de'), has('ledit.t1.name')]).toEqual([['ledit.in1'], 'russ', 'd', false]);
    for (const code of ['step("t1", flag("c"), title=text(de="Meins", en="Mine"))', 'intro(line("mira", de="a", en="a"))']) expect(mistake(() => own(code, 1)).params.what).toBe('lineTaken');
    expect(t('l1.goal.name', null, 'de')).toBe('Ein voller Tisch oder ein voller Speicher');
  });
});

describe('what a script reports', () => {
  it('mistakes and prints in order, as sentences in both languages; reading changes nothing', () => {
    const sim = play('@on("start")\ndef a():\n    print("one", 2)\n    wait(1)\n    print("three")\n    x = 1 / 0'), seen = run(sim, 20), hash = sim.hash();
    const report = reportOf(sim), [de, en] = ['de', 'en'].map((lang) => scriptReport(report, lang));
    expect(en.map((l) => [l.kind, l.text.trim()]).slice(0, 2)).toEqual([['print', 'one 2'], ['print', 'three']]);
    expect(en[2]).toMatchObject({ kind: 'error', line: 6 });
    expect(en[2].title).toMatch(/line 6/); expect(de[2].title).toMatch(/Zeile 6/);
    expect(de[2].text).not.toBe(en[2].text);
    expect([de[2].text, en[2].text].join()).not.toMatch(/err\.script/);
    expect(seen.find((e) => e.type === 'scriptError').error.line).toBe(6);
    expect(sim.hash()).toBe(hash);
    expect(reportOf(play('event("x", after(1))'))).toEqual([]);
  });
  it('a land that could not be read says where', () => {
    let e = null;
    try { land('quest("q1")'); } catch (error) { e = error; }
    const [line] = scriptReport([{ tick: 0, error: e }], 'de');
    expect(line.title).toMatch(/mission\.py.*Zeile 1/);
    expect(line.text).not.toMatch(/err\.script/);
  });
});
