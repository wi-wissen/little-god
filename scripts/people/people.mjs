import { enter } from './mira-ages.mjs';
import { SHEET as BAKER } from './baker.mjs';
import { SHEET as ASHQUARRYMAN } from './ash-quarryman.mjs';
import { SHEET as BOY } from './boy.mjs';
import { SHEET as BERO } from './bero.mjs';
import { SHEET as ELDER } from './elder.mjs';
import { SHEET as KNITTER } from './fjell-knitter.mjs';
import { SHEET as FJELL } from './fjell-carpenter.mjs';
import { SHEET as GIRL } from './girl.mjs';
import { SHEET as LANDLADY } from './landlady.mjs';
import { SHEET as POTTER } from './ash-potter.mjs';
import { SHEET as FISHER } from './fisher.mjs';
import { SHEET as PRIESTESS } from './priestess.mjs';
import { SHEET as GARDENER } from './seidin-gardener.mjs';
import { SHEET as ODA } from './oda.mjs';
import { SHEET as PORTER } from './porter.mjs';
import { SHEET as CALLIGRAPHER } from './seidin-calligrapher.mjs';
import { SHEET as STARGAZER } from './ash-stargazer.mjs';
import { SHEET as SMITH } from './smith.mjs';
import { SHEET as WEAVER } from './weaver.mjs';
import { SHEET as MIRA9 } from './mira-9.mjs';
import { SHEET as MIRA13 } from './mira-13.mjs';
import { SHEET as LINDRA_BOW } from './soldier-lindra-bow.mjs';
import { SHEET as MIRA18 } from './mira-18.mjs';
import { SHEET as SHEPHERDESS } from './fjell-shepherdess.mjs';
import { SHEET as LINDRA_SWORD } from './soldier-lindra-sword.mjs';
import { SHEET as FJELL_SWORD } from './soldier-fjell-sword.mjs';
import { SHEET as SEIDIN_BOW } from './soldier-seidin-bow.mjs';
import { SHEET as ASH_SWORD } from './soldier-ash-sword.mjs';
import { SHEET as ASH_BOW } from './soldier-ash-bow.mjs';
import { SHEET as SEIDIN_SWORD } from './soldier-seidin-sword.mjs';
import { SHEET as FJELL_BOW } from './soldier-fjell-bow.mjs';
import { SHEET as MIRA27 } from './mira-27.mjs';
import { SHEET as FLAUM } from './flaum.mjs';
import { SHEET as RUSS } from './russ.mjs';

import { SHEET as FJELL_HERDER } from './fjell-herder.mjs';
import { SHEET as SEIDIN_TEAMASTER } from './seidin-teamaster.mjs';
import { SHEET as LINDRA_SPINNER } from './lindra-spinner.mjs';
import { SHEET as SEIDIN_FLOWERWIFE } from './seidin-flowerwife.mjs';
import { SHEET as ASH_STORYTELLER } from './ash-storyteller.mjs';
import { SHEET as LINDRA_PRIEST } from './lindra-priest.mjs';
import { SHEET as FJELL_PRIEST } from './fjell-priest.mjs';
import { SHEET as SEIDIN_PRIEST } from './seidin-priest.mjs';
import { SHEET as ASH_PRIEST } from './ash-priest.mjs';
import { SHEET as FJELL_PRIESTESS } from './fjell-priestess.mjs';
import { SHEET as SEIDIN_PRIESTESS } from './seidin-priestess.mjs';
import { SHEET as ASH_PRIESTESS } from './ash-priestess.mjs';
import { SHEET as GIRL2 } from './girl-2.mjs';
import { SHEET as BOY2 } from './boy-2.mjs';
import { SHEET as FJELL_GIRL2 } from './fjell-girl-2.mjs';
import { SHEET as FJELL_BOY2 } from './fjell-boy-2.mjs';
import { SHEET as SEIDIN_GIRL2 } from './seidin-girl-2.mjs';
import { SHEET as SEIDIN_BOY2 } from './seidin-boy-2.mjs';
import { SHEET as ASH_GIRL2 } from './ash-girl-2.mjs';
import { SHEET as ASH_BOY2 } from './ash-boy-2.mjs';
import { SHEET as ASH_SHELLWIFE } from './ash-shellwife.mjs';
import { SHEET as FJELL_STEADWIFE } from './fjell-steadwife.mjs';
import { SHEET as SEIDIN_ORCHARDWIFE } from './seidin-orchardwife.mjs';
import { SHEET as ASH_BRAIDER } from './ash-braider.mjs';
import { SHEET as FJELL_SINGER } from './fjell-singer.mjs';
import { SHEET as SEIDIN_SILKWIFE } from './seidin-silkwife.mjs';

