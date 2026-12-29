import { CameraRig } from '../../../src/game/CameraRig.js';
import { RANGE } from '../../../src/render/near/levels.js';
import { MeshoptSimplifier as simplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { makeTrials } from '../trio/preview.js';
import { FIXED } from '../../../src/render/near/speakers.js';
// Use the game renderer and its animation workers in a dedicated browser page.
import * as T from 'three';
import { createPeople } from '../../../src/render/views/people.js';
import { pickQuality } from '../../../src/render/quality.js';
import { Sim } from '../../../src/sim/sim.js';
import { addPerson, addTown } from '../../../src/sim/town.js';
import { YEAR } from '../../../src/sim/data/people.js';
import { DAY } from '../../../src/sim/fixed.js';

export async function review(tier, mode) {
  const quality = pickQuality(new URLSearchParams('quality=' + tier)),
    renderer = new T.WebGLRenderer({ alpha: true, antialias: quality.antialias, preserveDrawingBuffer: true }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 16 / 9, 0.2, 400),
    sim = new Sim({ land: 'empty' }),
    town = addTown(sim, { god: 0, x: 256000, z: 256000 });
  let width, height;
  const rig = new CameraRig(
    camera,
    () => sim.terrain,
    () => sim,
  );
  const crop = () => camera.setViewOffset(1920, 1080, (1920 - width) / 2, (1080 - height) / 2, width, height);
  scene.background = null;
  renderer.setClearColor(0, 0);
  const sun = new T.DirectionalLight(0xffedd7, 2.1);
  sun.position.set(-4, 7, 4);
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xffdbbb, 1.8));
  FIXED.testboy = 'boy';
  const group = ['testboy', 'nuri', 'hromm'].map((named, i) => {
    const p = addPerson(sim, town, 256000 + (i - 1) * 1320, 256000, { days: ([9, 32, 40][i] * YEAR) / DAY, sex: i === 1 ? 1 : 0 });
    return Object.assign(p, { named, rot: 0, anim: 'stand' });
  });
  const align = { at: () => 1 },
    view = createPeople({
      scene,
      camera,
      renderer,
      quality,
      sim,
      world: {},
      align,
      hand: { x: 0, y: 90, z: 0, visible: false, holding: 0 },
    });
  // Omit the floating campaign markers. Only people contribute to renderer.info.
  const { near, far } = view.stats;
  view.stats.badges.add = () => {};
  near.stage.names = [];
  await far.ready;
  const y = sim.terrain.heightAt(256000, 256000) / 1000;
  const pool = far.pools[0],
    trials = await makeTrials(pool);
  let time = 0,
    travelled = 0;
  function frame(d, dt = 0.05) {
    if (mode === 'pixels' || mode === 'native') {
      rig.lookAt(256, 256, { dist: d, instant: true });
      rig.update();
    } else {
      const a = 0.32;
      camera.position.set(256, y + 0.85 + d * Math.sin(a), 256 + travelled + d * Math.cos(a));
      camera.lookAt(256, y + 0.85, 256 + travelled);
      camera.updateMatrixWorld();
    }
    time += dt;
    view.update({
      dt,
      time,
      alpha: 1,
      sim,
      pos: (id) => {
        const p = sim.get(id);
        return p && { x: p.x / 1000, y, z: p.z / 1000 + travelled };
      },
    });
  }
  // Force the representation in this isolated test page. The camera gets
  // its real projection after the levels have settled.
  await simplifier.ready;
  const memo = { light: new WeakMap(), lean: new WeakMap() };
  function thin(g, part, person, version) {
    const reduced = memo[version];
    if (reduced.has(g)) return reduced.get(g);
    const a = g.attributes,
      p = a.position;
    if (!g.index || g.groups.length || !p || g.index.count < 240) return g.index;
    const ratio =
      person === 'soldier-fjell-sword'
        ? 0.76
        : part === 'face'
          ? 0.6
          : part === 'hands'
            ? 0.62
            : part === 'mane' || part === 'braid'
              ? 0.27
              : part === 'boots'
                ? 0.26
                : 0.37;
    const target = Math.max(60, Math.floor((g.index.count * ratio * (version === 'lean' ? 0.52 : 1)) / 3)) * 3;
    const read = (attr, i) => [attr.getX(i), attr.getY(i), attr.getZ(i)];
    const xyz = new Float32Array(p.count * 3),
      aux = new Float32Array(p.count * 5);
    for (let i = 0; i < p.count; i++) {
      xyz.set(read(p, i), i * 3);
      if (a.normal) aux.set(read(a.normal, i), i * 5);
      if (a.uv) aux.set([a.uv.getX(i), a.uv.getY(i)], i * 5 + 3);
    }
    const [idx] = simplifier.simplifyWithAttributes(g.index.array, xyz, 3, aux, 5, [0.16, 0.16, 0.16, 0.4, 0.4], null, target, 0.15, [
      'Permissive',
    ]);
    if (!idx.length || idx.some((i) => i >= p.count)) throw Error('Invalid indices ' + part);
    const index = new T.BufferAttribute(idx, 1);
    reduced.set(g, index);
    return index;
  }
  if (mode === 'pixels' || mode === 'native')
    return async (d) => {
      const close = d < 17;
      const ready = () => far.stats.faces && (close ? near.stats.middle === 3 && pool.count === 0 : pool.count === 3 && !near.stats.middle);
      for (let i = 0; i < 32; i++) frame(d);
      for (let i = 0; i < 1000 && (!ready() || near.stats.steps.jobs.length); i++) {
        await new Promise((r) => setTimeout(r, 12));
        frame(d);
      }
      for (let i = 0; i < 20; i++) frame(d);
      if (!ready() || rig.dist !== d)
        throw Error('Incorrect camera distance or LOD ' + JSON.stringify([rig.dist, d, near.stats.middle, pool.count]));
      const shots = {},
        metrics = { d, tilt: rig.tilt };
      const record = (key) => {
        for (const h of mode === 'native' ? [1080] : [720, 768, 900, 1080, 1440, 2160]) {
          const w = Math.round((h * 16) / 9),
            unit = h / 1080;
          const left = Math.round(w / 2) - Math.ceil((3180 / d) * unit),
            top = h / 2 - Math.ceil((3050 / d) * unit);
          width = Math.round(w / 2 - left) * 2;
          height = h / 2 - top + Math.ceil((360 / d) * unit);
          if (mode === 'native') {
            renderer.setSize(1920, 1080);
            camera.clearViewOffset();
            camera.aspect = 1920 / 1080;
            camera.updateProjectionMatrix();
            renderer.setClearColor(0xb8c3a8, 1);
          } else {
            renderer.setSize(width, height);
            camera.setViewOffset(w, h, left, top, width, height);
          }
          renderer.render(scene, camera);
          const { triangles, calls } = renderer.info.render;
          shots[key + '-' + h] = renderer.domElement.toDataURL();
          metrics[key] = { triangles, calls };
          camera.clearViewOffset();
        }
      };
      record('today');
      if (close) {
        const backup = new Map();
        for (const x of near.stats.places.list.filter((x) => x.busy)) {
          const h = x.thing.levels[1].human;
          for (const mesh of h.meshes) {
            const g = mesh.geometry;
            if (backup.has(g) || !g.index) continue;
            const part = Object.keys(h.parts).find((k) => h.parts[k] === mesh) || 'eye';
            backup.set(g, g.index);
            g.setIndex(thin(g, part, x.person, 'light'));
          }
        }
        record('proposal');
        for (const [g, i] of backup) g.setIndex(i);
      } else {
        const { geometry, material } = pool.mesh;
        Object.assign(pool.mesh, trials[1000]);
        record('proposal');
        Object.assign(pool.mesh, { geometry, material });
      }
      return { shots, metrics };
    };
  async function settle(kind) {
    RANGE.near = kind === 'full' ? 15 : 0;
    RANGE.middle = kind === 'far' ? 0 : 17;
    const ok = () =>
      far.stats.faces &&
      (kind === 'full'
        ? near.stats.near === 3 && !near.stats.middle
        : kind === 'middle'
          ? near.stats.middle === 3 && !near.stats.near
          : pool.count === 3 && !near.stats.middle && !near.stats.near);
    for (let i = 0; i < 32; i++) frame(8);
    for (let i = 0; i < 1100 && (!ok() || near.stats.steps.jobs.length); i++) {
      await new Promise((r) => setTimeout(r, 12));
      frame(8);
    }
    for (let i = 0; i < 20; i++) frame(8);
    if (!ok()) throw Error('Missing ' + kind + ' ' + JSON.stringify([near.stats.near, near.stats.middle, pool.count]));
  }
  return async (angle, kind) => {
    const walking = kind === 'walk';
    if (walking) kind = 'middle';
    for (const p of group) p.rot = Math.round((angle * 2048) / Math.PI);
    if (kind === 'full') sim.tick++;
    if (walking) {
      for (const p of group) p.anim = 'walk';
      if (!travelled) await settle(kind);
      sim.tick++;
      travelled += 1.1 / 20;
      frame(8, 0.05);
    } else await settle(kind);
    const models = near.stats.places.list.filter((x) => x.busy);
    const shots = {},
      metrics = {};
    const record = (key) => {
      const counts = Object.fromEntries(models.map((x) => [x.person, x.thing.levels[kind === 'full' ? 0 : 1].human.triangles]));
      for (const d of walking ? [8] : [4, 6, 8, 12, 16]) {
        [width, height] = [Math.ceil(6100 / d / 2) * 2, Math.ceil(3190 / d / 2) * 2];
        renderer.setSize(width, height);
        camera.position.set(256, y + 0.85 + d * Math.sin(0.32), 256 + travelled + d * Math.cos(0.32));
        camera.lookAt(256, y + 0.85, 256 + travelled);
        camera.updateMatrixWorld();
        crop();
        renderer.render(scene, camera);
        const { triangles, calls } = renderer.info.render;
        shots[key + '-' + d] = walking ? renderer.domElement.toDataURL('image/webp', 0.94) : renderer.domElement.toDataURL();
        metrics[key + '-' + d] = { triangles, calls, counts };
        camera.clearViewOffset();
      }
    };
    if (kind === 'far') {
      const { geometry, material } = pool.mesh;
      const actual = Array.from({ length: pool.count }, (_, i) => pool.who[4 * i] % 128);
      if (!trials.ids.every((i) => actual.includes(i))) throw Error('Cast mismatch');
      for (const n of [1000, 3000]) {
        Object.assign(pool.mesh, trials[n]);
        record('far' + n);
      }
      Object.assign(pool.mesh, { geometry, material });
    } else {
      if (models.length !== 3) throw Error('Missing models ' + models.length);
      record(kind);
      if (kind === 'middle')
        for (const version of ['light', 'lean']) {
          const original = new Map();
          for (const x of models) {
            const h = x.thing.levels[1].human;
            for (const mesh of h.meshes) {
              const g = mesh.geometry;
              if (original.has(g) || !g.index) continue;
              const part = Object.keys(h.parts).find((k) => h.parts[k] === mesh) || 'eye';
              original.set(g, g.index);
              g.setIndex(thin(g, part, x.person, version));
            }
          }
          record(version);
          for (const [g, i] of original) g.setIndex(i);
        }
    }
    return { shots, metrics };
  };
}
