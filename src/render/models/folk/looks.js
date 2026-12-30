// Clothes and colours of the peoples, four variants each. Values are [good, second good, evil, evil glow].

import { PEOPLES } from '../../../sim/data/peoples.js';
import { wet } from '../../kit/material.js';

// Evil: night blue and silver, wet from the moor. Nothing shines by itself but a little candle light; every people keeps a trace of its own colours.
const SILVER = '#8b8f94', CANDLE = '#c98f4a', NIGHT = '#283044';
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** Night blue with a share of the wet natural colour. */
const night = (good, k = 0.4) => { const a = rgb(NIGHT), b = rgb(wet(good)); return `#${a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join('')}`; };
const SKIN = { kambara: [['#6b3928', '#7a4432'], ['#915334', '#975838'], ['#552c24', '#623829'], ['#a56640', '#99583e']], lindra: ['#d9a077', '#b97b52'], fjell: ['#eec3a2', '#dba583'], seidin: ['#e3b48a', '#c98f63'], ash: [['#a86a45', '#96583a'], ['#d9a884', '#c99572'], ['#6b4231', '#7a4d38'], ['#bf8761', '#ad7550']] };
const HAIR = { kambara: ['#21191a', '#362423', '#20171b', '#2a1e19'], lindra: ['#4a2f1e', '#2b1c15', '#7a4d2a', '#1f1613'], fjell: ['#d8a94f', '#a5532a', '#e2b866', '#8a5330'], seidin: ['#1d1a1f', '#2c2224', '#17171d', '#3a2a24'], ash: ['#2a2021', '#8c4526', '#6f6a6c', '#3d2a22'] };
// main cloth, its second dye, trim, under cloth
const CLOTH = {
  kambara: [['#304489', '#283967', '#f7be55', '#f0d7a2'], ['#d58b23', '#ec9f3c', '#283967', '#f7e9ca'], ['#f3d9aa', '#d2aa70', '#a23b28', '#304489'], ['#b74629', '#ca593a', '#f1b33c', '#f6e5bb']],
  lindra: [['#3b78b5', '#5b93c4', '#f0dfb4', '#efe6d2'], ['#f1e6cf', '#e3d3b2', '#2f6ba8', '#3b78b5'], ['#c65f41', '#d88a4e', '#f3e3bd', '#ece0c8'], ['#e0aa3e', '#cf8f35', '#2f6ba8', '#efe6d2']],
  fjell: [['#5f8048', '#7a8f4c', '#d8b25c', '#7b6852'], ['#9c4a37', '#b06a3e', '#e3d2a6', '#5d5347'], ['#49688a', '#5a7f8e', '#dcc48a', '#6b5a49'], ['#b08a4c', '#9a7340', '#6b2f2a', '#5b6248']],
  seidin: [['#cf4a42', '#dd7552', '#f5e4c8', '#f0dcc6'], ['#efdcc6', '#f1c3c4', '#c23d3d', '#7a9a8c'], ['#4f8d80', '#6fa88c', '#f3dfb6', '#ead9c3'], ['#d886a2', '#c4698f', '#5d4a7a', '#f2e2d2']],
  // Volcano: ash wool, lava red and glass the colour of embers
  ash: [['#a08f86', '#b3a194', '#f08a2c', '#5f4e4a'], ['#e3d3bc', '#d3bfa3', '#d9532b', '#8d766a'], ['#7d5a62', '#93696a', '#f5ae3c', '#a8948a'], ['#bd4f34', '#d06c40', '#f7c257', '#5f4e4a']],
};
const IRIS = { kambara: ['#311812', '#57371c', '#36231c', '#623f1b'], lindra: ['#6b4424', '#7a6a2f', '#4c6b3c', '#5a3518'], fjell: ['#4f86ad', '#5f8f78', '#7a94a5', '#3f7199'], seidin: ['#4a2c18', '#3a2216', '#5c3a1c', '#46301f'], ash: ['#4a2a14', '#7a4d1a', '#3a2214', '#5f3c17'] };
const LIP = { kambara: '#804136', lindra: '#b9604f', fjell: '#cf7a6c', seidin: '#c4605a', ash: '#8b4338' };
/** Hoods and hair on the evil side */
const DARK = { kambara: '#281729', lindra: '#2b3140', fjell: '#2d3638', seidin: '#312c3a', ash: '#2a2a2e' };

