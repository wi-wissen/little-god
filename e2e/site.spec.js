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

test('a window on 32 inches is not a longer way than one on 24: everything grows with it', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'a phone has no such window');
  for (const id of ['home', 'creatures', 'world', 'how', 'blog', 'extras', 'press', 'guide-buildings', 'walk-beach']) {
    const ways = []; for (const size of [{ width: 1920, height: 950 }, { width: 2560, height: 1300 }]) { await page.setViewportSize(size); await page.goto(`/${ROUTES[id].de}`); ways.push(await page.evaluate(() => document.documentElement.scrollHeight / innerHeight)); }
    expect(ways[1] / ways[0], id).toBeLessThan(1.05); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), id).toBeLessThanOrEqual(0);
    // outside the decks what stands in columns keeps its width, counted in the size of the type
    if (!await page.locator('.deck').count()) expect(await page.locator('.foot').evaluate((e) => (e.clientWidth - 2 * parseFloat(getComputedStyle(e).paddingLeft)) / parseFloat(getComputedStyle(document.documentElement).fontSize)), id).toBeLessThanOrEqual(110);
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
for (const reducedMotion of ['no-preference', 'reduce']) test.describe(`pages that fill the window, motion: ${reducedMotion}`, () => {
  test.use({ contextOptions: { reducedMotion } }); const DECKS = ['home', 'creatures', 'world'];
  /** Which page fills the window, or nothing while two of them share it. The last one has the foot below it */
  const whole = (page) => page.evaluate(() => { let at = [4, innerHeight / 2, innerHeight - 4].map((y) => document.elementsFromPoint(innerWidth / 3, y).find((n) => !n.closest('.bar'))?.closest('.page, .foot')); if (at[2]?.matches('.foot') && at[0]?.matches('.page:last-child')) at[2] = at[0]; at = at.map((n) => n?.id); return at[0] && at.every((id) => id === at[0]) && Math.abs(document.getElementById(at[0]).getBoundingClientRect().top) < 1.5 ? at[0] : null; });
  for (const id of DECKS) test(`one turn of the wheel is one page, there and back: ${id}`, async ({ page }, info) => {
    test.skip(info.project.name === 'mobile', 'fingers have the snapping of the browser');
    await page.route(/\/soul-[^/]*\.js$/, (r) => r.abort()); // the pictures take its place: drawn in software the creature holds up a window of this size for half a minute
    for (const size of [{ width: 2560, height: 1300 }, { width: 1280, height: 720 }]) {
      await page.setViewportSize(size); await page.goto(`/${ROUTES[id].en}`); const ids = await page.locator('.page').evaluateAll((l) => l.map((e) => e.id)); expect(ids.length).toBeGreaterThanOrEqual(5); await page.mouse.move(400, 400); await expect.poll(() => whole(page)).toBe(ids[0]); if (id === 'home') await expect(page.locator('#soul')).toHaveClass(/long/, { timeout: 60_000 });
      const through = async (dir, v) => { for (let i = 0; i < 4; i++) { await expect(page.locator('#soul h2')).toBeInViewport(); await page.waitForTimeout(700); await page.mouse.wheel(0, 100 * dir); } await expect(page.locator('#soul input')).toHaveValue(v); await page.waitForTimeout(700); }; // from good to evil or back, only then comes the next page
      for (const next of ids.slice(1)) { if (next === 'wide') await through(1, '0'); await page.waitForTimeout(250); await page.mouse.wheel(0, 100); await expect.poll(() => whole(page), { message: `${id} ${size.width} down to ${next}` }).toBe(next); }
      for (const next of ids.toReversed().slice(1, id === 'home' ? 6 : 4)) { if (next === 'five') await through(-1, '100'); await page.waitForTimeout(250); await page.mouse.wheel(0, -100); if (next === 'soul') { await expect(page.locator('#soul input')).toHaveValue('0'); await expect(page.locator('#soul h2')).toBeInViewport(); continue; } await expect.poll(() => whole(page), { message: `${id} ${size.width} up to ${next}` }).toBe(next); }
    }
  });
  test('keys turn the pages, and wherever one lets go of the scroll bar, one page fills the window', async ({ page }, info) => {
    test.skip(info.project.name === 'mobile', 'no keys, no scroll bar'); await page.goto('/'); await page.keyboard.press('PageDown'); await expect.poll(() => whole(page)).toBe('advice'); await page.waitForTimeout(700); await page.keyboard.press('ArrowUp'); await expect.poll(() => whole(page)).toBe('hero');
    for (const k of [1.4, 3.7, 5.4]) { await page.evaluate((n) => scrollTo({ top: n * innerHeight, behavior: 'instant' }), k); await expect.poll(() => whole(page), { message: `at ${k}` }).toBe(['advice', 'city', 'five'][[1.4, 3.7, 5.4].indexOf(k)]); }
  });
  test('fingers rest on whole pages as well', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'needs a touch screen');
    for (const id of DECKS) { await page.goto(`/${ROUTES[id].en}`); const ids = await page.locator('.page').evaluateAll((l) => l.map((e) => e.id)); for (const k of [1.3, 2.8]) { await page.evaluate((n) => scrollTo({ top: n * innerHeight, behavior: 'instant' }), k); await expect.poll(() => whole(page), { message: `${id} at ${k}` }).toBe(ids[Math.round(k)]); } }
  });
  test('names on a page change its picture and its words', async ({ page }) => {
    await page.goto('/'); await to(page, 'five', 0); const five = page.locator('#five'); await five.getByRole('button', { name: 'red deer' }).click(); await expect(five.locator('.told > .on')).toContainText('The red deer'); await expect(five.locator('.shot.on')).toHaveCount(1); await expect(five.locator('.shot.on img')).toBeVisible(); await expect(five.locator('.shot').first()).toBeHidden();
  });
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

