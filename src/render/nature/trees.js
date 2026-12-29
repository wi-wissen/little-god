// Trees. Good: full crowns of twigs; evil: bare claws on a twisted trunk with a few withered leaves and beards of moss.

import * as T from 'three';
import { FOREST, PLANTED, TREE_SPECIES } from '../../sim/data/nature.js';
import { clamp, seeded, ss } from '../kit/random.js';
import { Sketch } from './sketch.js';
import { outward } from './ground.js';
import { hue, tinted } from './leaves.js';
import { foliage } from './material.js';

const { cos, sin, PI } = Math, tint = new T.Color(), UP = new T.Vector3(0, 1, 0), q2 = new T.Quaternion();
export const SPECIES = TREE_SPECIES;
// The index seeds the model. Keep the existing order when adding trees.
export const KINDS = [...FOREST, 'spruce', 'spruceSnow', 'birch', 'cherry', 'willow', 'char', ...PLANTED];
export const VARIANTS = 2;
/** The second variant is the first one turned by this angle, slimmer and taller; far forms exist only for the first. */
export const SPIN = 1.1;

// blobs: [x, y, z, radius, height radius] of the crown. claw(i, t, r): evil branch as a path from the trunk, t = direction.
const SPEC = {
  oak: {
    trunk: [3.4, 0.42], leaf: '#84aa48', bark: '#5b4632', cell: 'broad', cards: 165, size: 0.72, sway: 0.13,
    blobs: [[0, 5.5, 0, 2.5, 1.9], [1.8, 4.9, 0.6, 1.7, 1.3], [-1.7, 5, -0.7, 1.8, 1.4], [0.2, 6.6, -0.3, 1.7, 1.2], [-0.3, 4.7, 1.7, 1.5, 1.2]],
    evilTop: 2.9, claws: 6, claw: (i, t, r) => [[0, 2.4 + i * 0.12, 0], [cos(t) * 1.5, 3.4 + r, sin(t) * 1.5], [cos(t) * 2.7, 4.5 + r, sin(t) * 2.7], [cos(t + 0.35) * 2.2, 5.9 + r * 0.8, sin(t + 0.35) * 2.2]],
  },
  pine: {
    trunk: [7.9, 0.36], leaf: '#4c8a68', bark: '#7a4f38', cell: 'needle', cards: 150, size: 0.78, sway: 0.16, bend: 0.5, lie: 1,
    blobs: [[0, 9.2, 0, 3.1, 0.75], [2.4, 8.9, 1.1, 2, 0.5], [-2.4, 8.95, -0.9, 2.1, 0.55], [0.3, 9.4, -1.9, 2, 0.5], [-0.5, 8.85, 2.4, 2, 0.5]],
    // A thin, ragged and flat crown, no branch as long as the other
    evilTop: 7.6, claws: 6, claw: (i, t, r) => { const y = 4.4 + i * 0.6, w = [1.5, 2.6, 1.2, 3, 1.9, 2.4][i % 6]; return [[0, y, 0], [cos(t) * w * 0.45, y + 0.5, sin(t) * w * 0.45], [cos(t + 0.2) * w * 0.8, y + 0.75 + r * 0.5, sin(t + 0.2) * w * 0.8], [cos(t + 0.05) * w * 1.2, y + 1.15 + r * 0.6, sin(t + 0.05) * w * 1.2]]; },
  },
  olive: {
    trunk: [1.5, 0.46], leaf: '#b6c3a4', bark: '#756552', cell: 'olive', cards: 150, size: 0.5, sway: 0.08, gnarl: 0.11,
    blobs: [[0.9, 3.1, 0.2, 1.35, 0.95], [-0.95, 2.9, -0.2, 1.35, 0.9], [0.1, 3.7, -0.3, 1.2, 0.7], [0, 2.8, 1, 1.05, 0.75]],
    // Crouching, all fingers reach to one side
    evilTop: 1.5, claws: 6, claw: (i, t, r) => { const u = -1.1 + i * 0.44, l = 2.4 + (i % 3) * 0.5, h = 1.9 + (i % 2) * 0.75; return [[0, 1.2 + i * 0.06, 0], [cos(u + 2.4) * 0.5, h + 0.2, sin(u + 2.4) * 0.5], [cos(u) * l * 0.55, h + 0.75 + r * 0.5, sin(u) * l * 0.55], [cos(u) * l, h - 0.5 + r, sin(u) * l]]; },
  },
  cypress: {
    trunk: [9.2, 0.26], leaf: '#3f7140', bark: '#54432f', cell: 'cypress', cards: 170, size: 0.52, sway: 0.2, stand: 1,
    blobs: [[0, 2.3, 0, 0.85, 1.5], [0, 4.3, 0, 0.98, 1.9], [0, 6.4, 0, 0.8, 1.9], [0, 8.4, 0, 0.5, 1.6], [0, 9.8, 0, 0.2, 0.9]],
    // A hooked spear with thorns
    evilTop: 7.4, hook: 1.9, claws: 7, claw: (i, t, r) => { const y = 1.7 + i * 0.8, w = 1.35 - i * 0.12; return [[0, y, 0], [cos(t) * w * 0.5, y + 0.1, sin(t) * w * 0.5], [cos(t) * w, y + 0.45, sin(t) * w], [cos(t) * w * 1.05, y + 1.2 + r * 0.4, sin(t) * w * 1.05]]; },
  },
};

