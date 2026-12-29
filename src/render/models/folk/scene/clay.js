// Small helpers for people and scenes.

import { Vector3 } from 'three';

export { clamp, lerp, mirror, noise, smooth } from '../../creature/sculpt.js';
export const V = (x, y, z) => new Vector3(x, y, z);
