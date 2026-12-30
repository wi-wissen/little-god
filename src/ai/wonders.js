// A computer god spends the same charge and uses the same legal landing places as a player.
import { RIVAL } from '../sim/data/rival.js';
import { CHARGE, WONDERS } from '../sim/data/wonders.js';
import { M, heading, toward } from '../sim/fixed.js';
import { allied, hostile, peaceLeft } from '../sim/relations.js';
import { maxHp } from '../sim/systems/creature.js';
import { ownerOf } from '../sim/systems/miracles/harm.js';

export function useWonder(sim, god, mind, v, send) {
  for (const b of v.own) {
    if (!(b.charge >= CHARGE.need) || b.site) continue;
    const cast = ({ x, z }, dir = 0) => {
      const order = { type: 'wonder', target: b.id, x, z, dir };
      if (sim.check({ god, ...order })) return false;
      send(order);
      return true;
    };
    const w = WONDERS[b.type];
    if (b.type === 'worldtree') {
      // Support the forward army, then an injured creature or the home fields. Never stack auras.
      const front = sim.list('platoon').filter((q) => ['conquer', 'siege', 'attack'].includes(q.order));
      const injured = sim.list('creature').filter((c) => c.act !== 'faint' && c.hp < maxHp(c));
      const fields = v.own.filter((a) => a.type === 'field' && !a.site && !a.crop);
      const goals = [...front, ...injured, ...fields, ...sim.all('platoon')];
      for (const e of goals) {
        if (ownerOf(sim, e) !== god || sim.nearest(e.x, e.z, w.r, 'wonder', (a) => a.type === 'worldtree')) continue;
        if (cast(e)) return true;
      }
      continue;
    }
    if (!sim.def.free || sim.tick < RIVAL.firstAttack[mind.skill] || sim.tick < sim.gods[god].quiet) continue;
    const song = b.type === 'siren', storm = b.type === 'hailstorm';
    // Aim from the nearest legal ground towards an army or through the outskirts of an enemy town.
    for (const e of sim.all(song ? 'platoon' : 'building')) {
      const other = ownerOf(sim, e);
      if (other < 0 || allied(sim, god, other) || !hostile(sim, god, other) || peaceLeft(sim, god, other)) continue;
      const dir = heading(e.x - b.x, e.z - b.z), reach = storm ? w.speed * w.ticks : song ? w.r : w.length / 2;
      for (let d = 0; d < reach; d += 4 * M) {
        const p = toward(e, b, d);
        if (!song && sim.near(p.x, p.z, w.r, 'building').some((a) => ownerOf(sim, a) === god)) continue;
        if (cast(p, dir)) return true;
      }
    }
  }
  return false;
}
