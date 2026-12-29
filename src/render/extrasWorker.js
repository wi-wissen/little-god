// Makes the skin of the hand and the scaffolds beside the picture and says each one as soon as it is ready, see extras.js.

import { skinGeometry } from './models/hand.js';
import { scaffold as makeScaffold } from './models/props/site.js'; // not from props.js: that brings every model of the game along

const flat = (a) => ({ array: a.array, size: a.itemSize, norm: a.normalized });
const plain = (g) => ({ index: g.index && flat(g.index), attributes: Object.entries(g.attributes).map(([k, a]) => [k, flat(a)]) });
/** @param {number} [scaffold] variant; without: the hand @returns {any} plain data */
export function made(scaffold) {
  if (scaffold === undefined) return { skin: plain(skinGeometry()) };
  const { parts, ...rest } = makeScaffold(scaffold);
  return { scaffold, model: { ...rest, parts: parts.map(({ geometry, material }) => ({ material: material.userData.id, ...plain(geometry) })) } };
}
if (typeof document === 'undefined' && typeof self !== 'undefined' && self.name === 'extras') for (const i of [undefined, 0, 1, 2, 3]) self.postMessage(made(i));
