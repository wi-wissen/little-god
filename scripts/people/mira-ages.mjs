// Mira between the finished ages: from (younger), to (older), t = way between them; wear = the neighbour that gives clothes, hair and all pictures, whole and unmixed.
// Only height, proportions and shape of the face are mixed. Made by between.mjs, never by bake.mjs.
import { relative } from './relative.mjs';

export const AGES = {
  'mira-11': { from: 'mira-9', to: 'mira-13', t: 0.5, wear: 'mira-9' },
  'mira-15': { from: 'mira-13', to: 'mira-18', t: 0.5, wear: 'mira-13' },
  'mira-21': { from: 'mira-18', to: 'mira-27', t: 1 / 3, wear: 'mira-18' },
  'mira-24': { from: 'mira-18', to: 'mira-27', t: 2 / 3, wear: 'mira-27' }
};

/** Enters them in the table of people for shot.mjs only: height and cameras. Hidden from the loop of bake.mjs, which would overwrite them with a wrong person. */
export function enter(PEOPLE) {
  for (const [name, { from, to, t, wear }] of Object.entries(AGES)) {
    const [a, b, w] = [from, to, wear].map((n) => PEOPLE[n]), height = Math.round((a.height + (b.height - a.height) * t) * 1000) / 1000, r = height / w.height, B = w.sheet.body, body = { ...B, k: B.k * r, middle: B.middle * r, views: B.views.map((v) => ({ ...v, k: v.k * r })) };
    Object.defineProperty(PEOPLE, name, { value: { ...w, height, sheet: relative(w.sheet, { eye: a.sheet.at[1] + (b.sheet.at[1] - a.sheet.at[1]) * t, body }) } });
  }
}
