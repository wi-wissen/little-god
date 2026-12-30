// Like the lion, he stands by adolescence. The belly leads the stride,
// while on the dark side the shoulders roll forward over the chin.
import { acts, beat } from '../acts.js';
import { blossoms } from '../jewel.js';

const common = acts(), S = Math.sin;
function lumber(f, t, { mean, joy }, moving) {
  const sway = S(moving ? t * 4.6 : t * 0.8);
  f.sway += sway * (moving ? -0.15 : 0.025);
  f.spine0 += 0.18 * mean;
  f.chest0 += 0.22 * mean;
  f.neck0 += 0.62 * mean;
  f.head0 -= 0.62 * mean;
  f.head2 += 0.11 * joy + 0.04 * sway;
  f.armL1 += 0.38 * mean;
  f.armR1 += 0.38 * mean;
  f.foreL += 0.25 * joy + 0.22 * mean;
  f.foreR += 0.25 * joy + 0.22 * mean;
  f.armL0 -= 0.04 * joy;
  f.armR0 -= 0.04 * joy;
  f.jaw = joy * (0.25 + 0.025 * sway);
  f.brow -= mean * 0.4;
  f.look = 1 - mean * 0.32;
  return f;
}

// Keep the elbows in front of the broad chest so the fur at the
// armpits does not stretch into a sheet when the paws come up.
function guard(name) {
  const move = common[name];
  return { ...move, up(t, o) {
    const f = move.up(t, o);
    for (const side of 'LR') {
      f['arm' + side + '0'] = 0.3 * f['arm' + side + '0'] - 0.3;
      if (name === 'kick') f['arm' + side + '1'] += 0.34;
      else {
        f['arm' + side + '0'] -= 0.2;
        f['fore' + side] *= 0.8;
      }
    }
    return f;
  } };
}

// The broad wrists meet in front of the belly, the palms turning inwards.
// The grip point used for carrying is the midpoint between the two wrists.
function cradle(f, mean, swing = 0) {
  for (const side of 'LR') {
    f['arm' + side + '0'] = -0.35 - 0.1 * mean;
    f['arm' + side + '1'] = 1.04 + swing;
    f['arm' + side + '2'] = -0.39;
    f['fore' + side] = 0.44 - 0.26 * swing;
    f['hand' + side + '2'] = -0.32;
  }
  f.chest0 = 0.12 + 0.07 * swing;
  return f;
}

// He sits down, chews with his eyes closed and looks up innocently when caught.
function snack(t, o, upright) {
  const f = upright ? common.sit.up(t, o) : common.sit.quad(t, o), chew = beat(t, 0.5, 3.8, 0.42), caught = beat(t, 3.65, 5.3, 0.24);
  f.head0 += 0.08 * chew * S(t * 7) - 0.14 * caught;
  f.head2 += 0.18 * caught;
  f.jaw = chew * (0.24 + 0.19 * S(t * 7));
  f.lid = 0.12 + 0.73 * chew;
  f.smile = 0.65 + 0.3 * chew;
  f.ear = 0.5 * caught;
  f.brow += 0.65 * caught;
  f.look = 1 - chew;
  if (upright) {
    f.foreR += (0.48 + 0.1 * S(t * 7)) * chew;
    f.armR0 -= 0.19 * chew;
  }
  return f;
}

export default {
  rises: [0.16, 0.4], down: ['run', 'sleep', 'faint'], planted: 0.28,
  habits: ['snack', 'yawn'], mouth: true, agape: 0.65, press: 0.12,
  drawn: true, fluff: 0.27, calm: 0.24, wetRoughness: 0.66, layers: { high: 5, medium: 5, low: 1 }, locks: { low: [0.15] }, thin: 0.65, hue: [0.94, 1, 1.08],
  wicked: {
    tone: [0.59, 0.56, 0.54], grey: 0.38, blot: 0, keep: 0.77, tufts: true,
    young: 1, brow: [0.025, 0.018, 0.02], mane: [[0.018, 0.014, 0.016], [0.112, 0.08, 0.077]],
    squint: 0.04, scowl: [0.72, 1.1], cheeky: 0.04, smirk: 0.18, raise: 0.16, grin: 0,
    build: { coal: [0.042, 0.031, 0.036], mask: 1, belly: 0.032, reach: 0.027, bones: {
      hips: [0, 0.052], spine: [0, 0.058], chest: [0.38, 0.064], neck: [0.55, 0.013],
      arm: [0.75, 0.023], fore: [0.76, 0.014], hand: [0.5, 0.01], fing: [0.3, 0.005],
      leg: [0.45, 0.012], shin: [0.5, 0.012], foot: [0.5, 0.008] } }
  },
  build(o) {
    const size = (g) => 0.19 + 0.55 * g;
    const pair = [
      blossoms(o, { places: [{ at: 'earL', off: [0.21, 0.13, 0.56], look: [0.5, 0.15, 0.85], turn: 0.24, size: 1.05 }], size, colours: ['#ffcc42', '#ffec9d', '#d78526'] }),
      blossoms(o, { places: [{ at: 'earL', off: [0.31, -0.13, 0.68], look: [0.57, 0.09, 0.82], turn: 1, size: 0.9 }], size })
    ];
    return Object.fromEntries(['grow', 'align', 'detail'].map((key) => [key, (...args) => pair.forEach((b) => b[key](...args))]));
  },
  actions: {
    punch: guard('punch'), kick: guard('kick'), block: guard('block'),
    idle: { ...common.idle, up: (t, o) => lumber(common.idle.up(t, o), t, o, false) },
    walk: { ...common.walk, up: (t, o) => lumber(common.walk.up(t, o), t, o, true),
      quad: (t, o) => { const f = common.walk.quad(t, o); f.sway += 0.17 * S(t * 4.1); f.head2 -= 0.07 * S(t * 4.1); return f; } },
    carry: { ...common.carry, up: (t, o) => cradle(common.carry.up(t, o), o.mean) },
    throw: { ...common.throw, up: (t, o) => cradle(common.throw.up(t, o), o.mean, -0.4 * beat(t, 0, 0.55) + 1.2 * beat(t, 0.42, 1.4)) },
    sleep: { ...common.sleep, quad: (t, o) => {
      const f = common.sleep.quad(t, o);
      f.rise += 0.25;
      f.neck0 -= 0.15;
      return f;
    } },
    snack: { len: 5.4, rate: 5, up: (t, o) => snack(t, o, true), quad: (t, o) => snack(t, o, false) }
  }
};
