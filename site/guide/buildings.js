// Chapter 5 of the handbook: every building. The words stand in text/buildings.js, the numbers come from the rules of the game, the order from GROUPS below.

import { impressBy, BUILD, BUILDINGS as B, buildTicks, CENTRE_INFLUENCE, crewOf, HOME_AURA, SAME_MIN, TRADE_AURA } from '../../src/sim/data/buildings.js';
import { HERD } from '../../src/sim/data/animals.js';
import { ARMS, ARMY, SECURITY, WALLTOP } from '../../src/sim/data/army.js';
import { CREATURE } from '../../src/sim/data/creature.js';
import { IMPRESS } from '../../src/sim/data/impress.js';
import { WALL } from '../../src/sim/data/influence.js';
import { JOBS, PEOPLE, PERKS, ZEAL } from '../../src/sim/data/people.js';
import { WORK } from '../../src/sim/data/resources.js';
import { CHARGE } from '../../src/sim/data/wonders.js';
import { DAY, M } from '../../src/sim/fixed.js';
import { shot } from '../pictures.js';
import { aside, beside, chapter, cut, facts, game, glance, h2, h3, mistake, num, pair, photo, pull, sides, slug, soft, spoken, steps, strip, table, time, tip } from './parts.js';
import { de, en } from './text/buildings.js';

/** Sections of the chapter. big: both pictures side by side over the whole width; half: one picture cut down the middle, the words beside it, sides taking turns; cards: small ones next to each other */
export const GROUPS = [
  { id: 'homes', big: ['villa'], half: ['house', 'hut', 'cottage'], end: ['manor', 'highrise'], cards: [] },
  { id: 'supply', big: ['field'], half: ['centre', 'storehouse'], cards: ['granary', 'sawmill', 'smelter'] },
  { id: 'faith', big: ['temple'], half: ['altar', 'pen'], cards: [] },
  { id: 'comfort', big: ['amphitheatre'], half: ['well', 'baths', 'nameWell'], end: ['tavern'], cards: ['potteryMarket', 'plantMarket', 'statueMarket'] },
  { id: 'ages', big: [], half: ['nursery', 'university'], cards: ['retirement', 'graveyard'] },
  { id: 'beauty', big: [], half: ['meadow'], cards: ['lamp', 'column', 'fertility'] },
  { id: 'dread', big: [], half: ['cave'], cards: ['pillory', 'prison'] },
  { id: 'war', big: ['gate'], half: ['wall', 'strongWall'], cards: ['armoury', 'archery', 'siegeworks'] },
  { id: 'wonders', big: ['worldtree'], half: [], cards: ['siren', 'earthquake', 'hailstorm'] },
];
/** Types of a section in the order of the page */
export const typesOf = (g) => [...g.big, ...g.half, ...(g.end ?? []), ...g.cards];

/** Impressiveness of the n-th equal building (from 1), as src/sim/systems/impress.js counts it */
export function nth(type, n) { let f = 1000; for (let i = 1; i < n; i++) f = Math.max(SAME_MIN, Math.trunc((f * B[type].same) / 1000)); return Math.trunc((B[type].impress * f) / 1000); }

