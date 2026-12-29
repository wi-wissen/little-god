// Lay out native camera strips without resampling. Use separately captured revisions.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const [before, after, out] = process.argv.slice(2);
if (!out?.endsWith('.jpg')) throw Error('Expected two capture directories and a .jpg file');
const names = ['2-0', '2-1', '6-0', '6-1', '20-0', '36-0'];
const columns = [before, after].map((dir) =>
  names.map((name) => 'data:image/png;base64,' + readFileSync(join(dir, name + '.png')).toString('base64')),
);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  const page = await browser.newPage();
  const jpg = await page.evaluate(async (columns) => {
    const canvas = document.createElement('canvas');
    canvas.width = 3840;
    canvas.height = 2160;
    const c = canvas.getContext('2d', { alpha: false });
    c.fillStyle = '#b8c3a8';
    c.fillRect(0, 0, 3840, 2160);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const label = (title, x, y, size = 46, bold = false) => {
      c.fillStyle = '#243a32';
      c.font = (bold ? '600 ' : '') + size + 'px "DejaVu Sans"';
      c.fillText(title, x, y);
    };
    const cells = [
      [0, 126, 902, 864],
      [902, 126, 902, 864],
      [0, 1084, 548, 1024],
      [548, 1084, 730, 1024],
      [1278, 1220, 526, 420],
      [1278, 1738, 526, 320],
    ];
    for (const [col, imgs] of columns.entries()) {
      const x = col ? 1978 : 58;
      for (const [i, src] of imgs.entries()) {
        const im = new Image();
        im.src = src;
        await im.decode();
        const [left, top, w, h] = cells[i];
        if (im.width !== w || im.height !== h) throw Error('Incorrect native strip ' + i);
        c.drawImage(im, x + left, top);
      }
      c.fillStyle = '#8c9f88';
      c.fillRect(x, 1000, 1804, 2);
      c.fillRect(x + 1278, 1034, 2, 1060);
      label(col ? 'Nachher' : 'Vorher', x + 902, 69, 55, true);
      label('2 m', x + 902, 217);
      label('6 m', x + 558, 1089);
      label('20 m', x + 1541, 1178);
      label('36 m', x + 1541, 1695);
    }
    c.fillStyle = '#8c9f88';
    c.fillRect(1919, 46, 2, 2068);
    return canvas.toDataURL('image/jpeg', 0.97);
  }, columns);
  writeFileSync(out, Buffer.from(jpg.split(',')[1], 'base64'));
} finally {
  await browser.close();
}
