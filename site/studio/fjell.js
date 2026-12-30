// Moments of land 3 for the walkthrough; how they are posed: stage.js.

import { mm } from './stage.js';
import { addRelic } from '/src/sim/systems/relics.js';

const GATE = [370, 188], ECHO = [250, 200], EDGE = [172, 334], PEAK = [224, 124], OFFICE = [150, 168];
const GAP = [372, 366], CLAMP = [362, 367.6], WALL = { at: GAP, from: [-7, 3.6, 15], to: [-0.6, 2.2, 0], fov: 42 };
const VALLEY = { at: ECHO, from: [-6.5, 4.4, 16], to: [0.5, 2, 0], fov: 42 };

export const STAGES = {
  /** Grimholt on its rock: ramp, wall, gate, roofs behind */
  opening() { return { at: GATE, from: [-13, 17, 38], to: [3, 5, -10], fov: 44 }; },
  /** Ten swordsmen of Hromm come through the Echo valley */
  raid(k) { const { q, men } = k.platoon(k.at('grim'), 'sword', 10, [246, 208], [236, 236], { act: 'march', anim: 'walk' }); return { at: [246, 208], from: [4.6, 1.8, 7], to: [0.4, 1.8, -3], fov: 44, wait: 1.5, move: k.walk([q, ...men], 1.6, 1.5) }; },
  /** The young lion stands in the way of the raid, the own town behind it */
  guard(k) {
    k.fell([172, 338], 30);
    const { q, men } = k.platoon(k.at('grim'), 'sword', 10, [183, 323], EDGE, { act: 'march', anim: 'walk' }); k.lion([173.5, 330.5], [181, 323], 'roar');
    return { at: [177, 328], from: [15, 4.6, -7.5], to: [-2, 1.6, 0.5], fov: 42, wait: 1.6, move: k.walk([q, ...men], 1.2, 1.6) };
  },
  /** Two platoons of twenty with flags and tents beside the house of arms */
  flags(k) {
    k.fell([180, 338], 34);
    k.build('armoury', 168, 326, 1024); for (const [x, arm] of [[178, 'sword'], [190, 'bow']]) k.platoon(k.town, arm, 20, [x, 340], [x - 3, 356], { act: 'march', anim: 'stand' });
    return { at: [182, 336], from: [-9, 10, 25], to: [0.5, 1, -4], fov: 42, steps: 1, after: () => { k.sim.tick += 700; } };
  },
  /** Own swordsmen run through the hole where the gate was */
  gate(k) {
    const g = [...k.sim.all('building')].find((b) => b.type === 'gate'); for (const b of [...k.sim.all('building')]) if (b.id === g.id || (b.type === 'wall' && Math.abs(b.x - g.x) < 11000 && b.x > g.x && b.z < mm(200) && b.z > mm(180))) k.sim.remove(b);
    const { q, men } = k.platoon(k.town, 'sword', 14, [369, 181], [369, 166], { act: 'march', anim: 'walk' }); return { at: GATE, from: [-7, 15, 21], to: [0, 1.2, -4], fov: 44, wait: 1.5, move: k.walk([q, ...men], 2.6, 1.5) };
  },
  /** The hand lifts one of the five rocks out of the valley */
  echo(k) { const r = [...k.sim.all('rock')].filter((e) => Math.hypot(e.x - mm(ECHO[0]), e.z - mm(ECHO[1])) < 14000).sort((a, b) => b.z - a.z)[0]; k.hold(r, [ECHO[0] - 2.5, ECHO[1] + 4], 3.6, 0.15, { turn: 1.15, big: 3.7 }); return { ...VALLEY, from: [-6.3, 5.6, 15.2], to: [-1.2, 3, 1.2], fov: 39 }; },
  /** The mayor of Icenose enjoys the view from the peak */
  mayor(k) { const r = addRelic(k.sim, 'snowman', mm(PEAK[0]), mm(PEAK[1])); k.put(r, PEAK, [PEAK[0] - 8, PEAK[1] + 3]); return { at: PEAK, from: [-6.2, 2.6, 2.4], to: [2, 1.5, -0.6], fov: 46 }; },
  /** The drum beside the watch-house of Grimholt: the relief gets up from the fire */
  drum(k) {
    const at = [389.6, 148.4]; k.fell(at, 12, ['tree', 'rock']); k.clear(at, 12); k.put(k.relic('drum') ?? addRelic(k.sim, 'drum', 0, 0), at, null); const grim = k.at('grim');
    for (const [age, sex, x, z, more] of [[29, 0, 388.4, 151.8, {}], [33, 0, 384.3, 151.2, {}], [41, 1, 384.6, 149.4, { act: 'sit', step: 1 }], [37, 0, 386.2, 148, { act: 'sit', step: 1 }]]) k.extra(age, sex, [x, z], [386, 150], more, grim);
    return { at: [386, 150.6], from: [-2.9, 3, 8], to: [1.2, 1.1, 0], fov: 46 };
  },
  /** The stone fits the gap, Grit looks at it */
  stone(k) { k.clear(GAP, 9); k.rock(GAP, 3400); k.put(k.named('grit'), [GAP[0] - 4.6, GAP[1] + 5.2], [GAP[0] - 5, GAP[1] + 12], { act: 'cheer', anim: 'cheer' }); return WALL; },
  /** … and the clamp that carries all of it */
  'stone-evil'(k) {
    k.clear(CLAMP, 9); const r = k.relic('clamp') ?? addRelic(k.sim, 'clamp', 0, 0); k.put(r, CLAMP, null); r.y = mm(k.high(...CLAMP) + 1.3); k.put(k.named('grit'), [CLAMP[0] + 3, CLAMP[1] + 2.4], CLAMP);
    return { at: CLAMP, from: [-4, 2.4, 9.5], to: [0.6, 1.4, 0], fov: 42 };
  },
  /** The mill with its twenty sacks, the miller and Veit */
  mill(k) {
    for (const n of ['miller', 'veit']) { const p = k.named(n); if (p) k.sim.remove(p); } k.clear([224, 390], 14); k.fell([224, 396], 12);
    k.extra(49, 0, [221.4, 390.6], [226, 391], { act: 'wave', anim: 'wave' }); k.extra(42, 0, [226.6, 391.4], [221, 390.6], {}); return { at: [222, 389], from: [5.4, 3.8, 15], to: [-0.4, 2.8, 0], fov: 46 };
  },
};
