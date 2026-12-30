// Moments of land 6 for the walkthrough; how they are posed: stage.js.

import { addRelic } from '/src/sim/systems/relics.js';
import { prop } from '/src/render/models/props.js';
import { mm } from './stage.js';

const SHORE = [256, 344], LANDING = [482, 298], MUSTER = [300, 431], ENGINE = [338, 380], WATCH = [330, 405], PLANS = [184, 375], ROW = [322, 404], JETTY = [340, 257];
const WELL = { at: [345, 253], from: [-3.6, 2.3, 7.6], to: [0.9, 1.2, 0], fov: 46 }, STILL = { extra: { act: 'stand', at: [], i: 0, until: 0 } };
/** Umi and two others with empty buckets at the well of the villages */
const UMI = (k) => {
  k.fell(JETTY, 16, ['tree', 'rock']); k.clear(JETTY, 12); const well = [345, 252.5];
  k.put(k.named('umi'), [343.1, 254.6], [346, 255.4], { act: 'talk', anim: 'talk' }); k.put(k.guest(undefined, 36, 1, k.at('reed'), STILL), [346.1, 255.3], [343, 254.8]); k.put(k.guest(undefined, 11, 0, k.at('reed'), STILL), [347.3, 254.9], well); for (const [x, z] of [[344, 255.5], [347, 256]]) k.prop('bucket', x, z);
};

export const STAGES = {
  /** The still lake in the morning, lanterns and jetties along the shore */
  opening(k) {
    for (const [x, z, a] of [[246, 335, 180], [271, 330, 170]]) k.prop('jetty', x, z, a); k.prop('boat', 249.5, 330, 25); k.prop('boat', 262, 326, 100);
    for (const [x, z] of [[241, 341], [251, 341.5], [265, 340], [276, 339], [288, 340]]) k.build('lamp', x, z);
    k.put(k.named('nuri'), [255, 341], [254, 330]); k.put(k.next(1), [268.4, 341], [270, 330]); k.put(k.next(0), [269.8, 341.4], [268, 338], { anim: 'talk' });
    return { at: SHORE, from: [-4, 3.6, 12], to: [2, 1.6, -14], fov: 52 };
  },
  /** The wonder of the siren above the roofs, the lake behind it */
  wonder(k) { k.fell([222, 410], 26); k.build('siren', 212, 410); k.villa(262, 402); k.villa(274, 392); return { at: [250, 440], from: [-6, 24, 54], to: [-8, 12, -10], fov: 48 }; },
  /** Grey sails: warriors of the ash step ashore */
  boats(k) {
    k.fell(LANDING, 24); for (const { geometry: { attributes: a } } of prop('ship').parts) for (const c of [a.color, a.aDark]) for (let i = 0; i < c.count; i++) { const l = (c.getX(i) * 0.4 + c.getY(i) * 0.45 + c.getZ(i) * 0.15) * 0.75; c.setXYZ(i, l, l * 1.02, l * 1.06); }
    for (const [x, z, a] of [[492.5, 286, 290], [494, 300, 275], [492.6, 314, 262]]) k.prop('ship', x, z, a);
    const { q, men } = k.platoon(k.at('ash'), 'sword', 16, [483, 290.5], [475, 276], { act: 'march', anim: 'walk' }); return { at: LANDING, from: [-9.5, 3.2, -19], to: [6.4, 2.6, 0], fov: 48, wait: 1.4, move: k.walk([q, ...men], 1.4, 1.4) };
  },
  /** A rock on its way to the engine */
  engine(k) {
    k.fell(ENGINE, 26); k.platoon(k.at('ash'), 'catapult', 5, ENGINE, [280, 420], { act: 'march', anim: 'stand' }); k.platoon(k.at('ash'), 'sword', 10, [345, 386], [280, 420], { act: 'march', anim: 'stand' });
    k.fly(k.rock([335, 379], 1300), [335.4, 379.4], 6.5); return { at: ENGINE, from: [15, 5.2, -9], to: [-4, 3.4, 2], fov: 48 };
  },
  /** They lay down their swords before the wonder */
  siren(k) {
    k.fell([310, 426], 34); k.build('siren', 322, 426, 3072); const { men } = k.platoon(k.at('ash'), 'sword', 18, MUSTER, [322, 426], { act: 'march', anim: 'stand' });
    men.forEach((p, i) => { if (i % 3) p.anim = 'pray'; }); return { at: MUSTER, from: [-18, 4.2, 17], to: [7, 9.6, -3], fov: 58 };
  },
  /** Two platoons and the creature wait for whoever comes along the shore */
  guard(k) {
    k.fell(WATCH, 30); for (const [x, z] of [[331, 398], [330, 411]]) k.platoon(k.town, 'sword', 20, [x, z], [360, 396], { act: 'march', anim: 'stand' }); k.lion([325, 404.5], [360, 400], 'stand');
    return { at: WATCH, from: [19, 3.4, 7], to: [0, 3.4, -1], fov: 46 };
  },
  /** Two halves of one plan, and nobody gives in */
  plan(k) {
    const at = [[182.9, 374.8], [186.3, 374.8]]; k.clear(PLANS, 9); k.fell(PLANS, 10); k.road([178, 374.2], [192, 374.2]); k.road([178, 376.2], [192, 376.2]); for (const [i, n] of ['plan_a', 'plan_b'].entries()) k.put(addRelic(k.sim, n, mm(at[i][0]), mm(at[i][1])), at[i], [at[i][0] + 9, at[i][1]]);
    k.put(k.named('anju'), [183.9, 373.2], [186, 373.6], { act: 'talk', anim: 'talk' }); k.put(k.named('rako'), [185.4, 373.3], [183, 373.6]); return { at: PLANS, from: [0.6, 2.7, 5.8], to: [0.5, 0.75, -0.6], fov: 46 };
  },
  /** Eleven soldiers with a flag, their captain before them */
  bo(k) { k.fell(ROW, 18); k.platoon(k.at('moon'), 'sword', 11, ROW, [318, 420], { act: 'march', anim: 'stand' }); const bo = k.guest('bo', 41, 0, k.at('moon')); k.put(bo, [316.5, 409], [313, 420], { act: 'wave', anim: 'wave' }); return { at: ROW, from: [-9, 2.8, 12.5], to: [-0.8, 1.7, 0], fov: 40, wait: 1.2 }; },
  /** Rain on the barrels: the water is clean again */
  umi(k) { UMI(k); return { ...WELL, effect: { key: 'water.pour', at: [1.5, -1.5] } }; },
  /** The empty ferry at the southern landing */
  boat(k) { const at = [250, 335], r = k.relic('boat') ?? addRelic(k.sim, 'boat', 0, 0); k.put(r, at, null); r.rot = 300; k.fell([254, 338], 12); k.clear([254, 340], 8); return { at: [252, 335], from: [-7, 3.4, 9.5], to: [0.4, 0.4, -1], fov: 46 }; },
};
