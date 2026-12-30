// Moments of land 7 for the walkthrough; how they are posed: stage.js.

import { addRelic } from '/src/sim/systems/relics.js';
import { lava } from '/src/sim/systems/ash.js';
import { mm } from './stage.js';

const BEACH = [50, 300], FIELD = [274, 380], GATE = [178, 395], HOUSES = [111, 419], COLD = [130, 199], ARMOURY = [144, 416], WALL = [384.5, 222], VENT = [200, 260], PLUG = [335, 215], BOX = [225, 350], CAMP = [262, 385], GARDEN = [160, 210];

/** Nobody of the troops that stand here from the start */
const DISMISS = (k) => { for (const p of [...k.sim.all('person')]) if (p.platoon) k.sim.remove(p); for (const q of [...k.sim.all('platoon')]) k.sim.remove(q); };

export const STAGES = {
  /** Black sand, bare trunks, and the crater that never sleeps */
  opening(k) {
    DISMISS(k); lava(k.sim, 'west', { ticks: 9000 }); k.fell([62, 292], 11); for (const [x, z, a] of [[36.5, 291, 250], [38, 306, 268]]) k.prop('boat', x, z, a);
    return { at: BEACH, from: [-30, 7.5, 17], to: [44, 5, -19], fov: 44 };
  },
  /** Fifteen bows behind the closed gate, swords come up outside */
  muster(k) {
    DISMISS(k); k.clear([162, 408], 13); k.fell([162, 410], 14, ['tree', 'rock']); k.fell([196, 393], 22, ['tree', 'rock']); const own = k.platoon(k.town, 'bow', 15, [162, 407], [186, 398], { act: 'fight', anim: 'shoot' }); k.platoon(k.at('slag'), 'sword', 15, [190, 393.5], [172, 395], { act: 'march', anim: 'run' });
    own.men.forEach((p) => { p.step = 1; }); return { at: GATE, from: [-22.5, 4.4, 22.5], to: [-6.6, 2.3, 4], fov: 46, wait: 0.8, effect: { key: 'arrows', at: [8, 0] } };
  },
  /** They come from the east, with an engine behind them */
  wave(k) {
    DISMISS(k); k.fell([200, 392], 30, ['tree', 'rock']); const { q, men } = k.platoon(k.at('ember'), 'sword', 20, [197, 392], [172, 396], { act: 'march', anim: 'walk' }); k.platoon(k.at('ember'), 'catapult', 5, [206, 385], [172, 396], { act: 'march', anim: 'stand' });
    return { at: GATE, from: [-14, 12.5, 9], to: [12, 1.6, -2], fov: 50, wait: 1.4, move: k.walk([q, ...men], 1.3, 1.4) };
  },
  /** Later has come sooner than expected */
  wolf(k) { k.clear(HOUSES, 14); k.duel(HOUSES, 'punch', 'block', k.creature, k.beast, 4.2); return { at: HOUSES, from: [-3, 3.6, 17], to: [0, 4.2, -2], fov: 46, wait: 0.6 }; },
  /** Nobody has danced here for a long time */
  dance(k) {
    const cold = k.at('cold'); k.clear(COLD, 12); k.lion(COLD, [130, 215], 'dance'); [[-6, 3.4], [-7.2, 1.4], [-5, 5.4], [6.2, 3.2], [7.4, 1], [5, 5.2], [-7.6, -1]].forEach(([x, z], i) => { const p = k.next(i % 2, 0, cold); if (p) k.put(p, [COLD[0] + x, COLD[1] + z], COLD, { anim: i % 3 ? 'stand' : 'cheer' }); });
    return { at: COLD, from: [-5.5, 4.6, 24], to: [0.4, 4.9, -1], fov: 44, wait: 2.4 };
  },
  /** A rock comes down on the house of arms */
  rock(k) { DISMISS(k); k.lion([80, 380], [90, 390], 'sit'); k.fly(k.rock([146, 418], 1500), [146.5, 417.5], 9.5); k.fly(k.rock([152, 409], 900), [152, 409], 17); return { at: ARMOURY, from: [-15, 5, 17], to: [1, 5.4, -1], fov: 46 }; },
  /** Rocks on the southern gate of Embergard */
  siege(k) { for (const [x, z, up, size] of [[384, 225, 5.5, 1300], [388.5, 229, 12, 1100], [379, 233, 17.5, 1000]]) k.fly(k.rock([x, z], size), [x, z], up); return { at: WALL, from: [-12, 7, 30], to: [0.5, 7, -2], fov: 46 }; },
  /** One hole less */
  vent(k) { k.fell(VENT, 9, ['rock', 'tree']); k.rock(VENT, 1250); k.guest('ixa', 34, 1, k.at('cold')); k.put(k.named('ixa'), [203.4, 262.4], [201, 268], { act: 'wave', anim: 'wave' }); return { at: VENT, from: [-3, 3.2, 10], to: [0.8, 1.6, 0], fov: 44, wait: 1.2 }; },
  /** … or the plug out of the oldest one */
  'vent-evil'(k) { const r = [...k.sim.all('rock')].sort((a, b) => Math.hypot(a.x - mm(PLUG[0]), a.z - mm(PLUG[1])) - Math.hypot(b.x - mm(PLUG[0]), b.z - mm(PLUG[1])))[0]; k.hold(r, PLUG, 3.4, 0.15, { turn: 1.15, big: 3.4 }); return { at: PLUG, from: [-3.4, 5.1, 10.8], to: [0.3, 3.05, 0], fov: 40 }; },
  /** An open box full of pillows in the ashes */
  pillows(k) { const r = addRelic(k.sim, 'pillows', mm(BOX[0]), mm(BOX[1])); k.put(r, BOX, [BOX[0] - 2, BOX[1] + 6]); return { at: BOX, from: [-3.2, 2.6, 7.4], to: [0.3, 1.2, -0.6], fov: 44 }; },
  /** All that ever ripened here lies in this bowl, and nobody is to touch it */
  tomato(k) { k.fell(GARDEN, 10, ['tree', 'rock']); const r = k.relic('bowl') ?? addRelic(k.sim, 'bowl', mm(GARDEN[0]), mm(GARDEN[1])); k.put(r, [161.3, 214.4], [160, 222]); k.guest('sefa', 52, 1, k.at('cold')); k.put(k.named('sefa'), [163.3, 214.5], [160, 221], { act: 'talk', anim: 'talk' }); return { at: GARDEN, from: [-1.4, 2.5, 11.4], to: [0.9, 1.1, 2], fov: 42, wait: 1.2 }; },
  /** Lunch for the enemy */
  kitchen(k) {
    k.clear(CAMP, 12); const r = addRelic(k.sim, 'pot', mm(CAMP[0]), mm(CAMP[1])); k.put(r, CAMP, [CAMP[0], CAMP[1] + 6]);
    for (const [i, [x, z]] of [[-3.4, 0.8], [3.2, 0.4], [-2.4, -2.6], [2.6, -2.4]].entries()) k.put(k.next(i % 2, 0, k.at('slag')), [CAMP[0] + x, CAMP[1] + z], CAMP, i === 1 ? { act: 'talk', anim: 'talk' } : {});
    return { at: CAMP, from: [-3.6, 3.4, 10.6], to: [0.2, 1.9, 0], fov: 44, effect: { key: 'scene.greenSmoke', at: [0, 0] } };
  },
};
