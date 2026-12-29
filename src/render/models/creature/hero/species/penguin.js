// The emperor penguin uses the same skeleton at all ages. The short leg bones
// are inside the belly. A wing is a continuous paddle, including the last joint.
import { acts, beat, up } from '../acts.js';
import { blossoms } from '../jewel.js';

const sin = Math.sin;
const action = (rate, pose, len) => ({ rate, len, up: pose, quad: pose });
const wings = (spread, forward, bend = 0) => ({
  armL0: spread, armR0: spread, armL1: forward, armR1: forward, foreL: bend, foreR: bend,
});

// Retain the timing, expressions and gestures of the common actions. At
// the wing joint only a small fraction of a mammal's elbow flex is possible.
const common = Object.fromEntries(Object.entries(acts()).map(([name, a]) => [name, {
  ...a,
  up(t, o) {
    const f = a.up(t, o);
    for (const side of 'LR') {
      f['arm' + side + '0'] *= 0.78;
      f['arm' + side + '1'] += f['fore' + side] * 0.42;
      f['fore' + side] *= 0.23;
      f['hand' + side + '0'] *= 0.16;
      f['hand' + side + '2'] *= 0.16;
    }
    return f;
  },
}]));

function waddle(t, o, run = false) {
  const phase = t * (run ? 11 : 7), step = sin(phase), weight = Math.cos(phase);
  const reach = run ? 0.61 : 0.43, height = run ? 0.29 : 0.18;
  const sway = weight * (0.27 + 0.14 * o.young), roll = sway * (run ? 0.43 : 0.3);
  return {
    ...up({ hips: [run ? 0.19 : 0.04, 0.09 * step, roll], chest: [-0.07, -0.07 * step, -roll * 0.35],
      head: [0.04 * sin(phase * 2), -0.04 * step, -roll * 0.6], jaw: run ? 0.25 : 0.03, smile: 0.65 }),
    sway, plantF: 1, stride: 1, rise: -0.06 + 0.05 * weight ** 2,
    pFL0: reach * step, pFR0: -reach * step, pFL1: height * Math.max(0, weight), pFR1: height * Math.max(0, -weight),
    ...wings((run ? 0.47 : 0.12) + 0.06 * sin(phase * 2), 0), armL1: -step * 0.2, armR1: step * 0.2,
  };
}

// The two wing tips meet in front of the breast. The short downy wings of
// the chick turn further inwards. size is the current height, in metres.
const scoop = (o, lift = 1.25, open = 0) => {
  const small = (12 - o.size) / 10;
  return wings(-0.49 - 0.38 * small + open, lift + 0.31 * small, 0.18);
};

