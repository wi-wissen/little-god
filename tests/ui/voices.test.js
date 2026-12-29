// Gods and advisors: painted portraits with a face for every line, texts of the advisors, the hand in the sky.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import * as T from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { voice } from '../../src/game/voice.js';
import { DICTS, t } from '../../src/i18n/index.js';
import { VOICES } from '../../src/i18n/voices.js';
import { createHand } from '../../src/render/models/hand.js';
import { createSkyHand, handFor, skinned } from '../../src/render/views/skyhand.js';
import { LINES } from '../../src/sim/data/lines.js';
import { FIXED } from '../../src/render/near/speakers.js';
import { faceOf } from '../../src/ui/art/people.js';
import { JOURNEY } from '../../src/ui/journey.js';
import { HEADS, MARKED, PAINTED, PEOPLE_TONES, TALKERS, TONES, inShadow, pictureOf, toneOf } from '../../src/ui/art/tones.js';
import { readTexts } from '../../scripts/campaign-texts.mjs';

const flat = { heightAt: () => 0 };
const painted = Object.entries(LINES).filter(([, who]) => PAINTED[who]);

describe('painted portraits', () => {
  it('every line of the five has a face, and its picture exists', () => {
    expect(painted.length).toBeGreaterThan(180);
    for (const [id, who] of painted) {
      const tone = toneOf(who, id);
      expect([id, TONES[PAINTED[who]].includes(tone)]).toEqual([id, true]);
      expect([id, existsSync(pictureOf(who, tone).replace(/^.*textures/, 'public/textures'))]).toEqual([id, true]);
    }
  });
  it('every picture is used and small', () => {
    const used = new Set(painted.map(([id, who]) => `${who}-${toneOf(who, id)}`));
    for (const who in PAINTED) for (const tone of TONES[PAINTED[who]]) {
      expect(statSync(`public/textures/${PAINTED[who]}/${who}-${tone}.webp`).size).toBeLessThan(80_000);
      expect([`${who}-${tone}`, used.has(`${who}-${tone}`)]).toEqual([`${who}-${tone}`, true]);
    }
  });
  it('marks only lines that these speakers say, with a face they have', () => {
    for (const id in MARKED) expect([id, (TALKERS.includes(LINES[id]) ? PEOPLE_TONES : TONES[PAINTED[LINES[id]]])?.includes(MARKED[id])]).toEqual([id, true]);
  });
  it('rule: the side of the line decides', () => {
    expect([toneOf('flaum', 'end.b8'), toneOf('russ', 'end.b4'), toneOf('russ', 'end.g7'), toneOf('hromm', 'end.g4'), toneOf('hromm', 'l3.out.b2')]).toEqual(['worried', 'happy', 'against', 'friendly', 'calm']);
    expect([toneOf('flaum', { de: 'x', en: 'x' }), toneOf('lamp', 'l1.in2'), pictureOf('lamp', '')]).toEqual(['calm', '', '']);
  });
  it('Tezca stays in the shadow until land 8', () => { expect([inShadow('tezca', 'black'), inShadow('tezca', 'lindra'), inShadow('hromm', 'fjell')]).toEqual([true, false, false]); });
});

describe('portraits of the people', () => {
  /** Width and height out of the extended head of the file (VP8X) */
  const size = (b) => { expect(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 16)).toBe('RIFFWEBPVP8X'); return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; };
  it('every announced picture exists, has 512 × 512 and is small; nothing else lies there', () => {
    const all = HEADS.flatMap((who) => PEOPLE_TONES.map((tone) => pictureOf(who, tone).replace(/^.*portraits/, 'public/portraits')));
    for (const f of all) { const b = readFileSync(f); expect([f, ...size(b)]).toEqual([f, 512, 512]); expect(b.length).toBeLessThan(80_000); }
    expect(readdirSync('public/portraits/people').sort()).toEqual(all.map((f) => f.split('/').pop()).sort());
  });
  it('an unknown tone falls back to calm; who has no model keeps the drawing', () => {
    for (const who of HEADS) expect(pictureOf(who, 'angry')).toMatch(new RegExp(`${who}-calm\\.webp$`));
    expect(['tree', 'buttercup', 'patrol1', 'veit'].map((who) => pictureOf(who, 'calm') + toneOf(who, 'l1.in2'))).toEqual(['', '', '', '']);
  });
  it('whoever says a line shows a head that has a picture, in every land', () => {
    for (const who of TALKERS) for (const land of JOURNEY) expect(HEADS).toContain(faceOf(who, land));
    for (const who of Object.keys(FIXED)) expect([who, Object.values(LINES).includes(who)]).toEqual([who, true]);
  });
  it('rule: happy where it went well, worried where marked, else calm; all three are used', () => {
    expect([toneOf('mira', 'l1.t3.ok'), toneOf('pim', 'l2.q2.g'), toneOf('pim', 'l2.q2.b'), toneOf('bero', 'l1.q1.ask'), toneOf('mira', 'end.b7'), toneOf('mira', { de: 'x', en: 'x' })]).toEqual(['happy', 'happy', 'calm', 'worried', 'calm', 'calm']);
    const used = new Set(Object.entries(LINES).filter(([, who]) => TALKERS.includes(who)).map(([id, who]) => toneOf(who, id))); expect([...used].sort()).toEqual(['calm', 'happy', 'worried']);
  });
});

