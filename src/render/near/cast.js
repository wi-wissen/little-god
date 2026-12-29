// Who is who: every citizen has a person of this table for a whole life. A new person is one line in CAST.
//
// A line: name of public/folk/human-<name>.bin (or of a VARIANT) → [people, sex 0 man 1 woman, stage, hair, skin, more]
//   stage: child, adult, elder · hair, skin: average colours, they decide who resembles whom
//   more: as: 'priest' | 'swordsman' | 'archer' … (only for them) · story, age: a figure of the story at that age
//         wool: average colour of the main cloth (measured), then citizens wear it as light as the clothes of their people are, else only in other hues
//         arms: 1 the file brings sword, shield, bow and quiver; else loads.js gives a plain sword or bow
//         later: 1 not delivered yet. DELIVERY = delete `later: 1` in the line.

import { KAMBARI } from '../models/folk/scene/kambari.js';
import { headOf } from './faces.js';
import { FIXED, SEEN } from './speakers.js';
import { PAINT, paints } from '../models/folk/looks.js';

/** @type {Record<string, any[]>} */
export const CAST = {
  landlady: ['lindra', 1, 'adult', '#8a4522', '#d8987b', { wool: '#4d3830' }],
  girl: ['lindra', 1, 'child', '#b8622a', '#dd9c7e', { wool: '#a8651f' }],
  boy: ['lindra', 0, 'child', '#7d5638', '#dd9c7e', { wool: '#51616d' }],
  weaver: ['lindra', 1, 'adult', '#2b1d18', '#d99f78', { wool: '#5e605c' }],
  fisher: ['lindra', 1, 'adult', '#c98f45', '#d08a5f', { wool: '#6b6667' }],
  priestess: ['lindra', 1, 'adult', '#2e2422', '#7d4a30', { as: 'priest' }],
  porter: ['lindra', 0, 'adult', '#40281a', '#c9835a', { wool: '#624130' }],
  baker: ['lindra', 0, 'adult', '#74391d', '#dda07c', { wool: '#5f4031' }],
  smith: ['lindra', 0, 'adult', '#3a2c26', '#bb7449', { wool: '#47342c' }],
  elder: ['lindra', 0, 'elder', '#d9d3c8', '#cf9470', { wool: '#64544f' }],
  'lindra-priest': ['lindra', 0, 'adult', '#7d6450', '#d5906c', { as: 'priest' }],
  'lindra-spinner': ['lindra', 1, 'elder', '#b5a08a', '#d7987a', { wool: '#37252a' }],
  'fjell-boy': ['fjell', 0, 'child', '#8c5c39', '#e4a78a', { wool: '#58603f' }],
  'fjell-girl': ['fjell', 1, 'child', '#b07038', '#e4a78a', { wool: '#4c493a' }],
  'seidin-boy': ['seidin', 0, 'child', '#372722', '#dca684', { wool: '#d2b19f' }],
  'seidin-girl': ['seidin', 1, 'child', '#43302a', '#e0a988', { wool: '#d2b5a4' }],
  'ash-boy': ['ash', 0, 'child', '#432a21', '#a9663f', { wool: '#84603f' }],
  'ash-girl': ['ash', 1, 'child', '#53332a', '#a9663f', { wool: '#7e5c42' }],
  // the second child of every people, with a head of its own
  'girl-2': ['lindra', 1, 'child', '#9e5832', '#dd9c7e', { wool: '#8b372b' }],
  'boy-2': ['lindra', 0, 'child', '#874e30', '#dd9c7e', { wool: '#8f3f2c' }],
  'fjell-girl-2': ['fjell', 1, 'child', '#a37a58', '#e2a184', { wool: '#5e544a' }],
  'fjell-boy-2': ['fjell', 0, 'child', '#a47858', '#e2a184', { wool: '#645a4e' }],
  'seidin-girl-2': ['seidin', 1, 'child', '#3f2e28', '#dca684', { wool: '#633446' }],
  'seidin-boy-2': ['seidin', 0, 'child', '#3f2f28', '#dca684', { wool: '#929878' }],
  'ash-girl-2': ['ash', 1, 'child', '#412e26', '#a9663f', { wool: '#84332c' }],
  'ash-boy-2': ['ash', 0, 'child', '#443027', '#a9663f', { wool: '#b07a38' }],
  'fjell-singer': ['fjell', 1, 'adult', '#ac6b3e', '#d69876', { wool: '#544c43' }],
  'fjell-shepherdess': ['fjell', 1, 'adult', '#3d261b', '#dda184', { wool: '#5e4c40' }],
  'fjell-steadwife': ['fjell', 1, 'adult', '#875e41', '#c78c69', { wool: '#594a39' }],
  'fjell-carpenter': ['fjell', 0, 'adult', '#52301d', '#d08d68', { wool: '#59473b' }],
  'fjell-knitter': ['fjell', 1, 'elder', '#b5aea8', '#d79a7c', { wool: '#584538' }],
  'fjell-herder': ['fjell', 0, 'elder', '#a39584', '#d08e66', { wool: '#584538' }],
  'fjell-priest': ['fjell', 0, 'adult', '#8a4526', '#d58a60', { as: 'priest' }],
  'fjell-priestess': ['fjell', 1, 'adult', '#a87c4c', '#dfa285', { as: 'priest' }],
  'seidin-gardener': ['seidin', 1, 'adult', '#2a1c18', '#e0a988', { wool: '#c39989' }],
  'seidin-orchardwife': ['seidin', 1, 'adult', '#49372e', '#d09069', { wool: '#586156' }],
  'seidin-silkwife': ['seidin', 1, 'adult', '#5e4d44', '#cf8c63', { wool: '#4e363a' }],
  'seidin-calligrapher': ['seidin', 0, 'adult', '#2b201c', '#dba27c', { wool: '#bc9282' }],
  'seidin-teamaster': ['seidin', 0, 'elder', '#dcd6d0', '#d5926a', { wool: '#bc9281' }],
  'seidin-flowerwife': ['seidin', 1, 'elder', '#6f6660', '#d99b7e', { wool: '#bb9281' }],
  'seidin-priest': ['seidin', 0, 'adult', '#3a2c26', '#d58e68', { as: 'priest' }],
  'seidin-priestess': ['seidin', 1, 'adult', '#5a3222', '#d99470', { as: 'priest' }],
  'ash-potter': ['ash', 1, 'adult', '#241a18', '#a8643f', { wool: '#82503b' }],
  'ash-braider': ['ash', 1, 'adult', '#4b3a31', '#9c6442', { wool: '#4b271e' }],
  'ash-shellwife': ['ash', 1, 'adult', '#524138', '#b4744e', { wool: '#734321' }],
  'ash-quarryman': ['ash', 0, 'adult', '#2a1e1a', '#a4623e', { wool: '#654b3f' }],
  'ash-stargazer': ['ash', 0, 'elder', '#cbc6c0', '#a9683f', { wool: '#5d4943' }],
  'ash-storyteller': ['ash', 1, 'elder', '#5d5048', '#d6997b', { wool: '#5e4942' }],
  'ash-priest': ['ash', 0, 'adult', '#2b201c', '#ad6c46', { as: 'priest' }],
  'ash-priestess': ['ash', 1, 'adult', '#2e2624', '#b0704f', { as: 'priest' }],
  'mira-9': ['lindra', 1, 'child', '#4f2c1c', '#cf8c68', { story: 'mira', age: 9 }],
  'mira-11': ['lindra', 1, 'child', '#4f2c1c', '#cf8c68', { story: 'mira', age: 11 }],
  'mira-13': ['lindra', 1, 'child', '#4f2c1c', '#cf8c68', { story: 'mira', age: 13 }],
  'mira-15': ['lindra', 1, 'adult', '#4f2c1c', '#cf8c68', { story: 'mira', age: 15 }],
  'mira-18': ['lindra', 1, 'adult', '#4f2c1c', '#cf8c68', { story: 'mira', age: 18 }],
  'mira-21': ['lindra', 1, 'adult', '#4f2c1c', '#cf8c68', { story: 'mira', age: 21 }],
  'mira-24': ['lindra', 1, 'adult', '#4f2c1c', '#cf8c68', { story: 'mira', age: 24 }],
  'mira-27': ['lindra', 1, 'adult', '#4f2c1c', '#cf8c68', { story: 'mira', age: 27 }],
  oda: ['lindra', 1, 'elder', '#aaa39c', '#d0906a', { story: 'oda' }],
  bero: ['lindra', 0, 'adult', '#3f281c', '#c58358', { story: 'bero' }],
  'soldier-lindra-sword': ['lindra', 0, 'adult', '#40281a', '#c9835a', { as: 'swordsman', arms: 1 }],
  'soldier-lindra-bow': ['lindra', 1, 'adult', '#33201a', '#d0926c', { as: 'archer', arms: 1 }],
  'soldier-fjell-sword': ['fjell', 0, 'adult', '#a49a8e', '#d08d68', { as: 'swordsman', arms: 1 }],
  'soldier-fjell-bow': ['fjell', 1, 'adult', '#a4502a', '#dda184', { as: 'archer', arms: 1 }],
  'soldier-seidin-sword': ['seidin', 0, 'adult', '#2b201c', '#dba27c', { as: 'swordsman', arms: 1 }],
  'soldier-seidin-bow': ['seidin', 1, 'adult', '#2a1c18', '#e0a988', { as: 'archer', arms: 1 }],
  'soldier-ash-sword': ['ash', 0, 'adult', '#2a1e1a', '#a4623e', { as: 'swordsman', arms: 1 }],
  'soldier-ash-bow': ['ash', 1, 'adult', '#5a4a44', '#a8643f', { as: 'archer', arms: 1 }],
  ...Object.fromEntries(Object.entries(KAMBARI).map(([name, [, sex, stage, , skin, hair, wool, , as]]) =>
    [name, ['kambara', sex, stage, hair, skin, as ? { as, arms: +(as === 'archer' || as === 'swordsman') } : { wool }]])),
};