const actions = {
  ...common,
  idle: action(6, (t, o) => {
    const proud = beat(t % 7, 2.4, 5.1, 0.82), tilt = 0.04 * sin(t * 1.2) + 0.06 * o.young;
    return { ...up({ chest: [-0.04 - 0.055 * proud, 0, 0], neck: [-0.045 * proud, 0, 0],
      head: [-0.12 * proud + 0.065 + 0.03 * o.mean, sin(t * 0.65) * 0.045, tilt * (1 - o.mean)],
      jaw: o.joy * (0.35 + 0.11 * proud), smile: 0.55, brow: 0.17, lid: 0.21 - 0.09 * o.mean }),
      ...wings(0.055 * proud + 0.018 * sin(t * 1.4) + 0.08 * o.mean, 0), plantF: 1 };
  }),
  walk: action(18, waddle),
  run: action(23, (t, o) => waddle(t, o, true)),
  carry: action(18, (t, o) => ({ ...waddle(t * 0.92, o), ...scoop(o) })),
  pickup: action(11, (t, o) => {
    const dip = beat(t, 0, 1.8, 0.52), gather = beat(t, 0.2, 2.7, 0.55);
    return { ...up({ hips: [0.58 * dip, 0, 0], spine: [0.48 * dip, 0, 0], chest: [0.22 * dip, 0, 0],
      head: [-0.51 * dip, 0, 0], look: 0 }), rise: -0.17 * dip, plantF: 1,
      ...scoop(o, 1.25 - 0.2 * dip, 0.55 * (1 - gather)) };
  }, 2),
  throw: action(18, (t, o) => {
    const wind = beat(t, 0, 0.65), release = beat(t, 0.42, 1.3);
    return { ...up({ spine: [-0.18 * wind + 0.32 * release, 0, 0], head: [-0.22 * release, 0, 0], jaw: 0.22 * release }),
      ...scoop(o, 1.25 + 0.79 * wind + 0.62 * release, release * 1.08), plantF: 1 };
  }, 1.4),
  eat: action(10, (t, o) => {
    const peck = beat(t, 0.4, 3.8, 0.45), nibble = sin(t * 9) * peck;
    return { ...up({ neck: [0.24 * peck, 0, 0], head: [0.35 * peck + 0.06 * nibble, 0, 0],
      jaw: peck * 0.36 + nibble * 0.29, lid: 0.35 * peck, look: 0 }), ...scoop(o, 1.25 + 0.46 * peck), plantF: 1 };
  }, 4.5),
  pray: action(6, (t, o) => ({ ...up({ head: [0.33, 0, 0], chest: [0.15, 0, 0], look: 0, lid: 0.95 }), ...scoop(o, 1.5, -0.08), plantF: 1 })),
  block: action(15, (t, o) => ({ ...up({ hips: [0.12, 0, 0], head: [0.14, 0, 0], brow: -0.8 }), ...scoop(o, 1.94, -0.11), plantF: 1 })),
  sleep: action(4, (t) => ({ ...up({ neck: [0.3, 0.52, 0], head: [0.64, 0.51, 0.23], chest: [0.05 + 0.025 * sin(t * 1.2), 0, 0],
    lid: 1, look: 0 }), ...wings(-0.045, 0.18), rise: -0.17, plantF: 1 })),
  clap: action(20, (t, o) => {
    const k = beat(t, 0, 3.6, 0.45), spread = (1 + sin(13 * t)) * 0.29;
    return { ...up({ head: [-0.14 * k, 0, 0.09 * k], jaw: 0.25 * k, smile: 0.93, lid: 0.18 }),
      ...scoop(o, 1.46, spread - 0.19), rise: -0.06 * k * spread, plantF: 1 };
  }, 3.6),
  preen: action(7, (t) => {
    const k = beat(t, 0, 4.2, 0.6), stroke = sin(t * 6) * k;
    return { ...up({ neck: [0.29 * k, 0.56 * k, 0], head: [0.61 * k + stroke * 0.13, 0.38 * k, 0.23 * k],
      jaw: 0.16 * (stroke + k), lid: 0.56 * k, look: 1 - k }), armL1: 1.47 * k, armL0: 0.1 * k, plantF: 1 };
  }, 4.3),
  stumble: action(12, (t, o) => {
    const slide = beat(t, 0.18, 2.15, 0.47), proud = beat(t, 2.13, 3.58, 0.45), flap = sin(t * 17) * slide;
    return { ...up({ hips: [1.48 * slide, 0, 0], chest: [-0.1 * proud, 0, 0], neck: [-0.43 * slide, 0, 0],
      head: [-0.65 * slide - 0.22 * proud, 0, 0.06 * flap], brow: slide, jaw: slide * 0.46, lid: 0.4 * proud, look: 1 - slide }),
      ...wings(0.54 * slide, (0.62 + 0.28 * flap) * slide), plantF: 1, rise: (-0.23 + o.young * 0.22) * slide, push: slide * 0.45 };
  }, 3.6),
};

// The chick rests on its belly, pushes with alternate feet and sweeps its
// flippers back. It raises its chest gradually before the teenage pose.
// Only the two feet use the leg solver. The flippers remain free to grasp.
function onBelly(size) {
  const age = Math.max(0, Math.min(1, (size - 3.5) / 2.5));
  return 1 - age * age * (3 - 2 * age);
}
const stretchAt = (size) => Math.min(1, (size - 2) / 2.5);
const hipLevel = (size) => 0.765 - 0.13 * stretchAt(size);

function chick(name, t, o, f) {
  const prone = onBelly(o.size);
  if (!prone) return f;
  const stretch = stretchAt(o.size);
  const moving = name === 'walk' || name === 'run' || name === 'carry';
  const glide = moving || name === 'idle' || name === 'sleep' || name === 'stumble';
  const phase = t * (name === 'run' ? 10 : 6), kick = moving ? sin(phase) : 0;
  const stroke = moving ? Math.cos(phase) : 0;
  const pose = {
    hips0: 1.45, hips1: 0.065 * kick, hips2: 0.035 * stroke, spine0: -0.06, chest0: -0.12,
    neck0: -0.71 + 0.3 * f.neck0, head0: -0.58 + 0.45 * f.head0,
    rise: hipLevel(o.size) - 1, push: -0.48 + 0.07 * stroke, sway: 0.12 * kick,
    plantF: 1, stride: moving ? 1 : 0, pFL0: -0.98 + 0.16 * kick, pFR0: -0.98 - 0.16 * kick,
    pFL1: 0.1 * Math.max(0, stroke), pFR1: 0.1 * Math.max(0, -stroke),
  };
  if (glide && name !== 'carry') {
    Object.assign(pose, wings(0.53 + 0.18 * stretch + (moving ? 0.13 - 0.028 * stroke : 0), 1.36));
    pose.armL1 += 0.48 * kick;
    pose.armR1 -= 0.48 * kick;
  } else {
    // Lift to the same angle in world space as the breast tips forward.
    pose.armL1 = f.armL1 + 1.27;
    pose.armR1 = f.armR1 + 1.27;
  }
  for (const key in pose) f[key] += (pose[key] - f[key]) * prone;
  return f;
}

