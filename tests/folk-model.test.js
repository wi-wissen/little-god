import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { ACTIONS, CARRY, CLOSE, EXPRESSIONS, FAR, FolkInstances, GRIP, person, stride, TYPES } from '../src/render/models/folk.js';
import { place, pose, row, ROWS, SHORT, STYLES, texels } from '../src/render/models/folk/poses.js';
import { closeMaterial, folkDepth, folkMaterial, fragmentSource, HEIGHT, lookTexture, poseTexture, SETS, vertexSource } from '../src/render/models/folk/shader.js';
import { CROWD, FADE, plan, resolve } from '../src/render/models/folk/instances.js';
import { expressionOf, mood } from '../src/render/models/folk/face.js';
import { closeGeometry, closeReady, farGeometry, farSets, gearGeometry, nearGeometry } from '../src/render/models/folk/models.js';
import { beast, bring, isAnimal } from '../src/render/models/folk/animals/index.js';
import { lookOf, LOOKS, PAINT, paints, KINDS, PEOPLES } from '../src/render/models/folk/looks.js';
import { CAST } from '../src/render/near/cast.js';

await bring();

const triangles = (g) => g.index.count / 3;
const visible = (look) => farGeometry().userData.shapes.filter((s) => s.looks.includes(look)).reduce((n, s) => n + s.count / 3, 0);

const HUMANS = ['man', 'woman', 'child', 'elder', 'priest', 'swordsman', 'archer', 'crew'];

describe('figures', () => {
  it('has every type', () => expect(Object.keys(TYPES)).toEqual(expect.arrayContaining([...HUMANS, 'sheep', 'butterfly'])));
  it.each(Object.keys(TYPES))('%s: one sound geometry for all peoples and variants', (type) => {
    const looks = new Set();
    for (const people of PEOPLES) for (let v = 0; v < 4; v++) {
      const m = person(type, people, v), g = m.parts[0].geometry, a = g.attributes, n = a.position.count;
      expect(m.parts.length).toBeLessThanOrEqual(2); // body, and tools with loads
      expect(m.parts[0].material).toBe(isAnimal(type) ? beast(type).material : folkMaterial()); // one material for each kind of animal, one for all people
      expect(triangles(g)).toBeLessThanOrEqual(920);
      expect(Math.max(...g.index.array)).toBeLessThan(n);
      for (const k in a) expect(a[k].array.every(Number.isFinite), k).toBe(true);
      for (let i = 0; i < n; i++) { const l = Math.hypot(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); if (Math.abs(l - 1) > 1e-3) throw new Error(`normal ${i} has length ${l}`); }
      // Together with matrix (4), colour, aAlign, aAnim and aFrom WebGL allows 16 attributes
      expect(Object.keys(a).length + 8).toBeLessThanOrEqual(16);
      looks.add(`${triangles(g)}|${JSON.stringify(paints(people, v, type))}`);
    }
    expect(looks.size).toBeGreaterThanOrEqual(4);
  });
  it('all variants of a type share one geometry', () => {
    for (const people of PEOPLES) for (const type of HUMANS) {
      const g = nearGeometry(type, people), a = g.attributes;
      expect(triangles(g), `${type} ${people}`).toBeLessThanOrEqual(1050); // of which one variant shows at most 920
      expect(Math.max(...g.index.array)).toBeLessThan(a.position.count);
      expect(person(type, people, 1).parts[0].geometry.attributes.position).toBe(a.position);
    }
  });
  it('the model for the distance has about 200 triangles for everybody', () => {
    for (const type of HUMANS) for (const people of PEOPLES) for (let v = 0; v < 4; v++) { const n = visible(lookOf(type, people, v)); expect(n, `${type} ${people} ${v}`).toBeGreaterThan(150); expect(n, `${type} ${people} ${v}`).toBeLessThanOrEqual(220); }
    expect(triangles(farGeometry())).toBeLessThanOrEqual(500);
    for (const k in farGeometry().attributes) expect(farGeometry().attributes[k].array.every(Number.isFinite), k).toBe(true);
  });
  it('each crowd variant has its own row and the matching complexion in the shader', () => {
    const { image } = lookTexture(), seen = new Set();
    for (const type of KINDS) for (const people of PEOPLES) for (let v = 0; v < 4; v++) {
      const row = lookOf(type, people, v), at = (row * image.width + PAINT.skin * 3) * 4;
      const skin = new T.Color(paints(people, v, type).skin[0]).toArray();
      expect(Array.from(image.data.slice(at, at + 3))).toEqual(skin.map(T.DataUtils.toHalfFloat));
      seen.add(row);
    }
    expect(seen.size).toBe(LOOKS); expect(LOOKS).toBe(KINDS.length * 5 * 4);
  });
  it('every look has all paints', () => {
    for (const type of Object.keys(TYPES)) for (const people of PEOPLES) for (let v = 0; v < 4; v++) expect(Object.keys(paints(people, v, type)).filter((k) => !(k in PAINT))).toEqual([]);
    const { image } = lookTexture();
    expect(image.width).toBe(SETS + 16 + farSets().length); expect(image.height).toBe(LOOKS); expect(image.width).toBeLessThanOrEqual(2048);
    expect(image.data.every((q) => (q & 0x7c00) !== 0x7c00)).toBe(true); // no infinity, no NaN
  });
  it('simple priests are bareheaded and have the hair and skin of the fine ones of their people', () => {
    const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), off = (a, b) => Math.hypot(...rgb(a).map((x, i) => x - rgb(b)[i]));
    for (const people of PEOPLES) for (let v = 0; v < 4; v++) {
      const { position: p, aLimb: l } = person('priest', people, v).parts[0].geometry.attributes, set = paints(people, v, 'priest'), [, fine] = Object.entries(CAST).find(([, r]) => r[0] === people && r[1] === v % 2 && r[5]?.as === 'priest');
      let top = 0; for (let i = 0; i < p.count; i++) if (l.getW(i) === 0) top = Math.max(top, p.getY(i));
      expect(top, `${people} ${v}`).toBeLessThan(1.9);
      expect(off(set.hair[0], fine[3]), `hair ${people} ${v}`).toBeLessThan(60); expect(off(set.skin[0], fine[4]), `skin ${people} ${v}`).toBeLessThan(30);
    }
  });
  it('grown-ups are about 1.75 m tall, children clearly smaller', () => {
    const height = (type) => { const { position: p, aLimb: l } = person(type, 'lindra', 3).parts[0].geometry.attributes; let y = 0; for (let i = 0; i < p.count; i++) if (l.getW(i) === 0) y = Math.max(y, p.getY(i)); return y; };
    expect(height('man')).toBeGreaterThan(1.65); expect(height('man')).toBeLessThan(1.85);
    expect(height('child') - 0.9 * (1 - SHORT.child.legs) * 0.655).toBeLessThan(1.25); // the shader shortens the legs
  });
});