/** Sets of the face: small shares of the movements that stay on for ever. The first is the face as it was drawn. */
export const FACES = [{}, { smile: 0.12, up: 0.06 }, { frown: 0.16 }, { up: 0.14, smile: -0.08 }, { sly: 0.12, smile: 0.05 }];
/** How much a person may be scaled before the head looks wrong; children grow */
const STRETCH = { child: [0.8, 1.17], adult: [0.92, 1.08], elder: [0.92, 1.08] };
/** Natural height in metres, only for the choice of the scale */
const TALL = { child: 1.2, adult: 1.68, elder: 1.62 };
/** Years in which a person of a stage looks right */
const YEARS = { child: [4, 15], adult: [15.5, 81], elder: [78, 200] };
const STAGE = { child: 'child', elder: 'elder' }, SOLDIERS = new Set(['swordsman', 'archer', 'crew']);

/** Is there a person for this age? Neither toddlers nor half-grown ones. */
export const fits = (type, years) => { const [a, b] = YEARS[STAGE[type] ?? 'adult']; return years >= a && years <= b; };

const share = (n) => { let x = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); x = Math.imul(x ^ (x >>> 12), 0x297a2d39); return ((x ^ (x >>> 15)) >>> 0) / 4294967296; };
const rgb = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const apart = (a, b) => { const p = rgb(a), q = rgb(b); return Math.hypot(...p.map((x, i) => x ** 0.45 - q[i] ** 0.45)); };
/** Colour of a paint in the crowd: the shader mixes the two natural dyes by the seed (folk/shader.js) */
function dye(all, name, seed) { const x = Math.sin(seed * 91.7 + PAINT[name] * 1.7) * 437.5, k = x - Math.floor(x), a = rgb(all[name][0]), b = rgb(all[name][1]); return a.map((v, i) => v + (b[i] - v) * k); }
const hexOf = (c) => `#${c.map((x) => Math.round(255 * Math.min(1, x) ** (1 / 2.2)).toString(16).padStart(2, '0')).join('')}`;
/** Brightness as in the shader of the near people */
export const lumOf = (c) => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15;
/** Sets of cloth and hair of the people that the citizens of one person wear in turn, so that twins do not look alike when they meet. */
export const SLOTS = 32;
/** Eight cloths of every people, the first four are the main ones of the crowd (folk/looks.js), the others those of its simple figures (views/people.js) */
const WEAR = {
  kambara: ['#304489', '#d58b23', '#f3d9aa', '#b74629', '#447778', '#70415d', '#c76a34', '#434c93'],
  lindra: ['#3b78b5', '#f1e6cf', '#c65f41', '#e0aa3e', '#6d8f5a', '#a8455a', '#7fa3a8', '#d88a4e'],
  fjell: ['#5f8048', '#9c4a37', '#49688a', '#b08a4c', '#d9cdb4', '#4d6f78', '#8a6a48', '#7a8f9e'],
  seidin: ['#cf4a42', '#efdcc6', '#4f8d80', '#d886a2', '#d9a441', '#5c4a78', '#8fae8a', '#f0c9b0'],
  ash: ['#a08f86', '#e3d3bc', '#7d5a62', '#bd4f34', '#d08a35', '#3f6b62', '#e0c070', '#8a4f6a'],
};
/** The set that is worn least by those of the same person: in the whole land, for they walk about, and most of all near by. @param {{ x: number, z: number, slot: number }[]} others @param {number} x metres @param {number} z */
export function freeSlot(others, x, z) {
  let best = 0, least = Infinity; const near = others.map((o) => [slotOf(o.slot), 0.02 + 1 / (2 + Math.hypot(o.x - x, o.z - z)) ** 2]);
  for (let n = 0; n < SLOTS; n++) { const s = slotOf(n); let sum = 0; for (const [o, w] of near) sum += (o.cloth === s.cloth ? 3 * w : 0) + (o.hair === s.hair ? w : 0) + (o.cloth === s.cloth && o.hair === s.hair ? 1 : 0); if (sum < least - 1e-9) { least = sum; best = n; } }
  return best;
}
const slotOf = (n) => ({ cloth: n % 8, hair: (n + Math.floor(n / 8)) % 4 });
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

