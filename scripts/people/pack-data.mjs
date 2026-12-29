// Packs the CC0 human base into scripts/people/data (needed once; the result is in the repository).
// node scripts/people/pack-data.mjs <folder with mpfb/data>
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { brotliCompressSync, constants, gunzipSync } from 'node:zlib';

const from = process.argv[2], data = `${from}/mpfb/data`, out = new URL('./data/', import.meta.url), put = (name, bytes) => { const z = brotliCompressSync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_LGWIN]: 24, [constants.BROTLI_PARAM_SIZE_HINT]: bytes.length } }); writeFileSync(new URL(name, out), z); console.log(name, Math.round(z.length / 1024), 'KB'); };
mkdirSync(out, { recursive: true });
const base = readFileSync(`${data}/3dobjs/base.obj`, 'utf8'); if (!/released as CC0/.test(base)) throw new Error('base.obj: not marked as CC0');
put('base.obj.br', Buffer.from(base));
put('weights.json.br', readFileSync(`${data}/rigs/standard/weights.game_engine.json`)); put('rig.json.br', readFileSync(`${data}/rigs/standard/rig.game_engine.json`));

// shapes: steps between point numbers, then x, y, z in thousandths, each as a column of 16 bit numbers
const names = [], walk = (dir) => { for (const f of readdirSync(`${data}/targets/${dir}`, { withFileTypes: true })) { const n = dir ? `${dir}/${f.name}` : f.name; if (f.isDirectory()) walk(n); else if (n.endsWith('.target.gz')) names.push(n.slice(0, -10)); } }; walk('');
const SKIP = /^(_images|breast|buttocks|genitals|pelvis)\/|macrodetails\/height|macrodetails\/proportions\/(?!.*averagemuscle-averageweight-ideal)/; // everybody is dressed: no such detail
const packs = { ages: [], shapes: [] }; for (const n of names.sort()) if (!SKIP.test(n)) packs[n.startsWith('macrodetails') ? 'ages' : 'shapes'].push(n);
for (const [file, list] of Object.entries(packs)) {
  const index = {}, cols = [[], [], [], []]; let at = 0;
  for (const n of list) { const rows = gunzipSync(readFileSync(`${data}/targets/${n}.target.gz`)).toString().split('\n').filter((l) => /^\d/.test(l)).map((l) => l.trim().split(/\s+/).map(Number)).sort((a, b) => a[0] - b[0]); let last = 0; for (const [v, x, y, z] of rows) { cols[0].push(v - last); last = v; [x, y, z].forEach((q, k) => cols[k + 1].push(Math.round(q * 1000))); } index[n] = [at, rows.length]; at += rows.length; }
  const head = Buffer.from(JSON.stringify(index)), size = Buffer.alloc(8); size.writeUInt32LE(head.length); size.writeUInt32LE(at, 4); const all = cols.map((c) => { const b = Buffer.alloc(at * 2); c.forEach((x, i) => { const u = x & 0xffff; b[i] = u & 255; b[at + i] = u >> 8; }); return b; });
  put(`${file}.bin.br`, Buffer.concat([size, head, ...all])); console.log(file, list.length);
}
