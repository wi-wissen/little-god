import { readFileSync } from 'node:fs';
import { BUILDINGS } from '../src/sim/data/buildings.js';

// The pictures of the website that are not stills of a scene (those: home/shots.js, shots.js), made by `npm run site:pictures [name …]`. After new models: run it once, nothing else.
//   FIGURES out of the models (site/studio/figures.js) · SCENES out of the running game (site/studio/scenes.js) · SHEETS out of our own paintings
export const FIGURES = [
  // each people: three who live there, [who, metres to the side, turn, what they do]
  ...Object.entries({ lindra: [['landlady', -0.8, 0.35], ['fisher', 0.05, 0], ['weaver', 0.9, -0.35]], fjell: [['fjell-knitter', -0.8, 0.35], ['fjell-carpenter', 0.05, 0], ['fjell-shepherdess', 0.9, -0.35]], seidin: [['seidin-gardener', -0.8, 0.35], ['seidin-calligrapher', 0.05, 0], ['seidin-teamaster', 0.9, -0.35]], ash: [['ash-potter', -0.8, 0.35], ['ash-stargazer', 0.05, 0], ['ash-storyteller', 0.9, -0.35]], kambara: [['kambara-weaver', -0.85, 0.35], ['kambara-mason', 0, 0], ['kambara-trader', 0.88, -0.35]] }).map(([people, who]) => ({ name: `folk-${people}`, kind: 'group', who, time: people === 'kambara' ? 2.15 : 1.5, good: 1, high: 0.03, width: 900, widths: [450, 900] })),
  // the two advisors as they hover in the game, each whole and for herself
  { name: 'flaum-figure', kind: 'advisor', id: 'flaum', angle: 0.32, high: 0.02, lens: 18, mood: 'happy', time: 2.1, look: [-0.25, 0], width: 1000, widths: [420, 1000], quality: 60 },
  { name: 'russ-figure', kind: 'advisor', id: 'russ', angle: -0.3, high: 0.02, lens: 18, mood: 'calm', time: 2.4, look: [0.2, 0], width: 1000, widths: [420, 1000], quality: 60 },
  // from the waist up and face to face, for the home page
  { name: 'flaum-half', kind: 'advisor', id: 'flaum', angle: -0.35, high: 0.02, lens: 18, mood: 'happy', time: 2.1, look: [0.2, 0], crop: 0.56, width: 1600, widths: [800, 1600], quality: 60 },
  { name: 'russ-half', kind: 'advisor', id: 'russ', angle: 0.35, high: 0.02, lens: 18, mood: 'calm', time: 2.4, look: [-0.2, 0], crop: 0.56, width: 1600, widths: [800, 1600], quality: 60 },
  // the hands of the three other gods, each with the skin and the sleeve of the game
];
export const SCENES = [
  // the eight lands from above, the last one as bad as its god keeps it
  ...['beach', 'cove', 'fjell', 'highfjell', 'blossom', 'lake', 'black', 'lindra'].map((land) => ({ name: `land-${land}`, land, sides: [{ good: 1 }], at: [256, 256], from: [0, 440, 230], to: [0, 0, 26], fov: 59, size: [640, 480], widths: [320, 640] })),
];