const rows = (cast) => Object.entries(cast).filter(([, r]) => !r[5]?.later).map(([name, [people, sex, stage, hair, skin, more = {}]]) => ({ name, people, sex, stage, hair, skin, ...more }));
let ready = null;

/**
 * The person of a citizen, or null: then the citizen stays in the crowd. Depends on nothing but its arguments.
 * type: from guise() (man, woman, child, elder, priest, swordsman …), variant and seed: of the crowd, height: metres in the crowd
 * @param {{ id: number, people: string, sex: number, years: number, type: string, variant?: number, seed?: number, named?: string, height?: number, slot?: number }} c slot: set of colours, 0 … SLOTS − 1 (freeSlot); without it the colours follow the number alone
 * @returns {{ person: string, stage: string, set: number, face: Record<string, number>, height: number, tint: { hair: number[], skin: number[], wool: number[] | null, light: number }, slot: number, night: number, soldier: boolean, arms: boolean } | null}
 */
export function who(c, cast = CAST) {
  const all = cast === CAST ? ready ??= rows(cast) : rows(cast), stage = STAGE[c.type] ?? 'adult', { id, people, sex, type, named } = c;
  if (named) {
    const own = all.find((r) => r.name === (Object.hasOwn(FIXED, named) ? FIXED[named] : Object.hasOwn(SEEN, named) ? SEEN[named] : '')) ?? all.filter((r) => r.story === named && Math.abs((r.age ?? c.years) - c.years) <= 3).sort((a, b) => Math.abs((a.age ?? 0) - c.years) - Math.abs((b.age ?? 0) - c.years))[0];
    return own ? { person: own.name, stage: own.stage, set: 0, face: FACES[0], height: heightOf(own.stage, c.height), tint: { hair: [1, 1, 1], skin: [1, 1, 1], wool: null, light: 1 }, slot: -1, night: -1, soldier: false, arms: !!own.arms } : null;
  }
  if (!fits(c.type, c.years)) return null;
  const soldier = SOLDIERS.has(type);
  let from = all.filter((r) => !r.story && (soldier || r.sex === sex) && r.stage === stage);
  // Armour belongs to a people. Robes do too, but where the own people has no priest one of another people is better than none. Men and women are called to every arm; the crowd has one figure for an arm too
  if (soldier) from = from.filter((r) => r.as === type && r.people === people);
  else { const robed = type === 'priest' ? from.filter((r) => r.as === 'priest') : []; from = robed.length ? robed : from.filter((r) => !r.as); }
  const own = from.filter((r) => r.people === people);
  if (!from.length) return null;
  // The colours follow the number and the people alone: a child has those of the adult it becomes
  const v = c.variant ?? 0, seed = c.seed ?? 0, all4 = paints(people, v, type), grown = stage === 'elder' ? all4 : paints(people, v, 'man'), hair = dye(grown, 'hair', seed), skin = dye(grown, 'skin', seed), like = (r) => apart(r.skin, hexOf(skin)) + 0.6 * apart(r.hair, hexOf(hair));
  let list = own.length ? own : from;
  if (c.avoid) { list = list.filter((r) => !c.avoid.has(headOf(r.name))); if (!list.length) return null; }
  // Strangers and children: the two most similar; else anybody of the people
  if (!own.length || stage === 'child') list = [...list].sort((a, b) => like(a) - like(b)).slice(0, 2);
  // By turns: people who came together, live and work together are different ones as far as the people has enough
  const r = list[list.length > 2 ? id % list.length : Math.floor(share(id * 5 + 3) * list.length)], set = Math.floor(share(id * 7 + 1) * FACES.length);
  const ratio = (to, hex, lo, hi) => { const b = rgb(hex); return to.map((x, i) => clamp(x / Math.max(0.01, b[i]), lo, hi)); };
  // Grey hair takes only the brightness: a trace of blue in the dye turns it violet
  const locks = ratio(hair, r.hair, 0.45, 1.5), grey = lumOf(hair) / lumOf(rgb(r.hair)), plain = stage === 'elder' ? [1, 1, 1].map(() => clamp(grey, 0.75, 1.2)) : locks;
  const own4 = c.slot === undefined ? null : slotOf(c.slot), wool = soldier || type === 'priest' ? null : own4 ? rgb((WEAR[people] ?? WEAR.lindra)[own4.cloth]) : dye(all4, 'main', seed);
  // Half way to the other hair, else the painted locks lose their light and dark
  let shade = null; if (own4) { const other = stage === 'elder' ? null : dye(paints(people, own4.hair, 'man'), 'hair', seed); shade = other ? ratio(other, r.hair, 0.01, 60).map((x) => clamp(x ** 0.45, 0.4, 3.6)) : [1, 1, 1].map(() => [1, 0.78, 1.16, 0.9][own4.hair]); }
  return { person: r.name, stage, set, face: FACES[set], height: heightOf(stage, c.height), tint: { hair: shade ?? plain, skin: ratio(skin, r.skin, 0.72, 1.12), wool, light: wool && r.wool ? clamp((lumOf(wool) / lumOf(rgb(r.wool))) ** 0.85, 0.5, 4.5) : 1 }, slot: c.slot ?? -1, night: soldier || type === 'priest' ? -1 : c.slot ?? -1, soldier, arms: !!r.arms };
}
/** Height in metres, kept inside what the person bears. */
export function heightOf(stage, height) { const [lo, hi] = STRETCH[stage]; return TALL[stage] * clamp((height ?? TALL[stage]) / TALL[stage], lo, hi); }
