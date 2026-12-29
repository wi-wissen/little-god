// The script of land 1 (docs/kampagne/heimkehr/v2/drehbuch.md) changes what happens around the requests, not what they ask for and what they pay.
import { expect, it } from 'vitest';
import { LANDS } from '../../../src/sim/lands/index.js';
import { all, any, ask, chain, deed, event, is, lasting, row, s, sum } from '../conditions.js';

const SAILING = any(all(is(ask('people', 'town'), '>=', 31), is(ask('mood', 'town'), '>=', 60)), all(is(ask('people', 'town'), '>=', 26), is(ask('stock', 'town', 'food'), '>=', 1200), is(ask('stock', 'town', 'wood'), '>=', 4000), is(ask('mana'), '>=', 8000)));
const pays = (kind, n, ...more) => [deed(kind, n), ...more];
/** id → what it asks for, and the deeds that count for the balance */
const SAME = {
  t2: [is(sum(event('stored', { res: 'wood' }), 'amount'), '>=', 400), pays('bronze', 1000)],
  t3: [is(event('built', { building: 'villa' }), '>=', 1), pays('bronze', 2000)],
  t4: [is(sum(event('stroked'), 'amount'), '>=', 60), pays('bronze', 2000)],
  goal: [SAILING, [deed('win')]],
  'q1.g': [chain(all(ask('held', 'who:bero'), lasting(is(ask('height', 'who:bero'), '>=', 15), s(5))), is(event('setDown', { who: 'bero' }), '>=', 1)), pays('silver', 3000, deed('align', 12), deed('job', 'bero', 'builder'))],
  'q2.g': [is(ask('near', 'rock', 'Poven', 8), '>=', 1), pays('silver', 2000, deed('align', 12), deed('give', 'town', 'food', 300))],
  'q3.g': [chain(ask('held', 'relic:dish'), is(ask('near', 'relic:dish', 'creature', 8), '=', 1)), pays('silver', 5000, deed('align', 12))],
  'q3.b': [chain(ask('held', 'relic:ration'), is(ask('near', 'relic:ration', 'creature', 8), '=', 1)), pays('silver', 5000, deed('align', -20), deed('grow', 10))],
};
const line = (id) => LANDS.beach.table.find((r) => r.id === id);

it('what the requests of land 1 ask for and pay has not changed', () => {
  for (const [id, [cond, deeds]] of Object.entries(SAME)) { expect(line(id).if, id).toEqual(cond); expect(line(id).do, id).toEqual(expect.arrayContaining(deeds)); }
  for (const id of ['t5', 't6']) expect(line(id).do).toContainEqual(deed('bronze', 2000));
  for (const id of ['q1.b', 'q2.b']) expect(line(id), id).toBe(undefined); // two favours: nobody gains by refusing them
  expect(line('t1').do).toContainEqual(deed('bronze', 1000));
  expect(line('ready').if).toEqual(SAILING); // the same two ways, noticed before anybody has been called
  expect(LANDS.beach.script.on).toBe(false);
});
it('nobody is asked anything before the table stands in the square, and those who land keep quiet', () => {
  expect(line('e3').when).toEqual(row('t1')); expect(JSON.stringify([line('t2').when, line('told').when])).toContain('"id":"t1"'); // half a breath after the family has spoken
  expect(JSON.stringify(line('q2').when)).toContain('"id":"t1"'); expect(line('boat').when.of[0].a.args).toEqual(['t1']); expect(line('e1').when).toEqual(row('boat')); // the boat itself waits for the table
  expect(line('e2')).toBe(undefined);
});
