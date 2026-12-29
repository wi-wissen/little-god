// What docs/kampagne/heimkehr needs in lands 5 and 6: an easel for the hand, the house with the red roof, a swing in an oak, a gallery with a
// picture that was cut off, a stand with bread, raw backs of houses, a ledge before a lantern, barrels at a well, the ground of a wonder.

import { ball, CREAM, cos, DARK, disc, flat, gem, GLOW, grid, lathe, limb, make, PALE, PI, RED, ROPE, sin, slab, STONE, taper, WOOD } from './kit.js';

/** Easel with one canvas towards +z. variant 0: begun, only a sky and a tree. 1: done, a small house with a red roof, its window, and two children on a swing. */
export const relic_easel = (variant = 0) => make(520 + variant, { k: 0.8 }, (b) => {
  for (const s of [-1, 1]) b.pole([s * 0.52, 0, 0.12], [s * 0.1, 2.05, -0.16], 0.04, WOOD, { n: 5 });
  b.pole([0, 0, -0.85], [0, 1.95, -0.2], 0.04, WOOD, { n: 5 }); b.wood(1.3, 0.07, 0.16, [0, 0.72, 0.06], undefined, WOOD);
  b.at([0, 0.76, 0.05], [-0.13, 0, 0], () => {
    const w = 1.25, h = 1.05; let z = 0.036; const put = (pts, c) => { z += 0.004; b.add('detail', flat(pts), c, [0, 0, z], undefined, 1, { jitter: 0.02 }); }, blob = (x, y, r, c) => { z += 0.003; b.add('detail', disc(9), c, [x, y, z], undefined, r, { jitter: 0.02 }); };
    b.wood(w + 0.1, h + 0.1, 0.05, [0, h / 2, 0], undefined, PALE); put([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], ['#fbf3df']);
    put([[-0.56, 0.36], [0.56, 0.4], [0.56, 0.98], [-0.56, 0.98]], ['#a9d3e2']); if (variant) put([[-0.56, 0.08], [0.56, 0.08], [0.56, 0.42], [0, 0.46], [-0.56, 0.38]], ['#9cb85a']);
    // The oak on the left
    put([[-0.36, 0.28], [-0.27, 0.28], [-0.29, 0.6], [-0.34, 0.6]], ['#6b4a35']); for (const [x, y, r, c] of [[-0.32, 0.72, 0.17, '#c4566f'], [-0.44, 0.64, 0.11, '#d9718a'], [-0.2, 0.65, 0.12, '#e98fa6'], [-0.3, 0.83, 0.1, '#ef9fb3']]) blob(x, y, r, [c]);
    if (!variant) return;
    // The house, its roof and the window
    put([[0.08, 0.36], [0.44, 0.36], [0.44, 0.6], [0.08, 0.6]], ['#f6ead2']); put([[0.02, 0.58], [0.5, 0.58], [0.26, 0.82]], ['#d8432f']); put([[0.2, 0.44], [0.3, 0.44], [0.3, 0.54], [0.2, 0.54]], ['#ffb35a']); put([[0.34, 0.36], [0.41, 0.36], [0.41, 0.52], [0.34, 0.52]], ['#7a4c2b']);
    // The swing with both of them
    for (const x of [-0.26, -0.1]) put([[x, 0.3], [x + 0.012, 0.3], [x + 0.012, 0.62], [x, 0.62]], ['#7a4c2b']); put([[-0.28, 0.28], [-0.07, 0.28], [-0.07, 0.31], [-0.28, 0.31]], ['#7a4c2b']);
    for (const [x, c] of [[-0.225, '#d8503f'], [-0.13, '#3f77a3']]) { put([[x - 0.035, 0.31], [x + 0.035, 0.31], [x + 0.022, 0.42], [x - 0.022, 0.42]], [c]); blob(x, 0.45, 0.032, ['#e8b98c']); }
  });
  b.at([0.95, 0, 0.7], 0, () => { b.add('detail', disc(9), PALE, [0, 0.5, 0], [-PI / 2, 0, 0], 0.26); b.add('detail', lathe([[0.26, 0.44], [0.26, 0.5]], 9), WOOD); for (let i = 0; i < 3; i++) { const a = i * 2.1; b.pole([cos(a) * 0.22, 0, sin(a) * 0.22], [cos(a) * 0.15, 0.46, sin(a) * 0.15], 0.028, WOOD, { n: 4 }); b.add('detail', lathe([[0, 0], [0.07, 0], [0.08, 0.12], [0, 0.11]], 7), [['#d8432f'], ['#5f8a34'], ['#3f77a3']][i], [cos(a) * 0.13, 0.5, sin(a) * 0.13]); } });
});