// The front (+Z) of the standing mesh faces the ground in the chick pose.
// Round off the contact edge and let the soft sides spread under its weight.
// Growth rebuilds the vertex arrays before this runs. Skin and coat share them.
function settleBelly({ position, normal }, size, rest) {
  const prone = onBelly(size);
  if (!prone) return;
  const floor = rest.hips.y * hipLevel(size) - 0.006 * size;
  const edge = 0.032 * size;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i), z = position.getZ(i);
    if (y >= rest.neck.y || y < size * 0.12 || z < floor - edge) continue;
    const d = z - floor, t = Math.min(1, (d + edge) / (2 * edge));
    const weight = prone * Math.min(1, (rest.neck.y - y) / (0.07 * size), (y / size - 0.12) / 0.05);
    const press = weight * 0.94;
    const spread = 1 + 0.09 * weight * t;
    position.setX(i, position.getX(i) * spread);
    position.setZ(i, z - press * (d > edge ? d : edge * t * t));
    const nx = normal.getX(i) / spread, ny = normal.getY(i), nz = normal.getZ(i) / (1 - press * t);
    const length = Math.hypot(nx, ny, nz);
    if (length) normal.setXYZ(i, nx / length, ny / length, nz / length);
  }
}

const growing = Object.fromEntries(Object.entries(actions).map(([name, a]) => [name, {
  ...a, up: (t, o) => chick(name, t, o, a.up(t, o))
}]));

export default {
  drawn: true, layers: { low: 1 }, biped: true, keepHard: true, // keep the profile of the bill even from high above
  wicked: {
    build: { coal: [0.017, 0.012, 0.022], mask: 1, reach: 0, bones: {
      head: [1.32, 0], jaw: [1.15, 0], neck: [0.1, 0], arm: [0.56, 0], fore: [0.68, 0], hand: [0.68, 0], fing: [0.68, 0],
    } },
    young: 1, tone: [0.34, 0.315, 0.24], pale: [0.49, 0.47, 0.49], keep: 0.9, stay: 1, rust: [0.37, 0.76], squint: 0.15, scowl: [0.83, 1.54], blot: 0.08, mane: [[0.08, 0.06, 0.05], [0.17, 0.14, 0.12]] },
  soft: 1, press: 0.02, agape: 0.85, habits: ['clap', 'preen'], actions: growing,
  grip: (out, p) => out.copy(p.fingL).add(p.fingR).multiplyScalar(0.5),
  build(o) {
    const lids = o.bones.head.getObjectByName('lids');
    const layers = ['skin', 'hull', 'hair'].map((name) => o.body.getObjectByName(name)).filter(Boolean);
    const size = (g) => 0.171 + 0.45 * g;
    const flowers = [
      blossoms(o, { places: [{ at: 'earL', off: [0.064, -0.07, 0.21], look: [0.64, 0.14, 0.75], size: 1 }], size }),
      blossoms(o, { places: [{ at: 'earL', off: [-0.08, 0.12, 0.19], look: [0.5, 0.21, 0.84], size: 0.79, turn: 1.3 }], size, colours: ['#ffb537', '#ffe087', '#cc6a19'] }),
    ];
    return {
      grow(g) {
        flowers.forEach((f) => f.grow(g));
        for (const layer of layers) settleBelly(layer.geometry.attributes, o.U.uSize.value, o.rig.rest);
      },
      align(a) {
        flowers.forEach((f) => f.align(a));
        // Real lids cover the crest's dark eye patches when he blinks.
        lids.material.color.setScalar(1 - o.U.uBad.value * 0.96);
      },
      detail(level) { flowers.forEach((f) => f.detail(level)); },
    };
  },
};
