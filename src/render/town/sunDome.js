// The glass bell, the nursery and the tree it sends into the world. Angles in radians, dimensions in metres.
// One draw per material, including all eight moving panes. No individual objects for twigs, leaves or motes.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dressBark, LAYERS, loadLand } from '../nature/land.js';
import { CHARGE, WONDERS } from '../../sim/data/wonders.js';
import { clamp, seeded, ss } from '../kit/random.js';

const { sin, cos, PI } = Math, V = (x, y, z) => new T.Vector3(x, y, z);
const polar = (a, r, h) => V(sin(a) * r, h, cos(a) * r);
const R = 9.5, H = 18.5, PANES = 8, arc = PI / PANES;
const radians = (j) => j * 2 * arc;

function batch() {
  const parts = [];
  function add(shape, color, at = V(0, 0, 0)) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    const c = new T.Color(color), attr = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3);
    for (let i = 0; i < attr.count; i++) attr.setXYZ(i, c.r, c.g, c.b);
    g.setAttribute('color', attr);
    parts.push(g.translate(at.x, at.y, at.z));
  }
  return { add, finish: () => parts.length ? mergeGeometries(parts) : null };
}

function petal() {
  // A cylindrical wall and a spherical cap on a common hinge. A narrow reveal between the leaves.
  const at = (u, v) => {
    const a = (2 * u - 1) * (arc - 0.003), t = Math.max(0, v - 1) * PI / 2;
    return polar(a, R * cos(t), Math.min(1, v) * H + R * sin(t)).sub(V(0, 0, R));
  };
  const pane = new T.PlaneGeometry(1, 1, 8, 12), pos = pane.attributes.position, trim = batch();
  for (let j = 0; j <= 12; j++) for (let i = 0; i <= 8; i++) {
    const p = at(i / 8, j === 12 ? 0 : 1 + (11 - j) / 11);
    pos.setXYZ(9 * j + i, p.x, p.y, p.z);
  }
  pane.computeVertexNormals();
  for (const u of [0, 1]) {
    const points = [at(u, 0), at(u, 0.65), ...Array.from({ length: 13 }, (_, j) => at(u, 1 + j / 12))];
    trim.add(new T.TubeGeometry(new T.CatmullRomCurve3(points), 28, 0.113, 6), '#ffbf42');
    for (let j = 0; j < 5; j++) {
      const o = at(u, 0.77 + j * 0.052);
      trim.add(new T.OctahedronGeometry(1).scale(0.2, 0.65, 0.09).rotateZ(u ? 0.64 : -0.64).rotateY(u ? arc : -arc), '#ffd766', o.add(V(u ? -0.31 : 0.31, 0, 0.14)));
    }
  }
  for (const v of [0.02, 1.94]) {
    const path = Array.from({ length: 10 }, (_, j) => at(j / 9, v));
    trim.add(new T.TubeGeometry(new T.CatmullRomCurve3(path), 9, 0.11, 6), '#ffc34c');
  }
  return [pane, trim.finish()];
}

