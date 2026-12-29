import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const dir = 'scripts/people/work/upper/';
const images = {},
  metrics = JSON.parse(readFileSync(dir + 'front.json'));
const img = (key, ext) => {
  const path = dir + key + '.' + ext;
  const binary =
    ext === 'png' ? execFileSync('convert', [path, '-define', 'webp:lossless=true', 'webp:-'], { maxBuffer: 4000000 }) : readFileSync(path);
  images[key] = 'data:image/webp;base64,' + binary.toString('base64');
};
for (const a of ['front', 'side']) {
  const check = JSON.parse(readFileSync(dir + a + '.json'));
  for (const d of [4, 6, 8, 12, 16]) {
    for (const kind of ['full', 'middle', 'light', 'lean', 'far1000', 'far3000']) {
      const k = kind + '-' + d,
        m = check[k];
      assert.equal(m.triangles, metrics[k].triangles);
      assert.equal(m.triangles, metrics[kind + '-8'].triangles);
      if (kind.startsWith('far')) {
        assert.equal(m.calls, 1);
        assert.equal(m.triangles, +kind.slice(3) * 3);
        if (d < 12) continue;
      } else {
        assert.equal(Object.keys(m.counts).length, 3);
        assert.equal(
          Object.values(m.counts).reduce((a, b) => a + b),
          m.triangles,
        );
      }
      img(a + '-' + k, 'png');
    }
  }
}
for (const k of ['middle', 'light', 'lean']) {
  for (let i = 0; i < 28; i++) img('walk-' + i + '-' + k + '-8', 'webp');
  assert.equal(
    new Set(
      Object.entries(images)
        .filter(([n]) => n.startsWith('walk-') && n.endsWith(k + '-8'))
        .map(([, s]) => s),
    ).size,
    28,
  );
}
assert(
  metrics['full-8'].triangles > metrics['middle-8'].triangles &&
    metrics['middle-8'].triangles > metrics['light-8'].triangles &&
    metrics['light-8'].triangles > metrics['lean-8'].triangles,
);
const html = readFileSync(new URL('./report.html', import.meta.url), 'utf8');
writeFileSync(
  process.argv[2] || dir + 'Nahvergleich.html',
  html.replace('/*DATA*/{}', () => JSON.stringify({ images, metrics })),
);