describe('the finest model', () => {
  const shown = (g, v) => g.userData.shapes.filter((s) => s.looks.includes(v));
  it('has at most 4500 triangles for everybody and fits the 16 attributes', () => {
    const bad = [];
    for (const type of HUMANS) for (const people of PEOPLES) {
      const g = closeGeometry(type, people), a = g.attributes, name = `${type} ${people}`;
      for (let v = 0; v < 4; v++) { const n = shown(g, v).reduce((q, s) => q + s.count / 3, 0); if (n > 4500 || n < 3000) bad.push(`${name} ${v}: ${n}`); }
      if (triangles(g) > 6500) bad.push(`${name}: ${triangles(g)} in all`);
      for (const k in a) if (!a[k].array.every(Number.isFinite)) bad.push(`${name}: ${k}`);
      for (let i = 0; i < a.normal.count; i++) if (Math.abs(Math.hypot(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)) - 1) > 1e-3) { bad.push(`${name}: normal ${i}`); break; }
      if (Object.keys(a).length + 4 + 5 + 1 > 16) bad.push(`${name}: attributes`); // matrix, own instance data, uv
    }
    expect(bad).toEqual([]);
  });
  it('is as big as the near one, good and evil', () => {
    const box = (g, v, evil) => {
      const { position: p, aEvil: e, aLimb: l } = g.attributes, out = {};
      for (const s of shown(g, v)) for (let i = s.start; i < s.start + s.count; i++) {
        const k = g.index.array[i], b = out[l.getX(k)] ??= [9, 9, 9, -9, -9, -9];
        for (let c = 0; c < 3; c++) { const x = p.array[k * 3 + c] + evil * e.array[k * 3 + c]; b[c] = Math.min(b[c], x); b[c + 3] = Math.max(b[c + 3], x); }
      }
      return out;
    };
    const bad = [];
    for (const type of HUMANS) for (const people of PEOPLES) for (let v = 0; v < 4; v++) for (const evil of [0, 1]) {
      const a = box(nearGeometry(type, people), v, evil), b = box(closeGeometry(type, people), v, evil);
      for (const limb in a) a[limb].forEach((x, i) => { if (Math.abs(x - b[limb][i]) > 0.055) bad.push(`${type} ${people} ${v} evil ${evil} limb ${limb} side ${i}: ${x.toFixed(3)} / ${b[limb][i].toFixed(3)}`); });
    }
    expect(bad).toEqual([]);
  });
  it('knows a face for every action; evil never looks sad', () => {
    for (const a in ACTIONS) for (const type of HUMANS) expect(EXPRESSIONS[expressionOf(a, type)], a).toHaveLength(6);
    for (const e in EXPRESSIONS) if (e !== 'frightened') expect(mood(e, 0, [])[0], e).toBeGreaterThanOrEqual(0);
    expect(expressionOf('cheer', 'man')).toBe('laughing'); expect(expressionOf('flee', 'child')).toBe('frightened'); expect(expressionOf('idle', 'archer')).toBe('proud');
    expect(mood('content', 0, [])).toEqual(EXPRESSIONS.mean); expect(mood('content', 1, [])).toEqual(EXPRESSIONS.content);
  });
  it('goes to the nearest 24 and fades without a gap', () => {
    const scene = new T.Group(), f = new FolkInstances(scene), eye = new T.Vector3(), camera = new T.PerspectiveCamera(40, 1, 0.1, 100), put = (n, gap) => { f.begin(1, camera); for (let i = 0; i < n; i++) f.put(0, 0, 1 + i * gap, 0, 1, 1, { action: 'idle', id: i }); f.end(); };
    const close = () => [...f.fine.values()].reduce((n, p) => n + p.count, 0), near = () => [...f.near.values()].reduce((n, p) => n + p.count, 0), step = (p, i) => Math.floor(p.from[i * 4 + 2] / 2);
    put(60, 0.05); expect(close()).toBeLessThanOrEqual(CROWD); expect(close()).toBeGreaterThan(3); expect(close() + near()).toBeGreaterThanOrEqual(60);
    // Whoever is drawn twice has the same step in both models, whoever is drawn once has none
    const [p] = f.fine.values(), [q] = f.near.values(), z = (o, i) => o.matrix[i * 16 + 14], steps = (o) => new Map(Array.from({ length: o.count }, (_, i) => [z(o, i), step(o, i)])), a = steps(p), b = steps(q);
    for (const [k, s] of a) expect(b.get(k) ?? 0).toBe(s);
    for (const [k, s] of b) expect(a.get(k) ?? 0).toBe(s);
    const at = (d) => { f.begin(1, eye); f.put(0, 0, d, 0, 1, 1, {}); f.end(); return [close(), near()]; };
    expect(at(CLOSE - FADE - 0.1)).toEqual([1, 0]); expect(at(CLOSE - FADE / 2)).toEqual([1, 1]); expect(at(CLOSE + 0.1)).toEqual([0, 1]);
    f.dispose(); expect(scene.children).toHaveLength(0);
  });
  it('needs one more pool per type and keeps action, look and place', () => {
    const scene = new T.Group(), f = new FolkInstances(scene), eye = new T.Vector3(), o = { type: 'woman', people: 'ash', variant: 2, action: 'dance', phase: 0.3, seed: 0.4 };
    for (let n = 0; n < 9; n++) { f.begin(1, eye); HUMANS.forEach((type, i) => f.put(i * 0.5, 0, 3, 0, 1, 1, { type, action: 'walk' })); f.end(); } // models are built one per frame
    expect(scene.children.filter((m) => m.visible)).toHaveLength(HUMANS.length);
    const read = (d) => { for (let n = 0; n < 2; n++) { f.begin(1, eye); f.put(0, 0, d, 0.5, 1, 0.7, o); f.end(); } const a = scene.children.find((m) => m.visible).geometry.attributes; return [...a.aAnim.array.slice(0, 4), ...a.aFrom.array.slice(0, 4), a.aAlign.array[0]]; };
    expect(read(3)).toEqual(read(12));
    f.dispose();
  });
  it('is built in small steps while the simpler model stands in, then fades in', () => {

    const f = new FolkInstances(new T.Group()), eye = new T.Vector3(), seen = [];
    for (let n = 0; n < 200 && !(seen.at(-1)?.[0] && !seen.at(-1)[1]); n++) { f.begin(1, eye); f.put(0, 0, 3, 0, 1, 1, { type: 'crew', people: 'seidin' }); f.end(); seen.push([[...f.fine.values()][0]?.count ?? 0, [...f.near.values()][0]?.count ?? 0]); }
    expect(seen.every(([a, b]) => a + b > 0)).toBe(true); expect(seen.at(-1)).toEqual([1, 0]);
  });
  it('children have short legs but stand on the ground', () => {
    const p = pose('idle', 0.2, 1, 'child'), foot = (l) => place(p, l, [l === 5 ? 0.09 : -0.09, 0, 0], false, SHORT.child.legs)[1];
    expect(Math.min(foot(5), foot(6))).toBeCloseTo(0, 1); expect(p.y).toBeLessThan(pose('idle', 0.2, 1).y - 0.1);
    expect(mood('content', 0, [], 'child')).toEqual(EXPRESSIONS.cheeky);
  });
  it('looks where it is told and takes an expression', () => {
    const f = new FolkInstances(new T.Group()), eye = new T.Vector3(0, 1, 4), see = (o) => { f.begin(1, eye); f.put(0, 0, 0, 0, 1, 1, o); f.end(); return [...f.fine.values()][0]; };
    f.lookAt([3, 1.6, 3]); expect(see({}).gaze[0]).toBeCloseTo(Math.PI / 4); f.lookAt(null);
    expect(see({ look: [-3, 5, 3] }).gaze[0]).toBeLessThan(0); expect(see({ look: [-3, 5, 3] }).gaze[1]).toBeGreaterThan(0);
    expect(see({ expression: 'laughing' }).mood[1]).toBeGreaterThan(0.5); expect(see({}).mood[1]).toBeLessThan(0.2);
  });
  it('has complete shaders', () => {
    const v = vertexSource(T.ShaderLib.physical.vertexShader, false, true);
    for (const s of [v, fragmentSource(T.ShaderLib.physical.fragmentShader, true), fragmentSource(T.ShaderLib.physical.fragmentShader, false)]) {
      expect(s.split('{').length).toBe(s.split('}').length); expect(s.split('(').length).toBe(s.split(')').length);
      expect(s).not.toMatch(/undefined|NaN|\$\{|FACE_COLUMN|PAINT_/); expect(s).toMatch(/discard|gl_Position|project_vertex/);
    }
    expect(fragmentSource(T.ShaderLib.physical.fragmentShader, true)).toContain('folkSurface(vColor.rgb');
    expect(closeMaterial()).not.toBe(folkMaterial()); expect(closeMaterial().customProgramCacheKey()).not.toBe(folkMaterial().customProgramCacheKey());
  });
});

