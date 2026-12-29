import { readFileSync, writeFileSync } from 'node:fs';
const root = 'scripts/people/work/trio/shots/';
const pictures = {};
function add(name) {
  pictures[name] = 'data:image/png;base64,' + readFileSync(root + name + '.png').toString('base64');
}
for (const angle of ['front', 'side', 'back'])
  for (const good of [1, 0])
    for (const d of [10, 20, 30, 40, 60])
      for (const k of d === 10 || d === 60 ? ['same'] : d === 20 ? ['old', 'new', 'small'] : ['old', 'new'])
        add([k, angle, good, d].join('-'));
for (let i = 0; i < 36; i++) for (const k of ['old', 'new', 'small']) add(k + '-walk-' + i);
const html = readFileSync(new URL('./report.html', import.meta.url), 'utf8');
writeFileSync(
  process.argv[2] || root + 'Vergleich.html',
  html.replace('/*IMAGES*/{}', () => JSON.stringify(pictures)),
);
