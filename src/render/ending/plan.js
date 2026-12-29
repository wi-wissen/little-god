// The three endings as plain numbers (docs/kampagne/land-8.md, "Die drei Enden"): which line is told in which set, by whom, in what light and
// how the camera moves. No Three.js and no rules here; stage.js builds it, players.js plays it.
//
// Every set has a space of its own in metres: x to the right, y up, z towards the camera; yaw 0 looks at the camera (degrees).
//   beat: set · cam: [second, x, y, z, look x, y, z, field of view][] · wide: share of the landscape width a phone must show
//         cast: who is there, the most important first · hands: hands of the gods, seen by everybody · signs: lights of the gods on the stone, the second
//         at which one has come (0: it is there already) · beast: the creature · set-specific states in `props`

import { FIXED } from '../near/speakers.js';

/** Sets: the stone at the foot of the mountain, the market place with the long table, the staircase in the sea */
export const SETS = { stone: 'stone', market: 'market', stairs: 'stairs' };

/** Light of each ending: share of the day, goodness of the land in the picture, weather. Good: the sun of the evening meal; evil: a clear cold night with gold; neutral: a morning. */
export const LIGHT = {
  g: { phase: 0.716, cool: 1, lift: 0.3, gold: 0.35, align: 0.97, weather: 'clear' },
  b: { phase: 0.905, align: 0.02, weather: 'clear', sun: 1.7, sky: 1.7, lowSun: 2.8, lowSky: 1.9 },
  n: { phase: 0.16, align: 0.74, weather: 'clear', sun: 1.15, sky: 1.5, lowSun: 1.15, lowSky: 1.5 },
};

/** Table in the market place: end near the camera, length, half width, height, distance of the seats; it was put together by many, so it is not quite straight */
export const TABLE = { from: 3, long: 62, half: 0.55, high: 0.76, gap: 1.02, seat: 0.95 };
export const bendOf = (z) => 0.9 * Math.sin((TABLE.from - z) * 0.075) * Math.min(1, (TABLE.from - z) / 14);
/** Staircase: height and depth of a step, steps, half width, floor of the landing, its depth, depth of the top */
export const STAIRS = { rise: 0.2, run: 0.52, steps: 72, half: 6, floor: 1.3, landing: 36, top: 27 };
export const TOP = STAIRS.floor + STAIRS.rise * STAIRS.steps, EDGE = -STAIRS.run * STAIRS.steps;
/** Height of the staircase at a depth */
export const stairAt = (z) => STAIRS.floor + STAIRS.rise * Math.min(STAIRS.steps, Math.max(0, Math.ceil(-z / STAIRS.run - 1e-6)));
/** The stone Tezca holds: half width, height, its face */
export const STONE = { half: 4.3, high: 7, face: -4.6 };

const deg = Math.PI / 180;
const p = (who, x, z, yaw, act, more = {}) => ({ who, x, z, yaw: yaw * deg, act, ...more });
/** Hand of a god on the stone. turn: where the fingers point, 0 up, 180 down */
const h = (god, x, y, turn, pose, more = {}) => ({ god, x, y, turn: turn * deg, pose, ...more });

const TEZCA = h('tezca', 1.15, 4.35, 166, 'open'), TIRED = { ...TEZCA, shakes: 1 }, /** beside the stone, ready to take hold again */ AWAY = h('tezca', 0, 0, 0, 'open', { free: [3.2, 4.3, -3.0], rests: 1 });
/** The signs on the stone: the light that binds the player to his creature, the mountain of Hromm, the blossom of Ioshi. Metres */
export const SIGNS = { own: [-1.7, 3.7, 0.8], hromm: [2.95, 3.4, 0.74], ioshi: [0.1, 2.35, 0.62] };
/** Sign of the player over Lindra in the evil ending, in metres of the staircase: on the real mountain, and above the high chair */
export const OVER = { far: [150, 92, -470, 26], near: [0, TOP + 7.2, EDGE - STAIRS.top + 2.4, 1.5] };
/** The beam before the stone: middle, height, half length; the wedges sit between its ends and the old abutments */
export const BEAM = { y: 1.34, z: STONE.face + 0.2, half: 3.75, thick: 0.34 };
/** People leaning on the beam, all four peoples side by side in two rows; rest: they only watch whether it holds */
const chain = (who, rest) => who.map(([name, x, back = 0]) => p(name, x, BEAM.z + 0.95 + back, 180, rest ? 'idle' : back ? 'pushBack' : 'push', { extra: back ? 1 : 0, ...(rest ? { look: 'tezca' } : {}) }));
/** Who speaks here looks as everywhere in the game */
const { ixa: IXA } = FIXED;
const CHAIN = [['mira-27', -0.15], ['seidin-flowerwife', 0.95], ['seidin-gardener', -1.3], ['ash-potter', 2.0], ['smith', -2.4], ['seidin-calligrapher', 3.05], ['fjell-shepherdess', -3.4], ['porter', 0.4, 0.95], ['ash-stargazer', -0.8, 0.95], ['baker', 1.6, 0.95], ['fisher', -2.0, 0.95], ['fjell-herder', 2.7, 0.95]];

