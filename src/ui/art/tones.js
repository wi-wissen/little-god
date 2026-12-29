// Portraits of the gods and the two advisors (painted: public/textures/gods, advisors) and of the people (from their own models:
// public/portraits/people, scripts/people/portraits.mjs), and with which face they say a line.

import { FIXED } from '../../render/near/speakers.js';
import { LINES } from '../../sim/data/lines.js';

export const TONES = { gods: ['calm', 'angry', 'friendly'], advisors: ['calm', 'happy', 'against', 'worried'] };
/** Speaker → folder */
export const PAINTED = { hromm: 'gods', ioshi: 'gods', tezca: 'gods', flaum: 'advisors', russ: 'advisors' };

/** People with a picture: who says a line, and the heads of people.js (Mira grows up) */
export const TALKERS = ['mira', 'oda', 'bero', ...Object.keys(FIXED)], PEOPLE_TONES = ['calm', 'happy', 'worried'];
export const HEADS = [...Array.from({ length: 8 }, (_, k) => `mira${k}`), 'miraQueen', ...TALKERS.slice(1)];

/** Lines that differ from the rule below */
const SAID = {
  angry: 'l3.in1 l3.in3 l3.e1 l3.e5 l4.in1 l4.in4 l4.e2 l5.e4 l6.e3b l8.in3 l3.north l3.in7 l3.in9 l4.stop',
  friendly: 'l3.e2 l4.e4g l4.q1.ask l5.e2 l6.e4 l6.e5 l6.aid',
  happy: 'l1.in3 l2.in3 l3.q3.r l4.q4.f l5.in6 l5.q2.f l5.q2.r l7.in3 l7.e4 l7.q1.r l8.e6 l8.q2.r any.birth any.win l1.in2 l1.bond l3.clever',
  against: 'after.n any.evil1.b',
  worried: 'l2.q4.f l6.q2.f l6.q4.f l7.e2 l7.e7 l8.q2.f any.food any.wood any.arms any.raid any.grip any.sacrifice l3.pardon',
  calm: 'end.g2 l7.out.g3 l7.out.g4 l7.out.g5 l7.out.g6 l4.out.g2',
};
/** … and those of the people */
const FELT = {
  happy: 'l2.e4 l2.e6 l3.e4 l3.q4.b l7.e3 l7.q3.ask end.b9 l1.lift l1.beds1 l1.sit l1.k2.g l5.bottle l5.k2.g l8.letter2 l6.path1 l7.early',
  worried: 'l1.q1.ask l2.q4.ask l3.q1.ask l3.q2.ask l3.q4.ask l4.q2.ask l4.q2.b l4.q4.ask l5.e3 l5.q1.ask l6.out.g2 l6.q1.ask l7.in1 l7.e5 end.0b end.0d l7.q1.ask l7.q1.b l7.q2.ask l7.q2.b l8.in1 l8.e5 l8.q2.ask l8.q3.ask l8.q4.ask any.homeless any.fire any.lose l1.in1 l1.e3 l1.e4 l1.q3.ask l1.turn l1.k2.b l2.in1 l3.e7 l3.q3.b l5.k2.b l6.q2.ask l6.wave l6.q4.ask l7.in5 l7.name any.old l4.warning l6.in3 l6.cover l1.bench3',
};
export const MARKED = Object.fromEntries([...Object.entries(SAID), ...Object.entries(FELT)].flatMap(([tone, ids]) => ids.split(' ').map((id) => [id, tone])));

/**
 * The face for a line. Rule: gods are friendly where the good way was taken; an advisor is happy when the player follows her side,
 * Ruß is against the good way, Flaum worries about the evil one; everything else is calm.
 * People are happy where the good way was taken, when something is done and in a joke.
 * @param {string} who @param {any} [line] key of the text
 */
export function toneOf(who, line) {
  const person = TALKERS.includes(who);
  if (!PAINTED[who] && !person) return '';
  if (typeof line !== 'string') return 'calm';
  if (MARKED[line] && LINES[line] === who) return MARKED[line];
  const side = /^end\.([gb])|^after\.([gb])|\.out\.([gb])|^any\..*\.([gb])$|\.q\d+\.([gb])$/.exec(line)?.slice(1).find(Boolean);
  if (person) return side === 'g' || /\.joke|\.ok$/.test(line) ? 'happy' : 'calm';
  if (PAINTED[who] === 'gods') return side === 'g' || line.includes('.joke') ? 'friendly' : 'calm';
  if (side) return (side === 'g') === (who === 'flaum') ? 'happy' : who === 'flaum' ? 'worried' : 'against';
  return line.includes('.joke') ? 'happy' : 'calm';
}

const BASE = import.meta.env?.BASE_URL ?? './';
/** Stands for whoever has no head of their own, with one face for everything */
export const STRANGER = 'stranger';
/** Address of a picture, '' when there is only the drawing. */
export const pictureOf = (who, tone) => (who === STRANGER ? `${BASE}textures/gods/stranger-calm.webp` : PAINTED[who] ? `${BASE}textures/${PAINTED[who]}/${who}-${TONES[PAINTED[who]].includes(tone) ? tone : 'calm'}.webp` : HEADS.includes(who) ? `${BASE}portraits/people/${who}-${PEOPLE_TONES.includes(tone) ? tone : 'calm'}.webp` : '');
/** Tezca keeps to the dark until the player stands in his land. */
export const inShadow = (who, land) => who === 'tezca' && land !== 'lindra';
/** Key of the name beside a line: before anybody has asked who it is, a voice from the mountain (land 7) */
export const nameKey = (who, land) => (who === 'tezca' && land === 'black' ? 'speaker.mountain' : `who.${who}`);