const BOTH = [{ side: 'good', good: 1 }, { side: 'evil', good: 0 }];
/** Moments of a land for its walkthrough: site/studio/<land>.js poses them, [name, good 0 … 1 or null for both or [good, evil], share of the day] */
const MOMENTS = { beach: [['opening', null, 0.06], ['table', 1, 0.3], ['villa', 1, 0.34], ['stroke', 1, 0.3], ['altar', 1, 0.36], ['couple', 1, 0.3], ['sheep', 0, 0.34], ['bero', 1, 0.32], ['stone', 1, 0.34], ['soup', 1, 0.93], ['soup-evil', 0, 0.9], ['peak', 1, 0.3]],
  cove: [['opening', null, 0.62], ['market', 0.5, 0.36], ['pass', 1, 0.42], ['flag', 0.5, 0.3], ['sign', 1, 0.36], ['sign-evil', 0, 0.36], ['speech', 1, 0.33], ['pound', 0, 0.36], ['bench', 1, 0.7], ['fire', 1, 0.5]],
  fjell: [['opening', null, 0.3], ['raid', 0.5, 0.2], ['guard', 0.7, 0.3], ['flags', 0.7, 0.36], ['gate', 0, 0.34], ['echo', 1, 0.3], ['mayor', 1, 0.62], ['stone', 1, 0.34], ['stone-evil', 0, 0.34], ['drum', 0, 0.3], ['mill', 0.5, 0.34]],
  highfjell: [['opening', null, 0.34], ['ring', 0.6, 0.3], ['offer', 0.7, 0.4], ['gate', 0, 0.4], ['letter', 1, 0.3], ['letter-evil', 0, 0.34], ['altar', 1, 0.32], ['spring', 1, 0.34], ['map', 0, 0.36], ['bread', 1, 0.3]],
  blossom: [['opening', null, 0.32], ['arena', 1, 0.34], ['street', 0, 0.3], ['back', 1, 0.36], ['back-evil', 0, 0.36], ['stage', 1, 0.62], ['stage-evil', 0, 0.62], ['mirror', 1, 0.36], ['flags', 0, 0.34], ['draw', 0.5, 0.34], ['lane', 1, 0.38]],
  lake: [['opening', null, 0.05], ['wonder', 1, 0.6], ['boats', 0.2, 0.7], ['engine', 0.6, 0.3], ['siren', 1, 0.64], ['guard', 0, 0.3], ['plan', 1, 0.32], ['bo', 0.8, 0.3], ['umi', 1, 0.36], ['boat', 1, 0.36]],
  black: [['opening', [0.5, 0], 0.83], ['muster', 0.4, 0.42], ['wave', 0.4, 0.64], ['wolf', 0.6, 0.34], ['dance', 1, 0.4], ['rock', 0, 0.36], ['siege', 0, 0.62], ['vent', 0.8, 0.45], ['vent-evil', 0, 0.3], ['pillows', 0.35, 0.5], ['tomato', 0.5, 0.4], ['kitchen', 0.4, 0.45]],
  lindra: [['opening', null, 0.08], ['boats', 1, 0.3], ['wave', 0.6, 0.34], ['siren', 1, 0.4], ['gate', 0, 0.34], ['forge', 0, 0.86], ['market', 1, 0.34], ['market-evil', 0, 0.4], ['key', 1, 0.62], ['key-evil', 0, 0.88], ['ladder', 0.5, 0.36], ['house', 0.5, 0.4]] };
/** Views that every land has, for the free places in the special issue: site/studio/views.js. No page of the website shows them: one size is enough */
const VIEWS = [['evening', 0.8, 0.84], ['morning', 0.9, 0.09], ['flock', 1, 0.4], ['round', 0.9, 0.34], ['summit', 0.8, 0.3], ['shore', 0.8, 0.6]], LAST = [['above', 0.9, 0.45], ['neighbour', 0.6, 0.5]], NORTH = [['north', 0.9, 0.22]], NONE = ['beach-summit', 'fjell-summit', 'highfjell-shore', 'blossom-shore', 'lake-summit', 'lindra-summit', 'lindra-shore', 'cove-morning', 'highfjell-morning', 'lake-morning', 'lindra-morning', 'lindra-flock']; // no good place for one there
const ONLY_PAPER = new Set([...VIEWS, ...LAST, ...NORTH].map(([v]) => v));
export const STAGED = Object.entries(MOMENTS).flatMap(([land, list]) => {
  const of = { land, query: '&story=1', size: [1920, 1200], widths: [800, 1600], quality: 44, thin: true };
  return [...list, ...(['highfjell', 'lake', 'black', 'lindra'].includes(land) ? LAST : []), ...(land === 'lindra' ? NORTH : []), ...VIEWS.filter(([v]) => !NONE.includes(`${land}-${v}`))].map(([stage, good, day]) => ({ ...of, ...(ONLY_PAPER.has(stage) ? { widths: [1600], quality: 24, paper: true } : {}), name: `heft-${land}-${stage}`, stage, day, ...(stage === 'opening' ? { size: [1920, 1080] } : {}), sides: good === null ? BOTH : Array.isArray(good) ? good.map((g, i) => ({ ...BOTH[i], good: g })) : [{ good }] }));
});

/**
 * The large pictures that open the lands, the creature and the buildings in the special issue on paper (site/extras/issue.js), across two pages: 300 dots per inch, far too big for the repo.
 * Only when asked for by name: `npm run site:pictures 'print-*'` writes them to site/extras/paper/<file>.jpg, `-- --draft` a quarter as wide to shots/site/. The moment is that of the picture on the website, the frame is wider.
 * Between 47 and 53 % of the width lies the fold: no face, no animal there
 */
