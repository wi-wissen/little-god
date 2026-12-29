// General lines of all lands (docs/kampagne/texte.md, last table) as rows of systems/goals/rows.js. Each at most once in five
// minutes; .g only for the good, .b only for the evil.

import { UNIT, after, all, calc, compare, event, lasting, num, sum, value } from '../systems/goals/tree.js';

const s = (n) => n * UNIT.s, m = (n) => n * UNIT.m;
const least = (what, n) => compare('>=', what, num(n));

export const ANY = [
  { id: 'food', when: after(m(2)), if: lasting(value('hungry'), s(20)), again: m(10) },
  { id: 'wood', if: lasting(value('waiting'), s(20)), again: m(10) },
  { id: 'arms', if: lasting(least(value('unmanned'), 2), m(1)), again: m(10) },
  { id: 'homeless', if: lasting(least(value('homeless'), 5), s(20)), again: m(10) },
  { id: 'raid', if: least(event('warning'), 1), again: m(5) },
  { id: 'fire', if: least(event('fire', { god: '*' }), 1) },
  { id: 'birth', if: least(event('born'), 10), again: m(5) },
  { id: 'old', if: least(event('died', { cause: 'age' }), 1), again: m(10) },
  { id: 'grip', if: least(event('creatureFree'), 1), again: m(5) },
  { id: 'idle', if: least(value('idle'), m(3)), again: m(20) },
  { id: 'sacrifice', if: all(value('held', 'who:mira'), least(value('near', 'hand', 'altar', 12), 1)), again: m(5) },
  { id: 'good1.g', if: compare('>', value('mood', 'town'), num(80)) },
  { id: 'good2.g', if: least(calc('+', event('watered'), event('sprout')), 100) },
  { id: 'good3.g', if: least(sum(event('groupJoins'), 'n'), 50) },
  { id: 'evil1.b', if: least(event('built', { building: 'pillory' }), 1) },
  { id: 'evil2.b', if: least(event('sacrifice'), 1) },
  { id: 'evil3.b', if: compare('>', value('zeal'), num(130)) },
  { id: 'evil4.b', if: compare('<=', value('align'), num(-35)) },
];
