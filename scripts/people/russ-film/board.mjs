import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
const [dir, file, previous, reference] = process.argv.slice(2);
const records = (path, k) =>
  JSON.parse(readFileSync(path + '/' + k + '.json', 'utf8')).map((counts, i) => ({
    counts,
    img: 'data:image/png;base64,' + readFileSync(path + '/' + k + '-' + i + '.png').toString('base64'),
  }));
const data = previous ? [...records(previous, 1).filter((_, i) => i === 0 || i === 2), records(dir, 4)[0]] : records(dir, 1);
const series = previous ? data : [0, 2, 1, 3].map((i) => data[i]);
if (reference) series.push(records(reference, 7)[0]);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
try {
  const page = await browser.newPage();
  const uri = await page.evaluate(
    async ({ list, counts, name, revision }) => {
      const canvas = document.createElement('canvas');
      canvas.width = 3840;
      canvas.height = 2160;
      const c = canvas.getContext('2d', { alpha: false });
      c.fillStyle = '#b8c3a8';
      c.fillRect(0, 0, 3840, 2160);
      c.fillStyle = '#243a32';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const label = (s, x, y, sz, b = false) => {
        c.font = (b ? '600 ' : '') + sz + 'px "DejaVu Sans"';
        c.fillText(s, x, y);
      };
      const pair = revision && list.length === 4;
      const captions = pair
        ? ['Flaum im Spiel', 'Bisherige Filmfassung', 'Flaum überarbeitet', 'Ruß zum Vergleich']
        : revision
          ? ['Bisher im Spiel', 'Erste Filmversion', 'Neue Filmversion']
          : ['Bisher', 'Filmversion', 'Bisher', 'Filmversion'];
      if (pair) label('Flaum und Ruß   ·   Dieselbe Figur in zwei Gestalten', 1920, 330, 64, true);
      else if (revision) label(name + '   ·   Stofflagen und Falten', 1920, 330, 66, true);
      else {
        label(name + '   ·   Ruhig', 960, 340, 64, true);
        label(name + '   ·   Fröhlich', 2880, 340, 64, true);
      }

      for (let [i, data] of list.entries()) {
        const im = new Image();
        im.src = data;
        await im.decode();
        const ctx = document.createElement('canvas');
        ctx.width = im.width;
        ctx.height = im.height;
        const q = ctx.getContext('2d');
        q.drawImage(im, 0, 0);
        const pix = q.getImageData(0, 0, im.width, im.height).data;
        let hi = 0,
          lo = im.height;
        for (let j = 3; j < pix.length; j += 4)
          if (pix[j] > 10) {
            const y = Math.floor(j / 4 / im.width);
            hi = Math.max(hi, y);
            lo = Math.min(lo, y);
          }
        if (hi - lo + 1 !== 1080) throw new Error('size');
        const x = revision && !pair ? 800 + i * 1120 : 480 + i * 960;
        c.drawImage(im, x - im.width / 2, 540 - lo);
        label(captions[i], x, 1720, 46, true);
        label(counts[i][4].toLocaleString('de-DE') + ' Dreiecke', x, 1790, 35);
      }
      c.fillStyle = '#81937e';
      if (!revision) c.fillRect(1919, 250, 2, 1540);
      c.fillRect(144, 1865, 3552, 2);
      c.fillStyle = '#243a32';
      label('Größenvergleich     ·     1.080 Pixel Figurenhöhe     ·     3.840 × 2.160', 1920, 1966, 39);
      return canvas.toDataURL('image/jpeg', 0.98);
    },
    {
      name: process.env.ADVISOR === 'flaum' ? 'Flaum' : 'Ruß',
      list: series.map((e) => e.img),
      counts: series.map((e) => e.counts),
      revision: !!previous,
    },
  );
  writeFileSync(file, Buffer.from(uri.split(',')[1], 'base64'));
} finally {
  await browser.close();
}
