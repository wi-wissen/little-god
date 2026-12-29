// Two machines, one world, the same commands: is it the same game after 30 minutes? Two processes repeat a written game, the second one saves
// and loads on the way; with `browser` a page in Chromium repeats it as well.
//   node scripts/twins.mjs [banks] [table] [land7 …] [browser]     lands of ours come from a record of scripts/same.mjs: records=<folder>

import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const self = fileURLToPath(import.meta.url), args = process.argv.slice(2), LOADS = [331, 2917, 6004, 9001, 13333, 17777];
if (args[0] === 'one') {
  const { run } = await import('./twins/run.js'), game = JSON.parse(readFileSync(args[1], 'utf8'));
  console.log(JSON.stringify(await run(game, { loads: args[2] ? LOADS : [] })));
  process.exit();
}
const records = args.find((a) => a.startsWith('records='))?.slice(8), browser = args.includes('browser'), names = args.filter((a) => !a.includes('=') && a !== 'browser'), folder = mkdtempSync(join(tmpdir(), 'twins-'));
const machine = (file, more = []) => new Promise((done, fail) => { let out = ''; const c = spawn(process.execPath, [self, 'one', file, ...more], { stdio: ['ignore', 'pipe', 'inherit'] }); c.stdout.on('data', (d) => (out += d)); c.on('close', (code) => (code ? fail(new Error(`machine ended with ${code}`)) : done(JSON.parse(out)))); });
/** In Chromium, whose engine is another version than that of Node */
async function page(files) {
  const { createServer } = await import('vite'), { chromium } = await import('@playwright/test');
  const server = await createServer({ cacheDir: join(folder, 'vite'), server: { port: 4391, strictPort: true, hmr: false, watch: null }, logLevel: 'error' }), out = [];
  await server.listen();
  const b = await chromium.launch();
  try {
    const p = await b.newPage();
    // An empty page of the server: only the simulation, no game around it
    await p.route('**/twins.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>twins</title>' }));
    await p.goto('http://localhost:4391/twins.html');
    for (const f of files) out.push(await p.evaluate(async (game) => (await import(/* @vite-ignore */ `${location.origin}/scripts/twins/run.js`)).run(game), JSON.parse(readFileSync(f, 'utf8'))));
    console.log(`Chromium ${b.version()}, Node ${process.version} (V8 ${process.versions.v8})`);
  } finally { await b.close(); await server.close(); }
  return out;
}
let bad = 0;
const files = [], first = [];
for (const name of names.length ? names : ['banks', 'table']) {
  const file = join(folder, `${name}.json`);
  if (name.startsWith('land')) { const r = JSON.parse(readFileSync(join(records, `${name}.json`), 'utf8')); writeFileSync(file, JSON.stringify({ land: r.land, seed: r.seed, options: r.options, log: r.log, ticks: Math.min(18000, r.ticks) })); } else writeFileSync(file, JSON.stringify(await (await import('./twins/games.js')).write(name)));
  const game = JSON.parse(readFileSync(file, 'utf8')), [a, b] = await Promise.all([machine(file), machine(file, ['load'])]), wrong = a.hashes.findIndex((h, i) => h !== b.hashes[i]), same = wrong < 0 && a.last === b.last && a.checksum === b.checksum;
  if (!same) bad = 1;
  files.push(file); first.push(a);
  console.log(`${name}: ${same ? 'same' : `DIFFERENT from tick ${(wrong + 1) * 600}`} after ${game.ticks} ticks (${game.ticks / 600} min), ${game.log.length} commands, ${a.hashes.length} hashes, last ${a.last} ${b.last}; ${a.things} things, result '${a.result}', script ${JSON.stringify(a.script)}, flags ${JSON.stringify(a.flags).slice(0, 200)}`);
}
if (browser) (await page(files)).forEach((c, i) => { const same = JSON.stringify(c.hashes) === JSON.stringify(first[i].hashes) && c.last === first[i].last; if (!same) bad = 1; console.log(`${files[i].split('/').at(-1)} in Chromium: ${same ? 'same' : `DIFFERENT from tick ${(c.hashes.findIndex((h, k) => h !== first[i].hashes[k]) + 1) * 600}`}, last ${c.last}`); });
process.exit(bad);