export const BEATS = {
  // ------------------------------------------------------------------------------------------------ good: "Der volle Tisch"
  'end.g1': { set: 'stone', cam: [[0, -2.7, 1.55, 5.2, 0.2, 1.95, -3.2, 42], [12, -1.7, 1.6, 4.3, 0.3, 2.05, -3.4, 42]], tall: [[0, -1.2, 1.7, 6.0, 0.25, 2.1, -3.4, 44], [12, -0.6, 1.7, 5.2, 0.35, 2.2, -3.4, 44]], wide: 0.6,
    cast: [p('oda', 1.25, -1.75, 246, 'say', { look: 'tezca', mood: 'smile' }), p('mira-27', -1.35, -1.0, 150, 'idle', { look: 'oda' }), p('bero', 2.5, -0.7, 212, 'idle', { look: 'tezca' })], hands: [TIRED], signs: { own: 2.6 }, props: { lid: 1, steam: 1 } },
  'end.g2': { set: 'stone', cam: [[0, 3.0, 1.5, 1.6, 0.35, 2.5, -4.2, 44], [11, 2.5, 1.55, 0.9, 0.4, 2.65, -4.2, 44]], wide: 0.6,
    cast: [p('oda', 0.35, -2.75, 172, 'marvel', { look: 'tezca' }), p('mira-27', -1.2, -2.4, 160, 'idle', { look: 'tezca' })], hands: [TIRED], signs: { own: 0 }, props: { steam: 1 } },
  'end.g3': { set: 'stone', cam: [[0, 1.7, 1.55, 1.2, -0.75, 2.1, -4, 42], [11, 1.15, 1.55, 0.7, -0.75, 2.15, -4, 42]], wide: 0.6,
    cast: [p('mira-27', -0.7, -2.1, 62, 'say', { look: 'own', then: 'tezca', mood: 'smile' }), p('oda', 0.85, -3.0, 215, 'marvel', { look: 'own' })], hands: [TEZCA], signs: { own: 0 }, props: { steam: 1 } },
  'end.g4': { set: 'stone', cam: [[0, 0.6, 1.4, 6.6, 0.6, 2.85, -4.4, 42], [10, 0.4, 1.6, 5.6, 0.6, 2.85, -4.4, 42]], wide: 0.75, shake: 1.4,
    cast: [p('mira-27', -1.2, -2.0, 160, 'idle', { look: 'hromm' }), p('bero', 0.3, -1.7, 190, 'marvel', { look: 'hromm' }), p('oda', 1.6, -1.2, 205, 'idle', { look: 'hromm' })], hands: [TEZCA], signs: { own: 0, hromm: 1.4 }, props: { steam: 1 } },
  'end.g5': { set: 'stone', cam: [[0, -2.7, 1.25, 3.4, -0.4, 2.35, -4.4, 46], [11, -1.8, 1.35, 4.4, 0.1, 2.5, -4.4, 46]], tall: [[0, 0.3, 1.6, 6.4, 0.4, 2.6, -4.4, 46], [11, 0.2, 1.6, 6.8, 0.4, 2.7, -4.4, 46]], wide: 0.85,
    cast: [p('mira-27', 1.5, -2.2, 200, 'laugh', { look: 'ioshi' }), p('bero', 2.4, -1.7, 214, 'idle', { look: 'ioshi' }), p('oda', -1.9, -2.2, 150, 'idle', { look: 'tezca' })],
    hands: [{ ...TEZCA, leaves: 8.5 }], signs: { own: 0, hromm: 0, ioshi: 3 }, props: { steam: 1 } },
  'end.g6': { set: 'stone', cam: [[0, -2.3, 1.75, 4.4, 0.5, 1.5, -0.6, 38], [12, -1.3, 1.65, 4.0, 0.55, 1.55, -0.6, 38]], wide: 0.55,
    cast: [p('oda', -0.25, -0.95, 38, 'idle', { look: 'tezca', mood: 'hearty' }), p('mira-27', -1.25, -0.85, 46, 'idle', { look: 'tezca', mood: 'smile' })],
    hands: [h('tezca', 1.75, 1.35, 0, 'carry', { cup: 1, size: 0.7 })], signs: { own: 0, hromm: 0, ioshi: 0 }, props: { steam: 1, cup: 1 } },
  'end.g7': { set: 'market', cam: [[0, -3.35, 1.75, 6.2, -5.2, 1.72, 3.2, 38], [3.5, -3.1, 1.85, 6.5, -4.7, 1.75, 2.6, 38], [13, 2.4, 4.2, 9.5, 0.3, 1.1, -11, 42]], tall: [[0, -3.35, 1.75, 6.2, -5.2, 1.72, 3.2, 38], [3.5, -3.1, 1.85, 6.5, -4.7, 1.75, 2.6, 38], [9, 1.6, 3.8, 9.8, 1.6, 1.1, -9, 42], [13, 2.0, 4.2, 10.2, 1.8, 1.1, -11, 42]], wide: 0.85, feast: 1, bero: 1, props: { plate: 0 },
    cast: [p('girl', -4.35, 4.15, 205, 'idle', { look: 'board' })], beast: { x: 5.2, z: -7.5, yaw: -62, act: 'sit', look: 'pim' } },
  'end.g8': { set: 'market', cam: [[0, 3.1, 2.3, 7.4, -0.5, 1.2, -1.5, 42], [14, 2.7, 1.95, 5.6, -0.9, 1.3, -1.2, 42]], tall: [[0, 2.2, 2.3, 8.2, -0.4, 1.2, 0, 42], [14, 1.6, 1.95, 6.4, -0.8, 1.35, 0.6, 42]], wide: 0.6, feast: 1, bero: 1, pim: 1, props: { plate: 0, step: 1 },
    cast: [p('mira-27', -2.15, 2.0, 70, 'idle', { look: 'crowd', mood: 'smile' }), p('oda', -1.3, 1.3, 84, 'sit', { look: 'mira-27' })], beast: { x: 4.3, z: -15, yaw: -60, act: 'sit', look: 'pim' } },
  'end.g9': { set: 'market', cam: [[0, 1.9, 1.75, 4.9, -1.35, 1.72, 0.9, 40], [12, 1.45, 1.75, 4.3, -1.4, 1.78, 0.8, 40]], tall: [[0, 1.0, 1.8, 5.9, -1.35, 1.7, 0.9, 40], [12, 0.6, 1.8, 5.3, -1.45, 1.75, 0.8, 40]], wide: 0.5, feast: 1, bero: 1, props: { plate: 0, step: 1 },
    cast: [p('mira-27', -1.95, 1.25, 104, 'call', { look: 'crowd', y: 0.42 }), p('oda', -1.3, 2.4, 84, 'sit', { look: 'mira-27' })], beast: { x: -4.6, z: -2.4, yaw: 40, act: 'sit', look: 'mira-27', near: 1 } },
  'after.g': { set: 'market', cam: [[0, 3.4, 2.9, 8.8, 0.2, 1.1, -8, 40], [22, 7.6, 9.5, 14.5, 0.0, 1.0, -16, 40]], wide: 0.7, feast: 1, bero: 1, props: { plate: 1 },
    cast: [p('mira-27', -1.28, 1.4, 90, 'sit', { look: 'eye' })], beast: { x: 4.6, z: -3.5, yaw: -62, act: 'sleep', look: 'plate' } },

  // ------------------------------------------------------------------------------------------------ evil: "Der hohe Stuhl"
  'end.b1': { set: 'stone', cam: [[0, -2.6, 1.5, 4.4, -0.3, 2.35, -4, 42], [12, -1.9, 1.6, 3.4, -0.3, 2.5, -4, 42]], tall: [[0, -0.6, 1.6, 6.0, -0.2, 2.5, -4, 44], [12, -0.4, 1.6, 5.4, -0.2, 2.6, -4, 44]], wide: 0.6,
    cast: [p('mira-27', 0.6, -2.0, 186, 'idle', { look: 'own', cloak: 1 })], hands: [TIRED], signs: { own: 2 }, props: { lid: 1 } },
  'end.b2': { set: 'stone', cam: [[0, 2.9, 1.65, -1.0, -0.1, 1.95, -3.6, 42], [11, 2.4, 1.65, -1.2, -0.1, 2.05, -3.6, 42]], wide: 0.6,
    cast: [p('mira-27', -0.35, -2.7, 118, 'say', { look: 'tezca', cloak: 1 })], hands: [{ ...TEZCA, x: 0.85, leaves: 7.5 }], signs: { own: 0 } },
  'end.b3': { set: 'stone', cam: [[0, -1.9, 1.5, 6.6, 0.3, 2.2, -2.6, 42], [12, -1.1, 1.6, 5.9, 0.2, 2.2, -2.6, 42]], wide: 0.62, quiet: 1,
    cast: [p('mira-27', -0.95, -1.7, 62, 'idle', { look: 'tezca', cloak: 1 })], hands: [h('tezca', 1.6, 2.6, 0, 'open', { bows: 1 })], signs: { own: 0 } },
  'end.b4': { set: 'stairs', cam: [[0, 19, 13, 150, 17, 13, 10, 40], [16, 13, 11, 112, 16, 15, -8, 40]], wide: 0.75, crowd: 1, sign: 3 },
  'end.b5': { set: 'stairs', cam: [[0, -2, 27, -13, 0, 0.5, 15.5, 52], [13, 2, 32, -8, 0, 0.5, 17, 52]], tall: [[0, -2, 27, -13, -5.6, 0.5, 13.5, 52], [13, -1, 30, -10, -6, 0.5, 15, 52]], wide: 0.45, crowd: 1, key: 0.12,
    hands: [h('hromm', -15.5, 9.2, 0, 'grab', { free: [-8.6, 9.5, 3], size: 1.2, standard: 1 })] },
  'end.b6': { set: 'stairs', cam: [[0, -5.5, TOP + 5.5, EDGE - 5, 1, 1.5, 58, 46], [14, -2.5, TOP + 6.5, EDGE - 3, 1, 1.5, 66, 46]], tall: [[0, -2.5, TOP + 5.5, EDGE - 5, 0.6, 1.5, 58, 50], [14, -1.5, TOP + 6.5, EDGE - 3, 0.6, 1.5, 66, 50]], wide: 0.6, crowd: 1,
    cast: [p('mira-27', -0.7, EDGE + 9.4, 4, 'idle', { cloak: 1, crown: 1, look: 'ships' })], hands: [h('ioshi', 0, 0, 0, 'open', { free: [9.5, 11, 6], shows: 1, size: 1.2 })] },
  'end.b7': { set: 'stairs', cam: [[0, 1.25, TOP + 1.66, EDGE + 1.0, -0.1, TOP + 1.5, EDGE - 1.6, 34], [12, 0.75, TOP + 1.62, EDGE + 0.45, -0.1, TOP + 1.52, EDGE - 1.6, 34]], wide: 0.42,
    cast: [p('mira-27', 0, EDGE - 1.7, 14, 'idle', { cloak: 1, crown: 1, look: 'eye' })], props: { feast: 1 } },
  'end.b8': { set: 'stairs', cam: [[0, 3.4, 3.1, 10.6, -0.2, 4.2, -6, 44], [13, 2.6, 3.4, 9.4, -0.1, 5.4, -9, 44]], tall: [[0, 1.6, 3.2, 12.0, -0.1, 4.6, -6, 46], [13, 1.2, 3.5, 11, -0.1, 5.8, -9, 46]], wide: 0.6, crowd: 1, key: 0.5, props: { feast: 1 },
    cast: [p('porter', 0.35, 1.9, 186, 'idle', { look: 'top' }), p('ash-potter', -0.75, 2.2, 176, 'idle', { look: 'top' }), p('seidin-gardener', 1.35, 2.7, 192, 'idle', { look: 'top' }), p('fjell-herder', -2.7, 3.2, 170, 'talk', { look: 'top' }), p('weaver', 0.3, 3.7, 182, 'idle', { look: 'top' }), p('fisher', -0.8, 4.4, 178, 'idle', { look: 'top' })] },
  'end.b9': { set: 'stairs', cam: [[0, -4.2, TOP + 2.1, EDGE - 8.6, 0.7, TOP + 2.1, EDGE - 15.4, 46], [14, -3.4, TOP + 2.0, EDGE - 8.2, 0.9, TOP + 2.5, EDGE - 15.4, 46]], tall: [[0, -1.6, TOP + 2.4, EDGE - 3.6, 1.9, TOP + 2.7, EDGE - 15.4, 46], [14, -1.2, TOP + 2.3, EDGE - 3.2, 2.0, TOP + 3.0, EDGE - 15.4, 46]], wide: 0.8, key: 0.3, props: { feast: 1 }, sign: 5,
    cast: [p('mira-27', -0.6, EDGE - 15.15, 14, 'sit', { cloak: 1, crown: 1, look: 'steps' })], beast: { x: 5.0, z: EDGE - 18.4, yaw: -24, act: 'sit', look: 'steps', huge: 1 } },
  'after.b': { set: 'stairs', cam: [[0, 7.5, 6.4, 25, 1.5, 5.2, -6, 44], [24, 13, 11, 46, 6, 9, -14, 44]], tall: [[0, 2.5, 6.4, 27, 0.8, 5.4, -6, 46], [24, 5, 11, 48, 5, 10, -14, 46]], wide: 0.75, key: 0.3, crowd: 1, props: { feast: 1 }, sign: 0,
    cast: [p('porter', 0.3, -0.6, 180, 'climb', { speed: 0.42, look: 'top' }), p('ash-potter', -0.8, 0, 180, 'climb', { speed: 0.4, look: 'top' }), p('seidin-gardener', 1.3, 0.3, 180, 'climb', { speed: 0.38, look: 'top' }), p('fjell-herder', -1.8, 4.6, 4, 'climb', { speed: -0.5, look: 'sea' }), p('weaver', 0.4, 5.4, 0, 'climb', { speed: -0.55, look: 'sea' }), p('fisher', -0.7, 6.4, -4, 'climb', { speed: -0.52, look: 'sea' })] },

  // ------------------------------------------------------------------------------------------------ neutral: "Miras Wahl"
  'end.n1': { set: 'stone', cam: [[0, -2.5, 1.0, 3.6, -0.1, 1.35, -1.6, 42], [12, -1.9, 1.1, 2.9, 0.0, 1.6, -2.2, 42]], tall: [[0, -1.2, 1.2, 5.6, 0.75, 1.6, -1.6, 46], [12, -0.8, 1.25, 5.0, 0.8, 1.75, -1.9, 46]], wide: 0.75,
    cast: [p('mira-27', 1.75, -1.15, 214, 'bend', { look: 'tezca' }), p('oda', -1.8, -1.6, 140, 'idle', { look: 'mira-27' }), p('bero', 0.1, -1.7, 160, 'idle', { look: 'mira-27' })], hands: [TIRED], props: { lid: 1 } },
  'end.n2': { set: 'stone', cam: [[0, 3.1, 1.35, 0.0, -0.1, 2.15, -4.2, 44], [11, 2.5, 1.4, 0.5, -0.05, 2.3, -4.2, 44]], wide: 0.6,
    cast: [p('mira-27', -0.75, -2.85, 138, 'idle', { look: 'tezca' }), p('oda', -2.3, -2.5, 140, 'idle', { look: 'tezca' })], hands: [{ ...TIRED, x: 0.75, y: 3.9 }] },
  'end.n3': { set: 'stone', cam: [[0, -2.6, 1.55, 1.0, 0.7, 1.45, -2.2, 42], [11, -2.0, 1.55, 1.5, 0.8, 1.45, -2.2, 42]], wide: 0.75,
    cast: [p('mira-27', -0.35, -2.4, 66, 'call', { look: 'bero' }), p('bero', 2.2, -1.5, 262, 'idle', { look: 'mira-27' }), p('oda', -2.4, -3.0, 100, 'idle', { look: 'mira-27' })], hands: [TIRED] },
  // The old abutments stand to both sides of the stone, and Tezca's hand lies just where the beam has to go
  'end.n10': { set: 'stone', cam: [[0, -2.9, 1.7, 2.9, 0.6, 1.35, -2.4, 46], [6, -2.3, 1.75, 2.3, 0.9, 1.6, -3.4, 46], [12, -1.9, 1.75, 2.1, 1.1, 1.75, -3.8, 46]], tall: [[0, -0.6, 1.8, 5.2, 0.5, 1.4, -2.0, 48], [12, -0.2, 1.8, 4.8, 0.7, 1.7, -3.4, 48]], wide: 0.75,
    cast: [p('bero', 1.45, -0.75, 226, 'bend', { look: 'tezca' }), p('mira-27', -0.15, -1.9, 150, 'idle', { look: 'bero', then: 'tezca' }), p('oda', -2.4, -2.6, 130, 'idle', { look: 'bero' })], hands: [TIRED] },
  // The light goes over to the stone, his fingers let go one after the other, and the beam is pushed in between the abutments
  'end.n11': { set: 'stone', cam: [[0, 1.9, 1.6, 0.7, -0.75, 1.75, -2.9, 42], [4, 1.8, 1.65, 1.2, -0.5, 2.0, -3.6, 44], [12, 1.5, 1.75, 2.6, -0.1, 2.1, -4.2, 48]], tall: [[0, 0.6, 1.65, 2.2, -0.75, 1.8, -2.9, 46], [12, 0.4, 1.8, 4.2, -0.2, 2.2, -4.2, 50]], wide: 0.7,
    cast: [p('mira-27', -0.9, -2.15, 34, 'say', { look: 'eye', then: 'own' }), p('bero', 2.5, BEAM.z + 0.95, 180, 'push', { look: 'tezca' }), p('smith', -2.6, BEAM.z + 0.95, 180, 'push', {}), p('porter', 1.4, BEAM.z + 0.95, 180, 'push', { extra: 1 })], hands: [{ ...TEZCA, leaves: 5.4 }], signs: { own: 3.4 }, props: { crate: 1, beam: 1, wedges: 'out', slides: [6, 10] } },
  'end.n4': { set: 'stone', cam: [[0, 5.0, 1.9, 1.7, 0.3, 1.45, -3.6, 44], [13, 4.3, 1.8, 2.3, 0.2, 1.5, -3.6, 44]], tall: [[0, 5.2, 1.9, 2.4, 1.6, 1.4, -3.2, 44], [13, 4.8, 1.8, 2.8, 1.65, 1.45, -3.2, 44]], wide: 0.9, beat: 1,
    cast: [p(IXA, 2.85, -1.55, 26, 'count', { look: 'eye', y: 0.55 }), ...chain(CHAIN)], hands: [AWAY], signs: { own: 0 }, props: { crate: 1, beam: 1, wedges: 'drive' } },
  'end.n5': { set: 'stone', cam: [[0, 1.6, 1.65, 1.3, -0.2, 1.75, -3.4, 42], [12, 1.1, 1.62, 1.6, -0.1, 1.95, -3.4, 42]], wide: 0.7,
    cast: [p('bero', -0.6, -2.0, 34, 'plan', { look: 'eye', then: 'tezca' }), ...chain(CHAIN.filter(([, , back]) => !back), 1)], hands: [AWAY], props: { crate: 1, beam: 1, wedges: 'in' } },
  'end.n6': { set: 'stone', cam: [[0, -1.0, 1.15, 6.4, 0.2, 2.9, -3.6, 48], [12, -0.3, 1.2, 7.2, 0.2, 3.0, -3.6, 48]], tall: [[0, -0.5, 1.5, 9.5, -0.1, 3.2, -3.6, 48], [12, -0.2, 1.5, 9.9, -0.1, 3.3, -3.6, 48]], wide: 0.9,
    cast: [p('mira-27', -0.6, -2.2, 140, 'laugh', { look: 'hromm' }), p('oda', 0.6, -1.7, 160, 'idle', { look: 'hromm' }), p('bero', -1.7, -2.6, 130, 'idle', { look: 'hromm' }), p(IXA, 1.9, -2.6, 170, 'idle', { look: 'hromm' })], hands: [h('hromm', 0, 0, 0, 'open', { free: [3.0, 4.3, -1.9], waves: 1, size: 1.15 }), h('tezca', 0, 0, 0, 'open', { free: [-1.6, 4.6, -2.8], rests: 1 })], props: { beam: 1, wedges: 'in', steam: 1 } },
  'end.n7': { set: 'stone', cam: [[0, 1.5, 1.75, 4.6, 0.15, 1.3, -0.4, 36], [12, 0.85, 1.6, 3.5, 0.1, 1.3, -0.3, 36]], wide: 0.7,
    cast: [p('oda', 0.12, -0.82, 4, 'ladle', { look: 'pot', then: 'eye' }), p('mira-27', -1.3, -0.5, 32, 'laugh', { look: 'oda' }), p('bero', 1.6, -0.75, -24, 'idle', { look: 'pot' })], props: { beam: 1, wedges: 'in', lid: 1, steam: 1 } },
  'end.n8': { set: 'market', cam: [[0, 1.75, 1.6, 3.7, -0.9, 1.15, 0.5, 38], [12, 1.35, 1.5, 3.1, -1.0, 1.17, 0.4, 38]], wide: 0.6, feast: 1, props: { plate: 1, chair: 2 },
    cast: [p('mira-27', -1.25, 0.3, 74, 'sit', { look: 'beast', then: 'eye', mood: 'smile' })], beast: { x: -4.0, z: -0.6, yaw: 48, act: 'sit', look: 'mira-27', near: 1 } },
  'end.n9': { set: 'market', cam: [[0, -2.2, 1.75, 7.2, 0.7, 1.45, 1.4, 38], [12, -1.5, 1.65, 6.5, 0.75, 1.45, 1.4, 38]], wide: 0.75, feast: 1, props: { plate: 1, chair: 2, knock: 1 },
    cast: [p('mira-27', -1.25, 0.3, 74, 'sit', { look: 'plate', then: 'eye', mood: 'laugh' })], beast: { x: 3.3, z: 0.7, yaw: -66, act: 'sit', look: 'plate', near: 1 } },
  'after.n': { set: 'market', cam: [[0, -3.0, 2.6, 8.6, 0.2, 1.0, -7, 40], [22, -7.0, 8.6, 14, 0.0, 1.0, -15, 40]], tall: [[0, -2.4, 3.0, 10.5, 2.0, 1.0, -6, 42], [22, -4.5, 8.6, 16, 1.6, 1.0, -12, 42]], wide: 0.95, feast: 1, bero: 1, props: { plate: 1, chair: 2 },
    cast: [p('mira-27', -1.28, 1.35, 90, 'sit', { look: 'eye' })], beast: { x: 4.6, z: -3.0, yaw: -62, act: 'sleep', look: 'plate' } },
};
/** Without friendship Hromm measures first: his sign comes late and quietly */
BEATS['end.g4v'] = { ...BEATS['end.g4'], shake: 0, signs: { own: 0, hromm: 5.5 } };

