import * as THREE from 'three';

/** Thin double-sided things keep their own normal instead of flipping it on the far side. */
export const keepNormal = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