// Tiers that droop; evil: a mast with ribs that hang like a fish bone
const SPRUCE = {
  trunk: [8.6, 0.3], leaf: '#3f6b48', bark: '#5a4638', cell: 'needle', cards: 165, size: 0.74, sway: 0.14, droop: 0.55, hollow: 1,
  blobs: [[0, 1.9, 0, 2.15, 0.42], [0, 3.3, 0, 1.85, 0.42], [0, 4.7, 0, 1.5, 0.42], [0, 6.1, 0, 1.15, 0.42], [0, 7.4, 0, 0.8, 0.4], [0, 8.6, 0, 0.42, 0.5], [0, 9.5, 0, 0.12, 0.35]],
  evilTop: 7.8, claws: 7, claw: (i, t, r) => { const y = 7 - i * 0.8, w = 0.7 + i * 0.24; return [[0, y, 0], [cos(t) * w * 0.7, y + 0.15, sin(t) * w * 0.7], [cos(t) * w, y - 0.6, sin(t) * w], [cos(t) * w * 0.9, y - 1.7 - r, sin(t) * w * 0.9]]; },
};
Object.assign(SPEC, {
  spruce: SPRUCE, spruceSnow: { ...SPRUCE, snow: 1 },
  // A forked umbrella. Low, almost horizontal sprays break apart into an uneven comb.
  acacia: {
    trunk: [3.1, 0.39], leaf: '#849a42', sun: '#f9df7a', bark: '#65412c', cell: 'olive', cards: 152, size: 0.76, sway: 0.11, bend: 0.24, lie: 1, elbows: 1,
    blobs: [[0, 5.4, 0, 2.45, 0.72], [2.55, 4.65, 0.8, 1.95, 0.5], [-2.4, 4.8, -0.75, 2.05, 0.53], [0.55, 4.9, -2.35, 1.8, 0.53], [-0.9, 4.55, 2.25, 1.95, 0.48]],
    evilTop: 2.55, claws: 5, claw: (i, t, r) => [[0, 1.7 + i * 0.16, 0], [cos(t) * 1.2, 2.4 + r, sin(t) * 1.2], [cos(t + 0.3) * 2.1, 2.45 + r, sin(t + 0.3) * 2.1], [cos(t) * 2.9, 3.65 + r, sin(t) * 2.9]],
  },
  // A swollen water-storing bole with thick elbows carrying two shelves of foliage.
  baobab: {
    trunk: [6.5, 1.32], leaf: '#66873d', sun: '#dfcf70', bark: '#a16e51', cell: 'broad', cards: 149, size: 0.78, sway: 0.07, bottle: 1, elbows: 1,
    blobs: [[0, 9.4, -0.2, 2.3, 0.98], [2.8, 7.65, 0.55, 1.85, 0.86], [-2.7, 7.65, -0.65, 1.95, 0.84], [0.7, 8.6, -2.45, 1.75, 0.9], [-0.9, 8.2, 2.5, 1.8, 0.84], [1.65, 9.1, 1.7, 1.6, 0.78], [-1.6, 9, -1.65, 1.65, 0.8]],
    evilTop: 5.2, claws: 7, claw: (i, t, r) => [[0, 3.8 + i * 0.2, 0], [cos(t) * 1.45, 5.6 + r, sin(t) * 1.45], [cos(t + 0.2) * 2.6, 5.75 + r, sin(t + 0.2) * 2.6], [cos(t + 0.3) * 3.1, 7.35 + r, sin(t + 0.3) * 3.1]],
  },
  // White and light; evil: long whips that point to the sky
  birch: {
    trunk: [6.6, 0.2], leaf: '#93ae55', sun: '#f4eda4', bark: '#e9e4d8', cell: 'broad', cards: 135, size: 0.56, sway: 0.22, bend: 0.3,
    blobs: [[0, 6.2, 0, 1.45, 1.9], [0.8, 5, 0.3, 1.1, 1.3], [-0.75, 4.8, -0.4, 1.1, 1.3], [0.1, 7.9, 0, 0.8, 1]],
    evilTop: 4.6, claws: 6, claw: (i, t, r) => [[0, 2.6 + i * 0.35, 0], [cos(t) * 0.9, 3.7 + i * 0.3, sin(t) * 0.9], [cos(t) * 1.25, 5 + i * 0.25, sin(t) * 1.25], [cos(t + 0.2) * 0.95, 6.4 + r, sin(t + 0.2) * 0.95]],
  },
  // Low and wide, a cloud in pink; evil: a crown of thorns
  cherry: {
    trunk: [2.5, 0.36], leaf: '#ef9fba', sun: '#fff1f3', bark: '#573f3c', cell: 'broad', cards: 170, size: 0.7, sway: 0.12, gnarl: 0.05,
    blobs: [[0, 5, 0, 2.3, 1.5], [2.1, 4.3, 0.7, 1.7, 1.1], [-2, 4.5, -0.6, 1.75, 1.1], [0.3, 5.9, -0.4, 1.35, 1], [-0.4, 4.1, 2, 1.6, 1], [0.6, 4.2, -2, 1.5, 0.95]],
    evilTop: 2.1, claws: 7, claw: (i, t, r) => [[0, 1.7 + i * 0.08, 0], [cos(t) * 1.9, 2.6 + r, sin(t) * 1.9], [cos(t + 0.35) * 3, 3.8 + r, sin(t + 0.35) * 3], [cos(t + 0.9) * 2.4, 4.7 + r * 0.6, sin(t + 0.9) * 2.4]],
  },
  // Curtains of leaves; evil: whips that drag over the ground
  willow: {
    trunk: [3.6, 0.44], leaf: '#8fae62', sun: '#f1f0a8', bark: '#64543f', cell: 'strand', cards: 150, size: 0.52, tall: 2, sway: 0.2, hang: 1, gnarl: 0.06,
    blobs: [[0, 6, 0, 2.1, 1.6], [1.5, 4.7, 0.6, 1.9, 1.9], [-1.5, 4.8, -0.5, 1.9, 1.9], [-0.3, 4.6, 1.7, 1.7, 1.8], [0.4, 4.7, -1.7, 1.7, 1.8]],
    evilTop: 3.4, claws: 7, claw: (i, t, r) => [[0, 3 + i * 0.05, 0], [cos(t) * 1.3, 4.5 + r, sin(t) * 1.3], [cos(t) * 2.4, 3.2 + r, sin(t) * 2.4], [cos(t + 0.2) * 2.7, 0.5 + r * 0.4, sin(t + 0.2) * 2.7]],
  },
  // Burnt long ago, some twigs are green again; evil: bent like a finger that beckons
  char: {
    trunk: [6.4, 0.3], leaf: '#8c8148', sun: '#d8b878', bark: '#3b322c', cell: 'olive', cards: 26, size: 0.42, sway: 0.05, bend: 0.35, gnarl: 0.06,
    blobs: [[1.3, 6.4, 0.4, 0.75, 0.5], [-1.2, 5.6, -0.5, 0.7, 0.45], [0.2, 7.6, -0.7, 0.7, 0.45], [-0.3, 6.6, 1.2, 0.6, 0.4]],
    evilTop: 4.3, hook: 2.3, claws: 5, claw: (i, t, r) => { const y = 1.5 + i * 0.6, w = 1.7 - i * 0.2; return [[0, y, 0], [cos(t) * w * 0.6, y + 0.5, sin(t) * w * 0.6], [cos(t) * w, y + 0.2, sin(t) * w], [cos(t) * w * 1.2, y - 0.8 + r, sin(t) * w * 1.2]]; },
  },
});

