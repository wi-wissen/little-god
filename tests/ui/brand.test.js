// Logo, icons and the page around the game: files are there, plain drawings only, the name comes from src/brand.js alone.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { BRAND, PAGE } from '../../src/brand.js';
import { I18nPlugin } from '../../src/i18n/index.js';
import StartMenu from '../../src/ui/menu/StartMenu.vue';
import { brand, manifest } from '../../scripts/brand.js';
import { play } from '../../site/shell.js';

const at = (p) => new URL(`../../${p}`, import.meta.url), text = (p) => readFileSync(at(p), 'utf8');
const menu = () => renderToString(createSSRApp({ render: () => h(StartMenu) }).use(I18nPlugin));

it('drawings of the logo need no font, picture or filter and stay small', () => {
  const files = readdirSync(at('public/brand/')).filter((f) => f.endsWith('.svg'));
  expect(files.sort()).toEqual(['favicon.svg', 'lion-evil.svg', 'lion-good.svg', 'lion.svg', 'logo-light.svg', 'logo-mono.svg', 'logo.svg']);
  for (const f of files) { const s = text(`public/brand/${f}`); expect(s, f).not.toMatch(/<(filter|text|image|style|script)\b|https?:\/\/(?!www\.w3\.org\/2000\/svg)|NaN|undefined/); expect(s.length, f).toBeLessThan(70_000); }
});
it('manifest and page: every picture exists with the size it names', () => {
  const m = manifest();
  expect(m.name).toBe(BRAND.name);
  for (const { src, sizes } of m.icons) { const b = readFileSync(at(`public/${src}`)); expect(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, src).toBe(sizes); }
  const html = brand().transformIndexHtml(play(text('site/play.html'), 'de'));
  expect(html).toContain(`<title>${BRAND.name}</title>`);
  expect(html).not.toMatch(/%[A-Z]+%/);
  for (const c of Object.values(PAGE)) expect(html).toContain(c);
  const used = [...html.matchAll(/"\/(brand\/[^"]+)"/g)].map((m) => m[1]); expect(used).toHaveLength(3); /* the icons; what moves meanwhile is drawn in the page itself */ expect(html).toContain('class="rise"');
  for (const p of used) expect(existsSync(at(`public/${p}`)), p).toBe(true);
});
it('the start menu shows the logo, and the written name as soon as the game is called otherwise', async () => {
  const drawn = await menu();
  expect(drawn).toMatch(/<h1[^>]*><img[^>]*brand\/logo\.svg[^>]*><span class="sr">Little God<\/span><\/h1>/);
  vi.spyOn(BRAND, 'name', 'get').mockReturnValue('Kleiner Gott');
  const written = await menu();
  vi.restoreAllMocks();
  expect(written).toContain('Kleiner Gott');
  expect(written).not.toContain('logo.svg');
  expect(written).not.toContain('class="sr">Kleiner');
});
