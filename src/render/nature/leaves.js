// Everything with a cut-out shape on the land: crowns, grass, wild flowers, crops, lichen. One page of cells with an evil twin in the same places,
// drawn by scripts/textures/foliage_land.py. (Page 1 in the same folder belongs to the plants at the buildings, models/buildings/plants.js.)
// Low quality, tests and the time while loading use a small drawn page with the same cells in grey; the corners then bring the colours, see hue().

import * as T from 'three';
import { CUT, plantMips } from './mips.js';
import { tex } from '../kit/textures.js';
import { surfacesWanted } from '../models/surfaces.js';
import { pickQuality } from '../quality.js';

const COLS = 8, ROWS = 6;
/** Column, row from above, columns, rows. Plants grow from the lower edge, strand and lichen hang from the upper one. */
export const CELLS = {
  broad: [0, 0, 2, 2], needle: [2, 0, 2, 2], olive: [4, 0, 2, 2], cypress: [6, 0, 2, 2],
  green: [0, 2, 2, 2], ripe: [2, 2, 2, 2], strand: [4, 2, 1, 2], lichen: [5, 2, 1, 2], reed: [6, 2, 1, 2], greenTops: [7, 2, 1, 1], ripeTops: [7, 3, 1, 1],
  grass: [0, 4, 1, 1], shoots: [4, 4, 2, 1], thistle: [6, 4, 1, 1], white: [7, 4, 1, 1], flower: [0, 5, 1, 1],
};
/** Four tufts of grass and six flowers stand side by side; the shader chooses, see NATURE_PICK in material.js. */
export const TUFTS = 4, FLOWERS = ['poppy', 'daisy', 'lavender', 'buttercup', 'cornflower', 'cosmos'];
/** Average colour of each flower, to find the one that fits a colour of the land (looks.js) */
const PETALS = ['#e8402c', '#faf4ea', '#9a78d0', '#ffcc34', '#4a86ea', '#f79ab8'].map((c) => new T.Color(c));
/** Number of the flower with the most similar colour. @param {T.Color} c */
export const flowerOf = (c) => { const d = PETALS.map((p) => (p.r - c.r) ** 2 + (p.g - c.g) ** 2 + (p.b - c.b) ** 2); return d.indexOf(Math.min(...d)); };

/** Every single plant on the page as shares of it, first row at the bottom: x, y, width, height. Each keeps its density in the smaller sizes, see mips.js */
export const PARTS = Object.entries(CELLS).flatMap(([k, [c, r, w, h]]) => Array.from({ length: k === 'grass' ? TUFTS : k === 'flower' ? FLOWERS.length : 1 }, (_, i) => [(c + i) / COLS, 1 - (r + h) / ROWS, w / COLS, h / ROWS]));

const EDGE = 0.012;
/** Uv of a place in a cell; x, y: 0 … 1, y points up. @param {string} name @returns {[number, number]} */
export const cellUv = (name, x, y) => { const [c, r, w, h] = CELLS[name], q = (v, n) => EDGE / n + v * (1 - (2 * EDGE) / n); return [(c + q(x, w) * w) / COLS, 1 - (r + h - q(y, h) * h) / ROWS]; };
/** Bark: the white cell, read along the branch by land.js. Needle trees use the same cell one page lower (it repeats). */
export const barkUv = (needle, x, y) => { const [u, v] = cellUv('white', x, y); return [u, needle ? v - 1 : v]; };
/** The pictures have their own colours, so the corner is white; the drawn page is grey and takes the colour from the corner. */
export const hue = (c, light = '#ffffff') => (surfacesWanted() ? light : c);

/** Factor that takes the hue and darkness of the picture out of a crown, so that the colour of the land is what is seen: brightness wanted by average of the cell */
const GAIN = { broad: [1.36, 1.35, 1.66], needle: [1.14, 1.06, 1.6], olive: [1.24, 1.25, 1.55], cypress: [1.33, 1.34, 1.65], strand: [1.4, 1.4, 1.7] };
/** @param {string} cell @param {number[]} c linear colour @returns {number[]} */
export const tinted = (cell, c) => c.map((v, i) => v * (surfacesWanted() ? GAIN[cell][i] : 1.3));

