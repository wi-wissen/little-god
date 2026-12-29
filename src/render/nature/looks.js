// What a land looks like: colours of ground, sea and air, plants, kinds of trees. Drawing only. A land names its style and may
// change single entries: look: { style: 'blossom', … }. The four forest species follow their surroundings.
// A tree planted as an acacia or baobab keeps that shape on every land.

import * as T from 'three';
import { PLANTED, TREE_SPECIES } from '../../sim/data/nature.js';
import { noise } from '../../sim/terrain.js';
import { ss } from '../kit/random.js';
import { noiseTexture } from '../views/landscapeShared.js';
import { FESTIVAL } from './ground.js';

const oneKind = (k) => ({ oak: k, pine: k, olive: k, cypress: k });

/**
 * meadow, joy: dark and light tone of neutral and of joyful land; patch: [colour, share 0 … 1] of flowers and herbs seen from afar;
 * herbs: a second patch in other places; green: other meadows, share of them, greenAt: [x, z, r] always green (as is the shore then);
 * sandAt: up to two [x, z, r] of blown sand with grass between it, a third one without; path: colour of trodden earth; sand, stone, soil; ash: 0 … 1, at the edges of the land or around ashAt: [x, z, r]; sea: shallow, middle, deep; murk: 0 … 1, troubled and steaming water;
 * moor: the evil meadow, never blue: dark and light sedge, heath, moss;
 * lush: share of tufts, tall: their size; petals: colours of flowers;
 * trees: kinds and their weights by species of the simulation; places: { x, z, r (metres), trees } go first; shore: kind close to
 * the water; snow: kind above the snow line; fall: petals fall from this kind of tree;
 * wild: number of [flower beds, shrubs, boulders, reeds] on the whole land (medium quality); shrub: colours; rock: tint of boulders;
 * air: { tint, share, light, near, far, morning }: colour of the horizon, of the light, factors of the fog, more of it in the morning (0 … 1)
 */