/** Small house with a roof as red as a poppy, its door and window towards +z; as high as an oak hides. */
export const redhut = () =>
  make(523, { k: 1 }, (b) => {
    const plaster = ['#fff0ce'],
      tile = ['#d6422b'],
      teal = ['#367776'],
      rim = ['#922f24'];
    const paint = (pts, c, z) => b.add('detail', flat(pts), c, [0, 0, z]);
    const strip = (x, y, w, h, c, z) =>
      paint(
        [
          [x, y],
          [x + w, y],
          [x + w, y + h],
          [x, y + h],
        ],
        c,
        z
      );
    b.add('stone', taper(3.77, 0.61, 3.38, 0.966), STONE, [0, -0.46, 0]);
    b.add('wall', taper(3.4, 1.98, 3, 1), plaster, [0, 0.11, 0]);
    // Face the gable and put the door on the right, as the children painted them.
    for (const s of [-1, 1]) {
      for (const z of [-1.5, 1.5]) b.wood(0.165, 2, 0.17, [s * 1.656, 1.115, z], undefined, DARK);
      b.add(
        'detail',
        slab(
          [
            [-1.71, 2.035],
            [1.71, 2.035],
            [0, 3.512],
          ],
          0.135
        ),
        plaster,
        [0, 0, s * 1.439]
      );
      b.wood(3.579, 0.161, 0.195, [0, 2.047, s * 1.51], undefined, DARK);
      // Overlapping tile courses with a shadow line at each lip.
      for (let i = 0; i < 5; i++) {
        const t = (i + 0.5) / 5;
        b.add('roof', taper(0.613, 0.137, 3.829, 1), i % 2 ? tile : ['#ea5132'], [s * t * 2.087, 3.524 - t * 1.738, 0], [0, 0, -s * 0.695]);
      }
      b.wood(2.844, 0.16, 0.16, [s * 1.055, 2.648, 1.927], [0, 0, -s * 0.695], rim);
      b.at([s * 1.711, 1.19, 0], [0, (s * PI) / 2, 0], () => {
        strip(-0.49, -0.425, 0.98, 0.85, DARK, 0.015);
        strip(-0.405, -0.337, 0.81, 0.674, ['#f5ba66'], 0.03);
        strip(-0.029, -0.349, 0.058, 0.698, DARK, 0.042);
        strip(-0.412, -0.037, 0.824, 0.074, DARK, 0.054);
        strip(-0.61, -0.511, 1.22, 0.105, teal, 0.06);
      });
      b.wood(0.288, 0.839, 0.083, [-0.429 + s * 0.641, 1.244, 1.578], [0, s * 0.27, 0], teal);
      for (const y of [0.98, 1.519]) strip(-0.56 + s * 0.641, y, 0.26, 0.075, PALE, 1.666);
    }
    b.wood(0.278, 0.202, 3.987, [0, 3.597, 0], undefined, rim);
    b.add('stone', taper(0.494, 1.333, 0.536, 0.89), STONE, [-1.047, 2.371, -0.669]);
    b.wood(0.637, 0.168, 0.67, [-1.047, 3.726, -0.669], undefined, rim);
    b.wood(0.175, 0.992, 0.18, [0, 2.977, 1.555], undefined, DARK);
    b.add('detail', disc(12), teal, [0, 2.617, 1.671], undefined, 0.339);
    b.add('detail', disc(12), GLOW, [0, 2.617, 1.686], undefined, 0.243);
    strip(-0.027, 2.372, 0.054, 0.49, DARK, 1.692);
    strip(-0.242, 2.589, 0.484, 0.052, DARK, 1.697);
    // Planked door, a small brass latch and a stone threshold.
    b.wood(0.977, 1.636, 0.166, [0.95, 0.956, 1.538], undefined, DARK);
    for (let i = 0; i < 5; i++) strip(0.56 + i * 0.159, 0.159, 0.15, 1.476, i % 2 ? ['#a45932'] : ['#b86839'], 1.636);
    for (const y of [0.394, 1.371]) strip(1.045, y, 0.307, 0.083, DARK, 1.65);
    b.add('shine', gem(), ['#efb23a'], [0.698, 0.904, 1.685], undefined, 0.082);
    b.add('stone', taper(1.174, 0.205, 0.582, 0.968), STONE, [0.953, -0.048, 1.811]);
    b.wood(1.02, 0.898, 0.13, [-0.429, 1.258, 1.543], undefined, DARK);
    strip(-0.845, 0.902, 0.843, 0.702, ['#ffcb71', '#ff9d42'], 1.628);
    strip(-0.453, 0.892, 0.058, 0.737, DARK, 1.639);
    strip(-0.854, 1.202, 0.855, 0.061, DARK, 1.643);
    b.wood(1.142, 0.202, 0.301, [-0.425, 0.771, 1.674], undefined, teal);
    b.good(() => {
      for (let i = 0; i < 4; i++) b.flower([-0.825 + i * 0.247, 0.845, 1.681], 0.112);
    }, [-0.425, 0.789, 1.646]);
  });

/** A board on two ropes: it hangs from a bough 2.1 m above it. variant 1: torn off, the ropes lie in the grass. */
export const treeswing = (variant = 0) => make(524 + variant, { k: 0.8 }, (b) => {
  b.wood(1.0, 0.07, 0.34, [0, variant ? 0.09 : 0.035, 0], variant ? [0.06, 0.35, 0.05] : undefined, PALE);
  for (const s of [-1, 1]) {
    if (variant) b.add('detail', limb([[s * 0.4, 0.13, 0], [s * 0.75, 0.05, 0.4 * s], [s * 0.5, 0.05, 0.95], [s * 1.15, 0.05, 0.8 + s * 0.3], [s * 1.5, 0.04, 0.3]], 0.026, 12, 4), ROPE);
    else { b.pole([s * 0.42, 0.03, 0], [s * 0.42, 2.12, 0], 0.024, ROPE, { n: 4, thin: 1 }); b.add('detail', ball(5, 3), ROPE, [s * 0.42, 0, 0], undefined, 0.05); }
  }
  if (!variant) b.pole([-1.35, 2.0, -0.5], [0.7, 2.2, 0.1], 0.08, DARK, { n: 6, thin: 0.6 });
});

