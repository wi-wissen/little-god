// Several people in one picture, for the preview page.
//   crowd                         level = number of people, mixed peoples, actions picked by alignment
//   far:man.0+woman.2             the same row with the model for the distance
//   close:man.0+woman.2           with the finest model; the distance is then given in metres (at 40° field of view)
//   face:man.0                    the same, camera on the head; auto:man.0 the model the game would pick
//   row:man.0+woman.2+elder       side by side; the action argument may hold one action per figure: walk@0.2+carry:log

import { FolkInstances, TYPES } from '../folk.js';
import { seeded } from '../../kit/random.js';
import { PEOPLES } from '../buildings/index.js';
import { closeGeometry } from '../folk/models.js';

export const isCrowd = (type) => type === 'crowd' || /^(row|far|close|face|auto):/.test(type);
const GOOD = ['walk', 'walk', 'carry:basket', 'carry:bundle', 'talk', 'dance', 'wave', 'idle', 'carry:log', 'cheer', 'run', 'pray'], EVIL = ['march', 'march', 'march', 'carry:sack', 'walk', 'idle', 'dance', 'pray', 'carry:log', 'cheer', 'talk', 'cower'];

/** @returns {{ size: number[], draw: (time: number, align: number, action: string) => void, dispose: () => void }} */
export function crowd(stage, type, people, count) {
  const folkPool = new FolkInstances(stage, undefined, type === 'crowd' || type.startsWith('auto:') ? {} : { far: type.startsWith('far:') ? 0 : Infinity, close: /^(close|face):/.test(type) ? Infinity : 0 }), list = [], { rr, pick } = seeded(11);
  if (type === 'crowd') {
    const kinds = ['man', 'man', 'man', 'woman', 'woman', 'woman', 'child', 'child', 'elder', 'priest', 'swordsman', 'archer', 'crew'], n = count || 60, R = Math.sqrt(n) * 0.85;
    for (let i = 0, t = 0; i < n && t < 9000; t++) {
      const a = rr(0, 6.28), r = Math.sqrt(rr(0, 1)) * R, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (list.some((o) => Math.hypot(o.x - x, o.z - z) < 0.95)) continue;
      list.push({ x, z, rot: rr(-1, 1.6), kind: pick(kinds), folk: PEOPLES.includes(people) ? people : pick(PEOPLES), v: Math.floor(rr(0, 4)), seed: rr(0, 1), phase: rr(0, 1), act: Math.floor(rr(0, 12)) }); i++;
    }
    list.size = [R * 2, R * 2, 2];
  } else {
    const names = type.slice(type.indexOf(':') + 1).split('+'), gap = type.startsWith('face:') ? 0.7 : names.every((n) => n.startsWith('butterfly')) ? 0.5 : 1.15;
    names.forEach((n, i) => { const [kind, v = 0, folk = people] = n.split('.'); list.push({ x: (i - (names.length - 1) / 2) * gap, z: 0, rot: 0, kind: TYPES[kind] ? kind : 'man', folk, v: +v, seed: i * 0.37, phase: 0, act: i }); });
    list.size = [names.length * gap, 0.6, 1.9];
  }
  if (/^(close|face|auto):/.test(type)) for (const o of list) if (!/sheep|butterfly/.test(o.kind)) closeGeometry(o.kind, o.folk); // a still picture cannot wait for them
  return {
    size: list.size, metres: /^(close|face|auto):/.test(type), focus: type.startsWith('face:') ? (list.every((o) => o.kind === 'child') ? 1.03 : 1.6) : undefined, get triangles() { return folkPool.meshes.reduce((n, m) => n + (m.count * m.geometry.index.count) / 3, 0); }, get pools() { return folkPool.meshes.filter((m) => m.count).length; },
    stats: () => ({ people: list.length, distant: folkPool.distant?.count ?? 0, close: [...folkPool.fine.values()].reduce((n, p) => n + p.count, 0) }),
    draw(time, align, action, camera) {
      const chosen = action && action !== 'idle' ? action.split('+') : type === 'crowd' ? null : ['idle'];
      folkPool.begin(time, camera);
      for (const o of list) {
        let [name, at] = (chosen ? chosen[o.act % chosen.length] : ['swordsman', 'archer'].includes(o.kind) ? 'march' : (align > 0.5 ? GOOD : EVIL)[o.act]).split('!')[0].split('@'), carry; [name, carry] = name.split(':');
        const beat = name === 'march' || align < 0.5 && name === 'dance';
        folkPool.put(o.x, 0, o.z, beat && type === 'crowd' ? 0.4 : o.rot, 1, align, { expression: (chosen && chosen[o.act % chosen.length].split('!')[1]) || undefined, type: o.kind, people: o.folk, variant: o.v, action: name, carry, phase: at ? +at : beat ? 0.15 : o.phase, speed: at ? 0 : 1, seed: o.seed });
      }
      folkPool.end();
    },
    dispose() { folkPool.dispose(); },
  };
}
