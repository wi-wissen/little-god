// The strip at the top: whatever is in the stores and however many people there are, nothing covers anything else.
import { expect, test } from '@playwright/test';

/** The longest there is: stores that rise and fall, more than a thousand people, a mood of three digits */
const FULL = [
  { food: 20000, wood: 20000, ore: 20000, cap: 20000, people: 30, beds: 70, mood: 67, homeless: 0, hungry: false, trend: { food: 0, wood: 1, ore: 1 } },
  { food: 20000, wood: 20000, ore: 20000, cap: 20000, people: 145, beds: 160, mood: 67, homeless: 0, hungry: false, trend: { food: 1, wood: 1, ore: -1 } },
  { food: 125000, wood: 20000, ore: 9800, cap: 200000, people: 1234, beds: 1250, mood: 100, homeless: 12, hungry: false, trend: { food: 0, wood: 0, ore: -1 } },
  { food: 125000, wood: 20000, ore: 9800, cap: 200000, people: 1234, beds: 1250, mood: 100, homeless: 12, hungry: true, trend: { food: 1, wood: -1, ore: 1 } },
];

for (const lang of ['de', 'en']) {
  test(`nothing at the top covers anything else, ${lang}`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'widths of a computer');
    test.setTimeout(180_000);
    await page.goto(`/?land=village&lang=${lang}&quality=low`);
    await page.waitForFunction(() => window.game?.sim.tick > 5, null, { timeout: 120_000 });
    for (const width of [1024, 1152, 1279, 1280, 1366, 1440, 1600]) {
      await page.setViewportSize({ width, height: 800 });
      for (const town of FULL) {
        const found = await page.evaluate(async (more) => {
          const { hud } = window.game;
          window.game.hudAt = Infinity; // the game does not write its own numbers over them
          Object.assign(hud.town, more); hud.god.mana = 128000; hud.god.manaCap = 128000; hud.god.tribute = 1250000;
          await new Promise((r) => setTimeout(r, 50));
          const parts = [...document.querySelectorAll('.strip .chip, .corner-right button, .book-row button, .gear')].filter((e) => e.checkVisibility() && e.getBoundingClientRect().width).map((e) => ({ name: e.dataset.test ?? e.className, r: e.getBoundingClientRect(), text: e.querySelector('.num')?.getBoundingClientRect() }));
          const out = [], shown = document.querySelector('[data-test="stat-people"]').textContent;
          parts.forEach((a, i) => {
            if (a.r.left < 0 || a.r.right > innerWidth + 0.5) out.push(`${a.name} leaves the picture`);
            if (a.text && (a.text.right > a.r.right + 0.5 || a.text.left < a.r.left)) out.push(`${a.name} is cut off`);
            for (const b of parts.slice(i + 1)) if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 1 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 1) out.push(`${a.name} and ${b.name}`);
          });
          // One row: the powers beside the time stand as high as the stores
          const rows = new Set(parts.filter((p) => p.name.startsWith('stat-')).map((p) => Math.round(p.r.top)));
          return { out, rows: rows.size, shown, n: parts.length };
        }, town);
        expect(found.shown, 'the numbers of the test were on the screen').toContain(String(town.people));
        expect(found.n).toBeGreaterThan(9);
        if (width > 1279) expect.soft(found.rows, `${width} px, ${town.people} people, rows`).toBe(1);
        expect.soft(found.out, `${width} px, ${town.people} people`).toEqual([]);
      }
    }
  });
}

/** A long name of a task, what is counted there, few powers and as many as there can be */
const LONG = 'l6.goal.name', TASKS = { count: [{ goal: 5, progress: 0 }, { goal: 125000, progress: 98500 }] };
const POWERS = [{ mana: 303, manaCap: 5000, tribute: 5000 }, { mana: 128000, manaCap: 128000, tribute: 1250000 }];
/** The space between two neighbours at the top (px) */
const GAP = 8;

