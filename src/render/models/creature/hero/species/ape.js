// What only the ape has: colours of the wicked side, when he stands up, habits, blossoms and bone necklace. He walks on his knuckles at every age and has real hands.
import { beat, four, up } from '../acts.js';
import { ACTIONS } from '../../actions.js';
import { at, joined } from './cow.js';
import { blossoms } from '../jewel.js';

const S = Math.sin, clamp = (x) => Math.min(1, Math.max(0, x));
/** Sits on his bottom, arms resting; k: how far */
const seat = (k, o = {}) => four({ hips: [-0.72 * k, 0, 0], rise: -0.47 * k, push: -0.1 * k, spine: [0.1 * k, 0, 0], neck: [0.3 * k, 0, 0], head: [0.26 * k, 0, 0], pFL: [0.5 * k, 0], pFR: [0.5 * k, 0], pHL: [-0.3 * k, 0], pHR: [-0.3 * k, 0], ...o });
/** Where his hand is at his mouth while he sits: [ahead, up, outwards]; the small one has the big head. dy, dz: from there */
const mouth = (o, dz = 0, dy = 0, dx = 0) => { const k = (12 - o.size) / 10; return [0.02 + dz, 0.62 + 0.33 * k + dy, -0.14 - 0.2 * k + dx]; };
/** Way of a hand over several places. steps: [how far, place], … */
const hand = (...l) => l.reduce((s, [k, p]) => s.map((x, i) => x + (p[i] - x) * k), [0, 0, 0]);
/** The wicked adult wears a leather cord with carved bone beads and three teeth.
 * Points in the adult drawing, converted to chest space so it follows him when he stands. */
function necklace({ T, info, bones, quality }) {
  const fine = quality === 'high', pieces = [], hide = '#6e3620', brass = '#c18441';
  const bead = (x, y, z, r, colour) => pieces.push([new T.IcosahedronGeometry(r, 0), colour, at(x, y, z)]);
  const cord = new T.CatmullRomCurve3([[-99, 552, 227], [-84, 509, 295], [-58, 471, 320], [-30, 452, 311], [0, 445, 312], [30, 452, 311], [58, 471, 320], [84, 509, 295], [99, 552, 227]].map(p => new T.Vector3(...p)));
  pieces.push([new T.TubeGeometry(cord, 8, 5, 4), hide]);
  const fang = (x, y, z, length, bend) => {
    const profile = [[0.003, -1], [0.134, -0.58], [0.19, -0.29], [0.18, -0.08], [0.005, 0.02]];
    const tooth = new T.LatheGeometry(profile.map(p => new T.Vector2(...p)), fine ? 7 : 5), p = tooth.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i);
      p.setXYZ(i, p.getX(i) + bend * t * t, t, p.getZ(i) * 0.78 - 0.31 * t * t);
    }
    tooth.computeVertexNormals();
    pieces.push([tooth, '#ddc498', at(x, y, z, 0, 0, 0, [length, length, length])]);
    for (const [h, r, w, c] of [[0.08, 0.2, 0.17, hide], [0.16, 0.207, 0.045, brass]]) {
      pieces.push([new T.CylinderGeometry(r, r, w, 7, 1, true), c, at(x, y - length * h, z, 0, 0, 0, [length, length, length * 0.86])]);
    }
  };
  fang(0, 445, 315, 62, -0.08);
  for (const s of [-1, 1]) {
    fang(s * 44, 461, 318, 47, -0.21 * s);
    bead(s * 25, 452, 316, 9, '#c6a678');
    bead(s * 62, 475, 321, 8, '#d4ba91');
  }
  const adult = info.ages[2], mesh = new T.Mesh(joined(pieces).translate(0, -488, -158), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 }));
  mesh.name = 'necklace'; mesh.castShadow = true; mesh.quaternion.set(...adult.turn.chest).invert(); bones.chest.add(mesh);
  let amount = 0, level = 0;
  const show = () => { mesh.visible = amount > 0.01 && level < 2; };
  return {
    align(a, g) {
      amount = T.MathUtils.smoothstep(g, 0.68, 1) * T.MathUtils.smoothstep(1 - a, 0.52, 0.94);
      mesh.scale.setScalar(adult.metres * amount); show();
    },
    detail(l) { level = l; show(); },
  };
}

