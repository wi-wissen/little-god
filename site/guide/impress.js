// Chapter 6 of the handbook: impressiveness, winning towns, the border.
import { BUILDINGS as B, CENTRE_INFLUENCE as CI, SAME_MIN } from '../../src/sim/data/buildings.js';
import { CONVERT as C, FEELING as F, IMPRESS as I } from '../../src/sim/data/impress.js';
import { INFLUENCE } from '../../src/sim/data/influence.js';
import { SKIRMISH } from '../../src/sim/data/rival.js';
import { M } from '../../src/sim/fixed.js';
import { chapterOf } from './kit.js';
import { nth } from './buildings.js';
import { de, en } from './text/impress.js';

const numbers = (p) => {
  const best = (t) => B[t].impress + I.place.max + I.road + B[t].beds * I.perPlace;
  return {
    I, C, F, every: p.said(C.every), patience: p.said(C.patience), fast: p.said(C.fast), least: C.least, rest: C.rest, share: C.share / 10, most: C.most / 10, further: C.further / 10, refusal: C.refusal / 10, off: F.most / 10, offFear: F.mostFear / 10, fullFear: p.n((F.mostFear * F.perDay) / 10000, 1), fame: I.fame, fameMost: p.n(I.fame * 100), infamyMost: p.n(I.infamy * 100), wall: I.wall / 10, reachStore: B.storehouse.influence, day: F.perDay / 10, fade: F.fadePerDay / 10, full: (F.most * F.perDay) / 10000, r: p.m(F.r),
    sea: p.m(I.place.height[0]), high: I.place.height[1], over: I.place.over[1], view: I.place.view, share2: Object.fromEntries(Object.entries(I.place.share).map(([k, v]) => [k, v / 10])), place: I.place.max, low: Math.abs(I.place.min), tree: p.m(I.treeReach), road: I.road,
    villa: { base: B.villa.impress, best: p.n(best('villa')), low: p.n(B.villa.impress + I.place.min + B.villa.beds * I.perPlace) }, temple: [1, 2, 3].map((k) => p.n(nth('temple', k))), floor: SAME_MIN / 10,
    border: [25, 50, 100, 200, 400].map((n) => [p.n(n), `${Math.floor((CI.base + CI.root * Math.sqrt(n)))} m`]), carry: ['temple', 'amphitheatre', 'pen', 'altar', 'granary', 'storehouse', 'villa'].map((t) => [p.b(t), { v: B[t].influence, s: `${B[t].influence} m` }]), wonder: B.siren.influence, reach: p.n(INFLUENCE.reach / 10), more: p.n(INFLUENCE.reachPerWorshipper),
    villages: [SKIRMISH.village.threshold[0], SKIRMISH.village.threshold.at(-1)].map((x) => p.n(x)), home: p.n(SKIRMISH.home), food: p.n(F.food.per), pts: (x) => ({ v: x, s: `+${p.n(x / 10, 1)} %` }), healed: F.healed.per, taken: p.m(F.taken.way), rock: p.m(F.rock.r), homeless: -I.homeless, bed: I.perPlace, tree2: I.tree, far: p.n(C.from / M),
  };
};
export default chapterOf({ de, en }, numbers, 'heft-group');
