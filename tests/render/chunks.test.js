// What must not slip into the programs that are fetched before the first picture: a single import can bring every model of the game along.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { expect, it } from 'vitest';

const root = resolve(import.meta.dirname, '../../src');
/** All files that come along with one of them: static imports only */
function along(entry, seen = new Set()) {
  if (seen.has(entry)) return seen; seen.add(entry);
  for (const [, from] of readFileSync(entry, 'utf8').matchAll(/^(?:import|export)\s(?:[^'"]*?\sfrom\s)?['"](\.[^'"]+\.js)['"]/gm)) along(resolve(dirname(entry), from), seen);
  return seen;
}
const names = (file) => [...along(resolve(root, file))].map((f) => f.slice(root.length + 1));

it('the worker for hand and scaffolds takes no other models along', () => {
  const l = names('render/extrasWorker.js'); expect(l).toContain('render/models/props/site.js');
  for (const no of ['render/models/props.js', 'render/models/folk/animals/index.js', 'render/models/props/relics.js', 'render/models/buildings/sacred.js']) expect(l).not.toContain(no);
});
it('the meshes of the animals are a piece of their own', () => {
  const l = names('render/models/folk/animals/index.js'); expect(l).toContain('render/models/folk/animals/crowd.js'); expect(l.filter((f) => f.includes('animals/data/'))).toEqual([]);
});
