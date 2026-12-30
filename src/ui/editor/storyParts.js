// What the blocks of a story know: the parts of every kind of block, conditions and deeds to pick from, and the choices for each kind of
// argument, taken from the world that is open. Names of all this: i18n story.*.

import { DEEDS, QUESTIONS } from '../../sim/scripting/ask.js';
import { specOf } from '../../sim/scripting/args.js';
import { ARMS } from '../../sim/data/army.js';
import { BUILDINGS } from '../../sim/data/buildings.js';
import { JOBS } from '../../sim/data/people.js';
import { PRICES } from '../../sim/data/tribute.js';
import { WEATHER } from '../../sim/data/weather.js';
import { rivalsIn } from '../../sim/editor/script.js';
import { argOf, block, parse } from '../../sim/editor/story.js';
import { RELICS } from '../../sim/editor/world.js';
import { has, t } from '../../i18n/index.js';
import { itemName } from '../shop.js';
import { nameOf, rowName } from './worlds.js';

// ---------- commands and their arguments ----------

const MORE = { done: 'row', after: 'time', lasting: 'condition time', gained: 'value', count: 'event', total: 'event field', lose: '', set_weather: 'kind:weather strength:percent? time?', give_tribute: 'number kind:metal?' };
const PLAIN = new Map();
/** @returns {{ name: string, kind: string, maybe: boolean, rest: boolean }[]|null} arguments of a condition or deed; null: not one of them */
export function argsOf(name) {
  if (PLAIN.has(name)) return PLAIN.get(name);
  const spec = MORE[name] ?? QUESTIONS[name]?.[1] ?? DEEDS[name]?.[1], list = spec === undefined ? null : specOf(spec);
  PLAIN.set(name, list);
  return list;
}
/** Names of the plain arguments in their order */
export const orderOf = (name) => (argsOf(name) ?? []).map((a) => a.name);
/** Questions that are answered with yes or no */
export const YES = new Set(['gone', 'owner', 'held', 'there', 'role', 'unlocked', 'stance', 'flag', 'attacked', 'night']);
export const GROUPS = ['all_of', 'any_of', 'in_turn'];
export const isDeed = (n) => n.t === 'call' && (Object.hasOwn(DEEDS, n.name) || ['say', 'lose', 'set_weather', 'deed'].includes(n.name));

/** The parts of the blocks: [argument, how it is shown]. deeds: everything plain that is a deed */
export const FORMS = {
  quest: [['title', 'text'], ['when', 'cond'], ['ask', 'line'], ['deeds', 'deeds'], ['good', 'way'], ['evil', 'way'], ['at', 'place'], ['until', 'cond']],
  trifle: [['when', 'cond'], ['deeds', 'deeds'], ['good', 'way'], ['evil', 'way']],
  way: [['condition', 'cond'], ['deeds', 'deeds'], ['advice', 'line'], ['line', 'line'], ['when', 'cond'], ['at', 'place'], ['to', 'place']],
  event: [['when', 'cond'], ['condition', 'cond'], ['deeds', 'deeds'], ['line', 'line'], ['again', 'time'], ['at', 'place'], ['until', 'cond']],
  objective: [['title', 'text'], ['condition', 'cond'], ['deeds', 'deeds'], ['line', 'line'], ['at', 'place'], ['when', 'cond']],
  step: [['title', 'text'], ['when', 'cond'], ['line', 'line'], ['condition', 'cond'], ['deeds', 'deeds'], ['tip', 'line'], ['praise', 'line'], ['at', 'place']],
  hint: [['id', 'row'], ['at', 'place'], ['tip', 'line']],
  intro: [['lines', 'lines']],
  outro: [['good', 'scene'], ['evil', 'scene'], ['middle', 'scene']],
};
/** Always shown; the others only when they are there or asked for */
export const MAIN = { quest: ['title', 'ask', 'good', 'evil', 'when'], trifle: ['deeds', 'good', 'evil'], way: ['condition', 'deeds', 'advice', 'line'], event: ['condition', 'deeds', 'line'], objective: ['title', 'condition', 'deeds'], step: ['title', 'line', 'condition', 'deeds'], hint: ['id', 'at', 'tip'], intro: ['lines'], outro: ['good', 'evil', 'middle'] };
/** Plain arguments by their place, for argOf() and withArg() */
export const PLACES = { way: ['condition'], hint: ['id', 'at', 'tip'], outro: ['good', 'evil', 'middle'] };
/** Where the plain arguments of a block begin that are conditions or deeds */
export const FIRST = { way: 0, quest: 1, trifle: 1, event: 1, objective: 1, step: 1 };
/** Place of the condition of an event, −1 when it has none; for the others it always comes first. */
export function condAt(n) { const i = FIRST[n.name]; if (i === undefined || n.name === 'quest' || n.name === 'trifle') return -1; const first = n.items[i]; return first && !first.key && !isDeed(first.node) ? i : -1; }
/** Places of the deeds */
export function deedsAt(n) { const c = condAt(n), from = FIRST[n.name]; return from === undefined ? [] : n.items.map((o, i) => (!o.key && i >= from && i !== c ? i : -1)).filter((i) => i >= 0); }

