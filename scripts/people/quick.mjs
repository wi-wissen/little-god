// A quick look without a browser, for the rounds in between: node scripts/people/quick.mjs <name,name…> <head|body|row> [goodness] → shots/people/quick-*.png
// Shape, face, pose and pictures are the real ones, light and skin tone only roughly. NEAR=height/turn/metres,… picks own views, MOOD=laugh a mood, DOING=carry@1.2 a pose. The last word has shot.mjs.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Vector3 } from 'three';
import { doing } from '../../src/render/models/folk/scene/doing.js';
import { createHuman, stand } from '../../src/render/models/folk/scene/human.js';
import { unpack } from '../../src/render/models/folk/scene/pack.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), WORK = join(ROOT, 'scripts/people/work'), [who = 'landlady', kind = 'head', good = '1'] = process.argv.slice(2), a = +good, { MOOD, DOING, NEAR } = process.env; mkdirSync(WORK, { recursive: true }); mkdirSync(join(ROOT, 'shots/people'), { recursive: true });
const jobs = [], blobs = []; let at = 0; const put = (f) => { const b = Buffer.from(f.buffer, f.byteOffset, f.byteLength), e = [at / 4, f.length]; blobs.push(b); at += b.length; return e; };
for (const name of who.split(',')) {
  const b = readFileSync(join(ROOT, `public/folk/human-${name}.bin`)), parts = unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), X = parts.extra, p = createHuman(parts), eye = p.height * 0.93, look = new Vector3(0.4, eye, 3); p.setAlignment(a);
  if (DOING) { const [w, t = 1] = DOING.split('@'); p.pose(+t, { look, ...doing(w, p, +t) }); } else p.pose(2.5, { look, ...(MOOD ? { mood: MOOD } : {}), ...(kind === 'body' && !NEAR ? stand(name, p, a) : {}) });
  p.object.updateMatrixWorld(true); const v = new Vector3(), meshes = [];
  p.object.traverse((m) => { if (!m.isMesh || !m.visible) return; const g = m.geometry, n = g.attributes.position.count, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { if (m.isSkinnedMesh) m.getVertexPosition(i, v); else v.fromBufferAttribute(g.attributes.position, i); v.applyMatrix4(m.matrixWorld).toArray(P, i * 3); } const part = Object.keys(parts).find((k) => parts[k] === g) ?? 'eye', L = part === 'eye' ? m.material.userData.u.uLook.value.clone().transformDirection(m.matrixWorld).toArray().concat(m.getWorldPosition(new Vector3()).toArray(), X.look.iris[2]) : null; meshes.push({ part, look: L, p: put(P), uv: g.attributes.uv ? put(new Float32Array(g.attributes.uv.array)) : null, tri: put(Uint32Array.from(g.index?.array ?? P.keys())) }); });
  const h = X.eyes[0].at[1], views = NEAR ? NEAR.split(',').map((c) => c.split('/').map(Number)) : kind === 'body' ? [0, -0.6, -1.57, 3.14].map((t) => [p.height / 2, t, p.height * 1.1]) : kind === 'row' ? [[h, 0.32, 0.5]] : [0, -0.5, -1.57, 3.14].map((t) => [h - 0.03, t, 0.52]);
  jobs.push({ name, look: X.look, meshes, views }); p.dispose();
}
writeFileSync(join(WORK, 'quick.bin'), Buffer.concat(blobs)); writeFileSync(join(WORK, 'quick.json'), JSON.stringify({ jobs, a, size: kind === 'row' ? [420, 480] : kind === 'body' ? [460, 700] : [620, 620], out: join(ROOT, `shots/people/quick-${who.split(',').length > 1 ? 'row' : who}-${kind}${a === 1 ? '' : `-${good}`}.png`) }));
console.log(execFileSync('python3', ['-I', join(ROOT, 'scripts/people/quick.py')]).toString().trim());