/** Wall of a gallery, 5 m wide, pictures towards +z. The one in the middle ends in a slanting cut, right behind the wrist of who was painted there. */
export const gallery = () =>
  make(526, { k: 1 }, (b) => {
    b.add('stone', taper(5.4, 0.3, 1.5, 0.97), STONE);
    b.wood(5, 2.9, 0.22, [0, 1.75, -0.2], undefined, ['#efe2c6']);
    for (const x of [-2.55, 2.55]) b.pole([x, 0.2, 0.42], [x, 3.25, 0.42], 0.09, RED, { n: 4 });
    for (const x of [-2.55, 2.55]) b.pole([x, 0.2, -0.3], [x, 3.4, -0.3], 0.1, RED, { n: 4 });
    for (const [s, y, r] of [
      [1, 3.42, 0.32],
      [-1, 3.42, -0.32],
    ])
      b.wood(5.9, 0.1, 1.0, [0, y, s * 0.42 - 0.1], [r, 0, 0], ['#3c5a6e']);
    b.wood(6, 0.14, 0.2, [0, 3.58, -0.1], undefined, ['#2f4757']);
    const gilt = ['#efb645'],
      ink = ['#362635'],
      buff = ['#ffe7aa'],
      sea = ['#30697a'];
    b.wood(5.53, 0.216, 1.3, [0, 0.247, -0.01], undefined, DARK);
    b.wood(5.85, 0.117, 0.17, [0, 3.239, 0.773], undefined, gilt);
    b.wood(5.37, 0.159, 0.4, [0, 0.748, 0.026], undefined, RED);
    for (const s of [-1, 1]) {
      const x = s * 2.554;
      b.add('stone', taper(0.44, 0.487, 0.47, 0.819), STONE, [x, 0.209, 0.428]);
      b.wood(0.471, 0.161, 0.499, [x, 3.094, 0.409], undefined, gilt);
      b.wood(0.752, 0.132, 0.17, [s * 2.321, 2.947, 0.427], [0, 0, -s * 0.68], undefined, RED);
      b.add(
        'detail',
        lathe(
          [
            [0.061, 0],
            [0.162, 0.112],
            [0.162, 0.31],
            [0.051, 0.418],
            [0.021, 0.7],
          ],
          4
        ),
        GLOW,
        [s * 2.086, 2.564, 0.531]
      );
      b.add('shine', gem(), gilt, [s * 2.086, 2.551, 0.531], undefined, [0.103, 0.139, 0.103]);
    }
    // Each panel has its own ground, gilded inner edge and a painted horizon.
    const frame = (x, w, h, fn) =>
      b.at([x, 1.055, -0.043], 0, () => {
        b.wood(w + 0.173, h + 0.173, 0.127, [0, h / 2, 0], undefined, DARK);
        let z = 0.075;
        const put = (pts, c) => b.add('detail', flat(pts), c, [0, 0, (z += 0.004)], undefined, 1, { jitter: 0 });
        const dot = (px, py, r, c, n = 8) => b.add('detail', disc(n), c, [px, py, (z += 0.004)], undefined, r, { jitter: 0 });
        const rect = (a, y, d, l, c) =>
          put(
            [
              [a, y],
              [a + d, y],
              [a + d, y + l],
              [a, y + l],
            ],
            c
          );
        rect(-w / 2 - 0.045, -0.045, w + 0.09, h + 0.09, gilt);
        fn(put, dot, rect);
      });
    // The red beard and the green coast.
    for (const s of [-1, 1])
      frame(1.717 * s, 1.115, 1.366, (put, dot, rect) => {
        const coat = s < 0 ? ['#394c78'] : ['#348375'],
          hair = s < 0 ? ['#bc4a28'] : ink;
        rect(-0.56, 0, 1.12, 1.366, s < 0 ? ['#72a2b9'] : ['#e79985']);
        dot(0, 0.904, 0.397, buff, 8);
        put(
          [
            [-0.556, 0],
            [-0.556, 0.718],
            [-0.298, 0.546],
            [0.29, 0.56],
            [0.556, 0.773],
            [0.556, 0],
          ],
          sea
        );
        put(
          [
            [-0.512, 0],
            [-0.426, 0.553],
            [0, 0.793],
            [0.426, 0.553],
            [0.512, 0],
          ],
          coat
        );
        dot(0, 0.957, 0.269, hair);
        dot(0, 0.892, 0.199, ['#f5bb85']);
        if (s < 0)
          put(
            [
              [-0.219, 0.883],
              [0, 0.796],
              [0.219, 0.883],
              [0.16, 0.553],
              [0, 0.388],
              [-0.16, 0.553],
            ],
            hair
          );
        else
          put(
            [
              [-0.228, 1.065],
              [0.234, 1.011],
              [0.32, 0.442],
              [0.145, 0.662],
              [0.084, 0.978],
            ],
            hair
          );
        for (const q of [-1, 1]) {
          rect(q * 0.076 - 0.045, 0.91, 0.078, 0.028, ink);
          put(
            [
              [q * 0.302, 0.595],
              [0, 0.226],
              [0, 0.14],
              [q * 0.381, 0.567],
            ],
            gilt
          );
        }
        dot(0, 0.196, 0.071, buff, 5);
      });
    frame(0, 1.715, 1.764, (put, dot, rect) => {
      rect(-0.859, 0, 1.718, 1.764, ['#704435']);
      // The sloping cut runs along x = 0.24 + y * 0.24, exactly at the wrist.
      put(
        [
          [-0.859, 0],
          [0.24, 0],
          [0.664, 1.764],
          [-0.859, 1.764],
        ],
        ['#de8661']
      );
      dot(-0.336, 1.237, 0.444, gilt, 11);
      dot(-0.336, 1.237, 0.386, buff, 11);
      put(
        [
          [-0.859, 0],
          [-0.859, 0.855],
          [-0.615, 1.038],
          [-0.002, 0.567],
          [0.341, 1.246],
          [0.496, 1.094],
          [0.24, 0],
        ],
        sea
      );
      put(
        [
          [-0.827, 0],
          [-0.726, 0.852],
          [-0.484, 1.084],
          [-0.14, 1.107],
          [0.084, 0.774],
          [0.143, 0],
        ],
        ink
      );
      put(
        [
          [-0.45, 0],
          [-0.704, 0.843],
          [-0.552, 1.028],
          [0.079, 0.275],
          [0.091, 0],
        ],
        RED
      );
      dot(-0.324, 1.252, 0.242, ['#b97857'], 10);
      put(
        [
          [-0.584, 1.159],
          [-0.614, 1.409],
          [-0.434, 1.581],
          [-0.219, 1.54],
          [-0.054, 1.396],
          [-0.46, 1.348],
        ],
        CREAM
      );
      put(
        [
          [-0.53, 1.252],
          [-0.369, 1.135],
          [-0.115, 1.179],
          [-0.144, 0.905],
          [-0.289, 0.769],
          [-0.514, 0.95],
        ],
        CREAM
      );
      rect(-0.521, 1.372, 0.427, 0.06, gilt);
      rect(-0.366, 1.267, 0.103, 0.034, ink);
      rect(-0.184, 1.267, 0.081, 0.034, ink);
      put(
        [
          [-0.179, 1.069],
          [-0.119, 0.751],
          [0.316, 0.855],
          [0.29, 1.054],
        ],
        ink
      );
      put(
        [
          [0.23, 0.842],
          [0.309, 0.858],
          [0.292, 1.054],
          [0.19, 1.053],
        ],
        gilt
      );
      put(
        [
          [0.304, 0.88],
          [0.4512, 0.88],
          [0.486, 1.025],
          [0.285, 1.025],
        ],
        ['#db936b']
      );
      put(
        [
          [0.24, 0],
          [0.257, 0],
          [0.681, 1.764],
          [0.664, 1.764],
        ],
        buff
      );
    });
  });

