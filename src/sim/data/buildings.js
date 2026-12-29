// Balance of all buildings (docs/SPIELREGELN.md, sections 3, 5, 6 and 7). Sizes in mm: w × d footprint, h height.
//
// { group, wood, ore, w, d, h, beds?, tribute (0: free from the start), impress, influence (m), align (−2 … 2), hp,
//   same: factor in permille for every further equal building, need?, r?: radius of effect, workers?, prayers?, store?,
//   trade?: 1 (makes neighbours unhappy), perk?: special effect, line?: drawn as a line, buildable?: 0 }

import { M, idiv, isqrt } from '../fixed.js';

const SAME = { home: 990, decor: 900, supply: 850, war: 850, dread: 850, big: 700 };
const B = (group, wood, ore, [w, d, h], tribute, impress, influence, align, more = {}) => ({
  group, wood, ore, w: w * M, d: d * M, h: h * M, tribute, impress, influence, align, same: SAME[group], hp: 300 + Math.trunc((wood + ore) / 3),
  ...more, ...(more.r ? { r: more.r * M } : {}),
});

export const BUILDINGS = {
  // The heart of a town: exists from the start
  centre: B('big', 0, 0, [13, 13, 10], 0, 300, 0, 0, { hp: 4000, store: 20000, need: 'fun', r: 30, buildable: 0 }),
  villa: B('home', 320, 0, [9, 10, 6], 0, 40, 14, 0, { beds: 9 }),
  house: B('home', 300, 0, [8, 9, 6], 20000, 10, 10, 0, { beds: 10 }),
  hut: B('home', 280, 0, [6, 7, 4], 25000, 2, 10, -1, { beds: 7 }),
  cottage: B('home', 800, 200, [11, 11, 7], 40000, 120, 15, 1, { beds: 10 }),
  manor: B('home', 1200, 400, [14, 13, 9], 80000, 240, 35, 1, { beds: 7 }),
  // Values per storey; building.storeys counts, more can be put on top; a slum from slumFrom on
  highrise: B('home', 400, 200, [9, 9, 4], 100000, 40, 15, -1, { beds: 8, storeys: 12, slumFrom: 6 }),
  pen: B('big', 3000, 0, [22, 20, 6], 0, 800, 48, 0, { perk: 'pen' }),
  altar: B('big', 3000, 0, [12, 12, 7], 0, 700, 43, 0, { need: 'faith', r: 40, prayers: 80 }),
  tavern: B('big', 2000, 0, [11, 10, 8], 30000, 200, 25, -1, { need: 'fun', r: 60, places: 30 }),
  graveyard: B('big', 2000, 500, [16, 14, 3], 30000, 600, 25, 1, { r: 100, places: 260, perk: 'graves' }),
  prison: B('dread', 1500, 300, [12, 10, 8], 35000, 200, 25, -1, { r: 60, places: 20, perk: 'fear' }),
  nursery: B('big', 1500, 0, [11, 10, 6], 40000, 100, 25, 1, { r: 60, places: 20, perk: 'births' }),
  retirement: B('big', 1500, 300, [12, 10, 6], 40000, 500, 25, 1, { r: 60, places: 30, perk: 'old' }),
  temple: B('big', 3000, 1500, [20, 26, 17], 40000, 1300, 55, 1, { need: 'faith', r: 80, prayers: 20 }),
  university: B('big', 2000, 500, [17, 14, 11], 50000, 1200, 45, 1, { r: 60, places: 10, perk: 'learning' }),
  baths: B('big', 2500, 1000, [16, 14, 8], 100000, 1400, 30, 1, { need: 'care', r: 80, places: 30 }),
  amphitheatre: B('big', 5000, 1500, [30, 26, 9], 200000, 2000, 70, 1, { need: 'fun', r: 120, places: 60 }),
  // Fields can be drawn in any size from 8 × 8 to 36 × 30 m; workers by area (fieldWorkers)
  field: B('supply', 25, 0, [16, 12, 1], 0, 5, 8, 0, { workers: 6 }),
  storehouse: B('supply', 1500, 0, [12, 10, 7], 0, 80, 60, 0, { store: 20000, workers: 3, r: 50 }),
  potteryMarket: B('decor', 300, 300, [9, 8, 4], 20000, 400, 15, 0, { need: 'fun', r: 40, places: 6 }),
  plantMarket: B('decor', 300, 300, [9, 8, 4], 24000, 400, 15, 0, { need: 'fun', r: 40, places: 6 }),
  statueMarket: B('decor', 300, 300, [9, 8, 4], 28000, 400, 15, 0, { need: 'fun', r: 40, places: 6 }),
  granary: B('supply', 1500, 500, [11, 10, 9], 30000, 160, 30, 0, { trade: 1, workers: 8, boosts: 'food', r: 35 }),
  sawmill: B('supply', 100, 600, [12, 9, 7], 40000, 160, 30, 0, { trade: 1, workers: 8, boosts: 'wood', r: 35 }),
  smelter: B('supply', 2000, 100, [11, 10, 10], 60000, 160, 30, 0, { trade: 1, workers: 8, boosts: 'ore', r: 35 }),
  armoury: B('war', 2000, 500, [14, 11, 8], 40000, 100, 40, -1, { trade: 1, r: 35 }),
  archery: B('war', 2000, 500, [14, 11, 8], 40000, 100, 40, -1, { trade: 1, r: 35 }),
  siegeworks: B('war', 2500, 500, [17, 14, 9], 50000, 150, 50, -1, { trade: 1, r: 35, workers: 10 }),
  lamp: B('decor', 0, 100, [1, 1, 4], 10000, 40, 0, 0, { r: 15 }),
  pillory: B('dread', 250, 0, [2, 2, 6], 10000, 20, 5, -1, { r: 30, perk: 'fear' }),
  meadow: B('decor', 0, 0, [8, 8, 1], 15000, 100, 0, 1, { r: 20 }),
  well: B('decor', 500, 100, [4, 4, 4], 15000, 120, 10, 1, { need: 'care', r: 40 }),
  fertility: B('decor', 0, 180, [3, 3, 7], 18000, 80, 5, 1, { r: 25, perk: 'births' }),
  column: B('decor', 0, 150, [2, 2, 8], 20000, 80, 0, 0),
  nameWell: B('decor', 0, 200, [6, 6, 5], 25000, 100, 10, 1, { need: 'care', r: 30 }),
  cave: B('dread', 500, 100, [11, 10, 6], 35000, 100, 15, -2, { r: 60, perk: 'fear' }),
  wall: B('war', 0, 50, [10, 2, 6], 0, 10, 0, 0, { hp: 1500, line: 1 }),
  strongWall: B('war', 0, 150, [10, 3, 8], 100000, 20, 0, 0, { hp: 4000, line: 1 }),
  gate: B('war', 0, 0, [10, 4, 9], 0, 0, 0, 0, { hp: 2000 }),
  siren: B('big', 7000, 4000, [30, 30, 34], 400000, 3000, 120, 1, { prayers: 40, wonder: 'siren' }),
  earthquake: B('big', 8000, 4000, [30, 30, 34], 600000, 3000, 120, -1, { prayers: 40, wonder: 'earthquake' }),
  hailstorm: B('big', 9000, 4000, [30, 30, 34], 800000, 3000, 120, -1, { prayers: 40, wonder: 'hailstorm' }),
  worldtree: B('big', 10000, 4000, [30, 30, 34], 1000000, 3000, 120, 1, { prayers: 40, wonder: 'worldtree' }),
};

