// Named mission characters share the simulation, placement and distance rules
// of the townspeople. Their hand and leg targets use the advisors' own rig.
import { voice } from '../../game/voice.js';
import { createAdvisor } from '../models/advisors.js';
import { load } from '../models/folk/scene/pack.js';
import { texture } from '../models/folk/scene/stuff.js';
import { actor } from '../models/folk/scene/acting.js';
import { lerp, ss } from '../kit/random.js';
import { posture, stanceOf } from './advisorActs.js';
import { advisorParts, picturesOf } from './advisorAssets.js';
import { distantMesh } from './advisorFar.js';
import { REACH } from './far.js';
import { Change, RANGE, personLevel } from './levels.js';

export function advisorLevel(d, tier, previous = 3, speaking = false) {
  const level = personLevel(d, previous, speaking);
  return level === 2 && d >= (REACH[tier] ?? REACH.high) ? 3 : level;
}

// One cycle advances 1.08 m. The planted foot moves back at the speed of the
// root, then swings forward with a toe lift. Targets are local to the hips.
const hipDrop = (phase, stride, sit) =>
  0.705 * sit + stride * (0.055 - 0.044 * Math.sin(2 * Math.PI * phase) ** 2);

export function stepAt(side, phase, stride, sit) {
  const t = (phase + (side < 0 ? 0.5 : 0)) % 1;
  const swing = Math.max(0, 2 * t - 1);
  const reach = t < 0.5 ? 1 - 4 * t : -Math.cos(Math.PI * swing);
  const lift = Math.sin(Math.PI * swing);
  return {
    p: [side * 0.104, 0.081 + hipDrop(phase, stride, sit) + stride * 0.117 * lift,
      lerp(0.016 + 0.27 * reach * stride, 0.66, sit)],
    knee: sit, pitch: -0.85 * sit + stride * lift * (0.52 - 0.8 * swing),
  };
}
function motion(a, action, way, dt, time, speaking) {
  const { name } = a;
  const walking = ['walk', 'run', 'march', 'flee'].includes(action);
  const k = a.fresh ? 1 : 1 - Math.exp(-dt * 9);
  a.stride = lerp(a.stride, walking ? 1 : 0, k);
  a.sit = lerp(a.sit, action === 'sit' ? 1 : 0, k);
  if (way < 3) a.phase = (a.phase + way / 1.08) % 1;
  const wave = Math.sin(a.phase * 2 * Math.PI);
  const talk = (speaking && a.since < 6) || action === 'talk';
  const tone = speaking ? voice.tone : action === 'wave' ? 'against' : action === 'flee' ? 'worried' : 'calm';
  const stance = stanceOf(name, speaking || talk || action === 'wave' || action === 'flee' ? name : '', tone, a.since);
  const pose = a.posture(stance, dt);
  const face = a.act(speaking ? a.since : time, stance.mood, { talk: talk ? 1 : 0, hold: true });
  if (name === 'russ') face.grin *= 0.79;
  face.blink = Math.max(face.blink, (name === 'flaum' ? 0.3 : 0.12) * face.lids + 0.7 * ss(0.5, 0.95, face.lids));
  const hand = (h, side) => {
    const swing = -side * Math.cos(a.phase * 2 * Math.PI);
    const target = [side * 0.257, 0.861 + 0.04 * swing * swing, 0.06 + 0.193 * swing];
    const w = talk ? 0 : a.stride;
    const blend = (v, to) => v.map((x, i) => lerp(x, to[i], w));
    return { ...h, p: blend(h.p, target), f: blend(h.f, [0, -1, 0.16]), n: blend(h.n, [-side, 0, 0]), pole: blend(h.pole, [side * 0.46, 0, -1]) };
  };
  return {
    ...pose, time, face, tilt: pose.tilt + face.tilt, look: [0, face.nod],
    glance: pose.glance.map((v, i) => v + face.dart[i]),
    lean: pose.lean + a.stride * 0.065, twist: wave * a.stride * 0.095,
    legs: { L: stepAt(1, a.phase, a.stride, a.sit), R: stepAt(-1, a.phase, a.stride, a.sit) },
    hands: { L: hand(pose.hands.L, 1), R: hand(pose.hands.R, -1) },
    wind: [-0.04 + wave * a.stride * 0.1, 0, -0.035 - a.stride * 0.092],
  };
}

