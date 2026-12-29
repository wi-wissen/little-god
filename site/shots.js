// What scripts/site/home.mjs takes out of the running game for the pages below the home page (options: take() in site/studio/film.js). Places in metres from the middle of the town, on the voyage from the middle of the island.
// Every camera leaves a calm part of sky, sea or snow for the words of the page: no shade behind words is needed.

const LYING = { size: [1920, 1080], widths: [960, 1920], quality: 50 }, UPRIGHT = { size: [1080, 1920], widths: [540, 1080], quality: 48 }, BOTH = { '': LYING, '-tall': UPRIGHT };
/** The same scene for lying and for upright windows: `tall` changes what the upright one needs */
const both = ({ tall = {}, ...s }) => Object.entries(BOTH).map(([form, frame]) => ({ ...frame, ...s, ...(form ? tall : {}), name: s.name + form }));
const VILLAGE = { land: 'village', good: 1, ticks: 300 }, KINDS = ['lion', 'wolf', 'cow', 'tiger', 'ape'];

/** Five cubs in a meadow. In the first film they grow while the camera steps back, in the second one they take after their god */
const MEADOW = { ...VILLAGE, rel: [-33, 25], level: 1, day: 0.16 };
const LINE = [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0]], HEAP = [[-1.18, -0.35], [-0.58, 0.5], [0, -0.35], [0.56, 0.5], [1.2, -0.5]];
const five = (places, small, large, grow = 0, growTo) => KINDS.map((kind, i) => { const [x, z] = places[i], at = (k) => [x * k, 0, z * k], from = at(grow ? large : small); return { kind, grow, at: from, turn: -x * 0.1, look: [x * 0.4, 1.2, 60], ...(growTo === undefined ? {} : { growTo, atEnd: at(large) }) }; });
const NEAR = { fov: 36, from: [0, 1.1, 10], to: [0, 2.1, 0] }, FAR = { fov: 50, from: [0, 1.3, 30], to: [0, 8.6, 0] }, NEAR_TALL = { fov: 54, from: [0, 1.2, 14.4], to: [0, 4, 0] }, FAR_TALL = { fov: 60, from: [0, 1.4, 48], to: [0, 15, 0] };
const lead = (a, b) => ({ fov: a.fov, fovEnd: b.fov, from: a.from, fromEnd: b.from, to: a.to, toEnd: b.to }), FILM = { fps: 24, size: [1600, 900], crf: 27 }, FILM_TALL = { ...FILM, size: [720, 1280], crf: 28 };
const CUBS = five(LINE, 1.9, 7), CUBS_TALL = five(HEAP, 2.1, 7.4), BIG = five(LINE, 1.9, 7, 1), BIG_TALL = five(HEAP, 2.1, 7.4, 1);
const CREATURES = [
  ...both({ ...MEADOW, ...NEAR, name: 'cubs', beasts: CUBS, tall: { ...NEAR_TALL, beasts: CUBS_TALL } }),
  { ...MEADOW, ...FILM, ...lead(NEAR, FAR), name: 'grow', arc: 4, film: 84, beasts: five(LINE, 1.9, 7, 0, 1) }, { ...MEADOW, ...FILM_TALL, ...lead(NEAR_TALL, FAR_TALL), name: 'grow-tall', arc: 4, film: 84, beasts: five(HEAP, 2.1, 7.4, 0, 1) },
  ...both({ ...MEADOW, ...FAR, name: 'giants', beasts: BIG, tall: { ...FAR_TALL, beasts: BIG_TALL } }),
  { ...MEADOW, ...FILM, ...FAR, name: 'turn', film: 84, goodTo: 0, beasts: BIG }, { ...MEADOW, ...FILM_TALL, ...FAR_TALL, name: 'turn-tall', film: 84, goodTo: 0, beasts: BIG_TALL },
  ...both({ ...MEADOW, ...FAR, name: 'spoiled', soul: 0, beasts: BIG, tall: { ...FAR_TALL, beasts: BIG_TALL } }),
];