test('every page of a deck can be reached with a link', async ({ page }) => {
  for (const [id, last] of [['world', 'giants'], ['creatures', 'ape']]) { await page.goto(`/${ROUTES[id].en}#${last}`); await expect(page.locator(`#${last} h2`)).toBeInViewport(); }
});
test('the controls stand there at once, and the old address leads to them', async ({ page }) => {
  await page.goto('/anleitung/'); await expect(page).toHaveURL(/\/steuerung\/$/); await expect(page.locator('#mouse dt').first()).toBeInViewport(); await expect(page.locator('#keys kbd').first()).toBeAttached();
});
test('text and picture of a chapter stand in the middle of the window', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'there they fill it');
  for (const width of [1280, 1920, 2560]) { await page.setViewportSize({ width, height: 900 }); await page.goto(`/${ROUTES['walk-beach'].de}`); for (const q of ['.heading h1', '.flow > p', '.flow > h2', '.map']) expect(await page.locator(q).first().evaluate((e) => { const r = e.getBoundingClientRect(); return Math.abs((r.left + r.right) / 2 - document.documentElement.clientWidth / 2); }), `${q} at ${width}`).toBeLessThan(3); }
});
test('the case can be turned with the mouse and with the keyboard', async ({ page }) => {
  await page.goto(`/${ROUTES.extras.en}`); const turn = () => page.locator('.case').evaluate((e) => Number(e.style.getPropertyValue('--turn'))), range = page.getByRole('slider', { name: 'Turn the case' }); await range.focus(); const at = await turn(); await page.keyboard.press('ArrowRight'); expect(await turn()).toBeGreaterThan(at);
  const b = await page.locator('.case').boundingBox(), was = await turn(); await page.mouse.move(b.x + b.width / 2, b.y + 60); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2 - 120, b.y + 60, { steps: 6 }); await page.mouse.up(); expect(await turn()).toBeLessThan(was - 20);
});

for (const lang of ['en', 'de']) test(`the game starts one folder deeper, in the language of its address (${lang})`, async ({ page }) => {
  const bad = await open(page, `/${ROUTES.play[lang]}`); await expect(page.locator('html')).toHaveAttribute('lang', lang); await expect(page.locator('.boot')).toHaveCount(0, { timeout: 60_000 }); expect(bad).toEqual([]);
});

