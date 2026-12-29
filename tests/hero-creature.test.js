import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { createCreature } from '../src/render/models/creature/index.js';
import { provide } from '../src/render/models/creature/hero/index.js';
import { read, write } from '../src/render/models/creature/hero/file.js';
import { BONES, shares } from '../src/render/models/creature/hero/skeleton.js';
import { DEEDS } from '../src/sim/data/creature.js';
import { HEROES } from '../src/render/models/creature/hero/species/index.js';

const at = (k) => new URL(`../public/creatures/${k}.bin`, import.meta.url), KINDS = Object.keys(HEROES).filter((k) => HEROES[k]);
// The cow's drops were never counted: with them she has 90,670 triangles at high quality, over the budget of 90,000. She stays as she is (decision of the author); every other species keeps the budget with everything counted
const triangles = (c, drops = true) => { let n = 0; c.object.traverse((o) => { if (!o.isMesh || !o.visible) return; const g = o.geometry; n += Math.min(g.index.count, g.drawRange.count) / 3 * (g.isInstancedBufferGeometry ? g.instanceCount : o.isInstancedMesh && drops ? o.count : 1); }); return n; };

const ACTS = (kind) => Object.keys(HEROES[kind].actions ?? {});

describe('the packed file', () => {
  it('gives back what was written', () => {
    const real = Float32Array.from({ length: 30 }, (_, i) => Math.sin(i) * 3), whole = Uint16Array.from({ length: 12 }, (_, i) => (i * 7001) % 65536), { info, lists } = read(write({ a: 1 }, { real: { data: real, size: 3, type: 's', real: true }, whole: { data: whole, size: 3, type: 'S' } }));
    expect(info).toEqual({ a: 1 }); expect([...lists.whole]).toEqual([...whole]); lists.real.forEach((v, i) => expect(v).toBeCloseTo(real[i], 3));
  });
  it('the shares of the ages always make one', () => { for (let g = 0; g <= 1; g += 0.05) expect(shares(g).reduce((a, b) => a + b)).toBeCloseTo(1); expect(shares(0.45)).toEqual([0, 1, 0]); });
});

// The file is asked for by the first line below, so this one comes before every other use of the species
const early = createCreature(KINDS[0], { quality: 'low' }), loaded = early.loaded;
it('works before its file is there: bones, size, all actions', () => { const c = early; expect(loaded).toBe(false); for (const a of c.actions) { c.play(a); c.update(0.1); } expect(c.height).toBeCloseTo(12); expect(c.bones.handL.isBone).toBe(true); c.dispose(); });

