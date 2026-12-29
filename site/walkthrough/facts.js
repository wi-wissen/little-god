// Numbers of the game that the walkthrough names. They are read, never typed: { key: number }, in the texts as {key}.

import { ARMS } from '../../src/sim/data/army.js';
import { AIMS, PRICES } from '../../src/sim/data/tribute.js';
import { BUILDINGS, SAME_MIN } from '../../src/sim/data/buildings.js';
import { DAY } from '../../src/sim/fixed.js';
import { GOALS } from '../../src/sim/data/goals.js';
import { PEOPLE } from '../../src/sim/data/people.js';
import { IMPRESS } from '../../src/sim/data/impress.js';
import { MIRACLES, SACRIFICE } from '../../src/sim/data/miracles.js';

const MINUTE = 600;

export const FACTS = {
  villaWood: BUILDINGS.villa.wood, villaBeds: BUILDINGS.villa.beds,
  potteryTribute: PRICES.potteryMarket, plantTribute: PRICES.plantMarket, universityImpress: BUILDINGS.university.impress, bathsImpress: BUILDINGS.baths.impress, potteryWood: BUILDINGS.potteryMarket.wood, potteryOre: BUILDINGS.potteryMarket.ore, potteryImpress: BUILDINGS.potteryMarket.impress, penWood: BUILDINGS.pen.wood, penImpress: BUILDINGS.pen.impress, fameImpress: IMPRESS.fame, infamyImpress: IMPRESS.infamy,
  people75Tribute: AIMS.people75.tribute, wellTribute: PRICES.well, wellWood: BUILDINGS.well.wood, wellOre: BUILDINGS.well.ore, meadowTribute: PRICES.meadow, severalTribute: PRICES['hand.several'],
  aimPrayers: AIMS.worshippers.goal, aimPrayersTribute: AIMS.worshippers.tribute, aimLessonTribute: AIMS.lesson.tribute, unharmedTribute: AIMS.unharmed.tribute, peacefulTribute: AIMS.peaceful.tribute,
  beastMana: SACRIFICE.animal, personLeast: Math.min(...SACRIFICE.ages.map((a) => a[1])), personMost: Math.max(...SACRIFICE.ages.map((a) => a[1])),
  dayMinutes: DAY / MINUTE, perDay: PEOPLE.foodPerDay,
  wonBeach: GOALS.won.beach,
  altarWood: BUILDINGS.altar.wood, templeTribute: PRICES.temple, templeOre: BUILDINGS.temple.ore, waterMana: MIRACLES.water.mana, roadImpress: IMPRESS.road,
  nurseryTribute: PRICES.nursery, universityTribute: PRICES.university, armouryTribute: PRICES.armoury, armouryWood: BUILDINGS.armoury.wood, armouryOre: BUILDINGS.armoury.ore, swordOre: ARMS.sword.cost.ore, treeImpress: IMPRESS.tree,
  people150Tribute: AIMS.people150.tribute, towns3Tribute: AIMS.towns3.tribute, raidPay: 5000, wonFjell: GOALS.won.fjell,
  bathsTribute: PRICES.baths, retirementTribute: PRICES.retirement, extremeTribute: AIMS.extreme.tribute, size5Tribute: AIMS.size5.tribute, duelTribute: AIMS.duel.tribute, wonHighfjell: GOALS.won.highfjell,
  amphiTribute: PRICES.amphitheatre, amphiImpress: BUILDINGS.amphitheatre.impress, wonBlossom: GOALS.won.blossom,
  overgrowthTribute: PRICES.overgrowth, lightningTribute: PRICES.lightning, overgrowthMana: MIRACLES.overgrowth.mana, lightningMana: MIRACLES.lightning.mana, wonderTribute: AIMS.wonder.tribute,
  size8Tribute: AIMS.size8.tribute, towns4Tribute: AIMS.towns4.tribute, creatureKit: PRICES['creature.fight.1'] + PRICES['creature.lightning'] + PRICES['creature.heal'], wonLake: GOALS.won.lake, wonBlack: GOALS.won.black, wonLindra: GOALS.won.lindra, manorTribute: PRICES.manor, columnTribute: PRICES.column, hurricaneTribute: PRICES.hurricane, size12Tribute: AIMS.size12.tribute, people300Tribute: AIMS.people300.tribute,
  wonCove: GOALS.won.cove, rainPay: 5000,
};

/** Price of a building: tribute, wood, ore */
export const build = (type) => { const { wood, ore } = BUILDINGS[type]; return { tribute: PRICES[type] ?? 0, wood, ore }; };
/** What the n-th building of a kind adds to the impress by itself */
export const worth = (type, n) => { const b = BUILDINGS[type]; let f = 1000; for (let i = 1; i < n; i++) f = Math.max(SAME_MIN, Math.trunc((f * b.same) / 1000)); return Math.trunc((b.impress * f) / 1000); };

/** 20000 → "8.000" / "8,000" */
export const number = (n, lang) => String(n).replace('-', '−').replace(/\B(?=(\d{3})+$)/g, lang === 'de' ? '.' : ',');
/** Puts the numbers into a text; {name} stays for the page, `own`: numbers of the land (its `pays`). @param {string} s @param {string} lang @param {Record<string, number>} [own] */
export const fill = (s, lang, own = {}) => s.replace(/\{(\w+)\}/g, (all, k) => (k === 'name' ? all : k in own ? number(own[k], lang) : k in FACTS ? number(FACTS[k], lang) : (() => { throw new Error(`fact ${k}`); })()));
