// Balance of gods played by the computer and of free play (docs/SPIELREGELN.md, section 13; all our own estimates).
// Lists have one value per skill: 0 easy, 1 normal, 2 hard. The skill changes pace, care and aggression, never the rules.

import { M } from '../fixed.js';

const MINUTE = 600;

export const RIVAL = {
  /** The mind works once in this many ticks */
  every: 10,

  // ---------- pace: the hand is as fast as a calm, a good and a quick player ----------
  /** mm per tick */
  handSpeed: [2200, 3600, 5000],
  /** Rest after every errand, ticks */
  rest: [130, 32, 14],
  /** Between two things done in menus, ticks */
  menu: [160, 40, 20],
  /** The same three in free play, where nobody is given a head start: measured with a player of fixed skill, npm run player */
  free: { handSpeed: [2200, 3800, 4600], rest: [130, 34, 25], menu: [160, 42, 34] },

  // ---------- care ----------
  /** Good places looked at before one is chosen, and places tested per tick while looking */
  spots: [5, 12, 24], tests: 3,
  /** Throws miss by up to this much, mm */
  miss: [12 * M, 6 * M, 2500],
  /** Sites at the same time, one more per so many adults */
  sites: [1, 2, 2], sitesPer: 25,

  // ---------- aggression ----------
  /** No attack on another god before this tick */
  firstAttack: [34 * MINUTE, 25 * MINUTE, 16 * MINUTE],
  /** Free play, by size of the island: permille of the wait before the first attack on another god. On a small one an army arrives before anybody can arm */
  truce: [1060, 1030, 1000],
  /** Free play: towards a person the easy gods wait longer with their first attack and want to be stronger, so that there is time to build up; permille */
  mild: { wait: [1300, 1000, 1000], need: [1300, 1000, 1000] },
  /** Free play: what a mind does differently on this island so that no temper wins too often, permille of its usual value, 'gods alive:size:skill'.
   *  calm: wait before the first attack on a god. build, arms: share of builders, of soldiers. bold: how much stronger it wants to be than the defence.
   *  A person is never attacked sooner or more boldly than usual because of it. league: patience before it attacks another than the mightiest. stay: guards left at home.
   *  Measured with npm run balance, see SPIELREGELN 13 */
  even: {
    '2:0:0': { cunning: { build: 500, arms: 800, calm: 1500 }, splendid: { arms: 1050 }, warlike: { calm: 950 } },
    '2:0:1': { cunning: { build: 1000 }, splendid: { arms: 1300 }, warlike: { calm: 1250 } },
    '2:0:2': { cunning: { build: 600 }, splendid: { arms: 1300 }, warlike: { calm: 1950 } },
    '2:1:0': { cunning: { build: 525, arms: 800, calm: 1500 }, splendid: { arms: 1025 }, warlike: { calm: 1025 } },
    '2:1:1': { cunning: { build: 1400 }, splendid: { arms: 1025 }, warlike: { calm: 1375 } },
    '2:1:2': { cunning: { build: 850 }, splendid: { arms: 1300 }, warlike: { calm: 1750 } },
    '2:2:0': { cunning: { build: 800, arms: 800, calm: 1400 }, splendid: { arms: 1000 }, warlike: { calm: 1075 } },
    '2:2:1': { cunning: { build: 1000 }, splendid: { arms: 1300 }, warlike: { calm: 1250 } },
    '2:2:2': { cunning: { build: 850 }, splendid: { arms: 1300 }, warlike: { calm: 1750 } },
    '3:0:0': { cunning: { build: 450, arms: 550, calm: 1500 }, splendid: { build: 1500 }, warlike: { calm: 725, bold: 800 } },
    '3:0:1': { cunning: { build: 1400, arms: 1300 }, splendid: { build: 725 }, warlike: { calm: 1225 } },
    '3:0:2': { cunning: { build: 1450, arms: 1300 }, splendid: { build: 800 }, warlike: { calm: 1225 } },
    '3:1:0': { cunning: { build: 375, arms: 475, calm: 1500 }, splendid: { build: 1400 }, warlike: { calm: 700, bold: 800 } },
    '3:1:1': { cunning: { build: 2000, arms: 1300 }, splendid: { build: 750 }, warlike: { calm: 1425 } },
    '3:1:2': { cunning: { build: 1300, arms: 1400 }, splendid: { build: 975 }, warlike: { calm: 2000, arms: 750 } },
    '3:2:0': { cunning: { build: 500, arms: 650, calm: 1500 }, splendid: { build: 1250 }, warlike: { calm: 725, bold: 800 } },
    '3:2:1': { cunning: { build: 2000, arms: 1300 }, splendid: { build: 675 }, warlike: { calm: 1575 } },
    '3:2:2': { cunning: { build: 2000, arms: 1400 }, splendid: { build: 950 }, warlike: { arms: 730, calm: 2000 } },
    '4:0:0': { cunning: { build: 275, arms: 350, bold: 1500, calm: 1500 }, splendid: { build: 1600 }, warlike: { calm: 900, bold: 800 } },
    '4:0:1': { cunning: { build: 1550, arms: 1300 }, splendid: { build: 825 }, warlike: { calm: 1200 } },
    '4:0:2': { cunning: { build: 1800, arms: 1450 }, splendid: { build: 800 }, warlike: { calm: 1300 } },
    '4:1:0': { cunning: { build: 400, arms: 500, bold: 1400, calm: 1500 }, splendid: { build: 1200 }, warlike: { calm: 950, bold: 800 } },
    '4:1:1': { cunning: { build: 1900, arms: 1400 }, splendid: { build: 825 }, warlike: { calm: 1450 } },
    '4:1:2': { cunning: { build: 2000, arms: 1700 }, splendid: { build: 825 }, warlike: { arms: 760, calm: 1900 } },
    '4:2:0': { cunning: { build: 300, arms: 350, bold: 1400, calm: 1500 }, splendid: { build: 1500 }, warlike: { calm: 950, bold: 800 } },
    '4:2:1': { cunning: { build: 1475, arms: 1300 }, splendid: { build: 700 }, warlike: { calm: 1475 } },
    '4:2:2': { cunning: { build: 1875, arms: 1300 }, splendid: { build: 925 }, warlike: { arms: 880, calm: 1550 } },
  },
  /** The same while a person plays, where that makes a difference: set so that each way of playing wins about as often (npm run player) */
  met: {
    '3:1:2': { cunning: { build: 1275, arms: 1300 }, splendid: { build: 825 }, warlike: { calm: 2000, arms: 675 } },
  },
  /** Own strength against the expected defence, permille; loses `haste` per minute after `patience`, down to `least` */
  courage: [1500, 1350, 1150], patience: 48 * MINUTE, haste: 50, least: 500,
  /** After that also more under arms: permille of the grown-ups per minute, at most */
  arming: 12, armed: 700, armedGuards: 600,
  /** Attacks are announced this long before (60 s), and the next one follows no sooner than this */
  warn: MINUTE, pause: [9 * MINUTE, 6 * MINUTE, 4 * MINUTE],
  /** Free play: against people a god arms as they do. As strong as their strongest army, permille; a house of war counts as a platoon about to come */
  wary: [700, 1700, 1900], waryHouse: 150, waryMost: 850,
  /** Free play: the account a computer god keeps of every other god (systems/rival/watch.js), 0 … 1000.
   *  steps: watchful, irritated, beside himself from here on; hold: so much lower before a step is left again
   *  Held up by what stands there: house: the first house of war, or soldiers, of a person or of a computer god, each further one, all further ones at most; wonder: each, at most;
   *  glory: his best town outshines the own one, [permille of its impress, points], only from `gloryFrom` on and not before `gloryAt` (by skill: an easy god leaves time to build); of glory and arms the larger one counts
   *  march: every platoon of `large` men farther than `out` from its own towns, at most; most: all of it together. climb: per second towards that
   *  Deeds: raid: an attack is announced, taken: a town lost to him, fear, favour: permille of the fear and favour he has won in one of the towns (rocks and miracles, dead,
   *  creature; healing, food, dances, fires put out), lured: per head that moved to him, rain: water over one of the towns, `rainNear` around its centre. calm: per minute
   *  What it does, by step: guards: permille of the people under arms; sooner: by skill, permille of the wait before an attack and of the pause after one;
   *  prefer: permille of the value as a target; free: from this step on no other rule protects him (league, waits); post: distance of the guards from the centre */
  watch: {
    steps: [250, 500, 750], hold: 60,
    house: { person: 260, god: 100 }, further: 40, houses: 80, wonder: 220, wonders: 400, glory: [[1300, 150], [1600, 260], [2200, 360]], gloryFrom: 2500, gloryAt: [30 * MINUTE, 16 * MINUTE, 10 * MINUTE], march: 120, marches: 240, large: 15, out: 90 * M, most: 700, climb: 20,
    raid: 160, taken: 350, fear: 700, favour: 1000, lured: 8, rain: 30, rainNear: 90 * M, calm: 45,
    guards: [1000, 1050, 1200, 1400], sooner: [[1000, 1000, 930, 850], [1000, 950, 820, 680], [1000, 950, 820, 680]], prefer: [1000, 1150, 1500, 2200], free: 3, post: [0, 26 * M, 36 * M, 46 * M],
  },
  /** Attackers of a raid that the land has planned, permille */
  raid: [500, 1000, 1000],
  /** Men of a wave from far away who have given up walk to the shore; gone after this time at the latest */
  leaving: 5 * MINUTE,
  /** Raids that do not mean to take the town turn back after this time (the way there included) */
  plunder: 5 * MINUTE,

  // ---------- balance of power, while three or more gods live ----------
  // Lists here (also `beside` and `waits` in MINDS): one value per skill, the last one while four or more live
  /** Power is the strength of the army (10 = one swordsman) and so much per head */
  powerHead: 1,
  /** From this strength of the strongest foreign army on everybody keeps `beside` (MINDS) of the grown-ups under arms */
  alarming: [210, 200, 200, 200],
  /** At most so much of its strength a god leaves at home as guards when it marches against another, whole platoons, permille */
  stay: [350, 350, 350, 0],

  // ---------- town ----------
  /** Empty beds and days of food wanted */
  spareBeds: 8, foodDays: 5,
  /** Farmers beyond what the town eats, permille; more while the stores hold less than foodDays */
  farm: 1150, farmMore: 1700,
  /** Material kept in the stores before the hand stops gathering */
  keep: { wood: 1500, ore: 800 }, oreEnough: 2500, oreShort: 600,
  /** Trees and rocks are looked for this far from the town */
  gather: 130 * M,
  /** Wells and the like get trees beside them: so many per building */
  trees: 3,

  // ---------- war ----------
  /** Men per platoon: most, least */
  platoon: 20, squad: 8,
  /** Engines wanted before a walled town is attacked */
  engines: 2,
  /** An attack is given up after this time, ticks */
  campaign: 9 * MINUTE,
  /** Foreign troops this close to a town are a threat */
  threat: 110 * M,
  /** Free play: archers are met only this close to the centre, by all together; until then they wait this far before it */
  meet: 48 * M, muster: 14 * M,
  /** Garrisons go for enemies this close to the centre, never farther */
  guard: 55 * M,
  /** Strength (10 = one swordsman) an attack needs even against nobody, more per point of impress in permille */
  bold: 60, awed: 5,

  // ---------- miracles ----------
  /** Between two miracles or rocks thrown at others, ticks */
  strike: [2200, 1350, 600],
  /** The creature makes friends or fear in foreign towns up to this far from the closest own one, mm: free play (across the largest island), lands */
  abroad: 310 * M, abroadLand: 260 * M,
  /** Mana kept for emergencies */
  reserve: 2500,
};