const SPREAD = [4960, 1280], FRAMES = {
  beach: { fov: 34, from: [-13, 10, 42], to: [15, -2.6, -5] }, cove: { fov: 42, to: [8, 3.5, 60] }, fjell: { fov: 44 }, highfjell: { fov: 46, from: [11, 10, 29], to: [0, 3.4, -12] },
  blossom: { fov: 52 }, lake: { fov: 52, to: [4.3, 1.6, -14] }, black: { fov: 44, day: 0.79, to: [45.8, 5, -15.3] }, lindra: { fov: 50 },
};
/** Same width of the view as a picture of 16 : 9 with this angle */
const flat = (fov, [w, h] = SPREAD) => (Math.atan(Math.tan((fov * Math.PI) / 360) * (16 / 9) * (h / w)) * 360) / Math.PI;
export const PRINTS = () => [
  ...Object.entries(FRAMES).map(([land, { fov = 44, ...more }]) => ({ ...STAGED.find((s) => s.name === `heft-${land}-opening`), sides: [{ good: land === 'black' ? 0.5 : 1 }], name: `print-${land}`, file: `heft-${land}-opening-good`, size: SPREAD, fov: flat(fov), ...more })),
  { ...SCENES.find((s) => s.name === 'heft-creature'), name: 'print-creature', file: 'heft-creature', size: [4960, 1680], from: [-6.5, 3, 24], to: [-3.2, 4, 0], fov: 25 },
  { ...SCENES.find((s) => s.name === 'heft-city'), sides: [{ good: 1 }], name: 'print-city', file: 'heft-city-good', size: [4960, 1440], fov: 20 },
];

