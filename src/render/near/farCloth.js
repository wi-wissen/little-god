// Fixed atlas layout, indexed like the faces. Torso wraps horizontally, sleeves
// mirror at the shoulder and the shield faces +X. All distances in rest metres.
export const CLOTH = { size: 144 };
export const BODY = 1,
  SLEEVE = 2,
  SHIELD = 3,
  SKULL = 4;

export function clothWindows({ at, height }) {
  const { arm, fore, neck, hips } = at;
  return [
    null,
    { lo: 0, hi: neck[1] + height * 0.045, x: 0, z: hips[2] },
    { lo: arm[1] - height * 0.46, hi: arm[1] + height * 0.08, x: fore[0], z: fore[2] },
    { lo: 0.44, hi: 1.28, x: 0, z: 0.04 },
  ];
}

// Packed into two spare words of the existing corner texture. At the seam
// unwrap each triangle independently. The fragment shader wraps after
// interpolation, so a turn never smears a whole dress over a single triangle.
export function wrapCloth(person, out, start, stride, limbs) {
  if (!person.face || person.name.startsWith('mira-')) return;
  const { data, points, index } = person.levels[0],
    windows = clothWindows(person);
  const [cy, cz] = centre(person),
    origin = Math.round(cy * 10000) | (Math.round((cz + 0.2) * 10000) << 16);
  const sword = person.name.endsWith('-sword');
  const U = new Float32Array(points),
    V = new Float32Array(points),
    layer = new Uint8Array(points);
  const read = (i, j) => (((data[j * points + i] | (data[(j + 1) * points + i] << 8)) << 16) >> 16) * 0.0001;
  for (let i = 0; i < points; i++) {
    const dye = data[19 * points + i],
      limb = data[9 * points + i];
    if (limb === limbs.trunk && data[10 * points + i] > 125) {
      layer[i] = SKULL;
      continue;
    }
    if (dye === 1 || dye === 2 || limb > limbs.cloak || limb === limbs.legL || limb === limbs.legR) continue;
    const px = read(i, 0),
      py = read(i, 2),
      pz = read(i, 4);
    if (py > windows[BODY].hi) continue;
    // The shoulder mantle crosses both sleeves. Its painted trim follows
    // the trunk, even where an outer vertex bends along with the arm.
    const mantle = person.name === 'soldier-fjell-sword' && py > 1.18;
    const arm = !mantle && (limb === limbs.armL || limb === limbs.armR);
    const shield = sword && limb === limbs.armL && data[10 * points + i] > 235 && py < 1.27;
    const chart = shield ? SHIELD : arm ? SLEEVE : BODY;
    const { lo, hi, x, z } = windows[chart];
    const d = pz - z;
    layer[i] = chart;
    U[i] = shield ? 0.5 - d / (hi - lo) : 0.5 + Math.atan2((arm ? Math.abs(px) : px) - x, d) / (2 * Math.PI);
    V[i] = (hi - py) / (hi - lo);
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2],
      chart = layer[a];
    if (!chart || chart !== layer[b] || chart !== layer[c]) continue;
    const seam = chart !== SHIELD && Math.max(U[a], U[b], U[c]) - Math.min(U[a], U[b], U[c]) > 0.5;
    for (let k = i; k < i + 3; k++) {
      const v = index[k],
        u = U[v] + (seam && U[v] < 0.5 ? 1 : 0),
        o = start + k * stride;
      out[o + 6] =
        chart === SKULL ? origin : Math.round(Math.max(0, u) * 16384) | (Math.round(Math.max(0, Math.min(1, V[v])) * 65535) << 16);
      out[o + 7] = chart;
    }
  }
}
export function centre({ face, at, name }) {
  // Use the axis of the cranium. Move away from the back of the socket.
  const tuned = { boy: [1.133, 0], priestess: [1.55, 0.006], 'soldier-fjell-sword': [1.775, 0.029] };
  return tuned[name] ?? [face[1] - 0.008, at.neck[2]];
}
