// Repeatable distance and draw-call check using the game's people view in isolation.
// node scripts/people/far-review.mjs [output folder] [high,medium,low] [shots|zoom|walk|village] [people]
// BASE points at a second folk folder, e.g. the unmodified build, for comparison.
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { PEOPLES } from '../../src/sim/data/peoples.js';
const [out = 'shots/people/oda', tiers = 'high,medium,low', mode = 'shots', people = 'lindra'] = process.argv.slice(2);
if (mode === 'village' && !PEOPLES.includes(people)) throw Error('Unknown people: ' + people);
mkdirSync(out, { recursive: true });
const server = await createServer({ server: { host: '127.0.0.1', port: 5193, hmr: false }, optimizeDeps: { include: ['three'] } });
await server.listen();
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  for (const tier of tiers.split(',')) {
    const page = await browser.newPage();
    page.on('pageerror', console.error);
    page.on('console', (m) => {
      if (!/stall|vite/.test(m.text())) console.log(m.text().slice(0, 1000));
    });
    await page.route('**/review.html', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }));
    if (process.env.BASE)
      await page.route('**/folk/far*.bin', (r) => r.fulfill({ path: process.env.BASE + '/' + r.request().url().split('/').pop() }));
    await page.goto(server.resolvedUrls.local[0] + 'review.html');
    const show = await page.evaluateHandle(async ([tier, mode, people]) => {
      const { review } = await import('/scripts/people/far-stage.js');
      return review(tier, mode, people);
    }, [tier, mode, people]);
    const shoot = async (d, good, file, zoom = false) => {
      const { data, metrics } = await show.evaluate((draw, args) => draw(...args), [d, good, zoom]);
      writeFileSync(out + '/' + tier + '-' + file + '.png', Buffer.from(data.split(',')[1], 'base64'));
      console.log(JSON.stringify(metrics));
    };
    if (mode === 'village') {
      for (const good of [1, 0.5, 0]) for (const d of [52, 24, 10, 5.25]) await shoot(d, good, people + '-' + good + '-' + d);
    } else if (mode === 'zoom') {
      await shoot(10, 1, 'warm');
      await shoot(52, 1, 'start');
      for (let i = 0; i <= 168; i++) await shoot(52 - i / 4, 1, String(i).padStart(3, '0'), true);
    } else if (mode === 'walk') {
      await shoot(20, 1, 'warm');
      for (let i = 0; i < 90; i++) await shoot(20, 1, String(i).padStart(3, '0'), true);
    } else for (const good of [1, 0]) for (const d of [80, 40, 20, 10, ...(good ? [] : [60])]) await shoot(d, good, good + '-' + d);
    await page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