/** The lands as maps for the walkthrough (scripts/look/map.mjs); where a place lies on them: site/walkthrough/where.js */
export const MAPS = ['beach', 'cove', 'fjell', 'highfjell', 'blossom', 'lake', 'black', 'lindra'].map((land) => ({ name: `heft-map-${land}`, land, sides: BOTH, size: [1600, 1000], widths: [800, 1600], quality: 56, thin: true }));
/** The handbook (site/guide/): every building alone on a meadow, good and evil from the same place. `thin`: one WebP, 1000 wide at most, is enough for old browsers */
export const shot = (type) => `heft-${type.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
const STAND = { land: 'empty', sides: BOTH, size: [1280, 960], widths: [320, 640], quality: 48, thin: true, far: 2.75 };
const WALLS = (type, x) => [[type, -x, 0, 0], [type, x, 0, 0]], SPECIAL = {
  highrise: { storeys: 5 }, house: { far: 3.9 }, hut: { far: 4.3 }, smelter: { far: 3.25 }, manor: { far: 3.4 }, tavern: { far: 3.4 }, well: { far: 4.6 }, nameWell: { far: 3.4 }, archery: { far: 3.3 }, prison: { far: 3.2 }, field: { far: 2.3 }, lamp: { day: 0.78, men: 2, far: 3.1 }, column: { men: 2 }, fertility: { men: 2 }, pillory: { men: 2 },
  wall: { ring: WALLS('wall', 9.4), far: 5.6, turn: 0.5, men: 2 }, strongWall: { ring: WALLS('strongWall', 9.4), far: 4.6, turn: 0.5, men: 2 }, gate: { ring: WALLS('wall', 9.4), far: 3.9, turn: 0.5 }, granary: { far: 3.3 },
  siren: { from: [17, 38, 84], to: [0, 18, 0] }, earthquake: { far: 2.6 }, hailstorm: { far: 2.95 }, worldtree: { far: 2.1, from: [0, 17, 69], to: [0, 16, 0], fov: 34 },
};
/** High roofs of the evil style, and whoever stands at the door: a little more room around them */
for (const type of ['villa', 'house', 'hut', 'cottage', 'manor', 'graveyard', 'prison', 'storehouse', 'tavern', 'nursery', 'university', 'well', 'siren', 'hailstorm']) SPECIAL[type] = { ...SPECIAL[type], fov: 35 };
const GOOD = [{ good: 1 }], TOP = { size: [2000, 1000], widths: [640, 1200, 2000], quality: 56, thin: true, sides: GOOD, day: 0.3 }, WIDE = { ...TOP, size: [1600, 800], widths: [640, 1200] }, CARD = { ...TOP, size: [1200, 900], widths: [320, 640], quality: 48 };
const VIL = { land: 'village' }, TOWN = { land: 'city', named: 'Lindra' }, FIELD = { thing: { kind: 'building', type: 'field' }, act: 'crew' };
/** Farmers in the field: metres from its middle, turn */
const WORKERS = [[5.5, 4.5, '', 600], [3.4, 5.2, '', 3300], [1, 3.6, '', 900], [6.8, 1.6, '', 2600], [-1.6, 4.9, '', 200], [3.2, 0.8, '', 1800], [-3.8, 1.5, '', 3000]];
const ACTED = [
  { ...TOP, ...VIL, name: 'heft-group', at: [252, 360], effect: { key: 'group', at: [0, 0] }, from: [3.2, 2.4, 11], to: [0.4, 2.1, 0], fov: 38 },
  // 1 and 2: the hand
  { ...TOP, ...VIL, name: 'heft-start', crowd: 0, act: 'hold', what: 'person', hand: [0.48, 4.35, 1.42], handTurn: 1.28, big: 3.85, from: [4.1, 4.8, 10.6], to: [0, 2.95, 0], fov: 41 },
  { ...TOP, ...VIL, name: 'heft-hand', at: [206, 322], act: 'hold', what: 'animal', hand: [0.6, 2.89, 2.6], handTurn: 1.15, big: 3.25, from: [-2, 2.9, 8.35], to: [0.4, 2.2, 0], fov: 37 },
  { ...WIDE, ...VIL, name: 'heft-tree', at: [226, 350], act: 'hold', what: 'tree', hand: [0, 4.05, 0], handTurn: 1.3, big: 3.6, from: [5, 5.25, 14.4], to: [0.2, 3.8, 0], fov: 39 },
  { ...WIDE, ...VIL, name: 'heft-stroke', creature: 1, at: [258, 345], act: 'creature', grow: 140, anim: 'sit', turn: 200, hand: [-0.8, 2.95, 0.89], big: 3.3, handTurn: -1.45, from: [1.6, 2.52, 8.05], to: [-0.28, 2.05, 0], fov: 36 },
  { ...WIDE, ...VIL, ...FIELD, name: 'heft-pour', at: [266, 330], men: 9, run: 40, ripe: 600, spots: WORKERS, then: 'load', res: 'food', hand: [-1, 4.6, 4], handTurn: 1.17, big: 3.65, from: [6, 6.65, 15.2], to: [-0.3, 2.95, 1.4], fov: 39 },
  // 3 and 4: the people at work and after it
  { ...TOP, ...TOWN, name: 'heft-people', day: 0.85, crowd: 0, from: [6, 4.4, 14], to: [0, 1.4, 0], fov: 40 },
  { ...WIDE, ...VIL, ...FIELD, name: 'heft-work', at: [266, 332], men: 9, run: 40, ripe: 700, spots: WORKERS, from: [9.5, 3.4, 12.5], to: [0, 0.4, 0], fov: 40 },
  { ...TOP, ...VIL, ...FIELD, name: 'heft-goods', day: 0.52, at: [266, 332], men: 9, run: 40, ripe: 930, spots: [[1.2, 8.6, 'food', 3700], [3, 9.4, 'food', 3500], ...WORKERS.slice(2)], from: [7.5, 2.6, 16.5], to: [0.4, 1.5, 0], fov: 38 },
  // 6, 7, 11: a good place to live, the border, the other side, the temple
  { ...WIDE, ...VIL, name: 'heft-hill', at: [368, 388], act: 'place', roads: [[-16, 7, 16, 7]], trees: [[-13, -2], [-3.4, 3.4], [6.4, 3.6], [13.4, -3]], houses: [['villa', -8, -2, 0], ['villa', 2, -4, 0], ['cottage', 12, 2, 0]], folk: { n: 7, r: 9.5, from: 3300, to: 4900 }, from: [-19, 6, 19], to: [-1, 2, -1], fov: 38 },
  { ...WIDE, ...VIL, name: 'heft-border', at: [234, 353], act: 'folk', folk: { n: 5, r: 3.4, from: 1500, to: 3400 }, then: 'hand', pose: 'open', hand: [-3.4, 2.8, 1.36], handTurn: 1.6, big: 4.05, from: [6, 4.6, 9.3], to: [-2.55, 1.58, -0.6], fov: 38 },
  { ...TOP, ...TOWN, sides: [{ good: 0 }], name: 'heft-dark', day: 0.78, from: [-30, 12, 60], to: [6, 8, 0], fov: 40 },
  { ...WIDE, ...VIL, sides: [{ good: 0 }], name: 'heft-pyre', at: [284, 270], act: 'hold', what: 'person', hand: [0.6, 4.6, 1.4], handTurn: 1.22, big: 3.48, folk: { n: 9, r: 9.5, from: 3000, to: 5200 }, from: [6, 5.7, 14.2], to: [0.35, 3.8, 0.5], fov: 40 },
  { ...WIDE, ...TOWN, name: 'heft-comfort', at: [256, 262], act: 'folk', folk: { n: 22, r: 8, from: 0, to: 4096 }, from: [4, 5, 22], to: [0, 5, -14], fov: 44 },
  { ...TOP, ...TOWN, name: 'heft-worship', near: 'temple', act: 'folk', folk: { n: 24, r: 3.6, from: 600, to: 3500 }, from: [7, 2.6, 12], to: [-0.5, 5, -3], fov: 52 },
  // 12 and 13: somebody else, and the island they share
  { ...TOP, land: 'arena', name: 'heft-gods', at: [254, 394], act: 'guard', from: [-5, 2.8, 11.5], to: [0.5, 2, 0], fov: 46 },
  { ...TOP, land: 'skirmish', name: 'heft-free', at: [256, 256], from: [0, 250, 330], to: [0, 0, 40], fov: 46 },
  // 9: soldiers
  { ...TOP, land: 'arena', name: 'heft-battle', at: [234, 352], act: 'battle', run: 58, from: [-3, 3.8, 13], to: [1, 1.2, 0], fov: 38 },
  // 10: miracles and wonders. The small ones good and evil, the great ones once
  ...[['water', [266, 332], [9, 8, 23], [0, 3, 0]], ['heal', [262, 314], [4, 4.6, 13], [0, 1.6, 0], { act: 'folk', folk: { n: 12, r: 3.2, from: 300, to: 4100 } }], ['shield', [252, 298], [12, 12, 36], [0, 5, 0]], ['fire', [210, 332], [9, 6, 21], [0, 2.4, 0]], ['lightning', [182, 300], [20, 6, 13], [0.6, 6, -3.7], { effect: { key: 'lightning', at: [0, 0], ticks: 1, late: 6 } }], ['overgrowth', [228, 292], [-14, 8, 19], [1, 2.4, 0], { effect: { key: 'overgrowth', at: [0, 0], ticks: 24 } }]].map(([k, at, from, to, more = {}]) => ({ ...CARD, ...VIL, sides: BOTH, name: `heft-cast-${k}`, at, effect: { key: k, at: [0, 0] }, from, to, fov: 42, ...more })),
  { ...TOP, ...TOWN, sides: [{ good: 0 }], name: 'heft-overgrowth', day: 0.68, at: [256, 262], effect: { key: 'overgrowth', at: [4, 14], ticks: 26 }, from: [-18, 12, 39], to: [6, 3, 10], fov: 38 },
  ...[['siren', 'arena', [234, 352], [-9, 6, 27], [0, 5, 0], { act: 'battle', run: 25 }], ['earthquake', 'city', [256, 262], [20, 26, 44], [0, 0, 0]], ['worldtree', 'city', [256, 262], [40, 31, 69], [0, 24, 0]]].map(([k, land, at, from, to, more = {}]) => ({ ...CARD, land, ...more, name: `heft-great-${k}`, at, effect: { key: k, at: [0, 0] }, from, to, fov: 46 })),
  // The travelling storm late in its course, lit by the grey sky above the city.
  { ...CARD, name: 'heft-great-hailstorm', land: 'city', sides: [{ good: 0 }], day: 0.31, size: [1440, 960], at: [190, 262], effect: { key: 'hailstorm', at: [0, 0], ticks: 250 }, from: [100, 24, 52], to: [72, 12, 0], fov: 48 },
  // 8: the creature
  { ...WIDE, land: 'arena', name: 'heft-duel', creature: 1, at: [256, 345], act: 'duel', run: 50, folk: { n: 14, r: 10 }, from: [0, 4.4, 21], to: [0, 3.8, 0], fov: 42 },
  { ...TOP, ...VIL, name: 'heft-creature', creature: 1, at: [252, 358], act: 'creature', grow: 560, anim: 'idle', turn: 250, folk: { n: 14, r: 5.2 }, from: [-4.5, 2.4, 16.5], to: [0, 3.7, 0], fov: 40 },
  { ...WIDE, ...VIL, name: 'heft-ages', creature: 1, at: [206, 325.5], act: 'ages', turn: 120, folk: { n: 2, r: 8.4, from: 3700, to: 3900 }, wait: 6, from: [-3, 4.6, 27], to: [-0.4, 5, 0], fov: 34 },
  ...['ape', 'lion', 'deer', 'panda', 'penguin'].map((species) => ({ ...CARD, ...VIL, sides: BOTH, name: `heft-${species}`, species, creature: 1, at: [206, 325.5], act: 'creature', grow: 400, anim: 'idle', turn: 60, wait: 6, from: [-2.4, 3, 13.6], to: [0, 3.2, 0], fov: 35 })),
];
SCENES.push(
  ...Object.keys(BUILDINGS).map((build) => ({ ...STAND, name: shot(build), build, ...SPECIAL[build] })),
  // the town that opens the chapters, and people in one of its streets
  { name: 'heft-city', land: 'city', sides: BOTH, day: 0.3, from: [46, 62, 96], to: [0, 0, -4], fov: 38, size: [1600, 1000], widths: [960, 1600] },
  ...[{ name: 'heft-town', sides: [BOTH[0]], from: [-52, 34, 74], to: [4, 2, -6], fov: 34 }, { name: 'heft-street', crowd: 0, from: [6, 4.2, 13], to: [0, 1.4, 0], fov: 40 }].map((s) => ({ land: 'city', named: 'Lindra', sides: BOTH, day: 0.3, ticks: 200, size: [2000, 1000], widths: [640, 1200, 2000], quality: 50, thin: true, ...s })),
  // something happens: acts of site/studio/acts.js. TOP: the picture above a chapter, WIDE: across the page, CARD: a small one
  ...ACTED,
  // the villa as the other peoples build it
  ...['fjell', 'seidin', 'ash', 'kambara'].map((people) => ({ ...STAND, sides: [{ good: 1 }], name: `heft-villa-${people}`, build: 'villa', people, fov: 35 })),
);

/** More for the chapters of the handbook in the special issue: each shows what its page talks about. For paper only, like the views of the lands */
const PAPER = { size: [1920, 1200], widths: [1600], quality: 24, thin: true, paper: true, sides: GOOD, day: 0.3 };
SCENES.push(...[
  // the people: at home, with the children, in the tavern, the old ones
  { ...VIL, name: 'more-home', near: 'villa', act: 'folk', folk: { n: 7, r: 3.4, from: 700, to: 3400 }, from: [-4, 3.6, 13], to: [0, 1.8, -2], fov: 42 },
  { ...TOWN, name: 'more-nursery', near: 'nursery', act: 'folk', folk: { n: 9, r: 3, from: 600, to: 3500 }, from: [5, 12, 17], to: [0, 1.4, -4], fov: 42 },
  { ...TOWN, name: 'more-tavern', near: 'tavern', day: 0.85, act: 'folk', folk: { n: 10, r: 3.2, from: 600, to: 3500 }, from: [-1, 9.5, 15], to: [0.4, 1.8, -4], fov: 42 },
  // buildings: a new house, a market, the yard of the workshops, the tall houses
  { ...VIL, name: 'more-first', at: [368, 388], act: 'place', roads: [[-12, 7, 12, 7]], trees: [[-10, -3], [9, -4]], houses: [['villa', 0, -1, 0]], folk: { n: 5, r: 7.4, from: 3500, to: 4700 }, from: [-9, 4.6, 19], to: [0, 1.6, 0], fov: 38 },
  { ...TOWN, name: 'more-market', near: 'potteryMarket', act: 'folk', folk: { n: 12, r: 3.4, from: 500, to: 3500 }, from: [7, 4, 14], to: [2, 1.8, -3], fov: 46 },
  { ...TOWN, name: 'more-works', near: 'smelter', from: [-26, 13, 27], to: [0, 2, -4], fov: 44 },
  { ...TOWN, name: 'more-tall', near: 'highrise', from: [-14, 6, 30], to: [2, 8, -4], fov: 46 },
  // what makes an impression, and what tribute buys
  { ...TOWN, name: 'more-statue', near: 'fertility', act: 'folk', folk: { n: 9, r: 3.4, from: 600, to: 3500 }, from: [-1, 8, 12], to: [0, 2, -2], fov: 44 },
  { ...TOWN, name: 'more-baths', near: 'baths', from: [-15, 7.5, 21], to: [0, 2.4, -5], fov: 44 },
  { ...TOWN, name: 'more-theatre', near: 'amphitheatre', from: [-24, 17, 33], to: [0, 1, -9], fov: 44 },
  { ...TOWN, name: 'more-lamps', near: 'university', day: 0.88, from: [7, 15, 24], to: [0, 2, -4], fov: 46 },
  // an army on its way
  { ...PAPER, land: 'arena', name: 'more-army', at: [234, 352], act: 'battle', run: 14, from: [-22, 4.6, 14], to: [-9, 1, 0], fov: 42 },
].map((x) => ({ ...PAPER, ...x, name: `heft-${x.name}` })));

/** Pictures of the interface, one per language (scripts/site/screens.mjs) */
export const SCREENS = ['lobby', 'editor'].flatMap((shot) => ['en', 'de'].flatMap((lang) => ['', '-tall'].map((form) => ({ name: `${shot}${form}-${lang}`, shot, lang, sides: [{}], widths: form ? [540, 780, 900] : [760, 1200, 1650] }))));
/** Pictures of the interface in the handbook (scripts/site/heft-ui.mjs): whole screens, and cards cut out of them */
const PARTS = { start: [640, 1200, 1800], build: [640, 1200, 1800], miracles: [640, 1200, 1800], rivals: [400, 780], free: [640, 1200], keys: [640, 1200], phone: [390, 780], town: [400, 700], creature: [400, 700], tribute: [400, 780], army: [640, 1200], foe: [400, 700] };
export const PLAYED = ['start', 'phone', 'town', 'creature', 'tribute', 'foe', 'army', 'rivals', 'free'];
SCREENS.push(...PLAYED.flatMap((part) => ['en', 'de'].map((lang) => ({ name: `heft-ui-${part}-${lang}`, shot: 'heft', lang, sides: [{}], widths: PARTS[part], thin: true, quality: 60 }))));

/** Painted head pictures of the posts, and of extras and press for sharing (scripts/site/cards.py) */
const HEADERS = JSON.parse(readFileSync(new URL('./heads.json', import.meta.url), 'utf8')), ON_PAGES = ['compare', 'alternatives', 'windows', 'linux', 'buy', 'genre'];
export const SHEETS = [
  ...ON_PAGES.map((name) => ({ name: `top-${name}`, one: true, whole: true, widths: [480, 1000, 1900], quality: 52, pair: { good: { sheet: `raw/blog/${HEADERS[name].sheet}.webp`, box: HEADERS[name].box } } })),
  { name: 'god-nara', whole: true, widths: [480, 682, 1254], pair: { good: { sheet: 'scripts/drawings/kambara/nara.webp', box: [0, 0, 1254, 1254] } } },
  ...['hromm', 'ioshi', 'tezca'].map((g, i) => ({ name: `god-${g}`, whole: true, widths: [480, 682], pair: { good: { sheet: 'raw/goetter/set-gods.webp', box: [i * 683, 1366, i * 683 + 682, 2048] } } })),
];
/** The home page at the size of a large monitor: of every land the moment in which most happens, and the warriors on the beach */
const HOME = { size: [3840, 2160], widths: [960, 1920, 3840], quality: 48, thin: 1920 };
export const SPLASH = [...Object.entries({ beach: 'table', cove: 'fire', fjell: 'opening', highfjell: 'ring', blossom: 'opening', lake: 'wonder', black: 'wolf', lindra: 'boats' }).map(([land, stage]) => { const s = STAGED.find((q) => q.name === `heft-${land}-${stage}`); return { ...s, ...HOME, name: `p-${land}`, sides: [{ good: s.sides[0].good }], ...(land === 'beach' ? { to: [-2.2, 4.6, 0] } : {}) /* the words need the left */ }; }), { ...SCENES.find((s) => s.name === 'heft-gods'), ...HOME, name: 'p-gods', sides: [{ good: 1 }] }];