/** Stand with bread: a table under a striped cloth, loaves, a basket. Towards +z. */
export const breadstand = () => make(527, { k: 1 }, (b) => {
  for (const x of [-1.2, 1.2]) { b.pole([x, 0, -0.55], [x, 2.3, -0.55], 0.06, WOOD); b.pole([x, 0, 0.65], [x, 2.0, 0.65], 0.06, WOOD); }
  for (let i = 0; i < 6; i++) b.add('detail', grid(1, 3, (u, v) => [-1.35 + (i + u) * 0.45, 2.36 - v * 0.42 - 0.1 * sin(v * PI), -0.7 + v * 1.6]), i % 2 ? CREAM : ['#e0503c']);
  b.wood(2.5, 0.09, 0.95, [0, 0.92, 0.05], undefined, PALE); for (const x of [-1.05, 1.05]) b.wood(0.1, 0.9, 0.8, [x, 0.45, 0.05], undefined, WOOD);
  for (let i = 0; i < 7; i++) b.add('detail', ball(8, 5), [i % 2 ? '#c98545' : '#d99a55'], [-0.9 + (i % 4) * 0.52, 1.05 + (i > 3 ? 0.12 : 0), i > 3 ? 0.02 : 0.25], [0, 0.3 * i, 0], [0.25, 0.13, 0.16]);
  b.at([1.75, 0, 0.5], 0, () => { b.add('detail', lathe([[0.26, 0], [0.38, 0.4], [0.34, 0.4], [0.24, 0.06]], 9), ['#c48b4e']); for (let i = 0; i < 4; i++) b.add('detail', ball(7, 4), ['#d99a55'], [cos(i * 1.6) * 0.16, 0.4, sin(i * 1.6) * 0.16], [0, i, 0], [0.2, 0.1, 0.12]); });
});

/** Back of a splendid house: 9 m of boards. variant 0: raw, with a ladder and pots of paint, one strip done. 1: painted. */
export const housebacks = (variant = 0) => make(528 + variant, { k: 1, wobble: 0.02 }, (b) => {
  const tones = [['#e98fa6'], ['#7fb7c9'], ['#efc36a']];
  for (let h = 0; h < 3; h++) b.at([-3.1 + h * 3.1, 0, 0], 0, () => {
    const H = 3.2 + [0.3, 0, 0.5][h];
    for (let i = 0; i < 7; i++) { const raw = !variant && !(h === 2 && i > 3); b.wood(0.4, H, 0.1, [-1.26 + i * 0.42, H / 2, 0], undefined, raw ? (i % 3 ? ['#b08d62'] : ['#9d7a52']) : tones[h]); }
    b.wood(3, 0.12, 0.7, [0, H + 0.1, -0.1], [0.25, 0, 0], ['#3c5a6e']); if (!variant) for (const y of [0.7, 2.3]) b.wood(2.9, 0.12, 0.06, [0, y, 0.08], undefined, DARK);
    b.wood(0.9, 0.8, 0.12, [0, 1.8, 0.05], undefined, variant ? ['#ffe6b0', '#ffb35a'] : DARK); if (variant) for (const s of [-1, 1]) b.wood(0.4, 0.86, 0.06, [s * 0.68, 1.8, 0.1], undefined, ['#4f86a8']);
    for (const s of [-1, 1]) b.pole([s * 1.2, 0, -0.9], [s * 1.2, H * 0.85, -0.05], 0.06, DARK);
  });
  if (!variant) { b.at([2.2, 0, 0.75], [-0.18, 0, 0], () => b.ladder(3, 0.55)); for (let i = 0; i < 3; i++) b.add('detail', lathe([[0, 0], [0.17, 0], [0.19, 0.3], [0, 0.27]], 9), tones[i], [1 + i * 0.45, 0, 1.2 + 0.2 * (i % 2)]); }
});