const to = (page, id, way) => page.evaluate(([i, k]) => { const e = document.getElementById(i), r = e.getBoundingClientRect(); scrollTo({ top: r.top + scrollY + (r.height - innerHeight) * k, behavior: 'instant' }); }, [id, way]);
for (const reducedMotion of ['no-preference', 'reduce']) test.describe(`the creature, motion: ${reducedMotion}`, () => { test.use({ contextOptions: { reducedMotion } });
  test('turns evil on the way down and good on the way up, and the slider moves along', async ({ page }) => {
    await page.route(/\/soul-[^/]*\.js$/, (r) => r.abort()); /* pictures: the model is too slow in software */ await page.goto('/'); await to(page, 'soul', 0); await expect(page.locator('#soul')).toHaveClass(/long/, { timeout: 60_000 });
    const soul = () => page.evaluate(() => window.creature.soul), slider = page.getByRole('slider', { name: /Nature/ }); await page.waitForTimeout(1500); expect(await slider.inputValue()).toBe('100'); // nothing moves by itself
    for (const [k, v] of [[0.5, 0.5], [1, 0], [0.25, 0.75], [0, 1]]) { await to(page, 'soul', k); await expect.poll(async () => Math.abs(await soul() - v), { message: `at ${k}` }).toBeLessThan(0.06); expect(Math.abs(await slider.inputValue() / 100 - v)).toBeLessThan(0.03); await expect(page.locator('#soul h2')).toBeInViewport(); }
    await slider.fill('30'); await expect.poll(async () => Math.abs(await soul() - 0.3)).toBeLessThan(0.04); await page.waitForTimeout(700); expect(await slider.inputValue()).toBe('30');
  });
});
test('the living creature follows the slider', async ({ page }) => {
  test.setTimeout(200_000); await page.goto('/'); await to(page, 'soul', 0); await expect(page.locator('.soul-stage')).toHaveClass(/lives/, { timeout: 120_000 }); await page.getByRole('slider', { name: /Nature/ }).fill('0'); await expect.poll(() => page.evaluate(() => window.creature.soul), { timeout: 60_000 }).toBeLessThan(0.2);
});

for (const colorScheme of ['light', 'dark']) test.describe(`a browser set to ${colorScheme}`, () => {
  test.use({ colorScheme }); test('colours the pages; what belongs together is equally wide', async ({ page }) => {
    const ground = (q) => page.locator(q).first().evaluate((e) => getComputedStyle(e).backgroundColor), wide = (q) => page.locator(q).evaluateAll((l) => [...new Set(l.map((e) => Math.round(e.getBoundingClientRect().width)))]);
    for (const id of ['extras', 'blog', 'press']) { await page.goto(`/${ROUTES[id].en}`); for (const q of ['html', '.foot']) expect(await ground(q), q).toBe(colorScheme === 'light' ? 'rgb(251, 249, 243)' : 'rgb(20, 22, 27)'); }
    await page.goto(`/${ROUTES.world.en}`); expect(await wide('.acts a')).toHaveLength(1);
  });
});
test.describe('without script', () => { test.use({ javaScriptEnabled: false }); test('the whole story can be read', async ({ page }) => { await page.goto('/'); for (const words of ['You are a god now.', 'Grow a World Tree.', 'Good or evil? It shows.', 'The red deer', 'Hromm', 'The seat is still free.']) await expect(page.getByText(words).last()).toBeVisible(); });
  test('so can the other pages', async ({ page }) => { for (const [id, words] of [['creatures', ['Who’s coming with you?', 'It won’t stay small.', 'Like god, like creature.', 'He hears a twig snap', 'wonders where the harvest went', 'If the audience forgets to clap']], ['world', ['Castles in the snow.', 'Giants who pick a fight.']], ['how', ['Drawing miracles', 'Keyboard']], ['extras', ['Leaflet']]]) { await page.goto(`/${ROUTES[id].en}`); for (const w of words) await expect(page.getByText(w).first(), `${id}: ${w}`).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), id).toBeLessThanOrEqual(0); } }); });
test.describe('with calm motion', () => { test.use({ contextOptions: { reducedMotion: 'reduce' } }); test('nothing moves by itself', async ({ page }) => { await page.goto('/'); await page.waitForTimeout(700); expect(await page.evaluate(() => document.getAnimations().length)).toBe(0); await expect(page.getByText('Grow a World Tree.')).toBeVisible();
  for (const id of ['creatures', 'world', 'extras']) { await page.goto(`/${ROUTES[id].en}`); await page.waitForTimeout(400); expect(await page.evaluate(() => document.getAnimations().length), id).toBe(0); } }); });

test('the trailer opens over the page, plays, and goes again', async ({ page }) => {
  await page.goto('/de/'); const link = page.getByRole('link', { name: 'Trailer ansehen' }); await expect(link).toHaveAttribute('href', /site\/trailer-de\.mp4$/);
  await link.click(); const box = page.getByRole('dialog'); await expect(box.locator('video')).toBeVisible(); await expect(box.locator('video')).toHaveAttribute('src', /trailer-de\.mp4$/);
  await page.keyboard.press('ArrowDown'); expect(await page.evaluate(() => scrollY)).toBe(0); await box.getByRole('button', { name: 'Schließen' }).click(); await expect(box).toHaveCount(0); await expect(link).toBeFocused();
});
