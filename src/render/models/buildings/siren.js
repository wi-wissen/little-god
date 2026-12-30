// Marble singer. Local metres above the plinth, looking along +z. One side is modelled
// in a reflected frame so that the palms, folds and curls also have a back in close view.
import * as T from 'three';
import { unpack } from '../folk/scene/pack.js';
import { EYE, HEAD } from './siren.data.js';
import { lerp, ss } from '../../kit/random.js';

const { sin, cos, PI, abs, sqrt } = Math, TAU = 2 * PI;
const still = { vary: 0 };
let portrait;

export function singer(b, { surf, horn, S, C }) {
  const ivory = S('#f7e4c4', { evil: '#a29b90', r: .58 });
  const robe = S('#fff2d9', { evil: '#736e70', r: .68 });
  const hem = S('#eed5b0', { evil: '#5e5a5c' });
  const hair = S('#b28554', { evil: '#433b39', r: .52 });
  const lock = S('#c79d6d', { evil: '#584f47', r: .55 });
  const mouth = S('#58332d', { evil: '#332827', g: .24, e: .14 });
  const inlay = S('#563820', { evil: '#221d22' });
  const gold = S('#e6a337', { evil: '#b98346', r: .28, m: .42 });
  const add = (g, style, pos = [0, 0, 0], rot = undefined, scale = undefined) => b.add('soft', g, style, pos, rot, scale, still);
  const bead = (st, p, size, rot = undefined, n = 10) => add(new T.SphereGeometry(1, n, Math.ceil(n * .65)), st, p, rot, size);
  const line = (st, pts, width, n = 10, sides = 6) => add(horn(pts, typeof width === 'number' ? () => width : width, sides, n), st);
  const both = fn => { for (const s of [-1, 1]) b.in(undefined, undefined, [s, 1, 1], null, fn); };

  // Vertical pleats spread at the feet. A slower twist carries the folds around the hips.
  function skirt(a, t) {
    const fall = (1 - t) ** 2, fan = (1 - t) ** 9;
    const wave = 17 * a + .7 * sin(5 * a + t * 3) - 2.4 * t;
    const r = 1.73 + 1.27 * fall + 2.3 * fan + .64 * sin(t * PI)
      + (.185 + .23 * fall) * (1 - .68 * ss(.94, 1, t)) * (cos(wave) - .22 * cos(wave * 2));
    return [sin(a) * r - .34 * sin(t * PI), 18.46 * t + fan * (.13 + .12 * cos(wave)), .78 * cos(a) * r];
  }
  add(surf(136, 19, (u, t) => skirt(u * TAU, t)), robe);
  b.lod(() => {
    add(surf(136, 2, (u, v) => skirt(u * TAU, .006 + .007 * v)), gold, [0, 0, 0], undefined, [1.009, 1, 1.009]);
    both(() => {
      bead(ivory, [2.28, .31, 3.19], [.72, .49, .99], [.18, .27, 0]);
      for (let i = 0; i < 5; i++) bead(ivory, [1.99 + i * .265, .18, 4.12 - i * .14], [.17 - i * .012, .21 - .02 * i, .34], undefined, 7);
    });
  });
  // Waist, shoulders and neck, with the edge of the tunic cut into a V.
  const chest = t => 1.68 + .68 * ss(.12, .65, t) - .42 * ss(.78, 1, t);
  // Fullness follows the front of the bodice only. The crossed bands sit on that same surface.
  const bodice = (a, t) => {
    const front = Math.max(0, cos(a));
    const arch = .98 * ss(.14, .56, t) * (1 - ss(.61, 1, t));
    return (1.26 + .39 * ss(.12, .54, t) - .7 * ss(.65, 1, t)) * cos(a)
      + front * (.34 * ss(.2, .75, t) + arch * (.86 - .14 * cos(a * 6)));
  };
  const neckline = a => 23.28 - 1.48 * Math.max(0, 1 - abs(sin(a))) * Math.max(0, cos(a));
  add(surf(48, 12, (u, t) => {
    const a = u * TAU, y = lerp(18.35, neckline(a), t), k = (y - 18.35) / 4.93, fold = 1 + .037 * cos(16 * a + 1.4 * t);
    return [chest(k) * sin(a) * fold, y, bodice(a, k) * fold];
  }), robe);
  bead(ivory, [0, 22.49, .19], [2.67, .91, 1.31], undefined, 24);
  add(surf(32, 12, (u, t) => {
    const a = u * TAU, r = 1 - ss(.18, .57, t) + .27 * ss(.65, 1, t);
    return [(.76 + 1.5 * r) * sin(a), 21.3 + 4.45 * t, (.78 + .7 * r) * cos(a) + .42 - .63 * t];
  }), ivory);
  add(surf(40, 4, (u, t) => [1.99 * sin(u * TAU), 18.21 + t * .4, 1.61 * cos(u * TAU)]), gold);
  both(() => {
    // The upper arms reach down and out, the forearms turn forward towards approaching people.
    line(ivory, [[1.38, 22.53, .32], [2.42, 22.35, .57], [3.3, 21.1, 1.14], [4.57, 19.95, 2.45],
      [5.36, 20.01, 2.95], [6.8, 20.69, 4.1], [8.21, 21.36, 5.34]],
    t => .89 - .46 * t + .13 * sin(t * PI * 3), 24, 14);
    bead(ivory, [2.04, 22.35, .39], [1, .99, .94], undefined, 14);
    b.in([8.08, 21.32, 5.22], [0, -.75, .32], undefined, null, () => {
      bead(ivory, [.65, 0, 0], [1, .34, .77], [0, 0, -.09], 14);
      line(ivory, [[.15, 0, -.22], [.41, .18, -.67], [.91, .55, -.88], [1.32, .68, -.94]],
        t => .32 * (1 - .57 * t) * (1 - ss(.88, 1, t)), 9, 8);
      for (let i = 0; i < 4; i++) {
        const z = .32 * (i - 1.5), x = [2.61, 2.75, 2.6, 2.28][i];
        line(ivory, [[1.01, -.03, z], [1.71, -.04, z * 1.14], [x - .3, .1, z * 1.36], [x, .36 - .04 * i, z * 1.48]],
          t => (.199 - i * .013) * (1 - .25 * t) * sqrt(1 - ss(.84, 1, t)), 8, 7);
      }
      add(new T.TorusGeometry(.435, .065, 6, 16), gold, [-.15, 0, 0], [0, PI / 2, 0]);
    });
    // The stole loops over the elbow, returning down the back in the same folds.
    const drape = (u, v) => {
      const t = u * PI, reach = sin(t), pleat = sin(4.5 * TAU * reach + .58 * sin(v * PI));
      const x = lerp(.93, 5.13 + 1.65 * reach, v ** (1.1 + 1.1 * reach));
      const y = lerp(18.85 - reach * 12.5, 19.83 + .86 * reach, v)
        - (2.7 + 3.14 * reach) * sin(v * PI) + .7 * ss(.91, 1, v);
      const z = lerp(-.36, 2.78 + 1.38 * reach, v ** 1.65)
        + cos(t) * (.98 + .38 * sin(v * PI) + .07 * pleat + .22 * pleat * sin(v * PI));
      return [x, y + .14 * pleat, z];
    };
    add(surf(56, 16, drape), hem);
    b.lod(() => {
      for (const u of [0, 1]) line(gold, Array.from({ length: 10 }, (_, j) => drape(u, j / 9)), .058, 14);
      // A folded edge over the arm connects the front and back of the stole.
      add(surf(16, 8, (u, t) => {
        const a = u * PI;
        return [5 + 1.83 * t - .23 * cos(a), 20.03 + .83 * t + sin(a) * (.68 + .11 * cos(5 * PI * t)),
          2.81 + 1.4 * t + cos(a) * .81];
      }), hem);
    });
    bead(gold, [1.81, 23.09, 1.2], [.42, .42, .21], [-.46, .22, 0]);
    bead(C.lamp, [1.84, 23.19, 1.38], [.21, .22, .12]);
  });
  // Overlapping bands wrap from each shoulder to the opposite hip.
  for (const s of [-1, 1]) {
    const sash = (u, t) => {
      const w = (u - .5) * (1.43 - .92 * t);
      const a = (2 * t - 1) * 1.07 + w * .53;
      const y = lerp(18.14, 23.21, t) - w * .72, k = (y - 18.35) / 4.93;
      const lift = .14 + .09 * cos(u * 4 * PI) + (s === 1 ? .26 : 0) * sin(t * PI);
      return [s * (chest(k) + lift) * sin(a), y, bodice(a, k) + lift * cos(a)];
    };
    add(surf(12, 16, sash), s === 1 ? robe : hem);
    b.lod(() => line(gold, Array.from({ length: 14 }, (_, j) => sash(0, j / 13)), .042, 16));
  }

  // The head is a still from the existing character rig. The builder batches the
  // sculpt and the eyes with the folds, without a skinned mesh per monument.
  b.in([0, 26.26, -.28], [-.59, .075, -.045], undefined, null, () => {
    const { face, lashes, maw, teeth } = portrait ??= unpack(Uint8Array.from(atob(HEAD), c => c.charCodeAt(0)).buffer);
    const scale = 16.65, mask = face.attributes.uv;
    b.add('soft', face, ivory, undefined, undefined, scale, { vary: 0, tone: (_, i) => {
      const lip = mask.getX(i), brow = mask.getY(i), shade = 1 - .86 * brow;
      return [[shade * (1 - .22 * lip), shade * (1 - .54 * lip), shade * (1 - .57 * lip)], shade * (1 - .42 * lip)];
    } });
    b.lod(() => {
      add(lashes, inlay, undefined, undefined, scale);
      add(maw, mouth, undefined, undefined, scale);
      add(teeth, ivory, undefined, undefined, scale);
      both(() => {
        line(hair, [[.23, .56, 1.48], [.45, .63, 1.45], [.78, .65, 1.218], [1, .59, .95], [1.12, .46, .52]],
          t => .075 * ss(0, .14, t) * (1 - t ** 2) + .008, 15);
        const [x, y, z, r] = EYE;
        b.in([x * scale, y * scale, z * scale], [-.132, -.04, 0], r * scale, null, () => {
          bead(C.white, [0, 0, 0], [1, 1, 1], undefined, 14);
          bead(inlay, [0, 0, .918], [.48, .48, .14]);
          bead(C.white, [.11, .13, 1.02], [.08, .08, .035], undefined, 6);
        });
      });
    });
    bead(hair, [0, .47, -.55], [1.81, 1.94, 1.71], undefined, 20);
    bead(hair, [0, 2.1, -1.33], [1.52, 1.2, 1.22], undefined, 16);
    both(() => {
      line(hair, [[1.42, .53, .63], [1.65, -.47, .28], [1.58, -1.02, -.35],
        [1.03, -1.31, -.94], [.21, -1.19, -1.39]], t => .34 + .09 * sin(t * PI), 12, 8);
      // Swept waves gather under a circlet. Loose ringlets frame the cheeks.
      for (let j = 0; j < 5; j++) {
        const k = j * .25;
        line(j % 2 ? hair : lock, [[-.13, 1.44 + k, 1.23 - k], [.65, 1.72 + .62 * k, 1.27 - k],
          [1.31 + .26 * k, 1.25 + .64 * k, .91 - .86 * k], [1.67 + .21 * k, .71 + .21 * k, .56 - k],
          [1.68, -.42 + .56 * k, -.52 - .77 * k], [1.06, -.69 + .77 * k, -1.62 - .42 * k], [0, .3 + .8 * k, -2.02]],
        t => .305 + .052 * sin(19 * t + k), 20, 8);
      }
      line(lock, [[.37, 1.55, 1.28], [1.11, 1.32, 1.22], [1.55, .66, .76], [1.35, .26, 1.03],
        [1.66, -.43, .76], [1.28, -1, 1.13], [1.54, -1.45, 1.04], [1.19, -1.86, .86], [1.32, -2.15, .95]],
      t => .29 * (1 - t ** 2) + .017, 30, 8);
      b.lod(() => {
        line(gold, [[1.86, .11, -.67], [1.73, 1.19, -.58], [1.04, 2.25, -.59], [0, 2.47, -.56]], .094, 16);
        for (let i = 0; i < 6; i++) {
          const a = TAU * i / 6;
          bead(gold, [1.8 + .17 * sin(a), 1.08 + .26 * cos(a), .77 - .17 * sin(a)], [.115, .24, .12], [0, .5, -a], 7);
        }
        bead(C.lamp, [1.91, 1.08, .85], [.15, .15, .15]);
      });
    });
    b.lod(() => {
      for (let i = -3; i <= 3; i++) {
        const x = .37 * i, r = sqrt(1 - (x / 1.63) ** 2);
        line(i % 2 ? lock : hair, Array.from({ length: 12 }, (_, j) => {
          const a = j * .34;
          return [x + .16 * sin(3 * a), 2.09 + 1.23 * r * sin(a), -1.23 + 1.19 * r * cos(a)];
        }), .245, 16);
      }
    });
  });
}
