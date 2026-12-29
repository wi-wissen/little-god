// Labels around the campaign: lands, towns, kinds of quests, what goals count. The lines themselves: campaign.js (generated).
import lines from './campaign.js';
import { titles } from '../titles.js';

/** Steps of land 1; the document names them only in its table */
const steps = { 'l1.t01.name': 'Pull the island', 'l1.t02.name': 'Turn the island', 'l1.t03.name': 'Closer', 'l1.t1.name': 'The table', 'l1.t2.name': 'Wood', 'l1.t3.name': 'A villa', 'l1.t4.name': 'Stroking', 'l1.t5.name': 'Disciples', 'l1.t6.name': 'Worshippers' };

export default {
  'land.beach': 'The Beach', 'land.cove': 'Small Bay', 'land.fjell': 'Fjell', 'land.highfjell': 'High Fjell', 'land.blossom': 'Blossom Coast',
  'land.lake': 'The Silent Lake', 'land.black': 'Black Beach', 'land.lindra': 'Lindra',
  'town.home': 'New Lindra', 'town.reed': 'Reedside',
  'town.ford': 'Icewade', 'town.throne': 'Thunder Ridge', 'town.salt': 'Salthook', 'town.over': 'Overtop', 'town.grim': 'Grimholt',
  'town.ice': 'Icenose', 'town.murr': 'Grumbledale', 'town.thun': 'Thunderstead', 'town.high': 'High Hromm', 'town.steam': 'Steamhole',
  'town.silk': 'Silkhaven', 'town.cherry': 'Cherry Hollow', 'town.tea': 'Tea Hill', 'town.mirror': 'Mirrormere', 'town.moon': 'Moonpier',
  'town.mist': 'Mistford', 'town.fly': 'Dragonfly', 'town.slag': 'Slag', 'town.ember': 'Emberwatch', 'town.cold': 'Coldforge',
  'town.gate': 'Sootgate', 'town.ash': 'Ashground', 'town.forge': 'Highforge',
  'quest.kind.gold': 'Duty', 'quest.kind.silver': 'Side quest', 'quest.kind.bronze': 'Practice', 'quest.kind.aim': 'Small goal',
  'speaker.mountain': 'Voice from the mountain', 'quest.last': 'Put the table on the lit spot beside Tezca.',
  'quest.goal': 'This is your task in this land.', 'quest.scroll': 'Somebody is waiting for you here.', 'quest.reward': '{n} tribute', 'aim.event': 'Well done', 'result.won': 'Land won',
  'result.lost': 'Land lost', 'result.next': 'On to the next land', 'result.stay': 'Stay a little longer', 'result.again': 'Try again',
  // Values of systems/goals/values.js as parts of a goal
  'goal.people': 'People', 'goal.mood': 'Mood', 'goal.impress': 'Impressiveness', 'goal.threshold': 'Threshold', 'goal.stock': 'In store',
  'goal.built': 'Finished buildings', 'goal.gone': 'Won', 'goal.owner': 'Belongs to', 'goal.disciples': 'Disciples', 'goal.favour': 'Favour',
  'goal.fear': 'Fear', 'goal.homeless': 'Homeless', 'goal.hungry': 'Hungry towns', 'goal.waiting': 'Waiting sites', 'goal.watching': 'Look there', 'goal.unmanned': 'Sites without hands', 'goal.zeal': 'Pace of work',
  'goal.near': 'In place', 'goal.held': 'In the hand', 'goal.far': 'Distance', 'goal.height': 'Height', 'goal.there': 'In place',
  'goal.role': 'Task of the creature', 'goal.align': 'Alignment', 'goal.mana': 'Mana', 'goal.tribute': 'Tribute', 'goal.unlocked': 'Unlocked',
  'goal.stance': 'Relations', 'goal.flag': 'Happened', 'goal.foes': 'Enemies in the land', 'goal.raids': 'Attacks', 'goal.attacked': 'Under attack', 'goal.time': 'Time',
  'goal.night': 'Night', 'goal.since': 'Time since', 'goal.open': 'Open for', 'goal.working': 'At work', 'goal.heard': 'Line has ended', 'goal.steered': 'Moved', 'goal.sites': 'Building sites', 'goal.idle': 'Quiet', 'goal.groups': 'Waiting groups',
  'goal.event': 'Done', 'goal.for': 'Without a break', 'goal.clock': '{done} of {all}', 'goal.clock.min': '{n} min', 'goal.clock.s': '{n} s',
  ...steps, ...titles({ ...lines, ...steps }),
};
