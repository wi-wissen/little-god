import { makeTrials } from './preview.js';
import { FIXED } from '../../../src/render/near/speakers.js';
// Browser side of far-review.mjs. Use the same Three.js module and workers as the game.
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
  const crop = () => camera.setViewOffset(1920, 1080, (1920 - width) / 2, (1080 - height) / 2, width, height);
  scene.background = null;
  renderer.setClearColor(0, 0);
  const sun = new T.DirectionalLight(0xffedd7, 2.1);
  sun.position.set(-4, 7, 4);
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xffdbbb, 1.8));
  FIXED.testboy = 'boy';
  const group = ['testboy', 'nuri', 'hromm'].map((named, i) => {
    const p = addPerson(sim, town, 256000 + (i - 1) * 1630, 256000, { days: ([9, 32, 40][i] * YEAR) / DAY, sex: i === 1 ? 1 : 0 });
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
    const a = 0.32;
    camera.position.set(256, y + 0.8 + d * Math.sin(a), 256 + travelled + d * Math.cos(a));
    camera.lookAt(256, y + 0.8, 256 + travelled);
    camera.updateMatrixWorld();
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
  return async (d, good, angle = 0) => {
    align.at = () => good;
    if (mode === 'walk' && d === 60 && group.length === 3) {
      for (let i = 3; i < 20; i++) {
        const p = addPerson(sim, town, 256000 + ((i % 5) - 2) * 1400, 254000 - Math.floor(i / 5) * 1600, {
          days: (32 * YEAR) / DAY,
          sex: i % 3 === 1 ? 1 : 0,
        });
        group.push(Object.assign(p, { named: group[i % 3].named }));
      }
    }
    [width, height] = { 10: [790, 360], 20: [386, 184], 30: [284, 132], 40: [228, 106], 60: [162, 80] }[d];
    renderer.setSize(width, height);
    for (const p of group) {
      p.rot = Math.round((angle * 2048) / Math.PI);
      p.anim = mode === 'walk' ? 'walk' : 'stand';
    }
    sim.tick++;
    if (mode !== 'walk' || !travelled || d === 60) for (let i = 0; i < 32; i++) frame(d);
    for (let i = 0; i < 500 && (near.stats.steps.jobs.length || !far.stats.faces || (d === 10 && near.stats.middle < 3)); i++) {
      await new Promise((r) => setTimeout(r, 10));
      frame(d, 0.02);
    }
    if (mode !== 'walk' || !travelled || d === 60) for (let i = 0; i < 25; i++) frame(d);
    if (mode === 'walk') {
      travelled += 1.1 / 20;
      sim.tick++;
      frame(d, 0.05);
    }
    const actual = Array.from({ length: pool.count }, (_, i) => pool.who[4 * i] % 128);
    if (
      !far.stats.faces ||
      !far.stats.ready ||
      (d === 10 && near.stats.middle !== 3) ||
      (d >= 20 && d < 45 && (pool.count !== 3 || !trials.ids.every((i) => actual.includes(i))))
    )
      throw Error(JSON.stringify({ actual, ids: trials.ids, d, middle: near.stats.middle, ...far.stats }));
    crop();
    const shots = {},
      metrics = { d, good, angle, middle: near.stats.middle, ...far.stats };
    const { mesh } = pool,
      backup = { geometry: mesh.geometry, material: mesh.material };
    for (const [key, trial] of Object.entries(
      pool.count ? { old: backup, new: trials[d < 30 ? 3000 : 1000], ...(d === 20 ? { small: trials[1000] } : {}) } : { same: backup },
    )) {
      Object.assign(mesh, trial);
      renderer.render(scene, camera);
      shots[key] = renderer.domElement.toDataURL();
      const { triangles, calls } = renderer.info.render;
      metrics[key] = { triangles, calls };
    }
    Object.assign(mesh, backup);
    camera.clearViewOffset();
    return { shots, metrics };
  };
}
