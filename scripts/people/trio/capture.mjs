// Capture three named people through the regular people view, with and without the atlas.
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
const [out = 'scripts/people/work/trio/shots', mode = 'shots'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const server = await createServer({ server: { host: '127.0.0.1', port: 5196, hmr: false }, optimizeDeps: { include: ['three'] } });
await server.listen();
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  {
    const tier = 'high';
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 1000));
      if (!/stall|vite/.test(m.text())) console.log(m.text().slice(0, 2400));
    });
    await page.route('**/review.html', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }));
    await page.goto(server.resolvedUrls.local[0] + 'review.html');
    const show = await page.evaluateHandle(
      async ([tier, mode]) => {
        const { review } = await import('/scripts/people/trio/stage.js');
        return review(tier, mode);
      },
      [tier, mode],
    );
    const shoot = async (d, good, file, angle = 0) => {
      const { shots, metrics } = await show.evaluate((draw, args) => draw(...args), [d, good, angle]);
      for (const [key, data] of Object.entries(shots))
        writeFileSync(out + '/' + key + '-' + file + '.png', Buffer.from(data.split(',')[1], 'base64'));
      if (
        metrics.failed ||
        (d === 60 && mode === 'walk' && (metrics.low !== 20 || metrics.same.triangles !== 4400 || metrics.same.calls !== 1)) ||
        (d === 20 &&
          (metrics.new.triangles !== 9000 ||
            metrics.old.triangles !== 3000 ||
            metrics.small.triangles !== 3000 ||
            metrics.new.calls !== 1)) ||
        (d === 30 && (metrics.new.triangles !== 3000 || metrics.new.calls !== 1))
      )
        throw Error(JSON.stringify(metrics));
      writeFileSync(out + '/' + file + '.json', JSON.stringify(metrics));
      console.log(JSON.stringify(metrics));
    };
    if (mode === 'walk') {
      for (let i = 0; i < 36; i++) await shoot(20, 1, 'walk-' + i, 0);
      await shoot(60, 1, 'crowd', 0);
    } else
      for (const [label, rot] of [
        ['front', 0.12],
        ['side', -1.25],
        ['back', 2.94],
      ])
        for (const good of [1, 0]) for (const d of [60, 40, 30, 20, 10]) await shoot(d, good, label + '-' + good + '-' + d, rot);
    if (errors.length) throw Error(errors.join('\n'));
    await page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