// Priests wear what the priests of src/render/near/cast.js wear, so that both can stand side by side: even variants are the priest, odd ones the priestess.
// main: skirt, forearm: sleeves, chest: vest or bodice, hood: shoulder cape (Ash: the poncho from afar), wool: the single stole, trim: hem, cuffs and double stole
const INK = '#171d38', PITCH = '#14151c', STEEL = '#5d626e', PEARL = '#a9adb3', PALE = '#c8a598', same = (c, evil) => [c, c, evil];
const ROBE = {
  kambara: [0, 1].map((woman) => ({ skin: woman ? ['#824735', '#784638', '#774335'] : ['#633525', '#673428', '#593328'], hair: woman ? ['#241b1b', '#382622', '#201715'] : ['#91847b', '#ac9889', '#787777'], main: same('#ead8ad', PITCH), forearm: same('#f1debe', PITCH), chest: same('#f6e5bb', STEEL), wool: same('#304489', '#731d2c'), trim: same('#d6a038', PEARL), waist: same('#283967', PITCH) })),
  lindra: [
    { skin: ['#d5906c', '#c98560', '#bd9682'], hair: ['#8d8078', '#a39488', '#7d7674'], main: ['#c4a888', '#b99c7c', STEEL], forearm: ['#cbb8a2', '#c2ad96', STEEL], chest: same('#b89c80', STEEL), hood: ['#e6dcc4', '#d9cdb2', INK], cloak: ['#e0d5bb', '#d3c7ab', INK], lining: same('#f3ead2', '#5f6570'), trim: same('#a97c2c', PEARL), waist: same('#96702c', PITCH) },
    { skin: ['#7d4a30', '#6e402a', '#64483c'], hair: ['#3f342f', '#54473f', '#3a3535'], main: ['#f0dfc2', '#e8d3b0', INK], forearm: ['#f0dfc2', '#e8d3b0', INK], chest: ['#f0dfc2', '#e8d3b0', INK], trim: same('#cf9a3c', PEARL), waist: same('#a8762c', SILVER) },
  ],
  fjell: [0, 1].map((woman) => ({ skin: woman ? ['#dfa285', '#d3957a', PALE] : ['#d58a60', '#ca8058', '#c08c74'], hair: woman ? ['#b98a54', '#a87c4c', '#2b2a2e'] : ['#a04e28', '#8a4526', '#7c3f28'], main: ['#4d382b', '#5a4232', PITCH], forearm: ['#776c42', '#6c6038', INK], chest: same('#8d877a', PITCH), hood: ['#a98564', '#957355', '#111833'], cloak: ['#8d877a', '#7d776b', INK], lining: same('#dcd3c0', '#5f6570'), wool: same('#ecd3b4', PEARL), trim: same('#a67c52', '#1e2858'), waist: same('#6b655a', PITCH) })),
  seidin: [0, 1].map((woman) => ({ skin: woman ? ['#d99470', '#cd8862', PALE] : ['#d58e68', '#c9825c', '#bfa397'], hair: woman ? ['#5a3222', '#6a3c28', '#1c1c21'] : ['#5b4c44', '#3a2c26', '#3a3a40'], main: ['#e6e2da', '#d9d4ca', STEEL], forearm: ['#e6e2da', '#d9d4ca', STEEL], chest: ['#2f4f8c', '#29457c', INK], wool: same('#2f4f8c', INK), trim: same('#a9a69e', '#8a8f98'), waist: same('#b58428', PITCH) })),
  ash: [0, 1].map((woman) => ({ skin: woman ? ['#b0704f', '#a26546', PALE] : ['#ad6c46', '#a0623f', '#bd9484'], hair: ['#2b201c', '#352824', '#17181d'], main: ['#dccba2', '#cdbb90', PITCH], forearm: ['#a8956c', '#9c8960', INK], chest: same('#57474a', INK), hood: ['#b0583a', '#a34f33', INK], under: same('#46727b', '#161c3c'), wool: same('#46727b', PEARL), cloak: ['#b9522a', '#a84722', INK], lining: same('#c8683a', '#5f6570'), trim: same('#b95432', '#7b818b'), waist: same('#4a3128', '#22242c') })),
};

export { PEOPLES };
export const KINDS = ['man', 'woman', 'child', 'elder', 'priest', 'swordsman', 'archer', 'crew', 'sheep', 'butterfly'];
/** A look is a number: type, people and variant together. */
export const lookOf = (type, people, variant) => (Math.max(0, KINDS.indexOf(type)) * PEOPLES.length + Math.max(0, PEOPLES.indexOf(people))) * 4 + variant % 4;
export const LOOKS = KINDS.length * PEOPLES.length * 4;