describe('actions', () => {
  it('knows everything the game needs', () => {
    for (const a of ['idle', 'walk', 'run', 'work', 'harvest', 'chop', 'mine', 'pray', 'dance', 'wave', 'cheer', 'flee', 'cower', 'sleep', 'dead', 'held', 'fly', 'sit', 'fight', 'shoot', 'march']) expect(resolve(a), a).toBe(a);
    for (const c of CARRY.slice(1)) { expect(resolve('carry', c)).toBe(`carry_${c}`); expect(resolve('walk', c)).toBe(`carry_${c}`); expect(resolve('hold', c)).toBe(`hold_${c}`); }
    expect(resolve('nonsense')).toBe('idle');
  });
  it('gives finite angles, loops without a jump and stands on the ground', () => {
    const bad = []; // collected, because hundreds of thousands of expect() calls are slow
    for (const [name, style] of ROWS) for (const g of [0, 1]) {
      let last = texels(pose(name, 0.999999, g, style)).flat();
      for (let i = 0; i < 64; i++) {
        const p = pose(name, i / 64, g, style), now = texels(p).flat();
        if (now.length !== 28) bad.push(`${style} ${name}: ${now.length} numbers`);
        for (let k = 0; k < 28; k++) if (!(Math.abs(now[k] - last[k]) < 0.75)) bad.push(`${style} ${name} jumps at ${i}, number ${k}`);
        if (!ACTIONS[name].air) for (const limb of [5, 6]) if (!(place(p, limb, [limb === 5 ? 0.09 : -0.09, 0, 0], false, SHORT[style]?.legs)[1] > -0.05)) bad.push(`${style} ${name}: foot in the ground at ${i}`);
        last = now;
      }
    }
    expect(bad).toEqual([]);
  });
  it('strides like a person', () => { expect(stride('walk')).toBeGreaterThan(1); expect(stride('walk')).toBeLessThan(2); expect(stride('run')).toBeGreaterThan(stride('walk')); });
  it('styles only change known actions', () => { for (const s in STYLES) for (const a in STYLES[s]) { expect(ACTIONS[a], a).toBeTruthy(); expect(row(a, s)).not.toBe(row(a)); } });
});