/** A ledge of the coast: its top lies 3 m above its origin, its foot goes down into the sea. */
export const ledge = () => make(530, { k: 1 }, (b) => b.at([0, 3, 0], 0, () => {
  for (const [x, y, z, w, h, d, i] of [[0, -1.9, 0, 1.7, 1.95, 2.9, 1], [0.5, -3.4, 2.2, 1.9, 2.4, 2, 2], [0.6, -3.3, -2.3, 1.9, 2.3, 2.1, 3], [-1.2, -3.8, 0.4, 1.6, 2.2, 2.4, 4]]) b.rock([x, y, z], [w, h, d], i, ['#a89c86'], i * 0.7);
  for (let i = 0; i < 9; i++) b.tuft([-0.5 + 0.13 * i, -0.3 - 0.08 * (i % 3), -1.3 + i * 0.32], 0.22, 0.32, 6, i % 2 ? ['#7fa843'] : ['#93b852']);
}));

/** Well of two villages with four rain barrels. variant 0: grey with ash, 1: clean and full. 2: the barrels full of rain, a rope around the well, which is still grey. */
export const rainwell = (variant = 0) => make(531 + variant, { k: 1 }, (b) => {
  const clean = ['#6fc3dc'], ash = ['#7d7a78'], water = variant ? clean : ash;
  if (variant === 2) { const at = [[-1.7, 1.5], [1.6, 1.6], [1.6, -1.5], [-1.7, -1.6]]; at.forEach(([x, z], i) => { b.pole([x, 0, z], [x, 0.95, z], 0.05, WOOD, { n: 4 }); const [X, Z] = at[(i + 1) % 4]; b.rope([x, 0.85, z], [X, 0.85, Z], 0.12); }); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; b.add('stone', taper(0.62, 0.72, 0.42, 0.92), STONE, [cos(a) * 1.05, 0, sin(a) * 1.05], [0, PI / 2 - a, 0]); }
  b.add('shine', disc(16), variant === 1 ? clean : ash, [0, 0.5, 0], [-PI / 2, 0, 0], 0.95); for (const s of [-1, 1]) b.pole([s * 1.15, 0.5, 0], [s * 1.0, 2.5, 0], 0.08, WOOD);
  b.pole([-1.2, 2.2, 0], [1.2, 2.2, 0], 0.07, DARK, { n: 6 }); b.pole([0.15, 2.2, 0], [0.15, 1.1, 0], 0.018, ROPE, { n: 3 }); b.add('detail', lathe([[0, 0], [0.16, 0], [0.21, 0.32], [0.18, 0.32], [0, 0.05]], 9), ['#4f86b8'], [0.15, 0.8, 0]);
  for (const s of [-1, 1]) b.wood(2.9, 0.08, 0.9, [0, 2.62, s * 0.38], [s * 0.5, 0, 0], ['#8a5a4a']);
  for (const [x, z] of [[2.3, -1], [3.1, -0.4], [2.5, 0.4], [3.3, 0.7]]) b.at([x, 0, z], 0, () => {
    b.add('detail', lathe([[0.36, 0], [0.45, 0.45], [0.38, 0.95], [0.33, 0.95], [0.38, 0.8]], 12), WOOD, undefined, undefined, 1, { grain: true }); for (const y of [0.18, 0.7]) b.add('shine', lathe([[0.42, y], [0.43, y + 0.07]], 12), ['#6b5a4c']); b.add('shine', disc(12), water, [0, variant ? 0.9 : 0.5, 0], [-PI / 2, 0, 0], variant ? 0.34 : 0.38);
  });
});
/** Narrow channel of stones from the lake (−x) to the well, 6 m long. Its water lies a hand above y = 0, over the ground at the well. */
export const inlet = () => make(533, { k: 1 }, (b) => { for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.add('stone', taper(0.95, 0.75, 0.6, 0.86), STONE, [-2.9 + i * 0.95, -0.35, s * (1.05 + 0.07 * (i % 3))], [0, 0.15 * ((i * 7) % 3 - 1), 0]); b.add('shine', grid(6, 1, (u, v) => [-3.4 + u * 6.4, 0.16, (v - 0.5) * 1.7]), ['#5f9fb4']); });

/** Foundation that a wonder could stand on: a ring of cut stones, two pegs with a line, a heap that lies ready. */
export const foundation = () => make(534, { k: 0.9 }, (b) => {
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; if (i % 7 !== 3) b.add('stone', taper(1.5, i % 3 ? 0.5 : 0.85, 0.8, 0.95), STONE, [cos(a) * 3.5, -0.12, sin(a) * 3.5], [0, PI / 2 - a, 0]); }
  b.add('detail', disc(18), ['#c9b08a'], [0, 0.07, 0], [-PI / 2, 0, 0], 3.1); for (const [x, z] of [[-4.4, 2.2], [4.4, 2.4]]) b.pole([x, -0.1, z], [x, 0.8, z], 0.05, WOOD, { n: 4 }); b.rope([-4.4, 0.7, 2.2], [4.4, 0.7, 2.4], 0.25);
  for (let i = 0; i < 5; i++) b.add('stone', taper(0.9, 0.45, 0.6, 0.95), STONE, [4.8 + (i % 3) * 0.95 - (i > 2 ? -0.45 : 0), i > 2 ? 0.45 : 0, -1.6], [0, 0.1 * i, 0]);
});

