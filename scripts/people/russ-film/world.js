import * as T from 'three';
import { CameraRig } from '/src/game/CameraRig.js';
import { createPeople } from '/src/render/views/people.js';
import { pickQuality } from '/src/render/quality.js';
import { Sim } from '/src/sim/sim.js';
import { addPerson, addTown } from '/src/sim/town.js';
import { YEAR } from '/src/sim/data/people.js';
import { DAY } from '/src/sim/fixed.js';
import { unpack, load } from '/src/render/models/folk/scene/pack.js';
import { createAdvisor } from '/src/render/models/advisors.js';
import { STANCES, posture } from '/src/render/near/advisorActs.js';
import { plan, LIMITS } from '/src/render/near/levels.js';
import { REACH } from '/src/render/near/far.js';
import * as flaum from '/src/render/models/flaumFilm.js';
import * as russ from '/src/render/models/russFilm.js';
import { pictures, speak } from './game.js';
import { distant } from './worldFar.js';

const W = 3840,
  H = 2160;
async function asset(key) {
  const r = await fetch('/scripts/people/work/' + key + '.bin');
  if (!r.ok) throw Error(key);
  return unpack(await r.arrayBuffer());
}
async function model(n, level) {
  const light = level === 'mid',
    tier = light ? 'low' : 'high';
  const src = level === 'dialogue' ? await load('advisor-' + n) : await asset('world/' + n + '-' + level);
  const baked = await asset(n + '-' + tier + '/body');
  const m = createAdvisor(n, src, await pictures(n, light), { light, film: { ...{ flaum, russ }[n], baked, tier } });
  return m;
}
function sheet() {
  const board = document.createElement('canvas');
  board.width = W;
  board.height = H;
  const ctx = board.getContext('2d', { alpha: false });
  ctx.fillStyle = '#b8c3a8';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = (s, x, y, sz, b = false) => {
    ctx.fillStyle = '#243a32';
    ctx.font = (b ? '600 ' : '') + sz + 'px "DejaVu Sans"';
    ctx.fillText(s, x, y);
  };
  const rule = (x, y, w, h) => {
    ctx.fillStyle = '#81937e';
    ctx.fillRect(x, y, w, h);
  };
  return { ctx, label, rule, jpg: () => board.toDataURL('image/jpeg', 0.98) };
}
export async function setup() {
  const quality = pickQuality(new URLSearchParams('quality=high'));
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
  renderer.setClearColor(0, 0);
  const camera = new T.PerspectiveCamera(40, W / H, 0.5, 2500);
  const models = {};
  for (const n of ['flaum', 'russ']) {
    const near = await model(n, 'near'),
      mid = await model(n, 'mid');
    models[n] = { near, mid, dialogue: await model(n, 'dialogue') };
  }
  return async () => {
    const counts = [],
      screens = [];
    const dialog = sheet(),
      studio = new T.Scene();
    for (const [j, n] of ['flaum', 'russ'].entries()) {
      const y = 550 + j * 965;
      dialog.label((j ? 'Ruß' : 'Flaum') + '   ·   Sprechgröße bei 4K', 1920, y - 388, 56, true);
      for (const [i, key] of ['dialogue', 'near', 'mid'].entries()) {
        const m = models[n][key],
          x = 840 + i * 1080;
        speak(m, n, camera);
        studio.add(m.object);
        renderer.setSize(620, 680);
        camera.setViewOffset(W, H, 1610, 740, 620, 680);
        renderer.render(studio, camera);
        dialog.ctx.drawImage(renderer.domElement, x - 310, y - 340);
        studio.remove(m.object);
        camera.clearViewOffset();
        dialog.label(['Eigene Dialogstufe', 'Nahmodell der Spielwelt', 'Mittelstufe der Spielwelt'][i], x, y + 351, 42, true);
        dialog.label(m.triangles.toLocaleString('de-DE') + ' Dreiecke', x, y + 410, 34);
      }
    }
    dialog.rule(140, 1030, 3560, 2);
    dialog.label('Drei Modelle bei derselben Kameraskala     ·     3.840 × 2.160', 1920, 2062, 36);
    screens.push(dialog.jpg());
    const scene = new T.Scene(),
      sim = new Sim({ land: 'empty' }),
      town = addTown(sim, { god: 0, x: 256000, z: 256000 });
    const mira = Object.assign(addPerson(sim, town, 256000, 256000, { days: (18 * YEAR) / DAY, sex: 1 }), { named: 'mira', rot: 0, anim: 'stand' });
    const rig = new CameraRig(
      camera,
      () => sim.terrain,
      () => sim,
    );
    const sun = new T.DirectionalLight(0xffedd7, 2.1);
    sun.position.set(-4, 7, 4);
    scene.add(sun, new T.HemisphereLight(0xfffaff, 0xffdbbb, 1.8));
    const view = createPeople({
      scene,
      camera,
      renderer,
      quality,
      sim,
      world: {},
      align: { at: () => 1 },
      hand: { x: 0, y: 90, z: 0, visible: false, holding: 0 },
    });
    const { near, far } = view.stats;
    view.stats.badges.add = () => {};
    near.stage.names = [];
    await far.ready;
    const ground = sim.terrain.heightAt(256000, 256000) / 1000;
    let time = 0;
    function tick() {
      rig.update();
      time += 0.05;
      view.update({
        dt: 0.05,
        time,
        alpha: 1,
        sim,
        pos: (id) => {
          const p = sim.get(id);
          return p && { x: p.x / 1000, y: ground, z: p.z / 1000 };
        },
      });
    }
    const board = sheet();
    board.label('Flaum, Mira und Ruß   ·   Spielwelt in 4K', 1920, 106, 58, true);
    const shots = [
      [4, 1100, 1100, 2100, 1660],
      [10, 3010, 575, 1500, 740],
      [26, 3010, 1210, 960, 454],
      [50, 3010, 1710, 640, 280],
    ];
    for (const [d, cx, cy, w, h] of shots) {
      rig.lookAt(256, 256, { dist: 8, instant: true });
      rig.zoomNow(d / 8, 0, 0);
      rig.x = rig.z = 256;
      rig.dist = d;
      rig.y = rig.base(256, 256);
      const level = plan([{ id: 1, person: 'mira', d, reach: d, level: 2, set: 0, x: 256, z: 256 }], LIMITS.high)[0]?.level ?? 2;
      const key = level === 0 ? 'near' : level === 1 ? 'mid' : d < REACH.high ? 'far' : 'tiny';
      const ready = () =>
        level === 2
          ? far.pools[key === 'far' ? 0 : 1].count > 0 && far.stats.faces && far.stats.clothes
          : near.stats.known.get(mira.id)?.thing?.levels[level]?.ready;
      for (let i = 0; i < 20; i++) tick();
      for (let i = 0; i < 700 && (!ready() || near.stats.steps.jobs.length); i++) {
        await new Promise((r) => setTimeout(r, 12));
        tick();
      }
      for (let i = 0; i < 25; i++) tick();
      if (!ready()) throw Error('Mira missing at ' + d + ' ' + near.stats.known.get(mira.id)?.change?.to + ' ' + far.pools.map((p) => p?.count));
      const actors = [],
        stats = [d, key];
      for (const [i, n] of ['flaum', 'russ'].entries()) {
        const m = models[n][key] ?? (await distant(renderer, await model(n, 'mid'), key === 'tiny'));
        m.object.scale.setScalar(1);
        m.bones.head.scale.setScalar(1.13);
        const p = posture(n)(STANCES[n].calm, 1);
        const legs = { L: { p: [0.112, 0.078, 0.038] }, R: { p: [-0.112, 0.078, -0.01] } };
        m.pose({ ...p, legs, look: [i ? 0.1 : -0.1, -0.09], time: 2.2, wind: [-0.07, 0.013, -0.08] });
        m.object.position.set(256 + (i ? 1 : -1) * 0.775, ground, 256);
        m.object.rotation.y = i ? -0.15 : 0.15;
        scene.add(m.object);
        actors.push(m);
        stats.push(m.triangles);
      }
      renderer.setSize(w, h);
      const centre = new T.Vector3(256, ground + 0.91, 256).project(camera);
      camera.setViewOffset(W, H, (W - w) / 2, Math.round(((1 - centre.y) * H) / 2 - h / 2), w, h);
      renderer.render(scene, camera);
      board.ctx.drawImage(renderer.domElement, cx - w / 2, cy - h / 2);
      const caption = d + ' m   ·   ' + { near: 'Nahstufe', mid: 'Mittelstufe', far: 'Fernstufe', tiny: 'Weite Entfernung' }[key];
      board.label(caption, cx, cy + h / 2 + 45, 42, true);
      counts.push(stats);
      console.log(JSON.stringify(stats));
      camera.clearViewOffset();
      for (const m of actors) scene.remove(m.object);
    }
    board.rule(2180, 232, 2, 1730);
    board.label('Kamerazoom auf Hoch    ·    Testaufstellung mit Mira (18)    ·    3.840 × 2.160', 1920, 2070, 36);
    screens.push(board.jpg());
    return { shots: screens, counts };
  };
}