/** Whoever stands fourth at the foot of the steps: a man with a request, or, where a scribe took money at the altar, the woman he sent home. She still has her tablet. */
const FOURTH = 'fjell-herder', SENT = 'landlady';
/** @param {boolean} till the scribe took money (flag kasse) @returns {typeof BEATS} */
export const beatsFor = (till) => (till ? /** @type {any} */ (Object.fromEntries(Object.entries(BEATS).map(([k, b]) => [k, b.set === 'stairs' && b.cast?.some((c) => c.who === FOURTH) ? { ...b, cast: b.cast.map((c) => (c.who === FOURTH ? { ...c, who: SENT, tablet: 1 } : c)) } : b]))) : BEATS);

/** Picture for a line; without one (or a line nobody planned) the last picture of this ending. */
export const beatOf = (way, line) => (line && Object.hasOwn(BEATS, line) ? line : `after.${way}`);
/** Lines in the order they are told; the first one is what to get ready */
export const linesOf = (way) => Object.keys(BEATS).filter((k) => k.startsWith(`end.${way}`) && k !== 'end.g4v').concat(`after.${way}`);

/** Who sits at the near end of the long table, from the camera on, both sides by turns: four peoples, old and young */
export const GUESTS = ['baker', 'seidin-flowerwife', 'fjell-herder', 'ash-potter', 'weaver', 'fjell-boy-2', 'seidin-calligrapher', 'smith', 'ash-storyteller', 'boy-2', 'fjell-shepherdess', 'fisher', 'seidin-gardener', 'ash-quarryman'];

