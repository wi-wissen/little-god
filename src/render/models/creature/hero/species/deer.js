// Poised red stag. The crown, including its buds, grows out of the head
// in the baked file. The two ears swivel separately to follow a sound.
import { acts, beat } from '../acts.js';
import { blossoms } from '../jewel.js';

const common = acts(), S = Math.sin;
function proud(f, t, { joy, mean, size }) {
  f.head0 += 0.095 - 0.086 * mean;
  f.head2 += joy * 0.06 * S(t * 0.85);
  f.ear = 0.24 - 0.12 * mean;
  f.brow += 0.14 * joy - 0.48 * mean;
  f.jaw = joy * (0.19 + 0.025 * S(t * 1.4));
  f.smile = 0.56 * joy - 1.32 * mean;
  // As he first stands, the shoulders are still as narrow as those of a
  // fawn. Hold the forelegs clear of the belly until his chest fills out.
  if (!f.plantH) {
    const out = Math.min(1, (12 - size) / 5.5) * 0.14;
    f.armL0 += out;
    f.armR0 += out;
  }
  return f;
}

function listen(t, o, pose) {
  const f = pose(t, o), perk = beat(t, 0, 5.2, 0.38);
  // A snap to the left, a softer one further off: the ears lead the eyes.
  const scan = beat(t, 0.58, 2.45, 0.27) - beat(t, 2.5, 4.7, 0.46);
  f.look = 1 - perk;
  f.neck0 -= 0.12 * perk;
  f.neck1 += 0.21 * scan;
  f.head1 += 0.46 * scan;
  f.head2 = -0.15 * scan;
  f.ear = perk;
  f.brow = 0.7 * perk;
  f.gaze0 = 0.32 * scan;
  f.lid = 0.12 - 0.09 * perk;
  f.tail0 = 0.43 * perk;
  if (f.plantH) f.pHR1 = 0.14 * beat(t, 0.4, 2.6);
  return f;
}

// Lower the crown to pass a branch, catch a tine and shake it free.
function snag(t, o, pose) {
  const f = pose(t, o), dip = beat(t, 0, 4.5, 0.56), tug = beat(t, 1, 3.5, 0.26), free = beat(t, 3.3, 4.45, 0.24);
  f.look = 1 - dip;
  f.chest0 += 0.08 * dip;
  f.neck0 += 0.29 * dip - 0.26 * free;
  f.head0 += 0.24 * dip + 0.11 * tug * S(t * 9) - 0.51 * free;
  f.head1 = 0.26 * S(t * 6) * tug;
  f.head2 = 0.3 * dip - 0.16 * S(t * 9) * free;
  f.ear = -0.6 * tug + 0.6 * free;
  f.lid = 0.1 + 0.55 * tug;
  f.jaw = 0.26 * free;
  f.brow = 0.7 * free;
  f.bristle = 0.46 * tug;
  return f;
}

// The long forelegs fold further in than paws. Turn both split hooves
// towards the held object, keeping space between their tips.
function cradle(name, young, grown) {
  const action = common[name];
  return { ...action, up(t, o) {
    const f = action.up(t, o), adult = Math.max(0, (o.size - 6.5) / 5.5);
    const bend = (young + (grown - young) * adult) * (name === 'carry' ? 1 : beat(t, 0, 1.8));
    for (const side of 'LR') {
      f[`arm${side}0`] -= bend;
      f[`arm${side}2`] -= bend;
    }
    return f;
  } };
}

export default {
  mouth: true, drawn: true, fluff: 0.42, keepHard: true, press: 0.07, agape: 0.58, planted: 0.32, sink: 0.105,
  horns: 0.24, rises: [0.17, 0.4], down: ['run', 'sleep', 'faint', 'sit'],
  layers: { high: 4, medium: 5 }, thin: 0.64, drops: { count: 48, thread: 6 },
  hue: [0.92, 0.84, 0.79], even: true,
  wicked: {
    young: 1, tone: [0.31, 0.24, 0.23], pale: [0.4, 0.34, 0.31], grey: 0.7, blot: 0.06,
    brow: [0.048, 0.021, 0.019], mane: [[0.04, 0.01, 0.009], [0.23, 0.065, 0.034]],
    keep: 0.74, tufts: true, squint: 0.16, cheeky: 0
  },
  habits: ['listen', 'snag'],
  build(o) {
    const flower = blossoms(o, { places: [
      { at: 'earL', off: [0.19, 0.25, 0.83], look: [0.4, 0.3, 0.88], turn: 0.3, size: 1 },
      { at: 'earL', off: [0.4, 0.025, 0.72], look: [0.73, 0, 0.71], turn: 1, size: 0.58 }
    ], size: (g) => 0.13 + 0.32 * g });
    // Keep the silhouette even in the farthest view. Only the outside
    // strands (after the teeth and tongue) still need to be drawn there.
    const hard = o.body.getObjectByName('hard'), index = hard.geometry.index.array;
    const crown = index.findIndex((i) => !o.lists.ci[i]);
    return { ...flower, detail(level) {
      flower.detail(level);
      const start = level === 3 ? crown : 0;
      hard.geometry.setDrawRange(start, index.length - start);
    }, update(dt, cur, { action, t }) {
      if (action !== 'listen') return;
      const left = beat(t, 0.08, 2.4, 0.18), right = beat(t, 2.05, 4.85, 0.18);
      o.bones.earL.rotateY(-0.49 * left + 0.3 * right);
      o.bones.earR.rotateY(0.49 * right - 0.3 * left);
    } };
  },
  actions: {
    carry: cradle('carry', 0.24, 0.4),
    pickup: cradle('pickup', 0.05, 0.28),
    run: { ...common.run, quad(t, o) {
      const f = common.run.quad(t, o);
      // A springy bound with the forelegs stretched forward at landing.
      f.pHL0 += 0.12;
      f.pHR0 += 0.12;
      f.pFL0 -= 0.09;
      f.pFR0 -= 0.09;
      f.neck0 -= 0.11;
      f.head0 += 0.08;
      return f;
    } },
    idle: { ...common.idle, up: (t, o) => proud(common.idle.up(t, o), t, o), quad: (t, o) => proud(common.idle.quad(t, o), t, o) },
    walk: { ...common.walk, up(t, o) {
      const f = proud(common.walk.up(t, o), t, o);
      f.sway *= 0.45;
      f.armL1 *= 0.7;
      f.armR1 *= 0.7;
      f.shinL *= 1.2;
      f.shinR *= 1.2;
      return f;
    }, quad(t, o) {
      const f = common.walk.quad(t, o);
      f.pHL1 *= 1.26;
      f.pHR1 *= 1.26;
      f.head2 += 0.08 * o.young * S(t * 4);
      return f;
    } },
    listen: { len: 5.4, rate: 9, up: (t, o) => listen(t, o, common.idle.up), quad: (t, o) => listen(t, o, common.idle.quad) },
    snag: { len: 4.7, rate: 8, up: (t, o) => snag(t, o, common.idle.up), quad: (t, o) => snag(t, o, common.idle.quad) }
  }
};