/**
 * What a mind strives for. shop: bought in this order; impress, use …: weights in permille; pray, breed, builders: largest share of the grown-ups;
 * army: share of the grown-ups under arms (early … late), late after so many ticks (enough for a whole squad, RIVAL.squad, or nobody comes before the alarm); guards: the same for a god whose wars the land has planned; beside: least share under arms next to a strong army while two rivals live; waits: no attack on a god before while two rivals live; easy: what is different at skill 0. rush: permille of the wait before the first attack, villages: permille of that before a village is attacked, bold: permille of the courage needed. prowl: its creature also frightens others in peace.
 */
export const MINDS = {
  splendid: {
    shop: ['temple', 'well', 'cottage', 'nursery', 'armoury', 'meadow', 'university', 'potteryMarket', 'plantMarket', 'heal', 'baths', 'manor', 'granary', 'archery', 'shield', 'amphitheatre', 'nameWell', 'column', 'siegeworks', 'siren', 'worldtree'],
    impress: 1000, builders: 430, pray: 120, breed: 120, trees: 1, army: [260, 260], guards: [0, 200], easy: { army: [0, 260], builders: 258, late: 18 * MINUTE, rush: 2000 }, late: 32 * MINUTE, rush: 2800, bold: 1500,
    want: { altar: 2, temple: 5, university: 2, nursery: 2, well: 6, meadow: 9, baths: 3, amphitheatre: 3, granary: 1, storehouse: 1, pen: 2, armoury: 1, archery: 1, siegeworks: 1, nameWell: 5, column: 12, potteryMarket: 3, plantMarket: 3, siren: 1, worldtree: 1 },
    early: ['temple'], avoid: [], role: 'entertain', strikes: [],
  },
  warlike: {
    shop: ['armoury', 'archery', 'temple', 'siegeworks', 'well', 'heal', 'smelter', 'tavern', 'pillory', 'strongWall', 'potteryMarket', 'fire', 'nursery', 'granary', 'cottage', 'baths', 'earthquake', 'hailstorm'],
    impress: 1000, builders: 400, pray: 60, breed: 240, trees: 0, army: [700, 650], guards: [500, 600], easy: { builders: 240 }, late: 20 * MINUTE,
    want: { altar: 2, temple: 2, armoury: 2, archery: 1, siegeworks: 1, smelter: 1, well: 3, tavern: 1, pillory: 2, pen: 2, storehouse: 1, nursery: 1, granary: 1, baths: 1, potteryMarket: 3, earthquake: 1, hailstorm: 1 },
    early: ['armoury'], avoid: ['meadow'], role: 'fight', strikes: ['fire'], walls: 1, rush: 870, villages: 372, bold: 600,
  },
  cunning: {
    shop: ['fire', 'temple', 'well', 'pillory', 'potteryMarket', 'university', 'column', 'tavern', 'nursery', 'cave', 'cottage', 'armoury', 'lightning', 'archery', 'heal', 'overgrowth', 'siegeworks', 'plantMarket', 'baths', 'hailstorm', 'siren'],
    impress: 1000, builders: 375, pray: 170, breed: 130, trees: 0, army: [0, 300], guards: [150, 300], beside: [320, 240, 0, 0], waits: [43 * MINUTE, 46 * MINUTE, 30 * MINUTE, 38 * MINUTE], easy: { builders: 180 }, late: 26 * MINUTE,
    want: { altar: 3, temple: 3, well: 4, tavern: 2, pillory: 2, cave: 1, armoury: 1, archery: 1, siegeworks: 1, nursery: 1, pen: 2, storehouse: 1, baths: 2, potteryMarket: 4, plantMarket: 3, university: 2, column: 8, hailstorm: 1, siren: 1 },
    early: [], avoid: ['meadow'], role: 'fight', strikes: ['overgrowth', 'lightning', 'fire'], rocks: 1, sacrifice: 1, prowl: 1,
  },
};