/** Everybody of an ending, who is seen in more pictures first: so many of them are made with a full face. @returns {string[]} */
export function castOf(way, beats = BEATS) {
  const n = new Map();
  for (const k of linesOf(way)) (beats[k].cast ?? []).forEach((c, i) => n.set(c.who, (n.get(c.who) ?? 0) + 1 / (1 + i)));
  const list = [...n].sort((a, b) => b[1] - a[1]).map(([who]) => who);
  return way === 'b' ? list : [...list, ...GUESTS.filter((who) => !n.has(who))];
}

const mix = (a, b, k) => a + (b - a) * k, soft = (k) => k * k * (3 - 2 * k);
/** Where the camera is after t seconds: from key to key without a stop, then it only breathes. still: one quiet picture. @returns {number[]} x y z, look x y z, field of view */
export function cameraAt(beat, t, still = false) {
  const c = beat.cam, last = c[c.length - 1];
  if (still) return (c.length > 2 ? last : c[0].map((v, i) => mix(v, last[i], 0.5))).slice(1);
  if (t >= last[0]) { const q = last.slice(1), s = t - last[0]; q[0] += 0.03 * Math.sin(s * 0.21); q[1] += 0.02 * Math.sin(s * 0.17); return q; }
  // One movement over all keys: speeds up at the beginning, comes to rest at the end
  const T = last[0] * ease(t / last[0]); let i = 0; while (i < c.length - 2 && T > c[i + 1][0]) i++;
  const a = c[i], b = c[i + 1], k = (T - a[0]) / (b[0] - a[0]), q = c.length > 2 ? soft(k) : k;
  return a.slice(1).map((v, j) => mix(v, b[j + 1], q));
}
/** Slow out of the first picture and slowly into the last one */
const ease = (k) => (k < 0.5 ? 2 * k * k * 0.6 + 0.4 * k : 1 - (2 * (1 - k) * (1 - k) * 0.6 + 0.4 * (1 - k)));