/** Each creature at what it does best, on the square, in the snow, in the wheat. People: [who, x, z, turn, act, seconds] */
const crowd = (list, look) => list.map(([id, x, z, turn, act, time]) => ({ id, at: [x, 0, z], turn, act, time, look }));
const SQUARE = { ...VILLAGE, fov: 40 }, UP = [4, 6, 14], AT = [3.4, 0, 14.5];
const POSES = [
  ...both({ ...SQUARE, name: 'pose-lion', day: 0.27, from: [-7, 1.6, 33], to: [-1.5, 6.4, 12], beasts: [{ kind: 'lion', grow: 0.75, at: AT, turn: -0.35, act: 'pose', time: 2, look: [-8, 6, 34] }], folk: crowd([['fisher', -2.4, 20, 2.6, 'cheer', 1], ['girl', -0.8, 21.5, 2.8, 'cheer', 2], ['boy', -4.4, 21, 2.3, 'dance', 0.5], ['weaver', 7.4, 19, -2.6, 'clap', 1]], UP),
    tall: { fov: 52, from: [-1.5, 1.5, 33], to: [2.8, 7.4, 14.5], folk: crowd([['fisher', 0.2, 20, 2.8, 'cheer', 1], ['girl', 1.6, 22, 3, 'cheer', 2], ['weaver', 5.2, 20, -2.6, 'clap', 1]], UP) } }),
  ...both({ land: 'highfjell', good: 1, ticks: 120, name: 'pose-wolf', at: [256, 256], level: 1, day: 0.97, stars: 0.4, fov: 40, from: [2, 1.6, 17], to: [3, 5, 0], beasts: [{ kind: 'wolf', grow: 0.75, at: [-3, 0, 0], turn: 0.5, act: 'roar', time: 1.7, look: [6, 40, 20] }], tall: { fov: 52, from: [0, 1.6, 17.5], to: [-2.6, 6.6, 0] } }),
  { ...LYING, size: [1600, 1100], widths: [800, 1600], ...VILLAGE, ticks: 320, name: 'pose-cow', at: [242, 332], day: 0.4, fov: 36, from: [-9, 2.2, 17], to: [0, 3.9, 0], effect: { key: 'water', at: [3, -5] }, beasts: [{ kind: 'cow', grow: 0.6, at: [0.5, 0, 0], turn: -0.4, act: 'happy', time: 0.8, look: [-9, 4, 17] }] },
  ...both({ land: 'blossom', good: 1, ticks: 120, size: [1920, 820], name: 'pose-tiger', at: [226, 270], level: 1, day: 0.2, fov: 25, from: [0, 1.7, 24], to: [-0.4, 3.3, 0], beasts: [{ kind: 'tiger', grow: 0.55, at: [3.5, 0, 0], turn: -0.7, act: 'curious', time: 1.6, look: [-5, 0.5, 6] }], tall: { size: [1080, 1080], fov: 24, to: [2.2, 3.2, 0] } }),
  ...both({ ...SQUARE, name: 'pose-ape', day: 0.72, from: [-6, 1.6, 34], to: [-1, 6, 12], beasts: [{ kind: 'ape', grow: 0.7, at: AT, turn: -0.2, act: 'dance', time: 2.2, look: [-6, 4, 34] }], folk: crowd([['landlady', -1.6, 20, -0.4, 'dance', 1], ['girl', -4, 21.5, 0.4, 'dance', 2], ['boy', 0.4, 22, 0.1, 'dance', 0.5], ['porter', 7.8, 20, -0.6, 'dance', 1.4]], [-4, 2, 34]),
    tall: { fov: 52, from: [-1, 1.5, 34], to: [3, 7.4, 14.5], folk: crowd([['landlady', 0, 21, -0.2, 'dance', 1], ['girl', 1.9, 23, 0.1, 'dance', 2], ['porter', 6, 20.5, -0.4, 'dance', 1.4]], [0, 2, 34]) } }),
  { ...UPRIGHT, size: [1200, 1350], widths: [600, 1200], ...MEADOW, name: 'learn', fov: 34, from: [1.6, 1.3, 7.5], to: [0, 2.2, 0], beasts: [{ kind: 'tiger', grow: 0.08, at: [0, 0, 0], turn: 0.25, petted: true, time: 2 }], hand: { at: [0.5, 3.35, -0.2], pose: 'stroke', scale: 0.62, turn: [0.75, -1.1, 0.1], light: 3 } },
];

