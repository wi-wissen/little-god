// girl-2: head of its own (child-heads.mjs), body and clothes of the girl, recoloured by children.py.
import { SHEET as WEARER } from './girl.mjs';
import { childHead } from './child-heads.mjs';

const { body } = WEARER;

export const SHEET = childHead('girl-2', { ...body, few: { braid: 5600 } });
