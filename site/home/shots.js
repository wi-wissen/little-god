// What scripts/site/home.mjs takes out of the running game for the home page (options: take() in site/studio/film.js). Places in metres from the middle of the town.
import { VIEW } from './view.js';

const LYING = { size: [1920, 1080], widths: [960, 1920], quality: 52 }, UPRIGHT = { size: [1080, 1920], widths: [540, 1080], quality: 50 };
const FILM = { film: 165, fps: 24, melt: 14, crf: 27 };
const VILLAGE = { land: 'village', good: 1, ticks: 300 };
const lion = (grow, at, turn = 0, act = 'idle', time = 1, more = {}) => ({ kind: 'lion', grow, at, turn, act, time, ...more });

/** The stage of the creature: seen by the camera of view.js, once for each soul of the god; the live lion stands in front of it */
const STAGE = { land: 'village', good: 1, ticks: 300, rel: [-34, 28], level: 1, day: VIEW.day, fov: VIEW.fov, from: VIEW.from, to: VIEW.to }, STAGE_TALL = { fov: VIEW.upright.fov, to: VIEW.upright.to };
/** The street of the first view: the page begins and ends in it, once with everybody there and once with nobody left who believes. No tower stands in it, the sky belongs to the words */
const STREET = { land: 'city', good: 0.8, ticks: 202, without: ['highrise'] }, AHEAD = { fov: 40, from: [33.4, 2.6, 34.6], to: [3.4, 9.6, 26.6] }, DOWN = { fov: 60, from: [33.4, 2.6, 34.6], to: [7, 14.4, 19.4] };
/** First view: evening in the street, the hand of the god strokes a lion taller than the roofs, a child says hello */
const HELLO = { ...STREET, good: 1, day: 0.76, beasts: [lion(1, [14, 0, 20], 0.95, 'idle', 2, { petted: true, look: [28, 1.2, 33] })], folk: [{ id: 'mira-9', at: [5.9, 0, 29.4], turn: 1.4, act: 'wave', look: [14, 10, 20], time: 1.2 }], hand: { at: [15.4, 12.4, 19], turn: [0.6, -1, 0.3], scale: 1.5, pose: 'stroke' } };
/** A farmer in the hand of the god, the village far below */
const LIFT = { ...VILLAGE, day: 0.6, hand: { at: [-10.5, 12.5, 27], pose: 'grab', scale: 1, turn: [0.1, -0.4, 0], behind: true }, folk: [{ id: 'porter', at: [-10.45, 10.35, 27.5], turn: -0.45, act: 'held', look: [-14, 12, 37], time: 1.3 }] };
const CITY = { land: 'city', good: 1, ticks: 200 };
/** The moment before: the stone hangs over the square */
const FALL = { land: 'village', good: 0.7, ticks: 301, day: 0.79, effect: { key: 'meteor', at: [8, -4], ticks: 9 } };
const WAKE = { land: 'city', good: 0.8, ticks: 201, without: ['highrise'], day: 0.86, effect: { key: 'volcano', at: [14, -6], ticks: 110 } };
export const SHOTS = [
  { ...HELLO, ...LYING, name: 'hero', ...AHEAD, ...FILM, size: [1600, 900], widths: [800, 1600] },
  { ...HELLO, ...UPRIGHT, name: 'hero-tall', ...DOWN, ...FILM, size: [720, 1280], widths: [480, 720], crf: 29 },
  { ...LIFT, ...LYING, name: 'do-lift', fov: 36, from: [-15.6, 9.6, 39.5], to: [-13.6, 12.7, 27] },
  { ...LIFT, ...UPRIGHT, name: 'do-lift-tall', fov: 54, from: [-15.6, 9.6, 39.5], to: [-10.7, 13, 27] },
  { ...CITY, ...LYING, name: 'do-city', day: 0.34, fov: 42, from: [-74, 22, 78], to: [-14, 24, 6] },
  { ...CITY, ...UPRIGHT, name: 'do-city-tall', day: 0.34, fov: 58, from: [-70, 24, 82], to: [-6, 24, 6] },
  { ...CITY, ...LYING, name: 'do-sun', day: 0.74, fov: 44, from: [60, 26, -70], to: [-6, 24, 10] },
  { ...CITY, ...UPRIGHT, name: 'do-sun-tall', day: 0.74, fov: 58, from: [60, 26, -70], to: [2, 26, 10] },
  { ...VILLAGE, ...LYING, name: 'do-rain', good: 0.9, day: 0.3, fov: 44, from: [-30, 3.4, 56], to: [-4, 14, 10], effect: { key: 'water', at: [4, 30] } },
  { ...VILLAGE, ...UPRIGHT, name: 'do-rain-tall', good: 0.9, day: 0.3, fov: 60, from: [-30, 3.4, 56], to: [4, 12, 26], effect: { key: 'water', at: [4, 30] } },
  { ...FALL, ...LYING, name: 'do-meteor', fov: 48, from: [-9, 2.4, 26], to: [1, 12, -4] },
  { ...FALL, ...UPRIGHT, name: 'do-meteor-tall', ticks: 303, fov: 62, from: [-9, 2.4, 26], to: [5, 11, -4] },
  { ...WAKE, ...LYING, name: 'do-wonder', fov: 44, from: [58, 8, 30], to: [7.9, 10, 7.3] },
  { ...WAKE, ...UPRIGHT, name: 'do-wonder-tall', fov: 58, from: [58, 8, 30], to: [13, 16, -5] },
  ...['', '-tall'].flatMap((t) => [['night', { lamps: 0 }], ['night-lit', { lamps: 1.6 }], ['dawn', { day: 0.03, after: 0 }]].map(([n, o]) => ({ ...STREET, ...(t ? UPRIGHT : LYING), ...(t ? DOWN : AHEAD), day: 0.845, after: 150, ...o, name: n + t }))),
  ...['', '-tall'].flatMap((t) => [['1', 1], ['half', 0.5], ['0', 0]].map(([n, good]) => ({ ...STAGE, ...(t ? STAGE_TALL : {}), name: `soul-${n}${t}`, soul: good, size: t ? VIEW.upright.size : VIEW.size, widths: t ? [720, 1440] : [1280, 2560], quality: 48 }))),
];