export default {
  /** Wicked colours, linear, on the colours of the drawing: dark wet red-brown, nearly black at the roots */
  wicked: { /* parted lips */ grin: 0.17, tone: [0.13, 0.062, 0.055], blot: 0.25, mane: [[0.011, 0.004, 0.004], [0.16, 0.036, 0.013]],
    /** Bare skin turns grey-brown, the locks stand off wildly */
    bare: [0.165, 0.112, 0.093], wild: 0.042 },
  /** Everything else he does on his knuckles, grown up as well */
  /** Hair in thin strands, matt bare skin */
  /* fewer layers of short fur, more locks */ mouth: true, fibres: true, layers: { high: 4 }, fray: 0.9, matt: 0.6,
  /* his lips meet as modelled, and part to bare the teeth */ press: 0, hands: true, /* share of his many locks at medium and low quality */ thin: 0.7, stands: ['carry', 'throw', 'punch', 'kick', 'block', 'hit', 'build'],
  /** The good one wears two blossoms above his left ear, the wicked adult wears the necklace */
  build: (o) => { const size = (g) => 0.16 + 0.78 * g, l = [necklace(o), blossoms(o, { places: [{ at: 'earL', off: [0, 0.62, 0.4], look: [0.62, 0.3, 0.72], turn: 0.3, size: 1 }], size, colours: ['#f2cf4a', '#fbe690', '#e0962c'] }), blossoms(o, { places: [{ at: 'earL', off: [0.1, 0.24, 0.47], look: [0.75, 0, 0.66], turn: 1.1, size: 0.72 }], size })]; return Object.fromEntries(['grow', 'align', 'detail'].map((n) => [n, (...a) => l.forEach((b) => b[n]?.(...a))])); },
  actions: {
    sit: { rate: 5, up: ACTIONS_UP('sit'), quad: (t) => seat(1, { head: [0.3, S(t * 0.5) * 0.06, 0], smile: 0.5 }) },
    /** Sits down and eats out of his hand */
    eat: { len: ACTIONS.eat.len, rate: 9, up: ACTIONS_UP('eat'), quad: (t, o) => { const k = beat(t, 0, 4.9, 0.5), u = clamp(S((t - 0.6) * 2.6) * 0.8 + 0.5) * k; return seat(k, { pHR: hand([k, [0.1, 0.12, -0.05]], [u, mouth(o)]), head: [0.3 * k + 0.05 * S(t * 9) * u, -0.08 * u, -0.06 * u], jaw: u * (0.2 + 0.16 * S(t * 11)), smile: 0.6, lid: 0.12 + 0.3 * u, ear: 0.3, look: 1 - k * 0.8 }); } },
    /** Curls up on his belly, head on his arms */
    sleep: { rate: 2.5, up: ACTIONS_UP('sleep'), quad: (t) => { const b = S(t * 1.2); return four({ rise: -0.5 + b * 0.01, push: -0.12, hips: [-0.1, 0.12, 0.08], spine: [0.2, 0, 0], chest: [0.16, 0.06, 0], neck: [0.42, 0.12, 0.04], head: [0.1 - b * 0.015, 0.1, 0.12], pHL: [0.02, 0, -0.06], pHR: [-0.08, 0, -0.1], pFL: [0.36, 0], pFR: [0.36, 0], lid: 1, smile: 0.45, ear: -0.15, jaw: Math.max(0, b) * 0.05, look: 0, brow: 0.05 }); } },
    /** Reaches out with one hand, closes the fingers and lifts it up to his eyes */
    pickup: { len: ACTIONS.pickup.len, rate: 9, up: ACTIONS_UP('pickup'), quad: (t) => { const k = beat(t, 0, 1.7), l = beat(t, 0.8, 1.9); return four({ chest: [0.1 * k, 0, 0], neck: [0.25 * k, 0, 0], head: [0.2 * k, 0.1 * k, 0], rise: -0.12 * k, pHL: [-0.05 * k, 0], pHR: hand([k, [0.36, 0.03, -0.12]], [l, [0.3, 0.62, -0.1]]), look: 1 - k, brow: 0.4, smile: 0.5 }); } },
    wave: { len: ACTIONS.wave.len, rate: 11, up: ACTIONS_UP('wave'), quad: (t) => { const k = beat(t, 0, 3.2), w = S(t * 9); return four({ hips: [-0.3 * k, 0, 0], neck: [0.14 * k, 0, 0], head: [0.1 * k, 0, 0.14 * k], rise: -0.06 * k, pHL: [-0.05 * k, 0], pHR: hand([k, [-0.05, 1.45, 0.42 + w * 0.12]]), smile: 0.9, brow: 0.6, ear: 0.5, jaw: 0.14 * k }); } },
    /** Small ones have no tail to chase: he rolls round himself on his seat until he is giddy */
    chase: { len: 5.2, rate: 9, spin: (t) => clamp((t - 0.4) / 3.2) ** 2 * (3 - 2 * clamp((t - 0.4) / 3.2)) * Math.PI * 4, up: ACTIONS_UP('dance'), quad: (t) => { const k = beat(t, 0.1, 5.1, 0.4), s = beat(t, 0.5, 3.6, 0.4), e = beat(t, 3.6, 5.1, 0.4); return seat(k, { pFL: [0.5 * k, 0.3 * s], pFR: [0.5 * k, 0.3 * s], pHL: [-0.3 * k, 0.5 * s], pHR: [-0.3 * k, 0.5 * s], head: [0.2 * k - 0.2 * s, S(t * 5) * 0.12 * e, S(t * 5) * 0.28 * e], jaw: 0.35 * s, smile: 0.95, brow: 0.6, look: 0, gaze: [S(t * 6) * 0.6 * e, 0] }); } },
    /** The half-grown one shows off: a wild jump with both arms up, lands on his seat and acts as if he had meant to */
    leap: { len: 4, rate: 12, up: ACTIONS_UP('happy'), quad: (t) => { const c = beat(t, 0, 0.75, 0.3), u = t > 0.7 && t < 1.5 ? S((t - 0.7) / 0.8 * Math.PI) : 0, d = beat(t, 1.45, 3.9, 0.2), e = beat(t, 2.3, 3.9, 0.4), j = seat(d), f = four({ rise: -0.2 * c + 0.42 * u, hips: [-0.1 * c - 0.25 * u, 0, 0], pFL: [0.3 * u, 0.5 * u], pFR: [0.25 * u, 0.46 * u], pHL: [0.35 * u, 1.25 * u], pHR: [0.35 * u, 1.35 * u], head: [-0.15 * u - 0.25 * e, 0.4 * e, 0.08 * e], brow: 0.8 * d * (1 - e) + 0.3, lid: 0.12 + 0.3 * e, jaw: 0.4 * u, smile: 0.85 - 0.5 * d * (1 - e), look: 0.3, gaze: [0.5 * e, 0] }); for (const n of ['hips0', 'rise', 'push', 'spine0', 'neck0', 'head0', 'pFL0', 'pFR0', 'pHL0', 'pHR0']) f[n] += j[n]; return f; } },
    /** Habit: finds something small on the ground, turns it before his eyes, first one, then the other, and is delighted */
    breeze: { len: 6.2, rate: 6, up: (t) => up(ACTIONS.curious.pose(t, {})), quad: (t, o) => { const k = beat(t, 0, 6, 0.5), g = beat(t, 0.4, 1.5, 0.4), h = beat(t, 1.5, 5.4, 0.5), j = beat(t, 4.2, 5.8, 0.3), w = S(t * 1.8); return seat(k, { pHR: hand([k, [-0.2, 0, 0]], [g, [0.12, 0.02, 0]], [h, mouth(o, 0.24, 0.16 + 0.03 * S(t * 4), -0.04 * w)]), head: [0.3 * k + 0.25 * g - 0.04 * h, -0.1 * h, w * 0.2 * h], brow: 0.75 * k, smile: 0.35 + 0.6 * j, jaw: 0.25 * j, ear: 0.7 * k, look: 1 - k, gaze: [-0.2 * h, 0.05 * h - 0.4 * g] }); } },
    /** Habit: parts the hair on his arm, looks closely, and scratches his head over it */
    groom: { len: 5.6, rate: 7, up: (t) => up(ACTIONS.curious.pose(t, {})), quad: (t, o) => { const k = beat(t, 0, 5.4, 0.5), a = beat(t, 0.4, 2.8, 0.4), b = beat(t, 2.9, 5.2, 0.4), w = S(t * 15), y = (12 - o.size) / 10; return seat(k, { pHL: hand([k, [-0.3, 0, 0]], [a, [0.12, 0.42, -0.1]]), pHR: hand([k, [-0.3, 0, 0]], [a, [0.12 + w * 0.02, 0.5, -0.36 - 0.24 * y]], [b, [-0.28, 1.0 + 0.4 * y + w * 0.04, 0.06]]), head: [0.3 * k + 0.2 * a - 0.12 * b, 0.22 * a + 0.1 * b, 0.05 * a + 0.24 * b], neck: [0.3 * k, 0.12 * a, 0], brow: 0.4 * a + 0.8 * b, lid: 0.12 + 0.2 * b, smile: 0.5, look: 1 - k, gaze: [0.3 * a - 0.3 * b, -0.4 * a + 0.4 * b] }); } },
  },
};
function ACTIONS_UP(n) { return (t, o) => { const f = up(ACTIONS[n].pose(t, o)); f.plantF = 1; return f; }; }
