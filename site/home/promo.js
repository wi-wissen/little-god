// The pictures of the home page: near, crowded, in the middle of something happening. Options: take() in site/studio/film.js, places in metres from the middle of the town.
const WIDE = { size: [3840, 2160], widths: [960, 1920, 3840], quality: 52 };
const beast = (kind, grow, at, turn = 0, act = 'idle', time = 1, more = {}) => ({ kind, grow, at, turn, act, time, ...more });
const folk = (list, look) => list.map(([id, x, z, turn, act, time]) => ({ id, at: [x, 0, z], turn, act, time, look }));
const five = (grow, good, far, act) => ['lion', 'wolf', 'cow', 'tiger', 'ape'].map((k, i) => beast(k, grow, [(i - 2) * far, 0, grow ? -Math.abs(i - 2) * 1.5 : 0], -(i - 2) * 0.12, act ? ['pose', 'idle', 'idle', 'idle', 'pose'][i] : 'idle', 1.6, { look: [0, 2, 40], good }));
const STREET = { land: 'city', good: 1, ticks: 202, without: ['highrise'] }, VILLAGE = { land: 'village', good: 1, ticks: 300 }, MEADOW = { ...VILLAGE, rel: [-33, 25], level: 1, day: 0.2 }, AT = [3.4, 0, 14.5];

