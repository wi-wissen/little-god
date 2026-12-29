// Settings of camera and keys, names on the orders of a platoon, and nothing that only red or green tells.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { resetKeys, setKey, tryKey } from '../../src/game/keymap.js';
import { steering } from '../../src/game/steering.js';
import { DICTS, I18nPlugin, i18n } from '../../src/i18n/index.js';
import Troops from '../../src/ui/hud/Troops.vue';
import KeyList from '../../src/ui/menu/KeyList.vue';
import { KEYS } from '../../src/ui/keys.js';
import { setBack, setPace, settings } from '../../src/ui/settings.js';

const before = i18n.lang;
async function render(comp, props, patch, lang) {
  i18n.lang = lang;
  const app = createSSRApp({ render: () => h({ ...comp, data() { return { ...comp.data.call(this), ...patch }; } }, props) }).use(I18nPlugin), { $t } = app.config.globalProperties;
  app.config.warnHandler = (m) => { throw new Error(m); };
  app.config.globalProperties.$t = (k, p) => { expect([k, k in DICTS.en]).toEqual([k, true]); return $t(k, p); };
  const html = await renderToString(app);
  expect(html).not.toMatch(/undefined|NaN|\[object|\{[a-z]+\}/);
  return html;
}
const css = (f) => readFileSync(new URL(`../../src/styles/${f}.css`, import.meta.url), 'utf8');
afterEach(() => { i18n.lang = before; resetKeys(); vi.unstubAllGlobals(); });

describe('camera', () => {
  it('is kept per browser, stays within its limits and reaches the camera at once', () => {
    const kept = {}; vi.stubGlobal('localStorage', { setItem: (k, v) => { kept[k] = v; }, getItem: () => null });
    setPace('move', '150'); setPace('zoom', 9999); setPace('turn', 1); setBack('backTilt', true);
    expect(settings.camera).toMatchObject({ move: 150, zoom: 200, turn: 40, backTilt: true });
    expect(steering).toMatchObject({ move: 1.5, zoom: 2, turn: 0.4, backTilt: true, backMove: false });
    expect(Object.entries(kept).map(([k, v]) => `${k.split('.').slice(1).join('.')}=${v}`)).toEqual(['camera.move=150', 'camera.zoom=200', 'camera.turn=40', 'camera.backTilt=1']);
    for (const k of ['move', 'zoom', 'turn']) setPace(k, 100);
    setBack('backTilt', false);
    expect(steering).toMatchObject({ move: 1, turn: 1, zoom: 1, backTilt: false });
  });
});

describe('list of the keys', () => {
  it('shows the keys of the player; Enter and Escape are no buttons; a conflict names the owner and offers the swap', async () => {
    for (const lang of ['de', 'en']) {
      let html = await render(KeyList, {}, {}, lang);
      for (const r of KEYS) for (const a of Object.keys(r.keys)) expect(html.includes(`data-test="key-${a}"`), a).toBe(!r.fixed);
      setKey('build', tryKey('build', { code: 'KeyO', key: 'o' }));
      html = await render(KeyList, {}, {}, lang);
      expect(html).toMatch(/data-test="key-build"[^>]*>O</);
      expect(html).toMatch(/data-test="keys-reset"[^>]*aria-disabled="false"|aria-disabled="false"[^>]*data-test="keys-reset"/);
      html = await render(KeyList, {}, { waits: 'sign', found: tryKey('sign', { code: 'KeyO', key: 'o' }) }, lang);
      expect(html).toContain(DICTS[lang]['menu.keys.taken'].replace('{key}', 'O').replace('{name}', DICTS[lang]['menu.keys.act.build']));
      expect(html).toContain('data-test="key-swap"'); expect(html).toContain('data-test="key-keep"');
      resetKeys();
    }
  });
});

describe('orders of a platoon', () => {
  it('every button carries its word', async () => {
    const q = { id: 1, arm: 'sword', men: 9, level: 2, state: 'none', mood: 80, link: 0, no: 1 }, base = { engine: {}, hud: { selected: 1, order: null, troops: [q, { ...q, id: 2, no: 2 }] } };
    for (const lang of ['de', 'en']) for (const [props, names] of [[base, ['go', 'link', 'merge', 'disband']], [{ ...base, hud: { ...base.hud, troops: [{ ...q, link: 2 }, base.hud.troops[1]] } }, ['go', 'unlink', 'merge', 'disband']]]) {
      const html = await render(Troops, props, {}, lang);
      for (const n of names) expect(html.match(new RegExp(`data-test="troop-${n}"[^]*?</button>`))[0]).toContain(`<span>${DICTS[lang][`ui.troop.${n}`]}</span>`);
    }
  });
});

it('no state is told by red or green alone: bars that run short are striped, flight is dashed, too dear is underlined', () => {
  expect(css('main')).toMatch(/\.bar\.low i, \.bar i\.bad, \.scale i\.bad, \.needs \.low \.pillar i\) \{ background-image: repeating-linear-gradient/);
  expect(css('hud')).toMatch(/\.troop\.flee::after \{[^}]*dashed/);
  for (const [file, rule] of [['hud', '.cost .lacking'], ['menu', '.wares .poor .num']]) expect(css(file).slice(css(file).indexOf(rule)).split('}')[0]).toContain('underline');
  for (const rule of ['.chip.bad::after', '.town-signs i {']) expect(css('hud')).toContain(rule);
});
