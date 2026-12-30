// Moments of land 8 for the walkthrough; how they are posed: stage.js. Never in a picture: what lies behind the last gate, the table beside Tezca, his whole hand.

import { addRelic } from '/src/sim/systems/relics.js';
import { lava } from '/src/sim/systems/ash.js';
import { mm } from './stage.js';

const HARBOUR = [236, 505], MOLE = [250, 485], PASS = [250, 340], WONDER = [292, 394], GATE = [250, 326], FORGE = [300, 152], MARKET = [205, 215], ALTAR = [266, 436], KEY = [372, 140], WALL = [366, 126], SHED = [95, 250], HOUSE = [150, 236];
/** Nobody of the troops that stand here from the start */
const DISMISS = (k) => { for (const p of [...k.sim.all('person')]) if (p.platoon) k.sim.remove(p); for (const q of [...k.sim.all('platoon')]) k.sim.remove(q); };

export const STAGES = {
  /** The old harbour from the water: mole, boats, town, the barrier and the mountain behind */
  opening(k) { for (const [x, z, a] of [[241, 514, 200], [252, 511, 165], [233, 511, 235]]) k.prop('boat', x, z, a); return { at: HARBOUR, from: [-3, 9, 34], to: [8, 8, -50], fov: 50 }; },
  /** Everybody ashore; Oda has not been here for forty years */
  boats(k) {
    k.put(k.named('oda'), [249.4, 486.4], [251, 474]); k.put(k.named('mira'), [251.2, 486], [250, 476], { act: 'talk', anim: 'talk' }); k.put(k.named('bero'), [246.2, 488], [249, 476], { act: 'wave', anim: 'wave' }); k.lion([258.6, 489.5], [251, 474], 'happy');
    for (const [i, [x, z]] of [[243.6, 489.4], [247.8, 490.4], [252.6, 489.6], [244.8, 491.6]].entries()) k.put(k.next(i % 2), [x, z], [250, 476], i % 2 ? { act: 'work', anim: 'carry', carry: { res: 'food', amount: 50 } } : {});
    return { at: MOLE, from: [-6, 3, -17], to: [3, 4.8, 3], fov: 52, wait: 1.2 };
  },
  /** Swords and an engine come out of the pass */
  wave(k) {
    DISMISS(k); k.fell(PASS, 34); const { q, men } = k.platoon(k.at('forge'), 'sword', 20, [248, 345], [250, 380], { act: 'march', anim: 'walk' }); for (const x of [260]) k.platoon(k.at('forge'), 'catapult', 5, [x, 335], [250, 380], { act: 'march', anim: 'stand' });
    return { at: PASS, from: [-8, 4.6, 22], to: [1, 4.4, -4], fov: 48, wait: 1.4, move: k.walk([q, ...men], 1.3, 1.4) };
  },
  /** A wonder half done, twenty at it */
  siren(k) {
    DISMISS(k); k.fell(WONDER, 30, ['tree', 'rock']); const b = k.site('siren', WONDER[0], WONDER[1], 0, 0.5);
    for (let i = 0; i < 20; i++) { const a = -0.9 + (i / 19) * 2.4, r = 17.4 + (i % 3) * 1.2, p = k.next(); if (p) k.put(p, [WONDER[0] + Math.sin(a) * r, WONDER[1] + Math.cos(a) * r], WONDER, { act: 'work', anim: i % 4 ? 'hammer' : 'carry', job: 'builder', disciple: 1, place: b.id, carry: i % 4 ? null : { res: 'wood', amount: 50 } }); }
    return { at: WONDER, from: [30, 13, 35], to: [0, 9.4, 0], fov: 46 };
  },
  /** Seventy through the broken gate */
  gate(k) {
    DISMISS(k); k.fell(GATE, 30); for (const b of [...k.sim.all('building')]) if (b.type === 'gate' && Math.abs(b.z - mm(324)) < 3000) k.sim.remove(b); for (const [x, z] of [[245, 325], [255.6, 326], [246.6, 329.6]]) k.rock([x, z], 700);
    const all = [[250, 316], [243, 336], [257, 336], [250, 346]].flatMap(([x, z]) => { const { q, men } = k.platoon(k.town, 'sword', 18, [x, z], [250, 280], { act: 'march', anim: 'run' }); return [q, ...men]; });
    return { at: GATE, from: [-14, 13, 32], to: [1, 3, -4], fov: 48, wait: 1.2, move: k.walk(all, 3, 1.2) };
  },
  /** The grown creature between the towers of Highforge */
  forge(k) {
    DISMISS(k); k.sim.remove(k.beast); k.clear([300, 166], 9); k.lion([300, 149], [299, 180], 'roar'); const far = k.at('forge');
    for (const [x, z, a, b] of [[288, 164, 276, 186], [313, 165, 326, 186]]) k.platoon(far, 'sword', 14, [x, z], [a, b], { act: 'flee', anim: 'run' });
    return { at: FORGE, from: [-10, 2.8, 17], to: [0.4, 7.4, -4], fov: 56, wait: 1.6 };
  },
  /** The rocks come off the old market */
  market(k) {
    const r = [...k.sim.all('rock')].filter((e) => Math.hypot(e.x - mm(MARKET[0]), e.z - mm(MARKET[1])) < 16000).sort((a, b) => b.z - a.z)[0] ?? k.rock(MARKET, 1200);
    k.hold(r, [MARKET[0] + 1, MARKET[1] + 2], 3.4, -0.55, { turn: 1.15, big: 3.85 }); return { at: MARKET, from: [-4.2, 5.1, 11.8], to: [1, 3.2, 1.45], fov: 39, effect: { key: 'scene.paving', at: [0, 0] } };
  },
  /** … and around the own altar */
  'market-evil'(k) { k.clear(ALTAR, 23); for (const [i, a] of [-2.0, -1.0, 0, 0.95, 1.9].entries()) k.rock([ALTAR[0] + Math.sin(a) * 9.4, ALTAR[1] + Math.cos(a) * 9.4], 1050 + (i % 3) * 130); k.pray(ALTAR, 6, -0.7, 0.8, 13); return { at: ALTAR, from: [-11, 8.5, 18], to: [-0.6, 1.6, 0], fov: 48 }; },
  /** The hand of the player holds what somebody else has held for forty years */
  key(k) { k.clear(KEY, 12); k.fell(KEY, 16, ['rock']); const r = addRelic(k.sim, 'keystone', mm(KEY[0]), mm(KEY[1])); k.hold(r, KEY, 0.9, 1, { turn: 1.15, big: 3.7 }); return { at: KEY, from: [-3.3, 2.8, 7.6], to: [0.36, 1.78, 0], fov: 38 }; },
  /** Without it the mountain runs into the ring wall */
  'key-evil'(k) { lava(k.sim, 'forge', { ticks: 9000 }); return { at: WALL, from: [21, 13, 25], to: [-2, 3, -3], fov: 48 }; },
  /** Forty years late, and a rung short */
  ladder(k) {
    DISMISS(k); k.clear(SHED, 14); k.fell(SHED, 16, ['tree', 'rock']); const r = addRelic(k.sim, 'ladder', mm(SHED[0]), mm(SHED[1])); k.put(r, SHED, [SHED[0] + 2, SHED[1] + 8]);
    k.guest('teo', 63, 0, k.at('ash')); k.put(k.named('teo'), [SHED[0] + 2.1, SHED[1] + 1.4], [SHED[0] + 5, SHED[1] + 2], { act: 'talk', anim: 'talk' }); k.put(k.named('oda'), [SHED[0] + 4.3, SHED[1] + 1.9], [SHED[0] + 1.6, SHED[1] + 1.2]);
    return { at: SHED, from: [3.4, 2.4, 9.6], to: [1.7, 2.1, 0], fov: 42, wait: 1.2 };
  },
  /** The door does not stick any more */
  house(k) { DISMISS(k); k.clear(HOUSE, 15); k.fell(HOUSE, 18, ['tree', 'rock']); k.put(k.named('oda'), [HOUSE[0] + 1.7, HOUSE[1] + 8.4], [HOUSE[0] - 0.4, HOUSE[1] + 4]); return { at: HOUSE, from: [6.6, 2.7, 15.5], to: [0.4, 2.5, 3], fov: 42, wait: 1.2 }; },
};