export const PROMO = [
  { ...WIDE, ...STREET, name: 'p-hero', day: 0.765, fov: 37, from: [31, 1.7, 33], to: [9.8, 7.9, 23], beasts: [beast('lion', 1, [14, 0, 20], 0.95, 'idle', 2, { petted: true, look: [28, 1.2, 33] })], hand: { at: [15.4, 12.4, 19], turn: [0.6, -1, 0.3], scale: 1.5, pose: 'stroke' },
    folk: folk([['mira-9', 22.4, 28.8, -2.3, 'wave', 1.2], ['girl', 20.9, 29.6, -2.5, 'cheer', 2], ['weaver', 23.6, 27.2, -2.0, 'clap', 1], ['fisher', 19.6, 27.4, -2.2, 'cheer', 1]], [14, 10, 20]) },
  { ...WIDE, ...VILLAGE, name: 'p-lift', day: 0.27, fov: 18, from: [-16.2, 14.6, 35.4], to: [-11.3, 11.6, 26.9], hand: { at: [-10.5, 12.5, 27], pose: 'grab', scale: 1, turn: [0.1, -0.4, 0], behind: true }, folk: [{ id: 'porter', at: [-10.45, 10.35, 27.5], turn: -0.45, act: 'held', look: [-14, 12, 37], time: 1.3 }] },
  { ...WIDE, land: 'village', good: 0.3, ticks: 301, name: 'p-meteor', day: 0.8, fov: 44, from: [-6, 1.8, 24], to: [2, 9.4, -4], effect: { key: 'meteor', at: [6, 4], ticks: 10 }, folk: folk([['fisher', 1.6, 15, -0.5, 'flee', 0.6], ['girl', -2.4, 18.4, -0.3, 'flee', 1.1], ['weaver', -0.2, 16.6, -0.4, 'flee', 0.3]], [-8, 2, 30]) },
  { ...WIDE, land: 'city', good: 0.8, ticks: 203, without: ['highrise'], name: 'p-volcano', day: 0.86, fov: 34, from: [56, 8, 29], to: [9.5, 6.8, 1.5], effect: { key: 'volcano', at: [14, -6], ticks: 110 } },
  { ...WIDE, land: 'city', good: 1, ticks: 200, name: 'p-city', day: 0.73, fov: 34, from: [62, 20, -58], to: [0, 9, 4] },
  { ...WIDE, ...MEADOW, name: 'p-five', fov: 38, from: [0, 1.5, 34], to: [0, 3.6, 0], beasts: five(1, 1, 6.6, true) },
  { ...WIDE, ...MEADOW, name: 'p-cubs', fov: 44, from: [0, 1.5, 9.4], to: [0, 0.2, 0], beasts: five(0, 1, 1.9) },
  { ...WIDE, ...MEADOW, name: 'p-spoiled', soul: 0, fov: 38, from: [0, 1.5, 34], to: [0, 3.6, 0], beasts: five(1, 0, 6.6) },
  // each of the five at what it does best, always right of the middle
  { ...WIDE, ...VILLAGE, name: 'p-lion', day: 0.27, fov: 31, from: [-7, 1.6, 33], to: [0.2, 4.7, 13], beasts: [beast('lion', 0.75, AT, -0.35, 'happy', 0.8, { look: [-7, 1.6, 33] })], folk: folk([['fisher', 0.2, 20, 2.6, 'cheer', 1], ['girl', 1.4, 21.5, 2.8, 'cheer', 2], ['boy', -1.2, 21, 2.3, 'dance', 0.5], ['weaver', 7.4, 19, -2.6, 'clap', 1]], [4, 6, 14]) },
  { ...WIDE, land: 'highfjell', good: 1, ticks: 120, name: 'p-wolf', at: [256, 256], level: 1, day: 0.97, stars: 0.6, fov: 38, from: [2, 1.6, 17], to: [-5.8, 4.6, 0], beasts: [beast('wolf', 0.75, [-3, 0, 0], 0.3, 'roar', 1.7, { look: [6, 40, 20] })] },
  { ...WIDE, ...VILLAGE, ticks: 320, name: 'p-cow', at: [242, 332], day: 0.4, fov: 39, from: [-9, 2.2, 17], to: [-2.9, 4, 0], effect: { key: 'water', at: [3, -5] }, beasts: [beast('cow', 0.6, [0.5, 0, 0], -0.4, 'happy', 0.8, { look: [-9, 4, 17] })] },
  { ...WIDE, land: 'blossom', good: 1, ticks: 120, name: 'p-tiger', at: [226, 270], level: 1, day: 0.2, fov: 26, from: [0, 1.7, 24], to: [0.7, 3.1, 0], beasts: [beast('tiger', 0.55, [3.5, 0, 0], -0.7, 'curious', 1.6, { look: [-5, 0.5, 6] })] },
  { ...WIDE, ...VILLAGE, name: 'p-ape', day: 0.72, fov: 31, from: [-6, 1.6, 34], to: [0.4, 4.6, 13], beasts: [beast('ape', 0.7, AT, -0.2, 'dance', 2.2, { look: [-6, 4, 34] })], folk: folk([['landlady', -0.4, 20, -0.4, 'dance', 1], ['girl', -2.2, 21.5, 0.4, 'dance', 2], ['boy', 1.4, 22, 0.1, 'dance', 0.5], ['porter', 7.8, 20, -0.6, 'dance', 1.4]], [-4, 2, 34]) },
  // how to play
  { ...WIDE, ...VILLAGE, name: 'p-give', day: 0.62, fov: 22, from: [-3, 2.1, 40], to: [2.85, 3.6, 29.7], hand: { at: [5, 4.4, 30], pose: 'grab', scale: 0.9, turn: [0.55, -1.15, 0], light: 3.2 }, folk: [{ id: 'porter', at: [3.9, 2.1, 30.5], turn: -0.6, act: 'held', look: [-3, 2, 41], time: 1.3 }] },
  { ...WIDE, ...VILLAGE, name: 'p-eat', day: 0.8, fov: 32, from: [-15, 1.5, 21], to: [-11.4, 1.8, 11.9], folk: [{ id: 'fisher', at: [-10, 0, 14], turn: -1, act: 'eat' }, { id: 'landlady', at: [-8.4, 0, 15.6], turn: -1.6, act: 'laugh' }, { id: 'weaver', at: [-11.4, 0, 12.6], turn: 0.3, act: 'eat' }, { id: 'mira-9', at: [-12.6, 0, 15.5], turn: 0.9, act: 'dance' }, { id: 'boy', at: [-11.2, 0, 17], turn: 2.2, act: 'dance' }] },
  { ...WIDE, ...VILLAGE, name: 'p-pray', at: [284, 270], day: 0.82, stars: 0, fov: 34, from: [-16, 2, 16], to: [0.8, 4.4, -3] },
  // how a creature learns: from the hand, and by watching. The can is much too big for it
  { ...WIDE, ...VILLAGE, rel: [-33, 25], level: 1, day: 0.16, name: 'p-learn', fov: 32, from: [1.6, 1.3, 7.5], to: [-1.5, 2, 0], beasts: [beast('tiger', 0.08, [0, 0, 0], 0.25, 'idle', 2, { petted: true })], hand: { at: [0.5, 3.35, -0.2], pose: 'stroke', scale: 0.62, turn: [0.75, -1.1, 0.1], light: 3 } },
  { ...WIDE, ...VILLAGE, ticks: 301, name: 'p-work', noAnimals: true, day: 0.24, fov: 34, from: [-0.4, 1.9, 48], to: [-2.2, 3.1, 34], effect: { key: 'water.pour', at: [-7.4, 33] }, hand: { at: [-6.9, 5.9, 33], pose: 'pour', scale: 0.85, turn: [0.2, 1.2, 0], light: 3 }, can: { size: 0.44, off: [0.3, 0.5, -0.02], turn: 2.75, tip: 0.08 },
    beasts: [beast('lion', 0.1, [2, 0, 38.6], -0.7, 'carry', 0.4, { look: [-5, 4, 40] })] },
];