/** Head and clothes that depend on people and variant. */
export function traits(type, people, v) {
  const scarf = type === 'woman' && v === 3 || type === 'elder' && v % 2 === 1 || type === 'crew' && v % 2 === 1 || type === 'archer' && v % 2 === 0;
  return {
    scarf, bald: !scarf && (type === 'elder' && v === 0 || type === 'crew' && v === 2) || type === 'priest' && people === 'seidin' && v % 2 === 0,
    long: scarf || type !== 'priest' && (type === 'woman' ? v !== 1 : type === 'child' ? v % 2 === 1 : people === 'fjell' && v !== 1 || people === 'ash' && v % 2 === 1),
    beard: type === 'priest' ? v % 2 === 0 : type === 'elder' ? v !== 1 && v !== 3 : ['man', 'crew', 'swordsman'].includes(type) && (people === 'fjell' ? v !== 3 : v === 2 || v === 0 && type !== 'swordsman' && people !== 'seidin'),
    bare: people === 'lindra' && !['swordsman', 'archer'].includes(type) || type === 'child', boots: people === 'fjell' || type === 'swordsman' || type === 'archer',
    sleeves: ['elder', 'priest', 'archer'].includes(type) || people === 'seidin' && type !== 'swordsman',
    // Build, applied in the shader: height, girth, length of a short hem, belly
    height: type === 'sheep' ? [1, 0.92, 1.05, 0.72][v] : type === 'butterfly' ? 1 : type === 'swordsman' || type === 'archer' ? [1, 1.03, 0.98, 1.01][v] : [1, 1.05, 0.95, 1.01][v],
    girth: type === 'swordsman' || type === 'archer' ? [1, 0.96, 1.07, 1.03][v] : [1, 0.9, 1.17, 1.05][v], hem: people === 'seidin' && type !== 'swordsman' && type !== 'archer' && type !== 'crew' ? 1 : [1, 1.2, 0.87, 1.08][v], belly: type === 'child' ? 0.03 : v === 2 && ['man', 'woman', 'elder', 'priest', 'crew'].includes(type) ? 0.05 : 0,
  };
}

/** The single face: { shape: nose, jaw, brow, cheeks (−1 … 1); kind: age, size of the eyes, lashes, people } */
export function features(type, people, v) {
  const p = Math.max(0, PEOPLES.indexOf(people)), child = type === 'child', woman = type === 'woman' || (child || type === 'priest') && v % 2 === 1, n = KINDS.indexOf(type) * 5 + p * 3 + v, vary = (k) => Math.sin(n * 12.9 + k * 4.7) * 0.6;
  return {
    shape: child ? [-0.9 + 0.2 * vary(1), 1.1 + 0.3 * vary(2), -0.8, 2.1 + 0.5 * vary(4)] : [vary(1) + [0.35, 0.1, -0.5, 0.3, 0.1][p] - (woman ? 0.5 : 0), vary(2) * 0.8 + (woman ? -0.6 : 0.35), woman ? -0.6 : 0.4 + vary(3), vary(4) + (woman ? 0.5 : 0.2) + (v === 2 ? 0.8 : 0)],
    kind: [type === 'elder' ? 1 : type === 'priest' ? 0.45 : type === 'crew' ? 0.2 : 0, (child ? 1.36 : woman ? 1.12 : type === 'elder' ? 0.94 : 1) * (1 + 0.05 * vary(5)), woman ? (child ? 0.5 : 1) : 0, p],
  };
}