/** The bars above and below cover a part of the picture: a little more of it for that */
export const PLATE = 1.1;
/** Field of view (degrees, from top to bottom) so that `wide` of what a screen of 16:10 shows stays in the picture on a narrow one. */
export function lensFor(fov, aspect, wide = 0.6) {
  const k = Math.max(1, (wide * 1.6) / aspect); return Math.min(74, (Math.atan(Math.tan((fov * deg) / 2) * k * PLATE) * 2) / deg);
}

/** People at the long table: every seat but the ones that are kept. most: how many the machine can bear; then the far end thins out. @returns {{ z: number, side: number, n: number }[]} */
export function seatsOf(most, kept = []) {
  const { from, long, gap } = TABLE, out = [], rows = Math.floor((long - 2) / gap);
  for (let i = 0; i < rows; i++) for (const side of [-1, 1]) { const z = from - 1.1 - i * gap; if (kept.some((k) => k.side === side && Math.abs(k.z - z) < gap * 0.75)) continue; out.push({ z, side, n: i * 2 + (side > 0 ? 1 : 0) }); }
  if (out.length <= most) return out;
  // All near ones stay, further back every second, third …
  const near = Math.floor(most * 0.6), rest = out.length - near, take = most - near;
  return out.filter((_, i) => i < near || Math.floor(((i - near) * take) / rest) !== Math.floor(((i - near - 1) * take) / rest));
}

