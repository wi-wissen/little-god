// Hold the original vertex data fixed so all skinning and expressions can be compared on the same poses.
import * as T from 'three';
import { MeshoptSimplifier as simplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
export async function makeThin() {
  await simplifier.ready;
  const memo = { light: new WeakMap(), lean: new WeakMap() };
  function thin(g, part, person, version) {
    const reduced = memo[version];
    if (reduced.has(g)) return reduced.get(g);
    const a = g.attributes,
      p = a.position;
    if (!g.index || g.groups.length || !p || g.index.count < 240) return g.index;
    const ratio =
      person === 'soldier-fjell-sword'
        ? 0.76
        : part === 'face'
          ? 0.6
          : part === 'hands'
            ? 0.62
            : part === 'mane' || part === 'braid'
              ? 0.27
              : part === 'boots'
                ? 0.26
                : 0.37;
    const target = Math.max(60, Math.floor((g.index.count * ratio * (version === 'lean' ? 0.52 : 1)) / 3)) * 3;
    const read = (attr, i) => [attr.getX(i), attr.getY(i), attr.getZ(i)];
    const xyz = new Float32Array(p.count * 3),
      aux = new Float32Array(p.count * 5);
    for (let i = 0; i < p.count; i++) {
      xyz.set(read(p, i), i * 3);
      if (a.normal) aux.set(read(a.normal, i), i * 5);
      if (a.uv) aux.set([a.uv.getX(i), a.uv.getY(i)], i * 5 + 3);
    }
    const [idx] = simplifier.simplifyWithAttributes(g.index.array, xyz, 3, aux, 5, [0.16, 0.16, 0.16, 0.4, 0.4], null, target, 0.15, [
      'Permissive',
    ]);
    if (!idx.length || idx.some((i) => i >= p.count)) throw Error('Invalid indices ' + part);
    const index = new T.BufferAttribute(idx, 1);
    reduced.set(g, index);
    return index;
  }
  return thin;
}
