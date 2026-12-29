// boy-2: head of its own (child-heads.mjs), body and clothes of the boy, recoloured by children.py; a waistcoat around the shoulders instead of the kerchief.
import { SHEET as WEARER } from './boy.mjs';
import { childHead, shoulders } from './child-heads.mjs';

const { body } = WEARER, { scarf: _, ...wear } = body.garments.wear, { within: __, ...collar } = body.garments.collar;

export const SHEET = childHead('boy-2', { ...body, few: { ...body.few, fur: 2200 }, boxes: { ...body.boxes, fur: [1140, 1700, 420, 208] }, garments: { ...body.garments, collar: { ...collar, front: 246, back: 230, high: 16 }, wear: { ...wear, pelt: shoulders('boy', { smooth: true, vest: true }) } } });