/** Tapered, twisting boughs, buttresses and whorls of smaller branches, all joined to the parent curve. */
function grove(simple) {
  const { rr, pick } = seeded(141), wood = batch(), leaves = batch(), roots = batch();
  const limb = (b, points, width, end, tint) => {
    const line = new T.CatmullRomCurve3(points), steps = (points.length - 1) * (simple ? 2 : 4), sides = simple ? 5 : 8;
    const g = new T.TubeGeometry(line, steps, 1, sides), { position: p, uv } = g.attributes;
    // Whole tiles around the circumference close the seam. Follow the curve, including horizontal roots.
    const wrap = Math.max(1, Math.round(width * 1.45)) * LAYERS.olive.size, length = line.getLength() * .28;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, mid = line.getPointAt(t);
      for (let j = 0; j <= sides; j++) {
        const k = i * (sides + 1) + j, v = V(0, 0, 0).fromBufferAttribute(p, k);
        const a = 2 * PI * j / sides, ridge = sin(3 * a + 5 * t) + .5 * sin(5 * a - 7 * t);
        v.sub(mid).multiplyScalar((end + (width - end) * (1 - t) ** 1.45) * (1 + .055 * ridge)).add(mid);
        uv.setXY(k, j / sides * wrap, t * length);
        p.setXYZ(k, v.x, v.y, v.z);
      }
    }
    g.computeVertexNormals();
    const n = g.attributes.normal;
    for (let i = 0; i <= steps; i++) {
      const k = i * (sides + 1), average = V().fromBufferAttribute(n, k).add(V().fromBufferAttribute(n, k + sides)).normalize();
      for (const j of [k, k + sides]) n.setXYZ(j, average.x, average.y, average.z);
    }
    b.add(g, tint); return line;
  };
  const core = limb(wood, [V(0, -0.25, 0), V(0.45, 4, 0), V(-0.49, 8, 0.5), V(-0.35, 12, -0.28), V(0.75, 15, 0), V(0, 21, 0)], 2.15, 0.42, '#744a2c');
  for (let i = 0; i < 12; i++) {
    const a = 2.4 * i, r = rr(5, 9);
    limb(roots, [polar(a, 0.35, 3.8), polar(a + 0.45, 1.6, 1), polar(a, r * 0.6, 0.37), polar(a - 0.27, r, -0.17)], 1.22, 0.1, '#86542e');
    if (i % 2) limb(wood, Array.from({ length: 10 }, (_, j) => core.getPoint(j / 13).add(polar(a + j * 0.44, 1.69 - j * 0.135, 0))), 0.64, 0.13, '#99683b');
  }
  const greens = ['#47761c', '#9db726', '#c4ce38', '#849521', '#d2dc47'];
  for (let i = 0; i < 18; i++) {
    const a = 2.4 * i, t = i / 18, h = 13 + 10 * t, r = (1 - t ** 3) * rr(4.8, 6.35);
    const branch = limb(wood, [core.getPoint(0.31 + t * 0.49), polar(a - 0.43, r * 0.38, h - 4.2), polar(a + 0.18, r * 0.8, h - 2.8), polar(a, r, h)], 0.77, 0.1, '#704423');
    for (const side of [-1, 0, 1]) {
      const end = polar(a + side * 0.32, r * (side ? 0.84 : 1), h + rr(-0.6, 0.55));
      if (side) limb(wood, [branch.getPoint(0.58), end.clone().add(V(0, -1.6, 0)), end], 0.34, 0.04, '#815530');
      const scale = rr(1.7, 2.55);
      leaves.add(new T.IcosahedronGeometry(scale, simple ? 0 : 1).rotateY(a).scale(1, 0.68, 0.9), pick(greens), end);
      if (!simple) for (let j = 0; j < 19; j++) {
        const q = polar(j * 2.4, scale * rr(0.58, 1.05), rr(-0.8, 1.25)).add(end);
        leaves.add(new T.OctahedronGeometry(rr(0.43, 0.92)).scale(1, 0.66, 0.8).rotateY(j).rotateZ(rr(-0.8, 0.8)), pick(greens), q);
      }
    }
  }
  return [roots.finish(), wood.finish(), leaves.finish()];
}

const surface = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
function mesh(root, geom, mat) {
  const m = new T.Mesh(geom, mat); m.castShadow = m.receiveShadow = true; root.add(m); return m;
}
function clear(root, shared) {
  root.removeFromParent();
  root.traverse((m) => {
    if (!m.isMesh && !m.isPoints) return;
    if (!shared?.tree?.includes(m.geometry)) m.geometry.dispose();
    m.material.dispose();
    if (m.isInstancedMesh) m.dispose();
  });
}

