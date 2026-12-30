// The wonder itself is the target. It never enters the building, navigation, town or tribute lists.
import { WONDERS } from '../../data/wonders.js';
import { NATURE } from '../../data/nature.js';
import { PEOPLE } from '../../data/people.js';
import { M, dist2 } from '../../fixed.js';
import { allied, stanceOf } from '../../relations.js';
import { deed } from '../alignment.js';
import { maxHp } from '../creature.js';
import { isRooted, plantTree, treeFits } from '../flora.js';
import { ownerOf } from '../miracles/harm.js';

const w = WONDERS.worldtree;

function renew(sim, m, e) {
  if (e.kind === 'tree' && isRooted(e) && !e.kept) e.size = Math.min(1000, e.size + w.growth);
  if (e.kind === 'building' && e.type === 'field' && !e.site && !e.crop) e.ripe = Math.min(1000, (e.ripe ?? 0) + w.field);
  const human = e.kind === 'person' || e.kind === 'soldier';
  if ((!human && e.kind !== 'creature') || !(e.hp > 0) || e.act === 'faint') return;
  const god = ownerOf(sim, e);
  if (god < 0 || !(allied(sim, m.god, god) || stanceOf(sim, m.god, god) === 'friend')) return;
  const top = human ? Math.max(PEOPLE.hp, e.maxHp ?? 0) : maxHp(e);
  const amount = Math.min(top - e.hp, human ? w.heal : w.creature);
  if (amount <= 0) return;
  e.hp += amount;
  sim.emit('healed', { id: e.id, wonder: m.type, god: m.god, amount, x: e.x, z: e.z });
}

/** Leave an ordinary harvestable oak, with no extra wood. Search the nearest free ground first. */
function leaveOak(sim, m) {
  if (sim.count('tree') >= NATURE.maxTrees) return;
  for (let d = 0; d <= 18; d += 3) for (let i = -d; i <= d; i += 3) for (let j = -d; j <= d; j += 3) {
    if (Math.max(Math.abs(i), Math.abs(j)) !== d) continue;
    const x = m.x + i * M, z = m.z + j * M;
    if (!treeFits(sim, x, z)) continue;
    const old = sim.list('tree').filter((t) => t.elder === m.god);
    if (old.length >= w.old) delete old[0].elder;
    plantTree(sim, x, z, { species: 'oak', size: 1000 }).elder = m.god;
    return;
  }
}

export const worldtree = {
  ticks: () => w.ticks,
  danger: () => [],
  start(sim, m) { m.hp = w.hp; deed(sim, m.god, 'treePlanted'); },
  tick(sim, m, t) {
    if (t % w.every) return;
    // Only the oldest tree of the same god covers overlaps.
    const older = sim.list('wonder').filter((a) => a.type === 'worldtree' && a.god === m.god && a.id < m.id && a.hp > 0 && a.until > sim.tick);
    for (const e of sim.near(m.x, m.z, w.r)) {
      if (older.some((a) => dist2(a.x, a.z, e.x, e.z) <= w.r * w.r)) continue;
      renew(sim, m, e);
    }
  },
  end: leaveOak,
};
