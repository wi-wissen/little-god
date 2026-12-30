// Shared geometry for the two advisors in close-up. All lengths are in bind space.
import * as T from 'three';
import { ss, clamp, lerp } from '../kit/random.js';
const { PI, sin, cos, min } = Math,
  tau = 2 * PI;
const v = (a) => new T.Vector3(...a),
  mix = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));
const dye = (s) => new T.Color('#' + s).toArray(),
  shade = (c, k) => c.map((x) => x * k);
const skin = dye('d68759'),
  hide = { kind: 1 };
const bone = (n) => [[n, 1]],
  join = (n, m, t) => [
    [n, 1 - t],
    [m, t],
  ],
  waist = bone('hips'),
  chest = bone('chest');
const trunk = (y) => (y > 1.05 ? join('spine', 'chest', ss(1.05, 1.15, y)) : join('hips', 'spine', ss(0.88, 1.01, y)));
const rows = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n, i));
const profile = (r, t) => {
  const a = clamp(t) * (r.length - 1),
    i = min(r.length - 2, Math.floor(a));
  return lerp(r[i], r[i + 1], a - i);
};
// Both costumes follow the same torso in bind space. d is the allowance for fabric.
export const torso = (a, y, d = 0) => {
  const t = clamp((1.36 - y) / 0.44);
  const x = profile([0.055, 0.128, 0.145, 0.145, 0.128, 0.111, 0.099, 0.098, 0.115, 0.14], t);
  const z = profile([0.056, 0.079, 0.095, 0.105, 0.106, 0.094, 0.084, 0.085, 0.098, 0.109], t);
  return [(x + d) * sin(a), y, 0.029 + (z + d) * cos(a)];
};
// Retarget both bind hands in their own palm basis. Millimetres from the wrist,
// with separate proximal, middle and distal lengths, and the thumb in opposition.
const digits = [
  [29, 90, 33, 21, 16, 0.08],
  [9, 94, 37, 23, 17, 0.01],
  [-10, 90, 34, 22, 16, -0.045],
  [-28, 82, 26, 17, 13, -0.125],
];
export function hands(source) {
  const result = { ...source };
  for (const S of ['L', 'R']) {
    const p = (n) => v(source[n + S].at),
      W = p('hand'),
      forward = p('f1a').lerp(p('f2a'), 0.5).sub(W).normalize();
    const side = p('f0a').sub(p('f3a'));
    side.addScaledVector(forward, -side.dot(forward)).normalize();
    const palm = forward.clone().cross(side);
    if (palm.x * (S === 'L' ? 1 : -1) > 0) palm.negate();
    function put(n, x, y, z) {
      result[n + S] = {
        ...source[n + S],
        at: W.clone()
          .addScaledVector(side, x / 1000)
          .addScaledVector(palm, y / 1000)
          .addScaledVector(forward, z / 1000)
          .toArray(),
      };
    }
    digits.forEach(([x, z, a, b, , drift], i) => {
      const f = 'f' + i;
      put(f + 'a', x, i === 3 ? 3 : 0, z);
      put(f + 'b', x + drift * a, 5, z + a);
      put(f + 'c', x + drift * (a + b), 10, z + a + b);
    });
    put('tha', 21, 4, 29);
    put('thb', 38, 12, 52);
    put('thc', 53, 19, 74);
  }
  return result;
}