const degrees = (permille) => Math.round((Math.atan(permille / 1000) * 180) / Math.PI);
/** What the words need to know, ready to be read: metres, minutes, percent, thousands in the way of the language */
function numbers(c) {
  const n = (x, d) => num(c, x, d), I = IMPRESS, one = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? n(v) : v]));
  return {
    n, B, one, nth: (type, i) => n(nth(type, i)), pct: (permille) => n(permille / 10), m: (mm) => n(mm / M), minutes: (ticks) => n(ticks / 600, 1), r: (type) => n(B[type].r / M), time: (type) => spoken(c, buildTicks(type)), crew: (type) => n(crewOf(type)),
    price: (type) => n(B[type].wood + B[type].ore), perBed: (type, more = 0) => n(Math.round((B[type].wood + B[type].ore) / (B[type].beds + more))), aura: HOME_AURA, trade: TRADE_AURA, perks: PERKS, same: (type) => n(B[type].same / 10), least: n(SAME_MIN / 10),
    place: n(I.place.max), road: I.road, tree: I.tree, homeless: Math.abs(I.homeless), bed: I.perPlace, best: n(B.villa.impress + I.place.max + I.road + 2 * I.tree + B.villa.beds * I.perPlace), share: (g) => I.place.share[g] / 10,
    slope: degrees(BUILD.maxSlope), refund: BUILD.refund / 10, repair: BUILD.repairCost / 10, waste: BUILD.pourWaste / 10, field: BUILD.fieldSize, meadow: { least: n(BUILD.meadowSize.w[0] / M), most: n(BUILD.meadowSize.w[1] / M), impress: n(impressBy('meadow', BUILD.meadowSize.w[1], BUILD.meadowSize.d[1])), herds: n(Math.sqrt(HERD.meadow.area)) }, wallSlope: degrees(WALL.maxSlope), wall: WALL, border: (people) => n(CENTRE_INFLUENCE.base + Math.floor(CENTRE_INFLUENCE.root * Math.sqrt(people))),
    farmer: JOBS.farmer.perDay, feeds: n(JOBS.farmer.perDay / PEOPLE.foodPerDay), free: PEOPLE.freeWork / 10, boost: WORK.boost / 10, refiner: WORK.refiner / 10, boostAll: n((WORK.boost + WORK.refiner * B.granary.workers) / 10), zeal: (type, kind = 'trade') => ({ r: n(ZEAL.of[type].r / M), most: Math.abs(ZEAL.of[type][kind][0]) / 10 }), /** Neighbours of fields and workshops: name, reach, what they do to each right beside their wall */
    zealRows: Object.entries(ZEAL.of).map(([k, z]) => [game(c, `building.${k}`), `${n(z.r / M)} m`, ...['field', 'trade'].map((x) => { const [v] = z[x] ?? z.all ?? [0]; return { v, s: v ? `${v > 0 ? '+' : '−'}${Math.abs(v) / 10} %` : '–' }; })]), zealMost: ZEAL.most / 10, zealLeast: Math.abs(ZEAL.least) / 10, near: WORK.homeNear, homeBoost: (WORK.homeBoost - 1000) / 10,
    mana: { cap: n(WORK.manaCap), town: WORK.townFrom, city: WORK.cityFrom, temples: WORK.temples, more: WORK.templeCap / 10, flow: WORK.templeFlow / 10, mood: WORK.manaMood }, pen: { grow: n((CREATURE.growPerDay + CREATURE.growPen) / CREATURE.growPerDay, 1), heal: n(CREATURE.penHeal / CREATURE.sleepHeal, 1) },
    births: { nursery: PEOPLE.births.nursery / 10, fertility: PEOPLE.births.fertility / 10, both: (PEOPLE.births.nursery + PEOPLE.births.fertility) / 10 }, old: PEOPLE.oldAt / 1200, corpse: n(PEOPLE.corpseTicks / 600), buried: n(PEOPLE.buriedAfter / 10), surround: PEOPLE.surround, riot: PEOPLE.riotBelow, joy: PEOPLE.joyAbove, joyWork: PEOPLE.joyWork / 10,
    arms: ARMS, army: ARMY, safe: SECURITY, top: WALLTOP, load: n(CHARGE.need / (B.worldtree.prayers * CHARGE.flow * 60), 0), loadStep: CHARGE.pillory / 10, loadMost: CHARGE.most / 10, day: DAY / 600,
  };
}

