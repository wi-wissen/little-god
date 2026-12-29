// The favourite blanket of a creature and the circle around it in which it is at home, laid over the ground. Both have the colour of its
// role, like its sign in the interface; the dashes of the circle differ as well. Under a good god it is a patchwork quilt with cream seams
// and tassels, under an evil one a worn hide, sewn together with coarse stitches, its edge torn. One shape, blended by the alignment.

import * as T from 'three';
import { clamp, lerp, seeded, ss } from '../kit/random.js';
import { ROLES, mix } from '../signs/tones.js';

const RING = 96, N = 60, PATCHES = 5, TUFTS = 22, THICK = 0.17;
/** Side of the cloth for a creature of that size, metres: the small one drowns in it, the big one just sits on it */
export const sideFor = (size = 2) => 2.7 + 0.4 * size;
const V1 = new T.Vector3(), C = new T.Color(), CREAM = new T.Color('#cbb68c'), HIDE = [new T.Color('#4a2f20'), new T.Color('#664632'), new T.Color('#33211a')], GUT = new T.Color('#75695a');
/** Shape of the cloth, u and v −0.5 … 0.5: [aside, along, up] in shares of its side, up in metres. evil tears the edge and sharpens the folds */
export function drape(u, v, evil) {
  const e = Math.max(Math.abs(u), Math.abs(v)) * 2, a = Math.atan2(v, u), torn = evil * ss(0.6, 1, e) * (0.08 + 0.08 * Math.sin(a * 5 + 1) * Math.sin(a * 9) + 0.035 * Math.sin(a * 17 + 2)), k = 1 - torn;
  const wave = Math.sin(u * 9 + v * 5 + 0.6) * Math.sin(v * 8 - u * 3), fold = Math.max(0, Math.sin(u * 5.2 - v * 7.4 + 1.1)) ** 5, crease = Math.max(0, Math.sin(u * 8.3 + v * 3.1)) ** 9;
  const soft = 0.05 * wave + 0.17 * fold, hard = 0.03 * wave + 0.2 * crease + 0.07 * fold;
  // drawn together a little, as if somebody had just got up from it
  const pull = 0.035 * Math.sin(v * 6 + 1) * (1 - e * 0.5), turn = 0.03 * Math.sin(u * 7);
  return [u * k + pull, v * k + turn, (lerp(soft, hard, evil) + 0.05) * (1 - 0.75 * ss(0.8, 1, e)) + 0.02];
}

