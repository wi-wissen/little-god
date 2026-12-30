// Named cues, not simulation ticks. Position comes from the hit, even when the object has since moved.
import { WONDERS } from '../sim/data/wonders.js';
import { audio } from './bus.js';

const wonderBanks = { earthquake: 'fault', hailstorm: 'hail', worldtree: 'canopy' };
const personal = {
  chime: 'discover',
  questNew: 'paper', questDone: 'discover', trifle: 'coins', unlocked: 'coins', tribute: 'coins',
  reject: 'board', ordered: 'banner', noWay: 'board', warning: 'horn', blaze: 'horn', levelUp: 'discover',
  ending: 'boat', landLost: 'gate', landWon: 'cheer', godOut: 'gate', creatureSkill: 'discover', dayTime: 'lift', groupComes: 'paper',
  groupRefused: 'paper', peace: 'discover', peaceOver: 'horn', charged: 'discover', stance: 'banner',
};
const cues = {
  buildStart: 'board', storeyStart: 'board', storey: 'wood', repaired: 'hammer', mended: 'hammer',
  destroyed: 'collapse', demolished: 'collapse', wallBroken: 'collapse', engineLost: 'collapse',
  burnt: 'rubble', treeFelled: 'tree', engineStart: 'board', engineHit: 'wood', siegeHit: 'rubble',
  road: 'gravel', unroad: 'gravel', disciple: 'discover', converted: 'cheer',
  mustering: 'banner', mustered: 'horn', rally: 'horn', armed: 'blade', dismissed: 'banner', rout: 'panic',
  merged: 'banner', fell: 'bash', clash: 'blade', blow: 'bash', duel: 'horn', duelEnd: 'cheer', duelBlow: 'bash',
  lost: 'splash', wasted: 'sift', dazed: 'gasp', animalDied: 'bash', fetched: 'wood', gift: 'coins', stolen: 'lift', yielded: 'banner', groupJoins: 'cheer', groupHunted: 'panic',
  townTaken: 'cheer', townEmpty: 'gate', defected: 'banner', relicHome: 'wood', born: 'laugh',
  fireOut: 'forge', shieldHit: 'shield', sacrifice: 'prepare',
  watered: 'water', washed: 'splash', pushed: 'wave', caught: 'bash', toy: 'wood', linked: 'banner',
  arrived: 'boat', landed: 'boat', ashFall: 'hurricane', swallowed: 'gravel',
  lava: 'eruption', lavaCooled: 'forge', vent: 'fireCast',
  lightning: 'thunder', quake: 'quake',
};
const resource = { food: 'food', wood: 'wood', ore: 'stone' };
const voices = {
  stroked: 'Happy', creatureCalm: 'Happy', creatureConsoled: 'Happy', creatureGentle: 'Happy',
  creatureVexed: 'Hurt', creatureFaint: 'Hurt', creatureNudged: 'Hurt', creatureHurt: 'Hurt',
  creatureRoar: 'Roar', creatureFrantic: 'Roar', creatureTantrum: 'Roar',
  creatureNo: 'Call', creatureCame: 'Call', creatureLonely: 'Call', creatureHides: 'Call',
  creatureHeld: 'Call', creatureWake: 'Call', creatureOops: 'Call', creatureChose: 'Happy',
};
const deedSounds = {
  'quirk.howl': 'Roar', 'quirk.mane': 'Happy', 'quirk.mimic': 'Happy', 'quirk.chew': 'chew',
  'quirk.inspect': 'Call', 'quirk.stalk': 'Call', 'help.build': 'hammer', 'help.repair': 'hammer',
  'help.food': 'food', 'help.wood': 'wood', 'help.ore': 'stone', 'help.water': 'water',
  'throw.rock': 'throw', 'throw.person': 'throw', 'vice.topple': 'bash', 'vice.snatch': 'lift',
  greet: 'Happy', play: 'Happy', 'play.toy': 'Happy', dance: 'Happy', steal: 'lift', tussle: 'bash',
};

export function vocal(c, mood) {
  const injury = mood === 'Hurt';
  const suffix = injury && !['tiger', 'lion', 'deer', 'panda', 'penguin'].includes(c.species) ? 'Call' : mood;
  return { key: c.species + suffix, rate: (1.14 - .19 * c.grow / 1000) * (injury ? 1.11 : 1) };
}

export function material(entity) {
  if (entity?.kind === 'pile') return resource[entity.res];
  return ({ tree: 'wood', rock: 'stone', person: 'bash', animal: 'bash', relic: 'wood', toy: 'bash' })[entity?.kind] ?? 'gravel';
}

export class Events {
  constructor(mix) {
    this.mix = mix;
    this.bounces = new Map();
    this.held = new Map();
  }

