// Family monument. The town supplies the stone, patina and scale.
import * as T from 'three';
import { mat4 } from '../../kit/index.js';
import { fine } from './fine.js';

const { PI, sin, cos } = Math,
  sides = [-1, 1];

// Closed rings, shared vertices across the seam for uninterrupted folds and highlights.
function skin(rows, n, point) {
  const pos = [],
    ix = [];
  rows.forEach((row, i) => {
    for (let j = 0; j < n; j++) {
      pos.push(...point(row, (j * 2 * PI) / n, i));
      if (!i) continue;
      const a = (i - 1) * n + j,
        b = (i - 1) * n + ((j + 1) % n);
      ix.push(a, b, a + n, b, b + n, a + n);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

function workshop(put) {
  const near = fine.on,
    N = near ? 16 : 6;
  // y, half-width, depth, centre x/z, amount of gathering
  function robe(c, rows, n = N, folds = 7) {
    put(
      c,
      skin(rows, n, ([y, w, d, x = 0, z = 0, f = 0], a) => {
        const r = 1 + f * (sin(a * folds + y * 0.48 + 0.6 * sin(3 * a + y)) + 0.3 * cos(a * 3 - y));
        return [x + w * r * sin(a), y, z + d * r * cos(a)];
      })
    );
  }
  // Transport the cross section through the bends of a lock of hair or a limb.
  function sweep(c, path, n = near ? 7 : 4) {
    const p = path.map(([x, y, z]) => new T.Vector3(x, y, z));
    let axis = new T.Vector3(0, 0, 1);
    const frames = p.map((v, i) => {
      const t = (p[i + 1] || v)
        .clone()
        .sub(p[i - 1] || v)
        .normalize();
      if (Math.abs(t.dot(axis)) > 0.98) axis = Math.abs(t.x) < 0.8 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
      const b = t.clone().cross(axis).normalize();
      axis = b.clone().cross(t);
      return [axis, b];
    });
    put(
      c,
      skin(path, n, ([, , , r, w = r], a, i) =>
        p[i]
          .clone()
          .addScaledVector(frames[i][0], r * cos(a))
          .addScaledVector(frames[i][1], w * sin(a))
          .toArray()
      )
    );
  }
  function oval(c, x, y, z, w, h, d, tilt = 0, n = near ? 8 : 5) {
    const g = new T.SphereGeometry(1, n, Math.max(3, Math.floor(n * 0.65)));
    put(c, g.scale(w, h, d).rotateZ(tilt).translate(x, y, z));
  }
  function at(p, rot, scale, fn) {
    const frame = mat4(p, rot, scale);
    fn(workshop((c, g) => put(c, g.applyMatrix4(frame))));
  }
  return { robe, sweep, oval, at, near, N, put };
}

// Both faces tilt towards the infant.
function face({ robe, sweep, oval, near, N }, style) {
  const father = style === 'father';
  robe('skin', [
    [-0.59, 0.043, 0.041, 0, 0.209],
    [-0.562, 0.153, 0.149, 0, 0.191],
    [-0.47, 0.279, 0.29, 0, 0.119],
    [-0.328, 0.37, 0.356, 0, 0.071],
    [-0.181, 0.427, 0.416, 0, 0.033],
    [-0.067, 0.46, 0.452],
    [0.042, 0.461, 0.436],
    [0.124, 0.467, 0.46],
    [0.302, 0.465, 0.445],
    [0.47, 0.404, 0.367],
    [0.606, 0.24, 0.211],
    [0.647, 0.035, 0.034],
  ]);
  oval('hair', 0, 0.189, -0.128, 0.515, 0.534, 0.514, 0, N);
  oval('hair', 0, 0.299, -0.058, 0.529, 0.456, 0.532, 0, near ? 16 : 6);
  for (const s of sides) {
    oval('skin', s * 0.444, -0.105, 0, 0.069, 0.147, 0.089, -s * 0.18);
    if (near) {
      const arc = (colour, y, z, h, r) =>
        sweep(
          colour,
          [
            [s * 0.077, y, z, 0.005],
            [s * 0.124, y + h * 0.63, z - 0.009, r * 0.87],
            [s * 0.173, y + h * 0.931, z - 0.016, r],
            [s * 0.217, y + h, z - 0.021, r],
            [s * 0.26, y + h * 0.891, z - 0.035, r * 0.839],
            [s * 0.302, y + h * 0.579, z - 0.073, r * 0.67],
            [s * 0.336, y + 0.011, z - 0.122, 0.003],
          ],
          4
        );
      arc('shadow', 0.101, 0.463, 0.061, father ? 0.036 : 0.021);
      arc('shadow', -0.011, 0.454, -0.033, 0.021);
    }
    const locks = 2;
    for (let i = 0; i < locks; i++) {
      const dz = i * 0.101;
      sweep(
        'hair',
        [
          [s * 0.012, 0.453 + dz * 0.591, 0.341 - dz, 0.097],
          [s * 0.177, 0.402 + dz * 0.833, 0.399 - dz, 0.105],
          [s * 0.358, 0.313 + dz, 0.286 - dz, 0.119],
          [s * 0.461, 0.203 + dz, 0.136 - dz, 0.101],
          [s * 0.476, 0.075 + dz, 0.018 - dz, 0.091],
          [s * 0.421, -0.161 + dz, -0.173 - dz, 0.064],
        ],
        6
      );
    }
  }
  if (near) {
    robe(
      'skin',
      [
        [-0.218, 0.026, 0.018, 0, 0.44],
        [-0.19, 0.079, 0.066, 0, 0.465],
        [-0.15, 0.058, 0.087, 0, 0.473],
        [-0.044, 0.045, 0.054, 0, 0.451],
        [0.145, 0.064, 0.03, 0, 0.43],
      ],
      7
    );
    sweep('shadow', [
      [-0.153, -0.297, 0.394, 0.006],
      [-0.074, -0.327, 0.43, 0.013],
      [0, -0.331, 0.439, 0.015],
      [0.074, -0.327, 0.43, 0.013],
      [0.153, -0.297, 0.394, 0.006],
    ]);
  }
  if (father) {
    robe(
      'hair',
      [
        [-0.737, 0.06, 0.113, 0, 0.274],
        [-0.622, 0.259, 0.293, 0, 0.195],
        [-0.466, 0.365, 0.36, 0, 0.098],
        [-0.386, 0.397, 0.376, 0, 0.036],
        [-0.362, 0.373, 0.344, 0, 0.027],
      ],
      N
    );
    for (const s of sides) {
      sweep('hair', [
        [s * 0.43, 0.02, 0.094, 0.051],
        [s * 0.386, -0.238, 0.189, 0.066],
        [s * 0.294, -0.391, 0.303, 0.1],
        [s * 0.108, -0.63, 0.336, 0.076],
        [0, -0.723, 0.31, 0.021],
      ]);
      if (near) for (let j = 0; j < 3; j++) oval('hair', s * (0.106 + j * 0.13), 0.44 - j * j * 0.037, 0.339 - 0.033 * j, 0.127, 0.144, 0.139, s * 0.33, 6);
    }
  }
}

// The cloth wraps around the back of the head and flares over the shoulders.
function veil({ sweep, oval, near, put }) {
  const rows = [
    [-2.08, 0.812, 0.425, -0.15],
    [-1.28, 0.867, 0.599, -0.049],
    [-0.919, 0.845, 0.641, -0.107],
    [-0.571, 0.69, 0.66, -0.08],
    [-0.153, 0.598, 0.64, -0.065],
    [0.253, 0.572, 0.617, -0.058],
    [0.55, 0.459, 0.465, -0.027],
    [0.708, 0.314, 0.394, -0.015],
    [0.812, 0.022, 0.126, 0],
  ];
  const edge = 1.169;
  const point = ([y, w, d, z], a) => [w * sin(a), y, z + d * cos(a)];
  // Use two faces with a rolled gold selvage on the open edges.
  const n = near ? 16 : 7;
  const arc = (j) => edge + ((PI - edge) * 2 * j) / n;
  const panel = skin(rows, 2 * n, (row, a) => {
    const j = Math.round((a * n) / PI),
      p = point(row, arc(j > n ? 2 * n - j : j));
    if (j > n) {
      p[0] *= 0.931;
      p[2] *= 0.926;
    }
    return p;
  });
  put('ivory', panel);
  for (const s of sides) {
    sweep(
      'gold',
      rows.map((row) => [...point(row, s * edge), 0.042]),
      5
    );
    sweep('hair', [
      [s * 0.384, 0.26, 0.23, 0.123],
      [s * 0.466, -0.097, 0.153, 0.115],
      [s * 0.415, -0.387, 0.218, 0.108],
      [s * 0.499, -0.689, 0.215, 0.082],
      [s * 0.382, -0.917, 0.31, 0.016],
    ]);
  }
  oval('ivory', 0, 0.498, -0.194, 0.471, 0.303, 0.381);
  oval('gold', 0, 0.789, 0.058, 0.081, 0.072, 0.052, 0, 7);
}

function infant({ robe, oval, sweep, at, near, put }) {
  // Swaddling bands cross below the chin. The newborn rests on its back,
  // with one small hand folded up against its cheek.
  robe(
    'ivory',
    [
      [-1.19, 0.039, 0.07],
      [-1.105, 0.294, 0.259],
      [-0.899, 0.417, 0.352],
      [-0.465, 0.487, 0.43],
      [-0.128, 0.511, 0.446],
      [0.234, 0.503, 0.412],
      [0.49, 0.362, 0.281],
      [0.549, 0.142, 0.118],
    ],
    near ? 18 : 8
  );
  // The bands follow the cross-section, including the taper near the feet.
  for (const [y, tilt] of [
    [-0.61, 0.148],
    [-0.283, -0.172],
    [0.033, 0.159],
  ]) {
    const band = (colour, rows) =>
      put(
        colour,
        skin(rows, near ? 22 : 8, ([dy, extra], a) => {
          const h = y + dy + tilt * sin(a),
            r = 0.51 - 0.151 * (h + 0.059) ** 2;
          return [(r + extra) * sin(a), h, (r - 0.065 + extra) * cos(a)];
        })
      );
    band('wrap', [
      [-0.098, 0.004],
      [-0.068, 0.022],
      [0.093, 0.022],
      [0.112, 0.004],
    ]);
    band('gold', [
      [0.045, 0.027],
      [0.084, 0.028],
    ]);
  }
  at([0, 0.714, 0], [-0.098, -0.083, 0.177], 1, (h) =>
    h.at([0, -0.714, 0], [0, 0, 0], 1, ({ oval, sweep }) => {
      oval('skin', 0, 0.714, 0.014, 0.451, 0.474, 0.43, 0, near ? 14 : 6);
      oval('hair', 0, 0.88, -0.087, 0.461, 0.386, 0.421);
      if (!near) return;
      for (const s of sides) {
        sweep(
          'shadow',
          [
            [s * 0.063, 0.706, 0.441, 0.009],
            [s * 0.15, 0.668, 0.426, 0.018],
            [s * 0.239, 0.679, 0.38, 0.017],
            [s * 0.308, 0.716, 0.325, 0.004],
          ],
          5
        );
        oval('skin', s * 0.425, 0.645, 0.058, 0.068, 0.107, 0.079);
      }
      oval('skin', 0, 0.594, 0.432, 0.076, 0.055, 0.06);
      sweep(
        'shadow',
        [
          [-0.083, 0.511, 0.389, 0.004],
          [0, 0.482, 0.398, 0.017],
          [0.083, 0.511, 0.389, 0.004],
        ],
        5
      );
      sweep('hair', [
        [-0.117, 1.161, 0.161, 0.119],
        [-0.052, 1.038, 0.311, 0.091],
        [0.089, 1.003, 0.373, 0.046],
        [0.164, 1.06, 0.308, 0.011],
      ]);
    })
  );
  if (!near) return;
  oval('skin', -0.319, 0.399, 0.307, 0.115, 0.132, 0.107);
  for (let i = 0; i < 3; i++) oval('skin', -0.386 + 0.055 * i, 0.468, 0.365, 0.039, 0.061, 0.056, 0, 5);
}

export function familyFigure(put) {
  const { robe, sweep, oval, at, near } = workshop(put);
  for (const s of sides) {
    const father = s < 0,
      cloth = father ? 'pearl' : 'ivory',
      x = s * 0.862;
    const folds = near ? 42 : 9;
    robe(
      cloth,
      [
        [-0.04, 0.861, 0.731, x, 0, 0.073],
        [0.216, 0.849, 0.714, x, 0, 0.068],
        [1.271, 0.771, 0.677, x, -0.036, 0.132],
        [2.124, 0.732, 0.65, x, -0.034, 0.129],
        [3.17, 0.73, 0.604, x, 0, 0.105],
        [3.809, 0.593, 0.501, x, 0, 0.055],
        [4.61, 0.704, 0.556, x, 0.03, 0.044],
        [5.209, 0.792, 0.558, x * 0.923, 0.087],
        [5.491, 0.719, 0.474, x * 0.871, 0.122],
        [5.623, 0.241, 0.237, x * 0.849, 0.123],
      ],
      folds
    );
    robe(
      'gold',
      [
        [0.093, 0.878, 0.742, x, 0, 0.07],
        [0.177, 0.872, 0.739, x, 0, 0.071],
      ],
      folds
    );
    robe('gem', [
      [3.647, 0.671, 0.56, x],
      [3.89, 0.643, 0.554, x],
    ]);
    robe('skin', [
      [5.259, 0.303, 0.261, x, 0.124],
      [5.631, 0.263, 0.251, x * 0.85, 0.166],
      [6.095, 0.276, 0.292, x * 0.732, 0.242],
    ]);
    at([s * 0.613, 6.172, 0.285], [0.347, -s * 0.391, s * 0.237], 1.041, (h) => face(h, father ? 'father' : 'mother'));
    if (!father) {
      at([0.613, 6.17, 0.271], [0.214, -0.283, 0.203], 1.041, veil);
    }
    // A continuous mantle links the resting shoulders across the back.
    oval('gem', s * 1.35, 5.243, 0.163, 0.441, 0.422, 0.413);
    sweep('gem', [
      [s * 1.404, 5.041, 0.133, 0.389],
      [s * 1.278, 5.384, 0.004, 0.364],
      [s * 0.873, 5.396, -0.203, 0.387],
      [0, 5.264, -0.263, 0.367],
    ]);
    sweep('gem', [
      [s * 1.309, 5.385, 0.251, 0.241],
      [s * 1.559, 5.12, 0.184, 0.331],
      [s * 1.613, 4.718, 0.371, 0.342],
      [s * 1.61, 4.549, 0.479, 0.364],
    ]);
    sweep('gold', [
      [s * 1.611, 4.634, 0.428, 0.369],
      [s * 1.61, 4.55, 0.477, 0.366],
      [s * 1.61, 4.58, 0.459, 0.164],
    ]);
    oval('gold', s * 1.329, 5.315, 0.574, 0.127, 0.151, 0.078);
    // The mantle returns across the chest and hangs beside the outer leg.
    sweep('gem', [
      [s * 1.355, 5.317, 0.46, 0.159],
      [s * 1.217, 5.02, 0.593, 0.191],
      [s * 0.841, 4.739, 0.637, 0.186],
      [s * 0.604, 4.536, 0.548, 0.164],
      [s * 0.386, 4.203, 0.35, 0.095],
    ]);
    sweep('gold', [
      [s * 1.3, 5.278, 0.577, 0.032],
      [s * 1.144, 5.082, 0.741, 0.041],
      [s * 0.79, 4.804, 0.788, 0.041],
      [s * 0.571, 4.601, 0.686, 0.041],
      [s * 0.379, 4.249, 0.473, 0.032],
    ]);
    if (near) {
      for (const j of [-1, 0, 1]) {
        const u = j * 0.096;
        sweep('gem', [
          [s * (1.231 + u), 3.801, 0.381, 0.064],
          [s * (1.378 + u), 3.34, 0.476, 0.089],
          [s * (1.452 + u), 2.649, 0.466, 0.103],
          [s * (1.534 + u), 1.811, 0.384, 0.112],
          [s * (1.494 + u), 1.222 + u, 0.452, 0.087],
          [s * (1.452 + u), 1.08 + u, 0.413, 0.023],
        ]);
      }
      sweep('gold', [
        [s * 1.18, 3.8, 0.43, 0.031],
        [s * 1.27, 3.34, 0.565, 0.031],
        [s * 1.35, 2.649, 0.564, 0.033],
        [s * 1.43, 1.811, 0.482, 0.034],
        [s * 1.39, 1.112, 0.528, 0.032],
        [s * 1.348, 0.983, 0.42, 0.022],
      ]);
      sweep('gold', [
        [s * 1.253, 5.357, 0.588, 0.019],
        [s * 1.084, 5.206, 0.632, 0.039],
        [s * 0.89, 5.143, 0.683, 0.041],
        [s * 0.711, 5.168, 0.677, 0.034],
        [s * 0.402, 5.359, 0.549, 0.021],
      ]);
      oval('gold', s * 0.886, 5.079, 0.673, 0.074, 0.107, 0.043);
      oval('gem', s * 0.886, 5.079, 0.704, 0.043, 0.073, 0.04);
    }
    // Each outer forearm cups one end of the bundle. Fingers rest across the folds.
    const y = father ? 3.852 : 4.337;
    oval('skin', s * 1.54, 4.056, 0.806, 0.239, 0.238, 0.243);
    oval('skin', s * 1.305, 4.023, 1.052, 0.239, 0.233, 0.223);
    sweep('skin', [
      [s * 1.601, 4.64, 0.404, 0.268],
      [s * 1.623, 4.302, 0.582, 0.247],
      [s * 1.54, 4.056, 0.806, 0.243],
      [s * 1.311, 4.013, 1.066, 0.242],
      [s * 0.964, y, 1.184, 0.202],
      [s * 0.689, y + 0.023, 1.248, 0.15],
      [s * 0.413, y + 0.078, 1.309, 0.141],
    ]);
    oval('skin', s * 0.532, y + 0.063, 1.345, 0.33, 0.182, 0.153, -s * 0.258);
    if (near)
      for (let i = 0; i < 4; i++) {
        const v = y - 0.03 + 0.073 * i;
        sweep(
          'skin',
          [
            [s * 0.499, v, 1.395, 0.065],
            [s * 0.284, v + 0.036, 1.449, 0.055],
            [s * (0.173 + 0.036 * Math.abs(i - 2)), v + 0.086, 1.431, 0.04],
            [s * (0.139 + 0.036 * Math.abs(i - 2)), v + 0.091, 1.397, 0.017],
          ],
          5
        );
      }
    sweep('skin', [
      [s * 0.652, y + 0.151, 1.364, 0.086],
      [s * 0.524, y + 0.212, 1.417, 0.075],
      [s * 0.414, y + 0.24, 1.409, 0.049],
    ]);
  }
  at([0, 4.535, 1.027], [-0.116, 0, -0.887], 1.013, infant);
}
