// Nothing in the world hangs on red or green alone: where two colours look alike with red-green blindness, the form differs.
import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { RIBBON, CUTS, Ribbon, cutsOf } from '../../src/render/effects/ribbon.js';
import { SCENES, Scenes } from '../../src/render/effects/scenes.js';
import { PEOPLE_TONE, commonUniforms } from '../../src/render/effects/shared.js';
import { CUT, createBadges } from '../../src/render/town/badges.js';
import { JOB_SASH, SASH } from '../../src/render/town/folkMaterial.js';
import { apart } from './seen.js';

const pairs = (list) => list.flatMap((a, i) => list.slice(0, i).map((b) => [b, a]));

describe('told without red and green', () => {
  it('gems of trades that look alike have another form', () => {
    const alike = pairs(Object.keys(JOB_SASH)).filter(([a, b]) => apart(SASH[JOB_SASH[a]], SASH[JOB_SASH[b]]) < 25);
    expect(alike).toContainEqual(['builder', 'refiner']);
    for (const [a, b] of alike) { const [p, q] = [a, b].map((j) => CUT[JOB_SASH[j]]).map(([w, h]) => h / w); expect([a, b, Math.max(p, q) / Math.min(p, q) >= 2]).toEqual([a, b, true]); }
    const root = new T.Group(), badges = createBadges(root), eye = { x: 0, y: 0, z: 0 }, m = new T.Matrix4(), s = new T.Vector3(), size = (i) => { root.children[0].getMatrixAt(i, m); return s.setFromMatrixScale(m).clone(); };
    badges.begin(); badges.add(20, 0, 0, JOB_SASH.builder, 0.3, eye); badges.add(20, 0, 0, JOB_SASH.refiner, 0.3, eye); badges.end(0);
    expect(size(0).x).toBeGreaterThan(2 * size(0).y); expect(size(1).y).toBeGreaterThan(2 * size(1).x);
    badges.dispose();
  });

  it('the borders of three rivals are cut in three ways', () => {
    expect(apart(PEOPLE_TONE.fjell, PEOPLE_TONE.seidin)).toBeLessThan(25);
    const ribbon = new Ribbon({ scene: new T.Scene() }, commonUniforms()), { value } = ribbon.uniforms.uCut;
    expect(new Set([1, 2, 3].map((god) => value[god])).size).toBe(CUTS); expect(value[1]).toBe(0);
    expect(RIBBON.fragment).toContain('uCut[ god ]');
    ribbon.dispose();
  });

  it('three foes have three cuts whoever looks, and a people the one like its pattern', () => {
    const gods = (...all) => all.map((people) => ({ people })), foes = (list, self) => cutsOf(list, self).filter((_, god) => god !== self);
    for (const list of [gods('lindra', 'fjell', 'seidin', 'ash'), gods('fjell', 'fjell', 'lindra', 'fjell'), gods('ash', 'lindra', 'lindra', 'seidin')]) for (const self of [0, 1, 2, 3]) expect(new Set(foes(list, self)).size).toBe(CUTS);
    expect(cutsOf(gods('lindra', 'ash', 'fjell', 'seidin'), 0).slice(1)).toEqual([0, 1, 2]);
  });

  it('danger has another ring than good news, also for a good god', () => {
    const drawn = (what) => {
      const put = [], kit = { ground: () => 0, emit() {}, often: () => 0, decals: { put: (...a) => put.push(a) } }, s = new Scenes({}, kit);
      s.show(what, 0, 0, 0); s.draw({ dt: 1 });
      return put[0][5]; // 0 waves, 1 shards that run inwards
    };
    for (const what of ['warning', 'landed']) { expect(SCENES[what].ring).toBeGreaterThan(0); expect([what, drawn(what)]).toEqual([what, 1]); }
    for (const what of ['arrived', 'groupComes']) expect([what, drawn(what)]).toEqual([what, 0]);
  });
});
