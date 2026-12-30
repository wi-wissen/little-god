// Balance of people (docs/SPIELREGELN.md, sections 4 and 5). Needs run 0 … 1000 (full), mood 0 … 100.

import { M, DAY } from '../fixed.js';

/** One year of life: 120 s. */
export const YEAR = 1200;

export const PEOPLE = {
  adultAt: 18 * YEAR,
  oldAt: 80 * YEAR,
  dieAt: 90 * YEAR,
  hp: 100,
  /** mm per tick (1.4 m/s; children, old and loaded people slower), +40 % on roads */
  speed: 140,
  /** Food per person and day */
  foodPerDay: 10,
  /** Without food: after two days −10 life per day */
  starveAfter: 2 * DAY, starvePerDay: 10,
  /** Weights for the mood */
  weight: { food: 3, home: 3, rest: 1, care: 1, fun: 1, faith: 1 },
  /** Loss per day */
  decay: { food: 1000, rest: 900, care: 600, fun: 500, faith: 350 },
  /** Child per couple in a home with room, mood ≥ 40 */
  // 1.9 instead of 1.5 days since new homes fill at once: early children eat and need beds long before they work
  childEvery: Math.round(1.9 * DAY), childMood: 40, childRest: 150,
  /** Faster births in reach, permille on top of 1000; a family founder doubles the own couple */
  births: { nursery: 500, fertility: 250, tavern: 200 },
  /** Children with a nursery in reach of their home grow up faster, permille on top */
  grow: 500,
  /** Joy keeps people alive, harshness wears them out: years per day of life, at most so many. Harsh: a pillory, prison or cave in reach of the home, or a mood below `below` */
  span: { joy: 1, most: 10, harsh: -2, least: -15, below: 35 },
  /** Without a nursery in reach children up to this age follow their mother and slow her down (permille of speed) */
  followAge: 8 * YEAR, toddler: 900,
  carry: 150,
  viewRadius: 25 * M,
  /** Performance of people without a disciple's task, permille */
  freeWork: 600,

  // ---------- day (shares of a DAY in ticks; the day starts in the morning) ----------
  /** Everybody thinks once in this many ticks */
  think: 10,
  nightAt: DAY * 4 / 5, eveningAt: Math.round(DAY * 0.66),
  /** People go to bed and get up at slightly different times (ticks) */
  dayJitter: 240,
  /** Who still works this long after nightfall drops everything */
  nightGrace: 200,
  /** Below these values a need sends people off: during work time, in the evening or without work */
  eatBelow: 500, leisureWork: 300, leisureIdle: 700, starvingBelow: 60, tiredBelow: 100, wakeAbove: 400,
  /** One unit of food fills this much; a meal takes this long */
  foodFill: 100, mealTicks: 40,
  /** Gain per tick: asleep at home (outside: every second tick), at a well, altar, tavern … */
  sleepGain: 1, visitGain: 5,
  /** Home need: gain per thought with a home, loss per day without one */
  homeGain: 100, homeLoss: 2000,
  /** Piles of food: eaten when this close, or from further away when the stores are empty */
  pileNear: 10 * M, pileFar: 60 * M,
  /** With empty stores the hungry look for piles once in this many ticks (multiple of think) */
  forage: 100,

  // ---------- movement (mm per tick) ----------
  /** Children and old people, permille of speed */
  slow: 800, play: 220, flee: 260,

  // ---------- life ----------
  /** Impact: damage = (v − from) × perMs, v in m/s; from in mm per tick */
  impactFrom: 800, impactPerMs: 8,
  /** Lying after a landing */
  downTicks: 20,
  /** Named people lie dazed this long instead of dying and get up with this much life */
  dazedTicks: 300, dazedHp: 50,
  corpseTicks: DAY, buriedAfter: 300,
  /** Homes and births are looked after once in this many ticks */
  housingEvery: 40,
  /** A person set down this close to a foreign town of the same god joins it */
  joinRadius: 120 * M,
  /** Set down this close to the walls of the centre a disciple is dismissed */
  atCentre: 2 * M,

  // ---------- mood (points) ----------
  /** Neighbours: HOME_AURA, TRADE_AURA in buildings.js. crowd: every home beyond `from` within r; joy: small things of beauty within joyR */
  surround: {
    limit: 20, road: 3, corpse: -10, slum: -10, crowdR: 18 * M, crowdFrom: 6, crowd: -2,
    joyR: 20 * M, joyMax: 8, joy: { meadow: 4, fertility: 2, column: 2, lamp: 1, well: 2, nameWell: 2 },
  },
  /** Riot below, joy above (only under good gods); performance in permille */
  /** Mood points a household is worse off while its hearth is cold (building.cold) */
  cold: 20,
  riotBelow: 25, riotWork: 500, joyAbove: 75, joyWork: 150,

  // ---------- reactions ----------
  scareRadius: 10 * M, scareSpeed: 300, fleeTicks: 60, fleeWay: 14 * M,
  fireRadius: 9 * M, monsterRadius: 16 * M,
  handRadius: 14 * M, evilAlign: -200,
};