// ---------- what can be picked ----------

/** What a new condition or deed begins with. T: a town to win, P: a place, R: a relic, G: a rival, N: a row */
const WHEN = {
  after: 'after("2m")', done: 'done("N")', night: 'night()', near: 'near("R", "P", 8) >= 1', held: 'held("R")', gone: 'gone("T")', owner: 'owner("T", "G")',
  people: 'people("town") >= 30', mood: 'mood("town") >= 60', stock: 'stock("town", "food") >= 1000', prosperity: 'prosperity("town") >= 3000', built: 'built("town", "villa") >= 2', disciples: 'disciples("town", "farmer") >= 2',
  favour: 'favour("T") >= 30', fear: 'fear("T") >= 30', count: 'count("grabbed", kind="tree") >= 3', mana: 'mana() >= 1000', tribute: 'tribute() >= 10000', alignment: 'alignment() >= 30',
  attacked: 'attacked()', raids: 'raids() >= 1', stance: 'stance("G", "friend")', role: 'role("fight")', unlocked: 'unlocked("heal")', flag: 'flag("secret")', since: 'since("N") >= "1m"', height: 'height("R") >= 20', far: 'far("R", "P") >= 20', there: 'there("R")', hungry: 'hungry() >= 1', homeless: 'homeless() >= 5', groups: 'groups() >= 1', idle: 'idle() >= "1m"',
  lasting: 'lasting(near("creature", "P", 10) >= 1, "20s")', all_of: 'all_of(night(), after("2m"))', any_of: 'any_of(night(), after("2m"))', in_turn: 'in_turn(held("R"), near("R", "P", 8) >= 1)',
};
const THEN = {
  give_tribute: 'give_tribute(5000)', add_alignment: 'add_alignment(5)', say: 'say("mira", "…", "…")', win: 'win()', lose: 'lose()',
  add_favour: 'add_favour("T", 20)', add_fear: 'add_fear("T", 20)', give: 'give("town", "food", 300)', arrive: 'arrive("town", 4, "P")', plead: 'plead("T", 4)', add_mana: 'add_mana(500)', grow: 'grow(5)', unlock: 'unlock("granary")', unlock_miracle: 'unlock_miracle("heal")',
  spawn: 'spawn("rock", "P")', remove: 'remove("R")', look_at: 'look_at("P")', set_weather: 'set_weather("rain", 70, "2m")', set_flag: 'set_flag("secret")', set_job: 'set_job("mira", "farmer")', settle: 'settle("mira", "town")', damage: 'damage("T", "house", 50, 1)',
  attack: 'attack("H", "town", 10, "sword")', truce: 'truce("G", "4m")', set_stance: 'set_stance("G", "friend")', delay_attack: 'delay_attack("G", "4m")',
};
export const WHENS = Object.keys(WHEN), THENS = Object.keys(THEN);
/** Names for the capital letters of the templates, out of this world */
function fill(code, { world, rows }) {
  const { things } = world, town = things.find((o) => o.kind === 'town' && o.god < 0) ?? things.find((o) => o.kind === 'town' && o.god > 0), place = things.find((o) => o.kind === 'place'), relic = things.find((o) => o.kind === 'relic'), [rival] = rivalsIn(things);
  const names = { T: town?.name ?? 'town', P: place?.name ?? town?.name ?? 'town', R: relic ? `relic:${relic.relic}` : 'rock', G: godName(rival), H: rival?.name ?? town?.name ?? 'town', N: rows[0]?.id ?? 'q1' };
  return code.replace(/"([TPRGHN])"/g, (m, k) => `"${names[k]}"`);
}
const godName = (r) => (r ? r.called ?? `rival_${r.god}` : 'rival_1');
export const newWhen = (name, ctx) => parse(fill(WHEN[name], ctx));
export const newThen = (name, ctx) => parse(fill(THEN[name], ctx));
/** The text a command is inserted with in the code window */
export const snippet = (name, ctx) => { const make = WHEN[name] ?? THEN[name]; return make ? fill(make, ctx) : null; };