export function createBlanket(parent) {
  const { rr } = seeded(20), n = (N + 1) * (N + 1), rim = 4 * N, tufts = TUFTS * 2, total = n + rim * 2 + tufts * 6;
  const cloth = new T.BufferGeometry(), P = new T.BufferAttribute(new Float32Array(total * 3), 3), Q = new T.BufferAttribute(new Float32Array(total * 3), 3), W = new T.BufferAttribute(new Float32Array(total * 2), 2), I = [];
  const patch = Array.from({ length: PATCHES * PATCHES }, (_, i) => ({ light: rr(0.5, 1.1), warm: rr(-0.05, 0.05), hide: (i * 7 + (i / PATCHES | 0)) % 3, cream: (i + (i / PATCHES | 0)) % 4 === 1 }));
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j; I.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
  // the rim goes down to the ground, so that the cloth has a thickness
  const edge = [...Array.from({ length: N }, (_, i) => [i, 0]), ...Array.from({ length: N }, (_, i) => [N, i]), ...Array.from({ length: N }, (_, i) => [N - i, N]), ...Array.from({ length: N }, (_, i) => [0, N - i])];
  for (let i = 0; i < rim; i++) { const a = n + i * 2, b = n + ((i + 1) % rim) * 2; I.push(a, b, a + 1, b, b + 1, a + 1); }
  for (let i = 0; i < tufts; i++) { const a = n + rim * 2 + i * 6; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3, a + 2, a + 3, a + 4, a + 4, a + 3, a + 5); }
  cloth.setAttribute('position', P); cloth.setAttribute('color', Q); cloth.setAttribute('uv', W); cloth.setIndex(I);
  const clothM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, side: T.DoubleSide });
  // threads, seen from near only
  clothM.onBeforeCompile = (s) => {
    s.vertexShader = `varying vec2 vWeave;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWeave=uv*34.;');
    s.fragmentShader = `varying vec2 vWeave;\n${s.fragmentShader}`.replace('#include <color_fragment>', '#include <color_fragment>\n{vec2 w=vWeave*6.2832,f=fwidth(vWeave);diffuseColor.rgb*=1.+.05*sin(w.x)*sin(w.y)*(1.-smoothstep(.06,.25,max(f.x,f.y)));}');
  };
  clothM.customProgramCacheKey = () => 'blanket';
  const clothMesh = new T.Mesh(cloth, clothM);
  const ring = new T.BufferGeometry(), R = new T.BufferAttribute(new Float32Array((RING + 1) * 6), 3), A = new T.BufferAttribute(new Float32Array((RING + 1) * 8).fill(1), 4), RI = [];
  for (let i = 0; i < RING; i++) RI.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
  ring.setAttribute('position', R); ring.setAttribute('color', A); ring.setIndex(RI);
  const ringM = new T.MeshBasicMaterial({ color: '#ffd878', vertexColors: true, transparent: true, opacity: 0.75, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), ringMesh = new T.Mesh(ring, ringM);
  clothMesh.receiveShadow = clothMesh.castShadow = true; clothMesh.frustumCulled = ringMesh.frustumCulled = false; ringMesh.renderOrder = 3; clothMesh.name = 'blanket';
  const group = new T.Group(); group.add(clothMesh, ringMesh); group.visible = false; parent.add(group);
  let laid = '', dashed = '', dyed = '';

  /** Patches in shades of the role, seams between them */
  function dye(tone, evil) {
    const good = new T.Color().copy(tone.good).multiplyScalar(0.62).offsetHSL(0, 0.12, -0.04), bad = new T.Color().copy(tone.evil), put = (i, u, v, end) => {
      const x = clamp(u + 0.5, 0, 0.9999) * PATCHES, y = clamp(v + 0.5, 0, 0.9999) * PATCHES, p = patch[(x | 0) * PATCHES + (y | 0)], near = Math.min(x % 1, 1 - (x % 1), y % 1, 1 - (y % 1)), seam = 1 - ss(0.04, 0.1, near), hem = ss(0.9, 0.97, Math.max(Math.abs(u), Math.abs(v)) * 2);
      const warm = C.copy(p.cream ? CREAM : good).multiplyScalar(p.light); if (!p.cream) warm.offsetHSL(p.warm, 0.12, -0.06); warm.lerp(CREAM, Math.max(seam * 0.55, hem, end)); const [r, g, b] = [warm.r, warm.g, warm.b];
      C.copy(HIDE[p.hide]).lerp(bad, 0.08).multiplyScalar(p.light * 0.9); const stitch = seam * (Math.sin((x + y) * 38) > 0.2 ? 0.75 : 0); C.lerp(GUT, Math.max(stitch, end * 0.35)).multiplyScalar(1 - 0.35 * hem);
      Q.setXYZ(i, lerp(r, C.r, evil), lerp(g, C.g, evil), lerp(b, C.b, evil));
    };
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const a = i * (N + 1) + j; put(a, i / N - 0.5, j / N - 0.5, 0); W.setXY(a, i / N, j / N); }
    edge.forEach(([i, j], k) => { for (const s of [0, 1]) { put(n + k * 2 + s, i / N - 0.5, j / N - 0.5, 0); W.setXY(n + k * 2 + s, i / N, j / N + s * 0.03); } });
    for (let i = 0; i < tufts; i++) for (let k = 0; k < 6; k++) { put(n + rim * 2 + i * 6 + k, ((i % TUFTS) + 0.5) / TUFTS - 0.5, i < TUFTS ? -0.5 : 0.5, 1); W.setXY(n + rim * 2 + i * 6 + k, i, k * 0.05); }
    Q.needsUpdate = W.needsUpdate = true;
  }
  return {
    group,
    /**
     * @param {{ r: number }|null} home c.leash @param {(x: number, z: number) => number} ground height in m
     * @param {{ x: number, z: number, off?: number, size?: number }} at in m, off: the cloth lies this far before it (a building), size: height of the creature @param {number} evil 0 … 1 @param {string} [role]
     */
    update(home, ground, landVersion, at, evil, role = 'free') {
      group.visible = !!home;
      if (!home) return;
      const { tone, dash, gap } = ROLES[role] ?? ROLES.free, bad = Math.round(ss(0.15, 0.85, evil) * 12) / 12;
      mix(tone, evil, ringM.color);
      if (dashed !== role) { dashed = role; for (let i = 0; i <= RING; i++) for (const s of [0, 1]) A.setW(i * 2 + s, i % dash >= dash - gap ? 0.2 : 1); A.needsUpdate = true; }
      if (dyed !== `${role}|${bad}`) { dyed = `${role}|${bad}`; dye(tone, bad); }
      const r = home.r / 1000, off = at.off ?? 0, side = sideFor(Math.round((at.size ?? 2) * 2) / 2), key = `${at.x.toFixed(1)}|${at.z.toFixed(1)}|${off.toFixed(1)}|${r}|${landVersion}|${side}|${bad}`;
      if (key === laid) return;
      laid = key;
      const level = (x, z, up) => Math.max(0, ground(x, z)) + up;
      for (let i = 0; i <= RING; i++) { const a = (i / RING) * Math.PI * 2; for (const s of [0, 1]) { const d = r - 0.25 + s * 0.5, x = at.x + Math.sin(a) * d, z = at.z + Math.cos(a) * d; R.setXYZ(i * 2 + s, x, level(x, z, 0.18), z); } }
      const spot = (u, v, up = 0) => { const [a, b, h] = drape(u, v, bad), x = at.x + (a * 0.94 - b * 0.34) * side, z = at.z + off + (a * 0.34 + b * 0.94) * side; return V1.set(x, level(x, z, h * (side / 4) ** 0.7 + THICK * (1 - 0.62 * ss(0.8, 1, Math.max(Math.abs(u), Math.abs(v)) * 2)) + up), z); };
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const p = spot(i / N - 0.5, j / N - 0.5); P.setXYZ(i * (N + 1) + j, p.x, p.y, p.z); }
      edge.forEach(([i, j], k) => { const p = spot(i / N - 0.5, j / N - 0.5); P.setXYZ(n + k * 2, p.x, p.y, p.z); P.setXYZ(n + k * 2 + 1, p.x, level(p.x, p.z, -0.05), p.z); });
      for (let i = 0; i < tufts; i++) {
        const v = i < TUFTS ? -0.5 : 0.5, s = Math.sign(v), u = ((i % TUFTS) + 0.5) / TUFTS - 0.5, long = 0.05 * lerp(1, 0.4 + ((i * 7) % 5) * 0.22, bad), bend = Math.sin(i * 2.4) * 0.012;
        for (let k = 0; k < 6; k++) { const down = (k >> 1) / 2, p = spot(u + (k % 2 - 0.5) * 0.016 * (1 - 0.5 * down) + bend * down, v + s * long * down * 0.9); P.setXYZ(n + rim * 2 + i * 6 + k, p.x, lerp(p.y, level(p.x, p.z, 0.04), down), p.z); }
      }
      cloth.computeVertexNormals();
      P.needsUpdate = R.needsUpdate = true;
    },
    dispose() { parent.remove(group); cloth.dispose(); ring.dispose(); clothM.dispose(); ringM.dispose(); },
  };
}
