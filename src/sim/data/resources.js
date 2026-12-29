// Balance of gathering, storing and carrying (docs/SPIELREGELN.md, sections 4 and 8). Daily yields: JOBS in people.js.

import { M, DAY } from '../fixed.js';
import { JOBS, PEOPLE } from './people.js';
import { CREATURE } from './creature.js';

export const WORK = {
  /** Share of the day (permille) that is left for work after sleep, meals, errands and broken-off walks; the rates below
   *  follow from it so that JOBS.perDay comes out */
  dayShare: 600,
  /** Way from the workplace to the store (mm) for which JOBS.perDay is meant */
  way: 25 * M,
  /** Speed with a load, permille */
  loadedSpeed: 800,
  /** Units a gatherer takes home per walk; builders and those who collect piles load PEOPLE.carry */
  load: { farmer: 80, forester: 150, miner: 125 },
  /** Ticks to pick up or put down a load */
  lift: 10,
  /** This long before nightfall gatherers go home with what they have, ticks */
  homeBefore: 350,
  /** Longest stretch of steady work (tending, praying) before a break is offered, ticks */
  stretch: 50,

  /** Food per farmer and harvest on ground of medium fertility, two harvests a day; the creature counts with the same number */
  crop: CREATURE.fieldFood,
  /** Trees from this size on are felled; they fall after this share of their wood is cut (permille) */
  matureTree: 700, fellAt: 250,
  /** Workers per tree, rock and mine */
  crew: { tree: 2, rock: 3, mine: 12 },

  /** People gather within this distance of the town centre; disciples look this far for the next place of their kind */
  reach: 110 * M, discipleReach: 60 * M,
  /** Set down this close to something, a person becomes its disciple; this close to another adult, they found a family */
  discipleNear: 8 * M, familyNear: 2500,
  /** The hand pours into sites and stores this close to their walls */
  pourReach: 3 * M,
  /** Free people keep their work at least this long, ticks */
  stay: DAY / 4,

  /** Ticks per mana of one worshipper; below this mood it takes twice as long */
  manaTicks: 10, manaMood: 40,
  /** Store of mana: base × 1, 2, 3 for a village, a town, a city (inhabitants); per temple (at most three) more store and flow, permille */
  manaCap: 50000, townFrom: 60, cityFrom: 150, temples: 3, templeCap: 200, templeFlow: 150,

  /** Permille added to the yield by granary, sawmill, smelter and by each of their refiners; further ones count half */
  boost: 250, refiner: 30,
  /** Homes this close to a field or workshop make its people faster, permille */
  homeNear: 30 * M, homeBoost: 1100,

  /** What free people look at. weight: urgency; supply: [days of food left, wanted farmers in permille of the consumption] */
  weight: { farmer: 1000, builder: 700, forester: 500, miner: 450, carrier: 400, worshipper: 200 },
  supply: [[2, 1600], [6, 1300], [12, 1000], [20, 500]],
  /** Below this many days food goes before everything */
  hungerDays: 2,
  /** Wanted stock: base + per head (+ what the sites need) */
  stock: { wood: [1500, 40], ore: [500, 15] },
  /** Largest share of the free people for wood, ore, piles and praying: one in … */
  share: { forester: 2, miner: 3, carrier: 4, worshipper: 4 },
  /** Loose units that call for one more carrier */
  perCarrier: 600,
};

export const FERTILITY = {
  /** Permille: poorest ground, and what water, low and flat ground add at most */
  base: 700, water: 300, low: 150, flat: 150,
  /** Water counts up to this distance, height up to this level (mm), slope up to this steepness (permille) */
  waterReach: 40 * M, lowBelow: 20 * M, flatBelow: 200,
};

/** Working ticks per day; one way there and back including lifting. */
const BUDGET = Math.round((DAY * WORK.dayShare) / 1000);
const TRIP = Math.round(WORK.way / PEOPLE.speed + (WORK.way * 1000) / (PEOPLE.speed * WORK.loadedSpeed)) + WORK.lift;
/** Work (ticks) per farmer until a field is ripe. */
export const TEND = Math.round(BUDGET / 4);
/** Units that really go into one load. */
const haul = (job) => (job === 'farmer' ? Math.min(WORK.crop, WORK.load.farmer) : WORK.load[job]);
/** Thousandths of a tick per unit at the source. */
const rate = (job, tend = 0) => Math.max(500, Math.round((1000 * BUDGET) / JOBS[job].perDay - tend - (1000 * TRIP) / haul(job)));
export const RATE = { farmer: rate('farmer', (1000 * TEND) / WORK.crop), forester: rate('forester'), miner: rate('miner') };
/** Share of walking in the working time, permille. */
const WALK = Object.fromEntries(Object.keys(RATE).map((job) => [job, Math.round((1000 * TRIP * JOBS[job].perDay) / (haul(job) * BUDGET))]));
/** Pace at the workplace (permille) that makes the whole day, walking included, yield `factor` permille. */
export function paceOf(job, factor) {
  const f = Math.max(50, Math.min(1800, factor)), k = WALK[job];
  return Math.trunc(((1000 - k) * 1000 * f) / (1000000 - k * f));
}
