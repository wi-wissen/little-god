// Now and then somebody has a word about the weather. Everything is decided here, out of the events of the simulation, their ticks and the
// seed; the simulation knows nothing of it, so no hash and no saved game changes. Texts: i18n/*/weather.js.
//
// Few and never soon again: a pause after every remark, a longer one for the same words. Silent in scenes, while others speak, in fights, and
// once the land is decided; a remark that finds no quiet moment is dropped.

import { WET } from '../sim/data/weather.js';
import { named } from '../sim/systems/people.js';
import { VALUES } from '../sim/systems/goals/values.js';
import { view } from '../sim/systems/goals/world.js';

/** Who speaks: sky.<topic>.<n>. Of the villagers only Mira and Oda are everywhere, as in the lines for all lands; Bero has to be there. */
export const SPEAKERS = {
  drought: ['flaum', 'russ', 'oda', 'bero'],
  relief: ['mira', 'flaum', 'russ'],
  rain: ['oda', 'russ', 'flaum'],
  storm: ['flaum', 'russ', 'mira', 'bero'],
  thunder: ['oda', 'russ', 'flaum'],
  strike: ['russ', 'mira'],
  fog: ['mira', 'russ', 'oda', 'bero'],
  firstSnow: ['flaum', 'mira', 'russ'],
  snow: ['oda', 'russ'],
};
/** How often somebody says something about it, in percent */
const CHANCE = { drought: 80, relief: 100, rain: 40, storm: 100, thunder: 60, strike: 100, fog: 70, firstSnow: 100, snow: 40 };
/** Ticks. quiet: at the beginning of a land; loaded: after a saved game has been opened; after: pause after a remark; again: before the same words come back; begin: until the weather can be
 *  seen; flash: after a lightning; keep: so long a remark waits for a quiet moment; calm: silence after somebody else has spoken */
export const TALK = { quiet: 1800, loaded: 600, after: 3000, again: 18000, begin: 250, flash: 15, keep: 400, calm: 80 };
/** From this strength on a clear sky dries out the land */
const DRY = 500;

/** Always the same number for the same moment of the same game, 0 … n − 1 */
function lot(sim, tick, n) { let h = Math.imul(sim.seed ^ Math.imul(tick, 0x9e3779b1), 0x85ebca6b); h ^= h >>> 15; h = Math.imul(h, 0xc2b2ae35); return ((h ^ (h >>> 13)) >>> 0) % n; }

const talks = new WeakMap();
/** What is remembered for a game; a world that comes from another player in the middle of it is the same game. */
function talkOf(engine) {
  const { sim } = engine, old = talks.get(engine);
  if (old && old.land === sim.land && old.seed === sim.seed && sim.tick >= old.tick) { old.tick = sim.tick; return old; }
  const w = sim.sys?.weather;
  const s = { land: sim.land, seed: sim.seed, tick: sim.tick, dry: w?.kind === 'clear' && w.top >= DRY, /** It has snowed, or nobody knows any more */ snowed: !!w && (w.kind === 'snow' || w.n > 2), thundered: false, due: null, next: Math.max(TALK.quiet, sim.tick + TALK.loaded), busy: -TALK.calm, said: new Map() };
  talks.set(engine, s);
  return s;
}

/** Something worth a word? The later one is the better one. */
function plan(engine, s, topic, tick, wait) {
  if (lot(engine.sim, tick, 100) < CHANCE[topic]) s.due = { topic, tick, from: tick + wait, until: tick + wait + TALK.keep };
}
/** Events weather and lightning. */
export function weatherNews(engine, e) {
  const s = talkOf(engine), { tick } = engine.sim;
  if (e.type === 'lightning') {
    if (e.id) plan(engine, s, 'strike', tick, TALK.flash); else if (!s.thundered && s.due?.topic !== 'strike') plan(engine, s, 'thunder', tick, TALK.flash);
    s.thundered = true;
    return;
  }
  // Another weather: nobody talks about the last one any more
  s.due = null; s.thundered = false;
  const topic = e.kind === 'clear' ? (e.strength >= DRY ? 'drought' : '') : WET[e.kind] && s.dry ? 'relief' : e.kind === 'snow' && !s.snowed ? 'firstSnow' : e.kind;
  if (e.kind === 'clear' && e.strength >= DRY) s.dry = true;
  if (WET[e.kind] || e.kind === 'snow') s.dry = false;
  if (e.kind === 'snow') s.snowed = true;
  if (Object.hasOwn(SPEAKERS, topic)) plan(engine, s, topic, tick, TALK.begin);
}

/** Orders of own troops */
const FIGHTS = new Set(['attack', 'conquer', 'siege', 'flee']);
const isBusy = (hud) => !!(hud.dialog || hud.over || hud.result || hud.ending || hud.duel || hud.paused || hud.net?.hold || hud.troops?.some((q) => FIGHTS.has(q.state)));
/** Four times a second. @param {any} engine @param {(engine: any, line: { who: string, text: string }) => void} say */
export function talkOfWeather(engine, say) {
  const s = talkOf(engine), { sim, god, hud } = engine, { tick } = sim, d = s.due;
  if (hud.dialog) s.busy = tick;
  if (!d || tick < d.from) return;
  if (tick > d.until) { s.due = null; return; }
  if (tick < s.next || tick - s.busy < TALK.calm || isBusy(hud) || !sim.gods[god] || VALUES.attacked.of(view(sim, god))) return;
  s.due = null;
  const list = SPEAKERS[d.topic].map((who, i) => ({ who, id: `sky.${d.topic}.${i + 1}` })).filter(({ who, id }) => tick - (s.said.get(id) ?? -TALK.again) >= TALK.again && (who !== 'bero' || named(sim, who)));
  if (!list.length) return;
  const { who, id } = list[lot(sim, d.tick + 1, list.length)];
  s.said.set(id, tick); s.next = tick + TALK.after;
  say(engine, { who, text: id });
}
