import { dayTick } from '../sim/clock.js';
import { PEOPLE } from '../sim/data/people.js';
import { vocal } from './events.js';

const work = { hammer: 'hammer', mine: 'mine', chop: 'axe', dig: 'cut', walk: 'step', carry: 'step', flee: 'step' };
const shops = {
  sawmill: 'saw', smelter: 'forge', armoury: 'forge', pen: 'hen', potteryMarket: 'clay',
  granary: 'sift', tavern: 'laugh', gate: 'gate', baths: 'stream', well: 'stream',
};

// Probe in rings around the camera focus. Fade the coast with distance rather than snapping at the waterline.
function water(terrain, x, z) {
  if (terrain.isWater(x, z)) return 1;
  let amount = 0;
  for (const r of [9000, 23000, 44000]) {
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      if (terrain.isWater(x + Math.round(Math.cos(a) * r), z + Math.round(Math.sin(a) * r))) amount += 1 / r;
    }
  }
  return Math.min(1, amount * 1450);
}

// A ridge or a house between the listener and a worker muffles close detail.
function behind(sim, x, z, p, dist) {
  if (dist > 50) return false;
  const mx = Math.round((x + p.x) / 2), mz = Math.round((z + p.z) / 2);
  const mid = (sim.terrain.heightAt(x,z) + sim.terrain.heightAt(p.x,p.z)) / 2 + 1600 + dist * 125;
  return sim.terrain.heightAt(mx,mz) > mid || !!sim.nearest(mx, mz, 2800, 'building', b => !b.site && b.h > 3000 + dist * 125);
}

export class Scene {
  constructor(mix) {
    this.mix = mix;
    this.next = new Map();
    this.motion = new WeakMap();
  }

  // Local wall clock, independent of simulation speed and deterministic random streams.
  due(key, seconds) {
    const t = this.mix.ctx.currentTime;
    const at = this.next.get(key);
    if (at > t) return false;
    const first = at == null;
    this.next.set(key, t + (first ? .2 + Math.random() : .85 + Math.random() * .35) * seconds);
    return !first;
  }

  update(sim, god, rig, held) {
    const x = Math.round(rig.x * 1000), z = Math.round(rig.z * 1000);
    const loop = (key, at, gain, reach = 40, group = 'nature') =>
      this.mix.play(key, at, gain, { group, loop: true, reach });
    const w = sim.weather, wet = ['rain', 'storm'].includes(w?.kind) ? w.strength / 1000 : 0;
    const night = dayTick(sim) >= PEOPLE.nightAt;
    const cold = ['fjell', 'highfjell'].includes(sim.land) || w?.kind === 'snow';
    const wind = Math.min(1, (w?.wind?.speed ?? 0) / 16000);
    const player = sim.gods[god], dark = Math.max(0, -(player?.alignment ?? 0) / 1000);
    const shore = water(sim.terrain, x, z);
    let trees = 0, tree;
    sim.grid.scan(x, z, 28000, 'tree', (p, d) => {
      if (!p.stump && !p.uprooted) { trees += 1 - d / 28000 ** 2; if (Math.random() * trees < 1) tree = p; }
    });
    loop('air', null, .075 + .09 * wind + .04 * dark + Math.min(.09, rig.dist * .0004));
    loop('surf', null, shore * (.23 + .14 * wind));
    loop('grove', null, Math.min(.18, trees * .018) * (1 - .5 * wet));
    if (night && !cold) loop('night', null, .105 * (1 - wet));
    if (wind > .36 || dark > .4) loop('gale', null, Math.max(wind - .36, dark * .3) * .34);
    if (!night && !cold && tree && wet < .32 && this.due('bird', 13 + dark * 15))
      this.mix.play('bird', tree, .19, { group: 'nature', reach: 44 });

    const fire = sim.nearest(x,z,85000,'fire') ?? sim.nearest(x,z,85000,'miracle', m => m.type === 'fire' && m.mode === 'patch');
    const shower = sim.nearest(x,z,80000,'miracle', m => m.type === 'water' && m.until);
    if (fire) loop('flame', fire, .41, 46, 'effects');
    if (wet) loop('rain', null, wet * .36);
    else if (shower) loop('rain', shower, .29, 40);
    if (sim.sys.ash?.flows.some(f => f.on && sim.tick < f.until)) loop('magma', sim.def.volcano, .42, 110, 'effects');
    for (const m of sim.all('wonder')) {
      if (sim.tick < m.from || sim.tick >= m.until) continue;
      const bed = (key, gain, reach) => this.mix.play(key, m, gain,
        { loop: true, tag: 'wonder' + m.id, group: 'effects', reach, priority: 3 });
      if (m.type === 'earthquake') bed('fault', .2, 110);
      if (m.type === 'hailstorm') bed('ice', .17 + .14 * (sim.tick - m.from) / (m.until - m.from), 68);
      if (m.type === 'worldtree') bed('canopy', .13, 60);
    }
    if (held) return;
    if (player?.hand.scoop || player?.hand.pouring) this.mix.play('sift', player.hand, .43, { gap: .81, reach: 74 });
    this.village(sim, x, z, rig.dist, night, !cold && wet < .32);
    const animal = sim.nearest(x,z,37000,'animal', a => a.anim !== 'sleep' && !a.fly);
    if (animal && this.due('herd', 14)) this.mix.play(animal.species, animal, .32, { group: 'nature', reach: 24 });
    for (const c of sim.all('creature')) {
      const group = 'creatures', tag = 'voice' + c.id;
      const changed = this.motion.get(c) !== c.anim;
      this.motion.set(c, c.anim);
      if (c.grip || c.fly) continue;
      // Follow the gesture itself. The deed event arrives only after it finishes.
      const gesture = (key, gain, gap) => this.mix.play(key, c, gain, { group, tag: key + c.id, gap, reach: 34 });
      if (changed && c.anim === 'listen' && c.species === 'deer') gesture('snort', .42, 2);
      if (changed && c.anim === 'sit' && c.species === 'panda') gesture('sit', .29, 1);
      if (c.anim === 'snack' && c.species === 'panda') gesture('bamboo', .33, 1.16);
      if (c.anim === 'clap' && c.species === 'penguin') gesture('flap', .35, .73);
      if (['walk', 'run', 'carry', 'dance'].includes(c.anim)) {
        const run = c.anim === 'run';
        const foot = c.species === 'deer' ? 'hoof' : c.species === 'penguin' ? 'waddle' : 'paw';
        this.mix.play(foot, c, run ? .42 : .28, { group, tag: 'paw' + c.id, gap: run ? .35 : .57, rate: 1.15 - .28 * c.grow / 1000 });
      } else if (c.anim === 'sleep') this.mix.play('snore', c, .36, { group, tag, gap: 4.7, reach: 25 });
      else if (['idle', 'sit'].includes(c.anim) && this.due(tag, 23)) {
        const voice = vocal(c, 'Call');
        this.mix.play(c.species === 'lion' && Math.random() < .6 ? 'breath' : voice.key, c, .36, { group, tag, gap: 2, rate: voice.rate });
      }
    }
  }

