// Small things that are only seen from close by: locks of hair, buckles, pouches, necklaces, laces, seams.

const HEAD = { limb: 2 }, TORSO = { limb: 1 }, { sin, cos, PI, max } = Math, lerp = (a, b, k) => a + (b - a) * k;

/** Locks along the forehead and temples; the hood swallows them. P places a point of a normal head. */
export function locks(k, w, P) {
  const { type, people, v } = w, bare = type === 'child' ? v : people === 'ash' ? true : type === 'archer' ? people === 'lindra' : people === 'fjell' ? v || type === 'woman' : people === 'seidin' && v === 1, band = !bare; // hair comes out from under a hat
  const parting = [0.35, -0.3, 0, 0.6][v], fringe = type === 'child' ? 0.03 : [0.018, 0.008, 0.026, 0.014][v], n = type === 'elder' ? 8 : 11, inside = [P(0, 1.68, -0.02), P(0, 1.67, -0.02), P(0, 1.66, -0.02), P(0, 1.65, -0.02)];
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1)) * 2 - 1, a = u * 1.12, from = lerp(a, parting, 0.55), wild = sin(i * 7.3 + w.v * 2) * (type === 'child' ? 2 : 1), side = Math.sign(a - parting) || 1, low = 1.7 - fringe * (1 - 0.35 * Math.abs(u)) - 0.05 * max(0, Math.abs(u) - 0.5) * 2 + wild * 0.004, end = a + side * 0.13 + wild * 0.05;
    const at = (b, y, r) => P(sin(b) * 0.079 * r, y, cos(b) * 0.0965 * r - 0.006);
    k.rope([...(band ? [at(lerp(from, a, 0.7), 1.722, 0.8), at(lerp(from, a, 0.8), 1.712, 0.98)] : [at(from, 1.742, 0.62), at(lerp(from, a, 0.6), 1.733, 0.93)]), at(lerp(a, end, 0.4), lerp(band ? 1.7 : 1.72, low, 0.35), 1.1), at(end, low, 1.075)], [0.011, 0.0135, 0.0115, 0.002].map((r) => r * (w.head ?? 1)), 'hair', HEAD, { n: 3, evil: inside, kind: 5 });
  }
}

/** Hair that stands up. */
export function tuft(k, base, tip, r, inside) {
  const mid = base.map((x, i) => (x + tip[i]) / 2 + (i === 1 ? r * 0.35 : 0));
  if (k.fine) k.rope([base, mid, tip], [r * 0.7, r * 0.5, 0.002], 'hair', HEAD, { n: 4, evil: [inside, inside, inside], kind: 5 });
  else k.shape([[base[0] - r, base[1], base[2]], [base[0] + r, base[1], base[2]], tip].map((v) => ({ v, e: inside, paint: 'hair' })), [0, 1, 2], HEAD);
}

/** Sole and strap. */
export function shoe(k, x, o) {
  k.sheet(4, 1, (u, q) => { const a = u * PI * 2 + PI / 4, y = q ? 0 : 0.02; return [[x + sin(a) * 0.063, y, 0.036 + cos(a) * 0.126], [x + sin(a) * 0.063, y, 0.036 + cos(a) * 0.126 * (cos(a) > 0 ? 1.27 : 1)]]; }, 'dark', o);
  k.rope([[-0.058, 0.03], [-0.04, 0.073], [0, 0.09], [0.04, 0.073], [0.058, 0.03]].map(([dx, y]) => [x + dx, y, 0.052]), [0.009, 0.01, 0.01, 0.01, 0.009], 'leather', o, { n: 3 });
}

/** Two brushes under the nose that leave the lips free. */
export function moustache(k, P) {
  for (const s of [1, -1]) k.rope([[0.001, 1.577, 0.1035], [0.01, 1.5765, 0.103], [0.02, 1.574, 0.0975], [0.03, 1.5735, 0.0875]].map(([x, y, z]) => P(s * x, y, z)), [0.0026, 0.0042, 0.0036, 0.001], 'beard', HEAD, { n: 5, kind: 9 });
}

