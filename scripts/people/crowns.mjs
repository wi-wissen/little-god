// Take the fitted dental arch of bake.mjs as a control surface. Each crown
// gets its own incisal edge, side bevels and contact points. The existing
// corrective shapes keep the teeth behind the lips as the jaw opens.
import * as T from 'three';
import assert from 'node:assert/strict';
import { reduce } from './reduce.mjs';
export const keepPortrait = (name) => /^(russ|flaum)$/.test(name);

export function crowns(name, source) {
  const { uv, skinIndex } = source.attributes;
  const rows = [[], []];
  for (let i = 0; i < uv.count; i++) {
    const x = uv.getX(i),
      y = uv.getY(i);
    const low = Math.abs(x * 4 - Math.round(x * 4)) > 0.1 ? 1 : 0;
    const j = Math.round(low ? (1 - y) * 5 : 3 * y),
      k = Math.round((x - low * 0.2) * 4) + 22;
    rows[low][45 * j + k] = i;
  }
  for (const row of rows) assert.equal(new Set(row.filter(Number.isInteger)).size, 180, name + ' needs its fitted 45 × 4 arch');
  const g = new T.BufferGeometry(),
    positions = [],
    coords = [],
    index = [],
    weights = [],
    bones = [];
  const shapes = source.morphAttributes.position.map(() => []);
  // The same slightly tilted incisors persist as Mira grows. The changing arch
  // comes from the fitted head. The small gap closes as her canines come in.
  const mira = /^mira-(\d+)$/.exec(name);
  const young = mira ? Math.max(0, Math.min(1, (15 - Number(mira[1])) / 6)) : 0;
  let seed = 123;
  for (const c of mira ? 'mira' : name) seed = Math.imul(seed, 31) + c.charCodeAt(0);
  const jitter = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;
  // A moustache hides the top row in a shallow speaking pose.
  const closeUp = keepPortrait(name) || !!mira || name === 'soldier-fjell-sword' || name === 'priestess';
  const drop = name === 'soldier-fjell-sword' ? 0.0038 : name === 'priestess' ? 0.0003 : mira ? 0.0011 - young * 0.0004 : 0.0013;
  for (const low of [0, 1]) {
    const row = rows[low],
      sign = low ? -1 : 1;
    const widths = low ? [0.171, 0.181, 0.207, 0.222, 0.219] : [0.234, 0.188, 0.196, 0.197, 0.185];
    for (const side of [-1, 1]) {
      let left = 0;
      for (const [tooth, width] of widths.entries()) {
        const base = positions.length / 3,
          lean = jitter() * 0.00033,
          yaw = jitter() * 0.00022;
        const height = jitter() * 0.00021 + [0, 0.00115, 0.0005, 0.0012, 0.0014][tooth] * (low ? 0.55 : 1);
        for (const [j, h] of [0, 0.12, 0.52, 1].entries()) {
          for (const [i, s] of [-1, -0.67, 0, 0.67, 1].entries()) {
            const edge = Math.abs(s),
              gap = closeUp ? 0.004 + 0.055 * (1 - h) ** 4 + 0.038 * h ** 3 : 0.014 + 0.052 * (1 - h) ** 4 + 0.12 * h ** 3;
            const spacing = tooth === 0 && !low ? young * 0.009 * (1 - s) * 0.5 : 0;
            const x = side * (left + spacing + width * (0.5 + s * 0.5 * (1 - gap)));
            const u = 22 * (1 + x),
              v = 3 * h,
              a = Math.min(43, Math.floor(u)),
              b = Math.min(2, Math.floor(v));
            const j0 = a + 45 * b,
              du = u - a,
              dv = v - b;
            const sample = (attr, out) => {
              for (let k = 0; k < 3; k++) {
                const get = (d) => attr.array[3 * row[j0 + d] + k];
                out.push((1 - dv) * ((1 - du) * get(0) + du * get(1)) + dv * ((1 - du) * get(45) + du * get(46)));
              }
            };
            sample(source.attributes.position, positions);
            shapes.forEach((shape, k) => sample(source.morphAttributes.position[k], shape));
            // Remove the old periodic scallop before shaping the new edge.
            const scallop = (k) => Math.abs(Math.sin((k * Math.PI) / 4 + (low ? 0.6 : 0))) * 0.0009 - 0.0008;
            const oldEdge = (1 - du) * scallop(a - 22) + du * scallop(a - 21);
            const tip =
              tooth === 2
                ? closeUp
                  ? 0.0015 * edge ** 1.65 - 0.00047 + 0.00075 * young
                  : 0.00195 * edge - 0.0008
                : closeUp
                  ? 0.00142 * edge ** 3
                  : 0.00083 * edge ** 4;
            const p = positions.length;
            positions[p - 3] += lean * h;
            positions[p - 2] += (sign * (oldEdge + height + tip + lean * s) - drop * (1 - x * x)) * (1 - h);
            positions[p - 1] += -0.00015 - (closeUp ? 0.00065 : 0.0009) * edge ** 3 + s * yaw - 0.00038 * (1 - h) ** 5;
            coords.push(side * (tooth + 0.5 + 0.498 * s), low ? -h - 0.05 : h);
            weights.push(1, 0, 0, 0);
            if (skinIndex) bones.push(skinIndex.getX(0), 0, 0, 0);
            if (i && j) {
              const d = base + j * 5 + i;
              if (sign * side > 0) index.push(d - 6, d - 5, d - 1, d - 5, d, d - 1);
              else index.push(d - 6, d - 1, d - 5, d - 5, d - 1, d);
            }
          }
        }
        left += width;
      }
    }
  }
  g.setIndex(index);
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(coords, 2));
  // Advisor heads are attached rigidly and have no vertex weights.
  if (skinIndex) {
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(bones, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
  }
  g.computeVertexNormals();
  g.morphTargetsRelative = true;
  g.morphAttributes.position = shapes.map((shape) => new T.Float32BufferAttribute(shape, 3));
  return g;
}

export function fitMouth(name, full, near, fullExtra, nearExtra) {
  if (keepPortrait(name)) return;
  assert.deepEqual(fullExtra.names, nearExtra.names);
  assert.deepEqual(fullExtra.joints, nearExtra.joints);
  assert.deepEqual(fullExtra.moves, nearExtra.moves);
  if (!fullExtra.crowns) full.teeth = crowns(name, full.teeth);
  fullExtra.crowns = nearExtra.crowns = true;
  near.teeth = full.teeth;
  if (name.startsWith('mira-')) {
    // At 24 and 27 the larger hairstyle leaves less room for the face.
    // These limits include the open mouth in the 27k budget.
    const target = Number(name.slice(5)) >= 24 ? 3359 : 4100;
    near.face = full.face.clone();
    near.face.setIndex(reduce(full.face, target, fullExtra.moves));
  }
  if (name.startsWith('soldier-')) {
    for (const k of ['face', 'maw', 'lashes']) near[k] = full[k];
    nearExtra.lightweight = true;
  }
}
