// How a land is formed, in numbers and as a map seen from above with light from the north-west: node scripts/look/ground.mjs <folder> [lands, by commas]
// Writes <land>.pgm (light) and prints: span of the heights within 60 m, mean slope, share one can build on in the land and around every town, and whether all named places can be reached on foot.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LANDS, LAND_ORDER } from '../../src/sim/lands/index.js';
import { GRID, STEP, generate } from '../../src/sim/terrain.js';
import { Sim } from '../../src/sim/sim.js';

const [out, wish] = process.argv.slice(2), M = 1000, STEEP = 364, WALK = 700;
mkdirSync(out, { recursive: true });
const pct = (a, b) => `${((100 * a) / Math.max(1, b)).toFixed(0)}`.padStart(3);
for (const id of wish?.split(',') ?? LAND_ORDER) {
  const land = LANDS[id], t = generate(land.terrain), h = t.heights, slope = new Float32Array(GRID * GRID);
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) slope[j * GRID + i] = t.slopeAt(i * STEP, j * STEP);
  let dry = 0, build = 0, sum = 0, gentle = 0; const spans = [];
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) { const k = j * GRID + i; if (h[k] < 500) continue; dry++; if (slope[k] <= STEEP) { build++; sum += slope[k]; if (slope[k] < 40) gentle++; } }
  for (let j = 30; j < GRID - 30; j += 10) for (let i = 30; i < GRID - 30; i += 10) { let lo = 1e9, hi = -1e9; if (h[j * GRID + i] < 1000) continue; for (let b = -30; b <= 30; b += 3) for (let a = -30; a <= 30; a += 3) { const q = h[(j + b) * GRID + i + a]; if (q > 0) { lo = Math.min(lo, q); hi = Math.max(hi, q); } } spans.push((hi - lo) / M); }
  spans.sort((a, b) => a - b);
  const sim = new Sim({ land: id, seed: 1, options: { story: 1 } }), towns = [...sim.all('town')], first = towns[0] ?? land.places.town;
  const at = (p) => Math.round(p.z / STEP) * GRID + Math.round(p.x / STEP), seen = new Set([at(first)]), queue = [...seen];
  for (const k of queue) for (const n of [k - 1, k + 1, k - GRID, k + GRID]) if (!seen.has(n) && h[n] > 200 && slope[n] < WALK) { seen.add(n); queue.push(n); }
  const near = (p) => { const k = at(p); for (let r = 0; r <= 4; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (seen.has(k + b * GRID + a)) return true; return false; };
  const cut = Object.entries(land.places).filter(([, p]) => p && Number.isFinite(p.x) && !near(p)).map(([n]) => n);
  console.log(`${id.padEnd(10)} span60 median ${spans[spans.length >> 1].toFixed(1)} m · slope ${(sum / build / 10).toFixed(1)} % · nearly level ${pct(gentle, dry)} % · buildable ${pct(build, dry)} % · highest ${(Math.max(...h) / M).toFixed(0)} m`);
  for (const w of towns) { let n = 0, ok = 0, lo = 1e9, hi = -1e9; for (let b = -30; b <= 30; b++) for (let a = -30; a <= 30; a++) if (a * a + b * b <= 900) { const k = at(w) + b * GRID + a; if (h[k] < 500 || h[k] === undefined) continue; n++; if (slope[k] <= STEEP) ok++; if (a * a + b * b <= 625) { lo = Math.min(lo, h[k]); hi = Math.max(hi, h[k]); } } console.log(`   ${String(w.name).padEnd(9)} buildable ${pct(ok, n)} % · from ${(lo / M).toFixed(1)} to ${(hi / M).toFixed(1)} m within 50 m`); }
  if (cut.length) console.log(`   not reached from the first town: ${cut.join(', ')}`);
  const px = Buffer.alloc(GRID * GRID); for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) { const k = j * GRID + i, gx = (t.at(i + 1, j) - t.at(i - 1, j)) / 4000, gz = (t.at(i, j + 1) - t.at(i, j - 1)) / 4000, l = (gx * 0.55 + gz * 0.55 + 0.62) / Math.hypot(gx, gz, 1); px[k] = h[k] < 0 ? 30 : Math.max(0, Math.min(255, 40 + 250 * l)); }
  writeFileSync(join(out, `${id}.pgm`), Buffer.concat([Buffer.from(`P5 ${GRID} ${GRID} 255\n`), px]));
}