export const STYLES = {
  meadow: {
    meadow: ['#55692f', '#869c44'], joy: ['#54702c', '#8fab44'], patch: ['#c9b64a', 0.12], sand: ['#dcc797', '#c8ab78'], stone: ['#6b5d50', '#a89782'], soil: '#a5825a', ash: 0, ashAt: [0, 0, 0],
    herbs: ['#c9b64a', 0], green: ['#55692f', '#869c44'], greens: 0, greenAt: [0, 0, 0], path: '#a5825a', sandAt: [],
    sea: ['#6fd0c0', '#2f93a6', '#22628a'], lush: 1, tall: 1, petals: FESTIVAL,
    trees: { oak: 'oak', pine: 'pine', olive: 'olive', cypress: 'cypress' }, places: [], shore: '', snow: '', fall: '',
    wild: [220, 260, 120, 160], shrub: ['#8aa84c', '#c9c25a'], rock: '#ffffff', air: null, murk: 0, moor: ['#4b4629', '#66573a', '#58453f', '#474827'],
  },
  // Editor: tall straw on the plateau, red sandstone bluffs, fresh growth along every river.
  savanna: {
    meadow: ['#aa7339', '#dfb95d'], joy: ['#a88434', '#e3bf53'], patch: ['#ffda82', 0.44], herbs: ['#b65532', 0.38],
    green: ['#567233', '#9cad47'], greens: 0.36, moor: ['#573422', '#825638', '#6b4134', '#595132'],
    sand: ['#efc486', '#d99956'], stone: ['#97452f', '#dd8854'], soil: '#ac512d', path: '#bc6037',
    sea: ['#7bd3b3', '#3a9d9a', '#276e8a'], lush: 0.92, tall: 1.45, petals: ['#ffe47a', '#ff8245', '#fff6db', '#f15165', '#ffd23f', '#ff8245'],
    trees: { oak: { acacia: 5, baobab: 1 }, pine: 'baobab', olive: 'acacia', cypress: 'baobab' },
    wild: [155, 215, 240, 450], shrub: ['#85923d', '#a8a846', '#ce8c37'], rock: '#ffac79',
    air: { tint: '#ffdaab', share: 0.44, light: '#ffefce', near: 1, far: 1, morning: 0.15 },
  },
  // 1: sand, sun, thyme
  beach: {
    moor: ['#544d30', '#7b6c48', '#66543f', '#555231'], lush: 0.9, tall: 0.85, sandAt: [[172, 378, 56], [314, 364, 44], [252, 351, 23]], // bleached grass of the dunes; the long table stands in sand
    meadow: ['#667b3a', '#a0ae5c'], joy: ['#617f38', '#9eb858'], patch: ['#dccb90', 0.45], sand: ['#efd9a4', '#dcb87c'], stone: ['#8a7358', '#c9b08c'], soil: '#c09a66',
    sea: ['#7fe0cc', '#35a3b4', '#246a96'], petals: ['#ffd23f', '#fff6ea', '#ff5d73', '#ffb347', '#fff6ea', '#c78be0'],
    trees: { oak: { pine: 5, olive: 4, oak: 1 }, pine: 'pine', olive: 'olive', cypress: 'olive' }, wild: [150, 330, 150, 90], shrub: ['#a9a860', '#d8b93e', '#b08bb8'], rock: '#ffe9c8',
    air: { tint: '#fff0d0', share: 0.35, light: '#fff6e6', near: 1, far: 1, morning: 0 },
  },
  // 2: rain fell last night
  cove: {
    moor: ['#3f4427', '#5f5936', '#4f4433', '#3d4824'], // moss
    meadow: ['#3f7032', '#79ad48'], joy: ['#3f7a30', '#82bd4a'], patch: ['#e6e06c', 0.2], sand: ['#e2d6b4', '#c3b48c'], stone: ['#5f6058', '#9da08e'], soil: '#8a7048',
    sea: ['#7ee0c4', '#2c9c98', '#1c6a80'], lush: 1.15, tall: 1.15, petals: ['#fff6ea', '#ffd23f', '#fff6ea', '#3fa7e0', '#ffd23f', '#ff9ab0'],
    trees: { oak: { oak: 6, willow: 2 }, pine: { pine: 2, oak: 1 }, olive: 'willow', cypress: 'oak' }, shore: 'willow', wild: [280, 260, 90, 420], shrub: ['#6fa844', '#8fc05a'], rock: '#e8f0e0',
  },
  // 3 and 4: short summer
  fjell: {
    moor: ['#45442f', '#645c47', '#5e4140', '#4e5136'], // heath and lichen
    meadow: ['#35572c', '#648a42'], joy: ['#366129', '#679640'], patch: ['#8a6390', 0.22], sand: ['#b9b5a6', '#8f8c80'], stone: ['#474d53', '#969da3'], soil: '#75624c',
    sea: ['#6cb4b8', '#2c7088', '#1b4766'], lush: 0.9, tall: 0.85, petals: ['#b483c8', '#fff6ea', '#9a6fc0', '#ffd23f', '#d79ad0', '#fff6ea'],
    trees: oneKind({ spruce: 7, birch: 3 }), snow: 'spruceSnow', wild: [120, 420, 260, 80], shrub: ['#a678b4', '#8a6aa6', '#7f9a56'], rock: '#dfe6ee',
    air: { tint: '#dbe8f2', share: 0.35, light: '#f4f8ff', near: 0.95, far: 0.95, morning: 0.2 },
  },
  // 5: seen from the front
  blossom: {
    moor: ['#53432a', '#7a6038', '#6a4636', '#4f4a28'], // rusty reed grass
    meadow: ['#74985a', '#b4cc82'], joy: ['#7ba65c', '#bfdb8a'], patch: ['#f6c3d0', 0.42], sand: ['#f4e4cc', '#e2c8aa'], stone: ['#8c7a78', '#c9b6ac'], soil: '#b8926c',
    sea: ['#94e4d8', '#48a8bc', '#2c6e9c'], petals: ['#ffb3c7', '#fff6ea', '#ff8fae', '#fff6ea', '#ffd9e4', '#c78be0'],
    trees: { oak: 'cherry', pine: 'pine', olive: 'pine', cypress: { cypress: 1, pine: 1 } }, places: [{ x: 90, z: 390, r: 46, trees: { oak: { oak: 3, cherry: 1 } } }], fall: 'cherry',
    wild: [420, 220, 70, 120], shrub: ['#f0a6bc', '#a8c46e', '#ffd9e2'], rock: '#fff0ea', air: { tint: '#ffdfe0', share: 0.4, light: '#fff0ea', near: 1, far: 1, morning: 0.25 },
  },
  // 6: still water
  lake: {
    moor: ['#434028', '#6b5a36', '#51412f', '#3f4425'], // brown sedge
    meadow: ['#46683e', '#7c9a5c'], joy: ['#476f3e', '#86a862'], patch: ['#c8d29a', 0.25], sand: ['#c8c0a0', '#a59c7e'], stone: ['#5e6260', '#9ba09a'], soil: '#84704f',
    sea: ['#8accc0', '#3c8890', '#235a6c'], lush: 1.1, tall: 1.25, petals: ['#fff6ea', '#9fc4e8', '#fff6ea', '#c78be0', '#ffd23f', '#9fc4e8'],
    trees: { oak: { willow: 3, oak: 2 }, pine: 'oak', olive: 'willow', cypress: 'cypress' }, shore: 'willow', wild: [180, 220, 80, 700], shrub: ['#7f9f58', '#a9b87a'], rock: '#e6ece8',
    air: { tint: '#dfe9e4', share: 0.5, light: '#fbf6e8', near: 0.85, far: 0.8, morning: 1 },
  },
  // 7: warm ground, cold welcome. Not evil, only burnt: browns instead of blue greys
  black: {
    moor: ['#353029', '#554939', '#48362f', '#3a3826'], // soaked ash
    meadow: ['#383129', '#6d6245'], joy: ['#3a342b', '#726848'], patch: ['#8d7c4c', 0.3], sand: ['#3c3634', '#2a2627'], stone: ['#2b2829', '#5c5350'], soil: '#4b3f37',
    sea: ['#5f9c9a', '#28606e', '#173c50'], lush: 0.4, tall: 0.9, petals: ['#ff8a4a', '#ffd23f', '#d8c08a', '#ff8a4a', '#d8c08a', '#fff6ea'],
    trees: { oak: 'char', pine: { char: 3, pine: 2 }, olive: 'char', cypress: 'char' }, places: [{ x: 300, z: 440, r: 44, trees: oneKind('char') }], wild: [40, 200, 420, 60], shrub: ['#7f6f40', '#5c5438'], rock: '#6a6264', murk: 0.85,
    air: { tint: '#d8b08c', share: 0.55, light: '#ffe2c4', near: 0.8, far: 0.75, morning: 0.15 },
  },
  // 8: home, at last: bleached straw, olive meadows, red earth, lavender and poppies; ash only around the fortress
  lindra: {
    meadow: ['#9c8d5c', '#cdbd8c'], joy: ['#978d56', '#cfc188'], patch: ['#c4745c', 0.4], herbs: ['#a088bd', 0.7], sand: ['#e8d8b4', '#cfb58a'], stone: ['#7d6e60', '#bdab96'], soil: '#a8694a', ash: 1, ashAt: [300, 130, 105],
    green: ['#64753c', '#909f58'], greens: 0.85, greenAt: [250, 440, 92], path: '#b98463',
    sea: ['#74d2c8', '#2f8fac', '#235f90'], lush: 1.15, tall: 1.2, petals: ['#e8503c', '#a58ad0', '#e8503c', '#fff6ea', '#a58ad0', '#ff6a50'],
    trees: { oak: { cypress: 3, oak: 2 }, pine: 'cypress', olive: { olive: 3, cypress: 1 }, cypress: 'cypress' }, wild: [460, 420, 160, 160], shrub: ['#8f9a5c', '#9a86c8', '#a892cc'], rock: '#ffecd2',
    air: { tint: '#ffe8cc', share: 0.35, light: '#fff5e6', near: 1, far: 1, morning: 0.1 },
  },
};

