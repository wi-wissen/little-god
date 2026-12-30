// Shared by the hand, the creature's shoulder and named characters in a mission.
import * as T from 'three';
import { load } from '../models/folk/scene/pack.js';
import { texture } from '../models/folk/scene/stuff.js';
import * as flaum from '../models/flaumFilm.js';
import * as russ from '../models/russFilm.js';
import { bitmap } from './figures.js';

const costumes = { flaum, russ };
/** Width of the painted pictures on the lowest quality (files `-1`, made by scripts/people/small-advisors.py): a quarter of the points. Together they take 65 MB on the graphics card otherwise */
const SMALL = { skin: 768, hair: 768, loops: 768, dress: 480, folds: 256 }, small = new Map();
function halved(name, k, colour) {
  if (typeof createImageBitmap === 'undefined') return texture(name, colour);
  let t = small.get(name);
  if (!t) {
    small.set(name, t = new T.Texture()); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (colour) t.colorSpace = T.SRGBColorSpace;
    t.flipY = false; // the browser has turned it over already
    bitmap(`${name}-1`, SMALL[k]).then((image) => { t.image = image; t.needsUpdate = true; }, (e) => { console.warn(`advisors: ${e.message}`); });
  }
  return t;
}
/** Painted pictures of a figure; the name leads out of the folder of the people */
export const picturesOf = (name, light) => Object.fromEntries(['skin', 'folds', 'hair', 'loops', 'dress'].map((k) => [k, (light ? halved : (n, _k, c) => texture(n, c))(`../advisors/${name}-${k}`, k, k !== 'folds')]));

// Each instance owns its geometry. Only pictures are shared. Older deployments
// may have the original advisor files cached but no matching new costume yet.
export async function advisorParts(name, mid) {
  const key = name + (mid ? '-mid' : '-near');
  const [parts, baked] = await Promise.all([load(key), load(key + '-body')]);
  if (parts && baked) return { parts, options: { light: mid, film: { ...costumes[name], tier: mid ? 'low' : 'high', baked } } };
  const old = await load('advisor-' + name + (mid ? '-1' : ''));
  return old ? { parts: old, options: { light: mid } } : null;
}