/** @param {string} people @param {number} variant @param {string} type */
export function paints(people, variant, type) {
  const v = variant % 4, [main, dye, trim, under] = (CLOTH[people] ?? CLOTH.lindra)[v], dark = DARK[people] ?? DARK.lindra, silver = night(trim, 0.75), own = SKIN[people] ?? SKIN.lindra, skin = Array.isArray(own[0]) ? own[v] : own, ash = people === 'ash';
  const t = traits(type, people, v), hair = type === 'elder' ? ['#e9e4da', '#cfc8bd'] : [(HAIR[people] ?? HAIR.lindra)[v], (HAIR[people] ?? HAIR.lindra)[(v + 1) % 4]];
  const all = {
    skin: [skin[0], skin[1], wet(skin[0])],
    face: ['#33221c', '#33221c', '#1d1a1a'],
    hair: [...(t.scarf ? [trim, trim] : hair), dark],
    edge: [...(t.scarf ? [trim, trim] : hair), '#4d5058'],
    beard: [...hair, wet(hair[0])],
    hood: [trim, trim, dark],
    main: [main, dye, night(main)],
    under: [under, under, night(under, 0.3)],
    trim: [trim, trim, silver],
    cloak: people === 'fjell' ? ['#8c7355', '#b9a482', wet('#8c7355')] : [trim, trim, dark],
    lining: [trim, trim, silver],
    shoe: ['#8a5c38', '#6d4629', wet('#8a5c38')],
    leather: ['#7d5231', '#94633a', wet('#7d5231')],
    wood: ['#a97a4a', '#8d6238', wet('#a97a4a')],
    metal: ['#c9c6bd', '#c9c6bd', SILVER],
    gold: ['#e3ab3b', '#e3ab3b', SILVER],
    ice: ['#ffd76a', '#ffd76a', CANDLE, 0.5],
    straw: ['#e3c169', '#d2a94e', wet('#e3c169')],
    glass: ['#2b2430', '#3a2a2e', '#1b1d25'], // obsidian
    tip: ash ? ['#ff8b2e', '#ffb045', '#7a4a2a'] : ['#f6e7c4', '#ffcf4d', SILVER],
    bark: ['#7a5638', '#694a31', wet('#7a5638')],
    ore: ['#a7835f', '#8c93a0', wet('#a7835f')],
    fruit: ['#e2572f', '#8fb340', wet('#e2572f')],
    linen: ['#e6d6b5', '#d3bf98', wet('#e6d6b5')],
    wool: ['#f6efe0', '#e8dcc4', wet('#f6efe0')],
    wing: ['#ffb02e', '#4fb2ea', '#6b6258'],
    eye: ['#f5ead4', '#f5ead4', '#8a7f68', 0.1],
    spot: ['#fff6df', '#fff6df', '#a89c86'],
    dark: ['#3a2b25', '#4a3a30', '#22242b'],
    iris: [(IRIS[people] ?? IRIS.lindra)[v], (IRIS[people] ?? IRIS.lindra)[(v + 1) % 4], '#7f8f98'],
    lip: [LIP[people] ?? LIP.lindra, LIP[people] ?? LIP.lindra, wet(LIP[people] ?? LIP.lindra)],
    thread: ash ? ['#3a2224', '#3a2224', '#1f232c'] : [main, dye, '#2c313c'],
  };
  // Names that stand for another paint, so that figures can share a shape
  Object.assign(all, { neck: type === 'woman' && v % 2 ? all.skin : all.main, forearm: t.sleeves ? all.main : all.skin, leg: t.bare ? all.skin : all.under, shin: t.boots ? all.shoe : t.bare ? all.skin : all.under, waist: people === 'seidin' ? all.trim : ash ? ['#8a807e', '#9c918d', wet('#8a807e')] : all.leather, chest: type === 'swordsman' ? (people === 'fjell' || people === 'ash' ? all.leather : all.metal) : all.main });
  if (people === 'kambara') {
    all.waist = same('#334384', '#721529');
    if (type === 'swordsman' || type === 'archer') Object.assign(all, { chest: same('#79432f', '#291e20'), metal: same('#b88848', STEEL), main: same('#293665', '#7b1c2a'), trim: same('#e6ad4d', PEARL), hood: same('#304489', '#171924') });
  }
  if (type === 'priest') {
    const robe = (ROBE[people] ?? ROBE.lindra)[v % 2];
    Object.assign(all, { wool: robe.trim }, robe, { shoe: ['#5e4030', '#4c3428', '#1b1b20'], edge: robe.hair, beard: robe.hair, neck: robe.chest, leg: ['#4c3428', '#42301f', '#1b1b20'], shin: ['#5e4030', '#4c3428', '#1b1b20'], thread: same(robe.trim[0], robe.trim[2]) });
  }
  if (type === 'sheep') Object.assign(all, { wool: [['#f6efe0', '#e8dcc4', '#6d675b'], ['#efe3cc', '#d9c4a2', '#655d4e'], ['#6b5443', '#4f3d32', '#352c25'], ['#f3ead9', '#cbb294', '#696151']][v], face: v === 2 ? ['#d8c6ab', '#c4ae90', '#71675a'] : ['#4a3930', '#5d4a3d', '#2a2422'] });
  if (type === 'butterfly') Object.assign(all, { wing: [...[['#ff9a2e', '#ffc23a'], ['#4fa8ee', '#7cc6ff'], ['#ff6f91', '#ffa3b5'], ['#fff1c9', '#ffe07a']][v], '#6f6759'], edge: ['#4b2f2a', '#5d3b33', '#2b2622'] });
  return all;
}
/** Number of each paint in the texture of looks. */
export const PAINT = Object.fromEntries(Object.keys(paints('lindra', 0, 'man')).map((k, i) => [k, i]));
