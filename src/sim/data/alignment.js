// Good and evil (docs/SPIELREGELN.md, section 9). Amounts in thousandths of a percentage point; good is positive.

export const DEEDS = {
  groupFast: 2000, groupRefused: -1000, groupStarved: -2000,
  /** Once a day */
  happy: 1000, neglected: -1000, spacious: 300, slum: -300,
  starved: -100, healed: 30,
  sacrificed: -2000, sacrificedAnimal: -500, killed: -500,
  cultivated: 20, entangled: -20, blockaded: -100, treePlanted: 20, treeWatered: 20, treeUprooted: -20,
  buildGood: 500, buildEvil: -500,
  siren: 20, cityTaken: -3000, villageRuined: -6000,
};

export const ALIGN = {
  /** Every repetition counts this much (permille) of the one before, down to `least` (permille); recovery in permille per day */
  repeat: 996, least: 50, recover: 10,
  /** In the campaign everyday life alone makes nobody good or evil: from `reach` (state, 1000 = 100 %) on these deeds count only so much (permille) in that
   *  direction. What the quests bring, and grave deeds (killing, sacrifice, conquest), always count in full. Free play knows no such limit */
  everyday: { keys: ['groupFast', 'groupRefused', 'happy', 'neglected', 'spacious', 'slum', 'starved', 'healed', 'cultivated', 'entangled', 'blockaded', 'treePlanted', 'treeWatered', 'treeUprooted', 'buildGood', 'buildEvil', 'siren'], reach: 250, beyond: 100 },
  /** Mood of the people for the daily deeds */
  happyAbove: 75, neglectedBelow: 35,
  /** Deaths that are no deed of the god: the creature's own meals, sacrifices (counted there), battles */
  exempt: ['eaten', 'sacrifice', 'battle'],
  /** Most repetitions of one call that count */
  most: 100,
};