// Keep the expensive branch meshes on the GPU while any dome or tree is alive.
function sapling(root, simple, shared) {
  const [base, trunk, crown] = shared ? (shared.tree ??= grove(simple)) : grove(simple);
  const clock = { value: 0 };
  const roots = mesh(root, base, surface()), stem = mesh(root, trunk, surface()), leaves = mesh(root, crown, surface());
  // The lower left patch of the shared foliage atlas is a full bed of leaves.
  if (typeof document !== 'undefined' && !simple) {
    const atlas = shared?.atlas ?? new T.TextureLoader().load(`${import.meta.env.BASE_URL}textures/foliage/good.webp`);
    atlas.colorSpace = T.SRGBColorSpace;
    atlas.repeat.set(0.37, 0.45); atlas.offset.set(0.01, 0.02);
    leaves.material.map = atlas;
    if (shared) shared.atlas = atlas;
    else leaves.material.addEventListener('dispose', () => atlas.dispose());
  }
  leaves.material.onBeforeCompile = (shader) => {
    shader.uniforms.uBreeze = clock;
    shader.vertexShader = 'uniform float uBreeze;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed = position;
      transformed.xz += vec2(sin(uBreeze + position.y * 1.4), cos(uBreeze * 0.7 + position.x)) * 0.105;
    `);
  };
  leaves.material.transparent = true;
  if (!simple) {
    loadLand();
    roots.material.onBeforeCompile = stem.material.onBeforeCompile = dressBark;
  }
  return (time, size, canopy, gold, alpha) => {
    clock.value = time;
    roots.scale.setScalar(size);
    stem.scale.set(size, size, size);
    leaves.scale.set(size * canopy, size * canopy, size * canopy);
    leaves.position.y = size * (1 - canopy) * 18;
    leaves.material.color.setRGB((simple ? 1 : 2.45) + gold * 4, simple ? 1 : 1.65, 1 - gold * 0.35);
    leaves.material.emissive.setRGB(0.22 * gold, 0.105 * gold, 0.009 * gold);
    leaves.material.opacity = alpha;
    stem.material.emissive.setRGB(0.045 * gold, 0.018 * gold, 0.002);
    roots.material.emissive.copy(stem.material.emissive);
  };
}

export function sunDome(parent, simple = false, shared) {
  const root = new T.Group(); parent.add(root);
  const [pane, trim] = petal();
  const glass = new T.MeshPhongMaterial({ color: '#87deea', specular: '#ffffff', shininess: 45, side: T.DoubleSide, transparent: true, depthWrite: false, opacity: 0.18 });
  // Glancing reflections describe the curve without obscuring the tree.
  glass.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      float edge = 1.0 - abs(dot(normalize(vViewPosition), normal));
      diffuseColor.a += 0.48 * pow(edge, 2.4);
      outgoingLight += vec3(0.35, 0.74, 0.95) * edge;
      #include <opaque_fragment>
    `);
  };
  const ribs = new T.InstancedMesh(trim, new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.32, roughness: 0.29 }), PANES);
  const panes = new T.InstancedMesh(pane, glass, PANES);
  ribs.castShadow = true; panes.renderOrder = 3; root.add(panes, ribs);
  const sun = batch();
  sun.add(new T.SphereGeometry(0.9, 16, 10), '#ffd362');
  for (let i = 0; i < 16; i++) {
    const a = PI * i / 8;
    sun.add(new T.OctahedronGeometry(1).scale(0.17, i % 2 ? 0.53 : 0.95, 0.18).rotateZ(a), '#ffbd29', V(-sin(a), cos(a), 0).multiplyScalar(1.35));
  }
  const crest = mesh(root, sun.finish(), surface());
  crest.position.y = H + R + 1.95; crest.material.emissive.set('#ae5e0b');
  const grow = sapling(root, simple, shared), pivot = new T.Object3D();
  let open = -1;
  function show(time, charge, lid, fading = 1, good = 1) {
    const size = (0.092 + charge ** 0.8 * 0.91 + 0.22 * lid) * fading;
    grow(time, size, 1 + lid * 0.42, ss(0.68, 0.98, charge), 1);
    ribs.material.color.setRGB(0.76 + 0.24 * good, 0.59 + 0.41 * good, 0.62 + 0.38 * good);
    glass.color.setRGB(0.24, 0.48 + 0.34 * good, 0.63 + 0.33 * good);
    crest.scale.setScalar(1 - ss(0, 0.25, lid));
    if (lid === open) return;
    open = lid;
    for (let i = 0; i < PANES; i++) {
      const a = radians(i);
      pivot.position.copy(polar(a, R, 0));
      pivot.rotation.set(lid * 0.59, a, 0, 'YXZ'); pivot.updateMatrix();
      for (const m of [panes, ribs]) m.setMatrixAt(i, pivot.matrix);
    }
    for (const m of [panes, ribs]) { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); }
  }
  return { root, show, dispose: () => clear(root, shared) };
}