/** The drawn page: strokes in light grey, flowers in their colours. */
function drawn(g, s, { rr }) {
  const at = (name, dx, draw) => { const [c, r, w, h] = CELLS[name], u = s / COLS, v = s / ROWS; g.save(); g.beginPath(); g.rect((c + dx) * u, r * v, w * u, h * v); g.clip(); g.translate((c + dx) * u, (r + h) * v); g.scale(w * u, -h * v); draw(); g.restore(); };
  const grey = (a, b, warm = 0.88) => { const v = rr(a, b) | 0; return `rgb(${v},${v},${(v * warm) | 0})`; };
  const line = (x, y, a, l, w, c, bend = 0) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.sin(a) * l * 0.5, y + Math.cos(a) * l * 0.5, x + Math.sin(a + bend) * l, y + Math.cos(a + bend) * l); g.stroke(); };
  const oval = (x, y, a, l, w, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, w, l, -a, 0, 6.3); g.fill(); };
  const spray = (n, l, w) => () => { for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.36, far = 0.78 - Math.abs(a) * 0.24; line(0.5, 0.02, a, far, 0.014, '#8d8678'); for (let j = 0; j < n; j++) { const t = 0.25 + (0.75 * j) / n, k = j % 2 ? 1 : -1; oval(0.5 + Math.sin(a) * far * t + k * w, 0.02 + Math.cos(a) * far * t, a + k * 0.8, l, w, grey(170, 250)); } } };
  at('broad', 0, spray(9, 0.085, 0.05)); at('needle', 0, spray(22, 0.06, 0.009)); at('olive', 0, spray(14, 0.065, 0.02)); at('cypress', 0, spray(16, 0.05, 0.026));
  for (const k of ['green', 'ripe']) at(k, 0, () => { for (let i = 0; i < 26; i++) { const x = rr(0.06, 0.94), a = rr(-0.15, 0.15), l = rr(0.6, 0.78); line(x, 0, a, l, 0.012, grey(150, 200)); line(x, rr(0.1, 0.45), rr(-0.9, 0.9), 0.24, 0.018, grey(140, 210), 0.5); oval(x + Math.sin(a) * l, Math.cos(a) * l + 0.06, a, 0.095, 0.02, grey(210, 255)); } });
  at('strand', 0, () => { for (let i = 0; i < 60; i++) { const x = rr(0.2, 0.8); oval(x, 1 - rr(0, 0.9), rr(-0.4, 0.4), 0.045, 0.05, grey(170, 250)); } });
  at('lichen', 0, () => { for (let i = 0; i < 30; i++) line(0.5 + rr(-0.4, 0.4), 1, Math.PI, rr(0.3, 0.85), 0.03, grey(170, 250, 1)); });
  at('reed', 0, () => { for (let i = 0; i < 16; i++) line(0.5 + rr(-0.2, 0.2), 0, rr(-0.25, 0.25), rr(0.6, 0.92), 0.04, grey(150, 240, 0.6)); for (const x of [0.36, 0.62]) oval(x, 0.82, 0, 0.07, 0.07, '#7a4c2c'); });
  for (const k of ['greenTops', 'ripeTops']) at(k, 0, () => { g.fillStyle = '#a8a496'; g.fillRect(0, 0, 1, 1); for (let i = 0; i < 90; i++) oval(rr(0, 1), rr(0, 1), rr(-0.4, 0.4), 0.05, 0.018, grey(190, 255)); });
  for (let k = 0; k < TUFTS; k++) at('grass', k, () => { for (let i = 0; i < 26; i++) { const x = rr(0.36, 0.64); line(x, 0, (x - 0.5) * 3 + rr(-0.3, 0.3), rr(0.4, 0.68), 0.03, grey(178, 240), (x - 0.5) * 1.6); } });
  at('shoots', 0, () => { for (let i = 0; i < 40; i++) line(rr(0.03, 0.97), 0, rr(-0.3, 0.3), rr(0.35, 0.62), 0.02, grey(160, 250), rr(-0.4, 0.4)); });
  at('thistle', 0, () => { for (const a of [-0.45, 0, 0.42]) { line(0.5, 0, a, 0.72, 0.04, '#6d7a68'); for (let j = 1; j < 8; j++) for (const k of [-1, 1]) line(0.5 + Math.sin(a) * j * 0.08, Math.cos(a) * j * 0.08, a + k, 0.12, 0.03, '#7d8b78'); oval(0.5 + Math.sin(a) * 0.76, Math.cos(a) * 0.76, a, 0.08, 0.06, '#9d8fb4'); } });
  at('white', 0, () => { g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, 1, 1); for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? '#fff5' : '#3222'; g.fillRect(rr(0, 1), rr(0, 1), rr(0.01, 0.03), rr(0.05, 0.12)); } });
  FLOWERS.forEach((_, k) => at('flower', k, () => {
    for (let i = 0; i < 10; i++) line(0.5, 0, rr(-1, 1), 0.3, 0.03, '#6f9a3c', 0.3);
    for (const [a, l] of [[-0.35, 0.6], [0.02, 0.86], [0.36, 0.7]]) { const x = 0.5 + Math.sin(a) * l * 0.94, y = Math.cos(a) * l * 0.94; line(0.5, 0, a, l * 0.94, 0.022, '#5f8a36'); g.fillStyle = `#${PETALS[k].getHexString()}`; g.beginPath(); g.ellipse(x, y, k === 2 ? 0.05 : 0.12, 0.12, 0, 0, 6.3); g.fill(); if (k !== 2) oval(x, y, 0, 0.04, 0.04, k ? '#e8b030' : '#2c2028'); }
  }));
}

