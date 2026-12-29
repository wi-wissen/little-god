// Moments of land 5 for the walkthrough; how they are posed: stage.js.

import { addRelic } from '/src/sim/systems/relics.js';
import { mm } from './stage.js';

const HARBOUR = [352, 262], GAP = [340, 257], BACK = [353, 200], STAGE = [300, 284], SHRINE = [418, 258], SPIT = [236, 152], ARENA = [66, 322];
const BEHIND = { at: BACK, from: [7.5, 2.8, -12.5], to: [0.6, 1.9, 0], fov: 46 }, SHOW = { at: STAGE, from: [-6, 4, 17], to: [0.5, 2.4, 0], fov: 42 };

/** The director beside his stage, trees around it */
const SCENE = (k) => { k.put(k.named('principal'), [294.6, 289.5], [299, 292], { act: 'chat', step: 1 }); k.fell(STAGE, 30); k.trees([289, 281], [285, 275, 0.8], [311, 280, 0.9], [316, 274], [293, 271, 0.8], [305, 270], [322, 283, 0.8], [279, 284, 0.9]); };
const STILL = { extra: { act: 'stand', at: [], i: 0, until: 0 } };

export const STAGES = {
  /** The flawless town by the sea, seen from the front */
  opening(k) {
    k.lion([4, 4], [5, 5], 'idle', k.beast); k.fell([400, 262], 60);
    k.trees([383, 256, 0.95], [387, 277, 0.9], [398, 279, 1], [392, 238, 0.9], [404, 236, 1], [416, 235, 0.85], [413, 256, 0.75], [416, 274, 0.95], [408, 283, 0.8], [434, 252, 0.9], [434, 274, 1], [446, 250, 0.9], [381, 238, 0.95], [399, 219, 0.9], [428, 218, 1], [450, 236, 1], [448, 270, 0.9]);
    return { at: [371, 268], from: [-1, 7.4, 2], to: [32, 4.2, -12], fov: 52 };
  },
  /** The great purchase at the edge of the own town */
  arena(k) { k.fell(ARENA, 24); k.trees([92, 326], [97, 318, 0.8], [78, 300, 0.7], [44, 316], [47, 330, 0.8], [90, 337, 0.75], [104, 291, 0.9]); k.build('amphitheatre', ARENA[0], ARENA[1], 1024); k.build('baths', 74, 278, 1024); k.build('temple', 84, 262, 1024); return { at: ARENA, from: [36, 19, 31], to: [3, 4, -7], fov: 46 }; },
  /** Swordsmen run through the wide opening of the wall */
  street(k) { k.lion([4, 4], [5, 5], 'idle', k.beast); const { q, men } = k.platoon(k.town, 'sword', 20, [353, 258], [400, 262], { act: 'march', anim: 'run' }); return { at: GAP, from: [25, 2.9, 6.5], to: [0, 1.6, -1], fov: 44, wait: 1.2, move: k.walk([q, ...men], 3, 1.2) }; },
  /** Kio at the raw boards, among the trees that hide them */
  back(k) {
    k.fell(BACK, 40); k.trees([346.4, 197.6, 0.48], [349.4, 196.4, 0.4], [358.4, 197.2, 0.46], [361.6, 196.4, 0.5], [343, 198.6, 0.5], [365, 198, 0.42], [340, 197, 0.45], [369, 199.4, 0.5]);
    k.put(k.named('kio'), [353.2, 199.4], [353.4, 202], { act: 'work', anim: 'hammer' }); return BEHIND;
  },
  /** The wet walkway after the first tour: footprints, and nobody left */
  'back-evil'(k) { const W = [356, 206]; k.fell(W, 18); k.tell(['q1.b', 'q1']); k.clear(W, 10); k.put(k.named('kio'), [351.4, 206.6], W); return { at: W, from: [3.6, 3.6, 9], to: [0.4, 0.9, -1], fov: 50 }; },
  /** The curtain falls as soon as she dances */
  stage(k) { SCENE(k); k.lion([301, 290], [297, 306], 'dance'); for (const [i, [x, z]] of [[292.2, 290.4], [290.4, 291.6], [289.6, 289.6]].entries()) k.put(k.next(i % 2, 0, k.at('tea')), [x, z], [301, 290], { anim: 'cheer' }); return { ...SHOW, wait: 2.4 }; },
  /** Both women on the bench, and nobody before the stage any more */
  'stage-evil'(k) {
    SCENE(k); k.tell(['q2', 'q2.b']); k.clear([300, 290], 22); const at = [309.5, 291.5], look = [302, 300]; void at;
    for (const [p, x] of [[k.named('principal'), 310.2], [k.extra(24, 1, [309, 291.5], look, {}, k.at('silk')), 309]]) { k.put(p, [x, 291.5], [x, 300], { act: 'sit', step: 1 }); k.lift(p, 0.4); }
    return { at: [306, 288], from: [6.4, 2.8, 11.5], to: [-0.4, 1.6, 0], fov: 44 };
  },
  /** The mirror before the shrine */
  mirror(k) {
    const r = addRelic(k.sim, 'mirror', mm(SHRINE[0]), mm(SHRINE[1])), silk = k.at('silk'); k.put(r, SHRINE, [SHRINE[0] - 3, SHRINE[1] + 5]); k.clear(SHRINE, 9);
    for (const [i, [x, z]] of [[-1.7, 1.9], [-2.9, 1.2], [2.1, 0.9]].entries()) k.put(k.next(1, i, silk), [SHRINE[0] + x, SHRINE[1] + z], [SHRINE[0] - 1, SHRINE[1] + 5], i === 1 ? { act: 'talk', anim: 'talk' } : {});
    return { at: SHRINE, from: [-4, 2.6, 8], to: [0, 1.6, -1], fov: 44 };
  },
  /** The old champion and two children at the line */
  lane(k) {
    k.clear([232, 149], 7); k.put(k.named('cherrylady'), [233.6, 149.4], [217, 144.5]);
    k.put(k.guest(undefined, 9, 1, k.at('cherry'), STILL), [230.6, 149.6], [217, 144.5], { anim: 'cheer' }); k.put(k.guest(undefined, 8, 0, k.at('cherry'), STILL), [231.6, 146.2], [217, 144.5]);
    return { at: [230, 148], from: [6.4, 2.9, 7.4], to: [-1.8, 1, -0.6], fov: 44, wait: 1 };
  },
  /** Three platoons gather at the edge of the town */
  flags(k) {
    k.fell([184, 288], 34); for (const [x, z] of [[176, 292], [186, 284], [196, 294]]) k.platoon(k.town, 'sword', 20, [x, z], [230, 276], { act: 'march', anim: 'stand' });
    return { at: [186, 290], from: [21, 7.5, 21], to: [-1, 1.4, -2], fov: 44 };
  },
  /** Three lots, three names: the drum on the quay and everybody who hopes for the stall */
  draw(k) {
    const D = [440, 277], silk = k.at('silk'); k.clear(D, 12); k.put(addRelic(k.sim, 'lots1', 0, 0), D, null); k.put(addRelic(k.sim, 'lots2', 0, 0), [433.4, 286.6], null);
    k.extra(58, 0, [441.8, 276], [438, 279], { act: 'talk', anim: 'talk' }, silk); k.extra(44, 1, [438, 279], D, {}, silk); k.extra(31, 1, [439.6, 280.1], D, {}, silk); k.extra(37, 0, [437.4, 276.9], D, {}, silk);
    return { at: D, from: [1.2, 2.7, 8.8], to: [-0.3, 1.2, 0], fov: 42 };
  },
};
