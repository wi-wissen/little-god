// The line icons of the interface on one texture, white on nothing, so that a sign in the world is the same as in the menus.

import * as T from 'three';
import { BUILDINGS } from '../../sim/data/buildings.js';
import { ICONS } from '../../ui/art/icons.js';

const CELL = 64;
const EXTRA = ['need_food', 'need_home', 'need_rest', 'need_care', 'need_fun', 'need_faith', 'food', 'wood', 'ore', 'build', 'gear', 'people', 'paw', 'hearth', 'hearthOut'];
export const GLYPHS = [...EXTRA, ...Object.keys(BUILDINGS).filter((k) => ICONS[k])];
export const GRID = Math.ceil(Math.sqrt(GLYPHS.length));
export const glyphOf = (name) => GLYPHS.indexOf(name);

let map = null;
/** @returns {T.Texture} empty without a browser */
export function atlas() {
  if (map) return map;
  if (!globalThis.document) return (map = new T.DataTexture(new Uint8Array(4), 1, 1));
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  canvas.width = canvas.height = GRID * CELL;
  g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.lineCap = g.lineJoin = 'round';
  GLYPHS.forEach((name, i) => {
    g.setTransform(CELL / 28, 0, 0, CELL / 28, (i % GRID) * CELL + CELL / 14, Math.floor(i / GRID) * CELL + CELL / 14);
    g.stroke(new Path2D(ICONS[name]));
  });
  map = new T.CanvasTexture(canvas);
  map.flipY = false; map.anisotropy = 4;
  return map;
}
