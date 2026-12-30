// Build trial heads for the two standard articulated levels from the advisors.
// Body and veil use the high and low dress exports respectively.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { unpack } from '../../../src/render/models/folk/scene/pack.js';
import { reduce } from '../reduce.mjs';
import { tightenParts } from '../tight.mjs';
import { createAdvisor } from '../../../src/render/models/advisors.js';
import * as flaum from '../../../src/render/models/flaumFilm.js';
import * as russ from '../../../src/render/models/russFilm.js';
const read = (p) => unpack(new Uint8Array(readFileSync(p)).buffer);
const work = 'scripts/people/work/';
mkdirSync(work + 'world', { recursive: true });
for (const film of [flaum, russ])
  for (const mid of [false, true]) {
    const n = film.character,
      tier = mid ? 'low' : 'high',
      label = mid ? 'mid' : 'near';
    const src = read('public/folk/advisor-' + n + (mid ? '-1' : '') + '.bin');
    const baked = read(work + n + '-' + tier + '/body.bin');
    for (const [key, target] of Object.entries(mid ? { face: 1550, mane: 1050, stray: 200 } : { face: 9200, mane: 5400, stray: 760 })) {
      const g = src[key];
      g.setIndex(reduce(g, target, key === 'face' ? src.extra.moves : undefined));
    }
    const { data } = tightenParts(src),
      out = work + 'world/' + n + '-' + label + '.bin';
    writeFileSync(out, data);
    const m = createAdvisor(n, read(out), null, { light: mid, film: { ...film, tier, baked } });
    console.log(n, label, m.triangles, data.length);
    if (m.triangles > (mid ? 10000 : 28000)) throw Error('World budget exceeded');
    m.dispose();
  }