const HUES = ['moor', 'meadow', 'joy', 'green', 'sand', 'stone', 'sea', 'petals', 'shrub'], cache = new Map();
const hue = (c) => new T.Color(c);
const listOf = (kinds) => { if (typeof kinds === 'string') return [[kinds, 1]]; const all = Object.values(kinds).reduce((a, b) => a + b, 0); let sum = 0; return Object.entries(kinds).map(([k, w]) => [k, (sum += w) / all]); };
const forest = (trees) => Object.fromEntries(TREE_SPECIES.map((s) => [s, listOf(trees[s] ?? s)]));

/** The look of a land with colours ready to use; the same object as long as the land is the same. @param {any} def */
export function lookOf(def) {
  const own = def?.look ?? null;
  let l = cache.get(own);
  if (l) return l;
  const style = STYLES[own?.style ?? 'meadow'];
  if (!style) throw new Error(`Unknown look ${own.style}`);
  l = { ...STYLES.meadow, ...style, ...own };
  for (const k of HUES) l[k] = l[k].map(hue);
  l.soil = hue(l.soil); l.path = hue(l.path); l.herbs = [hue(l.herbs[0]), l.herbs[1]]; l.rock = hue(l.rock); l.patch = [hue(l.patch[0]), l.patch[1]];
  l.air = l.air && { ...l.air, tint: hue(l.air.tint), light: hue(l.air.light) };
  l.trees = forest(l.trees); l.places = l.places.map((p) => ({ ...p, trees: forest({ ...STYLES.meadow.trees, ...style.trees, ...p.trees }) }));
  cache.set(own, l);
  return l;
}