// The people as numbers. shapes: names of the CC0 shape files ("both:" = left and right) with their strength.
export const PEOPLE = {
  landlady: { years: 42, height: 1.64, muscle: 0.45, weight: 0.7, sheet: LANDLADY,
    shapes: { 'both:cheek/cheek-volume-incr': 0.4, 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.35, 'both:hands/hand-fingers-diameter-incr': 0.25 },
    look: { painted: 'landlady', skin: 'landlady', base: '#d8987b', tint: '#fff3ea', hair: '#8a4522', iris: ['#5f3218', '#5f7686', 0.485], brow: '#3b2117', lip: '#b4665a' } },
  girl: { years: 7.5, height: 1.2, muscle: 0.4, weight: 0.42, sheet: GIRL,
    shapes: { 'both:cheek/cheek-volume-incr': 0.4, 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2 },
    look: { painted: 'girl', skin: 'girl', base: '#dd9c7e', tint: '#fff3ea', hair: '#b8622a', keepHair: true, hairTone: [0.8, 0.74, 0.56], recess: 0.09, iris: ['#a3671f', '#6f8290', 0.5], brow: '#7a4322', lip: '#c4736a' } },
  boy: { years: 9, height: 1.24, muscle: 0.4, weight: 0.42, sheet: BOY,
    shapes: { 'both:cheek/cheek-volume-incr': 0.3, 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.25 },
    look: { painted: 'boy', skin: 'girl', base: '#dd9c7e', tint: '#fff3ea', hair: '#8a5f38', keepHair: true, coldHair: [0.62, 0.6, 0.66], recess: 0.09, iris: ['#5a4a30', '#6f8290', 0.5], brow: '#4a2f1e', lip: '#c4736a' } },
  fisher: { years: 30, height: 1.645, muscle: 0.5, weight: 0.42, sheet: FISHER,
    shapes: { 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2, 'torso/measure-shoulder-dist-decr': 0.6, 'torso/torso-scale-horiz-decr': 0.4 },
    look: { painted: 'fisher', under: [0.36, 0.17, 0.045], strand: 0.92, keepHair: true, coldHair: [0.50, 0.78, 1.9], tone: [0.96, 1, 1.05], glow: [0.27, 0.19, 0.15], skin: 'landlady', base: '#d58a5c', hair: '#b9732f', recess: 0.05, iris: ['#6a3414', '#5f7f9a', 0.46], brow: '#3a2116', lip: '#b05a42' } },
  'seidin-gardener': { years: 26, height: 1.64, muscle: 0.4, weight: 0.34, sheet: GARDENER,
    shapes: { 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2, 'torso/measure-shoulder-dist-decr': 1, 'torso/torso-scale-horiz-decr': 0.8 },
    look: { painted: 'seidin-gardener', tone: [0.97, 1.01, 1.10], glow: [0.28, 0.20, 0.17], skin: 'landlady', base: '#dc9a72', hair: '#2e1e1e', recess: 0.05, iris: ['#6a3a1c', '#5f7f9a', 0.46], brow: '#2a1c1a', lip: '#b9564c' } },
  'ash-potter': { years: 38, height: 1.615, muscle: 0.5, weight: 0.66, sheet: POTTER,
    shapes: { 'both:cheek/cheek-volume-incr': 0.3, 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2, 'torso/measure-shoulder-dist-decr': 0.4 },
    look: { painted: 'ash-potter', coldRest: { sly: 1.25 }, under: [0.030, 0.019, 0.015], strand: 0.92, pale: 0.75, tone: [0.96, 1, 1.05], glow: [0.27, 0.19, 0.15], skin: 'landlady', base: '#c07a50', hair: '#2f1f1b', recess: 0.05, iris: ['#5f3218', '#5f7f9a', 0.46], brow: '#241815', lip: '#a4513c' } },
  priestess: { years: 48, height: 1.655, muscle: 0.4, weight: 0.36, sheet: PRIESTESS,
    shapes: { 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2, 'torso/measure-shoulder-dist-decr': 0.8, 'torso/torso-scale-horiz-decr': 0.6 },
    look: { painted: 'priestess', under: [0.030, 0.021, 0.018], strand: 0.85, pale: 0.25, keepHair: true, coldHair: [0.86, 0.92, 1.05], tone: [0.87, 1.09, 1.17], glow: [0.24, 0.20, 0.17], skin: 'landlady', base: '#84482f', hair: '#3b2c28', recess: 0.05, iris: ['#542a16', '#5f7f9a', 0.46], brow: '#2c1d18', lip: '#7d3526' } },
  baker: { years: 27, height: 1.82, muscle: 0.5, weight: 0.4, sex: 'male', shoulderAt: [0.16, 1.41], sheet: BAKER,
    shapes: { 'both:hands/hand-fingers-distance-decr': 1, 'both:hands/hand-scale-incr': 0.3 },
    look: { painted: 'baker', skin: 'landlady', base: '#dc9a78', tint: '#fff3ea', hair: '#7a3a1c', keepHair: true, iris: ['#5e3210', '#5a7f92', 0.42], brow: '#33211a', lip: '#c07060', pale: 0.5, coldHair: [0.66, 0.68, 0.74], stride: 1.3, build: [0.2, 0.2, 0.17], recess: 0.05 } },
  smith: { years: 46, height: 1.8, muscle: 0.7, weight: 0.45, sex: 'male', shoulderAt: [0.152, 1.405], sheet: SMITH,
    shapes: { 'both:hands/hand-fingers-distance-decr': 1, 'both:hands/hand-scale-incr': 0.4 },
    look: { painted: 'smith', skin: 'landlady', base: '#d38a5c', tint: '#ffe9d6', hair: '#3a2a22', keepHair: true, coldHair: [0.62, 0.65, 0.7], iris: ['#8a4a12', '#5a7f92', 0.42], brow: '#2a1d18', lip: '#b0604c' } },
  'fjell-carpenter': { years: 45, height: 1.84, muscle: 0.6, weight: 0.62, sex: 'male', shoulderAt: [0.235, 1.375], sheet: FJELL,
    shapes: { 'both:hands/hand-fingers-distance-decr': 1, 'both:hands/hand-scale-incr': 0.8, 'both:hands/hand-fingers-diameter-incr': 0.7 },
    look: { painted: 'fjell-carpenter', skin: 'landlady', base: '#d8946c', tint: '#fff0e4', hair: '#5a3218', keepHair: true, iris: ['#6b3d16', '#5a7f92', 0.42], brow: '#33201a', lip: '#b8685a', pale: 0.5, coldHair: [0.66, 0.68, 0.74], stride: 1.4, build: [0.22, 0.22, 0.17], stride: 1.6, build: [0.3, 0.28, 0.22], recess: 0.05 } },
  'ash-quarryman': { years: 38, height: 1.76, muscle: 0.75, weight: 0.68, sex: 'male', shoulderAt: [0.215, 1.372], sheet: ASHQUARRYMAN,
    shapes: { 'both:hands/hand-fingers-distance-decr': 1, 'both:hands/hand-scale-incr': 0.6 },
    look: { painted: 'ash-quarryman', skin: 'landlady', base: '#cf8a5c', tint: '#fff0e4', hair: '#3a2620', keepHair: true, iris: ['#4a2a12', '#5a7f92', 0.42], brow: '#241714', lip: '#a85c48', pale: 0.5, coldHair: [0.6, 0.62, 0.68], stride: 1.5, build: [0.25, 0.21, 0.2], recess: 0.05 } },
  bero: { years: 33, height: 1.86, muscle: 0.6, weight: 0.42, sex: 'male', shoulderAt: [0.15, 1.462], sheet: BERO,
    shapes: { 'both:hands/hand-fingers-distance-decr': 1, 'both:hands/hand-scale-incr': 0.4 },
    look: { painted: 'bero', skin: 'landlady', base: '#d8946c', tint: '#fff0e4', hair: '#4a2c1c', keepHair: true, iris: ['#6b3d16', '#5a7f92', 0.42], brow: '#33201a', lip: '#b8685a', pale: 0.5, coldHair: [0.66, 0.68, 0.74], stride: 1.3, build: [0.2, 0.18, 0.17], recess: 0.05 } },
  porter: { years: 32, height: 1.8, muscle: 0.75, weight: 0.8, sex: 'male', shoulders: [0.026, -0.052], sheet: PORTER,
    shapes: { 'both:hands/hand-scale-incr': 0.7, 'both:hands/hand-fingers-diameter-incr': 0.6 },
    look: { painted: 'porter', skin: 'landlady', base: '#cf8a62', tint: '#fff3ea', hair: '#4a2a1a', keepHair: true, iris: ['#6a3415', '#6b737c', 0.42], brow: '#2f1e16', lip: '#b5624f', pale: 0.3, coldHair: [0.66, 0.68, 0.74], recess: 0.05, stride: 1.4, build: [0.25, 0.27, 0.2] } },
  elder: { years: 74, height: 1.76, muscle: 0.4, weight: 0.45, sex: 'male', shoulders: [-0.034, -0.085], sheet: ELDER,
    shapes: { 'both:hands/hand-scale-incr': 0.4 },
    look: { painted: 'elder', skin: 'landlady', base: '#b9774e', tint: '#fff3ea', hair: '#d8cfc6', keepHair: true, hairTone: [0.9, 0.85, 0.79], iris: ['#5a2c14', '#6b737c', 0.42], brow: '#6b5f58', lip: '#b5624f', pale: 0.6, coldHair: [0.9, 0.93, 1.02], recess: 0.05, stride: 1.2, robe: true, build: [0.24, 0.26, 0.25] } },
  'fjell-knitter': { years: 72, height: 1.56, muscle: 0.35, weight: 0.4, sheet: KNITTER,
    shapes: { 'both:hands/hand-scale-incr': 0.3, 'torso/measure-shoulder-dist-decr': 0.6 },
    look: { painted: 'fjell-knitter', skin: 'landlady', base: '#cd8659', tint: '#fff3ea', hair: '#b5aea8', keepHair: true, hairTone: [0.96, 0.92, 0.92], recess: 0.05, iris: ['#6a3a16', '#6b737c', 0.45], brow: '#8a827e', lip: '#b5624f', pale: 0.8, coldHair: [0.92, 0.95, 1.02], robe: true, build: [0.27, 0.285, 0.25] } },
  'seidin-calligrapher': { years: 34, height: 1.79, muscle: 0.28, weight: 0.3, sex: 'male', shoulders: [-0.05, -0.045], sheet: CALLIGRAPHER,
    shapes: { 'both:eyes/eye-bag-decr': 0.4, 'both:hands/hand-scale-incr': 0.1 },
    look: { painted: 'seidin-calligrapher', skin: 'landlady', base: '#d99a70', tint: '#fff3ea', hair: '#2b201c', iris: ['#6b3a1c', '#5f7686', 0.44], brow: '#241a17', lip: '#b8654f', pale: 0.7, recess: 0.05, stride: 1, robe: true, build: [0.2, 0.225, 0.16] } },
  'ash-stargazer': { years: 74, height: 1.7, muscle: 0.4, weight: 0.42, sex: 'male', shoulders: [-0.03, -0.075], sheet: STARGAZER,
    shapes: { 'both:hands/hand-scale-incr': 0.3 },
    look: { painted: 'ash-stargazer', skin: 'landlady', base: '#b47a58', tint: '#fff3ea', hair: '#d8d0ca', keepHair: true, hairTone: [0.95, 0.91, 0.9], iris: ['#6e4020', '#6b737c', 0.48], brow: '#8a817c', lip: '#a95c48', pale: 0.6, coldHair: [0.9, 0.93, 1.02], recess: 0.16, stride: 1.1, robe: true, build: [0.29, 0.3, 0.27] } },
  weaver: { years: 27, height: 1.625, muscle: 0.4, weight: 0.32, sheet: WEAVER,
    shapes: { 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2, 'torso/measure-shoulder-dist-decr': 1, 'torso/torso-scale-horiz-decr': 1 },
    look: { painted: 'weaver', skin: 'landlady', base: '#d08a5e', tint: '#fff3ea', hair: '#35201a', recess: 0.05, iris: ['#74401a', '#5f7f9a', 0.46], brow: '#2c1a14', lip: '#a8543f' } },
  // the two advisors: only the head goes into the game, on the weaver's body (advisors.mjs)
  flaum: { years: 27, height: 1.625, muscle: 0.4, weight: 0.32, sheet: FLAUM,
    shapes: { 'both:cheek/cheek-volume-incr': 0.4, 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2, 'torso/measure-shoulder-dist-decr': 1, 'torso/torso-scale-horiz-decr': 1 },
    look: { painted: 'flaum', skin: 'landlady', base: '#d08a5e', tint: '#fff3ea', hair: '#cfc3bd', keepHair: true, recess: 0.05, iris: ['#8a5a1e', '#5f7f9a', 0.5], brow: '#4a382e', lip: '#a8543f' } },
  russ: { years: 27, height: 1.625, muscle: 0.4, weight: 0.32, sheet: RUSS,
    shapes: { 'both:cheek/cheek-volume-incr': 0.4, 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2, 'torso/measure-shoulder-dist-decr': 1, 'torso/torso-scale-horiz-decr': 1 },
    look: { painted: 'russ', skin: 'landlady', base: '#c8804f', tint: '#fff3ea', hair: '#2a1a16', keepHair: true, recess: 0.05, iris: ['#6e431b', '#5f7f9a', 0.5], brow: '#1d1310', lip: '#a8543f' } },
  'mira-9': { years: 9, height: 1.33, muscle: 0.4, weight: 0.42, sheet: MIRA9,
    shapes: { 'both:cheek/cheek-volume-incr': 0.4, 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2 },
    look: { painted: 'mira-9', skin: 'girl', base: '#dd9c7e', tint: '#fff3ea', hair: '#5a3020', recess: 0.09, iris: ['#6b3d16', '#6f8290', 0.5, 0.1], brow: '#3f2418', lip: '#c4736a' } },
  'mira-13': { years: 13, height: 1.5, muscle: 0.4, weight: 0.42, sheet: MIRA13,
    shapes: { 'both:cheek/cheek-volume-incr': 0.3, 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2 },
    look: { painted: 'mira-13', skin: 'girl', base: '#dd9c7e', tint: '#fff3ea', hair: '#5a3020', recess: 0.09, iris: ['#6b3d16', '#6f8290', 0.5, 0.1], brow: '#3f2418', lip: '#c4736a' } },
  'mira-18': { years: 18, height: 1.63, muscle: 0.4, weight: 0.34, sheet: MIRA18,
    shapes: { 'both:cheek/cheek-volume-incr': 0.15, 'torso/measure-shoulder-dist-decr': 0.8, 'torso/torso-scale-horiz-decr': 0.5, 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2 },
    look: { painted: 'mira-18', skin: 'landlady', base: '#dd9c7e', tint: '#fff3ea', hair: '#5a3020', recess: 0.09, iris: ['#6b3d16', '#6f8290', 0.5, 0.1], brow: '#3f2418', lip: '#c4736a' } },
  'fjell-shepherdess': { years: 36, height: 1.68, muscle: 0.4, weight: 0.4, sheet: SHEPHERDESS,
    shapes: { 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2, 'torso/measure-shoulder-dist-decr': 0.6 },
    look: { painted: 'fjell-shepherdess', skin: 'landlady', plaitTint: '.045,.020,.011', base: '#d08a5e', tint: '#fff3ea', hair: '#3a231a', recess: 0.05, iris: ['#7a4418', '#6f8290', 0.48, 0.1], brow: '#2f1d16', lip: '#b0594a' } },
  'soldier-lindra-sword': { years: 30, height: 1.82, muscle: 0.8, weight: 0.62, sex: 'male', shoulders: [0.012, -0.047], sheet: LINDRA_SWORD,
    shapes: { 'both:hands/hand-scale-incr': 0.5, 'both:hands/hand-fingers-diameter-incr': 0.45 },
    look: { painted: 'soldier-lindra-sword', skin: 'landlady', base: '#cf8a62', tint: '#fff3ea', hair: '#5a3420', iris: ['#6a3415', '#6b737c', 0.40], brow: '#2f1e16', lip: '#b5624f', pale: 0.3, coldHair: [0.62, 0.64, 0.72], recess: 0.05, stride: 1.45, build: [0.25, 0.25, 0.2], arms: { people: 'lindra', sword: 1, shield: 1 }, ranks: { crestLow: [1, 3], crest: [4, 10], crestLowTufts: [1, 3], crestTufts: [4, 10], crestLowFar: [1, 3], crestFar: [4, 10], cape: [2, 10], pteruges: [5, 10], laurel: [7, 10] } } },
  'soldier-lindra-bow': { years: 26, height: 1.625, muscle: 0.55, weight: 0.33, sheet: LINDRA_BOW,
    shapes: { 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2, 'torso/measure-shoulder-dist-decr': 0.8, 'torso/torso-scale-horiz-decr': 0.6 },
    look: { painted: 'soldier-lindra-bow', skin: 'landlady', base: '#d08a5e', tint: '#fff3ea', hair: '#33201a', recess: 0.05, iris: ['#4a2814', '#5f7f9a', 0.46], brow: '#2c1a14', lip: '#a8543f', keepHair: true, coldHair: [0.5, 0.52, 0.62], arms: { people: 'lindra', bow: 1, quiver: 1, back: [-0.05, -0.1, -0.135, -0.42] }, ranks: { crestLow: [1, 3], crest: [4, 10], crestLowTufts: [1, 3], crestTufts: [4, 10], crestLowFar: [1, 3], crestFar: [4, 10], honours: [2, 10], pteruges: [5, 10], shoulders: [7, 10] } } },
  'soldier-fjell-sword': { years: 52, height: 1.9, muscle: 0.8, weight: 0.7, sex: 'male', shoulderAt: [0.23, 1.42], sheet: FJELL_SWORD,
    shapes: { 'both:hands/hand-fingers-distance-decr': 1, 'both:hands/hand-scale-incr': 0.8, 'both:hands/hand-fingers-diameter-incr': 0.7 },
    look: { painted: 'soldier-fjell-sword', skin: 'landlady', base: '#cf8a62', tint: '#fff0e4', hair: '#c9beb4', keepHair: true, hairTone: [0.82, 0.78, 0.75], iris: ['#5a2c14', '#6b737c', 0.42], brow: '#6b5f58', lip: '#b5624f', pale: 0.5, coldHair: [0.8, 0.83, 0.92], recess: 0.05, stride: 1.6, build: [0.31, 0.28, 0.24], arms: { people: 'fjell', sword: 1, shield: 1, elbow: [0.12, 1, -0.1, -0.8], carry: { L: [0.4, 0.21, 0.13, 0.3, 0, -0.08], R: [0.37, 0.26, 0.12, 0.4, 0.4, 0.05] } }, ranks: { cape: [2, 10], fur: [4, 10], furTips: [4, 10], bags: [5, 10], tassel: [7, 10] } } },
  'soldier-fjell-bow': { years: 27, height: 1.725, muscle: 0.5, weight: 0.4, shoulderAt: [0.157, 1.315], sheet: FJELL_BOW,
    shapes: { 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2, 'torso/measure-shoulder-dist-decr': 0.6, 'torso/torso-scale-horiz-decr': 0.6 },
    look: { painted: 'soldier-fjell-bow', skin: 'landlady', base: '#dc9a78', tint: '#fff3ea', hair: '#b8622a', keepHair: true, coldHair: [0.78, 0.72, 0.74], iris: ['#5e4a22', '#5f7686', 0.46], brow: '#7a4322', lip: '#c4736a', recess: 0.05, stride: 1.35, build: [0.23, 0.2, 0.18], arms: { people: 'fjell', bow: 1, quiver: 1, back: [-0.125, -0.1, -0.21, -0.16], carry: { L: [0.36, 0.24, 0.14, 0.4, 0.2, 0.1], R: [0.36, 0.25, 0.14, 0.4, 0.2, 0.1] } }, ranks: { cape: [2, 10], fringeCape: [2, 10], fur: [4, 10], furTips: [4, 10], bags: [5, 10], drops: [7, 10] } } },
  'mira-27': { years: 27, height: 1.68, muscle: 0.4, weight: 0.35, shoulders: [-0.004, -0.008], sheet: MIRA27,
    shapes: { 'both:cheek/cheek-volume-incr': 0.3, 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2, 'torso/measure-shoulder-dist-decr': 1, 'torso/torso-scale-horiz-decr': 0.6 },
    look: { painted: 'mira-27', skin: 'landlady', base: '#d8916a', tint: '#fff3ea', hair: '#5a3020', recess: 0.05, iris: ['#6b3d16', '#5f7686', 0.46], brow: '#3f2418', lip: '#b4665a' } },
  oda: { years: 68, height: 1.5, shoulders: [0.009, -0.016], muscle: 0.4, weight: 0.85, sheet: ODA,
    shapes: { 'both:cheek/cheek-volume-incr': 0.4, 'both:hands/hand-scale-incr': 0.3, 'both:hands/hand-fingers-diameter-incr': 0.3 },
    look: { painted: 'oda', skin: 'landlady', base: '#d58f68', tint: '#fff3ea', hair: '#b9aca6', keepHair: true, iris: ['#5a3018', '#5f7686', 0.44], brow: '#8d827e', lip: '#b4665a', pale: 0.4, coldHair: [0.56, 0.55, 0.68], recess: 0.05, stride: 1.2, build: [0.24, 0.24, 0.24], coldRest: { sly: 1.2 } } },
  'fjell-herder': { years: 74, height: 1.72, muscle: 0.4, weight: 0.45, sex: 'male', shoulderAt: [0.17, 1.342], sheet: FJELL_HERDER,
    shapes: { 'both:hands/hand-scale-incr': 0.4 },
    look: { painted: 'fjell-herder', skin: 'landlady', base: '#c98a66', tint: '#fff3ea', hair: '#c9beb4', keepHair: true, iris: ['#54707c', '#6b737c', 0.42], brow: '#6b5f58', lip: '#b5624f', pale: 0.6, coldHair: [0.8, 0.83, 0.92], recess: 0.05, stride: 1.2, robe: true, build: [0.30, 0.31, 0.27] } },
  'seidin-teamaster': { years: 76, height: 1.665, muscle: 0.28, weight: 0.32, sex: 'male', shoulderAt: [0.1427, 1.292], sheet: SEIDIN_TEAMASTER,
    shapes: { 'both:hands/hand-scale-incr': 0.1 },
    look: { painted: 'seidin-teamaster', skin: 'landlady', base: '#cd8d68', tint: '#fff3ea', hair: '#d8cfc6', keepHair: true, hairTone: [1, 0.98, 0.98], iris: ['#4a2812', '#6b737c', 0.42], brow: '#6b5f58', lip: '#b8654f', pale: 0.6, coldHair: [0.9, 0.93, 1.02], recess: 0.05, stride: 1, robe: true, build: [0.2, 0.225, 0.17] } },
  'lindra-spinner': { years: 73, height: 1.56, muscle: 0.4, weight: 0.6, shoulderAt: [0.152, 1.232], sheet: LINDRA_SPINNER,
    shapes: { 'both:hands/hand-scale-incr': 0.3, 'both:hands/hand-fingers-diameter-incr': 0.2 },
    look: { painted: 'lindra-spinner', dress: 'lindra-spinner-blue', skin: 'landlady', base: '#c98863', tint: '#fff3ea', hair: '#d6cbb9', keepHair: true, recess: 0.05, iris: ['#4c6b3c', '#6b737c', 0.45], brow: '#8a827e', lip: '#b5624f', pale: 0.8, coldHair: [0.92, 0.95, 1.02] } },
  'seidin-flowerwife': { years: 72, height: 1.565, muscle: 0.3, weight: 0.3, shoulderAt: [0.1343, 1.2155], sheet: SEIDIN_FLOWERWIFE,
    shapes: { 'both:hands/hand-scale-incr': 0.2, 'torso/measure-shoulder-dist-decr': 0.6 },
    look: { painted: 'seidin-flowerwife', dress: 'seidin-flowerwife-green', skin: 'landlady', base: '#cd8d68', tint: '#fff3ea', hair: '#77706f', keepHair: true, recess: 0.05, iris: ['#3a2216', '#6b737c', 0.45], brow: '#5e5856', lip: '#b8605a', pale: 0.8, coldHair: [0.8, 0.83, 0.95], stride: 1, robe: true, build: [0.2, 0.225, 0.17] } },
  'ash-storyteller': { years: 75, height: 1.58, muscle: 0.4, weight: 0.45, shoulderAt: [0.148, 1.199], sheet: ASH_STORYTELLER,
    shapes: { 'both:hands/hand-scale-incr': 0.3, 'torso/measure-shoulder-dist-decr': 0.6 },
    look: { painted: 'ash-storyteller', skin: 'landlady', base: '#b47a58', tint: '#fff3ea', hair: '#7d726b', keepHair: true, recess: 0.05, iris: ['#4a2a14', '#6b737c', 0.45], brow: '#5e5450', lip: '#a95c48', pale: 0.7, coldHair: [0.8, 0.83, 0.95], stride: 1.1, robe: true, build: [0.28, 0.29, 0.26] } },
  'lindra-priest': { years: 52, height: 1.76, muscle: 0.5, weight: 0.5, sex: 'male', shoulderAt: [0.165, 1.319], sheet: LINDRA_PRIEST,
    shapes: { 'both:hands/hand-scale-incr': 0.4 },
    look: { painted: 'lindra-priest', dress: 'lindra-priest-cream', skin: 'landlady', base: '#d8946c', tint: '#fff0e4', hair: '#8d8078', keepHair: true, iris: ['#4d6470', '#6b737c', 0.42], brow: '#5a4c44', lip: '#b8685a', pale: 0.5, coldHair: [0.75, 0.78, 0.86], stride: 1.2, robe: true, build: [0.24, 0.26, 0.25], recess: 0.05 } },
  'fjell-priest': { years: 45, height: 1.77, muscle: 0.6, weight: 0.6, sex: 'male', shoulderAt: [0.175, 1.379], sheet: FJELL_PRIEST,
    shapes: { 'both:hands/hand-scale-incr': 0.5, 'both:hands/hand-fingers-diameter-incr': 0.4 },
    look: { painted: 'fjell-priest', dress: 'fjell-priest-wool', skin: 'landlady', base: '#cf8a62', tint: '#fff3ea', hair: '#8a4a26', keepHair: true, iris: ['#54707c', '#6b737c', 0.42], brow: '#4a2c1c', lip: '#b5624f', pale: 0.3, coldHair: [0.6, 0.62, 0.68], recess: 0.05, stride: 1.2, robe: true, build: [0.31, 0.32, 0.28] } },
  'seidin-priest': { years: 50, height: 1.77, muscle: 0.35, weight: 0.35, sex: 'male', shoulderAt: [0.1534, 1.389], sheet: SEIDIN_PRIEST,
    shapes: { 'both:hands/hand-scale-incr': 0.1 },
    look: { painted: 'seidin-priest', dress: 'seidin-priest-indigo', skin: 'landlady', base: '#d38a5c', tint: '#ffe9d6', hair: '#3a2a22', keepHair: true, coldHair: [0.62, 0.65, 0.7], iris: ['#4a2812', '#5a7f92', 0.42], brow: '#2a1d18', lip: '#b0604c', stride: 1, robe: true, build: [0.2, 0.225, 0.17] } },
  'ash-priest': { years: 45, height: 1.78, muscle: 0.4, weight: 0.4, sex: 'male', shoulderAt: [0.164, 1.328], sheet: ASH_PRIEST,
    shapes: { 'both:eyes/eye-bag-decr': 0.4, 'both:hands/hand-scale-incr': 0.2 },
    look: { painted: 'ash-priest', dress: 'ash-priest-ochre', skin: 'landlady', base: '#ad6c46', tint: '#fff3ea', hair: '#2b201c', iris: ['#4a2413', '#5f7686', 0.44], brow: '#241a17', lip: '#a05540', pale: 0.6, recess: 0.05, stride: 1.1, robe: true, build: [0.3, 0.31, 0.28] } },
  'fjell-priestess': { years: 40, height: 1.65, muscle: 0.4, weight: 0.5, shoulderAt: [0.1516, 1.303], sheet: FJELL_PRIESTESS,
    shapes: { 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.25 },
    look: { painted: 'fjell-priestess', dress: 'fjell-priestess-wool', skin: 'landlady', base: '#d8987b', tint: '#fff3ea', hair: '#a87c4c', iris: ['#54707c', '#5f7686', 0.485], brow: '#4a3222', lip: '#b4665a', stride: 1.1, robe: true, build: [0.29, 0.3, 0.26] } },
  'seidin-priestess': { years: 36, height: 1.65, muscle: 0.35, weight: 0.32, shoulderAt: [0.1411, 1.278], sheet: SEIDIN_PRIESTESS,
    shapes: { 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2, 'torso/measure-shoulder-dist-decr': 0.6 },
    look: { painted: 'seidin-priestess', dress: 'seidin-priestess-indigo', skin: 'landlady', base: '#d08a5e', tint: '#fff3ea', hair: '#5a3222', recess: 0.05, iris: ['#3a2216', '#5f7f9a', 0.46], brow: '#2c1a14', lip: '#a8543f', stride: 1, robe: true, build: [0.2, 0.225, 0.17] } },
  'ash-priestess': { years: 42, height: 1.66, muscle: 0.4, weight: 0.5, shoulderAt: [0.1542, 1.2503], sheet: ASH_PRIESTESS,
    shapes: { 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.25 },
    look: { painted: 'ash-priestess', dress: 'ash-priestess-ochre', skinTone: [0.76, 0.62, 0.45], pale: 0.6, skin: 'landlady', base: '#ad6c50', tint: '#fff3ea', hair: '#2e2624', iris: ['#4a2413', '#5f7686', 0.485], brow: '#241a17', lip: '#a05540', stride: 1.1, robe: true, build: [0.29, 0.3, 0.27] } },
  'soldier-ash-sword': { years: 40, height: 1.8, muscle: 0.8, weight: 0.72, sex: 'male', shoulderAt: [0.207, 1.443], sheet: ASH_SWORD,
    shapes: { 'both:hands/hand-scale-incr': 0.6, 'both:hands/hand-fingers-diameter-incr': 0.6 },
    look: { painted: 'soldier-ash-sword', skin: 'landlady', base: '#cf8a5c', tint: '#fff0e4', hair: '#3a2620', keepHair: true, hairTone: [0.94, 0.92, 0.93], iris: ['#4a2a12', '#5a7f92', 0.42], brow: '#241714', lip: '#a85c48', pale: 0.5, coldHair: [0.6, 0.62, 0.68], stride: 1.5, build: [0.30, 0.28, 0.24], recess: 0.05, arms: { people: 'ash', sword: 1, shield: 1 }, ranks: { crestLow: [1, 3], shells: [2, 10], beads: [2, 10], crest: [4, 10], caps: [5, 10], tassel: [7, 10] } } },
  'soldier-ash-bow': { years: 52, height: 1.70, muscle: 0.6, weight: 0.6, shoulderAt: [0.151, 1.325], sheet: ASH_BOW,
    shapes: { 'both:hands/hand-scale-incr': 0.3 },
    look: { painted: 'soldier-ash-bow', skin: 'landlady', base: '#cf8a5c', tint: '#fff0e4', hair: '#463a37', keepHair: true, hairTone: [0.95, 0.94, 0.95], iris: ['#4a2a12', '#5a7f92', 0.44], brow: '#33241f', lip: '#a85c48', pale: 0.5, coldHair: [0.48, 0.54, 0.68], recess: 0.05, stride: 1.35, build: [0.24, 0.21, 0.19], arms: { people: 'ash', bow: 1, quiver: 1 }, ranks: { crestLow: [1, 3], shells: [2, 10], beads: [2, 10], crest: [4, 10], earrings: [4, 10], tails: [5, 10], clasp: [7, 10] } } },
  'soldier-seidin-sword': { years: 26, height: 1.8, muscle: 0.6, weight: 0.42, sex: 'male', shoulderAt: [0.178, 1.408], sheet: SEIDIN_SWORD,
    shapes: { 'both:hands/hand-fingers-distance-decr': 1, 'both:hands/hand-scale-incr': 0.4 },
    look: { painted: 'soldier-seidin-sword', skin: 'landlady', base: '#d8966e', tint: '#fff0e4', hair: '#2b201c', iris: ['#4a2812', '#6b737c', 0.42], brow: '#241815', lip: '#b8685a', pale: 0.6, keepHair: true, coldHair: [0.5, 0.52, 0.62], recess: 0.05, stride: 1.4, build: [0.27, 0.25, 0.2], arms: { people: 'seidin', upright: 1, sword: 1, shield: 1 }, ranks: { tassets: [2, 10], trims: [2, 10], studs: [2, 10], shoulders: [4, 10], trimsUp: [4, 10], studsUp: [4, 10], bags: [5, 10], tassel: [7, 10] } } },
  'soldier-seidin-bow': { years: 26, height: 1.69, muscle: 0.45, weight: 0.33, shoulderAt: [0.149, 1.323], sheet: SEIDIN_BOW,
    shapes: { 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2, 'torso/measure-shoulder-dist-decr': 1, 'torso/torso-scale-horiz-decr': 0.7 },
    look: { painted: 'soldier-seidin-bow', skin: 'landlady', base: '#dc9c78', tint: '#fff3ea', hair: '#1f1715', hairTone: [0.8, 0.76, 0.8], recess: 0.05, iris: ['#4a2812', '#5f7686', 0.46], brow: '#241815', lip: '#b8605a', pale: 0.6, keepHair: true, coldHair: [0.5, 0.52, 0.62], stride: 1.1, build: [0.22, 0.2, 0.18], arms: { people: 'seidin', bow: 1, quiver: 1, back: [-0.05, -0.1, -0.15, -0.42] }, ranks: { tassets: [2, 10], trims: [2, 10], studs: [2, 10], shoulders: [4, 10], trimsUp: [4, 10], studsUp: [4, 10], tassel: [5, 10], drops: [7, 10] } } },
  // the second children: heads of their own (child-heads.mjs), bodies of girl and boy
  'girl-2': { years: 7.5, height: 1.2, muscle: 0.4, weight: 0.42, sheet: GIRL2,
    shapes: { 'both:cheek/cheek-volume-incr': 0.4, 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2 },
    look: { painted: 'girl-2', skin: 'girl', base: '#dd9c7e', tint: '#fff3ea', hair: '#a8501f', keepHair: true, coldHair: [0.62, 0.6, 0.66], recess: 0.09, iris: ['#6e4716', '#6f8290', 0.46], brow: '#7a4322', lip: '#c4736a' } },
  'boy-2': { years: 9, height: 1.24, muscle: 0.4, weight: 0.42, sheet: BOY2,
    shapes: { 'both:cheek/cheek-volume-incr': 0.3, 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.25 },
    look: { painted: 'boy-2', skin: 'girl', base: '#dd9c7e', tint: '#fff3ea', hair: '#8f4a22', keepHair: true, coldHair: [0.62, 0.6, 0.66], recess: 0.09, iris: ['#6e4716', '#6f8290', 0.46], brow: '#6a3a1e', lip: '#c4736a' } },
  'fjell-girl-2': { years: 7.5, height: 1.2, muscle: 0.4, weight: 0.42, sheet: FJELL_GIRL2,
    shapes: { 'both:cheek/cheek-volume-incr': 0.4, 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2 },
    look: { painted: 'fjell-girl-2', skin: 'girl', base: '#e2a184', tint: '#fff3ea', hair: '#b08650', keepHair: true, coldHair: [0.62, 0.6, 0.66], recess: 0.09, iris: ['#5f7480', '#6f8290', 0.46], brow: '#7a5a3c', lip: '#c4736a' } },
  'fjell-boy-2': { years: 9, height: 1.24, muscle: 0.4, weight: 0.42, sheet: FJELL_BOY2,
    shapes: { 'both:cheek/cheek-volume-incr': 0.3, 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.25 },
    look: { painted: 'fjell-boy-2', skin: 'girl', base: '#e2a184', tint: '#fff3ea', hair: '#a87e4c', keepHair: true, coldHair: [0.62, 0.6, 0.66], recess: 0.09, iris: ['#5f7480', '#6f8290', 0.46], brow: '#7a5a3c', lip: '#c4736a' } },
  'seidin-girl-2': { years: 7.5, height: 1.2, muscle: 0.4, weight: 0.42, sheet: SEIDIN_GIRL2,
    shapes: { 'both:cheek/cheek-volume-incr': 0.4, 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2 },
    look: { painted: 'seidin-girl-2', skin: 'girl', base: '#dca684', tint: '#fff3ea', hair: '#2f1f1c', keepHair: true, coldHair: [0.62, 0.6, 0.66], recess: 0.09, iris: ['#4a2a14', '#6f8290', 0.46], brow: '#2c1f1c', lip: '#c4736a' } },
  'seidin-boy-2': { years: 9, height: 1.24, muscle: 0.4, weight: 0.42, sheet: SEIDIN_BOY2,
    shapes: { 'both:cheek/cheek-volume-incr': 0.3, 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.25 },
    look: { painted: 'seidin-boy-2', skin: 'girl', base: '#dca684', tint: '#fff3ea', hair: '#2b1d1a', keepHair: true, coldHair: [0.62, 0.6, 0.66], recess: 0.09, iris: ['#4a2a14', '#6f8290', 0.46], brow: '#2c1f1c', lip: '#c4736a' } },
  'ash-girl-2': { years: 7.5, height: 1.2, muscle: 0.4, weight: 0.42, sheet: ASH_GIRL2,
    shapes: { 'both:cheek/cheek-volume-incr': 0.4, 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2 },
    look: { painted: 'ash-girl-2', skin: 'girl', base: '#a9663f', tint: '#fff3ea', hair: '#2f1f1a', keepHair: true, pale: 0.05, coldHair: [0.62, 0.6, 0.66], recess: 0.09, iris: ['#55300f', '#6f8290', 0.46], brow: '#2a1c18', lip: '#c4736a' } },
  'ash-boy-2': { years: 9, height: 1.24, muscle: 0.4, weight: 0.42, sheet: ASH_BOY2,
    shapes: { 'both:cheek/cheek-volume-incr': 0.3, 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.25 },
    look: { painted: 'ash-boy-2', skin: 'girl', base: '#a9663f', tint: '#fff3ea', hair: '#33211b', keepHair: true, pale: 0.05, coldHair: [0.62, 0.6, 0.66], recess: 0.09, iris: ['#55300f', '#6f8290', 0.46], brow: '#2a1c18', lip: '#c4736a' } },
  // six women with heads of their own (women-heads.mjs) in clothes of their people
  'ash-shellwife': { years: 42, height: 1.65, muscle: 0.45, weight: 0.58, shoulderAt: [0.1534, 1.2438], sheet: ASH_SHELLWIFE,
    shapes: { 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.25 },
    look: { painted: 'ash-shellwife', dress: 'ash-shellwife-ochre', skin: 'landlady', base: '#b4714a', tint: '#fff3ea', hair: '#3a302e', keepHair: true, coldHair: [0.70, 0.64, 0.62], pale: 0.04, coldRest: { sly: 1.25, smile: -0.15 }, recess: 0.05, iris: ['#4a2413', '#4a3022', 0.46], brow: '#241a17', lip: '#a05540', stride: 1.15, robe: true, build: [0.29, 0.3, 0.27] } },
  'fjell-steadwife': { years: 45, height: 1.655, muscle: 0.45, weight: 0.45, sheet: FJELL_STEADWIFE,
    shapes: { 'both:eyes/eye-bag-decr': 0.3, 'both:hands/hand-scale-incr': 0.25, 'torso/measure-shoulder-dist-decr': 0.6 },
    look: { painted: 'fjell-steadwife', dress: 'fjell-steadwife-moss', skin: 'landlady', base: '#c98863', tint: '#fff3ea', hair: '#8a5f3c', keepHair: true, coldHair: [0.94, 0.80, 0.66], pale: 0.2, coldRest: { sly: 1.25, smile: -0.15 }, recess: 0.05, iris: ['#6a6238', '#57502f', 0.42], brow: '#5e4634', lip: '#b0685a' } },
  'seidin-orchardwife': { years: 25, height: 1.63, muscle: 0.4, weight: 0.34, sheet: SEIDIN_ORCHARDWIFE,
    shapes: { 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2, 'torso/measure-shoulder-dist-decr': 1, 'torso/torso-scale-horiz-decr': 0.8 },
    look: { painted: 'seidin-orchardwife', dress: 'seidin-orchardwife-jade', skin: 'landlady', base: '#d9966c', tint: '#fff3ea', hair: '#33251f', keepHair: true, coldHair: [0.66, 0.55, 0.50], pale: 0.2, coldRest: { sly: 1.25, smile: -0.15 }, recess: 0.05, iris: ['#5a3018', '#4a2c1e', 0.46], brow: '#2a1c1a', lip: '#b9645a' } },
  'ash-braider': { years: 26, height: 1.60, muscle: 0.45, weight: 0.42, sheet: ASH_BRAIDER,
    shapes: { 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2, 'torso/measure-shoulder-dist-decr': 0.7 },
    look: { painted: 'ash-braider', dress: 'ash-braider-red', skin: 'landlady', under: [0.030, 0.019, 0.015], base: '#925b3a', hair: '#33241f', keepHair: true, coldHair: [0.66, 0.55, 0.50], pale: 0.04, coldRest: { sly: 1.25, smile: -0.15 }, recess: 0.05, iris: ['#4a2a18', '#40281c', 0.46], brow: '#221814', lip: '#8f4a38' } },
  'fjell-singer': { years: 24, height: 1.625, muscle: 0.45, weight: 0.4, sheet: FJELL_SINGER,
    shapes: { 'both:eyes/eye-bag-decr': 0.5, 'both:hands/hand-scale-incr': 0.2, 'torso/measure-shoulder-dist-decr': 0.6 },
    look: { painted: 'fjell-singer', dress: 'fjell-singer-grey', skin: 'landlady', base: '#e0a080', tint: '#fff3ea', hair: '#a85a28', plaitTint: '.30,.115,.035', keepHair: true, coldHair: [0.78, 0.68, 0.70], pale: 0.2, coldRest: { sly: 1.25, smile: -0.15 }, recess: 0.05, iris: ['#5f6a35', '#565f38', 0.44], brow: '#8a4c28', lip: '#c0705c' } },
  'seidin-silkwife': { years: 40, height: 1.615, muscle: 0.4, weight: 0.42, sheet: SEIDIN_SILKWIFE,
    shapes: { 'both:eyes/eye-bag-decr': 0.4, 'both:hands/hand-scale-incr': 0.2, 'torso/measure-shoulder-dist-decr': 0.9, 'torso/torso-scale-horiz-decr': 0.5 },
    look: { painted: 'seidin-silkwife', dress: 'seidin-silkwife-plum', skin: 'landlady', base: '#d0915f', tint: '#fff3ea', hair: '#4a4341', keepHair: true, coldHair: [0.70, 0.66, 0.64], pale: 0.2, coldRest: { sly: 1.25, smile: -0.15 }, recess: 0.05, iris: ['#4f2c18', '#452a1c', 0.46], brow: '#2f2624', lip: '#a85f4c' } }
};
enter(PEOPLE);
