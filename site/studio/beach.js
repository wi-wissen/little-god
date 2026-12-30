// Moments of land 1 for the walkthrough (site/walkthrough/beach.js, `pics`); how they are posed: stage.js.

import { addRelic } from '/src/sim/systems/relics.js';
import { mm, yawTo } from './stage.js';

const ALTAR = [268, 294], ODA = [222, 306], HILL = [330, 352];

/** The signs of the hearths belong to a request, not into a picture */
const unlit = (k) => { for (const b of k.sim.all('building')) delete b.hearth; };

export const STAGES = {
  /** The hand brings the long table to the square */
  table(k) { k.hold(k.table, [252, 323], 4.6, 0.05, { turn: 1.15, big: 3.55 }); return { at: [252, 323], from: [6, 7.6, 13], to: [0.65, 5.3, -1], fov: 35 }; },
  /** A villa half done, four people at it */
  villa(k) {
    const at = [240, 316], b = k.site('villa', at[0], at[1], 0, 0.52);
    for (const [i, [x, z]] of [[-3.4, 6.6], [0.6, 7.2], [6.2, 2.6], [6, -1.4]].entries()) k.put(k.next(i % 2), [at[0] + x, at[1] + z], [at[0] + x * 0.4, at[1] + z * 0.2], { act: 'work', anim: 'hammer', job: 'builder', disciple: 1, place: b.id });
    return { at, from: [12, 7.5, 17.5], to: [0.6, 1.5, 0.6], fov: 34 };
  },
  /** The young lion sits by the table and is stroked */
  stroke(k) { const at = [249, 321]; k.put(k.table, [252, 314.5], null); k.lion(at, [256, 324.5], 'sit'); k.touch([248.27, 321.5], 1.79, 'stroke', { turn: -1.38, big: 2.8 }); return { at, from: [-1.95, 2.1, 5.8], to: [0.04, 1.34, 0], fov: 32, wait: 3 }; },
  /** Ten people on their knees */
  altar(k) { k.pray(ALTAR, 10, -2.2, 0.75); return { at: ALTAR, from: [-8.5, 8.5, 19.5], to: [-0.2, 1.2, 0.6], fov: 34 }; },
  /** A woman and a man on free grass, an empty villa behind them */
  couple(k) { const at = [276, 320]; k.villa(283, 304, 0); const w = k.next(1), m = k.next(0, 1); k.put(w, [at[0] - 0.42, at[1]], [at[0] + 0.6, at[1] + 0.8], { act: 'talk', anim: 'talk' }); k.put(m, [at[0] + 0.42, at[1] - 0.05], [at[0] - 0.5, at[1] + 0.9]); return { at, from: [-1.3, 1.9, 4.9], to: [0.35, 1.15, 0], fov: 32, wait: 3.5 }; },
  /** A sheep over the bowl of the altar */
  sheep(k) { const s = [...k.sim.all('animal')].find((a) => a.species === 'sheep'); s.rot = yawTo(ALTAR, [ALTAR[0] - 5, ALTAR[1] + 3.5]); k.hold(s, ALTAR, 4.7, 0.2, { turn: 1.15, big: 3.45 }); k.pray(ALTAR, 7, -2.4, 0.9, 7.8); return { at: ALTAR, from: [-4.5, 8, 7.2], to: [0.15, 3.8, 0], fov: 35 }; },
  /** Bero high over the hill, the town far below */
  bero(k) { k.hold(k.named('bero'), HILL, 5, 0.05, { turn: 1.15, big: 3.6 }); return { at: HILL, from: [5.6, 6.9, 5], to: [-0.42, 4.55, -0.43], fov: 39 }; },
  /** The flat stone at the wall of Oda's house */
  stone(k) { unlit(k); const r = [...k.sim.all('rock')].sort((a, b) => a.size - b.size)[0]; k.put(r, [ODA[0] + 0.4, ODA[1] + 6.6], null); k.put(k.named('oda'), [ODA[0] + 3, ODA[1] + 8], [ODA[0] + 1.5, ODA[1] + 13]); return { at: [ODA[0], ODA[1] + 6], from: [5, 3.4, 11.5], to: [0.9, 1.7, -1.5], fov: 34 }; },
  /** At night the lion eats what was put down for it, Mira sits at the long table on the square */
  soup(k) { unlit(k); k.put(k.table, [252, 316], null); k.clear([254, 322], 6); k.put(addRelic(k.sim, 'dish', mm(256.4), mm(321.7)), [256.4, 321.7], null); k.lion([254.3, 321.9], [256.4, 321.7], 'eat'); k.put(k.named('mira'), [250.6, 319], [252, 316], { act: 'sit', step: 1 }); return { at: [254.2, 320.6], from: [1.6, 3.2, 11.5], to: [-0.6, 1.1, -0.8], fov: 40, wait: 2.3 }; },
  'soup-evil'(k) { unlit(k); k.put(k.table, [252, 316], null); k.clear([254, 322], 6); k.put(addRelic(k.sim, 'ration', mm(256.6), mm(321.6)), [256.6, 321.6], null); k.lion([254.2, 321.9], [256.6, 321.6], 'eat'); k.put(k.named('oda'), [250.2, 319.4], [254, 321]); return { at: [254.2, 320.6], from: [1.6, 3.2, 11.5], to: [-0.6, 1.1, -0.8], fov: 40, wait: 2.3 }; },
  /** Mira on the summit */
  peak(k) { const at = [240, 132.4]; k.put(k.named('mira'), at, [235, 125], { act: 'wave', anim: 'wave' }); return { at, from: [-3.2, 9, -5.6], to: [0.9, 0.7, 0.4], fov: 44 }; },
  /** Mira alone with the table in the sand, the creature looks over the dune, the town far behind */
  opening(k) {
    unlit(k); k.put(k.table, [246, 374], null); k.put(k.named('mira'), [243.6, 379.4], [246, 374], { act: 'pray', anim: 'pray' }); k.lion([257.5, 370], [245, 376], 'sit');
    return { at: [247, 377], from: [-5, 8.5, 28], to: [2.5, 1.2, -5], fov: 36, wait: 1.4 };
  },
};
