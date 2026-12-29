// The special issue on paper, laid into pages as scripts/site/extras.mjs does it before printing.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';
import { issue } from '../site/extras/issue.js';
import { blank, lost, settle } from '../site/extras/issue-pages.js';

const font = (family, file) => `@font-face{font-family:'${family}';font-weight:300 900;src:url(${pathToFileURL(`public/fonts/${file}-latin-wght-normal.woff2`).href})}`, F = { logo: pathToFileURL('public/brand/logo.svg').href, fonts: font('Besley', 'besley') + font('Figtree', 'figtree') };
for (const lang of ['de', 'en']) test(`the issue in ${lang}: full pages in fours, openings on the left, numbers that are true`, async ({ page, isMobile }, info) => {
  test.skip(isMobile, 'paper has one size');
  const file = info.outputPath('issue.html'); writeFileSync(file, issue(lang, F)); await page.emulateMedia({ media: 'print' }); await page.goto(pathToFileURL(file).href); await page.evaluate(() => document.fonts.ready);
  const book = await page.evaluate(settle);
  expect(book.pages % 4).toBe(0); expect(book.spare).toEqual([]); expect(await page.evaluate(lost)).toEqual([]);
  // no page stays more than a seventh empty, the openings and the ends of the chapters neither
  expect((await page.evaluate(blank)).filter((e) => e.empty > 1 / 7)).toEqual([]);
  const seen = await page.evaluate(() => {
    const sheets = [...document.querySelectorAll('.sheet')], of = (el) => sheets.indexOf(el.closest('.sheet')) + 1, shown = (q) => [...document.querySelectorAll(q)];
    return {
      openings: shown('.opener').filter((s) => !s.id.endsWith('-2')).map(of), feet: sheets.flatMap((s, i) => { const n = s.querySelector('footer b'); return n && n.textContent !== String(i + 1) ? [i + 1] : []; }),
      wrong: shown('[data-page]').filter((s) => Number(s.textContent) !== of(document.getElementById(s.dataset.page))).length, refs: shown('[data-page]').length,
      over: shown('.page > .filler').filter((f) => { const a = f.getBoundingClientRect(); return [...f.closest('.page').querySelectorAll('.cols p, .cols li, .cols img, .cols td, .cols h2, .cols h3, .fill p, .fill li, .fill img, .fill h2, .filler, footer')].some((x) => x !== f && !f.contains(x) && [...x.getClientRects()].some((b) => b.left < a.right - 2 && a.left < b.right - 2 && b.top < a.bottom - 2 && a.top < b.bottom - 2)); }).map(of),
      maps: shown('.chart').filter((x) => x.getBoundingClientRect().top < x.previousElementSibling.getBoundingClientRect().bottom + 4).map(of),
      twice: (() => { const all = shown('.page > .filler img').map((x) => x.dataset.pic); return all.filter((x, i) => all.indexOf(x) !== i); })(),
      torn: shown('.todo').filter((x) => x.getClientRects().length > 1).map((x) => `${of(x)}: ${x.textContent.slice(0, 40)}`), small: shown('.cols p, .cols li, .cols td').filter((x) => parseFloat(getComputedStyle(x).fontSize) < (x.closest('table, .facts, .small-print, .legend, .cap, .strip, .signs') ? 8 : 9.5) * 96 / 72 - 0.1).map((x) => x.textContent.slice(0, 40)),
      boxes: shown('.cols .paths section, .cols .note').filter((x) => x.getClientRects().length > 1).map((x) => x.textContent.slice(0, 40)),
      quests: shown('.paths .good').filter((g) => { const keep = g.closest('[data-keep]')?.dataset.keep, evil = keep && shown('.paths .evil').find((x) => x.closest('[data-keep]')?.dataset.keep === keep); return evil && evil.closest('.page') !== g.closest('.page'); }).length,
    };
  });
  expect(seen.openings).toHaveLength(10); expect(seen.openings.filter((n) => n % 2)).toEqual([]);
  expect(seen.refs).toBeGreaterThan(100); expect(seen).toMatchObject({ feet: [], over: [], maps: [], twice: [], wrong: 0, small: [], boxes: [], quests: 0 }); expect(seen.torn).toEqual([]);
});

test('steps stay in one piece whatever is written: every third one twice as long', async ({ page, isMobile }, info) => {
  test.skip(isMobile, 'paper has one size');
  const file = info.outputPath('issue.html'); writeFileSync(file, issue('de', F)); await page.emulateMedia({ media: 'print' }); await page.goto(pathToFileURL(file).href); await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => { [...document.querySelectorAll('.flow .todo li')].forEach((li, i) => { const p = [...li.querySelectorAll('p')].at(-1) ?? li; if (i % 3 === 0) p.append(` ${p.textContent}`); }); });
  const book = await page.evaluate(settle);
  expect(book.pages % 4).toBe(0); expect(book.spare).toEqual([]);
  expect(await page.evaluate(() => [...document.querySelectorAll('.sheet .todo')].filter((x) => x.getClientRects().length > 1).map((x) => x.textContent.slice(0, 40)))).toEqual([]);
});