/** The voyage: every land from the sea, always from the same height and with the same lens, so that all have one horizon; the day goes by meanwhile */
const SEA = { good: 1, ticks: 120, at: [256, 256], fov: 30, to: [0, 14, 0] };
const VOYAGE = [['beach', 0.12, 0, 305], ['cove', 0.2, 0, 322], ['fjell', 0.3, 0, 330], ['highfjell', 0.4, 0, 330], ['blossom', 0.55, 0, 322], ['lake', 0.68, 0, 322], ['black', 0.8, -322, 0, { calm: true }], ['lindra', 0.05, 0, 322, { fov: 34, to: [0, 22, 0] }]]
  .flatMap(([land, day, x, z, more]) => both({ ...SEA, land, day, name: `sail-${land}`, from: [x, 8, z], tall: { fov: 38 }, ...more }));

/** What a hand is for */
const DEEDS = [
  ...both({ ...VILLAGE, name: 'how-lift', day: 0.2, fov: 34, from: [-15.6, 9.2, 41], to: [-13.4, 11.4, 27], hand: { at: [-9.4, 12.6, 27], pose: 'grab', scale: 1.2, turn: [0.55, -1.15, 0], light: 3.2 }, folk: [{ id: 'fisher', at: [-10.7, 10.3, 27.4], turn: -0.45, act: 'held', look: [-14, 12, 37], time: 1.3 }], tall: { size: [1080, 1350], fov: 38, from: [-13, 9.2, 40], to: [-10.6, 11.2, 27] } }),
  { ...LYING, size: [1600, 1200], widths: [800, 1600], ...VILLAGE, name: 'how-give', day: 0.62, fov: 34, from: [-3, 2.1, 40], to: [3.6, 2.9, 30], hand: { at: [5, 4.4, 30], pose: 'grab', scale: 0.9, turn: [0.55, -1.15, 0], light: 3.2 }, folk: [{ id: 'porter', at: [3.9, 2.1, 30.5], turn: -0.6, act: 'held', look: [-3, 2, 41], time: 1.3 }] },
  { ...LYING, size: [1540, 1400], widths: [770, 1540], ...VILLAGE, name: 'how-eat', day: 0.8, fov: 34, from: [-15, 1.5, 21], to: [-9.8, 1.9, 13], folk: [{ id: 'fisher', at: [-10, 0, 14], turn: -1, act: 'eat' }, { id: 'landlady', at: [-8.4, 0, 15.6], turn: -1.6, act: 'laugh' }, { id: 'weaver', at: [-11.4, 0, 12.6], turn: 0.3, act: 'eat' }, { id: 'mira-9', at: [-12.6, 0, 15.5], turn: 0.9, act: 'dance' }, { id: 'boy', at: [-11.2, 0, 17], turn: 2.2, act: 'dance' }] },
  ...both({ ...VILLAGE, name: 'how-pray', at: [284, 270], day: 0.82, stars: 0, fov: 36, from: [-16, 2, 16], to: [3.4, 6, 0], tall: { size: [1080, 1350], fov: 40, to: [6, 5, 0] } }),
];
/** One sky over one field for all signs, only the miracle changes; each has its own page, because what falls from the sky stays there. Below there is room for the buttons */
const SKY = { ...VILLAGE, fov: 38, from: [-15, 5, 54], to: [3, 6, 26] }, SKY_TALL = { fov: 56, from: [-12, 5, 56], to: [1, 4, 24] };
const MIRACLES = { none: {}, water: { effect: { key: 'water', at: [2, 24] } }, heal: { effect: { key: 'heal.pour', at: [1, 27], ticks: 12 } }, shield: { effect: { key: 'shield', at: [2, 22] } }, fire: { effect: { key: 'fire', at: [1, 25], ticks: 25 } }, lightning: { strikes: [[-3, 24], [5, 27], [11, 16]] }, meteor: { effect: { key: 'meteor', at: [1, 28], ticks: 10 } } };
const SIGNS = Object.entries(MIRACLES).flatMap(([k, more], i) => both({ ...SKY, ...more, ticks: 330 + i, name: `sign-${k}`, tall: SKY_TALL }));

