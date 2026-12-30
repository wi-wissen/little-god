// Test the two crowd budgets on an articulated stand-in. Bake the front and back
// of the costume once in the bind pose for this study.
import * as T from 'three';
import { TRIANGLES } from '../../../src/render/near/farFile.js';
function paint(renderer, m) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-0.625, 0.625, 1, -1, 0.1, 10);
  m.bones.head.scale.setScalar(1);
  scene.add(m.object);
  renderer.setSize(320, 512);
  for (const side of [1, -1]) {
    camera.position.set(0, 0.92, side * 3);
    camera.lookAt(0, 0.92, 0);
    renderer.render(scene, camera);
    ctx.drawImage(renderer.domElement, side === 1 ? 0 : 320, 0);
  }
  scene.remove(m.object);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
export function geometry(m, tiny) {
  const pale = m.name === 'flaum',
    skin = '#c68153',
    cloth = pale ? '#ddbb96' : '#583b39',
    hair = pale ? '#e1cfc7' : '#4c2b21';
  const points = [],
    indices = [],
    weights = [],
    bones = [],
    colors = [],
    uv = [],
    skeleton = m.meshes[0].skeleton;
  const names = skeleton.bones.map((b) => b.name),
    at = (n) => m.joints[n].at;
  function vertex(p, joint, col, front, painted) {
    const id = points.length / 3;
    points.push(...p);
    bones.push(names.indexOf(joint), 0, 0, 0);
    weights.push(1, 0, 0, 0);
    colors.push(...new T.Color(col).toArray());
    uv.push(painted ? (front ? 0.25 + 0.4 * p[0] : 0.75 - 0.4 * p[0]) : -1, (p[1] + 0.08) / 2);
    return id;
  }
  // Duplicate the side seams so the front never interpolates into the back.
  function rings(n, rows, painted = true) {
    for (const front of [true, false]) {
      for (const [j, [joint, [x, y, z], width, depth, col]] of rows.entries()) {
        for (let i = 0; i <= n; i++) {
          const a = (i / n - 0.5) * Math.PI;
          const tone = new T.Color(col).multiplyScalar(0.48 + 0.62 * Math.max(0, Math.cos(a + 0.48)));
          const k = vertex([x + width * Math.sin(a), y, z + depth * Math.cos(a) * (front ? 1 : -1)], joint, tone, front, painted);
          if (j && i) {
            const b = k - n - 1;
            indices.push(b - 1, k - 1, b, b, k - 1, k);
          }
        }
      }
    }
  }
  const head = (y, w, d) => ['head', [0, y, 0.024], w, d, hair];
  rings(
    tiny ? 3 : 8,
    tiny
      ? [head(1.727, 0.042, 0.04), head(1.603, 0.165, 0.161), head(1.47, 0.145, 0.133), head(1.388, 0.04, 0.05)]
      : [
          head(1.736, 0.004, 0.004),
          head(1.716, 0.095, 0.105),
          head(1.66, 0.15, 0.148),
          head(1.59, 0.171, 0.16),
          head(1.51, 0.169, 0.16),
          head(1.454, 0.139, 0.133),
          head(1.402, 0.078, 0.099),
          head(1.38, 0.038, 0.045),
        ],
  );
  const trunk = [
    ['neck', [0, 1.43, 0.012], 0.059, 0.063, skin],
    ['chest', [0, 1.31, 0.02], 0.172, 0.108, cloth],
    ['spine', [0, 1.065, 0.022], 0.143, 0.127, cloth],
    ['hips', [0, 0.89, 0.02], 0.186, 0.15, cloth],
  ];
  if (pale)
    trunk.push(
      ['hips', [-0.034, 0.5, 0.006], 0.32, 0.226, cloth],
      ['hips', [-0.072, 0.246, -0.018], 0.397, 0.292, cloth],
      ['hips', [-0.033, 0.057, -0.04], 0.35, 0.32, cloth],
    );
  else trunk.push(['hips', [0, 0.704, 0.019], 0.23, 0.177, cloth]);
  rings(tiny ? (pale ? 3 : 2) : 9, trunk);
  for (const q of [-1, 1]) {
    const s = q === 1 ? 'L' : 'R',
      arm = 'arm' + s,
      fore = 'fore' + s,
      hand = 'hand' + s;
    const wrist = at(hand);
    const cuff = (t, r, c) => [fore, wrist.map((x, i) => x * t + at(fore)[i] * (1 - t)), r, r, c];
    rings(
      tiny ? 2 : 4,
      [
        [arm, at(arm), 0.067, 0.056, pale ? cloth : skin],
        [fore, at(fore), pale ? 0.073 : 0.044, 0.058, pale ? cloth : skin],
        ...(tiny
          ? []
          : [
              cuff(0.43, 0.044, pale ? '#ead6c3' : '#502f26'),
              cuff(0.55, 0.041, pale ? skin : '#814c32'),
              cuff(0.86, 0.033, pale ? skin : '#301d1c'),
              cuff(0.91, 0.033, '#dfa762'),
            ]),
        [hand, wrist, 0.034, 0.029, skin],
        [hand, at('f1b' + s), 0.038, 0.017, skin],
      ],
      false,
    );
    if (pale) {
      if (!tiny) {
        // Fine strands radiate behind the shoulder.
        for (let i = 0; i < 10; i++) {
          const a = -0.85 + i * 0.21;
          const seed = (x, y, c) => vertex([q * x, y, -0.19], 'chest', c, true, false);
          const x = 0.08 + 0.366 * Math.cos(a),
            y = 1.255 + 0.302 * Math.sin(a);
          indices.push(seed(0.06, 1.22, '#ecc279'), seed(x, y, '#fffae7'), seed(x + 0.006, y + 0.009, '#fff5cd'));
          indices.push(seed(x - 0.021, y, '#f1debb'), seed(x + 0.019, y - 0.012, '#fff6ee'), seed(x, y + 0.019, '#fffefa'));
        }
      }
      if (!tiny)
        rings(
          4,
          [
            [arm, at(arm), 0.071, 0.055, cloth],
            [fore, at(fore), 0.086, 0.092, cloth],
            [fore, at(fore).map((x, i) => (i === 1 ? x - 0.22 : x)), 0.026, 0.028, cloth],
          ],
          false,
        );
    } else {
      const leg = 'leg' + s,
        shin = 'shin' + s,
        foot = 'foot' + s,
        boot = '#502f25';
      rings(
        tiny ? 2 : 4,
        [
          [leg, at(leg), 0.087, 0.082, cloth],
          [shin, at(shin), 0.053, 0.052, skin],
          ...(tiny
            ? []
            : [
                [shin, [q * 0.095, 0.299, 0.003], 0.062, 0.062, skin],
                [shin, [q * 0.095, 0.289, 0.003], 0.073, 0.068, '#b67e50'],
              ]),
          [shin, [q * 0.093, 0.275, 0.001], 0.071, 0.066, boot],
          [foot, at(foot), 0.054, 0.063, boot],
          [foot, [q * 0.091, 0.023, 0.058], 0.065, 0.106, boot],
        ],
        false,
      );
      if (!tiny) {
        const tail = (x, y, c) => vertex([q * x, y, -0.136 - 0.16 * (1 - y)], 'hips', c, true, false);
        for (let i = 0; i < 6; i++) {
          const x = 0.046 * i;
          const y = 0.16 + 0.18 * Math.sin(i * 1.1) ** 2;
          const a = tail(0.01 + x * 0.6, 0.86, '#542824'),
            b = tail(0.07 + x * 0.6, 0.86, '#612629'),
            c = tail(x, y + 0.062, '#332027'),
            d = tail(x + 0.074, y + 0.098, '#43272b'),
            e = tail(x + 0.045, y, '#ff7b12');
          indices.push(a, b, c, b, c, d, c, d, e);
        }
      }
      const n = tiny ? 6 : 10;
      for (let i = 0; i < n; i++) {
        const a = 0.91 - (2.14 * i) / (n - 1),
          r = (0.463 - (0.18 * i) / n) * (1 + 0.108 * Math.sin(i * 4.2));
        const v = (u, b, color) =>
          vertex(
            [q * (0.11 + u * r * Math.cos(a) - b * Math.sin(a)), 1.13 + u * 0.84 * r * Math.sin(a) + b * Math.cos(a), -0.102 - 0.16 * u],
            'chest',
            color,
            true,
            false,
          );
        const root = v(0, 0, '#2c2023'),
          left = v(0.74, -0.058, '#302229'),
          right = v(0.74, 0.058, '#6d4c43'),
          tip = v(1, 0, '#ff660c');
        indices.push(root, left, right, left, tip, right);
      }
      rings(
        tiny ? 1 : 3,
        [
          ['head', [q * 0.083, 1.672, 0], 0.028, 0.03, boot],
          ['head', [q * 0.1, 1.745, 0.022], 0.022, 0.022, boot],
          ['head', [q * 0.066, 1.8, 0.048], 0.002, 0.002, boot],
        ],
        false,
      );
    }
  }
  const g = new T.BufferGeometry();
  for (const [k, data, size] of [
    ['position', points, 3],
    ['skinIndex', bones, 4],
    ['skinWeight', weights, 4],
    ['color', colors, 3],
    ['uv', uv, 2],
  ])
    g.setAttribute(k, new T.Float32BufferAttribute(data, size));
  g.setIndex(indices);
  g.computeVertexNormals();
  if (indices.length / 3 > TRIANGLES[tiny ? 1 : 0] || bones.includes(-1)) throw Error('Invalid distant rig ' + indices.length / 3);
  return g;
}
export function distant(renderer, m, tiny) {
  const map = paint(renderer, m),
    g = geometry(m, tiny);
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { atlas: { value: map } },
    vertexColors: true,
    vertexShader: `
 #include <common>
 #include <skinning_pars_vertex>
 varying vec2 coord;
 varying vec3 tint;
 void main(){
  coord=uv;tint=color;
  #include <skinbase_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
 }`,
    fragmentShader: `uniform sampler2D atlas;
 varying vec2 coord;
 varying vec3 tint;
 void main(){
   vec4 paint=texture2D(atlas,coord);
   gl_FragColor=vec4(mix(tint,paint.rgb,step(.0,coord.x)*paint.a),1.);
   #include <colorspace_fragment>
 }`,
  });
  const mesh = new T.SkinnedMesh(g, mat);
  for (const part of m.meshes) part.visible = false;
  m.meshes[0].parent.add(mesh);
  mesh.bind(m.meshes[0].skeleton, new T.Matrix4());
  mesh.frustumCulled = false;
  return {
    ...m,
    triangles: g.index.count / 3,
    dispose() {
      g.dispose();
      mat.dispose();
      map.dispose();
      m.dispose();
    },
  };
}
