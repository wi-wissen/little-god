// Everybody with a name in the campaign is the man or the woman the model shows, and the chances of the land do not move for it.
import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { CAST } from '../../src/render/near/cast.js';
import { FIXED } from '../../src/render/near/speakers.js';
import { LANDS } from '../../src/sim/lands/index.js';
import { NAMED_SEX } from '../../src/sim/data/people.js';
import { addNamed } from '../../src/sim/systems/people.js';
import { addPerson } from '../../src/sim/town.js';
import { Sim } from '../../src/sim/sim.js';

const CAMPAIGN = ['beach', 'cove', 'fjell', 'highfjell', 'blossom', 'lake', 'black', 'lindra'];

it('models and simulation agree on who is a woman', () => {
  for (const [name, model] of Object.entries(FIXED)) expect([name, NAMED_SEX[name]]).toEqual([name, CAST[model][1]]);
});
it.each(CAMPAIGN)('%s: nobody with a name is left to chance', (land) => {
  expect(LANDS[land]).toBeTruthy();
  for (const seed of [1, 2, 3]) {
    const there = [...new Sim({ land, seed, options: { story: 1 } }).all('person')].filter((p) => p.named);
    expect(there.length).toBeGreaterThan(2);
    for (const p of there) expect([p.named, p.sex]).toEqual([p.named, NAMED_SEX[p.named]]);
  }
  // Who comes later: guest, figure and spawn("who:…")
  const dir = new URL(`../../src/sim/lands/${land}/`, import.meta.url), text = readdirSync(dir).filter((f) => f.endsWith('.py')).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');
  for (const [, a, b] of text.matchAll(/deed\("(?:guest|figure)", "(\w+)"|"who:(\w+)"/g)) expect(NAMED_SEX, a ?? b).toHaveProperty(a ?? b);
});
it('the draw still happens: a named figure costs the land as much chance as a nameless one', () => {
  const after = (make) => { const sim = new Sim({ land: 'village', seed: 5 }), t = [...sim.all('town')][0]; make(sim, t); return [sim.rng.int(1e6), sim.rng.int(1e6)]; };
  const age = { days: 240 };
  expect(after((sim, t) => addNamed(sim, t.id, 'pim', { x: t.x, z: t.z }))).toEqual(after((sim, t) => addPerson(sim, t, t.x, t.z, age)));
});
