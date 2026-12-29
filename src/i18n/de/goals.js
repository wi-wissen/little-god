// Labels around the campaign: lands, towns, kinds of quests, what goals count. The lines themselves: campaign.js (generated).
import lines from './campaign.js';
import { titles } from '../titles.js';

/** Steps of land 1; the document names them only in its table */
const steps = { 'l1.t01.name': 'Insel ziehen', 'l1.t02.name': 'Insel drehen', 'l1.t03.name': 'Näher heran', 'l1.t1.name': 'Der Tisch', 'l1.t2.name': 'Holz', 'l1.t3.name': 'Eine Villa', 'l1.t4.name': 'Streicheln', 'l1.t5.name': 'Jünger', 'l1.t6.name': 'Beter' };

export default {
  'land.beach': 'Der Strand', 'land.cove': 'Kleine Bucht', 'land.fjell': 'Fjell', 'land.highfjell': 'Hoher Fjell', 'land.blossom': 'Blütenküste',
  'land.lake': 'Der stille See', 'land.black': 'Schwarzer Strand', 'land.lindra': 'Lindra',
  'town.home': 'Neu-Lindra', 'town.reed': 'Schilfrand',
  'town.ford': 'Eisfurt', 'town.throne': 'Donnerfirst', 'town.salt': 'Salzhaken', 'town.over': 'Obendrüber', 'town.grim': 'Grimholt',
  'town.ice': 'Eisnase', 'town.murr': 'Murrdal', 'town.thun': 'Donnerstett', 'town.high': 'Hohenhromm', 'town.steam': 'Dampfloch',
  'town.silk': 'Seidenhafen', 'town.cherry': 'Kirschgrund', 'town.tea': 'Teehügel', 'town.mirror': 'Spiegelau', 'town.moon': 'Mondsteg',
  'town.mist': 'Nebelfurt', 'town.fly': 'Libellen', 'town.slag': 'Schlacke', 'town.ember': 'Glutwacht', 'town.cold': 'Kalte Esse',
  'town.gate': 'Rußtor', 'town.ash': 'Aschgrund', 'town.forge': 'Hohe Esse',
  'quest.kind.gold': 'Pflicht', 'quest.kind.silver': 'Nebenauftrag', 'quest.kind.bronze': 'Übung', 'quest.kind.aim': 'Kleines Ziel',
  'speaker.mountain': 'Stimme vom Berg', 'quest.last': 'Stell den Tisch auf die helle Stelle neben Tezca.',
  'quest.goal': 'Das ist deine Aufgabe in diesem Land.', 'quest.scroll': 'Hier wartet jemand auf dich.', 'quest.reward': '{n} Tribut', 'aim.event': 'Gut gemacht', 'result.won': 'Land gewonnen',
  'result.lost': 'Land verloren', 'result.next': 'Weiter ins nächste Land', 'result.stay': 'Noch ein wenig bleiben',
  'result.again': 'Noch einmal versuchen',
  // Values of systems/goals/values.js as parts of a goal
  'goal.people': 'Menschen', 'goal.mood': 'Zufriedenheit', 'goal.impress': 'Eindruck', 'goal.threshold': 'Schwelle', 'goal.stock': 'Im Lager',
  'goal.built': 'Fertige Gebäude', 'goal.gone': 'Gewonnen', 'goal.owner': 'Zugehörig', 'goal.disciples': 'Jünger', 'goal.favour': 'Gunst',
  'goal.fear': 'Furcht', 'goal.homeless': 'Ohne Haus', 'goal.hungry': 'Hungrige Städte', 'goal.waiting': 'Wartende Baustellen', 'goal.watching': 'Hinsehen', 'goal.unmanned': 'Baustellen ohne Leute',
  'goal.zeal': 'Leistung', 'goal.near': 'Am Ziel', 'goal.held': 'In der Hand', 'goal.far': 'Entfernung', 'goal.height': 'Höhe',
  'goal.there': 'Vorhanden', 'goal.role': 'Aufgabe der Kreatur', 'goal.align': 'Gesinnung', 'goal.mana': 'Mana', 'goal.tribute': 'Tribut',
  'goal.unlocked': 'Freigeschaltet', 'goal.stance': 'Haltung', 'goal.flag': 'Geschehen', 'goal.foes': 'Feinde im Land', 'goal.raids': 'Angriffe', 'goal.attacked': 'Unter Angriff',
  'goal.time': 'Zeit', 'goal.night': 'Nacht', 'goal.since': 'Zeit seitdem', 'goal.open': 'Offen seit', 'goal.working': 'Bei der Arbeit', 'goal.heard': 'Zeile zu Ende', 'goal.steered': 'Bewegt', 'goal.sites': 'Baustellen', 'goal.idle': 'Ruhe',
  'goal.groups': 'Wartende Gruppen', 'goal.event': 'Geschafft', 'goal.for': 'Ohne Pause', 'goal.clock': '{done} von {all}', 'goal.clock.min': '{n} Min.', 'goal.clock.s': '{n} Sek.',
  ...steps, ...titles({ ...lines, ...steps }),
};