// A single stream of leaf-shaped points travels along an arc. Its position follows the
// warning clock even on reload, at high game speed and while the game is paused.
function swarm(root, simple) {
  const count = simple ? 1024 : 3072, g = new T.BufferGeometry(), { rnd } = seeded(911);
  g.setAttribute('position', new T.BufferAttribute(Float32Array.from({ length: count * 3 }, rnd), 3));
  const uniforms = { origin: { value: V(0, 0, 0) }, progress: { value: 0 } };
  const m = new T.ShaderMaterial({ uniforms, transparent: true, depthWrite: false,
    vertexShader: `
      uniform vec3 origin;
      uniform float progress;
      varying float phase;
      void main() {
        float t = smoothstep(0., 1., progress * 1.55 - position.x * .55);
        phase = position.y * 6.283 + t * 19.;
        vec3 p = origin * (1.-t);
        p.y += 1. + 38. * sin(3.14159 * t);
        p += vec3(cos(phase), sin(phase + position.x * 14.), sin(phase)) * position.z * (8.-6.*t);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
        gl_PointSize = clamp((120. + position.z * 280.) / gl_Position.w, 1.5, 16.);
      }`,
    fragmentShader: `
      varying float phase;
      void main() {
        vec2 v = gl_PointCoord - 0.5;
        v = mat2(cos(phase),sin(phase),-sin(phase),cos(phase)) * v;
        if(length(v * vec2(1.,2.2)) > .49) discard;
        gl_FragColor = vec4(1.7, .82 + .36 * sin(phase), .14, .92);
      }` });
  const points = new T.Points(g, m); points.frustumCulled = false; root.add(points);
  return { points, uniforms };
}

function inBloom(root, sim, e, y, simple) {
  const { rr, pick } = seeded(e.id + 4), flowers = batch(), wings = batch();
  for (let i = 0; i < (simple ? 40 : 116); i++) {
    const p = polar(i * 2.4, rr(4, 20), 0);
    p.y = sim.terrain.heightAt(e.x + Math.round(p.x * 1000), e.z + Math.round(p.z * 1000)) / 1000 - y;
    if (p.y + y <= 0) continue;
    const c = pick(['#ffaca3', '#fff36b', '#fff8df']);
    for (let j = -1; j <= 1; j++) {
      flowers.add(new T.OctahedronGeometry(0.42).scale(0.9, 1, 0.64).rotateZ(j * 0.7), '#68ac35', p.clone().add(V(j * 0.33, 0.15, 0)));
      flowers.add(new T.IcosahedronGeometry(0.16), c, p.clone().add(V(j * 0.34, 0.54, 0)));
    }
    if (i < 12) for (const s of [-1, 1]) wings.add(new T.OctahedronGeometry(0.22).scale(1, 0.14, 1).rotateZ(s * 0.75), c, p.clone().add(V(s * 0.16, 1.4, 0)));
  }
  const bed = flowers.finish(), butterflies = wings.finish();
  if (bed) mesh(root, bed, surface());
  if (!butterflies) return;
  const b = mesh(root, butterflies, surface());
  b.castShadow = false;
  return b;
}

