// The special issue in a browser: fits every window, search, list of the chapters, tables, paper. No WebGL in here.
import { expect, test } from '@playwright/test';
import { ROUTES } from '../site/routes.js';

const IDS = Object.keys(ROUTES).filter((id) => /^(guide|walk)/.test(id)), HOUSE = { de: ['Feld', 'feld'], en: ['Field', 'field'] };

for (const lang of ['de', 'en']) test(`every chapter fits, loads all it needs and keeps its headings in order (${lang})`, async ({ page }) => {
  for (const id of IDS) {
    const bad = []; page.on('pageerror', (e) => bad.push(e.message)); page.on('response', (r) => { if (r.status() > 399) bad.push(`${r.status()} ${r.url()}`); });
    page.on('request', (r) => { if (!/^(data|blob):/.test(r.url()) && new URL(r.url()).hostname !== 'localhost') bad.push(`foreign ${r.url()}`); });
    await page.goto(`/${ROUTES[id][lang]}`); await expect(page.locator('h1')).toHaveCount(1); await expect(page.locator('.seek')).toBeAttached();
    const size = page.viewportSize(); for (const width of [size.width, 360]) { await page.setViewportSize({ width, height: size.height }); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${id} ${width}`).toBeLessThanOrEqual(0); }
    await page.setViewportSize(size); expect(bad, id).toEqual([]);
  }
});

for (const lang of ['de', 'en']) test(`the search finds a building and leads to it, the switch keeps the chapter (${lang})`, async ({ page, isMobile }) => {
  const [name, anchor] = HOUSE[lang]; await page.goto(`/${ROUTES['guide-buildings'][lang]}`);
  if (isMobile) { await expect(page.locator('.rail details')).not.toHaveAttribute('open', ''); await page.locator('.rail summary').click(); }
  await page.locator('.seek input').fill('qqqq'); await expect(page.locator('.found p')).toBeVisible();
  await page.locator('.seek input').fill(name.toLowerCase()); const hit = page.locator('.found a', { hasText: new RegExp(`^${name}`) }).first(); await hit.click(); await expect(page).toHaveURL(new RegExp(`#${anchor}$`));
  await expect(page.locator(`#${anchor}`)).toBeInViewport(); if (isMobile) await expect(page.locator('.rail details')).not.toHaveAttribute('open', '');
  await page.evaluate(() => scrollBy({ top: -120, behavior: 'instant' })); if (isMobile) await page.locator('.more summary').click(); // on the way up the head comes back
  await page.locator(isMobile ? '.more a.lang' : '.bar > a.lang').click(); await expect(page).toHaveURL(new RegExp(ROUTES['guide-buildings'][lang === 'de' ? 'en' : 'de']));
});

test('the large table sorts by numbers, both ways, and filters', async ({ page }) => {
  await page.goto(`/${ROUTES['guide-buildings'].de}`); const data = page.locator('.data').last(), first = () => data.locator('tbody tr:visible th').first().textContent(), tribute = data.getByRole('button', { name: 'Tribut' });
  await tribute.click(); expect(await first()).toContain('Vulkan'); await expect(data.locator('th[aria-sort=descending]')).toHaveCount(1); await tribute.click(); expect(await data.locator('tbody tr').last().textContent()).toContain('Vulkan');
  await data.locator('.find input').fill('mauer'); await expect(data.locator('tbody tr:visible')).toHaveCount(2); await data.locator('.find input').fill(''); await expect(data.locator('tbody tr:visible')).toHaveCount(43);
});

test('on paper there are no menus, and what was folded is open', async ({ page }) => {
  await page.goto(`/${ROUTES['guide-buildings'].de}`); await page.emulateMedia({ media: 'print' }); await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
  for (const q of ['.bar', '.foot', '.rail', '.turn']) await expect(page.locator(q).first()).toBeHidden(); expect(await page.locator('.book details:not([open])').count()).toBe(0); await expect(page.locator('h1')).toBeVisible();
  await page.evaluate(() => dispatchEvent(new Event('afterprint')));
});

test('the contents stay at hand on the way down, and the numbers are one tap from the top', async ({ page, isMobile }) => {
  await page.goto(`/${ROUTES['guide-buildings'].de}`); await page.locator('.jump a').click(); await expect(page.locator('.data.long')).toBeInViewport();
  const rail = isMobile ? page.locator('.rail summary') : page.locator('.rail .here'); await expect(rail).toBeInViewport();
  if (isMobile) { await rail.click(); await page.locator('.here a').nth(2).click(); await expect(page.locator('h2').nth(2)).toBeInViewport(); }
});