function open(ctx, root, name) {
  const low = ctx.quality.tier === 'low';
  const state = {
    name, levels: [], change: new Change(), fresh: true, phase: 0, stride: 0, sit: 0, since: 0,
    posture: posture(name), act: actor(name === 'flaum' ? 3 : 8),
  };
  let closed = false, near, mid, requested = false, loading = true;
  async function make(i) {
    const source = await advisorParts(name, i === 1);
    if (!source || closed) return;
    const m = createAdvisor(name, source.parts, picturesOf(name, low || i === 1), source.options);
    m.object.visible = false;
    m.bones.head.scale.setScalar(1.13);
    m.uniforms.uGround.value = true;
    m.uniforms.uLap.value.x = 0.96; // bend at the belt when sitting on the ground
    root.add(m.object);
    state.levels[i] = { meshes: m.meshes, uniforms: m.uniforms, triangles: m.triangles };
    return m;
  }
  // Both distant versions use the middle skeleton. No other character's
  // model is substituted when only one level has finished loading.
  const ready = Promise.all([make(1), load(name + '-far')]).then(([m, data]) => {
    if (closed) { m?.dispose(); return; }
    loading = false;
    mid = m;
    if (!m || !data) return;
    const atlas = texture('../advisors/' + name + '-far', true);
    for (const [i, g] of [data.far, data.tiny].entries()) {
      const mesh = distantMesh(m, g, atlas);
      mesh.visible = false;
      state.levels[i + 2] = { meshes: [mesh], uniforms: mesh.material.uniforms, triangles: g.index.count / 3 };
    }
  });
  return Object.assign(state, {
    ready,
    hide() {
      if (near) near.object.visible = false;
      if (mid) mid.object.visible = false;
    },
    show(r, pos, action, way, d, dt, time, held, fly) {
      if (!requested && d < RANGE.face) {
        requested = true;
        this.closeReady = make(0).then(m => { if (closed) m?.dispose(); else near = m; });
      }
      const { levels, change } = state;
      const speaking = (ctx.world?.voice?.who ?? voice.who) === name;
      const line = ctx.world?.voice?.id;
      if (state.line !== line) { state.line = line; state.since = 0; }
      state.since = speaking ? state.since + dt : 0;
      const level = advisorLevel(d, ctx.quality.tier, change.to, speaking);
      if (!near && !mid) return loading;
      const target = !mid || (level === 0 && near) ? 0 : levels[level] ? level : 1;
      change.step(target, dt, state.fresh);
      const pose = motion(state, action, way, dt, time, speaking);
      state.fresh = false;
      for (const [i, entry] of levels.entries()) {
        if (!entry) continue;
        const share = change.share(i);
        for (const mesh of entry.meshes) mesh.visible = share > 0;
        entry.uniforms.uShown.value = share / 16;
        entry.uniforms.uReverse.value = +(change.to === i && change.from !== i);
      }
      for (const [i, m] of [near, mid].entries()) {
        if (!m) continue;
        m.object.visible = i ? change.share(0) < 16 : change.share(0) > 0;
        if (!m.object.visible) continue;
        m.uniforms.uSit.value = state.sit;
        const drop = hipDrop(state.phase, state.stride, state.sit);
        m.object.rotation.set(-1.51 * r.lie + (fly ? time * 6 : 0), r.yaw, 0, 'YXZ');
        m.object.position.set(pos.x, pos.y - drop + 0.16 * r.lie - (held ? 1.43 : 0), pos.z);
        m.pose(pose);
      }
      return true;
    },
    dispose() {
      closed = true;
      for (const entry of state.levels.slice(2)) for (const m of entry.meshes) {
        m.geometry.dispose(); m.material.dispose(); m.removeFromParent();
      }
      near?.dispose();
      mid?.dispose();
    },
  });
}

export function missionAdvisors(ctx, root) {
  const roles = new Map();
  ctx.advisorRoles = roles;
  return {
    roles,
    add(name) { if (!roles.has(name)) roles.set(name, open(ctx, root, name)); },
    clear(keep = null) {
      for (const [name, a] of roles) if (!keep?.has(name)) { a.dispose(); roles.delete(name); }
    },
  };
}
