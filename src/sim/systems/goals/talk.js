// Spoken lines: events 'say' { god, who, line, scene?, talk?, now? }. line is the key of the text; the UI queues them.
//   scene  'out', 'end' … a farewell or the end of the story, the only moments at which the UI stops the game
//   talk   'in', 'l1.return' … lines of one conversation beside the game: the hand stays free, they go on by themselves and can be skipped together
//   of     a step or quest: once that is done, nobody needs the line any more
//   now    what is just happening in the hand of the player: before everything that waits

import { LINES } from '../../data/lines.js';

/** Somebody answers in the same breath, between lines that the engine speaks by itself: no land has to say these. Everything else is said in its mission.py. */
export const REPLIES = { 'l1.e1': ['l1.landing'], 'l1.q3.ask': ['l1.bowl'], 'l2.in2': ['l2.answer'], 'l5.bottle': ['l5.bottle2'], 'l6.q1.ask': ['l6.rako'] };
/** What is said now makes these pointless: the prayer for help once the table is flying */
export const ANSWERED = { 'l1.lift': ['l1.in1'], 'l1.roof': ['l1.q1.ask'], 'l1.q1.g': ['l1.roof'] };
/** Around every farewell of a land, whichever it was: lines, or [condition, line …] for those that belong only to what really happened */
const BEFORE = { 5: [[(w) => w.rows.q5?.way === 'q5.b', 'l5.draw1', 'l5.draw2']] };
const AFTER = {
  // whoever left without the lesson hears here what binds the two of them
  1: ['l1.depart1', [(w) => w.rows.t4?.s !== 2, 'l1.missed'], 'l1.depart2'],
  3: ['l3.window1', 'l3.window2', 'l3.window3', 'l3.window4'],
  4: ['l4.horn1', 'l4.horn2', 'l4.horn3', [(w) => !!w.god.flags?.friend, 'l4.voyage1', 'l4.voyage2']],
  7: ['l7.mistake', 'l7.heard'],
};
const linesFor = (w, list = []) => list.flatMap((x) => (typeof x === 'string' ? x : x[0](w) ? x.slice(1) : []));
/** Only these stop the game */
const STOPS = /^(out|end|after)/;

/** Ways nobody says a word to: what comes of them is told later (l5.draw1) */
export const SILENT = new Set(['l5.q5.b']);

export const hasLine = (id) => Object.hasOwn(LINES, id);
/** Says nothing when there is no such line. */
export function speak(w, id, more = {}) { for (const line of [id, ...(REPLIES[id] ?? [])]) if (hasLine(line)) w.sim.emit('say', { god: w.me, who: LINES[line], line, ...more }); }

/** 'l1.in' → l1.in1, l1.in2 …; 'end.0' → end.0a, … in the order of the document, which is that of the script and not of the alphabet: end.0i stands before end.0d.
 *  Looked up afresh: scripts bring lines along and an editor changes them. @returns {string[]} */
export function linesOf(prefix) { return Object.keys(LINES).filter((id) => id.startsWith(prefix) && /^(\d+|[a-z])$/.test(id.slice(prefix.length))); }
/** A line that has a version for vassals (…v) takes it unless Hromm has become a friend. except: lines that are said at another moment */
export function scene(w, prefix, name, at = null, of = '', except = /** @type {Set<string>} */ (new Set())) {
  const more = { ...(STOPS.test(name) ? { scene: name } : { talk: name }), ...(of ? { of } : {}) };
  linesOf(prefix).filter((id) => !except.has(id)).forEach((id, i) => {
    speak(w, hasLine(`${id}v`) && !w.god.flags?.friend ? `${id}v` : id, more);
    // the UI hangs a place on the line before it: with the first one the camera goes there for the whole scene
    if (!i && at) w.sim.emit('look', { god: w.me, x: at.x, z: at.z });
  });
}
/** The farewell of a land: what still has to be settled, the way that was taken, then what belongs to all of them */
export function farewell(w, no, side) {
  const say = (list) => { for (const id of linesFor(w, list)) speak(w, id, { scene: 'out' }); };
  say(BEFORE[no]); scene(w, `l${no}.out.${side}`, 'out'); say(AFTER[no]);
}
/** Lines that come by themselves, with others or at the end */
export const FOLLOWING = [...Object.values(REPLIES), ...Object.values(BEFORE), ...Object.values(AFTER)].flat(2).filter((x) => typeof x === 'string');