const { data: DOTS, width: N } = noiseTexture().image;
/** One channel of the noise as the shader reads it */
function dots(u, v, c) {
  const x = u * N - 0.5, y = v * N - 0.5, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, at = (a, b) => DOTS[((((b % N) + N) % N) * N + (((a % N) + N) % N)) * 4 + c] / 255;
  return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g;
}
/** Share of the green meadow at a place, 0 … 1; meadow.js does the same in the shader. x, z, h in metres */
export function greenAt(look, x, z, h) {
  if (!look.greens) return 0;
  const [X, Z, R] = look.greenAt, u = x * 0.0031 + 0.13, v = z * 0.0031 + 0.13;
  return Math.max(look.greens * ss(0.47, 0.57, dots(u, v, 3) * 0.6 + dots(u, v, 1) * 0.4), R ? 1 - ss(0.5, 1, Math.hypot(x - X, z - Z) / R) : 0, 0.9 * (1 - ss(2.2, 5, h)));
}

/** Trees this low (mm) stand at the water */
const LOW = 2300;
/** Kind of tree that is drawn. @param {any} sim @param {any} look @param {any} e tree @param {number} k 0 … 1, own to the tree */
export function kindOf(sim, look, e, k) {
  if (PLANTED.includes(e.species)) return e.species;
  const h = sim.terrain.heightAt(e.x, e.z), snow = sim.def.terrain.snow ?? 36_000;
  if (look.snow && h > snow + (k - 0.5) * 2500) return look.snow;
  if (look.shore && h < LOW + (k - 0.5) * 800) return look.shore;
  const x = e.x / 1000, z = e.z / 1000, at = look.places.find((p) => Math.hypot(p.x - x, p.z - z) < p.r), kinds = (at?.trees ?? look.trees)[e.species] ?? look.trees.oak;
  if (kinds.length === 1) return kinds[0][0];
  // Like stands with like
  const v = 0.45 * k + 0.55 * ss(300, 700, noise(77, e.x, e.z, 26000));
  return (kinds.find(([, to]) => v < to) ?? kinds[kinds.length - 1])[0];
}

/** A fixed chance per thing, 0 … 1. @param {number} id */
export const share = (id) => (Math.imul(id ^ (id >>> 7), 2654435761) >>> 0) / 4294967296;
/** The kind that is drawn for a tree, '' for everything else. @param {any} sim @param {any} e */
export const drawnKind = (sim, e, look = lookOf(sim.def)) => (e?.kind === 'tree' ? kindOf(sim, look, e, share(e.id * 17)) : '');