/** Marks on the ground. variant 0: a ring of small flags, 6 m wide. 1: two pegs and trodden grass for an easel. 2: a tall flag with a red band, 120 m from the line. */
export const groundmark = (variant = 0) => make(535 + variant, { k: 0.8 }, (b) => {
  if (variant === 1) { b.add('detail', disc(14), ['#b99a68'], [0, 0.05, 0], [-PI / 2, 0, 0], 1.15); for (const s of [-1, 1]) { b.pole([s * 0.8, 0, 0.2], [s * 0.8, 0.45, 0.2], 0.04, PALE, { n: 4 }); b.add('detail', ball(5, 3), RED, [s * 0.8, 0.47, 0.2], undefined, 0.07); } return; }
  if (variant === 2) { b.pole([0, 0, 0], [0, 4.2, 0], 0.08, PALE, { n: 6 }); b.add('detail', flat([[0, 0], [1.7, -0.5], [0, -1]]), ['#ff6f9c'], [0.05, 4.1, 0]); b.add('detail', flat([[0, 0], [-1.7, -0.5], [0, -1]]), ['#ff6f9c'], [0.05, 4.1, 0], [0, PI, 0]); for (const y of [1, 2.2]) b.add('detail', lathe([[0.1, y], [0.1, y + 0.4]], 7), RED); for (let i = 0; i < 6; i++) b.rock([cos(i) * 0.5, 0, sin(i) * 0.5], 0.22, i, STONE, i); return; }
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, x = cos(a) * 3, z = sin(a) * 3; b.pole([x, 0, z], [x, 0.95, z], 0.035, PALE, { n: 4 }); b.add('detail', flat([[0, 0], [0.42, -0.14], [0, -0.28]]), i % 2 ? RED : CREAM, [x, 0.95, z], [0, -a, 0]); }
});
/** Light on the highest stone: it needs no post. variant 1: it has gone out and lies on its side. */
export const towerlight = (variant = 0) => make(538 + variant, { k: 1 }, (b) => b.at(variant ? [0, 0.3, 0] : [0, 0, 0], variant ? [0, 0.4, 1.45] : 0, () => {
  b.add('shine', lathe([[0.2, 0.1], [0.24, 0.16], [0.24, 0.72], [0.2, 0.78]], 6), variant ? ['#7a7468'] : GLOW, undefined, undefined, 1, { glow: variant ? 0 : 1 });
  for (const y of [0, 0.76]) b.add('detail', lathe([[0, y], [0.34, y], [0.3, y + 0.12], [0, y + 0.13]], 6), DARK); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; b.pole([cos(a) * 0.27, 0.1, sin(a) * 0.27], [cos(a) * 0.27, 0.78, sin(a) * 0.27], 0.025, DARK, { n: 4 }); }
  b.add('detail', limb([[-0.16, 0.88, 0], [0, 1.12, 0], [0.16, 0.88, 0]], 0.025, 6, 4), DARK); b.add('detail', gem(), ['#c9973c'], [0, 0.93, 0], undefined, 0.07);
}));
/** Rock that stays in an inlet, a third of it above the water */
export const plugrock = (variant = 0) => make(540 + variant, { k: 1 }, (b) => { b.rock([0, 0, 0], [1.15, 0.95, 1.05], variant + 2, ['#8f8a80'], variant); });

