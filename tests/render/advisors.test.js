import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { unpack } from '../../src/render/models/folk/scene/pack.js';
import { createAdvisor } from '../../src/render/models/advisors.js';
import { createAdvisors } from '../../src/render/views/advisors.js';
import { ADVISORS, STANCES, TIMES, adrift, gazeOf, keepOff, legsOf, placesFor, posture, stanceOf, strips, tall } from '../../src/render/near/advisorActs.js';
import { TONES } from '../../src/ui/art/tones.js';
import { actor, MOODS } from '../../src/render/models/folk/scene/acting.js';
import { voice } from '../../src/game/voice.js';
import { makeSim } from '../game/helpers.js';

/** @param {string} file as asked for by the view */
const bytes = (file) => { const b = readFileSync(`public/folk/${file}.bin`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };

describe('the place of the advisors', () => {
  const screens = [[1280, 720], [1920, 1080], [3840, 2160], [2160, 3840], [390, 844], [844, 390]];
  it('is beside the hand, never over it and never outside of the picture', () => {
    for (const [w, h] of screens) for (let x = 0; x <= 1; x += 0.05) for (let y = 0; y <= 1; y += 0.05) {
      const size = tall(w, h), hand = { x: x * w, y: y * h, r: Math.min(w, h) * 0.12 }, spots = placesFor({ w, h, size, hand, top: 0.1 * h, bottom: 0.3 * h });
      for (const p of spots) {
        expect(p.x).toBeGreaterThan(size * 0.4); expect(p.x).toBeLessThan(w - size * 0.4); expect(p.y).toBeGreaterThan(size * 0.5); expect(p.y).toBeLessThan(h - size * 0.5);
        expect(Math.max(Math.abs(p.x - hand.x) - size * 0.42, Math.abs(p.y - hand.y) - size * 0.62), `${w}×${h} hand ${hand.x | 0},${hand.y | 0} at ${p.x | 0},${p.y | 0}`).toBeGreaterThan(hand.r * 0.9);
      }
      expect(Math.hypot(spots[0].x - spots[1].x, spots[0].y - spots[1].y)).toBeGreaterThan(size * 0.7);
    }
  });
  it('Flaum is left, Ruß right where there is room', () => { const [a, b] = placesFor({ w: 1280, h: 720, size: 100, hand: { x: 640, y: 300, r: 60 } }); expect(a.x).toBeLessThan(580); expect(b.x).toBeGreaterThan(700); });
  it('who lags behind is pushed out of the circle', () => { const hand = { x: 600, y: 300, r: 80 }, [x, y] = keepOff({ x: 610, y: 310 }, hand, 40, 1280); expect(Math.hypot(x - 600, y - 300)).toBeGreaterThan(79); expect(keepOff({ x: 100, y: 300 }, hand, 40, 1280)).toEqual([100, 300]); });
  it('leaves the strip of the panel free, above or below, and always has room', () => {
    expect(strips({ top: 150, bottom: 315 }, 844, 78)).toEqual({ top: 321, bottom: 0 }); expect(strips({ top: 540, bottom: 700 }, 720, 104).bottom).toBe(186);
    for (const [w, h] of screens) for (const box of [null, { top: 0, bottom: h * 0.45 }, { top: h * 0.3, bottom: h }]) { const s = strips(box, h, tall(w, h)); expect(h - s.top - s.bottom).toBeGreaterThan(tall(w, h) * 1.2); }
  });
  it('scales with the short edge on large screens and keeps phones compact', () => {
    expect(tall(390, 844)).toBeCloseTo(105.3);
    expect(tall(844, 510)).toBe(110);
    expect(tall(1280, 720)).toBe(144);
    expect(tall(1920, 1080)).toBe(216);
    expect(tall(3840, 2160)).toBe(432);
    expect(tall(2160, 3840)).toBe(432);
  });
});

describe('what they do', () => {
  it('there is a posture with a known mood for every tone', () => { for (const n of ADVISORS) for (const t of [...TONES.advisors, 'quiet']) { expect(STANCES[n][t], `${n} ${t}`).toBeTruthy(); expect(MOODS[STANCES[n][t].mood]).toBeTruthy(); } expect(stanceOf('russ', 'russ', 'nonsense', 0)).toBe(STANCES.russ.calm); expect(stanceOf('russ', 'flaum', 'happy', 0)).toBe(STANCES.russ.quiet); });
  it('Flaum drifts off in the middle of a sentence, Ruß never', () => { expect(adrift(1)).toBe(false); expect(stanceOf('flaum', 'flaum', 'calm', 4)).toBe(STANCES.flaum.away); expect(gazeOf('flaum', 'flaum', 4)).toBe('away'); for (let t = 0; t < 30; t += 0.2) expect(gazeOf('russ', 'russ', t)).not.toBe('away'); });
  it('they look at the speaker, at the hand and at each other', () => { const seen = new Set(); for (let t = 0; t < 30; t += 0.2) for (const n of ADVISORS) for (const w of ADVISORS) seen.add(gazeOf(n, w, t)); expect([...seen].sort()).toEqual(['away', 'hand', 'other', 'viewer']); });
  it('Ruß is quicker than Flaum', () => { const way = (n) => { const p = posture(n); p(STANCES[n].quiet, 0.1); const a = p(STANCES[n].worried, 0.1).hands.R.p[1], q = STANCES[n]; return (a - q.quiet.hands.R.p[1]) / (q.worried.hands.R.p[1] - q.quiet.hands.R.p[1]); }; expect(way('russ')).toBeGreaterThan(way('flaum') * 2); expect(TIMES.come.russ).toBeLessThan(TIMES.come.flaum); });
});

describe('the figures', () => {
  // The author asked for more: with 12,000 triangles and a borrowed face they were not nearly as sweet as in the drawings. Most of it goes into face and hair.
  it.each([['high and medium', false, 40000], ['low', true, 12000]])('stay within the triangles of the level (%s), six draw calls and 2 MB, and every posture is finite', (_, light, most) => {
    for (const n of ADVISORS) {
      const file = bytes(`advisor-${n}${light ? '-1' : ''}`), parts = unpack(file), m = createAdvisor(n, /** @type {any} */ (parts), null, { light }); expect(file.byteLength).toBeLessThan(2e6); expect(m.triangles).toBeLessThanOrEqual(most); expect(m.meshes.length + (light ? 0 : 1)).toBeLessThanOrEqual(6);
      const own = parts.face.index.count / 3 + parts.mane.index.count / 3; if (!light) expect(own / m.triangles).toBeGreaterThan(0.6);
      for (const g of m.meshes.map((x) => x.geometry)) for (const k in g.attributes) expect([...g.attributes[k].array].every(Number.isFinite), `${n} ${k}`).toBe(true);
      for (const s of Object.values(STANCES[n])) { m.pose({ ...posture(n)(s, 1), legs: legsOf(n, 1) }); m.object.updateMatrixWorld(true); for (const b of Object.values(m.bones)) expect(b.matrixWorld.elements.every(Number.isFinite)).toBe(true); }
      m.dispose();
    }
  });
});

describe('their faces', () => {
  it.each(['', '-1'])('keeps speech and worried lips in range with teeth following Ruß%s', suffix => {
    const parts = unpack(bytes('advisor-russ' + suffix)), { moves } = /** @type {any} */ (parts).extra;
    const m = createAdvisor('russ', /** @type {any} */ (parts), null, { light: !!suffix });
    const say = actor(8), stance = STANCES.russ.worried, pose = posture('russ')(stance, 1);
    const ah = moves.indexOf('ah'), oh = moves.indexOf('oh');
    let peak = 0, least = 2, input = 0;
    for (let i = 0; i < 120; i++) {
      const t = 19.32 + i / 24, face = say(t, stance.mood, { hold: true, talk: 1 });
      input = Math.max(input, face.ah + face.oh);
      m.pose({ ...pose, legs: legsOf('russ', t), face, time: t });
      const [skin, teeth] = m.meshes.map(o => o.morphTargetInfluences);
      expect(teeth[ah]).toBe(skin[ah]);
      expect(teeth[oh]).toBe(skin[oh]);
      peak = Math.max(peak, skin[ah] + skin[oh]);
      least = Math.min(least, skin[ah] + skin[oh]);
    }
    expect(input).toBeGreaterThan(1.4); // Reproduce the overlap at 20.57 s.
    expect(peak).toBeLessThan(0.74);
    expect(peak - least).toBeGreaterThan(0.30); // Keep the lips moving.
    m.dispose();
  });
  it.each(['', '-1'])('keeps the smirk at the mouth, with the chin centred on Ruß%s', suffix => {
    const parts = unpack(bytes('advisor-russ' + suffix)), extra = /** @type {any} */ (parts).extra;
    const p = parts.face.attributes.position, d = parts.face.morphAttributes.position[extra.moves.indexOf('sly')];
    const peak = (lo, hi) => {
      let x = 0;
      for (let i = 0; i < p.count; i++) {
        const below = extra.head[1] - p.getY(i);
        if (p.getZ(i) > 0.08 && below >= lo && below < hi) x = Math.max(x, Math.abs(d.getX(i)));
      }
      return x;
    };
    expect(peak(0.11, 0.14)).toBeLessThan(0.001);
    expect(peak(0.05, 0.08)).toBeGreaterThan(0.002);
  });
  it.each(ADVISORS)('%s keeps both rows of crowns and their speech on low quality', (name) => {
    for (const suffix of ['', '-1']) {
      const p = unpack(bytes('advisor-' + name + suffix)), g = p.teeth;
      expect(g.index.count / 3).toBe(480);
      const jaw = g.morphAttributes.position[/** @type {any} */ (p).extra.moves.indexOf('ah')];
      const lower = Array.from({ length: jaw.count }, (_, i) => i).filter(i => g.attributes.uv.getY(i) < 0);
      expect(lower).toHaveLength(200);
      expect(Math.min(...lower.map(i => jaw.getY(i)))).toBeLessThan(-0.002);
    }
  });
  it('each has an own head with all movements, and the eyes stay behind the closed lids', () => {
    const [f, r] = ADVISORS.map((n) => unpack(bytes(`advisor-${n}`))), a = f.face.attributes.position.array, b = r.face.attributes.position.array; expect(a.length === b.length && a.every((x, i) => x === b[i])).toBe(false);
    for (const p of [f, r]) {
      const X = /** @type {any} */ (p).extra, k = X.moves.indexOf('blink'), pos = p.face.attributes.position, d = p.face.morphAttributes.position[k], e = X.eyes[0]; expect(p.face.morphAttributes.position).toHaveLength(X.moves.length);
      let front = 0, through = 0; for (let i = 0; i < pos.count; i++) { const q = [0, 1, 2].map((c) => pos.getComponent(i, c) + d.getComponent(i, c) - e.at[c]); if (q[2] > e.r * 0.8 && Math.hypot(q[0], q[1]) < e.r * 0.5) { front++; if (Math.hypot(...q) < e.r) through++; } }
      expect(front).toBeGreaterThan(20); expect(through).toBe(0);
    }
  });
  it('the four tones are four different faces', () => { for (const n of ADVISORS) { const moods = TONES.advisors.map((t) => MOODS[STANCES[n][t].mood]); expect(new Set(moods).size).toBe(4); } expect(MOODS.wry.sly).toBeGreaterThan(MOODS.sweet.sly ?? 0); expect(MOODS.glee.lids).toBeLessThan(0.6); });
});

describe('the view', () => {
  const real = globalThis.fetch; afterEach(() => { globalThis.fetch = real; voice.who = voice.tone = ''; voice.figures = true; });
  const start = async (tier) => {
    globalThis.fetch = /** @type {any} */ (async (url) => ({ ok: true, arrayBuffer: async () => bytes(url.match(/([\w-]+)\.bin$/)[1]) }));
    const sim = makeSim(), scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 16 / 9, 0.5, 2500); camera.position.set(256, 60, 290); camera.lookAt(256, 10, 256);
    const view = createAdvisors({ scene, camera, renderer: null, quality: { tier }, sim, world: {}, hand: { x: 256, y: 10, z: 256, visible: true, holding: 0 } }), run = (sec) => { for (let t = 0; t < sec; t += 0.1) view.update(/** @type {any} */ ({ dt: 0.1, sim })); };
    run(0.1); for (let i = 0; i < 100 && view.stats.state === 'loading'; i++) await new Promise((r) => { setTimeout(r, 20); }); for (let i = 0; i < 400 && view.stats.state === 'building'; i++) run(0.05); return { view, run, scene };
  };
  it('shows both while one speaks, lets them go afterwards, and never without the setting', async () => {
    const { view, run, scene } = await start('high'); expect(view.stats.state).toBe('ready'); expect(view.stats.visible).toBe(false);
    voice.who = 'flaum'; voice.tone = 'happy'; run(2); expect(view.stats.figures.every((f) => f.shown === 1 && Number.isFinite(f.x + f.y) && f.dust)).toBe(true); expect(view.stats.visible).toBe(true);
    voice.who = ''; run(TIMES.stay + TIMES.go + 0.5); expect(view.stats.visible).toBe(false);
    voice.who = 'hromm'; run(1); expect(view.stats.visible).toBe(false);
    voice.who = 'russ'; run(2); expect(view.stats.visible).toBe(true); voice.figures = false; run(1.5); expect(view.stats.visible).toBe(false);
    view.dispose(); expect(scene.children).toHaveLength(0);
  });
  it.each(ADVISORS)('no head gets lost when %s is the first to speak', async (first) => { // she looked at a companion without a place and lost her head
    const { view, run, scene } = await start('low'); voice.who = first; voice.tone = 'against'; run(1); scene.updateMatrixWorld(true);
    scene.traverse((o) => expect(o.matrixWorld.elements.every(Number.isFinite), o.name).toBe(true)); view.dispose();
  });
  it('has no particles on the low level and loads nothing while switched off', async () => {
    const { view } = await start('low'); expect(view.stats.figures.map((f) => f.dust)).toEqual([false, false]); view.dispose();
    voice.figures = false; const off = await start('high'); expect(off.view.stats.state).toBe('none'); off.view.dispose();
  });
});
