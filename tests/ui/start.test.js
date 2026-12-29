// The start screen: order of the entries, the key visual with all its files and weights, one line everywhere, contrast on the boards.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { I18nPlugin, setLang } from '../../src/i18n/index.js';
import { PATH, wave } from '../../src/key/line.js';
import { markup, WIDTHS } from '../../src/key/scene.js';
import { CREATURE } from '../../src/sim/data/creature.js';
import StartMenu from '../../src/ui/menu/StartMenu.vue';

const at = (p) => new URL(`../../${p}`, import.meta.url), text = (p) => readFileSync(at(p), 'utf8'), kB = (p) => statSync(at(`public/${p}`)).size / 1000;
const menu = (props = {}) => { setLang('de'); return renderToString(createSSRApp({ render: () => h(StartMenu, props) }).use(I18nPlugin)); };
/** Entries in the order of keyboard and screen reader */
const entries = (html) => [...html.matchAll(/<button[^>]*data-test="([^"]+)"/g)].map((m) => m[1]);
const save = { slot: 'auto', land: 'cove', tick: 4800 * 6 + 5, people: 30, at: 1, broken: false };

it('without a game "Play" is the main entry and nothing is shown that cannot be used', async () => {
  const html = await menu({ store: {} });
  expect(entries(html)).toEqual(['play', 'free-play', 'load', 'settings', 'about']);
  expect(html).toMatch(/class="key-main" data-test="play"/);
  expect(html).not.toContain('disabled');
});
it('with a game "Continue" comes first, only others who wait come before it, and says where it goes on; a broken one does not count', async () => {
  const html = await menu({ saves: [save], store: {}, journey: { beach: { way: 'g' } }, together: true, rejoin: true });
  expect(entries(html)).toEqual(['rejoin', 'continue', 'play', 'free-play', 'together', 'journey-open', 'load', 'enter-code-open', 'settings', 'about']);
  expect(html).toMatch(/data-test="continue">Fortsetzen<small>[^<]+, Tag 7<\/small>/);
  expect(html.match(/class="key-main"/g)).toHaveLength(1);
  expect(html).toMatch(/data-test="play">Neues Spiel</); // "Play" beside "Continue" would say the same twice
  expect(entries(await menu({ saves: [{ ...save, broken: true }], store: {} }))).not.toContain('continue');
});
it('while loading only the picture and the word stay', async () => { const html = await menu({ loading: true }); expect(entries(html)).toEqual([]); expect(html).toContain('role="status"'); });

it('every picture is there; one device loads less than 900 kB, a phone less than 350 kB at first', () => {
  const html = markup({ base: '' }), files = [...html.matchAll(/brand\/key\/[a-z0-9-]+\.(?:avif|webp)/g)].map((m) => m[0]);
  for (const f of files) expect(existsSync(at(`public/${f}`)), f).toBe(true);
  for (const [form, most] of [['wide', 900], ['tall', 350]]) for (const w of WIDTHS[form]) expect(kB(`brand/key/good-${form}-${w}.avif`) + kB(`brand/key/evil-${form}-${w}.avif`) + kB(`brand/key/map-${form}.webp`), `${form} ${w}`).toBeLessThan(most);
  expect(html.length).toBeLessThan(6000);
  for (const s of CREATURE.species) for (const side of ['good', 'evil']) for (const type of ['avif', 'webp']) expect(existsSync(at(`public/brand/beasts/${s}-${side}.${type}`)), s).toBe(true);
});
it('one line for picture, fallback and website: it begins and ends in its middle', () => {
  const css = text('src/key/scene.css'); expect(css.split(PATH.slice(0, -1)).length).toBeGreaterThan(2);
  const w = wave(97); expect(w[0]).toBeCloseTo(0); expect(w[96]).toBeCloseTo(0); expect(w.every((x) => Math.abs(x) < 0.05)).toBe(true); expect(w.some((x) => x > 0.02) && w.some((x) => x < -0.01)).toBe(true);
});
it('buttons of the start screen are clear bodies of one colour, no imitated material, and easy to read', () => {
  const css = text('src/key/buttons.css'), all = css + text('src/styles/title.css') + text('src/ui/net/net.css') + text('site/site.css');
  expect(all).not.toMatch(/board\.webp|cloth\.webp|main\.webp/);
  const light = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const value = (block, name) => block.match(new RegExp(`--${name}: (#[0-9a-f]{6})`))[1], main = text('src/styles/main.css'), dark = main.slice(main.indexOf("[data-side='dark']"));
  const [, face, ink] = css.match(/\.key-main \{ background: (#[0-9a-f]{6}); color: (#[0-9a-f]{6})/), [, word, plate] = css.match(/color: var\(--text, (#[0-9a-f]{6})\); background: var\(--stone, (#[0-9a-f]{6})\)/);
  expect([plate, word, face]).toEqual([value(main, 'stone'), value(main, 'text'), value(main, 'gold')]); // the website has the same without the styles of the game
  const pairs = [[face, ink], [plate, word], [value(dark, 'stone'), value(dark, 'text')]];
  for (const [a, b] of pairs) { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); expect((x + 0.05) / (y + 0.05)).toBeGreaterThan(7); }
});