/** Lowest factor for repeated buildings, permille; special factors */
export const SAME_MIN = 450;
/** Influence of the centre: base + factor × √inhabitants (m) */
export const CENTRE_INFLUENCE = { base: 45, root: 3 };

/** Surroundings of homes: satisfaction in points at the building → at the edge of r (m); room: extra beds for neighbours (at most ownMax each) */
export const HOME_AURA = {
  hut: { r: 20 * M, mood: [-9, -2], room: 3, ownMax: 11 },
  house: { r: 22 * M, mood: [-4, -2], room: 2, ownMax: 4 },
  villa: { r: 22 * M, mood: [-2, 2], room: 2, ownMax: 1 },
  cottage: { r: 25 * M, mood: [2, 4], room: 0, ownMax: 2 },
  manor: { r: 28 * M, mood: [2, 9], room: 0, ownMax: 7 },
  highrise: { r: 20 * M, mood: [-3, -1], room: 0, ownMax: 2 },
  temple: { r: 40 * M, mood: [7, 7], room: 0, ownMax: 0 },
  granary: { r: 35 * M, mood: [-8, -3], room: 0, ownMax: 0 },
};
/** Every other building with trade: 1 works like the granary. */
export const TRADE_AURA = HOME_AURA.granary;

export const BUILD = {
  /** Steepest ground, permille (20°) */
  maxSlope: 364,
  /** Fields keep the slope under their rows, permille (15°) */
  fieldSlope: 268,
  /** Gap between footprints, mm */
  gap: 600,
  /** Share of the day (permille) that builders really build, as for the gatherers (WORK.dayShare); so buildTicks() comes out in practice */
  dayShare: 600,
  refund: 500,
  repairCost: 300,
  /** Share of the hit points a new site starts with, permille */
  startHp: 100,
  /** Lost when the hand pours straight into a site, permille */
  pourWaste: 200,
  /** Share of the material that a destroyed building leaves as rubble, permille */
  rubble: 350,
  /** Fields are drawn between these sizes (mm) */
  fieldSize: { w: [8 * M, 36 * M], d: [8 * M, 30 * M] },
  meadowSize: { w: [8 * M, 24 * M], d: [8 * M, 24 * M] },
};
/** Buildings that are drawn as a rectangle: least and largest size, null for all others. */
export const drawnSize = (type) => (type === 'field' ? BUILD.fieldSize : type === 'meadow' ? BUILD.meadowSize : null);
/** Impress of a building by its size: a meadow gains with its side, so that a large one is worth more than the ground of a small one. */
export const impressBy = (type, w, d) => (type === 'meadow' ? idiv(BUILDINGS.meadow.impress * isqrt(w * d), 8 * M) : BUILDINGS[type].impress);
/** Damage by flying bodies: kg × mm per tick / divisor; lighter and slower ones do nothing. A rock at 20 m/s takes 263. */
export const IMPACT = { divisor: 19000, minMass: 250, minSpeed: 500 };
const cost = (type) => BUILDINGS[type].wood + BUILDINGS[type].ore;
/** Full crew of a site. */
export const crewOf = (type) => Math.min(24, 4 + Math.trunc(cost(type) / 600));
/** Building time with a full crew: villa 80 s, temple 86 s, wonder about 220 s; small things are quicker (lamp 39 s). */
export const buildTicks = (type) => (cost(type) < 320 ? 200 + Math.trunc((cost(type) * 600) / 320) : 796) + Math.trunc(cost(type) / 72) + Math.trunc(Math.max(0, cost(type) - 4500) / 6);
/** Work of a site in thousandths of a builder's tick: a builder with full performance adds 1000 per tick. */
export const workOf = (type) => WORK_OF[type];
const WORK_OF = Object.fromEntries(Object.keys(BUILDINGS).map((type) => [type, crewOf(type) * buildTicks(type) * BUILD.dayShare]));
/** Workers of a field by its area. */
export const fieldWorkers = (b) => Math.max(3, Math.min(38, Math.trunc((Math.trunc(b.w / M) * Math.trunc(b.d / M)) / 28)));