describe('texts of the advisors', () => {
  const doc = Object.fromEntries(readTexts(readFileSync('docs/kampagne/texte.md', 'utf8')).map((l) => [l.id, l]));
  it('rewritten lines belong to them, differ from the document, and are what the player reads', () => {
    for (const [id, [de, en]] of Object.entries(VOICES)) {
      expect([id, ['flaum', 'russ'].includes(LINES[id])]).toEqual([id, true]);
      expect([id, de === doc[id].de && en === doc[id].en]).toEqual([id, false]); // taken over there: delete it here
      expect([t(id, null, 'de'), t(id, null, 'en')]).toEqual([de, en]);
      expect(Object.keys(DICTS.de)).toContain(id);
    }
  });
  it('are at most two sentences and short enough for the frame', () => {
    for (const [id, pair] of Object.entries(VOICES)) for (const s of pair) {
      expect([id, s.split(/[.!?]+(?:\s|$)/).filter(Boolean).length <= 2]).toEqual([id, true]);
      expect([id, s.length <= 135]).toEqual([id, true]);
    }
  });
});

describe('hand in the sky', () => {
  afterEach(() => { voice.who = voice.tone = ''; });
  it('three gods have one, Tezca only in land 8', () => {
    expect(['hromm', 'ioshi', 'tezca', 'mira', ''].map((w) => handFor(w, 'black'))).toEqual(['hromm', 'ioshi', '', '', '']);
    expect(handFor('tezca', 'lindra')).toBe('tezca');
  });
  it('its skin has a tint and no sign of the player: the shader of the common hand still has these places', () => {
    const { material } = /** @type {any} */ (createHand().object.getObjectByName('skin')), { vertexShader, fragmentShader } = T.ShaderLib.standard, shader = { uniforms: {}, vertexShader, fragmentShader };
    skinned(material.onBeforeCompile, new T.Color())(shader, null);
    expect(shader.fragmentShader).toContain('ink.gb = vec2(0.0);'); expect(shader.fragmentShader).toContain('*= uTint *');
  });
  it('comes while the god speaks, lies above the ground in the picture, and goes again', () => {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1.6, 0.5, 2500), sim = { land: 'fjell', gods: [{ name: '' }, { name: 'hromm' }], terrain: flat, all: () => [{ god: 1, x: 100000, z: 100000 }] };
    camera.position.set(256, 60, 320); camera.lookAt(256, 0, 256);
    const view = createSkyHand({ scene, camera, sim }), root = scene.children[0], go = (s) => { for (let i = 0; i < s * 10; i++) view.update({ dt: 0.1, sim }); };
    go(1); expect(root.visible).toBe(false);
    voice.who = 'hromm'; voice.tone = 'angry'; go(2);
    expect([root.visible, view.hand.who, view.hand.shown]).toEqual([true, 'hromm', 1]);
    const p = root.position.clone().project(camera);
    expect(root.position.y).toBeGreaterThan(14); expect(Math.abs(p.x)).toBeLessThan(0.5); expect(p.y).toBeGreaterThan(0.05);
    voice.who = 'mira'; go(4);
    expect([root.visible, view.hand.who]).toEqual([false, '']);
    view.dispose(); expect(scene.children.length).toBe(0);
  });
});
