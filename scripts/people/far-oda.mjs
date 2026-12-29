// Oda in the distance. Profiles in mm in the straight pose of human-oda-1.
// Keep the hem, waist, kerchief and cuffs as continuous edges even at 220 triangles.
// Both sides of the story use the same points and the game's existing face picture.
import { LIMB } from '../../src/render/near/farFile.js';
import { DYE } from './far-colour.mjs';
import { profiles } from './far-profiles.mjs';

const palette = {
  skin: ['d98c62', 'd99d7e'], hair: ['c6a596', 'b99f9b'], scarf: ['9a4f4b', '864956'],
  trim: ['d89772', 'e1bdae'], boot: ['513527', '32262a'], skirt: ['683932', '25212d'],
  hem: ['ac653d', 'afa29b'], coat: ['733530', '281e2a'], shirt: ['dfb99d', '888087'],
  linen: ['ddb79a', '89838a'], belt: ['815038', '3b3031'], patch: ['ac6a58', '514952'],
  wood: ['bd7440', '563e32'], gold: ['e8b166', 'c5b9ab'],
};
const { sin, abs, max } = Math;

export function oda(low) {
  const trunk = [LIMB.trunk, 0, 0, 1], head = [LIMB.trunk, 1, 0, 1];
  const cloth = y => [LIMB.skirt, 0, 0, Math.min(1, max(0, (y - 790) / 140))];
  const dye = (colour, bind) => colour === 'skin' ? DYE.skin : bind === head ? DYE.hair : DYE.none;
  const { mesh, rings, panel } = profiles(palette, dye, cloth);
  // Skirt, embroidery, overskirt and the broad linen tie at the waist.
  const folds = (y, s, c, i) => ({ r: y > 800 || i % 2 ? 1 : 1.038, light: i % 2 ? 0.46 : 1.19, dy: y < 250 ? 8 * sin(i * 5) : 0 });
  rings(low ? 10 : 18, cloth, [
    [142, 288, 252, 66, low ? 'hem' : 'skirt', low ? 0.35 : 0.69],
    ...low ? [] : [[192, 286, 248, 66, 'hem', 1.22], [233, 283, 245, 66, 'skirt']],
    [566, 247, 211, 59, 'skirt', 0.65],
    ...low ? [] : [[567, 273, 232, 57, 'coat', 1.28], [612, 267, 226, 57, 'coat']],
    [893, 179, 147, 55, 'coat', 0.72],
  ], folds);
  panel(low ? 3 : 8, [
    [318, 12, 190, 335, 65, 'linen', 0.85],
    ...low ? [] : [[345, 12, 190, 332, 65, 'linen', 1.23], [556, 13, 184, 312, 65, 'linen']],
    [895, 6, 145, 234, 52, 'linen', 0.74],
  ]);
  if (!low) {
    panel(2, [[392, -64, 39, 338, 3, 'patch'], [477, -61, 38, 329, 3, 'patch']], cloth);
    panel(4, [[617, 108, 66, 306, 13, 'linen'], [653, 108, 66, 301, 13, 'patch'], [682, 106, 65, 295, 13, 'linen'], [896, 92, 48, 248, 10, 'linen']]);
    panel(2, [[841, -12, 115, 264, 22, 'belt'], [863, -12, 115, 258, 22, 'belt']]);
    for (const x of [-111, -63]) {
      panel(1, [[692, x, 7, 301, 0, 'belt'], [902, x + 17, 7, 246, 0, 'wood']]);
      rings(5, cloth, [[654, 0, 0, 306, 'belt', 1, -1, x], [695, 24, 15, 305, 'wood', 1.3, 0, x], [741, 0, 0, 292, 'wood', 1, 1, x]]);
    }
  }
  rings(low ? 7 : 14, cloth, [
    [876, 201, 177, 57, 'linen', 0.74], [942, 180, 161, 58, 'linen'],
  ]);
  rings(low ? 8 : 12, trunk, [
    [910, 164, 144, 56, 'coat', 0.6],
    [1077, 171, 159, 75, 'coat', 1.1],
    ...low ? [] : [[1091, 168, 161, 74, 'shirt', 0.8, 0.3]],
    [1184, 148, 105, 46, 'shirt', 1, 0.75],
    [1263, 72, 71, 33, 'shirt', 0.65, 0.6],
  ], (y, s, c) => ({ colour: y < 1200 && (c < 0 || abs(s) > 0.62) ? 'coat' : undefined, dy: y > 1070 && y < 1200 ? 43 * abs(s) - 19 : 0, light: s > 0.01 ? 0.86 : 1.08 }));
  if (!low) {
    panel(2, [[1105, 0, 32, 215, 8, 'shirt'], [1222, 0, 62, 160, 12, 'belt']], trunk);
    for (const y of [980, 1024]) panel(1, [[y - 9, 0, 10, y === 980 ? 222 : 233, 0, 'belt'], [y + 10, 0, 10, y === 980 ? 226 : 237, 0, 'gold']], trunk);
    for (const side of [-1, 1]) panel(1, [[695, side * 37, 17, -191, 0, 'linen'], [904, side * 14, 14, -126, 0, 'linen']]);
  }
  // The face atlas covers the forehead down to the chin. Hair curls down at the sides.
  rings(low ? 8 : 12, head, [
    [1182, 0, 0, 44, 'skin', 0.65, -1],
    [1291, 89, 107, 55, 'skin', 1, -0.3],
    ...low ? [] : [[1370, 103, 113, 53, 'skin']],
    [1490, 99, 99, 43, 'skin', 0.92, 0.2],
  ]);
  rings(low ? 8 : 12, head, [
    [1283, 112, 145, -20, 'hair', 0.6, -0.5],
    ...low ? [] : [[1356, 151, 162, -11, 'hair', 1.3], [1382, 154, 163, -11, 'trim', 0.75]],
    [1442, 150, 166, -13, 'scarf', 0.94, 0.2],
    ...low ? [] : [[1528, 105, 109, -19, 'scarf', 1.1, 0.75]],
    [1556, 0, 0, -9, 'scarf', 1.15, 1],
  ], (y, s, c, i) => ({
    dy: (y < 1400 ? 158 - (y - 1283) * 0.66 : y < 1500 ? 56 : 0) * max(0, c) ** 2 + (y === 1442 ? (low ? 26 - 30 * max(0, c) : 14 * s) : 0),
    light: i % 2 ? 0.57 : 1.4, colour: y === 1528 && i % 3 === 1 ? 'trim' : undefined,
  }));
  if (!low) rings(6, head, [[1252, 0, 0, -112, 'hair', 0.7, -1], [1300, 95, 78, -134, 'hair', 0.67, -0.5], [1376, 102, 82, -132, 'hair', 1.22, 0.45], [1432, 0, 0, -123, 'hair', 1, 1]]);
  for (const side of [-1, 1]) {
    if (!low) rings(6, head, [[1284, 0, 0, 34, 'hair', 0.65, -1, side * 106], [1324, 38, 55, 37, 'hair', 0.79, -0.4, side * 109], [1408, 39, 61, 58, 'hair', 1.1, 0.3, side * 104], [1456, 0, 0, 74, 'hair', 1.22, 1, side * 94]]);
    const x = 157 * side, foot = side * 106;
    const arm = y => [side > 0 ? LIMB.armL : LIMB.armR, Math.max(0, Math.min(1, (990 - y) / 70)), 1, 1];
    const leg = [side > 0 ? LIMB.legL : LIMB.legR, 1, 1, 1];
    rings(low ? 4 : 6, arm, [
      [616, 0, 0, 76, 'skin', 0.75, -1, x - 14 * side],
      ...low ? [] : [[643, 22, 37, 67, 'skin', 0.95, 0, x - 6 * side]],
      [690, 29, 49, 57, 'skin', 1, 0, x],
      ...low ? [] : [[759, 22, 24, 41, 'skin', 0.9, 0, x], [875, 34, 36, 36, 'skin', 1, 0, x]],
      [982, 39, 43, 36, 'skin', 0.75, 0, x],
    ]);
    if (!low) rings(4, arm, [
      [659, 0, 0, 103, 'skin', 0.85, -1, x - 30 * side],
      [699, 15, 17, 96, 'skin', 1.07, 0, x - 21 * side],
      [738, 0, 0, 64, 'skin', 1, 1, x],
    ]);
    rings(low ? 4 : 6, arm, [
      [941, 64, 75, 36, 'shirt', 0.73, -0.4, x],
      ...low ? [] : [[969, 69, 80, 36, 'shirt', 1.12, 0, x], [997, 53, 65, 36, 'shirt', 0.68, 0, x], [1088, 69, 83, 37, 'shirt', 1, 0, x]],
      [1160, 62, 82, 42, 'shirt', 1, 0.3, x], [1227, 0, 0, 40, 'shirt', 1, 1, side * 130],
    ]);
    rings(low ? 4 : 6, leg, [
      [3, 65, 132, 72, 'boot', 0.52, -0.45, foot],
      ...low ? [] : [[49, 66, 131, 72, 'boot', 1.25, 0.35, foot], [100, 54, 72, 23, 'boot', 1, 0.55, foot]],
      [185, 46, 60, 15, 'boot', 0.64, 0.35, foot],
    ]);
  }
  // The straight panels span the palm height without a vertex there.
  mesh.halfWidthAtHand = 0.246;
  return mesh;
}
