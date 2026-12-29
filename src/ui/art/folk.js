// Heads of everybody who says a line or two in the campaign, put together from a few traits. Names: src/sim/data/lines.js.

import { e, eye, l, p, twice } from './draw.js';

const SKIN = { fair: ['#efc3a2', '#d29a78'], rose: ['#e8b088', '#c98a66'], tan: ['#cf9468', '#ab7049'], brown: ['#9c6440', '#7c4b2e'] };
const HAIR = { black: '#231d24', brown: '#4f3222', red: '#a04a24', blond: '#d3a552', grey: '#b9b4ac', white: '#efebe2' };

/** Behind the head, on top of it, below it */
const BACK = {
  long: (h) => p('M16 30c-3 14-2 24 1 31h30c3-7 4-17 1-31z', h), bun: (h) => e(32, 10.5, 7, 6, h), plaits: (h) => twice((s) => p(`M${32 + s * 13} 32q${s * 8} 12 ${s * 4} 25l${s * -6} 0q${s * -1}-12 ${s * -4}-22z`, h)), pins: (h) => e(32, 13, 13, 9, h) + l('M18 7l28 9M46 7L18 16', '#d9b45a', 1.8),
};
const TOP = {
  short: (h) => p('M17.5 31c-1-15 6-20 14.5-20s15.5 5 14.5 20c-2-7-6-10-14.5-10s-12.5 3-14.5 10z', h), bald: (h) => twice((s) => p(`M${32 + s * 14} 24q${s * 3} 6 ${s * 0.5} 13l${s * -2} 0q${s}-7 ${s * -1}-13z`, h)), parted: (h) => p('M17.5 33C16 18 23 12 32 12s16 6 14.5 21C45 26 40 22 33 17 28 23 20 25 17.5 33z', h),
};
const EXTRA = {
  beard: (h) => p('M18.5 35c0 13 6 18 13.5 18s13.5-5 13.5-18c-3 5-6 5.5-9 5q-4.5-1-9 0c-3 .5-6 0-9-5z', h) + l('M29 44q3 1.3 6 0', '#6d3527', 1.5), moustache: (h) => p('M22 42.5c2-4 7-4 10-2 3-2 8-2 10 2-4 1-7 1-10-.5-3 1.5-6 1.5-10 .5z', h),
  cap: (_h, c) => p('M16 25C15 10 23 7 32 7s17 3 16 18q-16-6-32 0z', c) + p('M15 25q17-7 34 0l-.5 4q-16.5-6-33 0z', '#e9dcc0'), helmet: () => p('M15 28C14 10 23 6 32 6s18 4 17 22q-17-7-34 0z', '#7d848c') + l('M32 6v18M16 26q16-6 32 0', '#a8b0b8', 2), scarf: (_h, c) => p('M14.5 33C13 14 22 9 32 9s19 5 17.5 24q-4-13-17.5-13T14.5 33z', c) + p('M43 44l9 9-9 1z', c),
  straw: () => e(32, 20, 26, 5.5, '#d9b868') + p('M20 19c0-9 5-12 12-12s12 3 12 12q-12 4-24 0z', '#e6c97c') + l('M20 18q12 4 24 0', '#a8502f', 2.2), hood: (_h, c) => p('M10 64C9 26 16 6 32 5c16 1 23 21 22 59h-9c4-20 3-46-13-46S15 44 19 64z', c), glasses: () => twice((s) => `<circle cx="${32 + s * 6}" cy="31" r="4.8" fill="none" stroke="#5c4a32" stroke-width="1.3"/>`) + l('M30.8 30.5h2.4', '#5c4a32', 1.3),
  band: (_h, c) => p('M17 24q15-6 30 0l-.5 4q-14.5-6-29 0z', c), flower: () => [0, 1, 2, 3, 4].map((i) => e(44 + Math.sin(i * 1.257) * 3, 17 + Math.cos(i * 1.257) * 3, 2.3, 2.3, '#f2b7c6')).join('') + e(44, 17, 1.7, 1.7, '#d9b45a'), paint: () => e(24, 38, 2.5, 1.5, '#4f86b8') + e(40, 24, 1.5, 2, '#c2414b'),
};
/** @returns {string} */
function face([skin, hair, back, top, clothes, extras = '', age = 0]) {
  const [s1, s2] = SKIN[skin], h = HAIR[hair], c = clothes, more = extras ? extras.split(' ') : [], hood = more.includes('hood');
  return (hood ? '' : BACK[back]?.(h) ?? '') + p('M9 64c1-12 10-16 23-16s22 4 23 16z', c) + p('M24 49h16l-8 8z', '#e9dcc0') + p('M27 41h10v9q-5 5-10 0z', s2) + e(32, 32, 14, age < 0 ? 14 : 15.5, s1) + TOP[top](h)
    + twice((s) => eye(32 + s * 6, 31, '#4d4030', age < 0 ? 3 : 2.5)) + l('M22.5 26q3.5-2 6.5-.5M41.5 26q-3.5-2-6.5-.5', hair === 'white' ? HAIR.grey : h, 1.6) + l('M32 33.5l-1 3.5h2', s2, 1.2) + l('M28 42q4 2.5 8 0', '#8e4a3a', 1.6)
    + (age > 0 ? twice((s) => l(`M${32 + s * 10} 34l${s * 2.4} 1M${32 + s * 5} 39q${s * 2} 2 ${s} 4`, s2, 1)) : '') + more.map((x) => EXTRA[x](h, c)).join('');
}

