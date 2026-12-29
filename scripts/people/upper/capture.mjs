// Capture three named people through the regular people view, with and without the atlas.
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
const [out = 'scripts/people/work/upper', mode = 'shots'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const server = await createServer({ server: { host: '127.0.0.1', port: 5198, hmr: false }, optimizeDeps: { include: ['three'] } });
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
    if (mode === 'hybrid') {
      await page.route(/\/folk\/human-(boy|priestess|soldier-fjell-sword)-1\.bin$/, (r) =>
        r.fulfill({ path: 'scripts/people/work/upper/hybrid/' + r.request().url().split('/').pop() }),
      );
    }
    await page.goto(server.resolvedUrls.local[0] + 'review.html');
    const show = await page.evaluateHandle(
      async ([tier, mode]) => {
        const { review } = await import('/scripts/people/upper/stage.js');
        return review(tier, mode === 'hybrid' ? 'detail' : mode);
      },
      [tier, mode],
    );
    if (mode === 'detail' || mode === 'step' || mode === 'hybrid') {
      for (const i of mode === 'hybrid' ? [8, 15] : Array.from({ length: mode === 'detail' ? 36 : 18 }, (_, i) => i)) {
        const { shots, metrics } = await show.evaluate((draw, i) => draw((i * 1.02) / 18), i);
        if (mode === 'hybrid') {
          console.log(i, metrics);
          if (metrics[3][1] < 22000) throw Error('Hybrid failed to load');
        }
        if (metrics.some(([visible]) => !visible)) throw Error('Missing figure');
        for (const [k, v] of Object.entries(shots)) {
          if (!v.startsWith('data:image/webp')) throw Error('WebP required');
          writeFileSync(out + '/' + k + '-' + String(i).padStart(3, '0') + '.webp', Buffer.from(v.split(',')[1], 'base64'));
        }
      }
    } else if (mode === 'pixels' || mode === 'native') {
      for (const d of mode === 'native' ? [20, 10] : [20, 10, 16, 8, 12]) {
        const { shots, metrics } = await show.evaluate((draw, d) => draw(d), d);
        console.log(metrics);
        writeFileSync(out + '/pixels-' + d + '.json', JSON.stringify(metrics));
        for (const [key, v] of Object.entries(shots))
          writeFileSync(out + '/pixels-' + d + '-' + key + '.png', Buffer.from(v.split(',')[1], 'base64'));
      }
    } else if (mode === 'walk') {
      for (let i = 0; i < 28; i++) {
        const { shots, metrics } = await show.evaluate((draw) => draw(0, 'walk'));
        if (i === 0) console.log(metrics);
        for (const [key, v] of Object.entries(shots)) {
          if (!v.startsWith('data:image/webp')) throw Error('Missing WebP encoder');
          writeFileSync(out + '/walk-' + i + '-' + key + '.webp', Buffer.from(v.split(',')[1], 'base64'));
        }
      }
    } else
      for (const [label, angle] of [
        ['front', 0.08],
        ['side', -1.1],
      ]) {
        const stats = {};
        for (const kind of ['full', 'middle', 'far']) {
          const { shots, metrics } = await show.evaluate((draw, args) => draw(...args), [angle, kind]);
          for (const [k, v] of Object.entries(shots))
            writeFileSync(out + '/' + label + '-' + k + '.png', Buffer.from(v.split(',')[1], 'base64'));
          console.log(
            label,
            kind,
            Object.entries(metrics).filter(([k]) => k.endsWith('-8')),
          );
          Object.assign(stats, metrics);
        }
        writeFileSync(out + '/' + label + '.json', JSON.stringify(stats, null, 2));
      }
    if (errors.length) throw Error(errors.join('\n'));
    await page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