// ---------- Homecoming 2.0 ----------
/** Signpost at a fork, 2.6 m, with a single arrow. variant 0: to +x, to the fronts at the quay. 1: to −x, up to the scaffold; somebody has turned it round. */
export const relic_arrow = (variant = 0) => make(560 + variant, { k: 0.8 }, (b) => {
  b.add('stone', taper(1.1, 0.24, 0.9, 0.95), STONE); b.pole([0, 0.2, 0], [0, 2.55, 0], 0.09, WOOD, { n: 7 }); b.add('shine', ball(7, 4), ['#f3b73c'], [0, 2.62, 0], undefined, 0.13);
  const s = variant ? -1 : 1; b.at([0, 2.1, 0.13], [0, 0, variant ? 0.12 : 0], () => {
    b.add('detail', slab([[-0.75, -0.24], [0.6, -0.24], [0.6, -0.46], [1.25, 0], [0.6, 0.46], [0.6, 0.24], [-0.75, 0.24], [-0.6, 0]].map(([x, y]) => [x * s, y * s]), 0.1), RED);
    // A house with a painted front, the same for everybody who cannot read
    for (const z of [0.058]) { b.add('detail', slab([[-0.4, -0.14], [-0.08, -0.14], [-0.08, 0.05], [-0.24, 0.17], [-0.4, 0.05]], 0.02), CREAM, [0, 0, z]); for (const x of [0.12, 0.34]) b.add('detail', slab([[-0.07, -0.13], [0.07, -0.13], [0.07, 0.13], [-0.07, 0.13]], 0.02), CREAM, [x, 0, z]); }
  });
  b.good(() => { b.tuft([-0.6, 0, 0.35], 0.22, 0.4, 7); for (let i = 0; i < 3; i++) b.flower([0.5 + i * 0.12, 0.3, 0.42], 0.07); });
});
/** Boards along a slope, 12 m, towards the raw backs of the houses. variant 0: shining with fresh paint, 1: eight feet have walked over it. */
export const boardwalk = (variant = 0) => make(562 + variant, { k: 1, wobble: 0.015 }, (b) => {
  for (let i = 0; i < 15; i++) b.add('shine', taper(0.76, 0.09, 2, 1), i % 4 === 2 ? ['#cf6f7f'] : ['#d97f8c'], [-5.6 + i * 0.8, 0.42, 0]);
  for (let i = 0; i < 5; i++) for (const z of [-0.95, 0.95]) { const x = -5.8 + i * 2.9; b.pole([x, -2, z], [x, 0.42, z], 0.09, DARK, { n: 4 }); if (z < 0) b.pole([x, 0.42, z], [x, 1.35, z], 0.05, PALE, { n: 4 }); }
  b.pole([-5.9, 1.33, -0.95], [5.9, 1.33, -0.95], 0.045, PALE, { n: 5 });
  if (variant) for (let i = 0; i < 20; i++) { const x = 5.6 - i * 0.55, side = (i % 2 ? 1 : -1) * 0.12, row = [-0.45, 0.1, 0.55][i % 3]; b.add('detail', disc(5), ['#7a4a3a'], [x, 0.535, row + side], [-PI / 2, 0, 0], [0.2, 0.11, 1]); }
  // Pot and brush of whoever has just finished the last board
  b.at([-5.2, 0.52, 0.7], 0.4, () => { b.add('detail', lathe([[0, 0], [0.17, 0], [0.19, 0.3], [0.16, 0.3], [0.15, 0.24], [0, 0.24]], 9), ['#9aa7ad']); b.add('shine', disc(9), ['#d97f8c'], [0, 0.26, 0], [-PI / 2, 0, 0], 0.16); b.pole([0.05, 0.2, 0], [0.32, 0.55, 0.1], 0.025, PALE, { n: 4 }); });
});
/** Drum for a draw, 0.9 m, on a stand with a crank. 1: three lots of three colours behind its window. 2: three red ones. */
const lots = (colours) => (b) => {
  for (const s of [-1, 1]) { b.pole([s * 0.42, 0, -0.26], [s * 0.4, 0.62, 0], 0.035, DARK, { n: 5 }); b.pole([s * 0.42, 0, 0.26], [s * 0.4, 0.62, 0], 0.035, DARK, { n: 5 }); } b.wood(0.95, 0.05, 0.6, [0, 0.05, 0], undefined, WOOD);
  b.at([0, 0.62, 0], [0, 0, PI / 2], () => { b.add('detail', lathe([[0, -0.32], [0.3, -0.32], [0.34, -0.26], [0.34, 0.26], [0.3, 0.32], [0, 0.32]], 14), ['#e9c079']); for (const y of [-0.24, 0.16]) b.add('shine', lathe([[0.35, y], [0.355, y + 0.08]], 14), ['#c4803f']); });
  b.pole([0.34, 0.62, 0], [0.55, 0.62, 0], 0.025, DARK, { n: 5 }); b.pole([0.55, 0.62, 0], [0.55, 0.42, 0], 0.025, DARK, { n: 5 });
  b.at([0, 0.72, 0.3], [-0.35, 0, 0], () => { b.add('shine', slab([[-0.24, -0.14], [0.24, -0.14], [0.24, 0.14], [-0.24, 0.14]], 0.02), ['#e8f2f4']); colours.forEach((c, i) => b.add('detail', slab([[-0.055, -0.07], [0.055, -0.05], [0.05, 0.07], [-0.06, 0.05]], 0.02), [c], [-0.15 + i * 0.15, (i % 2) * 0.04 - 0.02, 0.02], [0, 0, i * 0.5], 1, { glow: 0.15 })); });
};
export const relic_lots1 = () => make(564, { k: 0.8 }, lots(['#e0503c', '#2f86c4', '#f3b73c']));
export const relic_lots2 = () => make(565, { k: 0.8 }, lots(['#e0503c', '#e0503c', '#e0503c']));
/** The last stall on the quay: a counter under a cloth, nothing on it yet. variant 1: baskets of whoever has won it. */
export const marketstall = (variant = 0) => make(566 + variant, { k: 1 }, (b) => {
  for (const x of [-1.3, 1.3]) { b.pole([x, 0, -0.6], [x, 2.3, -0.6], 0.06, WOOD); b.pole([x, 0, 0.7], [x, 2.0, 0.7], 0.06, WOOD); }
  for (let i = 0; i < 6; i++) b.add('detail', grid(1, 3, (u, v) => [-1.45 + (i + u) * 0.485, 2.36 - v * 0.42 - 0.1 * sin(v * PI), -0.75 + v * 1.65]), i % 2 ? CREAM : ['#3f77a3']);
  b.wood(2.7, 0.09, 0.95, [0, 0.92, 0.05], undefined, PALE); for (const x of [-1.15, 1.15]) b.wood(0.1, 0.9, 0.8, [x, 0.45, 0.05], undefined, WOOD);
  if (variant) for (let i = 0; i < 3; i++) b.at([-0.8 + i * 0.8, 0.97, 0.1], i, () => { b.add('detail', lathe([[0.2, 0], [0.3, 0.26], [0.26, 0.26], [0.18, 0.05]], 9), ['#c48b4e']); for (let k = 0; k < 5; k++) b.add('detail', ball(6, 4), [['#e0503c'], ['#f3b73c'], ['#74a83c']][i], [cos(k * 1.3) * 0.13, 0.26, sin(k * 1.3) * 0.13], undefined, 0.09); });
});
/** Empty barrels in a corner of the harbour, high enough for somebody who does not want to be seen */
export const barrels = () => make(568, { k: 0.95 }, (b) => {
  const one = (p, r = 0) => b.at(p, r, () => { b.add('detail', lathe([[0.36, 0], [0.45, 0.45], [0.38, 0.95], [0.33, 0.95], [0.35, 0.84], [0, 0.84]], 7), WOOD, undefined, undefined, 1, { grain: true }); for (const y of [0.18, 0.7]) b.add('shine', lathe([[0.42, y], [0.43, y + 0.07]], 7), ['#6b5a4c']); });
  one([-1.1, 0, 0]); one([-0.15, 0, -0.1]); one([0.8, 0, 0.05]); one([-0.6, 0.95, -0.05]); one([1.75, 0.42, 0.1], [0, 0.5, PI / 2]);
});
/** Before the stage: a bench for two, a hat for coins, the drum and the flutes of the players. variant 1: the hat is full. */
export const troupe = (variant = 0) => make(569 + variant, { k: 0.9 }, (b) => {
  b.wood(2.4, 0.1, 0.5, [0, 0.46, 0], undefined, PALE); for (const x of [-0.95, 0.95]) b.wood(0.12, 0.42, 0.44, [x, 0.21, 0], undefined, WOOD);
  b.at([-2.2, 0, -0.4], 0, () => { b.add('detail', lathe([[0.42, 0.03], [0.24, 0.06], [0.2, 0.3], [0.17, 0.3], [0.17, 0.08], [0, 0.08]], 12), ['#4a3a5c']); b.add('detail', lathe([[0.245, 0.07], [0.225, 0.13]], 12), RED); if (variant) for (let i = 0; i < 9; i++) b.add('shine', disc(7), ['#f3b73c', '#ffd98a'], [cos(i * 2.4) * 0.03 * i / 2, 0.24 + i * 0.012, sin(i * 2.4) * 0.03 * i / 2], [-PI / 2 + 0.2 * sin(i), 0, 0], 0.055, { glow: 0.2 }); });
  b.at([-3.4, 0, -1], 0.4, () => { b.add('detail', lathe([[0.38, 0], [0.45, 0.35], [0.38, 0.7]], 12), RED); b.add('detail', disc(12), CREAM, [0, 0.7, 0], [-PI / 2, 0, 0], 0.38); for (let i = 0; i < 2; i++) b.pole([-0.3 + i * 0.1, 0.73, 0.1], [0.3, 0.74, -0.15 + i * 0.2], 0.02, DARK, { n: 4 }); });
  for (let i = 0; i < 2; i++) b.pole([-4.3 + i * 0.16, 0.02, -0.7], [-4.2 + i * 0.16, 0.85, -0.95], 0.025, ['#c98f4e'], { n: 5 });
});
/** A hunting bird, as large as an arm. wings: 0 folded, 1 spread */
const bird = (b, p, turn, wings) => b.at(p, turn, () => {
  const back = ['#6f5a45'], chest = ['#ead9bd'];
  b.add('detail', ball(8, 6), back, [0, 0.3, 0], [0.5, 0, 0], [0.15, 0.27, 0.16]); b.add('detail', ball(7, 5), chest, [0, 0.29, 0.06], [0.5, 0, 0], [0.12, 0.22, 0.13]); b.add('detail', ball(7, 5), back, [0, 0.62, 0.08], undefined, [0.105, 0.11, 0.12]);
  b.add('shine', gem(), ['#f3b73c'], [0, 0.6, 0.21], undefined, [0.03, 0.04, 0.05]); for (const s of [-1, 1]) b.add('shine', gem(), ['#201a18'], [s * 0.065, 0.65, 0.16], undefined, 0.02);
  b.add('detail', slab([[-0.09, 0], [0.09, 0], [0.13, -0.42], [-0.13, -0.42]], 0.03), back, [0, 0.16, -0.12], [0.6, 0, 0]);
  for (const s of [-1, 1]) if (wings) b.add('detail', slab([[0, 0.1], [0.55, 0.2], [1.05, 0.02], [0.8, -0.1], [0.4, -0.16], [0, -0.14]].map(([x, y]) => [x * s, y]), 0.03), back, [s * 0.1, 0.4, 0], [-PI / 2 + 0.3, 0, s * 0.2]); else b.add('detail', slab([[-0.06, 0.2], [0.08, 0.16], [0.03, -0.32]], 0.04), ['#58452f'], [s * 0.15, 0.36, -0.02], [0.4, s * PI / 2, 0]);
});
/** Post at a border, 1.7 m, with the colours of Moonpier. variant 0: a messenger falcon sits on it, 1: nobody. */
export const falconpost = (variant = 0) => make(571 + variant, { k: 0.8 }, (b) => {
  for (let i = 0; i < 4; i++) b.rock([cos(i * 1.6) * 0.3, 0, sin(i * 1.6) * 0.3], 0.24, i, STONE); b.pole([0, 0, 0], [0, 1.65, 0], 0.11, WOOD, { n: 7 }); b.pole([-0.45, 1.66, 0], [0.45, 1.66, 0], 0.07, DARK, { n: 6 });
  for (const y of [0.9, 1.15]) b.add('detail', lathe([[0.125, y], [0.125, y + 0.12]], 8), y > 1 ? CREAM : RED); if (!variant) bird(b, [0, 1.7, 0], 0.5, 0);
});
/** The falcon in the air. variant 1: with a scroll in its claws */
export const falcon = (variant = 0) => make(573 + variant, { k: 0.8 }, (b) => { bird(b, [0, 0, 0], 0, 1); if (variant) b.pole([-0.18, 0.02, 0.05], [0.18, 0.02, 0.05], 0.05, CREAM, { n: 6 }); });
/** Orders with twelve names, pinned to a board as high as a knee so that the hand finds them */
export const relic_names = () => make(575, { k: 0.8 }, (b) => b.at([0, 0, 0], [0, 0, 0], () => {
  for (const s of [-1, 1]) b.pole([s * 0.34, 0, -0.16], [s * 0.3, 0.95, 0], 0.035, WOOD, { n: 5 }); b.at([0, 0.5, 0.03], [-0.25, 0, 0], () => {
    b.wood(0.78, 0.98, 0.05, [0, 0.06, 0], undefined, PALE); b.add('detail', slab([[-0.31, -0.4], [0.31, -0.42], [0.32, 0.5], [-0.3, 0.49]], 0.02), CREAM, [0, 0, 0.04]); b.pole([-0.35, 0.5, 0.05], [0.35, 0.5, 0.05], 0.035, ['#c89a3c'], { n: 6 });
    for (let i = 0; i < 12; i++) b.add('detail', slab([[-0.11, -0.012], [0.09 - 0.05 * ((i * 5) % 3) / 2, -0.012], [0.09 - 0.05 * ((i * 5) % 3) / 2, 0.012], [-0.11, 0.012]], 0.01), DARK, [i % 2 ? 0.15 : -0.14, 0.36 - (i >> 1) * 0.11, 0.055]);
    b.add('shine', disc(9), RED, [0.2, -0.32, 0.06], undefined, 0.06);
  });
}));