describe.each(KINDS)('%s, rebuilt', (kind) => {
  it('has all files, at most 8 MB', () => { const f = ['', ...['baby', 'teenager', 'adult'].flatMap((a) => [`-${a}`, `-${a}-1`, ...(HEROES[kind].bald ? [`-${a}-bad`, `-${a}-bad-1`] : [`-${a}-hair`])])].map((a) => new URL(`../public/creatures/${kind}${a}${a ? '.webp' : '.bin'}`, import.meta.url)); for (const x of f) expect(existsSync(x), String(x)).toBe(true); expect(f.reduce((s, x) => s + readFileSync(x).length, 0)).toBeLessThan(8 * 1048576); });
  const data = provide(kind, readFileSync(at(kind))), c = createCreature(kind, { quality: 'high' }), P = () => c.rig().P;
  const step = (n = 1, dt = 0.05) => { for (let i = 0; i < n; i++) c.update(dt); }, settle = (a, g, n = 40) => { c.setGrowth(g); c.play(a); step(n); };

  it('shares of the bones make one, all numbers are real', () => { for (const n of ['share', 'hw0', 'hw1', 'hw2']) { const w = data.lists[n]; if (w) for (let i = 0; i < w.length; i += 4) expect(w[i] + w[i + 1] + w[i + 2] + w[i + 3]).toBeCloseTo(1, 1); } for (const [n, l] of Object.entries(data.lists)) for (const v of l) if (!Number.isFinite(v)) throw new Error(n); expect(data.info.bones).toEqual(BONES); });
  it('keeps the budget of triangles', () => { for (const [q, most] of [['high', 90000], ['medium', 45000], ['low', 15000]]) { const x = createCreature(kind, { quality: q }), all = [0, 1, 2, 3].map((d) => { x.setDetail(d); return triangles(x, kind !== 'cow'); }); expect(all[0], q).toBeLessThanOrEqual(most); expect(all[3], `${q} far`).toBeLessThan(6000); expect(all).toEqual([...all].sort((a, b) => b - a)); x.dispose(); } });
  it('every action runs at every age: finite, near the ground, never far below it', () => {
    for (const g of [0, 0.45, 0.72, 1]) for (const a of c.actions) { settle(a, g, 6); for (let i = 0; i < 40; i++) { c.update(0.1); const l = Object.values(P()); for (const p of l) if (!Number.isFinite(p.x + p.y + p.z)) throw new Error(`${a} at ${g}`); const low = Math.min(...['toeL', 'toeR', 'fingL', 'fingR', 'hips', 'head'].map((b) => P()[b].y)); expect(low, `${a} at ${g}`).toBeGreaterThan(-0.02 * c.height); expect(low, `${a} at ${g}`).toBeLessThan(0.45 * c.height); } }
  });
  if (kind === 'tiger') it('leans forward and drops into the first stride within a tenth of a second', () => {
    for (const action of ['idle', 'walk']) {
      settle(action, 0.45, 80);
      const start = P().head.clone();
      c.play('run');
      step(6, 1 / 60);
      expect(start.y - P().head.y).toBeGreaterThan(0.15 * c.height);
      expect(P().head.z - start.z).toBeGreaterThan(0.2 * c.height);
    }
  });
  else if (!HEROES[kind].stands && !HEROES[kind].biped) it('lowers the head gradually when dropping to all fours to run', () => {
    for (const action of ['idle', 'walk']) {
      settle(action, 0.45, 80);
      c.play('run');
      const head = P().head.clone(), start = head.y;
      for (let frame = 0; frame < 36; frame++) {
        c.update(1 / 60);
        expect(head.distanceTo(P().head)).toBeLessThan(0.1 * c.height);
        head.copy(P().head);
      }
      expect(head.y).toBeLessThan(start - 0.1 * c.height);
    }
  });
  // A turtle's toe joint is well inside its thick foot. Sample the skinned surface at ground level.
  function soleSampler() {
    const skin = c.object.getObjectByName('skin'), { position, skinIndex } = skin.geometry.attributes;
    const feet = { handL: [], handR: [], footL: [], footR: [] }, v = new T.Vector3();
    for (const i of new Set(skin.geometry.index.array)) {
      const name = BONES[skinIndex.getX(i)].replace('fing', 'hand').replace('toe', 'foot');
      feet[name]?.push(i);
    }
    return () => {
      c.object.updateMatrixWorld(true);
      return Object.values(feet).map((indices) => {
        let y = Infinity;
        for (const i of indices) y = Math.min(y, skin.applyBoneTransform(i, v.fromBufferAttribute(position, i)).y);
        return y / c.rig().leg;
      });
    };
  }
  function checkCubContact() {
    if (kind === 'turtle') {
      const sample = soleSampler();
      for (const y of sample()) expect(Math.abs(y)).toBeLessThan(0.015);
    } else expect(P().fingL.y).toBeLessThan(c.height * 0.12);
  }
  if (kind === 'turtle') it('plants and lifts the visible soles of all four feet', () => {
    const sample = soleSampler();
    for (const [growth, action] of [[0, 'walk'], [0.45, 'run'], [0.7, 'run'], [1, 'run']]) {
      settle(action, growth, 80);
      const lows = sample().map(() => []);
      for (let frame = 0; frame < 32; frame++) {
        c.update(0.05);
        sample().forEach((y, j) => lows[j].push(y));
      }
      for (const heights of lows) {
        expect(Math.abs(Math.min(...heights))).toBeLessThan(0.015);
        expect(Math.max(...heights)).toBeGreaterThan(0.04);
      }
    }
  });
  if (!HEROES[kind].stands && !HEROES[kind].biped) it('keeps elbows back, knees forward and limb lengths fixed through a teenage gallop', () => {
    settle('idle', 0.45, 80);
    const limbs = [];
    for (const n of 'LR') for (const [a, b, d, sign] of [['arm', 'fore', 'hand', -1], ['leg', 'shin', 'foot', 1]]) {
      const root = P()[a + n], joint = P()[b + n], end = P()[d + n];
      limbs.push({ root, joint, end, sign, upper: root.distanceTo(joint), lower: joint.distanceTo(end) });
    }
    settle('run', 0.45, 80);
    for (let frame = 0; frame < 144; frame++) {
      c.update(1 / 90);
      for (const { root, joint, end, sign, upper, lower } of limbs) {
        expect(joint.distanceTo(root)).toBeCloseTo(upper, 5);
        expect(joint.distanceTo(end)).toBeCloseTo(lower, 5);
        // Signed distance to the shoulder–wrist or hip–hock line in side view.
        const axis = end.clone().sub(root).normalize();
        const offset = joint.clone().sub(root);
        expect(sign * (offset.z * -axis.y + offset.y * axis.z)).toBeGreaterThan(0);
      }
    }
  });
  if (kind === 'penguin') it('rests on a broad patch of down throughout a sliding stride', () => {
    const skin = c.object.getObjectByName('skin'), { position, skinIndex } = skin.geometry.attributes;
    const belly = [], point = new T.Vector3(), contact = new T.Box3(), span = new T.Vector3();
    for (let i = 0; i < position.count; i++) {
      if (['hips', 'spine', 'chest'].includes(BONES[skinIndex.getX(i)])) belly.push(i);
    }
    for (const g of [0, 0.08, 0.15]) for (const action of ['idle', 'walk', 'run']) {
      settle(action, g, 60);
      for (let frame = 0; frame < 12; frame++) {
        c.update(0.1);
        c.object.updateMatrixWorld(true);
        contact.makeEmpty();
        for (const i of belly) {
          skin.applyBoneTransform(i, point.fromBufferAttribute(position, i));
          if (point.y < 0.014 * c.height) contact.expandByPoint(point);
        }
        contact.getSize(span);
        expect(contact.min.y).toBeGreaterThan(-0.012 * c.height);
        expect(span.x).toBeGreaterThan(0.25 * c.height);
        expect(span.z).toBeGreaterThan(0.32 * c.height);
      }
    }
  });
  if (HEROES[kind].biped) it('slides on its belly as a chick and waddles upright by adolescence', () => {
    for (const g of [0, 0.08, 0.15]) for (const action of ['idle', 'walk', 'run']) {
      settle(action, g, 60);
      const offsets = [], kicks = [];
      for (let frame = 0; frame < 24; frame++) {
        c.update(0.05);
        expect(P().head.y).toBeLessThan(c.height * 0.5);
        expect(P().head.z - P().hips.z).toBeGreaterThan(c.height * 0.3);
        offsets.push(P().fingL.z - P().fingR.z);
        kicks.push(P().toeL.z - P().toeR.z);
      }
      if (action !== 'idle') for (const motion of [offsets, kicks]) {
        expect(Math.max(...motion)).toBeGreaterThan(c.height * 0.02);
        expect(Math.min(...motion)).toBeLessThan(-c.height * 0.02);
      }
    }
    for (const g of [0.45, 1]) for (const action of ['idle', 'walk', 'run']) {
      settle(action, g, 60);
      for (let frame = 0; frame < 24; frame++) {
        c.update(0.05);
        expect(Math.min(P().fingL.y, P().fingR.y)).toBeGreaterThan(c.height * 0.16);
        expect(P().head.y).toBeGreaterThan(c.height * 0.6);
      }
    }
  });
  else if (HEROES[kind].stands) it('on his knuckles at every age, upright only with his hands full or in a fight', () => { for (const g of [0, 0.45, 1]) { settle('idle', g, 80); expect(P().fingL.y).toBeLessThan(c.height * 0.12); expect(P().fingR.y).toBeLessThan(c.height * 0.12); const low = P().head.y; for (const a of ['carry', 'block']) { settle(a, g, 80); expect(P().fingL.y, a).toBeGreaterThan(c.height * 0.25); expect(P().head.y, a).toBeGreaterThan(low * 1.08); expect(P().head.y, a).toBeGreaterThan(c.height * 0.65); } } });
  else it('small on four legs, grown up upright', () => { settle('idle', 0); checkCubContact(); settle('idle', 1, 80); expect(P().fingL.y).toBeGreaterThan(c.height * 0.25); expect(P().head.y).toBeGreaterThan(c.height * 0.65); });
  it('paws on the ground do not slide while he stands: all of them as long as he is small, the hind ones later', () => { for (const g of [0, 0.15, 0.45]) { settle('idle', g, 60); const a = P().toeL.clone(), b = P().fingR.clone(); step(60); expect(P().toeL.distanceTo(a)).toBeLessThan(0.01 * c.height); if (!HEROES[kind].biped && (g < 0.45 || HEROES[kind].stands)) expect(P().fingR.distanceTo(b)).toBeLessThan(0.01 * c.height); } });
  if (kind === 'ape') it('bares the teeth inside the mouth without growing external fangs', () => {
    const { info, lists } = data;
    const mouth = info.hard.filter(({ from }) => ['head', 'jaw'].includes(BONES[lists.cb[from]]));
    const inside = mouth.map(({ from }) => lists.ci[from]);
    expect(inside).toContain(3); // upper teeth
    expect(inside).toContain(4); // lower teeth
    expect(inside).not.toContain(0); // nothing outside the lips
    expect(mouth.some((part) => 'bad' in part)).toBe(false);
  });
  if (kind === 'deer') it('grows from short prongs to a broad rack at every alignment', () => {
    const stag = createCreature(kind, { quality: 'high' });
    const hard = stag.object.getObjectByName('hard').geometry.attributes.position;
    const span = (growth) => {
      stag.setGrowth(growth);
      const box = new T.Box3().setFromBufferAttribute(hard);
      return (box.max.x - box.min.x) / stag.height;
    };
    for (const alignment of [1, 0.5, 0]) {
      stag.setAlignment(alignment);
      const fawn = span(0), yearling = span(0.45), growing = span(0.72), adult = span(1);
      expect(fawn).toBeLessThan(yearling);
      expect(yearling).toBeLessThan(0.2);
      expect(growing).toBeGreaterThan(yearling);
      expect(growing).toBeLessThan(adult);
      expect(adult).toBeGreaterThan(0.6);
    }
    stag.dispose();
  });
  if (kind === 'panda') it('stands and walks at the height of the other teenagers', () => {
    for (const action of ['idle', 'walk']) {
      settle(action, 0.45, 80);
      for (let frame = 0; frame < 24; frame++) {
        c.update(0.05);
        expect(Math.min(P().fingL.y, P().fingR.y)).toBeGreaterThan(c.height * 0.2);
        expect(P().head.y).toBeGreaterThan(c.height * 0.7);
        expect(P().head.y).toBeLessThan(c.height);
      }
    }
  });
  // The author's wish of December 28th: on four legs only as a cub, in lands 1 and 2; he learns to stand in 3 and 4, from land 5 on he stands (sizes: scripts/play/along.js)
  if (!HEROES[kind].stands && !HEROES[kind].biped) it('a cub on four legs, upright from land 5 on', () => { for (const g of [0.03, 0.13]) { settle('idle', g, 80); checkCubContact(); } for (const g of [0.41, 0.6, 0.78]) { settle('idle', g, 80); expect(P().fingL.y, `${g}`).toBeGreaterThan(c.height * 0.25); } });
  it('grows without jumps', () => { settle('idle', 0); let before = null; const skin = c.object.getObjectByName('skin').geometry.attributes.position; for (let i = 0; i <= 200; i++) { c.setGrowth(i / 200); const now = Float32Array.from(skin.array); if (before) { let most = 0; for (let k = 0; k < now.length; k++) most = Math.max(most, Math.abs(now[k] - before[k])); expect(most).toBeLessThan(0.12); } before = now; } });
  it('goes from good to wicked without jumps and with the same body', () => { settle('idle', 1); const skin = c.object.getObjectByName('skin').geometry.attributes.position, hard = c.object.getObjectByName('hard').geometry.attributes.position, body = Float32Array.from(skin.array); let before = null; for (let i = 0; i <= 50; i++) { c.setAlignment(1 - i / 50); const now = Float32Array.from(hard.array); if (before) { let most = 0; for (let k = 0; k < now.length; k++) most = Math.max(most, Math.abs(now[k] - before[k])); expect(most).toBeLessThan(0.2); } before = now; } if (!HEROES[kind].bald) expect([...skin.array]).toEqual([...body]); c.setAlignment(1); });
  it('is dark from its first day on under an evil god, and turns softly', () => {
    const bad = () => { const s = { uniforms: {}, vertexShader: '', fragmentShader: '' }; c.object.getObjectByName('skin').material.onBeforeCompile(s); return s.uniforms.uBad.value; };
    for (const g of [0, 0.45, 1]) { c.setGrowth(g); c.setAlignment(1); expect(bad(), `good at ${g}`).toBeCloseTo(0); c.setAlignment(0); expect(bad(), `evil at ${g}`).toBeGreaterThan(0.84);
      let before = 0; for (let i = 0; i <= 50; i++) { c.setAlignment(1 - i / 50); expect(bad() - before).toBeGreaterThan(-1e-6); expect(bad() - before).toBeLessThan(0.06); before = bad(); } } c.setAlignment(1);
  });
  // One species has a second head: it grows out of the first in small steps, and nothing but head and neck moves
  if (HEROES[kind].bald) it('turns its head into the wicked one step by step, the body stays', () => {
    const bone = data.lists.bone, share = data.lists.share, HEAD = ['neck', 'head', 'jaw', 'earL', 'earR', 'chest'].map((b) => BONES.indexOf(b)), skin = c.object.getObjectByName('skin').geometry.attributes.position;
    for (const g of [0, 0.45, 1]) { settle('idle', g); c.setAlignment(1); const first = Float32Array.from(skin.array); let before = first, moved = 0; for (let i = 1; i <= 50; i++) { c.setAlignment(1 - i / 50); const now = Float32Array.from(skin.array); let most = 0; for (let k = 0; k < now.length; k++) most = Math.max(most, Math.abs(now[k] - before[k])); expect(most).toBeLessThan(0.12); before = now; }
      for (let p = 0; p < share.length / 4; p++) { let head = 0; for (let k = 0; k < 4; k++) if (HEAD.includes(bone[p * 4 + k])) head += share[p * 4 + k]; const far = Math.max(...[0, 1, 2].map((k) => Math.abs(before[p * 3 + k] - first[p * 3 + k]))); moved = Math.max(moved, far); if (head < 0.02) expect(far).toBeLessThan(0.02); } expect(moved).toBeGreaterThan(0.03 * c.height); } c.setAlignment(1);
  });
  if (ACTS(kind).includes('hide')) it('draws head and limbs in, and comes out again', () => { for (const g of [0, 0.45, 1]) { settle('idle', g, 60); const far = P().head.distanceTo(P().spine); c.play('hide'); step(50); expect(P().head.distanceTo(P().spine)).toBeLessThan(far * 0.75); step(140); expect(P().head.distanceTo(P().spine)).toBeGreaterThan(far * 0.9); } });
  for (const [key, deed] of Object.entries(DEEDS)) if (deed.species === kind) {
    it(`can play the animation for ${key}`, () => expect(c.actions).toContain(deed.anim));
  }
  if (kind === 'penguin') it('carries between the tips of the flippers at every age', () => {
    for (const g of [0, 0.45, 1]) {
      settle('carry', g, 80);
      for (let i = 0; i < 20; i++) {
        c.update(0.05);
        const point = c.grip(new T.Vector3());
        for (const tip of [P().fingL, P().fingR]) expect(point.distanceTo(tip)).toBeLessThan(0.1 * c.height);
        expect(point.z).toBeGreaterThan(0.25 * c.height);
      }
    }
  });
  it('looks at things and holds them', () => { settle('idle', 1); c.lookAt(new T.Vector3(30, 9, 5)); step(60); const f = new T.Vector3(0, 0, 1).applyQuaternion(c.rig().Q.head); expect(f.x).toBeGreaterThan(0.3); const p = c.grip(new T.Vector3()); expect(p.y).toBeGreaterThan(1); expect(p.y).toBeLessThan(11); });
});

