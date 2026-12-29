// A story that fails while it is played: the player hears it once for each mistake, the author sees line and words.
import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { I18nPlugin, has, i18n, t } from '../../src/i18n/index.js';
import { hudEvent, newHud, resetHud } from '../../src/game/hud.js';
import { stumblesOf } from '../../src/game/stumble.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import Stumble from '../../src/ui/editor/Stumble.vue';
import { play } from '../sim/scripting/helper.js';

const STORY = '@every("1s")\ndef a():\n    x = [1][3]\n@every("2s")\ndef b():\n    y = 1 // 0\n';
const engineOf = (sim) => { const engine = { sim, god: 0, hud: newHud() }; resetHud(engine); return engine; };
const run = (engine, n) => { for (let i = 0; i < n; i++) { engine.sim.step(); for (const e of engine.sim.events) hudEvent(engine, e); } };
const told = ({ hud }) => hud.messages.filter((m) => m.key === 'msg.scriptError').reduce((n, m) => n + m.count, 0);

describe('a story that stumbles', () => {
  it('is told once for each mistake, and the game goes on', () => {
    const engine = engineOf(play(STORY));
    run(engine, 15); expect(told(engine)).toBe(1);
    run(engine, 100); expect(told(engine)).toBe(2);
    expect(stumblesOf(engine.sim).map((e) => e.line)).toEqual([3, 6]);
    for (const lang of ['de', 'en']) expect(t('msg.scriptError', null, lang)).toMatch(lang === 'de' ? /weiter/ : /goes on/);
  });
  it('not again after loading, unless something new goes wrong', () => {
    const first = engineOf(play(STORY)); run(first, 15);
    const engine = engineOf(loadGame(saveGame(first.sim)));
    run(engine, 3); expect(told(engine)).toBe(0);
    run(engine, 30); expect(told(engine)).toBe(1);
  });
  it('hears nothing where nothing is wrong', () => { const engine = engineOf(play('event("a", set_flag("x"))')); run(engine, 30); expect([told(engine), stumblesOf(engine.sim)]).toEqual([0, []]); });
  it('the author sees kind, line and words in both languages', async () => {
    const engine = engineOf(play(STORY)), was = i18n.lang; run(engine, 30);
    for (const [lang, words] of [['de', 'Zur Zeile 6'], ['en', 'Go to line 6']]) {
      i18n.lang = lang;
      const missing = [], app = createSSRApp({ render: () => h(Stumble, { errors: stumblesOf(engine.sim) }) }).use(I18nPlugin), { $t } = app.config.globalProperties;
      app.config.globalProperties.$t = (k, p) => { if (!has(k)) missing.push(k); return $t(k, p); };
      const html = await renderToString(app);
      expect(missing).toEqual([]);
      expect(html).toContain(words); expect(html).toMatch(/ZeroDivisionError/); expect(html).not.toMatch(/err\.script|\{\w+\}/);
    }
    i18n.lang = was;
  });
});