describe('shader', () => {
  it('keeps all poses in one texture that every device can hold', () => { const { image } = poseTexture(); expect(image.height).toBe(HEIGHT); expect(HEIGHT).toBeLessThanOrEqual(2048); expect(image.data).toHaveLength(image.width * image.height * 4); });
  it.each([['colour', T.ShaderLib.physical.vertexShader, false], ['depth', T.ShaderLib.depth.vertexShader, true]])('%s source is complete', (_, source, depth) => {
    const v = vertexSource(source, depth), count = (c) => v.split(c).length - 1;
    expect(count('{')).toBe(count('}')); expect(count('(')).toBe(count(')'));
    for (const u of ['uPoses', 'uLooks', 'uTime', 'uAlign']) expect(v).toMatch(new RegExp(`uniform \\w+ ${u};`));
    expect(v).toContain('folkPose(folkP, folkN, folkEvil);'); expect(v).toContain('vec3 transformed = folkP;');
    expect(v).not.toContain('#include <begin_vertex>'); expect(v).not.toMatch(/undefined|NaN|\$\{/);
    if (!depth) { expect(v).toContain('vec3 objectNormal = folkN;'); expect(v).toContain('vColor.rgb = c.rgb'); }
  });
  it('shares time and poses with the shadows', () => { for (const k of ['uPoses', 'uTime', 'uAlign']) expect(folkDepth().userData.uniforms[k].value ?? 0).toBe(folkMaterial().userData.uniforms[k].value ?? 0); });
});

describe('FolkInstances', () => {
  it('grows, keeps what was written and cleans up', () => {
    const scene = new T.Group(), f = new FolkInstances(scene, person('man'), { capacity: 2 });
    f.begin(0);
    for (let i = 0; i < 9; i++) f.put(i, 0, 0, 0, 1, i / 10, { action: 'walk', phase: i / 9, seed: i });
    f.end();
    expect(scene.children).toHaveLength(1);
    const m = scene.children[0], a = m.geometry.attributes;
    expect(m.count).toBe(9); expect(m.instanceMatrix.count).toBeGreaterThanOrEqual(9);
    expect(m.instanceMatrix.array[12]).toBe(0); expect(m.instanceMatrix.array[16 + 12]).toBe(1);
    expect(a.aAnim.getX(1)).toBe(row('walk')); expect(a.aAlign.getX(8)).toBeCloseTo(0.8); expect(m.customDepthMaterial).toBe(folkDepth());
    f.dispose(); expect(scene.children).toHaveLength(0);
  });
  it('glides from one action to the next by id', () => {
    const f = new FolkInstances(new T.Group(), person('woman')), a = () => f.meshes[0].geometry.attributes.aFrom;
    f.begin(10); f.put(0, 0, 0, 0, 1, 1, { id: 1, action: 'idle' }); f.end(); expect(a().getZ(0)).toBe(0);
    f.begin(10.1); f.put(0, 0, 0, 0, 1, 1, { id: 1, action: 'dance' }); f.end(); expect(a().getZ(0)).toBe(1); expect(a().getX(0)).toBe(row('idle'));
    f.begin(10.25); f.put(0, 0, 0, 0, 1, 1, { id: 1, action: 'dance' }); f.end(); expect(a().getZ(0)).toBeGreaterThan(0.2); expect(a().getZ(0)).toBeLessThan(0.8);
    f.begin(11); f.end(); expect(f.known.size).toBe(0);
  });
  it('shows the tool or load of the action', () => {
    const f = new FolkInstances(new T.Group(), person('man')), w = (o) => { f.begin(0); f.put(0, 0, 0, 0, 1, 1, o); return Math.floor(f.meshes[0].geometry.attributes.aAnim.getW(0)); };
    const seen = [{ action: 'work' }, { action: 'harvest' }, { action: 'chop' }, { action: 'mine' }, ...CARRY.slice(1).map((carry) => ({ action: 'carry', carry }))].map(w);
    expect(new Set(seen).size).toBe(8); expect(w({ action: 'walk' })).toBe(1); expect(GRIP).toBeGreaterThan(1);
  });
  it('draws a town of 200 people with at most 12 calls, and one more for each type in close-up', () => {
    const scene = new T.Group(), f = new FolkInstances(scene), camera = new T.PerspectiveCamera(40, 1, 0.1, 500), types = Object.keys(TYPES).filter((t) => t === 'sheep' || !isAnimal(t)); // the other animals: see the next one
    camera.position.set(0, 5, 0);
    f.begin(1, camera);
    for (let i = 0; i < 200; i++) f.put((i % 20) * 4 - 40, 0, Math.floor(i / 20) * 8, 0, 1, 1, { type: types[i % types.length], variant: i % 4, action: i % 3 ? 'walk' : 'carry', carry: i % 3 ? 0 : 'log', seed: i / 200 });
    f.end();
    const fine = [...f.fine.values()].map((p) => p.mesh), drawn = scene.children.filter((m) => m.visible && m.count && !fine.includes(m));
    expect(fine.length).toBeLessThanOrEqual(8); expect(drawn.length).toBeLessThanOrEqual(12);
    expect(f.distant.count).toBeGreaterThan(0);
    expect(drawn.reduce((n, m) => n + (m === f.gear.mesh ? 0 : m.count), 0) + [...f.fine.values()].reduce((n, p) => n + p.count, 0)).toBeGreaterThanOrEqual(200); // twice while fading
    f.dispose(); expect(scene.children).toHaveLength(0);
  });
  it('draws every kind of animal with one call, two in close-up', () => {
    const scene = new T.Group(), f = new FolkInstances(scene), types = Object.keys(TYPES).filter(isAnimal); f.begin(1);
    for (let i = 0; i < 160; i++) f.put(i, 0, 0, 0, 1, 1, { type: types[i % types.length], variant: i % 4, seed: i / 160 });
    f.end(); const drawn = scene.children.filter((m) => m.visible && m.count);
    expect(drawn).toHaveLength(types.length); expect(drawn.reduce((n, m) => n + m.count, 0)).toBe(160); f.dispose();
  });
  it('changes the model at a distance but not the movement', () => {
    const f = new FolkInstances(new T.Group(), person('woman', 'ash', 2)), o = { action: 'dance', phase: 0.3, seed: 0.4 }, eye = new T.Vector3();
    f.begin(5, eye); f.put(0, 0, FAR - 1, 0.5, 1, 0.7, o); f.end();
    const near = f.meshes[0].geometry.attributes, a = [...near.aAnim.array.slice(0, 4), ...near.aFrom.array.slice(0, 4), near.aAlign.array[0]];
    f.begin(eye); f.put(0, 0, FAR + 1, 0.5, 1, 0.7, o); f.end();
    const far = f.distant.mesh.geometry.attributes;
    expect(f.distant.count).toBe(1); expect(f.meshes[0].visible).toBe(false);
    expect([...far.aAnim.array.slice(0, 4), ...far.aFrom.array.slice(0, 4), far.aAlign.array[0]]).toEqual(a);
    expect(far.aFrom.getW(0)).toBeCloseTo(1 + lookOf('woman', 'ash', 2) + 0.4);
  });
  it('adds tools and loads only for those who use them', () => {
    const f = new FolkInstances(new T.Group());
    f.begin(0); f.put(0, 0, 0, 0, 1, 1, { action: 'idle' }); f.end(); expect(f.gear).toBe(null);
    f.begin(0); f.put(0, 0, 0, 0, 1, 1, { action: 'idle' }); f.put(1, 0, 0, 0, 1, 1, { action: 'chop' }); f.end(); expect(f.gear.count).toBe(1);
    expect(triangles(gearGeometry())).toBeLessThanOrEqual(330); expect(plan('child', 'carry', 'basket').name).toBe('carry_bundle');
  });
  it('the preview can pose a plain mesh', () => {
    const m = person('elder'), mesh = new T.InstancedMesh(m.parts[0].geometry.clone(), m.parts[0].material, 1);
    m.pose({ meshes: [mesh], time: 2, action: 'walk@0.5' });
    expect(mesh.geometry.attributes.aAnim.getX(0)).toBe(row('walk', 'stick'));
  });
});
