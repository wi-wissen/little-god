// Plays land 2 with commands only. node scripts/play/land2.js [peace|good|evil] [seed]
// peace: only the beauty of the town; good and evil: with the side quests on their way.

import { ALONG } from './along.js';
import { M, dist } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { impressOf } from '../../src/sim/systems/impress.js';
import { favourOf, fearOf } from '../../src/sim/systems/convert.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { Architect } from './architect.js';
import { Player } from './player.js';
import { attend, carryRelic, feed, rain, send, threaten, town } from './story.js';
import { Mayor } from './town.js';

const PLAN = ['altar', 'altar', 'pen', 'temple', 'well', 'nursery', 'altar', 'well', 'meadow', 'graveyard', 'well', 'retirement', 'pen', 'university', 'storehouse', 'meadow', 'altar', 'well'];
const SHOP = ['temple', 'well', 'nursery', 'graveyard', 'meadow', 'retirement', 'university'];

/** One step towards a side quest, on the good or the evil way. Whoever is evil helps nobody and has no market for a sign to stand before */
const HOW = {
  q1: (p, P) => { const s = relicOf(p.sim, 'sign'); if (!p.evil && s && dist(s.x, s.z, P.Pstair.x, P.Pstair.z) > 4 * M) carryRelic(p, 'sign', P.Pstair); },
  q2: (p, P) => { if (!p.evil) attend(p, P.Pspeech); },
  q3: (p, P) => { if (!p.evil) carryRelic(p, 'bench', P.Pcape); },
  q4: (p, P) => { if (!p.evil) rain(p, P.Psmoke); },
  q5: (p, P) => { const e = relicOf(p.sim, 'hollow'); if (p.evil && p.sim.sys.goals.rows.stamp?.s === 2 && dist(e.x, e.z, P.Ppan.x, P.Ppan.z) > 500) carryRelic(p, 'hollow', P.Ppan); },
};

/** What somebody brings along who has done the side quests of land 1 */
export const FROM_BEACH = { land: 'beach', tribute: 17500, unlocked: [], alignment: 100, creature: ALONG.good[2] };

/** @param {{ style?: 'peace'|'good'|'evil', seed?: number, from?: any, limit?: number, onStep?: any }} [o] @returns {Player} */
export function playLand2({ style = 'good', seed = 1, from = style === 'evil' ? { ...FROM_BEACH, creature: ALONG.evil[2] } : FROM_BEACH, limit = 40000, onStep } = {}) {
  const p = new Player(new Sim({ land: 'cove', seed, options: { story: 1, from } }), { limit, onStep, evil: style === 'evil' }), P = p.sim.def.places;
  const mayor = style === 'good' ? new Architect(p) : new Mayor(p, { plan: PLAN, shop: SHOP });
  let next = 0;
  while (!p.over) {
    p.welcome();
    if (style !== 'peace') {
      const quests = p.quests().map((q) => q.id);
      for (const id of quests) if (HOW[id]) { HOW[id](p, P); p.wait(10); }
      // The creature shows the neighbours what they are missing, or what might happen
      const host = town(p, 'over') ?? town(p, 'salt');
      if (style === 'good' && p.sim.tick < 9 * 600) send(p, { x: P.town.x + 4 * M, z: P.town.z + 14 * M }, 'build');
      else if (host && (p.evil || !quests.includes('q2'))) send(p, { x: host.x, z: host.z + 14 * M }, p.evil ? 'fight' : 'free');
      // Now and then something for them: food for the hungry, stones for the stubborn
      if (p.sim.tick >= next) {
        next = p.sim.tick + 900;
        for (const name of ['salt', 'over']) { const t = town(p, name); if (t) { if (p.evil) threaten(p, { x: t.x + 9 * M, z: t.z }); else feed(p, name); } }
      }
    }
    mayor.act();
  }
  return p;
}

if (process.argv[1]?.endsWith('land2.js')) {
  const style = ['peace', 'good', 'evil'].find((s) => process.argv.includes(s)) ?? 'good', curve = [];
  const p = playLand2({ style, seed: Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 1), onStep: (s) => {
    if (s.tick % 3000 === 0) { const t = [...s.all('town')]; curve.push(`${s.tick / 600}min ${t.map((o) => `${o.name}:${[...s.all('person')].filter((q) => q.town === o.id).length}${o.god < 0 ? `(+${favourOf(s, o, 0)} -${fearOf(s, o, 0)})` : ''}`).join(' ')} impress ${impressOf(s, t[0]).total}`); }
  } }), home = p.town;
  console.log(style, resultOf(p.sim) || 'open', `${Math.round(p.sim.tick / 600)} min`, `impress ${JSON.stringify(impressOf(p.sim, home))}`, `people ${p.numbers().total}`, `mood ${home.mood}`, `tribute ${p.sim.gods[0].tribute}`, `align ${p.sim.gods[0].alignment}`);
  console.log(curve.join('\n'));
  console.log(p.done.map(([t, id, way]) => `${Math.round(t / 60) / 10}: ${id}${way && `=${way}`}`).join('  '));
  console.log('said', p.says.join(' '));
  console.log('buildings', p.buildings().map((b) => b.type).join(' '), JSON.stringify(home.stock));
  console.log('rejected', p.rejects, 'open', p.quests().map((q) => `${q.id} ${q.progress}/${q.goal}`).join(', '));
}
