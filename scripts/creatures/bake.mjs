// Bakes a creature: node scripts/creatures/bake.mjs <species> [shape|mesh|paint|hair|pack …]   without a step: all. See README.md.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { deserialize, serialize } from 'node:v8';
import { body, byBlob, calm, fit, lipsOf, looseAt, mesh, neighbours, pressed, reshape, transfer, unfold, weights } from './shape.mjs';
import { cut, outline, sheet, WORK } from './look.mjs';
import { REST } from '../../src/render/models/creature/hero/skeleton.js';

const [kind, ...steps] = process.argv.slice(2), S = await import(`./species/${kind}.mjs`), want = (n) => !steps.length || steps.includes(n), t0 = performance.now(), say = (...a) => console.log(`${((performance.now() - t0) / 1000).toFixed(1)} s`, ...a);
Object.assign(REST, S.rest); // a species may rest in directions of its own; the game only knows the joints and turns that follow from them
mkdirSync(WORK, { recursive: true }); mkdirSync('shots/creatures', { recursive: true });
const keep = (n, v) => writeFileSync(`${WORK}${kind}-${n}.v8`, serialize(v)), take = (n) => { const f = `${WORK}${kind}-${n}.v8`; if (!existsSync(f)) throw new Error(`first run: bake.mjs ${kind} ${n}`); return deserialize(readFileSync(f)); };

if (want('shape')) {
  const Y = S.ages.map((A) => body(A, S.blobs(A))), last = S.ages.length - 1, m = mesh(Y[last], ...(S.cell ?? [4, 1.8]), S.finer), N = neighbours(m.p.length / 3, m.tri), K = weights(Y[last], m, N); if (S.lopsided) m.loose = looseAt(K, S.lopsided); say(`${m.p.length / 3} points`);
  calm(m.p, K, N, m); const mouths = S.lips && S.ages.map((A) => lipsOf(A, S.blobs(A))), shapes = Y.map((Z, i) => { if (i === last) return m.p; const p = transfer(Y[last], Z, m, N, mouths && [mouths[last], mouths[i]]); if (S.unfold) unfold(p, Z, K, N, m, S.unfold); calm(p, K, N, m); return p; }); const coat = S.coat && byBlob(Y[last], shapes[last], S.coat, 1); say('three shapes'); if (S.wicked) S.wicked.forEach((B, i) => { shapes.push(reshape(S, S.ages[i], B, { ...m, p: shapes[i] }, K, N)); say(B.name, 'wicked'); });
  const before = S.wicked && shapes.map((p) => p.slice()); S.ages.forEach((A, a) => { const masks = {}; for (const v of S.fitted ?? ['front', 'side', 'back']) masks[v] = outline(cut(S.drawing, A.views[v].box)); const r = fit(A, m, K, N, shapes[a], masks, (v, x, y) => (A.hairy?.[v] ?? []).some((b) => x > b[0] && y > b[1] && x < b[2] && y < b[3]), 6, 30, coat); calm(shapes[a], K, N, m, S.even ?? 6); if (S.press) { pressed(S, A, shapes[a], K); calm(shapes[a], K, N, m, 2); pressed(S, A, shapes[a], K); } say(A.name, 'mean miss at the outline (px)', JSON.stringify(r)); });
  if (S.wicked) S.wicked.forEach((_, i) => { const p = shapes[i + S.ages.length], g = before[i], b = p.slice(); for (let j = 0; j < p.length; j++) p[j] = shapes[i][j] + b[j] - g[j]; }); // the wicked body is the good one, moved only where its shape differs
  keep('shape', { shapes, tri: m.tri, twin: m.twin, K }); sheet(S.drawing, S.ages, shapes, m.tri, K, `shots/creatures/${kind}-shape.png`); say('shape: shots/creatures/' + kind + '-shape.png');
}
for (const n of ['mesh', 'paint', 'hair', 'pack']) if (want(n)) { const step = (await import(`./step-${n}.mjs`)).default; await step({ kind, S, keep, take, say }); }
if (steps.includes('look')) { const { painted } = await import('./look.mjs'); painted(S, take, `shots/creatures/${kind}-painted.png`); say(`shots/creatures/${kind}-painted.png`); }