  village(sim, x, z, dist, night, mild) {
    // At most one emitter per activity, even for an entire army.
    const near = {}, distance = {}, count = {};
    const add = (key, e, d) => {
      if (!key) return;
      count[key] = (count[key] ?? 0) + 1;
      if (!near[key] || d < distance[key]) { near[key] = e; distance[key] = d; }
    };
    sim.grid.scan(x,z,52000,'person', (p,d) => {
      if (p.door || p.dead || p.fly || p.heldBy !== undefined) return;
      if (p.act === 'march') return add('army',p,d);
      if (p.act === 'fight' || p.act === 'shoot') return add('battle',p,d);
      if (p.anim === 'pray' || p.anim === 'kneel') return add('prayer',p,d);
      if (p.anim !== 'sleep') add('square',p,d);
      if (d < 29000 ** 2) add(work[p.anim],p,d);
    });
    for (const k of ['square', 'prayer', 'army', 'battle']) {
      if (!near[k] || (k === 'square' && count[k] < 3)) continue;
      const weight = k === 'square' ? (night ? .045 : .13) : k === 'prayer' ? .24 : .35;
      this.mix.play(k, near[k], weight * Math.min(1, Math.sqrt(count[k] / 6)), { loop: true, reach: k === 'battle' ? 71 : 44 });
    }
    if (dist > 92) return;
    for (const [k, gap] of [['axe',1.45], ['mine',1.61], ['hammer',.89], ['cut',1.7], ['step',.46]]) {
      const p = near[k];
      if (!p || !this.due(k, gap)) continue;
      this.mix.play(k, p, k === 'step' ? .13 : .34, { reach: k === 'step' ? 11 : 24, blocked: behind(sim,x,z,p,dist) });
    }
    sim.grid.scan(x,z,27000,'building', (b,d) => {
      if (b.site) return;
      if (sim.get(b.town)?.people === 'kambara') {
        add('terrace', b, d);
        if (b.type === 'potteryMarket') return add('jug', b, d);
        if (b.type === 'granary') return add('wicker', b, d);
      }
      add(shops[b.type], b, d);
    });
    if (near.terrace && mild) {
      const dusk = dayTick(sim) >= PEOPLE.eveningAt;
      this.mix.play(dusk ? 'crickets' : 'dryGrass', near.terrace, dusk ? .055 : .074, { loop: true, reach: 23, group: 'nature' });
      if (!dusk && this.due('hornbill', 34)) this.mix.play('hornbill', near.terrace, .16, { reach: 36, group: 'nature' });
    }
    if (near.stream) this.mix.play('stream', near.stream, .19, { loop: true, reach: 15, group: 'nature' });
    if (!night && near.square && this.due('shop', 7)) {
      const keys = ['saw', 'forge', 'hen', 'clay', 'sift', 'jug', 'wicker', 'laugh', 'gate'].filter(k => near[k]);
      const k = keys[Math.floor(Math.random() * keys.length)];
      if (k) this.mix.play(k, near[k], .25, { reach: 18 });
    }
  }
}