const id = (c, type) => slug(game(c, `building.${type}`));
/** What a building costs and gives; empty where there is nothing to say */
function price(c, w, type) {
  const b = B[type], n = (x) => num(c, x), stuff = [[game(c, 'res.wood'), b.wood], [game(c, 'res.ore'), b.ore]].filter(([, x]) => x).map(([k, x]) => [k, n(x)]);
  return facts([
    ...(stuff.length ? stuff : type === 'centre' ? [] : [[w.f.cost, w.f.nothing]]), [game(c, 'ui.tribute'), type === 'centre' ? '' : b.tribute ? n(b.tribute) : w.f.free],
    [w.f.beds, b.beds ? n(b.beds) + (b.storeys ? ` ${w.f.storey}` : '') : ''], [w.f.places, b.prayers || (b.need && b.places) ? n(b.prayers ?? b.places) : ''], [game(c, 'town.impress') === 'Impress' ? w.f.impress : game(c, 'town.impress'), b.impress ? n(b.impress) : ''], [w.f.influence, b.influence ? `${n(b.influence)} m` : ''],
  ]);
}
/** So slender that a cut down the middle would leave nothing of them: both halves show the whole thing */
const SLIM = ['lamp', 'column', 'pillory', 'fertility', 'well', 'nameWell', 'highrise', 'siren', 'earthquake', 'hailstorm'];
/** @param {'big'|'half'|'card'} form @param {boolean} [flip] picture on the right */
function thing(c, w, type, form, flip) {
  const name = game(c, `building.${type}`), [verdict, text] = w.b[type], words = `<p class="verdict-line">${verdict}</p>${text.split('\n').map((p) => `<p>${p}</p>`).join('')}`, head = h3(soft(c, `building.${type}`), id(c, type)), cost = price(c, w, type);
  if (form === 'big') return `<section class="thing big wide">${pair(c, shot(type), name)}<div class="both-of"><div>${head}${cost}</div><div>${words}</div></div></section>`;
  return `<section class="thing ${form}${form === 'half' ? ' wide' : ''}${flip ? ' flip' : ''}">${cut(c, shot(type), name, { twice: SLIM.includes(type), ...(form === 'half' ? { sizes: '(max-width: 760px) 100vw, 500px' } : {}) })}<div>${head}${cost}${words}</div></section>`;
}
function group(c, w, g) {
  const t = w.g[g.id], halves = [...g.half, ...(g.end ?? [])], some = (list, form) => list.map((x) => thing(c, w, x, form, form === 'half' && halves.indexOf(x) % 2 === 1)).join(''), pairs = (list) => (list.length ? `<div class="halves wide">${some(list, 'half')}</div>` : ''); // side by side in very wide windows
  return `${h2(t.h, t.lead)}${(t.text ?? []).map((p) => `<p>${p}</p>`).join('')}${some(g.big, 'big')}${pairs(g.half)}${t.between ?? ''}${pairs(g.end ?? [])}${g.cards.length ? `<div class="things wide">${some(g.cards, 'card')}</div>` : ''}${t.after ?? ''}`;
}
/** All of them in one table, in the order of the chapter */
function all(c, w) {
  const v = (x, s = num(c, x)) => ({ v: x, s: x ? s : '<span class="nil">0</span>' });
  const head = [w.t.name, ...[game(c, 'res.wood'), game(c, 'res.ore'), game(c, 'ui.tribute'), w.f.impress, w.f.influenceM, w.t.size, w.t.time].map((h) => ({ h, num: true }))];
  const rows = GROUPS.flatMap(typesOf).filter((t) => t !== 'centre').map((t) => { const b = B[t]; return [`<a href="#${id(c, t)}">${game(c, `building.${t}`)}</a>`, v(b.wood), v(b.ore), v(b.tribute), v(b.impress), v(b.influence), { v: b.w * b.d, s: t === 'field' ? w.t.any : `${b.w / M} × ${b.d / M}` }, { v: buildTicks(t), s: time(buildTicks(t)) }]; });
  return table(c, w.t.title, head, rows, { sort: true, find: w.t.find, long: true });
}

const count = Object.keys(B).length;
export default {
  text: { de: de.page(count), en: en.page(count) },
  body(c) {
    const f = numbers(c), w = (c.lang === 'de' ? de : en).words(f, { table: (name, head, rows) => table(c, name, head, rows), tip: (s) => tip(c, s), mistake: (s) => mistake(c, s), aside, beside, pull, steps, strip: (list, s) => strip(c, list, s), scene: (name, alt, s) => photo(c, name, alt, s, { cls: 'wide', sizes: '(max-width: 960px) 100vw, 1000px' }), game: (k) => game(c, k), to: (type) => `<a href="#${id(c, type)}">${game(c, `building.${type}`)}</a>`, name: c.name });
    const free = Object.entries(B).filter(([t, b]) => !b.tribute && t !== 'centre').length;
    return chapter(c, `${glance(c, [[num(c, count), w.glance.all], [num(c, free), w.glance.free], [num(c, B.temple.impress), w.glance.temple], [`${B.villa.wood}`, w.glance.villa]])}
${w.worth}
${w.build}
${GROUPS.map((g) => group(c, w, g)).join('\n')}
${h2(w.first.h, w.first.lead)}${sides(c, { ...w.first.good, pic: 'heft-villa-good', alt: game(c, 'building.villa') }, { ...w.first.evil, pic: 'heft-pillory-evil', alt: game(c, 'building.pillory') })}
${h2(w.t.title, `<span class="no-print">${w.t.lead}</span>`)}${all(c, w)}<p class="small-print">${w.t.note}</p>`, { top: 'heft-town', alt: w.top.alt, caption: w.top.caption, jump: [slug(w.t.title), w.t.jump] });
  },
};
/** One line about every building, for the index */
export const verdicts = (c) => { const none = () => '', w = (c.lang === 'de' ? de : en).words(numbers(c), { table: none, tip: none, mistake: none, aside: none, beside: none, pull: none, steps: none, strip: none, scene: none, game: none, to: none, name: c.name }); return Object.fromEntries(Object.entries(w.b).map(([k, [line]]) => [k, line])); };