/** Height of a full-grown tree (good form), for poses. */
export const treeHeight = (species) => { const [, y, , , ry] = SPEC[species].blobs.reduce((a, b) => (b[1] + b[4] > a[1] + a[4] ? b : a)); return y + ry; };

const EVIL_BARK = '#4c4137', WEATHERED = '#67594a';

/** @param {string} species @param {number} [variant] 0 or 1 @param {'near'|'far'|'plain'} [detail] plain: the far form of phones */
export function treeModel(species, variant = 0, detail = 'near') {
  const S = SPEC[species], near = detail === 'near', plain = detail === 'plain', { rr } = seeded(101 + KINDS.indexOf(species) * 977 + variant * 31), sk = new Sketch(), bark = S.cell === 'needle' ? 'needle' : 'broad';
  const [height, radius] = S.trunk, wide = variant ? 0.88 : 1, tall = variant ? 1.05 : 0.98, spin = variant * SPIN;
  const blobs = S.blobs.map(([x, y, z, r, h]) => [(x * cos(spin) - z * sin(spin)) * wide + rr(-0.15, 0.15) * r * (x ? 1 : 0.2), y * tall, (x * sin(spin) + z * cos(spin)) * wide, r * rr(0.94, 1.06) * wide, h]);
  const top = blobs.reduce((m, b) => Math.max(m, b[1] + b[4]), 0), sway = (p) => S.sway * ss(height * 0.25, top, p.y);

  // Trunk
  const segs = near ? 6 : plain ? 2 : 3, lean = rr(0, 6.3), good = [], evil = [], gr = [], er = [];
  const spine = (y) => { const k = y / S.evilTop, w = Math.min(1, k * 2) * (0.2 + height * 0.022), h = S.hook ? S.hook * k ** 4 : 0; return [cos(k * 5 + lean) * w + cos(lean) * h, y - h * 0.35, sin(k * 5 + lean) * w + sin(lean) * h]; };
  for (let j = 0; j <= segs; j++) {
    const k = j / segs, b = (S.bend ?? 0.15) * sin(k * PI) + (S.gnarl ?? 0) * sin(j * 2.3), taper = S.bottle ? 1.1 - 1.04 * k ** 3 : 1 - k * 0.6;
    good.push([cos(lean) * b, k * height * tall, sin(lean) * b]);
    gr.push(radius * (j ? taper : 1.45) * (S.gnarl && j % 2 ? 1.2 : 1));
    evil.push(spine(k * S.evilTop));
    er.push(radius * (j ? (1 - k * (S.hook ? 0.95 : 0.55)) * (j % 2 ? 1.2 : 0.85) : 1.8));
  }
  sk.limb({ path: good, r: gr, evil: { path: evil, r: er, twist: 0.55 }, n: near ? 7 : plain ? 3 : 4, c: S.bark, ec: EVIL_BARK, tip: S.hook ? WEATHERED : EVIL_BARK, sway, bark });

  // The foot of a large baobab spreads out in ribs, with the tips buried in the earth.
  if (near && S.bottle) for (let i = 0; i < 4; i++) {
    const t = lean + i * PI / 2, at = (d, y) => [cos(t) * d, y, sin(t) * d];
    const path = [at(0.86, 2.6), at(1.59, 0.62), at(2.38, -0.25)];
    sk.limb({ path, r: [0.36, 0.49, 0.1], n: 3, c: S.bark, ec: EVIL_BARK, bark });
  }

  // Branches: carry the crown when good, claws when evil
  const n = near ? S.claws : 3, claws = [];
  for (let i = 0; i < n; i++) {
    const b = blobs[i % blobs.length], from = [0, Math.min(height * 0.82 * tall, b[1] * 0.75), 0], t = (i / n) * PI * 2 + spin + rr(-0.3, 0.3), path = [0, 1, 2, 3].map((j) => { const k = j / 3; return [b[0] * k, from[1] + (b[1] - from[1]) * k, b[2] * k]; });
    // The branch rises from the shoulder, then reaches out and turns up at the tip.
    if (S.elbows) {
      path[1][1] += (b[1] - from[1]) * 0.17;
      path[2][0] = b[0] * 0.91; path[2][2] = b[2] * 0.91;
    }
    const e = S.claw(near ? i : i * 2, t, rr(-0.35, 0.5)), base = spine(Math.min(S.evilTop, e[0][1]));
    e.forEach((p, j) => { const k = 1 - j / 4; p[0] += base[0] * k; p[2] += base[2] * k; });
    const w = radius * 0.42, ew = radius * (S.hook ? 0.34 : 0.46);
    const cut = (l) => (plain ? [l[0], l[1], l[3]] : l);
    sk.limb({ path: cut(path), r: cut([w, w * 0.7, w * 0.45, 0.02]), evil: { path: cut(e), r: cut([ew, ew * 0.8, ew * 0.5, 0.012]), twist: 0.5 }, n: near ? 4 : plain ? 2 : 3, c: S.bark, ec: EVIL_BARK, tip: WEATHERED, sway, bark });
    claws.push(e.map((p) => new T.Vector3(...p)));
  }
  // Beards of moss under the claws, nothing of them when good
  const beards = near ? 1 : 0, turn = new T.Quaternion(), dir = new T.Vector3(), side3 = new T.Vector3();
  claws.forEach((_, i) => {
    const { rr } = seeded(3 + i); // its own dice: the crown stays as it is
    const home = new T.Vector3(...blobs[i % blobs.length].slice(0, 3));
    for (let k = 0; k < beards; k++) {
      const u = 1.15 + rr(0, 1.2), j = Math.min(2, Math.floor(u)), wide = (0.09 + radius * 0.16) * rr(0.8, 1.2), place = claws[i][j].clone().lerp(claws[i][j + 1], u - j);
      place.y -= wide * 1.75;
      sk.card({ at: home, size: 0, tall: 2, q: turn.setFromAxisAngle(UP, rr(0, 3)), cell: 'lichen', c: S.leaf, e: place, es: wide, ec: hue('#6c7040'), sway: 0.03, foot: 0.07, tint: 0 });
    }
  });

  // Fine bare branches along the claws, hidden in the good crown
  if (near) claws.forEach((claw, i) => {
    const home = new T.Vector3(...blobs[i % blobs.length].slice(0, 3)), q = new T.Quaternion(), way = new T.Vector3(), { rr } = seeded(7 + i);
    for (let k = 0; k < (S.claws > 6 ? 1 : 4); k++) {
      const u = 1 + k * 0.5, j = Math.min(2, Math.floor(u)), a = rr(0, 6.3), size = rr(0.32, 0.5) * (0.6 + height * 0.09);
      way.copy(claw[j + 1]).sub(claw[j]).normalize().add(side3.set(cos(a) * 0.8, 0.45, sin(a) * 0.8)).normalize();
      q.setFromUnitVectors(UP, way);
      sk.card({ at: home, size: 0, q, cell: 'olive', c: S.leaf, e: claw[j].clone().lerp(claw[j + 1], u - j).addScaledVector(way, size * 0.94), es: size, ec: hue('#6b4c30'), sway: 0.05, foot: 0, tint: 0 });
    }
  });

  // Crown of leaf cards on the surface of the blobs
  const cards = near ? Math.round(S.cards * 1.45) : Math.round(S.cards * (plain ? 0.24 : 0.36)), cardSize = S.size * 1.12 * (near ? 1 : plain ? (S.stand ? 1.85 : 2) : 1.95), q = new T.Quaternion();
  // Far cards are larger, therefore they sit further inside: same outline
  const inset = (cardSize - S.size) * 0.55, low = Math.min(...blobs.map((b) => b[1] - b[4]));
  const weights = blobs.map((b) => b[3] * (b[3] + b[4])), sum = weights.reduce((a, b) => a + b, 0);
  let i = 0;
  const mid = new T.Vector3(), face = new T.Matrix4(), side = new T.Vector3(), up = new T.Vector3(), out = new T.Vector3(), WHITE = new T.Color('#eef4fa');
  blobs.forEach((b, bi) => {
    const R = Math.max(0.12, b[3] - inset), H = S.lie ? b[4] : Math.max(0.3, b[4] - inset), share = Math.max(S.hollow && !near ? 1 : 3, Math.round((cards * weights[bi]) / sum)), own = cardSize * (S.hollow ? Math.min(1, 0.3 + b[3] * 0.42) : 1);
    for (let k = 0; k < share; k++, i++) {
      const y = 1 - (2 * (k + 0.5)) / share, t = i * 2.39996, s = Math.sqrt(1 - y * y), v = new T.Vector3(cos(t) * s, y, sin(t) * s), f = S.hollow ? Math.sqrt(rr(0.12, 1.05)) : rr(0.74, 1.04);
      const at = new T.Vector3(b[0] + v.x * R * f, b[1] + v.y * H * f, b[2] + v.z * R * f), a = t + rr(-0.5, 0.5);
      mid.set(b[0], b[1] - H * 0.3, b[2]);
      if (S.droop || S.hang) {
        // Fir branches slope outwards, strands of a willow hang around the crown
        const d = S.hang ? PI / 2 - rr(0, 0.25) : S.droop + rr(-0.25, 0.25), k = S.hang ? -1 : 1;
        side.set(sin(a) * k, 0, -cos(a) * k); up.set(k * cos(a) * cos(d), -k * sin(d), k * sin(a) * cos(d)); out.crossVectors(side, up);
        q.setFromRotationMatrix(face.makeBasis(side, up, out));
      } else outward(q, v, S.stand ? rr(0.05, 0.4) : S.lie && !near ? 0.15 + 1.1 * (1 - Math.abs(v.y)) : rr(0.15, 0.85), S.stand ? 0 : rr(0, 6));
      let c = sunny(S.leaf, v.y * 0.5 + 0.5 + rr(-0.12, 0.12), (at.y - low) / (top - low), S.sun);
      if (S.snow) c = tint.fromArray(c).lerp(WHITE, 0.92 * ss(-0.35, 0.45, v.y + rr(-0.35, 0.35) * (near ? 1 : 0.4))).toArray();
      // Some twigs are left when evil, on the outer half of the claws
      const claw = claws[i % claws.length], u = rr(1.2, 2.98), j = Math.min(2, Math.floor(u)), e = claw[j].clone().lerp(claw[j + 1], u - j), es = i % (near ? 5 : 3) ? 0 : (near ? 0.62 : 0.4) * cardSize;
      if (es && S.hang) { turn.setFromAxisAngle(UP, a); e.y -= es * 1.9; } else if (es) {
        outward(turn, side3.set(cos(a), 0.3, sin(a)).normalize(), 0.5, a); dir.copy(claw[j + 1]).sub(claw[j]).normalize().addScaledVector(side3, 0.7).normalize();
        turn.premultiply(q2.setFromUnitVectors(up.set(0, 1, 0).applyQuaternion(turn), dir)); e.addScaledVector(dir, es * 0.92);
      }
      sk.card({ at, size: own * rr(0.85, 1.1), tall: (S.tall ?? 1) * ((S.hang || S.lie) && !near ? (S.lie ? 0.5 : 0.6) : 1), q, round: mid, cell: S.cell, c: tinted(S.cell, c), low: 0.72, ec: hue('#6b4c30'), e, es, eq: turn, sway: sway(at) });
    }
  });
  return { parts: [{ geometry: sk.build(), material: foliage() }] };
}
/** Leaf colour: deep below, light and warm where the sun falls. up: side of the blob, high: height in the crown, 0 … 1 */
function sunny(leaf, up, high, sun = '#f2ee9a') {
  const k = clamp(up * 0.55 + high * 0.45), c = new T.Color(leaf);
  return c.multiplyScalar(0.62 + 0.85 * k).lerp(tint.set(sun), 0.2 * ss(0.55, 1, k)).toArray();
}