const RIGHT = { good: 'flaum', evil: 'russ' };
/** Who speaks for a way, and nobody else */
export const adviser = (side) => RIGHT[side] ?? '';
const NEW = {
  quest: (id) => `quest("${id}", title=text("…", "…"),\n      ask=line("mira", "…", "…"),\n      good=way(near("R", "P", 8) >= 1, give_tribute(5000), add_alignment(5),\n               advice=line("flaum", "…", "…")),\n      evil=way(near("R", "altar", 10) >= 1, give_tribute(5000), add_alignment(-5),\n               advice=line("russ", "…", "…")))`,
  trifle: (id) => `trifle("${id}",
       good=way(near("R", "P", 8) >= 1, give_tribute(1000), add_alignment(1),
                line=line("flaum", "…", "…")),
       evil=way(near("R", "altar", 10) >= 1, give_tribute(1000), add_alignment(-1),
                line=line("russ", "…", "…")))`,
  event: (id) => `event("${id}", after("1m"), give_tribute(1000),\n      line=line("mira", "…", "…"))`,
  objective: () => 'objective("goal", gone("T"), win(),\n          title=text("…", "…"))',
  step: (id) => `step("${id}", held("R"), give_tribute(1000),\n     title=text("…", "…"),\n     line=line("mira", "…", "…"))`,
  hint: () => 'hint("N", at="P")',
  intro: () => 'intro(\n    line("mira", "…", "…"))',
  outro: () => 'outro(\n    good=[line("flaum", "…", "…")],\n    evil=[line("russ", "…", "…")])',
};
export const ADDS = ['quest', 'trifle', 'event', 'objective', 'intro', 'outro', 'step', 'hint'];
/** Only one of each */
const SINGLE = new Set(['objective', 'intro', 'outro']);
export const mayAdd = (kind, story, rows) => (!SINGLE.has(kind) || !story.blocks.some((b) => b.node?.name === kind)) && (kind !== 'hint' || rows.length > 0);
export function newCode(kind, ctx) {
  const taken = new Set(ctx.rows.map((r) => r.id)), free = (first, from = 1) => { for (let n = from; ; n++) if (!taken.has(first + n)) return first + n; };
  return fill(NEW[kind](kind === 'quest' ? free('q') : kind === 'trifle' ? free('k') : kind === 'step' ? free('t') : free('event')), ctx);
}
export const newBlock = (kind, ctx) => block(parse(newCode(kind, ctx)));

/** Rows of the story by their blocks: [{ id, kind, title }] */
export function rowsOf(story) {
  const out = [];
  for (const { node: n } of story.blocks) if (n && ['quest', 'trifle', 'event', 'objective', 'step'].includes(n.name) && n.items[0]?.node.t === 'str') out.push({ id: n.items[0].node.v, kind: n.name, title: titleOf(n) });
  return out;
}
/** Text of a line or title in a language */
export const wordsOf = (n, lang) => { const at = argOf(n, lang, n.name === 'text' ? ['de', 'en'] : ['who', 'de', 'en']); return at?.t === 'str' ? at.v : ''; };
export function titleOf(n, lang = 'de') { const title = argOf(n, 'title'); return title?.t === 'call' ? wordsOf(title, lang) : ''; }

// ---------- choices ----------

const list = (values, label) => values.map((v) => ({ value: v, label: label(v) }));
export const EVENTS = ['grabbed', 'setDown', 'thrown', 'impact', 'splash', 'built', 'destroyed', 'miracle', 'miracleHit', 'creatureDeed', 'stroked', 'lesson', 'disciple', 'treeFelled', 'groupComes', 'groupJoins', 'groupRefused', 'converted', 'born', 'died', 'hurt', 'healed', 'fire', 'fireOut', 'warning', 'stored'];
export const FILTERS = { kind: 'being', building: 'types', type: 'miracle', who: 'folk', job: 'job', res: 'goods', deed: 'word', god: 'word' };
const label = (key, other) => (has(key) ? t(key) : other);
/** A thing by its name in scripts: relic:bowl, who:mira, rock … */
export function thingName(v) {
  const [kind, key] = v.split(':');
  if (key === undefined) return label(`story.thing.${v}`, nameOf(v));
  return kind === 'relic' ? label(`editor.relic.${key}`, key) : kind === 'who' ? whoName(key) : kind === 'creature' ? t('story.creatureOf', { name: whoName(key) }) : key;
}
export const whoName = (id) => label(`who.${id}`, nameOf(id));

