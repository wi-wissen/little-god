import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createCreature, KINDS } from '../src/render/models/creature/index.js';
import { keepNormal } from '../src/render/models/creature/fur.js';

const AGREED = ['idle', 'walk', 'run', 'sit', 'sleep', 'eat', 'pickup', 'carry', 'throw', 'build', 'dance', 'wave', 'pray', 'roar', 'punch', 'kick', 'block', 'hit', 'faint', 'happy', 'ashamed', 'curious'];

describe.each(KINDS)('%s model', kind => {
  const creature = createCreature(kind, { quality: 'low' });
  const finite = () => { creature.object.updateMatrixWorld(true); creature.object.traverse(o => { for (const v of o.matrixWorld.elements) if (!Number.isFinite(v)) throw new Error('broken pose at ' + o.name); }); };

  it.each(AGREED)('plays %s without breaking the pose', name => {
    creature.play(name); for (let i = 0; i < 25; i++) creature.update(0.1); finite();
  });

  it('grows from about 2 m to about 12 m and covers every alignment', () => {
    creature.play('idle'); const height = g => { creature.setGrowth(g); creature.update(0.1); finite(); return creature.object.scale.y * creature.height; };
    expect(height(0)).toBeCloseTo(2); expect(height(1)).toBeCloseTo(12);
    for (const a of [0, 0.3, 0.6, 1]) { creature.setAlignment(a); creature.update(0.1); finite(); }
  });

  it('still finds the shader line it replaces in this version of three', () => {
    const s = { fragmentShader: '#include <normal_fragment_begin>' }; keepNormal(s);
    expect(s.fragmentShader).not.toContain('gl_FrontFacing'); expect(THREE.ShaderChunk.normal_fragment_begin).toContain('gl_FrontFacing');
  });
});
