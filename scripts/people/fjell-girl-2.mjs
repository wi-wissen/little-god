// fjell-girl-2: head of its own (child-heads.mjs), body and clothes of the girl, recoloured by children.py, with a collar of fur.
import { SHEET as WEARER } from './girl.mjs';
import { childHead, shoulders } from './child-heads.mjs';

const { body } = WEARER;

export const SHEET = childHead('fjell-girl-2', { ...body, few: { braid: 3600, fur: 2200 }, boxes: { ...body.boxes, fur: [1620, 1828, 420, 208] }, garments: { ...body.garments, wear: { pelt: shoulders('girl') } } });