/** A feather or spike with a quill, bent a little. */
export function plume(k, base, mid, tip, evilTip, paint, o) {
  const n = 5, width = [0.3, 0.85, 1.05, 0.95, 0.6, 0], verts = [], tris = [];
  for (let i = 0; i <= n; i++) for (const s of [-1, 0, 1]) {
    const t = i / n, bend = 0.05 * sin(t * PI), at = (to) => base.map((q, c) => lerp(q, to[c], t) + mid[c] * s * width[i] + (c === 2 ? (s ? -0.004 : 0.003) - bend : 0));
    verts.push({ v: at(tip), e: at(evilTip), paint: i === n ? 'tip' : paint, f: [5, s * 0.02, t, 0] });
  }
  for (let i = 0; i < n; i++) for (const c of [0, 1]) { const a = i * 3 + c; tris.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
  k.shape(verts, tris, o);
}

/** Belts, bags, chains and laces. */
export function adorn(k, w) {
  const { type, people, v } = w, c = w.chest, h = w.hips, b = w.bust ?? 0, sash = people === 'seidin' || people === 'ash';
  if (!sash && type !== 'crew' && type !== 'priest') {
    // Buckle: a frame with a tongue
    const z = 0.1145 * h + b, y = 0.992;
    for (const [x, yy, sx, sy] of [[0, 0.021, 0.026, 0.005], [0, -0.021, 0.026, 0.005], [0.022, 0, 0.005, 0.025], [-0.022, 0, 0.005, 0.025], [0.006, 0, 0.018, 0.004]]) k.add(k.box, 'gold', TORSO, [x, y + yy, z], [0, 0, 0], [sx * 2, sy * 2, 0.008]);
    // Pouch at the hip
    if (type !== 'child' && type !== 'swordsman') k.tube([[0.985, 0.02, 0.013, 0.105 * h, 0.103 * h], [0.965, 0.034, 0.022, 0.112 * h, 0.108 * h], [0.925, 0.04, 0.027, 0.115 * h, 0.112 * h], [0.9, 0.022, 0.015, 0.115 * h, 0.111 * h]], 'leather', TORSO, { n: 5, cap: true });
  }
  if (type === 'child') { // kerchief with a knot, a patch pocket
    k.tube([[1.485, 0.07, 0.068], [1.425, 0.115, 0.1]], 'fruit', TORSO, { n: 5, by: 1 });
    k.add(k.bead, 'fruit', TORSO, [0.015, 1.432, 0.098], [0, 0, 0], [0.026, 0.02, 0.016]);
    k.sheet(1, 1, (u, q) => { const y = 0.83 - q * 0.1; return [[-0.1 + u * 0.075, y, 0.142 + q * 0.02 + u * 0.022]]; }, 'fruit', { limb: 7, y: w.hem < 0.4 ? 0 : 1, kind: 4 });
  }
  if (type === 'woman' && people !== 'ash') { // beads around the neck
    const n = 7; for (let i = 0; i < n; i++) { const u = (i / (n - 1)) * 2 - 1, a = u * 1.25, y = 1.452 - 0.055 * cos(u * PI * 0.5) ** 2; k.add(k.bead, i === 3 ? 'ice' : i % 2 ? 'gold' : 'fruit', TORSO, [sin(a) * 0.082, y, 0.012 + cos(a) * lerp(0.078, 0.092, cos(u * PI * 0.5)) + b * 0.5], [0, 0, 0], i === 3 ? 0.0135 : 0.0095); }
  }
  if (w.boots && w.hem > 0.3) for (const s of [1, -1]) for (const y of type === 'swordsman' ? [0.2] : [0.15, 0.26]) k.tube([[y + 0.012, 0.047 + (y - 0.1) * 0.05, 0.05 + (y - 0.1) * 0.05, s * 0.09, -0.01], [y - 0.012, 0.045 + (y - 0.1) * 0.05, 0.048 + (y - 0.1) * 0.05, s * 0.09, -0.01]], 'leather', { limb: s > 0 ? 5 : 6 }, { n: 4 });
}
