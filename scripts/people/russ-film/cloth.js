// The same speech, wind, body turn and gesture transition for both costumes.
import * as T from 'three';
import * as film from '/src/render/models/flaumFilm.js';
import { createAdvisor } from '/src/render/models/advisors.js';
import { load, unpack } from '/src/render/models/folk/scene/pack.js';
import { posture } from '/src/render/near/advisorActs.js';
import { actor } from '/src/render/models/folk/scene/acting.js';
import { pictures, speak } from './game.js';
export async function setup() {
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
  const camera = new T.PerspectiveCamera(40, 16 / 9, 0.5, 2500),
    scene = new T.Scene();
  renderer.setSize(610, 674);
  renderer.setClearColor(0, 0);
  camera.setViewOffset(3840, 2160, 1615, 743, 610, 674);
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 860;
  const c = canvas.getContext('2d', { alpha: false });
  c.textAlign = 'center';
  c.font = 'bold 34px "DejaVu Sans"';
  const pics = await pictures('flaum', false);
  const baked = unpack(await (await fetch('/scripts/people/work/flaum-high/body.bin')).arrayBuffer());
  const pair = [];
  for (const current of [true, false]) {
    const m = createAdvisor('flaum', await load('advisor-flaum'), pics, { film: current ? null : { ...film, baked } });
    pair.push({ m, act: actor(3), gesture: posture('flaum') });
  }
  return (frame) => {
    const t = frame / 20;
    c.fillStyle = '#b8c3a8';
    c.fillRect(0, 0, 1600, 860);
    c.fillStyle = '#243a32';
    for (const [i, { m, act, gesture }] of pair.entries()) {
      speak(m, 'flaum', camera, t + 1, gesture, act, t < 1.1 ? 'calm' : t < 2.8 ? 'happy' : 'away', 0.05, 0.46 * Math.sin(t * 1.35));
      scene.add(m.object);
      renderer.render(scene, camera);
      scene.remove(m.object);
      c.drawImage(renderer.domElement, 95 + 800 * i, 68);
      c.fillText(i ? 'Neue Stofflagen' : 'Bisher im Spiel', 400 + 800 * i, 776);
    }
    return { shots: [canvas.toDataURL('image/jpeg', 0.98)], counts: [] };
  };
}
