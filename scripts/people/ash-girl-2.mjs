// ash-girl-2: head of its own (child-heads.mjs), body and clothes of the girl, recoloured by children.py, with feathers in the hair.
import { SHEET as WEARER } from './girl.mjs';
import { childHead, onHead } from './child-heads.mjs';

const { body } = WEARER, { at, k } = onHead('ash-girl-2', body);
// four feathers behind her left ear: places of front and side view
const wear = { plumes: { at: at([212, 190, 330]), base: [6 * k, 3 * k], layers: [{ count: 4, spread: 56, turn: -68, lean: 34, long: [245 * k, 225 * k], wide: 66 * k, bend: 14, dyes: ['cream', 'dusk', 'rust', 'rust'] }], knot: 13 * k, knotDye: 'metal' } };
const boxes = { metal: [1520, 1690, 50, 50], rust: [1620, 1830, 120, 200], dusk: [1750, 1830, 120, 200], cream: [1880, 1830, 120, 200] };

export const SHEET = childHead('ash-girl-2', { ...body, few: { braid: 5600 }, boxes: { ...body.boxes, ...boxes }, garments: { ...body.garments, wear } });