function hand(s, J, S) {
  const pt = (n) => J[n + S].at,
    W = pt('hand'),
    B = bone('hand' + S),
    F = ['f0', 'f1', 'f2', 'f3', 'th'];
  s.ball(mix(pt('tha'), pt('thb'), 0.28), 0.015, shade(skin, 0.94), B, hide, 14);
  s.ball(W, 0.0235, shade(skin, 0.84), B, hide, 16);
  const mid = mix(pt('f1a'), pt('f2a'), 0.5),
    X = v(pt('f0a'))
      .sub(v(pt('f3a')))
      .normalize(),
    Z = v(mid).sub(v(W)).normalize(),
    Y = Z.clone().cross(X).normalize();
  if (Y.x * (S === 'L' ? 1 : -1) > 0) Y.negate();
  s.sheet(24, 12, (u, t) => {
    const a = u * tau,
      p = v(mix(W, mid, t * 1.04 - 0.04 + 0.058 * sin(a + 1.2) * t * t))
        .addScaledVector(X, cos(a) * profile([0.023, 0.03, 0.034, 0.037, 0.037, 0.022], t))
        .addScaledVector(Y, sin(a) * profile([0.022, 0.023, 0.022, 0.019, 0.015, 0.006], t));
    return [p.toArray(), shade(skin, 0.88 + 0.13 * sin(t * PI)), B, hide];
  });
  for (const [i, f] of F.entries()) {
    const thumb = i === 4,
      a = pt(f + 'a'),
      b = pt(f + 'b'),
      c = pt(f + 'c'),
      e = v(c)
        .addScaledVector(v(c).sub(v(b)).normalize(), (thumb ? 19 : digits[i][4]) / 1000)
        .toArray();
    const boneAt = (j) => f + 'abc'[j] + S,
      r = [0.0092, 0.0096, 0.009, 0.0077, 0.0118][i];
    const p = [
      mix(a, W, thumb ? 0.43 : 0.34),
      mix(a, W, 0.12),
      a,
      mix(a, b, 0.38),
      mix(a, b, 0.76),
      b,
      mix(b, c, 0.33),
      mix(b, c, 0.74),
      c,
      mix(c, e, 0.48),
      mix(c, e, 0.74),
      mix(c, e, 0.94),
      e,
    ];
    const widths = [1.03, 1.2, 1.04, 0.95, 0.92, 0.99, 0.89, 0.82, 0.83, 0.76, 0.68, 0.43, 0.06];
    s.tube(
      p,
      10,
      (t) => r * profile(widths, t),
      (t) => shade(skin, 0.83 + 0.17 * t),
      (t) => {
        const x = t * 12;
        return x < 3
          ? join('hand' + S, boneAt(0), ss(0.7, 3, x))
          : x < 7
            ? join(boneAt(0), boneAt(1), ss(4, 6, x))
            : join(boneAt(1), boneAt(2), ss(7, 9, x));
      },
      () => hide,
    );
    const tip = v(e).sub(v(c)).normalize(),
      normal = Y.clone().negate(),
      across = tip.clone().cross(normal).normalize();
    normal.crossVectors(across, tip);
    s.sheet(
      8,
      4,
      (u, t) => [
        v(mix(c, e, 0.28 + 0.56 * t))
          .addScaledVector(across, r * (u - 0.5) * sin(0.28 + 2.55 * t))
          .addScaledVector(normal, r * (0.83 - 0.17 * t - 0.47 * (u - 0.5) ** 2))
          .toArray(),
        dye('e39b7e'),
        bone(boneAt(2)),
        hide,
      ],
      false,
    );
  }
}
export function arm(s, J, S) {
  const at = (n) => J[n + S].at,
    A = at('arm'),
    E = at('fore'),
    W = at('hand'),
    a = bone('arm' + S),
    b = bone('fore' + S);
  const path = [...rows(12, (t) => mix(A, E, t)), ...rows(10, (t) => mix(E, W, t)).slice(1)];
  const armRadius = [
    0.054, 0.055, 0.054, 0.052, 0.05, 0.048, 0.047, 0.045, 0.043, 0.041, 0.039, 0.038, 0.038, 0.038, 0.039, 0.038, 0.035, 0.032, 0.03, 0.028, 0.026, 0.024,
    0.022,
  ];
  s.tube(
    path,
    24,
    (t) => profile(armRadius, t),
    (t) => shade(skin, 0.88 + 0.13 * sin(PI * t * 1.72) - 0.09 * ss(14, 17, 22 * t)),
    (t) => join('arm' + S, 'fore' + S, ss(10, 14, 22 * t)),
    () => hide,
  );
  s.ball(A, 0.054, shade(skin, 0.88), a, hide, 24);
  s.ball(E, 0.034, shade(skin, 0.88), b, hide, 20);
  hand(s, J, S);
}
export { dye, mix, shade, bone, join, trunk, rows, waist, chest, profile, skin, hide };