/** The kneeling peoples form a flower of rings on both sides of the way: a pattern only from above. @returns {{ x: number, z: number, yaw: number, ring: number }[]} */
export function kneeling(most) {
  const out = [], { landing } = STAIRS;
  for (const side of [-1, 1]) {
    const cx = side * 18.5, cz = landing / 2;
    for (let ring = 0; ring < 6; ring++) {
      const r = 2.2 + ring * 2.35, n = Math.max(1, Math.round((2 * Math.PI * r) / 1.75));
      for (let i = 0; i < n; i++) { const a = ((i + (ring % 2) / 2) / n) * 2 * Math.PI, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (Math.abs(x) > STAIRS.half + 1.2 && Math.abs(x) < 34 && z > 1.5 && z < landing - 1.5) out.push({ x, z, yaw: Math.atan2(-x, -z - 6), ring }); }
    }
  }
  const step = Math.max(1, out.length / most);
  return out.filter((_, i) => Math.floor(i / step) !== Math.floor((i - 1) / step) || step === 1);
}

/** How high the land stands towards the light, as a slope. @param {(x: number, z: number) => number} height @param {{ dx: number, dz: number }} sun */
export function horizonOf(height, x, z, { dx, dz }) {
  const y = height(x, z) + 0.5; let m = 0;
  for (let r = 6; r < 300; r += 6) { const X = x + dx * r, Z = z + dz * r; if (X < 0 || Z < 0 || X > 512 || Z > 512) break; m = Math.max(m, (height(X, Z) - y) / r); }
  return m;
}

