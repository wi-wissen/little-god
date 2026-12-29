// Pictures of whole pages of the special issue, to look at and for the notes: node scripts/site/book-look.mjs <out folder> [build folder] [pages, by commas] [languages] [forms: desk,phone] [colours: light,dark]
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
import { chromium } from '@playwright/test';
import { ROUTES } from '../../site/routes.js';

const [out, outDir = 'dist', pages = 'guide-buildings', langs = 'de,en', forms = 'desk,phone', colours = 'light,dark'] = process.argv.slice(2), FORMS = { desk: { width: 1440, height: 900 }, phone: { width: 390, height: 844 }, narrow: { width: 360, height: 740 }, tablet: { width: 820, height: 1180 } };
mkdirSync(out, { recursive: true });
const server = await preview({ build: { outDir }, preview: { port: Number(process.env.E2E_PORT) || 4188 }, logLevel: 'silent' }), base = server.resolvedUrls.local[0], browser = await chromium.launch();
for (const id of pages.split(',')) for (const lang of langs.split(',')) for (const form of forms.split(',')) for (const colorScheme of colours.split(',')) {
  const page = await browser.newPage({ viewport: FORMS[form], colorScheme, deviceScaleFactor: form === 'desk' || form === 'tablet' ? 1 : 2, reducedMotion: 'reduce' }), bad = [];
  page.on('pageerror', (e) => bad.push(e.message)); page.on('response', (r) => { if (r.status() > 399) bad.push(`${r.status()} ${r.url()}`); });
  await page.goto(base + ROUTES[id][lang]);
  await page.evaluate(async () => { for (const i of document.images) i.loading = 'eager'; await Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode().catch(() => {}))]); });
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name = `${id}-${lang}-${form}-${colorScheme}`;
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true }); console.log(name, await page.evaluate(() => document.documentElement.scrollHeight), 'px', wide > 0 ? `TOO WIDE by ${wide}` : '', bad.join(' '));
  await page.close();
}
await browser.close(); await server.close(); process.exit(0);
