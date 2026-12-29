// seidin-girl-2: head of its own (child-heads.mjs), body and clothes of the girl, recoloured by children.py, with blossoms in the hair.
import { SHEET as WEARER } from './girl.mjs';
import { childHead, onHead } from './child-heads.mjs';

const { body } = WEARER, { at, k } = onHead('seidin-girl-2', body);
// a twig of blossoms at the knot of hair, on her right: places of front and side view
const wear = {
  blossoms: { list: [['right', 455, 135, 42, [0, 0.2, 0.5]], ['right', 392, 160, 38, [0, 0, 0.3]], ['right', 425, 212, 46, [0, 0, 0.5]], ['right', 345, 245, 40, [0, 0, 0.2]]], beads: [['right', 370, 205, 9, 0], ['right', 485, 175, 9, 0]] },
  plumes: [{ at: at([-215, 205, 320]), base: [2 * k, 0 * k], part: 'leaves', layers: [{ count: 4, spread: 62, turn: 108, lean: 40, long: [150 * k, 130 * k], wide: 42 * k, bend: 20, dyes: ['leaf'] }] }, { at: at([-190, 170, 400]), base: [2 * k, 0 * k], part: 'leaves', seed: 2, layers: [{ count: 3, spread: 45, turn: 60, lean: -10, long: 85 * k, wide: 34 * k, bend: 10, dyes: ['leaf'] }] }]
};
const boxes = { petal: [1520, 1690, 60, 60], blush: [1590, 1690, 60, 60], heart: [1660, 1690, 60, 60], metal: [1730, 1690, 60, 60], leaf: [1800, 1690, 110, 125] };

export const SHEET = childHead('seidin-girl-2', { ...body, boxes: { ...body.boxes, ...boxes }, garments: { ...body.garments, wear } });
