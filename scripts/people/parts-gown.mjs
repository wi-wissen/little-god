// Long skirt of several layers with everything that hangs on it, for people who march and fight in it: it follows thighs and shins more than the skirts of the villagers, all layers and strips alike.
import { clamp, smooth } from './mesh.mjs';
import { strip } from './parts-belt.mjs';
import { kilt } from './parts-lames.mjs';

/**
 * @param {object} kit
 * @param {{ layers: object[], strips?: object[], legs?: number, shins?: number }} o layers: as for kilt(); strips: as for strip(); legs: how much the cloth follows the thighs, shins: how much of that goes over to the shins at the hem
 */
export function gown(kit, { layers, strips = [], legs = 0.76, shins = 0.7 }) {
  const { hip, J, hung } = kit, knee = J.shinL.at[1];
  // never more than four bones a point: in the middle, where both thighs pull, the shins let go
  const bind = (p) => { const t = (hip - p[1]) / (hip - knee); if (t <= 0) return hung(p); const q = legs * smooth(0, 0.85, clamp(t)), l = smooth(-0.1, 0.1, p[0]), n = shins * smooth(0.7, 1.6, t) * smooth(0, 0.07, Math.abs(p[0])), L = p[0] > 0 ? n : 0, R = p[0] < 0 ? n : 0, w = { hips: 1 - q, legL: q * l * (1 - L), legR: q * (1 - l) * (1 - R) }; if (L) w.shinL = q * l * L; if (R) w.shinR = q * (1 - l) * R; return w; };
  const mine = { ...kit, hung: bind, put: (name, m, o) => kit.put(name, { ...m, w: m.p.map(bind) }, o) };
  for (const o of layers) kilt(mine, { ...o, long: true });
  for (const o of strips) strip(mine, o);
}