const tree = p('M27 64l2-22h7l3 22z', '#6e4a2c') + e(32, 24, 24, 19, '#4c7236') + e(22, 28, 13, 11, '#5d8742') + e(43, 19, 11, 9, '#6b984b') + twice((s) => eye(32 + s * 7, 27, '#4a2e1f', 3)) + l('M27 36q5 3.5 10 0', '#2f4a22', 1.8);
/** Echo: the mountain that answers Hromm */
const echo = p('M2 64L25 12q6-7 12 0l25 52z', '#7f8c94') + p('M25 12q6-7 12 0l6 13-6-3-5 5-5-5-7 4z', '#eef3f5') + twice((s) => eye(32 + s * 7, 38, '#4f86b8', 3)) + e(32, 49, 4.5, 3.5, '#4b555c') + twice((s) => l(`M${32 + s * 12} 46q${s * 3} 3 0 7M${32 + s * 17} 45q${s * 4} 4 0 10`, '#cfd8dd', 1.6));

/** skin, hair, hair behind, hair on top, clothes, extras, age: −1 child, 1 old */
export const FOLK = {
  tree, echo,
  cousin: face(['rose', 'red', '', 'short', '#3f77a3', 'band']), lotte: face(['fair', 'white', 'bun', 'parted', '#8a4f6d', 'glasses', 1]), pim: face(['rose', 'grey', '', 'bald', '#5b3f78', 'moustache', 1]), hein: face(['tan', 'white', '', 'short', '#4b6b8a', 'beard cap', 1]),
  icenose: face(['fair', 'blond', 'plaits', 'parted', '#5f8fae', 'cap']), grit: face(['tan', 'grey', 'bun', 'parted', '#7b6a55', 'band', 1]), ulf: face(['rose', 'blond', 'long', 'short', '#6b4a2c', 'beard']), jorun: face(['fair', 'red', 'plaits', 'parted', '#3f6b58', 'scarf']),
  enna: face(['rose', 'brown', 'bun', 'parted', '#a8502f', 'helmet']), bathkeeper: face(['tan', 'white', '', 'bald', '#6fa3a8', 'beard', 1]),
  kio: face(['fair', 'black', '', 'short', '#486a9a', 'band paint']), principal: face(['fair', 'black', 'pins', 'parted', '#6a2f56']), cherrylady: face(['fair', 'black', 'long', 'parted', '#c2607c', 'flower']), herald: face(['tan', 'black', '', 'short', '#35323b', 'hood']),
  anju: face(['tan', 'black', 'bun', 'parted', '#c08a34', 'glasses']), rako: face(['tan', 'black', '', 'short', '#7a4b8c', 'glasses']), bo: face(['tan', 'black', '', 'short', '#8c2f2f', 'helmet moustache']), nuri: face(['brown', 'black', 'long', 'parted', '#2f7a78', 'straw']), umi: face(['fair', 'black', '', 'short', '#4a7f8f', 'straw', -1]),
  kolm: face(['brown', 'grey', '', 'short', '#4a3238', 'helmet moustache', 1]), ixa: face(['brown', 'black', 'plaits', 'parted', '#8c4a24', 'band']), sefa: face(['brown', 'brown', 'long', 'parted', '#5d7434', 'scarf']), pok: face(['brown', 'black', '', 'bald', '#d8d2c4', 'moustache']), teo: face(['rose', 'white', '', 'bald', '#7a7f55', 'glasses moustache', 1]),
  // whoever has only a role: somebody else in every land
  worshipper: face(['tan', 'brown', '', 'short', '#8a7a52', 'beard']), seeker: face(['fair', 'red', 'plaits', 'parted', '#c08a34', '', -1]), shiverer: face(['fair', 'blond', '', 'short', '#8fa3b0', 'scarf']), angler: face(['rose', 'grey', '', 'short', '#4a6b52', 'straw moustache', 1]),
  sentry: face(['tan', 'brown', '', 'short', '#5a6470', 'helmet']), neighbour: face(['rose', 'brown', 'bun', 'parted', '#6b7b4a', 'band']), waiter: face(['tan', 'grey', '', 'short', '#35568c', 'cap', 1]), teatime: face(['brown', 'grey', 'bun', 'parted', '#a8502f', 'scarf', 1]), skipper: face(['tan', 'white', '', 'short', '#3f5f73', 'beard cap', 1]),
  // Homecoming 2.0
  villager: face(['rose', 'brown', '', 'short', '#7d6a45', 'band']), fishmonger: face(['tan', 'black', '', 'bald', '#3f6f7a', 'moustache']), boy: face(['fair', 'blond', '', 'short', '#5f8fae', 'cap', -1]), child: face(['tan', 'black', '', 'parted', '#c08a34', '', -1]),
  miller: face(['rose', 'grey', '', 'bald', '#e4dccb', 'cap moustache']), veitWife: face(['fair', 'brown', 'plaits', 'parted', '#5d7434', 'scarf']), soldier: face(['fair', 'blond', '', 'short', '#5a6470', 'helmet beard']), dancer: face(['tan', 'black', 'long', 'parted', '#c2414b', 'flower']),
  harbourmaster: face(['tan', 'grey', '', 'short', '#35568c', 'cap beard', 1]), trader: face(['fair', 'black', '', 'short', '#8c5a2f', 'straw moustache']), townGuard: face(['tan', 'black', '', 'short', '#8c2f2f', 'helmet']), oreMaster: face(['brown', 'black', '', 'bald', '#8a5a2c', 'beard']),
  boatwoman: face(['brown', 'grey', 'bun', 'parted', '#2f7a78', 'band']), oldman: face(['brown', 'white', '', 'bald', '#6b5f55', 'beard', 1]), scribe: face(['tan', 'grey', '', 'short', '#4a3f6b', 'glasses']), barrowWoman: face(['tan', 'brown', 'bun', 'parted', '#9a6a3a', 'scarf']),
};
/** The creatures of the gods look like their kind */
export const KIND = { buttercup: 'cow', splendid: 'lion' };