/** Playing together (option seats of free play). colours: to choose from; tend: a computer that stands in for somebody only looks after the town for so long, spends no
 *  tribute and begins no war */
export const SEATS = { least: 2, most: 4, colours: 6, tend: 5 * MINUTE };
/** Gifts to an ally: least and most of a resource at once, pause between two gifts in ticks */
export const GIVE = { least: 50, most: 2000, rest: 100 };

/** Free play. Lengths in mm */
export const SKIRMISH = {
  /** By size: distance of the towns from the middle, radius of the island */
  start: [104 * M, 128 * M, 150 * M], island: [176 * M, 200 * M, 222 * M],
  /** Threshold of the towns of gods: at least `home`, and their own impress × own; after `late` all but the most splendid
   *  god lose `tire` of it per minute (permille), down to `last`, and that one gains as much, up to `firm`: every game finds its end */
  home: 6500, own: 1050, late: 28 * MINUTE, tire: 30, last: 400, firm: 1700,
  people: 36, stock: { food: 1500, wood: 2500, ore: 800 },
  /** Until then the armies of gods leave each other alone: they would be there before a town can arm itself */
  peace: 12 * MINUTE,
  /** Whoever fights this close to the centre of an own town fights for home: blows of armies do so much of their harm, permille. Without it forty archers of
   *  the first minutes take half of all towns */
  shelter: { r: 50 * M, harm: 450 },
  /** Tribute at the start, the same for everybody */
  tribute: 400000,
  /** Neutral villages: threshold (each further one harder) and people */
  village: { threshold: [2600, 3400, 4400, 5600, 7000], people: [12, 14, 16, 18, 20] },
  /** By resources: trees and rocks per town, ore of the mine */
  wealth: { poor: { trees: 90, rocks: 7, mine: 6000 }, normal: { trees: 150, rocks: 12, mine: 12000 }, rich: { trees: 220, rocks: 20, mine: 30000 } },
};
/** How the creatures of computer gods were raised before the game began: leanings by role, and trust */
export const RAISED = {
  entertain: { 'attack.army': 60, 'attack.creature': 100, dance: 100, greet: 100, 'help.build': 60 },
  fight: { 'attack.army': 100, 'attack.creature': 100, 'attack.house': 60 },
  trust: 700,
};