/** Special effects in reach (r of the building), once per type. mood: points for homes, old: for old people there on top,
 *  work: performance in permille where somebody works */
export const PERKS = {
  retirement: { mood: 2, old: 15 },
  university: { mood: 5 },
  // Wood close by, and light to work by
  sawmill: { mood: 0, work: 50 }, lamp: { mood: 0, work: 30 },
  pillory: { mood: -4, work: 100 }, prison: { mood: -8, work: 150 }, cave: { mood: -15, work: 300 },
};

/** Joy against diligence: what a building makes of the work around it, permille of performance [beside its walls, at the edge of r], by the kind of place: fields, trades
 *  (granary, sawmill, smelter) or all who work there. Each kind of building counts once, the strongest of its kind. strength: one screw for the whole table, permille.
 *  most, least: limits of everything around together, PERKS included */
export const ZEAL = {
  strength: 1000, most: 400, least: -200,
  of: {
    university: { r: 40 * M, field: [220, 50], trade: [220, 50] },
    storehouse: { r: 50 * M, field: [170, 50], trade: [120, 50] },
    graveyard: { r: 35 * M, all: [100, 20] },
    tavern: { r: 35 * M, trade: [-150, -50] },
    amphitheatre: { r: 60 * M, trade: [-150, -50] },
    baths: { r: 40 * M, trade: [-120, -50], field: [-100, -20] },
  },
};

/** Building wishes: which buildings answer a need, cheapest first; scores 0 … 1000. */
export const WISH = {
  answers: { home: ['villa', 'house', 'hut'], food: ['field'], store: ['storehouse'], fun: ['tavern', 'potteryMarket', 'plantMarket', 'statueMarket', 'amphitheatre'], care: ['well', 'nameWell', 'baths'], faith: ['altar', 'temple'] },
  /** Food for this many days is enough; stores fuller than this (permille) call for another one with this score */
  foodDays: 3, storeFull: 900, store: 300,
  /** Least share of empty beds (permille) and the weight of a full town */
  spare: 100, full: 500,
  /** Weight of a service that no building offers in reach of the homes; what is already under way is not wished for again */
  service: 700,
  /** Weaker wishes are not shown */
  least: 50,
};

/** Units per disciple and day; the share of walking is contained (B/E in the rules). */
export const JOBS = {
  farmer: { res: 'food', perDay: 120 }, forester: { res: 'wood', perDay: 450 }, miner: { res: 'ore', perDay: 300 },
  builder: {}, worshipper: {}, breeder: {}, refiner: {},
};

/** Figures of the story, 1 woman, 0 man, as their models are (render/near/speakers.js). For everybody whose land says nothing else. @type {Record<string, 0|1>} */
export const NAMED_SEX = {
  flaum: 1, russ: 1, mira: 1, oda: 1, bero: 0, lotte: 1, hein: 0, pim: 0, cousin: 0,
  icenose: 1, grit: 1, ulf: 0, hromm: 0, jorun: 1, enna: 1, bathkeeper: 0,
  kio: 0, principal: 1, cherrylady: 1, herald: 0, anju: 1, rako: 0, nuri: 1, umi: 0, bo: 0,
  ixa: 1, sefa: 1, kolm: 0, pok: 0, teo: 0,
  dancer: 1, harbourmaster: 0, trader: 0, bidder1: 1, bidder2: 1, tour1: 1, tour2: 0, tour3: 0, tour4: 1,
  patrol1: 0, patrol2: 0, guard1: 0, guard2: 1, guard3: 0, guard4: 1,
  // children of the small hidden things (systems/trifles.js)
  seeker: 1, hider: 0, hider2: 1, shiverer: 0, angler: 0, dozer: 0, skipper: 0, sister: 1, watch1: 0, watch2: 0, watch3: 0, beadsman: 0, carrier1: 0, carrier2: 1, guide1: 0, guide2: 1,
  overseer: 0, fishmonger: 0, inspector: 0, buyer1: 1, buyer2: 0,
  boy: 0, relief1: 0, relief2: 0, drumgirl: 1, miller: 0, veit: 0, veitWife: 1, spy: 0,
};