let page = null, loading = null;
/** The page as textures; good is used as map, evil is mixed in by the shaders. */
export const leafUniforms = { uLeafEvil: { value: /** @type {any} */ (null) }, uLeafSize: { value: new T.Vector2(256, 256) }, uLeafOn: { value: 0 } };
export function leafPage() {
  if (!page) { page = tex(256, drawn); leafUniforms.uLeafEvil.value = page; if (page) load(); }
  return page;
}
const BASE = import.meta.env?.BASE_URL ? `${import.meta.env.BASE_URL}textures/foliage/` : `${import.meta.url.split('/src/')[0]}/public/textures/foliage/`;
/** The smaller sizes of a page. The full size stays the picture itself: a canvas forgets the colour under the gaps. 
 * As bitmaps like the page itself: three sets no flip for those, and plain image data would take over the flip of whatever was uploaded before, upside down.
 * @param {ImageBitmap} page @returns {Promise<any[]>} */
function smaller(page) {
  const c = document.createElement('canvas'), g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d', { willReadFrequently: true })); c.width = page.width; c.height = page.height; g.drawImage(page, 0, 0);
  return Promise.all(plantMips(g.getImageData(0, 0, c.width, c.height), PARTS).map((m) => createImageBitmap(new ImageData(m.data, m.width, m.height), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })));
}
/** @returns {Promise<boolean>} are the pictures in use? */
export function load() {
  if (!surfacesWanted()) return Promise.resolve(false);
  return (loading ??= (async () => {
    const w = pickQuality().tier === 'high' ? 2048 : 1024, h = (w * ROWS) / COLS, [good, evil] = await Promise.all(['land_good', 'land_evil'].map(async (name) => {
      const r = await fetch(`${BASE}${name}.webp`); if (!r.ok) throw new Error(`${name} ${r.status}`);
      // Straight from the file: a canvas would lose the colour under the gaps, and small mip levels would turn dark
      return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: 'flipY', resizeWidth: w, resizeHeight: h, resizeQuality: 'high' });
    })), map = /** @type {T.Texture} */ (leafPage());
    const small = []; // one page after the other, so that the game never stands still for long
    for (const b of [good, evil]) { await new Promise((done) => setTimeout(done)); small.push(await smaller(b)); }
    const twin = new T.Texture(evil); twin.flipY = false; twin.generateMipmaps = false; twin.mipmaps = [evil, ...small[1]]; twin.minFilter = T.LinearMipmapLinearFilter; twin.needsUpdate = true; twin.wrapS = twin.wrapT = T.RepeatWrapping; twin.anisotropy = map.anisotropy; twin.colorSpace = T.SRGBColorSpace;
    leafUniforms.uLeafEvil.value = twin; leafUniforms.uLeafSize.value.set(w, h); leafUniforms.uLeafOn.value = 1;
    map.dispose(); map.image = good; map.flipY = false; map.generateMipmaps = false; map.mipmaps = [good, ...small[0]]; map.needsUpdate = true;
    return true;
  })().catch((e) => { console.warn('Leaves not loaded, drawn ones stay:', e.message); return false; }));
}

