// The website in a browser: languages, the scenes and the creature of the home page, what each of the other pages can do.
import { expect, test } from '@playwright/test';
import { ROUTES } from '../site/routes.js';

const IDS = ['home', 'creatures', 'world', 'how', 'blog', 'compare', 'extras', 'press'];
/** Loads a page and fails with whatever goes wrong in it, foreign addresses included */
async function open(page, path) {
  const bad = []; page.on('pageerror', (e) => bad.push(e.message)); page.on('response', (r) => { if (r.status() > 399) bad.push(`${r.status()} ${r.url()}`); });
  page.on('request', (r) => { if (!/^(data|blob):/.test(r.url()) && new URL(r.url()).hostname !== 'localhost') bad.push(`foreign ${r.url()}`); }); await page.goto(path); return bad;
}

/** On a phone the languages are in the menu */
async function switchTo(page, lang) { const link = page.locator(`a[data-lang=${lang}]:visible`); if (!await link.count()) await page.locator('.more summary').click(); await link.click(); }

test('every page in both languages fits its window and asks nobody else', async ({ page }) => {
  for (const id of IDS) for (const lang of ['en', 'de']) {
    const bad = await open(page, `/${ROUTES[id][lang]}`); await expect(page.locator('h1')).toHaveCount(1); expect(await page.evaluate(() => document.documentElement.lang)).toBe(lang);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${id} ${lang}`).toBeLessThanOrEqual(0); expect(bad).toEqual([]);
  }
});

test('a window on 32 inches is not a longer way than one on 24, and the words keep their width', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'a phone has no such window');
  for (const id of ['home', 'creatures', 'world', 'how', 'blog', 'extras', 'press', 'guide-buildings', 'walk-beach']) {
    const high = []; for (const size of [{ width: 1920, height: 950 }, { width: 2560, height: 1300 }]) { await page.setViewportSize(size); await page.goto(`/${ROUTES[id].de}`); high.push(await page.evaluate(() => document.documentElement.scrollHeight)); }
    expect(high[1] / high[0], id).toBeLessThan(1.05); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), id).toBeLessThanOrEqual(0);
    expect(await page.locator('.foot').evaluate((e) => e.clientWidth - 2 * parseFloat(getComputedStyle(e).paddingLeft)), id).toBeLessThanOrEqual(1745);
  }
});

test('the head stays in sight all the way down, on every page', async ({ page }) => {
  for (const id of ['home', 'creatures', 'world', 'guide']) {
    await page.goto(`/${ROUTES[id].en}`); await page.evaluate(() => document.fonts.ready);
    for (const share of [0.2, 0.5, 0.8, 0.98]) {
      await page.evaluate((k) => scrollTo({ top: k * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' }), share);
      await expect.poll(() => page.evaluate(() => { const shown = [...document.querySelectorAll('.bar > *')].filter((e) => e.checkVisibility()); return shown.length > 1 && shown.every((e) => { const r = e.getBoundingClientRect(); return getComputedStyle(e).opacity === '1' && r.top >= 0 && r.bottom < 100 && e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }); }), `${id} ${share}`).toBe(true);
    }
  }
});
test('a window never rests on two halves of pictures: wherever one stops, one scene fills it', async ({ page }) => {
  test.setTimeout(180_000);
  for (const [id, first, last] of [['home', '#hero', '#voices'], ['creatures', '.grow', '#wolf']]) {
    await page.goto(`/${ROUTES[id].en}`); const spots = await page.evaluate(([a, b]) => { const from = document.querySelector(a).getBoundingClientRect().top + scrollY, r = document.querySelector(b).getBoundingClientRect(), to = r.bottom + scrollY - innerHeight; return Array.from({ length: 23 }, (_, i) => from + ((to - from) * i) / 22); }, [first, last]);
    // nothing of a covered picture looks out below the last one, on a very high window neither
    for (const height of [2100, 1300, page.viewportSize().height]) { await page.setViewportSize({ width: page.viewportSize().width, height }); expect(await page.evaluate((b) => { const end = document.querySelector(b).getBoundingClientRect().bottom; return Math.max(...[...document.querySelectorAll('.slide > .stay')].map((e) => e.getBoundingClientRect().bottom - end)); }, last), `${id} ${height}`).toBeLessThan(1); }
    // there and back again
    for (const top of [...spots, ...spots.toReversed().filter((_, i) => i % 4 === 1)]) {
      await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), top);
      await expect.poll(() => page.evaluate(() => { const at = (y) => { const e = document.elementsFromPoint(innerWidth / 2, y).find((n) => !n.closest('.bar')); /* the head lies over every scene */ return e?.closest('.view') ?? e?.closest('.pin'); }, a = at(4), b = at(innerHeight - 4); return !!a && a === b && Math.abs(a.getBoundingClientRect().top) < 1.5; }), { message: `${id} at ${Math.round(top)}` }).toBe(true);
    }
  }
});

test('on the voyage no window rests between two lands', async ({ page }) => {
  await page.goto(`/${ROUTES.world.en}`);
  for (const k of [0.2, 0.27, 0.41, 0.55, 0.68, 0.83]) { await page.evaluate((s) => { const r = document.querySelector('.sail').getBoundingClientRect(); scrollTo({ top: r.top + scrollY + (r.height - innerHeight) * s, behavior: 'instant' }); }, k); await expect.poll(() => page.locator('.sail li.near').evaluateAll((l) => l.filter((e) => Math.abs(parseFloat(e.style.getPropertyValue('--x'))) < 90).length), { message: `at ${k}` }).toBe(1); }
});

test('while the game is fetched an island rises out of the sea', async ({ page }) => {
  await page.route(/\/assets\/.*\.js/, () => { /* never comes */ }); await page.goto(`/${ROUTES.play.en}`, { waitUntil: 'commit' }); await expect(page.locator('.boot .rise .isle')).toBeVisible();
  expect(await page.evaluate(() => document.getAnimations().length)).toBeGreaterThan(5); await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test.describe('a German browser', () => {
  test.use({ locale: 'de-DE' });
  test('is taken to the German page once and may go back', async ({ page }) => {
    await page.goto('/?a=1'); await expect(page).toHaveURL(/\/de\/\?a=1$/);
    await switchTo(page, 'en'); await expect(page).toHaveURL(/:\d+\/\?a=1$/); await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.goto('/'); await expect(page.locator('html')).toHaveAttribute('lang', 'en'); // chosen, so it stays
  });
  test('stays on the same page when switching', async ({ page }) => { await page.goto(`/${ROUTES.world.de}`); await switchTo(page, 'en'); await expect(page).toHaveURL(new RegExp(`/${ROUTES.world.en}$`)); });
});

const go = (page, q, way = 0) => page.evaluate(([sel, k]) => { const r = document.querySelector(sel).getBoundingClientRect(); scrollTo({ top: r.top + scrollY + (r.height - innerHeight) * k, behavior: 'instant' }); }, [q, way]);
test('the five cubs grow and take after their god while one scrolls', async ({ page }) => {
  await page.goto(`/${ROUTES.creatures.en}`); const now = page.locator('.grow .say > .on'); await expect(now).toContainText('coming with you?'); await go(page, '.grow', 0.4); await expect(now).toContainText('They start small.'); await go(page, '.grow', 0.95); await expect(now).toContainText('Like god, like creature.'); await go(page, '.grow', 0); await expect(now).toContainText('coming with you?');
});
test('the voyage passes all eight lands, and every one can be reached with a link', async ({ page }) => {
  await page.goto(`/${ROUTES.world.en}`); const now = page.locator('.sail.moves.off li.on'); await go(page, '.sail', 0.12); await expect(now).toHaveAttribute('id', 'beach'); await go(page, '.sail', 1); await expect(now).toHaveAttribute('id', 'lindra');
  await page.locator('.sail nav a').nth(4).focus(); await page.keyboard.press('Enter'); await expect(now).toHaveAttribute('id', 'blossom'); await expect(page.locator('.sail nav a').nth(4)).toHaveAttribute('aria-current', 'true'); await expect(page.locator('#blossom p')).toBeVisible();
});
test('the sky understands a sign, drawn by hand or by a button, and says when it does not', async ({ page }) => {
  await page.goto(`/${ROUTES.how.en}`); await go(page, '.sky', 0); await expect(page.locator('.sky [data-sign=water]')).toHaveAttribute('aria-pressed', 'false');
  const b = await page.locator('.sky canvas').boundingBox(), x = b.x + b.width / 2 - 100, y = b.y + b.height * 0.3, draw = async (points) => { await page.mouse.move(x + points[0][0], y + points[0][1]); await page.mouse.down(); for (const [a, c] of points.slice(1)) await page.mouse.move(x + a, y + c, { steps: 12 }); await page.mouse.up(); };
  await draw([[0, 160], [0, 0], [170, 0], [170, 160]]); await expect(page.locator('.echo')).toHaveText(/^Lightning/); await expect(page.locator('.sky .views .lightning')).toHaveClass(/on/);
  await draw([[0, 0], [200, 60]]); await expect(page.locator('.echo')).toHaveText(/^Try again/); await page.locator('.sky [data-sign=water]').press('Enter'); await expect(page.locator('.echo')).toHaveText(/^Rain/, { timeout: 20_000 }); await expect(page.locator('.sky .views .water')).toHaveClass(/on/);
});
test('the case can be turned with the mouse and with the keyboard', async ({ page }) => {
  await page.goto(`/${ROUTES.extras.en}`); const turn = () => page.locator('.case').evaluate((e) => Number(e.style.getPropertyValue('--turn'))), range = page.getByRole('slider', { name: 'Turn the case' }); await range.focus(); const at = await turn(); await page.keyboard.press('ArrowRight'); expect(await turn()).toBeGreaterThan(at);
  const b = await page.locator('.case').boundingBox(), was = await turn(); await page.mouse.move(b.x + b.width / 2, b.y + 60); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2 - 120, b.y + 60, { steps: 6 }); await page.mouse.up(); expect(await turn()).toBeLessThan(was - 20);
});

for (const lang of ['en', 'de']) test(`the game starts one folder deeper, in the language of its address (${lang})`, async ({ page }) => {
  const bad = await open(page, `/${ROUTES.play[lang]}`); await expect(page.locator('html')).toHaveAttribute('lang', lang); await expect(page.locator('.boot')).toHaveCount(0, { timeout: 60_000 }); expect(bad).toEqual([]);
});

const to = (page, id, way) => page.evaluate(([i, k]) => { const e = document.getElementById(i), r = e.getBoundingClientRect(); scrollTo({ top: r.top + scrollY + (r.height - innerHeight) * k, behavior: 'instant' }); }, [id, way]);
test('scrolling goes through all the deeds of a god, and the night ends in the morning', async ({ page }) => {
  await page.goto('/'); await expect(page.locator('#do .view.on')).toHaveText(/Pick them up/); await to(page, 'do', 0.5); await expect(page.locator('#do .view.on')).toHaveText(/Push the sun|Build them/); await to(page, 'do', 1); await expect(page.locator('#do .view.on')).toHaveText(/Wake a volcano/);
  await to(page, 'fade', 0.75); await expect(page.locator('#fade .end')).toBeHidden(); await to(page, 'fade', 1); await expect(page.locator('#fade .end a')).toBeVisible();
});
test('the creature changes by itself with the scrolling, there and back, and then the visitor takes over', async ({ page }) => {
  test.setTimeout(400_000); await page.goto('/'); await to(page, 'soul', 0); await page.waitForFunction(() => window.creature, null, { timeout: 180_000 }); const now = () => page.evaluate(() => ({ height: window.creature.height, soul: window.creature.now.soul })), small = (await now()).height;
  await to(page, 'soul', 0.62); await expect.poll(async () => (await now()).height, { timeout: 90_000 }).toBeGreaterThan(small * 3); await expect.poll(async () => (await now()).soul, { timeout: 90_000 }).toBeLessThan(0.1); await expect(page.locator('#soul')).toHaveClass(/storm/); await expect(page.locator('.deeds')).toBeHidden(); await expect(page.locator('.soul-live canvas')).toHaveCount(1);
  await to(page, 'soul', 0); await expect.poll(async () => (await now()).height, { timeout: 90_000 }).toBeLessThan(small * 1.3); await to(page, 'soul', 1); await expect.poll(async () => (await now()).soul, { timeout: 90_000 }).toBeGreaterThan(0.9);
  const before = await page.evaluate(() => window.creature.soul); await page.getByRole('button', { name: 'Throw a farmer' }).click(); expect(await page.evaluate(() => window.creature.soul)).toBeLessThan(before); await expect(page.locator('.whisper')).toContainText('Fluff');
  await page.getByRole('button', { name: 'Heal the sick' }).click(); expect(await page.evaluate(() => window.creature.soul)).toBeGreaterThan(0.5); await expect(page.locator('.whisper')).toContainText('Soot');
});
test.describe('without WebGL', () => { test('the creature changes all the same, picture by picture', async ({ page }) => {
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...a) { return /webgl/.test(kind) ? null : get.call(this, kind, ...a); }; });
  await page.goto('/'); await to(page, 'soul', 0); await expect(page.locator('.soul-stage')).toHaveClass(/reels/, { timeout: 60_000 }); await to(page, 'soul', 0.62); await expect(page.locator('#soul')).toHaveClass(/storm/, { timeout: 30_000 }); await to(page, 'soul', 1); await expect(page.locator('#soul')).not.toHaveClass(/storm/, { timeout: 30_000 });
}); });
test('the faces of the two change with every line', async ({ page }) => {
  await page.goto('/'); const duo = page.locator('.duo'), faces = []; for (const k of [0, 0.3, 0.55, 1]) { await to(page, 'voices', k); await page.waitForTimeout(300); faces.push(await duo.evaluate((e) => `${e.dataset.now} ${e.dataset.f} ${e.dataset.r}`)); } expect(new Set(faces).size).toBe(4);
});

for (const colorScheme of ['light', 'dark']) test.describe(`a browser set to ${colorScheme}`, () => {
  test.use({ colorScheme }); test('colours the pages; what belongs together is equally wide', async ({ page }) => {
    const ground = (q) => page.locator(q).first().evaluate((e) => getComputedStyle(e).backgroundColor), wide = (q) => page.locator(q).evaluateAll((l) => [...new Set(l.map((e) => Math.round(e.getBoundingClientRect().width)))]);
    for (const id of ['home', 'blog', 'press']) { await page.goto(`/${ROUTES[id].en}`); for (const q of ['html', '.foot']) expect(await ground(q), q).toBe(colorScheme === 'light' ? 'rgb(251, 249, 243)' : 'rgb(20, 22, 27)'); }
    await page.goto(`/${ROUTES.world.en}`); expect(await wide('.acts a')).toHaveLength(1);
  });
});
test.describe('without script', () => { test.use({ javaScriptEnabled: false }); test('the whole story can be read', async ({ page }) => { await page.goto('/'); for (const words of ['You are a god now.', 'Wake a volcano.', 'This is your creature.', 'We’ll see.', 'Hromm', 'The seat is still free.']) await expect(page.getByText(words)).toBeVisible(); });
  test('so can the other pages', async ({ page }) => { for (const [id, words] of [['creatures', ['Who’s coming with you?', 'They start small.', 'Like god, like creature.', 'Mostly.']], ['world', ['late for dinner', 'The welcome is not.']], ['how', ['Draw a miracle.', 'Pick something up.']], ['extras', ['Leaflet']]]) { await page.goto(`/${ROUTES[id].en}`); for (const w of words) await expect(page.getByText(w).first(), `${id}: ${w}`).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), id).toBeLessThanOrEqual(0); } }); });
test.describe('with calm motion', () => { test.use({ contextOptions: { reducedMotion: 'reduce' } }); test('nothing moves by itself', async ({ page }) => { await page.goto('/'); await page.waitForTimeout(700); expect(await page.evaluate(() => document.getAnimations().length)).toBe(0); await expect(page.getByText('Wake a volcano.')).toBeVisible();
  for (const id of ['creatures', 'world', 'extras']) { await page.goto(`/${ROUTES[id].en}`); await page.waitForTimeout(400); expect(await page.evaluate(() => document.getAnimations().length), id).toBe(0); } }); });