export function gardens(ctx, parent) {
  const records = new Map(), simple = ctx.quality.tier === 'low';
  const shared = {};
  function release() {
    if (!shared.tree) return;
    for (const g of shared.tree) g.dispose();
    shared.atlas?.dispose();
    shared.tree = shared.atlas = null;
  }
  function plant(e) {
    const root = new T.Group(); parent.add(root);
    const y = ctx.sim.terrain.heightAt(e.x, e.z) / 1000;
    root.position.set(e.x / 1000, y, e.z / 1000);
    const grow = sapling(root, simple, shared), flight = e.sx !== undefined ? swarm(root, simple) : null;
    if (flight) flight.uniforms.origin.value.set((e.sx - e.x) / 1000, ctx.sim.terrain.heightAt(e.sx, e.sz) / 1000 + 22 - y, (e.sz - e.z) / 1000);
    const garden = new T.Group(); root.add(garden);
    const wings = inBloom(garden, ctx.sim, e, y, simple);
    return { root, dispose: () => clear(root, shared), update(time, age) {
      if (flight) { flight.points.visible = age < 0; flight.uniforms.progress.value = clamp(1 + age / 10); }
      garden.visible = age > 2;
      if (wings) wings.position.set(sin(time), 0.5 * sin(time * 4), cos(time * 1.2));
      const left = WONDERS.worldtree.ticks / 10 - age;
      const eye = ctx.camera.position, d = Math.hypot(eye.x - root.position.x, eye.z - root.position.z);
      const alpha = 1 - 0.78 * ss(0.5, 1.5, (eye.y - y) / Math.max(1, d));
      const adult = ss(0.4, 6, age), fade = ss(0, 12, left);
      const size = (0.32 * ss(0, 1.4, age) + 1.76 * adult) * (0.34 + 0.66 * ss(0, 4, left));
      grow(time, size, ss(1.5, 6, age) * 1.24, fade * 0.78, alpha);
    } };
  }
  function update({ time, dt, alpha = 1 }, buildings) {
    const { sim } = ctx;
    for (const rec of records.values()) rec.live = false;
    const casting = sim.count('wonder') ? new Map() : null;
    for (const e of sim.all('wonder')) if (e.type === 'worldtree') {
      if (e.source && sim.tick < e.from) casting.set(e.source, e);
      if (!records.has(e.id)) records.set(e.id, plant(e));
      const rec = records.get(e.id); rec.live = true;
      rec.update(time, (sim.tick - e.from + alpha) / 10);
    }
    for (const { b, y, form } of buildings.values()) if (b.type === 'worldtree' && !b.site) {
      const q = clamp((b.charge ?? 0) / CHARGE.need);
      if (!records.has(b.id)) records.set(b.id, { ...sunDome(parent, simple, shared), open: q >= 1 ? 1 : 0 });
      const rec = records.get(b.id); rec.live = true;
      const cast = casting?.get(b.id);
      const releasing = cast ? (sim.tick - cast.from + alpha) / 10 + 10 : 10;
      const ready = q >= 1 || releasing < 2;
      rec.open = clamp(rec.open + (ready ? 1 : -1) * dt / 1.6);
      if (cast) rec.open = 1 - ss(2, 4, releasing);
      rec.root.position.set(b.x / 1000, y + 1.45, b.z / 1000);
      rec.show(time, releasing < 2 ? 1 : q, ss(0, 1, rec.open), releasing < 2 ? 1 - ss(0, 2, releasing) : ss(2, 4, releasing), form);
    }
    for (const [id, r] of records) if (!r.live) { r.dispose(); records.delete(id); }
    if (!records.size) release();
  }
  return { update, records, reset() { for (const r of records.values()) r.dispose(); records.clear(); release(); } };
}