/** Four gods over one village, each hand from its own side; and the open sea for whoever got lost */
const FOUR = (own, hromm, ioshi, tezca) => [['own', own, [0.35, 1.25, 0], 'open'], ['hromm', hromm, [0.35, -1.25, 0], 'point'], ['ioshi', ioshi, [0.3, 1.1, 0], 'cast'], ['tezca', tezca, [0.35, -1.1, 0], 'grab']].map(([god, [scale, ...at], turn, pose]) => ({ god, at, turn, scale, pose }));
const ARTICLE = { size: [1920, 1080], widths: [480, 1000, 1900], quality: 52 };
const OTHERS = [
  ...both({ ...VILLAGE, name: 'hands', day: 0.24, fov: 50, from: [0, 9, 46], to: [0, 20.5, 0], hands: FOUR([3.2, -18.5, 10, 17], [3.1, 19.5, 9.5, 14], [3.6, -25, 16, -12], [3.6, 30, 18, -12]), tall: { fov: 62, to: [0, 20, 0], hands: FOUR([2.2, -6.4, 5.5, 16], [2.2, 6.6, 7, 12], [3, -10.5, 13.5, -10], [3, 11, 13, -10]) } }),
  ...both({ land: 'beach', good: 1, ticks: 120, name: 'lost', day: 0.62, at: [256, 256], fov: 34, from: [0, 3, 620], to: [0, 14, 820], hand: { at: [-6, 2.7, 640], pose: 'open', scale: 1.5, turn: [0.6, 1.2, 0] }, tall: { fov: 50, hand: { at: [-1.6, 2.4, 640], pose: 'open', scale: 1.5, turn: [0.6, 1.2, 0] } } }),
  // Heads of two articles. One square full of people, the creature in their middle, and everybody looks up to the hand; calm sky at the right
  { ...ARTICLE, ...VILLAGE, name: 'top-fatadeum', day: 0.27, fov: 40, from: [-5, 2.3, 34], to: [2.4, 5.4, 12], hand: { at: [-6.6, 7.1, 19], pose: 'open', scale: 0.95, turn: [0.55, 1.15, 0], light: 3 }, beasts: [{ kind: 'lion', grow: 0.42, at: [0.6, 0, 17], turn: -0.45, act: 'curious', time: 1.6, look: [-6.4, 6.6, 20.5] }],
    folk: crowd([['fisher', -5.6, 21.5, 0.2, 'wave', 1], ['girl', -2.6, 21.6, -0.8, 'cheer', 2], ['landlady', -7.4, 19, 1.2, 'clap', 1.2], ['weaver', 3.6, 20.6, -1.0, 'cheer', 1.4], ['porter', 5.8, 19.4, -1.1, 'wave', 0.6], ['mira-9', 1.9, 22.2, -0.9, 'clap', 1.8], ['fisher', 7.8, 21.8, -1.1, 'cheer', 2.4], ['landlady', 9.4, 18.2, -1.2, 'wave', 1.7], ['girl', 6.6, 22.4, -1, 'wave', 0.4], ['porter', -4.4, 16.4, 0.6, 'cheer', 1.1], ['weaver', -2.4, 14.6, 0, 'clap', 0.3], ['boy', 4.4, 21.9, -1.1, 'cheer', 1.9]], [-6.4, 6.4, 19.5]) },
  { ...ARTICLE, ...MEADOW, name: 'top-psychology', fov: 30, from: [1.6, 1.2, 7.2], to: [-1.05, 1.7, 0], beasts: [{ kind: 'lion', grow: 0.04, at: [0, 0, 0], turn: 0.3, act: 'curious', time: 1.2, look: [1.5, 1.7, 5] }], hand: { at: [0.62, 2.72, -0.1], pose: 'stroke', scale: 0.5, turn: [0.7, -1.1, 0.1], light: 3 } },
  // … and a cub that has watched the hand water the field, with a can that is much too big for it
  { ...ARTICLE, ...VILLAGE, ticks: 301, name: 'top-raising', noAnimals: true, day: 0.24, fov: 34, from: [-0.4, 1.9, 48], to: [-2.2, 3.3, 34], effect: { key: 'water.pour', at: [-7.4, 33] }, hand: { at: [-6.9, 5.9, 33], pose: 'pour', scale: 0.85, turn: [0.2, 1.2, 0], light: 3 },
    can: { size: 0.44, off: [0.3, 0.5, -0.02], turn: 2.75, tip: 0.08 }, beasts: [{ kind: 'lion', grow: 0.1, at: [2, 0, 38.6], turn: -0.7, act: 'carry', time: 0.4, look: [-5, 4, 40] }] },
];
export const SHOTS = [...CREATURES, ...POSES, ...VOYAGE, ...DEEDS, ...SIGNS, ...OTHERS];
/** Wallpapers for the page Extras, the pictures of the DVD case as well */
const WIDE = { wall: true, size: [3840, 2160] }, HIGH = { wall: true, size: [1440, 3120] }, wall = ({ tall, ...s }) => [{ ...s, ...WIDE, name: `${s.name}-wide` }, { ...s, ...HIGH, ...tall, name: `${s.name}-tall` }];
export const WALLS = [
  ...wall({ name: 'evening', land: 'city', good: 1, ticks: 202, without: ['highrise'], day: 0.72, fov: 40, from: [36.4, 2.6, 36.4], to: [6.9, 7.1, 27.2], beasts: [{ kind: 'lion', grow: 1, at: [14, 0, 20], turn: 0.95, act: 'idle', time: 2, petted: true, look: [28, 1.2, 33] }], folk: [{ id: 'mira-9', at: [25.4, 0, 32.4], turn: -2.1, act: 'wave', look: [14, 10, 20], time: 1.2 }], hand: { at: [15.4, 12.4, 19], turn: [0.6, -1, 0.3], scale: 1.5, pose: 'stroke' }, tall: { fov: 60, to: [12.4, 8.4, 21] } }),
  ...wall({ ...MEADOW, ...FAR, name: 'five', beasts: BIG, tall: { ...FAR_TALL, fov: 70, beasts: BIG_TALL } }),
  ...wall({ ...SEA, name: 'sea', land: 'lindra', day: 0.05, fov: 34, from: [30, 7, 322], to: [-6, 15, 0], tall: { fov: 46, from: [0, 7, 322], to: [-36, 24, 0] } }),
  ...wall({ name: 'wonder', land: 'city', good: 0.8, ticks: 201, without: ['highrise'], day: 0.86, effect: { key: 'volcano', at: [14, -6], ticks: 110 }, fov: 44, from: [62, 14, 40], to: [4, 14, -4], tall: { fov: 60, to: [10, 14, -4] } }),
];
/** Pictures for the special issue on paper: large, kept beside the site in site/extras/paper/, never served */
export const PAPER = [
  // the whole hand with its bracelet, as in the game: the name stands above it
  { name: 'issue-title', paper: true, wall: true, size: [2551, 3579], land: 'city', good: 1, ticks: 202, without: ['highrise'], day: 0.72, fov: 42, from: [36.4, 2.6, 36.4], to: [12.8, 11.2, 21], beasts: [{ kind: 'lion', grow: 1, at: [14, 0, 20], turn: 0.95, act: 'idle', time: 2, petted: true, look: [28, 1.2, 33] }], folk: [], hand: { at: [15.4, 12.4, 19], turn: [0.6, -1, 0.3], scale: 1.5, pose: 'stroke', light: 0.01 } },
];
