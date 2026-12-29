// World → readable world.py (docs/SKRIPTE.md). Everything the commands can say stands in the script; only the ground formed by hand and
// the painted paths come beside it as grids (land.js).

import { M } from '../fixed.js';
import { buildingsIn, placeIn, planOf, wallsIn } from './plans.js';

/** mm → metres, exact for a reader that rounds to mm */
const m = (mm) => String(mm / M);
const at = ({ x, z }) => `(${m(x)}, ${m(z)})`;
/** 1/4096 turn → degrees; two digits lead back to the same angle */
const deg = (rot) => String(Math.round((rot * 36000) / 4096) / 100);
/** A text as Python writes it */
export const quote = (s) => `"${s.replace(/[\\"]/g, '\\$&').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t')}"`;
const said = (text) => text.replace(/[^\p{L}\p{N} .,!?'’()–-]/gu, ' ').trim();

const FIELDS = { island: 'r h fray beach', hills: 'h cell', plateau: 'r y edge fray cell', mountain: 'r h cell rough', ridge: 'r h cell rough', rolling: 'h long knoll cell dell', massif: 'r h cell rough', erode: 'steps force creep', ledges: 'step force', valley: 'r depth edge fray cell', dunes: 'r h gap edge fray cell', terrace: 'r step edge fray cell', flow: 'r h edge fray cell', bay: 'r depth edge fray cell', lake: 'r depth edge fray cell', river: 'r depth edge fray cell', cliff: 'r h edge fray cell' };
function shape(s) {
  const where = ['hills', 'rolling', 'erode', 'ledges'].includes(s.type) ? [] : [s.points ? `[${s.points.map(([x, z]) => at({ x, z })).join(', ')}]` : at(s)];
  return `${s.type}(${[...where, ...FIELDS[s.type].split(' ').filter((k) => s[k] !== undefined).map((k) => `${k}=${['rough', 'steps', 'force', 'creep'].includes(k) ? s[k] : m(s[k])}`)].join(', ')})`;
}
/** Rows of a list, a few per line */
function rows(list, per) {
  const out = [];
  for (let i = 0; i < list.length; i += per) out.push(`        ${list.slice(i, i + per).join(', ')},`);
  return out.join('\n');
}

/** Creatures of the other gods, each a different one */
export const COMPANIONS = ['', 'tiger', 'wolf', 'ape'];
/** The gods in their order: 0 is the player, the others are counted without gaps */
export const rivalsIn = (things) => { const out = []; for (let g = 1; g <= 3; g++) { const t = things.find((o) => o.kind === 'town' && o.god === g); if (t) out.push(t); } return out; };

/** The creature of a town: where the world says, or beside the centre */
export const beastOf = (t) => (t.beast === undefined ? { x: 26 * M, z: 10 * M, grow: 100 } : t.beast);
function creature(t, god) {
  const b = beastOf(t);
  if (!b) return [];
  const more = [...(b.tied ? ['tied=True'] : []), ...(god ? [`god=${god}`, `species="${b.species ?? COMPANIONS[god]}"`] : []), ...(god && b.name ? [`name=${quote(b.name)}`] : []), ...(god && b.muscle !== undefined ? [`muscle=${b.muscle / 10}`] : []), ...(god && b.stay ? [`stay=${m(b.stay)}`] : [])];
  return [`    creature(${at(placeIn(t, b.x, b.z))}, ${[`growth=${b.grow / 10}`, ...more].join(', ')})`];
}
const SEX = ['male', 'female'];
const someone = (p, home, where) => `    person("${p.name}", ${home ? `"${home}"` : 'None'}, ${at(where)}, age=${p.age}, sex="${SEX[p.sex]}")`;

function town(t, god) {
  const plan = planOf(t), [food, wood, ore] = t.stock ?? plan.stock, all = buildingsIn(t);
  const list = all.filter((b) => !b.tag).map((b) => { const more = [...(b.storeys ? [`"storeys": ${b.storeys}`] : []), ...(b.ripe !== undefined ? [`"ripe": ${b.ripe / 10}`] : [])]; return `("${b.type}", ${m(b.x)}, ${m(b.z)}, ${deg(b.rot)}${b.own ? `, ${m(b.w)}, ${m(b.d)}` : ''}${more.length ? `, {${more.join(', ')}}` : ''})`; });
  const threshold = t.threshold ?? plan.threshold;
  // The altar stands in the plan like everything else, so that it turns with it
  return [
    `    town("${t.name}", ${at(t)}, ${god < 0 ? 'village=True' : `god=${god}`}, people="${t.people}", altar=False, ${threshold === undefined ? '' : `threshold=${threshold}, `}food=${food}, wood=${wood}, ore=${ore}, buildings=[`,
    ...(list.length ? [rows(list, 4)] : []), '    ])',
    ...all.filter((b) => b.tag).map((b) => `    building("${t.name}", "${b.type}", ${at({ x: t.x + b.x, z: t.z + b.z })}, ${deg(b.rot)}${b.own ? `, width=${m(b.w)}, depth=${m(b.d)}` : ''}, tag="${b.tag}")`),
    ...(t.folk ?? []).map((p) => someone(p, t.name, placeIn(t, p.x, p.z))), `    villagers("${t.name}", ${t.n})`,
    ...(t.armies ?? []).map((a) => `    army("${t.name}", "${a.arm}", ${a.n}, ${at(placeIn(t, a.x, a.z))}, level=${a.level}, angle=${deg((a.rot + (t.rot ?? 0)) % 4096)})`),
    ...wallsIn(t).map((w) => `    wall("${t.name}", [${w.points.map(([x, z]) => at({ x, z })).join(', ')}]${w.gate ? `, gate=${at(w.gate)}` : ''}${w.type === 'wall' ? '' : `, type="${w.type}"`})`),
    ...(god < 0 ? [] : creature(t, god)),
  ];
}

/** @param {any} world @returns {string} */
export function worldScript(world) {
  const { things } = world, of = (kind) => things.filter((t) => t.kind === kind), out = [], home = things.find((t) => t.kind === 'town' && t.god === 0), rivals = rivalsIn(things);
  const line = (...l) => out.push(...l), title = said(world.name);
  line(`# ${title || 'A world of its own'}`, '', `land(style="${world.style}", seed=${world.seed}${world.snow ? `, snow=${m(world.snow)}` : ''})`, '');
  const places = of('place');
  // The deeds of our lands look for their towns among the places, too
  if (world.from) for (const t of of('town')) if (!places.some((p) => p.name === t.name)) line(`place("${t.name}", ${m(t.x)}, ${m(t.z)})`);
  if (places.length) line(...places.map((p) => `${'place'}("${p.name}", ${m(p.x)}, ${m(p.z)})`), '');
  if (world.shapes.length) line(...world.shapes.map(shape), '');
  if (world.volcano) { const v = world.volcano; line(`volcano(${at(v)}, vents=[${v.vents.map(([x, z]) => at({ x, z })).join(', ')}], lanes={${v.lanes.map((l) => `"${l.name}": [${l.points.map(([x, z]) => at({ x, z })).join(', ')}]`).join(', ')}}${v.dry ? ', dry=True' : ''})`); }
  if (world.atmosphere) line(`atmosphere(ash=${world.atmosphere.ash / 1000}, vents=[${world.atmosphere.vents.map((v) => `(${at(v)}, ${v.power / 1000})`).join(', ')}])`);
  line(`view(${at(home ?? { x: 256 * M, z: 256 * M })})`, ...of('prop').map((p) => `prop("${p.type}", ${at(p)}, ${deg(p.rot)})`), '', '');

  line('@build', 'def towns():', '    player()');
  for (const r of rivals) line(`    rival_god("${r.called ?? `rival_${r.god}`}", "${r.people}", ${r.mind ? `"${r.mind}"` : 'None'}, skill=${r.skill}${r.unlocked?.length ? `, unlocked=[${r.unlocked.map((k) => `"${k}"`).join(', ')}]` : ''})`);
  if (home) line(...town(home, 0));
  for (const t of of('town')) if (t.god > 0) line(...town(rivals.includes(t) ? t : { ...t, beast: 0 }, rivals.findIndex((r) => r.god === t.god) + 1));
  for (const t of of('town')) if (t.god < 0) line(...town(t, -1));
  if (of('town').length) for (const g of of('guest')) line(someone(g, '', g));

  const plain = (r) => !r.name && r.ore === undefined, nature = [], many = (list, per, head, body) => { if (list.length) nature.push(`    for ${head} in [`, rows(list, per), '    ]:', `        ${body}`); };
  many(of('rock').filter(plain).map((r) => `(${m(r.x)}, ${m(r.z)}, ${m(r.size)})`), 8, 'x, z, size', 'rock((x, z), size)');
  for (const species of new Set(of('tree').map((t) => t.species))) many(of('tree').filter((t) => t.species === species).map((t) => `(${m(t.x)}, ${m(t.z)}, ${m(t.size)})`), 8, 'x, z, size', `tree((x, z), "${species}", size)`);
  for (const r of of('rock')) if (!plain(r)) nature.push(`    rock(${at(r)}, ${m(r.size)}${r.name ? `, name="${r.name}"` : ''}${r.ore === 0 ? ', ore=False' : ''})`);
  for (const r of of('relic')) nature.push(`    relic("${r.relic}", ${at(r)})`);
  for (const h of of('herd')) nature.push(`    herd("${h.species}", ${at(h)}, ${h.n})`);
  if (nature.length) line('', '', '@build', 'def nature():', ...nature);
  return `${out.join('\n')}\n`;
}
