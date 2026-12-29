// Which geometry draws whom: one for each type of a people (all variants inside), one for the distance (everybody
// inside) and one with tools and loads.

import { butterfly } from './animals/butterfly.js';
import { distant, figure, gear, HUMANS, making, sizeOf } from './body.js';
import { lookOf, PEOPLES } from './looks.js';
import { join, joining } from './sculpt.js';
import { FineSculpt } from './fine.js';

const cache = new Map(), once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const ANIMALS = { butterfly };

/** Sets of variants have fixed columns 0 … 15: the bits are the variants. */
const variants = (looks) => looks.reduce((bits, l) => bits | 1 << (l & 3), 0);

/** All four variants of a type, seen from near. Animals do not depend on the people. */
export const nearGeometry = (type, people) => once(`${type}|${ANIMALS[type] ? '' : people}`, () => join([0, 1, 2, 3].map((v) => ({ look: v, sculpt: ANIMALS[type] ? ANIMALS[type](v) : figure(type, people, v) })), variants));

/** The same figures with faces, fingers and folds for the nearest few. */
export function closeGeometry(type, people) { while (!closeReady(type, people, Infinity)); return cache.get(`close|${type}|${people}`); }
const jobs = new Map();
function* closeWork(type, people) {
  const list = [];
  for (let v = 0; v < 4; v++) list.push({ look: v, sculpt: yield* making(type, people, v, new FineSculpt(sizeOf(type))) });
  return yield* joining(list, variants);
}
/** Work on a fine model for about `budget` milliseconds. @returns {boolean} whether it is finished */
export function closeReady(type, people, budget = 0) {
  const key = `close|${type}|${people}`;
  if (cache.has(key) || !budget) return cache.has(key);
  if (!jobs.has(key)) jobs.set(key, closeWork(type, people));
  const work = jobs.get(key), start = performance.now();
  do { const { done, value } = work.next(); if (done) { cache.set(key, value); jobs.delete(key); return true; } } while (performance.now() - start < budget);
  return false;
}

export const gearGeometry = () => once('gear', () => join([{ look: 0, sculpt: gear() }], () => 15));

const far = () => once('far', () => {
  const list = [], sets = new Map();
  for (const type of HUMANS) for (const people of PEOPLES) for (let v = 0; v < 4; v++) list.push({ look: lookOf(type, people, v), sculpt: distant(type, people, v) });
  const geometry = join(list, (looks) => { const key = looks.join(); if (!sets.has(key)) sets.set(key, looks); return 16 + [...sets.keys()].indexOf(key); });
  for (let i = 2, tag = geometry.attributes.aTag.array; i < tag.length; i += 4) tag[i] = 0; // size comes from the look
  return { geometry, sets: [...sets.values()].map((l) => new Set(l)) };
});
export const farGeometry = () => far().geometry;
/** Sets of looks that shapes of the distance model belong to, columns 16 and up. */
export const farSets = () => far().sets;