for (const lang of ['de', 'en']) {
  test(`the right side stays in the picture, with the same gaps and the count of the task, ${lang}`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'widths of a computer');
    test.setTimeout(180_000);
    await page.goto(`/?land=village&lang=${lang}&quality=low`);
    await page.waitForFunction(() => window.game?.sim.tick > 5, null, { timeout: 120_000 });
    for (const width of [1024, 1152, 1279, 1280, 1366, 1440, 1600]) {
      await page.setViewportSize({ width, height: 720 });
      for (const powers of POWERS) for (const count of TASKS.count) {
        const at = `${width} px, ${powers.tribute} tribute, ${count.goal} to reach`;
        const found = await page.evaluate(async ({ powers: more, count: { goal, progress }, name }) => {
          const { hud } = window.game;
          window.game.hudAt = Infinity; // the game does not write its own numbers over them
          Object.assign(hud.god, more); hud.asked = '';
          hud.quests = [{ id: 'long', kind: 'gold', title: name, text: name, done: false, goal, progress, parts: [{ is: 'towns', goal, progress }], ways: [], at: null }];
          for (let i = 0; i < 2; i++) await new Promise((r) => requestAnimationFrame(r)); // laid out as it is painted
          const box = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }, title = document.querySelector('.quest-title');
          return { powers: box('.powers'), places: box('.places-open'), task: box('.quest-button'), count: box('.quest-button .num'), pause: box('[data-test="pause"]'), dial: box('.dial'), speed: box('.speed'), gear: box('.gear'), mood: box('.folk'),
            says: document.querySelector('.quest-button .num').textContent, cut: title.scrollWidth > title.clientWidth, words: title.clientWidth };
        }, { powers, count, name: LONG });
        const { powers: p, places, task, count: n, pause, dial, speed, gear, mood } = found, gap = (a, b) => Math.round((b.l - a.r) * 10) / 10;
        for (const [who, r] of Object.entries({ powers: p, places, task, count: n, dial, speed, gear })) expect.soft(r.l >= 0 && r.r <= width - GAP + 0.5, `${at}: ${who} in the picture, ends at ${r.r}`).toBe(true);
        expect.soft(n.r <= task.r - 8 && n.l >= task.l, `${at}: the count lies in its button`).toBe(true);
        expect.soft(found.says, at).toMatch(/\d/);
        expect.soft(found.cut, `${at}: the long name is shortened`).toBe(true);
        expect.soft(found.words, `${at}: enough of it is left`).toBeGreaterThan(60);
        if (width > 1279) {
          expect.soft([gap(pause, dial), gap(dial, speed), gap(speed, p), gap(places, task), gap(task, gear)], `${at}: gaps`).toEqual([GAP, GAP, GAP, GAP, GAP]);
          expect.soft(gap(p, places), `${at}: powers and ways`).toBeGreaterThanOrEqual(GAP);
          expect.soft(gap(mood, pause), `${at}: mood and pause`).toBeGreaterThanOrEqual(GAP);
        } else expect.soft(gap(task, places), `${at}: gap`).toBe(GAP);
      }
    }
  });
}

test('the task stands still while the mana counts and the stores rise and fall', async ({ page, isMobile }) => {
  test.skip(isMobile, 'widths of a computer');
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/?land=village&lang=de&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 5, null, { timeout: 120_000 });
  const seen = await page.evaluate(async (name) => {
    const { hud, world } = window.game, out = { counts: [], trends: [], digits: [], less: [] };
    window.game.hudAt = Infinity; // the game does not write its own numbers over them
    world.frame = (dt, alpha) => world.lay(dt, alpha); // without the picture the page is painted as often as for a player
    hud.asked = ''; hud.god.manaCap = 5000; hud.god.tribute = 5000;
    hud.quests = [{ id: 'long', kind: 'gold', title: name, text: name, done: false, goal: 5, progress: 0, parts: [{ is: 'towns', goal: 5, progress: 0 }], ways: [], at: null }];
    Object.assign(hud.town, { food: 6000, wood: 9000, ore: 3900, people: 30, beds: 60, mood: 50, trend: { food: 0, wood: 0, ore: 0 } });
    const look = async (list, mana, trend = 0) => {
      hud.god.mana = mana; hud.town.trend = { food: trend, wood: trend, ore: trend };
      for (let i = 0; i < 2; i++) await new Promise((r) => requestAnimationFrame(r));
      const r = document.querySelector('.quest-button').getBoundingClientRect(); list.push(`${r.left.toFixed(1)} ${r.right.toFixed(1)}`);
    };
    await look([], 300);
    for (const n of [111, 188, 200, 311, 444, 688, 777, 811, 900]) await look(out.counts, n);
    // (just so much to read that the arrows move the left side closer together)
    Object.assign(hud.town, { food: 600, wood: 900, ore: 390 });
    for (const n of [0, 1, 0, -1, 1, 0]) await look(out.trends, 300, n);
    // to and fro at the edge to one digit more: it makes room once and keeps it
    for (const n of [1000, 999, 1001, 998, 1002, 997]) await look(out.digits, n);
    // for good again: the room comes back
    await look([], 300); await new Promise((r) => setTimeout(r, 4000)); await look(out.less, 300);
    return out;
  }, LONG);
  expect.soft(new Set(seen.counts).size, `counting: ${seen.counts.join(', ')}`).toBe(1);
  expect.soft(new Set(seen.trends).size, `rising and falling: ${seen.trends.join(', ')}`).toBe(1);
  expect.soft(new Set(seen.digits).size, `one digit more: ${seen.digits.join(', ')}`).toBe(1);
  expect.soft(seen.digits[0]).not.toBe(seen.counts[0]);
  expect.soft(seen.less[0]).toBe(seen.counts[0]);
});