  receive(e, sim, god) {
    const { type, id } = e, own = e.god === god;
    const entity = sim.get(id);
    const at = Number.isFinite(e.x) && Number.isFinite(e.z) ? e : entity;
    const play = (k, gain, reach = 53, gap = .18, extra) => this.mix.play(k, at, gain, { reach, gap, ...extra });
    const main = { priority: 4, duck: true };
    if (Object.hasOwn(personal, type)) {
      if (own || type === 'peace' || type === 'peaceOver') this.mix.play(personal[type], null, type === 'warning' ? .61 : .37,
        { group: 'interface', gap: type === 'tribute' ? 1.5 : .48, priority: 3 });
      return;
    }
    if (type === 'creatureDeed' || Object.hasOwn(voices, type)) {
      if (entity?.kind !== 'creature') return;
      const mood = voices[type] ?? (e.deed.startsWith('eat.') ? 'chew' : deedSounds[e.deed]);
      if (!mood) return;
      const { key, rate } = /^[A-Z]/.test(mood) ? vocal(entity, mood) : { key: mood, rate: 1 };
      return play(key, .78, mood === 'Roar' ? 140 : 79, mood === 'Happy' ? 3.2 : 1.35,
        { rate, group: 'creatures', tag: 'voice' + id, priority: 3 });
    }
    switch (type) {
      case 'damaged':
        // Ongoing burn damage has its own flame bed. Only give a heavy hit a short debris tail.
        if (entity && e.hp && e.amount >= 40 && !sim.cache.burning?.has(id)) play('gravel', .28, 46, 1.8);
        return;
      case 'sacrifice':
      case 'eaten':
      case 'swallowed':
      case 'animalDied':
      case 'died':
        this.held.delete(id);
        return play(cues[type] ?? 'bash', .34, 34, .6);
      case 'grabbed':
        for (const k of this.held.keys()) if (!sim.get(k)) this.held.delete(k);
        if (entity) this.held.set(id, material(entity));
        play('lift', .34, 86);
        return play(({ tree: 'tree', rock: 'gravel', person: 'gasp' })[entity?.kind] ?? 'wave', .68, 87);
      case 'setDown':
      case 'impact': {
        const sound = entity ? material(entity) : this.held.get(id) ?? 'gravel';
        this.held.delete(id);
        // the long table: the same dull thud on the first square and at the keystone
        if (type === 'setDown' && entity?.relic === 'table') return play('board', .85, 90, .3, { rate: .62 });
        const speed = type === 'impact' ? Math.min(1, e.speed / 1500) : .39;
        return play(sound, .16 + .76 * speed, 45 + speed * 43, .105, { rate: 1.1 - speed * .22 });
      }
      case 'thrown': return play('throw', .54, 75);
      case 'splash':
        this.held.delete(id);
        return play('splash', .4 + .44 * Math.min(1, e.speed / 1500), 74);
      case 'rest': this.held.delete(id); return;
      case 'stored': return play(resource[e.res], own ? .58 : .32, 54, .62);
      case 'shot': return play(e.arm === 'catapult' ? 'siege' : 'arrow', .6, 74, .11);
      case 'hurt': return play('gasp', .34, 29, 1.2);
      case 'animalBorn': return play(e.species, .32, 29, 4, { group: 'nature' });
      case 'built':
        play('wood', .65, 75);
        return play('cheer', .35, 75, 4);
      case 'prepared':
        if (own && e.miracle === 'overgrowth' && audio.volume && audio.levels.effects) this.mix.load('roots');
        if (own) this.mix.play(e.miracle === 'lightning' ? 'charge' : 'prepare', null, .58, { priority: 3 });
        return;
      case 'miracle':
        if (e.miracle === 'fire') return play('fireCast', .8, 84);
        if (e.mode === 'throw') return play('throw', .48, 70);
        return;
      case 'miracleHit':
        if (e.miracle === 'lightning') return; // the strike event carries the jump number
        if (e.miracle === 'fire') {
          const n = this.bounces.get(id) ?? 0;
          this.bounces.set(id, n + 1);
          return play(n ? 'skip' : 'fireHit', .95 * .79 ** n, 98, .075, { priority: 3 });
        }
        if (e.miracle === 'overgrowth') return play(e.mode === 'pour' ? 'bloom' : 'bind', .7, 95, .4, main);
        return play(e.miracle, .82, 85, .4, main);
      case 'miracleEnd': this.bounces.delete(id); return;
      case 'strike':
        return e.n ? play('arc', .78 - .045 * e.n, 105, .052, { priority: 3 })
          : play('judgement', 1, 175, .38, main);
      case 'sprout': return e.miracle === 'overgrowth' ? play('leaf', .26, 42, .65) : play('lift', .55, 65, .34);
      case 'vinesCut': return play('sever', .64, 56);
      case 'wonder':
        if (wonderBanks[e.wonder] && audio.volume && audio.levels.effects) this.mix.load(wonderBanks[e.wonder]);
        return play('charge', .69, 190, 1);
      case 'wonderBegins':
        return play(({ earthquake: 'quake', hailstorm: 'thunder', worldtree: 'treeRise' })[e.wonder] ?? e.wonder, .88, 230, .85, main);
      case 'wonderEnd':
        if (e.wonder === 'worldtree') return e.destroyed ? play('treeFall', .85, 140, .5, main) : play('treeFade', .4, 82, .5);
        return;
      case 'healed':
        // A whole group can heal on the same tick. Leave space between pulses.
        if (e.wonder === 'worldtree') play('renew', .18, 46, 9);
        return;
      case 'hail': {
        const { first, last } = WONDERS.hailstorm;
        const strength = (e.hit - first) / (last - first);
        return play(strength < .5 ? 'sleet' : 'hailHit', .28 + .36 * strength, 78, .3, { rate: 1.08 - .21 * strength });
      }
      case 'rift': return play('fissure', .55, 98, .26);
      default: {
        const key = Object.hasOwn(cues, type) && cues[type];
        if (key) play(key, .55, key === 'thunder' ? 240 : 65, key === 'cheer' || key === 'collapse' ? 2.8 : .34);
      }
    }
  }
}