/** @param {string} kind @param {{ world: any, rows: any[] }} ctx @returns {{ value: string, label: string }[]|null} null: typed in */
export function choices(kind, { world, rows }) {
  const { things } = world, of = (k) => things.filter((o) => o.kind === k), towns = of('town').filter((o) => o.god !== 0).map((o) => o.name), folk = [...new Set([...of('guest').map((o) => o.name), ...of('town').flatMap((o) => (o.folk ?? []).map((p) => p.name))])];
  const relics = of('relic').map((o) => `relic:${o.relic}`), who = folk.map((n) => `who:${n}`), tags = [...of('rock').filter((o) => o.name).map((o) => o.name), ...of('town').flatMap((o) => (o.buildings ?? []).map((b) => b[4]?.tag).filter(Boolean))].map((n) => `tag:${n}`), gods = rivalsIn(things).map(godName);
  const own = { value: 'town', label: t('story.ownTown') };
  switch (kind) {
    case 'town': return [own, ...list(towns, nameOf)];
    case 'anytown': return [own, ...list(towns, nameOf), { value: '*', label: t('story.anyTown') }];
    case 'place': return [own, ...list(towns, nameOf), ...list(of('place').map((o) => o.name), nameOf), ...list(['altar', 'creature', 'hand', ...relics, ...who, ...tags], thingName)];
    case 'what': return list([...relics, ...who, 'rock', 'tree', 'creature', 'hand', 'food', 'wood', 'ore', 'fire', 'enemy', ...tags], thingName);
    case 'thing': return [...list(['rock', 'food', 'wood', 'ore', 'fire'], thingName), ...list(RELICS.map((r) => `relic:${r}`), thingName), ...list(who, thingName)];
    case 'being': return list(['rock', 'tree', 'person', 'relic', 'pile', 'animal', 'creature'], thingName);
    case 'folk': case 'who': return list(folk, whoName);
    case 'speaker': return list([...new Set(['mira', 'oda', 'bero', 'flaum', 'russ', ...folk, ...gods])], whoName);
    case 'god': return list(gods.length ? gods : ['rival_1'], whoName);
    case 'goods': return list(['food', 'wood', 'ore'], thingName);
    case 'job': return list(Object.keys(JOBS), (v) => t(`job.${v}`));
    case 'arm': return list(Object.keys(ARMS), (v) => t(`arm.${v}`));
    case 'role': return list(['free', 'gather', 'build', 'entertain', 'fight'], (v) => t(`role.${v}`));
    case 'stance': return list(['war', 'truce', 'friend', 'vassal'], (v) => t(`story.stance.${v}`));
    case 'weather': return list(Object.keys(WEATHER.kinds), (v) => t(`editor.weather.${v}`));
    case 'metal': return list(['silver', 'bronze'], (v) => t(`story.metal.${v}`));
    case 'miracle': return list(['water', 'heal', 'shield', 'fire', 'lightning', 'overgrowth'], (v) => label(`miracle.${v}`, v));
    case 'types': return [{ value: 'home', label: t('story.anyHome') }, ...list(Object.keys(BUILDINGS).filter((k) => has(`building.${k}`)), (v) => t(`building.${v}`))];
    case 'item': return list(Object.keys(PRICES), itemName);
    case 'row': return rows.flatMap((r) => { const name = r.title && r.title !== '…' ? `${r.id}: ${r.title}` : rowName(r.id); return r.kind === 'quest' || r.kind === 'trifle' ? [{ value: r.id, label: name }, { value: `${r.id}.g`, label: `${r.id}: ${t('story.good')}` }, { value: `${r.id}.b`, label: `${r.id}: ${t('story.evil')}` }] : [{ value: r.id, label: name }]; });
    case 'event': return list(EVENTS, (v) => t(`story.ev.${v}`));
    default: return null;
  }
}
/** These fields can be shown in the world with a tap. */
export const PICKS = new Set(['town', 'anytown', 'place']);
