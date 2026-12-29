import { readdirSync, readFileSync } from 'node:fs';
import { Group, ShaderLib, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createHuman, stand, vary } from '../src/render/models/folk/scene/human.js';
import { doing, DOINGS } from '../src/render/models/folk/scene/doing.js';
import { createTavernScene, LENGTH, PLAYERS } from '../src/render/models/folk/scene.js';
import { unpack } from '../src/render/models/folk/scene/pack.js';
import { VARIANTS } from '../src/render/models/folk/scene/variants.js';
import { LEAST, openEdges } from '../scripts/people/arms.mjs';
import { paintedHair } from '../src/render/models/folk/scene/skin.js';

const { abs } = Math, file = (n) => { const b = readFileSync(new URL(`../public/folk/${n}.bin`, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };

describe('people before the tavern', () => {
  it('plays the good and the evil story without a broken joint', () => {
    const s = createTavernScene(new Group(), Object.fromEntries(PLAYERS.map((n) => [n, createHuman(unpack(file(`human-${n}`)))])));
    for (const a of [1, 0.5, 0]) for (let t = 0; t < LENGTH; t += 1.5) { s.update(t, a); for (const p of Object.values(s.people)) for (const b of Object.values(p.bones)) expect(b.matrixWorld.elements.every(Number.isFinite)).toBe(true); }
    expect(Object.keys(s.people)).toEqual(PLAYERS);
    s.dispose();
  });
});

/** Parts of a person; a variant comes out of the file of its first person */
const partsOf = (name) => { const other = VARIANTS[name], parts = unpack(file(`human-${other?.from ?? name}`)); return other ? vary(parts, other) : parts; };

/** Everybody who is finished, with the most triangles close by; a line for each */
const LIMITS = {
  'kambara-boy': 56500,
  'kambara-girl': 58000,
  'kambara-boy-2': 56500,
  'kambara-girl-2': 63000,
  'kambara-mason': 50000,
  'kambara-farmer': 63000,
  'kambara-weaver': 65500,
  'kambara-trader': 65000,
  'kambara-dyer': 70000,
  'kambara-storyteller': 62000,
  'kambara-scribe': 64000,
  'kambara-priest': 69000,
  'kambara-priestess': 74000,
  'kambara-engineer': 66000,
  'soldier-kambara-sword': 55000,
  'soldier-kambara-bow': 55000,
  landlady: 56500,
  girl: 63000,
  boy: 56500,
  'fjell-boy': 56500,
  'seidin-boy': 56500,
  'ash-boy': 56500,
  'fjell-girl': 63000,
  'seidin-girl': 63000,
  'ash-girl': 63000,
  'girl-2': 63000,
  'boy-2': 56500,
  'fjell-girl-2': 66000, // with a collar of fur
  'fjell-boy-2': 59000,
  'seidin-girl-2': 63000,
  'seidin-boy-2': 56500,
  'ash-girl-2': 64000, // two plaits and feathers
  'ash-boy-2': 56500,
  weaver: 62000,
  fisher: 70000,
  'seidin-gardener': 65000,
  'ash-potter': 70000,
  priestess: 70000,
  'mira-9': 63000,
  'mira-11': 63000,
  baker: 63000,
  smith: 47000,
  'fjell-carpenter': 66000,
  bero: 60000,
  'ash-quarryman': 66000,
  'mira-13': 63000,
  'mira-15': 63000,
  'mira-18': 63000,
  'mira-21': 63000,
  'mira-24': 72000,
  'fjell-shepherdess': 67000,
  porter: 61500,
  elder: 69800,
  'mira-27': 72000,
  oda: 66000,
  'soldier-lindra-sword': 55000, // with sword and shield
  'soldier-lindra-bow': 55000, // with bow and quiver
  'soldier-fjell-sword': 55000,
  'soldier-fjell-bow': 55000,
  'soldier-ash-sword': 53500,
  'soldier-ash-bow': 54000,
  'soldier-seidin-sword': 55000,
  'soldier-seidin-bow': 55000,
  'fjell-knitter': 68500,
  'seidin-calligrapher': 68500,
  'ash-stargazer': 68500,
  'fjell-herder': 59500,
  'seidin-teamaster': 62500,
  'lindra-spinner': 59500,
  'seidin-flowerwife': 62500,
  'ash-storyteller': 61000,
  'lindra-priest': 66500,
  'fjell-priest': 59000,
  'seidin-priest': 49500,
  'ash-priest': 61500,
  'fjell-priestess': 62000,
  'seidin-priestess': 62500,
  'ash-priestess': 62000,
  'ash-braider': 64500,
  'ash-shellwife': 62000,
  'fjell-singer': 63500,
  'fjell-steadwife': 70000, // cloak with fur
  'seidin-orchardwife': 65000,
  'seidin-silkwife': 65000,
};

describe('cold people', () => {
  /** Lift of brow and corner of the mouth on her left and her right, in shares of the distance of the eyes from the middle; and the lids. */
  const face = (p, parts) => {
    const g = parts.face, r = g.attributes.position, m = p.parts.face.morphTargetInfluences, [ex, ey] = parts.extra.eyes[0].at, d = abs(ex), lift = (s, x0, x1, y0, y1) => { let sum = 0, n = 0; for (let j = 0; j < r.count; j++) { const x = r.getX(j) * s / d, y = (r.getY(j) - ey) / d; if (x < x0 || x > x1 || y < y0 || y > y1 || r.getZ(j) < 0.05) continue; n++; g.morphAttributes.position.forEach((M, i) => { sum += m[i] * M.getY(j); }); } return sum / n / d; };
    return { brow: lift(1, 0.6, 1.6, 0.75, 1.5) - lift(-1, 0.6, 1.6, 0.75, 1.5), mouth: lift(1, 0.4, 0.95, -2.6, -1.7) - lift(-1, 0.4, 0.95, -2.6, -1.7), lids: m[parts.extra.moves.indexOf('blink')] };
  };
  for (const name of Object.keys(LIMITS)) it(`${name} shows at lids, brow and mouth whom the god is`, () => {
    const parts = partsOf(name), p = createHuman(parts), kid = parts.extra.look.skin === 'girl', at = (a) => { p.setAlignment(a); p.pose(3.9, { look: new Vector3(0, p.height * 0.93, 3) }); return face(p, parts); }, good = at(1), evil = at(0), half = at(0.5);
    expect(evil.lids - good.lids).toBeGreaterThan(kid ? 0.03 : 0.15); expect(evil.brow - good.brow).toBeGreaterThan(0.02); expect(abs(evil.mouth - good.mouth)).toBeGreaterThan(kid ? 0.005 : 0.03);
    expect(half.brow).toBeGreaterThan(good.brow); expect(half.brow).toBeLessThan(evil.brow); p.dispose();
  });
});

describe('realistic people', () => {
  it('the open end of a bare arm stays round in the middle level too, no spike below the sleeve', () => {
    for (const n of readdirSync(new URL('../public/folk/', import.meta.url)).filter((f) => /^human-.*-1\.bin$/.test(f)).map((f) => f.slice(0, -6))) { const far = unpack(file(`${n}-1`)).hands; if (far) expect(openEdges(far), n).toBeGreaterThanOrEqual(LEAST); }
  });
  it('hair and braids: every value reaches the shader, a braid has its own tint', () => {
    const code = (kind, look) => { const s = { uniforms: {}, vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader }; paintedHair({}, 'girl', kind, look).onBeforeCompile(s, null); return s.vertexShader + s.fragmentShader; };
    for (const kind of ['', 'loose', 'plait']) expect(code(kind)).not.toMatch(/\$\{|undefined|NaN/);
    expect(code('plait')).toContain('mix(vec3(.36,.10,.018),'); expect(code('plait', { plaitTint: '.045,.020,.011' })).toContain('mix(vec3(.045,.020,.011),');
  });
  for (const name of Object.keys(LIMITS)) it(`${name} is light, dressed and moves without a broken number`, () => {
    const parts = partsOf(name), p = createHuman(parts), g = p.height / 1.68;
    expect(p.triangles).toBeLessThan(LIMITS[name]);
    // no skin is stored between the neckline and the wrists
    const y = parts.face.attributes.position; let low = 9; for (let i = 0; i < y.count; i++) low = Math.min(low, y.getY(i)); expect(low).toBeGreaterThan(p.joints.armL.at[1] - 0.07 * g);
    for (const a of [1, 0]) { p.setAlignment(a); p.pose(1.3, { look: new Vector3(1, 1.4, 3), ...stand(name, p, a) }); p.object.updateMatrixWorld(true); for (const b of Object.values(p.bones)) expect(b.matrixWorld.elements.every(Number.isFinite)).toBe(true); }
    for (const what of DOINGS) for (let t = 0; t < 4; t += 0.37) { // feet and hands reach their places: nothing is torn
      const o = doing(what, p, t); p.pose(t, o); p.object.updateMatrixWorld(true); for (const b of Object.values(p.bones)) expect(b.matrixWorld.elements.every(Number.isFinite)).toBe(true);
      for (const s of ['L', 'R']) expect(p.bones[`foot${s}`].getWorldPosition(new Vector3()).distanceTo(p.bones[`shin${s}`].getWorldPosition(new Vector3())), what).toBeLessThan(p.joints[`shin${s}`].at[1]);
    }
    p.dispose();
  });
});
