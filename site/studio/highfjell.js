// Moments of land 4 for the walkthrough; how they are posed: stage.js.

import { mm } from './stage.js';
import { addRelic } from '/src/sim/systems/relics.js';

const GATE = [345, 186], RING = [240, 270], ALTAR = [316, 106], SPRING = [398, 268], MEADOW = [342, 214];
const BATH = { at: SPRING, from: [-5, 4, 10], to: [0.5, 1.2, 0], fov: 44 };

export const STAGES = {
  /** Buttercup grazes below the wall of High Hromm */
  opening(k) { k.fell(MEADOW, 26); k.lion(MEADOW, [334, 222], 'eat', k.beast); return { at: MEADOW, from: [9, 9, 23], to: [-6, 4.4, -12], fov: 46, wait: 2.3 }; },
  /** The match on the ring */
  ring(k) { k.duel(RING, 'roar', 'punch'); return { at: RING, from: [-2.5, 3.6, 13], to: [0, 2.7, 0], fov: 42, wait: 0.9 }; },
  /** The gate is open, the guards are gone, and people move out */
  offer(k) {
    const high = k.at('high'); for (const p of [...k.sim.all('person')]) if (p.platoon && p.town === high.id) k.sim.remove(p); for (const q of [...k.sim.all('platoon')]) if (q.town === high.id) k.sim.remove(q);
    const folk = Array.from({ length: 13 }, (_, i) => k.put(k.next(i % 2, 0, high), [GATE[0] + ((i * 7) % 5) * 0.9 - 1.8, GATE[1] - 9 + i * 1.9], [GATE[0] + 1, GATE[1] + 60], { act: 'work', anim: i % 3 ? 'carry' : 'walk', carry: i % 3 ? { res: ['food', 'ore'][i % 2], amount: 50 } : null }));
    return { at: GATE, from: [-11, 13, 31], to: [2, 3, -6], fov: 42, wait: 1.3, move: k.walk(folk, 1.3, 1.3) };
  },
  /** Rocks on their way to the gate, two platoons wait below */
  gate(k) {
    for (const [x, arm] of [[338, 'sword'], [352, 'sword']]) k.platoon(k.town, arm, 20, [x, 203], [x + 1, 186], { act: 'march', anim: 'stand' });
    for (const [x, z, up, size] of [[343, 190, 9, 1100], [349, 198, 13, 900], [339, 204, 16, 1000]]) k.fly(k.rock([x, z], size), [x, z], up);
    return { at: [345, 196], from: [-9, 15, 36], to: [1, 6, -4], fov: 44 };
  },
  /** Jorun has reached the right altar */
  letter(k) { const p = k.guest('jorun', 34, 1, k.at('high')), at = [ALTAR[0] - 2, ALTAR[1] + 8]; k.clear(at, 7); k.put(p, at, [at[0] - 1.5, at[1] + 6], { act: 'chat', step: 1 }); return { at, from: [-2.4, 2.2, 6.6], to: [1, 1.8, -1], fov: 44 }; },
  /** The plan of the wall unrolled at the own siege works, and Jorun sees it */
  'letter-evil'(k) {
    const at = [203, 432]; k.fell(at, 32); k.build('siegeworks', 199, 419, 0); k.clear(at, 14); const j = k.named('jorun') ?? k.guest('jorun', 34, 1, k.at('high'));
    k.put(addRelic(k.sim, 'wallplan', mm(at[0]), mm(at[1]), { mass: 20 }), at, null); k.put(j, [at[0] + 2.6, at[1] + 0.4], at); k.extra(44, 0, [at[0] - 1.6, at[1] - 1.4], at, { act: 'talk', anim: 'talk' }); k.extra(31, 1, [at[0] + 0.3, at[1] - 1.9], at);
    return { at, from: [-2.6, 2.7, 7.6], to: [0.6, 1.3, -1], fov: 44 };
  },
  /** Everybody bathes. Coat, boots and marching book stay outside */
  spring(k) {
    k.fell(SPRING, 9, ['rock']); const steam = k.at('steam'), COAT = [397, 285]; k.tell(['q3.g']); k.put(k.named('bathkeeper'), [SPRING[0] + 5, SPRING[1] + 1], [SPRING[0], SPRING[1] + 5], { act: 'chat', step: 1 });
    for (const [i, [x, z]] of [[-1.7, 0.4], [0.2, -1.2], [1.8, 0.5], [0.1, 1.6], [-3.4, -1.6]].entries()) { const p = k.put(k.next(i % 2, 0, steam), [SPRING[0] + x, SPRING[1] + z], [SPRING[0] - 1 + x * 0.3, SPRING[1] + 7], i === 2 ? { anim: 'cheer' } : { act: 'sit', step: 1 }); if (i < 4) k.lift(p, -0.28); }
    k.fell(COAT, 9); k.clear(COAT, 6); k.put(addRelic(k.sim, 'marchbook', 0, 0), [398.3, 286.1], null); return { at: COAT, from: [-1.5, 2.9, 8.2], to: [0.9, 0.9, -5], fov: 46 };
  },
  /** Bread flies over the wall */
  bread(k) { k.fly(k.food(302, 180), [302, 180], 13); k.fly(k.food(306, 187), [306, 187], 9.5); k.touch([307.6, 193], 19.65, 'open', { turn: 1.0, big: 2.8 }); return { at: [303, 182], from: [0, 20, 22], to: [1.6, 10.3, -6], fov: 43 }; },
  /** The marching book on the map table of the own camp */
  map(k) {
    const T = [292, 404]; k.fell(T, 16); k.clear(T, 12); const b = addRelic(k.sim, 'marchbook', 0, 0); k.put(b, [292.5, 404.1], null); b.y = mm(k.high(...T) + 1); const { men } = k.platoon(k.town, 'sword', 3, [288.8, 404.6], T, { act: 'march', anim: 'stand' }); void men;
    k.extra(44, 0, [290.1, 405.3], T, { act: 'talk', anim: 'talk' }); k.extra(36, 1, [294.4, 403.8], T); return { at: T, from: [2.6, 2.6, 7], to: [0, 1.2, 0], fov: 44 };
  },
  /** A sheep before the altar */
  altar(k) {
    const A = [202, 428]; k.fell(A, 26); k.build('altar', A[0], A[1], 0); k.clear(A, 12); const e = [...k.sim.all('animal')].find((a) => a.species === 'sheep'); k.put(e, [A[0] + 1.6, A[1] + 7], [A[0] + 6, A[1] + 10], { anim: 'stand' });
    k.pray(A, 4, -1.5, -0.5); return { at: [A[0], A[1] + 4], from: [4.6, 2.2, 9.4], to: [-0.4, 1.8, -2], fov: 44 };
  },
};