/**
 * A free level place for a set near the wanted one: the market place may be full of what the player has built.
 * @param {{ height(x: number, z: number): number, things: { x: number, z: number, r: number, heavy: boolean }[] }} land metres; heavy: a building, which must not be in the way
 * @param {{ x: number, z: number, wide: number, deep: number, yaws: number[] }} want middle, size, directions to try
 */
export function findPlace(land, { x: X, z: Z, wide, deep, yaws, sun }) {
  let best = null;
  for (let ring = 0; ring <= 12; ring++) for (let i = 0; i < Math.max(1, ring * 6); i++) {
    const a = (i / Math.max(1, ring * 6)) * 2 * Math.PI, x = X + Math.sin(a) * ring * 6, z = Z + Math.cos(a) * ring * 6;
    for (const yaw of yaws) {
      const s = Math.sin(yaw), c = Math.cos(yaw), at = (u, v) => [x + u * c + v * s, z - u * s + v * c]; let lo = Infinity, hi = -Infinity, cost = ring * 0.7;
      for (let u = -1; u <= 1; u += 0.5) for (let v = -1; v <= 1; v += 0.2) { const y = land.height(...at((u * wide) / 2, (v * deep) / 2)); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      if (lo < 1.5) continue;
      cost += (hi - lo) * 5;
      for (const t of land.things) { const dx = t.x - x, dz = t.z - z, u = Math.abs(dx * c - dz * s), v = Math.abs(dx * s + dz * c); if (u < wide / 2 + t.r && v < deep / 2 + t.r) cost += t.heavy ? 40 : 0.3; }
      // The evening sun must come over the mountains to every part of the table
      if (sun && (!best || cost < best.cost)) for (const v of [0.45, 0.25, 0, -0.25]) cost += Math.max(0, horizonOf(land.height, ...at(0, v * deep), sun) - sun.up) * 60;
      if (!best || cost < best.cost) best = { x, z, yaw, y: (lo + hi) / 2, cost };
    }
  }
  return best ?? { x: X, z: Z, yaw: yaws[0], y: land.height(X, Z), cost: Infinity };
}
