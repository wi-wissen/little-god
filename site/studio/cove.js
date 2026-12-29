// Moments of land 2 for the walkthrough; how they are posed: stage.js.

import { mm } from './stage.js';
import { addRelic } from '/src/sim/systems/relics.js';
import { cast } from '/src/sim/systems/miracles.js';

const LANDING = [362, 260], SPEECH = [330, 160], CAPE = [446, 252], SMOKE = [372, 390], PASS = [286, 360], FLAG = [226, 306];
/** The landing of the stair, the same view for both ways */
const STAIR = { at: LANDING, from: [-7, 4.6, 12.5], to: [0.4, 1.3, -1], fov: 38 }, TALK = { at: SPEECH, from: [-3.4, 4.6, 9], to: [-1.7, 1.2, 0], fov: 36 };

export const STAGES = {
  /** The old stair from the plain down to Salthook and the sea */
  opening(k) {
    const o = k.at('over'), s = k.at('salt');
    const men = [[359.6, 233], [361.4, 247], [366, 279]].map(([x, z], i) => k.put(k.next(i % 2, 0, i ? s : o), [x, z], i === 1 ? [358, 220] : [374, 316], { act: 'work', anim: 'walk' }));
    return { at: [352, 214], from: [-3, 7.5, -13], to: [13, 0, 60], fov: 42, wait: 1.2, move: k.walk(men, 1.3, 1.2) };
  },
  /** The own town with a pen, two markets, a road and a site */
  market(k) {
    k.road([132, 318], [152, 315], [176, 314], [200, 310], [222, 304]); k.build('pen', 176, 294, 0); k.build('potteryMarket', 200, 326, 3072); k.build('potteryMarket', 188, 342, 2048);
    const at = [205, 294], b = k.site('villa', at[0], at[1], 0, 0.5); for (const [i, [x, z]] of [[-3.2, 6.6], [0.8, 7], [4.6, 6.4], [-6.2, 2]].entries()) k.put(k.next(i % 2), [at[0] + x, at[1] + z], at, { act: 'work', anim: 'hammer', job: 'builder', disciple: 1, place: b.id });
    return { at: [184, 322], from: [-20, 21, 40], to: [1, 2, -12], fov: 44 };
  },
  /** An altar on the back of the island, Salthook and the sea behind it */
  pass(k) { k.build('altar', PASS[0], PASS[1], 3072); k.pray(PASS, 5, -2.6, -0.4); return { at: PASS, from: [-23, 33, 10], to: [12, 0.5, 2], fov: 46 }; },
  /** Five people with their things and a flag at the border */
  flag(k) {
    const s = k.at('salt'), men = [1, 0, 1, 0, 1].map((sex) => k.next(sex, 0, s)), spots = [[0, 0], [1.5, 0.5], [-1.3, 0.7], [2.5, 1.7], [-2.4, 1.9]];
    men.forEach((p, i) => k.put(p, [FLAG[0] + spots[i][0], FLAG[1] + spots[i][1]], [FLAG[0] - 9 + spots[i][0], FLAG[1] + 8], { act: 'wait', step: 1, anim: i === 1 ? 'wave' : 'stand', carry: { res: i % 2 ? 'ore' : 'food', amount: 60 }, until: k.sim.tick + 1000 }));
    k.sim.add({ kind: 'group', x: mm(FLAG[0] + 0.7), z: mm(FLAG[1] - 0.9), rot: 3000, town: s.id, god: 0, people: men.map((p) => p.id), since: 1, to: [mm(FLAG[0]), mm(FLAG[1])], next: k.sim.tick + 9000 });
    return { at: FLAG, from: [-5.8, 2.1, 7], to: [0.3, 1.5, 0], fov: 38 };
  },
  /** The sign on the landing; baskets change hands where both ways are half as long */
  sign(k) {
    const r = k.relic('sign') ?? addRelic(k.sim, 'sign', 0, 0); k.tell(['q1.g']); k.put(r, LANDING, null); r.rot = 0; k.clear(LANDING, 8);
    k.extra(34, 0, [360.6, 262.4], [362.2, 262.2], { carry: { res: 'food', amount: 60 }, anim: 'talk', act: 'talk' }, k.at('salt')); k.extra(29, 1, [362.4, 262.2], [360.6, 262.4], { carry: { res: 'ore', amount: 60 } }, k.at('over'));
    return STAIR;
  },
  /** … or in a holder beside the own market, and everybody walks the long way and pays */
  'sign-evil'(k) {
    const at = [206, 338]; k.fell(at, 26); k.road([176, 346], [206, 346], [236, 344]); k.build('potteryMarket', 194, 334, 0);
    for (const n of ['holder', 'sign']) { const r = k.relic(n) ?? addRelic(k.sim, n, 0, 0); k.put(r, at, null); r.rot = 0; } k.clear(at, 12);
    k.extra(34, 0, [208.4, 341.4], [206.4, 340.6], { carry: { res: 'food', amount: 60 } }, k.at('salt')); k.extra(41, 1, [210.4, 342.6], [206.4, 340.6], { carry: { res: 'food', amount: 60 } }, k.at('salt'));
    k.extra(38, 0, [204, 341.2], [208, 341.4], { act: 'talk', anim: 'talk' }); k.extra(29, 1, [201.6, 342.6], [208, 341.4], { carry: { res: 'ore', amount: 60 } }, k.at('over'));
    return { at: [205, 340], from: [5.5, 3.4, 13], to: [0, 1.7, -1], fov: 42 };
  },
  /** The first slip of the tongue: the sheet flies, the creature looks after it */
  speech(k) {
    const at = [SPEECH[0] - 2.2, SPEECH[1] + 1.8]; k.put(k.named('pim'), SPEECH, [SPEECH[0] - 4, SPEECH[1] + 4.5], { act: 'wave', anim: 'wave' }); k.lion([SPEECH[0] - 4.4, SPEECH[1] + 0.9], SPEECH, 'sit');
    k.fly(addRelic(k.sim, 'sheet', mm(at[0]), mm(at[1]), { mass: 20 }), at, 1.5); return { ...TALK, wait: 1 };
  },
  /** Lotte and Hein on their bench at the cape */
  bench(k) {
    const r = k.relic('bench'), look = [CAPE[0] - 9, CAPE[1] + 3]; k.put(r, CAPE, look);
    for (const [n, z] of [['lotte', -0.42], ['hein', 0.42]]) { const p = k.put(k.named(n), [CAPE[0] - 0.12 - z * 0.3, CAPE[1] + z], [look[0], look[1] + z], { act: 'sit', step: 1 }); k.lift(p, 0.4); }
    return { at: CAPE, from: [-5, 1.7, 3.4], to: [0.2, 1.1, 0], fov: 38 };
  },
  /** The smokehouse burns, and rain falls on it */
  fire(k) {
    const { sim } = k, b = [...sim.all('building')].find((o) => o.type === 'storehouse');
    sim.gods[0].mana = 20000; cast(sim, 0, 'water', { x: b.x, y: mm(k.high(...SMOKE) + 6), z: b.z, vy: -900, mode: 'throw' });
    // in the game the first drops have put it out already: the picture shows both at once
    const after = () => { sim.cache.burning.set(b.id, sim.add({ kind: 'fire', x: b.x, z: b.z, on: b.id, heat: 1000, god: -1, fuel: 28, gen: 0 })); };
    return { at: SMOKE, from: [-15, 7, 19], to: [0.5, 3, 0], fov: 38, steps: 12, after };
  },
  /** The fishmonger weighs, the inspector has stamped his paper, Hein guts the first fish and Lotte waits for it */
  pound(k) {
    const salt = k.at('salt'), S = [418, 394]; k.clear(S, 9); k.put(k.relic('full') ?? addRelic(k.sim, 'full', 0, 0), [417.3, 393.7], null); k.put(k.relic('hollow') ?? addRelic(k.sim, 'hollow', 0, 0), [419.1, 393.7], null);
    for (const n of ['fishmonger', 'inspector']) { const p = k.named(n); if (p) k.sim.remove(p); }
    k.extra(52, 0, [418.2, 395.9], [418, 390], { act: 'talk', anim: 'talk' }, salt); k.extra(57, 0, [415.2, 392.4], [418, 394.6], {}, salt); k.extra(44, 1, [422.6, 392.6], [418.4, 394], {}, salt);
    k.put(k.named('lotte'), [420.8, 390.9], [418.2, 395]); k.put(k.named('hein'), [425, 372.6], [430, 371]);
    return { at: S, from: [4.4, 2.8, -9.2], to: [0.4, 1.3, 0], fov: 42 };
  },
};