/** Reads both pages. turn: 0 good … 1 evil; the light parts lead. LEAF_CUT goes where the map is read, before the alpha test. */
export const LEAF_GLSL = 'uniform sampler2D uLeafEvil; uniform vec2 uLeafSize; uniform float uLeafOn;\n';
/** Evil plants are wet and stand under heavy clouds: darker and less colourful than their picture. The drawn page has no evil twin: it loses most of its colour. */
export const SODDEN = 'v.rgb = mix( vec3( dot( v.rgb, vec3( 0.3, 0.6, 0.1 ) ) ), v.rgb, uLeafOn > 0.5 ? 0.8 : 0.3 ) * 0.62;';
/** The drawn page has common smaller sizes, which lose thin things: give that back. The pictures bring their own, see mips.js. */
export const leafAlpha = (v, uv) => (surfacesWanted() ? '' : `{ vec2 q = max( abs( dFdx( ${uv} ) ), abs( dFdy( ${uv} ) ) ) * uLeafSize; ${v}.a *= 1.0 + 0.28 * max( 0.0, log2( max( q.x, q.y ) + 1e-6 ) ); }`);

/** Are there several samples per pixel that can take a share of an edge? */
export const softEdges = () => surfacesWanted() && pickQuality().antialias;
/** Limit of the alpha test of all plants */
export const LEAF_CUT = CUT / 255;
/** In place of three's alpha test: the edge lies on the limit, as wide as a pixel, not inside of it, so that thin leaves stay */
export const LEAF_EDGE = `
#ifdef USE_ALPHATEST
#ifdef ALPHA_TO_COVERAGE
// Where nothing is drawn nothing stays: the steep slope at the border of a card would leave single dark dots in the air
if ( diffuseColor.a < 0.45 * alphaTest ) discard;
diffuseColor.a = clamp( ( diffuseColor.a - alphaTest ) / max( fwidth( diffuseColor.a ), 0.01 ) + 0.5, 0.0, 1.0 );
if ( diffuseColor.a < 0.06 ) discard;
#else
if ( diffuseColor.a < alphaTest ) discard;
#endif
#endif
`;
/** Soft edges for a material of leaves. The picture itself must stay opaque, or the page behind it would shine through: its alpha is kept. @template {T.Material} M @param {M} m @returns {M} */
export function softEdge(m) {
  if (!softEdges()) return m;
  return Object.assign(m, { alphaToCoverage: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
}

/**
 * With several samples a pixel at the border of a card has its middle outside of it, and would read the neighbour on the page: dark dots
 * in the air around every crown. So the place on the page is taken inside of the card. @param {any} s what onBeforeCompile gets
 */
export function insideCards(s) {
  for (const [k, part] of [['vertexShader', '#include <uv_pars_vertex>'], ['fragmentShader', '#include <uv_pars_fragment>']]) {
    const chunk = T.ShaderChunk[k === 'vertexShader' ? 'uv_pars_vertex' : 'uv_pars_fragment'];
    s[k] = s[k].replace(part, () => chunk.replace('varying vec2 vMapUv;', 'centroid varying vec2 vMapUv;'));
  }
}

/**
 * Sun through leaves: a leaf lit from behind glows in its own, warmer green, most when seen against the light. After the lights of three.
 * @param {string} leaf GLSL, 1 on leaves, 0 on what is solid @param {boolean} [grass] weaker and greener: a whole meadow against the evening sun is golden green, not straw
 */
export const leafLight = (leaf, grass = false) => (surfacesWanted() ? `
#if NUM_DIR_LIGHTS > 0
{
  vec3 sunAt = directionalLights[ 0 ].direction;
  float against = max( dot( normalize( vViewPosition ), - sunAt ), 0.0 ), behind = max( 0.0, 0.35 - 0.65 * dot( normal, sunAt ) );
  // directLight still holds the sun with its shadow; a crown is not black inside
  vec3 through = mix( directionalLights[ 0 ].color, directLight.color, 0.72 );
  through = ${grass ? 'mix( vec3( dot( through, vec3( 0.3, 0.6, 0.1 ) ) ), through, 0.45 ) * diffuseColor.rgb * vec3( 0.62, 1.05, 0.4 )' : 'through * diffuseColor.rgb * vec3( 1.2, 1.15, 0.5 )'};
  reflectedLight.directDiffuse += through * ( ${leaf} ) * ( 0.25 + 0.75 * vAlign ) * RECIPROCAL_PI * ( ${grass ? '0.5 * behind + 0.9' : '0.8 * behind + 2.2'} * against * against * against );
}
#endif
` : '');