describe('creature jewellery', () => {
  it('trades the pasture bell and strap for a nose ring, and back again', () => {
    const cow = createCreature('cow');
    cow.setGrowth(1);
    for (const alignment of [1, 0, 1]) {
      cow.setAlignment(alignment);
      for (const level of [3, 0, 1]) {
        cow.setDetail(level);
        cow.update(0.05);
        for (const part of ['bell', 'collar', 'strap']) expect(cow.object.getObjectByName(part).visible).toBe(alignment === 1 && level < 3);
        expect(cow.object.getObjectByName('nosering').visible).toBe(alignment === 0 && level < 2);
      }
    }
    cow.dispose();
  });
  it('lets the young cow’s bell hang down when she stands and runs', () => {
    const cow = createCreature('cow'), bell = cow.object.getObjectByName('bell');
    cow.setGrowth(0.45);
    cow.setAlignment(1);
    for (const action of ['idle', 'run', 'idle']) {
      cow.play(action);
      for (let i = 0; i < 40; i++) cow.update(0.05);
      expect(bell.visible).toBe(true);
      expect(Math.abs(bell.rotation.x)).toBeLessThan(Math.PI / 5);
    }
    cow.dispose();
  });
  it('keeps the turtle free of both ribbon and bell', () => {
    const turtle = createCreature('turtle');
    for (const alignment of [0, 1]) {
      turtle.setAlignment(alignment);
      expect(turtle.object.getObjectByName('bell')).toBeUndefined();
      expect(turtle.object.getObjectByName('ribbon')).toBeUndefined();
    }
    turtle.dispose();
  });
  it('shows the necklace only on the grown wicked ape and keeps it within the triangle budget', () => {
    for (const [quality, budget] of [['high', 90000], ['medium', 45000], ['low', 15000]]) {
      const ape = createCreature('ape', { quality }), necklace = ape.object.getObjectByName('necklace');
      ape.setAlignment(0);
      ape.setGrowth(0.45);
      expect(necklace.visible).toBe(false);
      ape.setGrowth(1);
      ape.update(0.05);
      expect(necklace.visible).toBe(true);
      expect(triangles(ape)).toBeLessThanOrEqual(budget);
      ape.setAlignment(1);
      expect(necklace.visible).toBe(false);
      ape.dispose();
    }
  });
});
