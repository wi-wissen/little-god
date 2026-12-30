// The sun guard and the market families, after the Kambara sheets. Millimetres
// relative to the eyes of the fitted head. One skinned piece, no new material.
// The same fitting runs at both near levels and when baking the distant people.
import * as T from 'three';

const { PI, cos, sin } = Math;
const HAIR = 0, BLUE = 1, GOLD = 2, BRONZE = 3, GLASS = 4, RED = 5, WHITE = 6, OCHRE = 7;

export function fitKambari(parts, style, look) {
  const { names, eyes, look: original } = parts.extra, fine = !parts.extra.lightweight, head = names.indexOf('head'), eye = eyes[0].at[1];
  const factor = (to, from) => {
    const target = new T.Color(to).toArray(), source = new T.Color(from).toArray();
    return target.map((x, i) => x / source[i]);
  };
  const hairTone = factor(look.hair, original.hair);
  const fitted = { skinTone: factor(look.base, original.base), hairTone, ground: hairTone, ...look };
  if (style === 'helm') {
    // Replace the entire crest, including both fallbacks. Rank still unlocks
    // the mantle, finial, skirt panels and honours on the same steps.
    for (const n of Object.keys(parts)) if (/^(crest|helmet|laurel)/.test(n)) delete parts[n];
    fitted.arms = { ...original.arms, people: 'kambara' };
    fitted.ranks = { ...original.ranks, finial: [4, 10], sun: [7, 10] };
  }
  if (style === 'plaits') delete parts.jewels;
  if (look.dress === 'kambara-trader') {
    // The source apron also carries the feather pins. Retain the necklace and
    // rolled sash, replacing only the pins above them with folded cloth.
    const { index, attributes: { position } } = parts.apron, keep = [];
    for (let i = 0; i < index.count; i += 3) {
      if (position.getY(index.getX(i)) < eye - 0.079) keep.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
    }
    parts.apron.setIndex(keep);
    fitted.build = [0.202, 0.213, 0.19];
  }
  if (look.dress === 'kambara-weaver') fitted.build = [0.162, 0.18, 0.15];
  if (look.dress === 'kambara-mason') fitted.build = [0.18, 0.19, 0.16];
  if (style === 'wrap' || style === 'puffs') delete parts.braid;
  // Make room for eight swatches along the bottom of the dress (kambara.py).
  for (const g of Object.values(parts)) if (g.attributes.tone?.itemSize === 2) {
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 0.125 + uv.getY(i) * 0.875);
  }
  const pos = [], uv = [], tone = [], index = [];
  function add(g, colour, x, y, z) {
    const start = pos.length / 3, p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      pos.push((x + p.getX(i)) / 1000, eye + (y + p.getY(i)) / 1000, (z + p.getZ(i)) / 1000);
      uv.push((colour + 0.5) / 8, 1 / 16);
      tone.push(colour === GOLD || colour === BRONZE ? 4 : colour === GLASS ? 5 : 0, 0);
    }
    for (const i of g.index.array) index.push(i + start);
  }
  function finish(part) {
    const g = parts[part] = new T.BufferGeometry(), weights = new Float32Array(pos.length / 3 * 4), bones = new Uint16Array(weights.length);
    for (let i = 0; i < weights.length; i += 4) { weights[i] = 1; bones[i] = head; }
    for (const [key, a, size] of [['position', pos, 3], ['rest', pos, 3], ['uv', uv, 2], ['tone', tone, 2]]) g.setAttribute(key, new T.Float32BufferAttribute(a, size));
    g.setAttribute('skinIndex', new T.BufferAttribute(bones, 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4));
    g.setIndex(index); g.computeVertexNormals();
    pos.length = uv.length = tone.length = index.length = 0;
  }
  const ball = (c, x, y, z, w, h = w, d = w, tilt = 0, n = fine ? 8 : 5) =>
    add(new T.SphereGeometry(1, n, Math.max(3, Math.round(n * 0.58))).scale(w, h, d).rotateZ(tilt), c, x, y, z);
  const ring = (c, y, z, r, depth, width, tilt = 0, slope = 0) =>
    add(new T.TorusGeometry(r, width, fine ? 6 : 3, fine ? 28 : 10).rotateX(PI / 2 + slope).scale(1, 1, depth).rotateZ(tilt), c, 0, y, z);
  function curls(x, y, z, w, h, d, count) {
    ball(HAIR, x, y, z, w, h, d, 0, fine ? 12 : 7);
    if (!fine) return;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count, a = i * 2.4, r = Math.sqrt(1 - t * t), curl = w * (0.13 + 0.038 * sin(i * 5));
      ball(HAIR, x + w * r * sin(a), y + h * t, z + d * r * cos(a), curl, curl * 1.22, curl, a, 5);
    }
  }

  if (style === 'helm') {
    const z = original.arms.bow ? -12 : 1;
    const profile = [[116, 35], [112, 78], [94, 122], [53, 157], [14, 177], [0, 179]];
    const cap = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), fine ? 32 : 10);
    if (fine) {
      const p = cap.attributes.position;
      for (let i = 0; i < p.count; i++) if (Math.floor(i / profile.length) % 2) p.setXYZ(i, p.getX(i) * 0.92, p.getY(i), p.getZ(i) * 0.92);
    }
    add(cap.scale(1, 1, 1.1), BRONZE, 0, 0, z);
    ring(BLUE, 48, z, 114, 1.07, 20, -0.07);
    if (fine) { ring(BLUE, 69, z, 109, 1.08, 16, 0.11); ring(GOLD, 86, z, 110, 1.08, 4, 0.11); }
    ball(GOLD, 0, 55, z + 141, 15, 19, 6);
    finish('helmet');
    ball(GOLD, 0, 184, z, 16, 22, 16);
    finish('finial');
    ball(GOLD, 0, 210, z, 9);
    finish('sun');
    return fitted;
  }

  if (style === 'cap') {
    const large = look.dress === 'kambara-farmer', w = large ? 125 : 105, z = large ? 29 : 0, y = large ? 120 : 109;
    ball(BLUE, 0, y, z, w + 4, 52, w + 12, 0, fine ? 20 : 9);
    ring(BLUE, y - 25, z, w, 1.1, 14, -0.07);
    if (fine) {
      ring(GOLD, y - 36, z, w + 9, 1.11, 4, -0.07);
      ring(GOLD, y - 15, z, w + 9, 1.11, 4, -0.07);
      for (let i = 0; i < 19; i++) {
        const a = i / 19 * PI * 2;
        ball(i % 2 ? OCHRE : WHITE, (w + 14) * sin(a), y - 25 - sin(a) * 8, (w + 14) * 1.1 * cos(a) + z, 7, 10, 7, 0, 4);
      }
    }
  } else if (style === 'wrap') {
    const c = look.dress === 'kambara-trader' ? OCHRE : BLUE;
    ball(c, 0, 98, -32, 127, 95, 137, -0.18, fine ? 19 : 6);
    // Folds gathered high on one side, with a second, narrower fold turning back.
    const folds = fine ? [[54, 105, 0.18, -0.09], [87, 118, 0.23, -0.17], [126, 111, -0.27, -0.05], [158, 85, -0.32, 0.05]] : [[79, 118, 0.22, -0.14]];
    for (const [y, width, tilt, slope] of folds) {
      ring(c, y, -27, width, 1.04, 25, tilt, slope);
      if (fine) ring(y === 87 ? RED : GOLD, y + 9, -27, width + 23, 1.04, 4, tilt, slope);
    }
    ball(c, -74, 148, 51, 37, 67, 45, -0.58);
    if (fine) for (const x of [-21, 0, 21]) ball(x ? GOLD : RED, -74 + x, 148 + x * 0.6, 90, 6, 48, 5, -0.58);
  } else if (style === 'plaits') {
    ball(HAIR, 0, 125, -64, 86, 88, 85);
    for (let i = 0; i < (fine ? 5 : 2); i++) {
      const t = fine ? i : 1 + 2 * i;
      ring(HAIR, 89 + 24 * t, -64, 81 - 2 * t * t, 1.11, 14, 0.17, 0.12);
      if (fine && i % 2) for (let j = 0; j < 26; j++) {
        const a = 2 * PI * j / 26, r = 95 - 2 * t * t;
        ball(j % 3 ? GOLD : GLASS, r * sin(a), 89 + 24 * t + r * (0.17 * sin(a) - 0.12 * cos(a)), -64 + r * 1.11 * cos(a), 7, 9, 7, 0, 4);
      }
    }
  } else if (style === 'coils') curls(0, 62, 16, 87, 67, 93, 88);
  else if (style === 'puffs') for (const s of [-1, 1]) curls(s * 112, 117, -52, 74, 78, 82, 50);
  else if (style === 'silver') curls(0, 76, -7, 122, 76, 118, 70);
  else if (style === 'curls') curls(0, 89, -29, 130, 77, 120, 74);

  if (fine && ['plaits', 'puffs', 'beads', 'wrap', 'silver'].includes(style)) {
    const puffs = style === 'puffs', width = puffs ? 146 : style === 'beads' ? 111 : 91;
    for (const s of [-1, 1]) {
      const y = puffs ? 83 : 39, z = puffs ? 21 : 47;
      ball(HAIR, s * width, y - 44, z, 9, 51, 9);
      for (let i = 0; i < 6; i++) ball([GOLD, GLASS, RED][i % 3], s * width, y - 15 * i, z, 9, 10);
      ball(GOLD, s * width, y - 94, z, 13, 16, 6);
    }
  }
  if (pos.length) finish('headwear');
  return fitted;
}
