// mission.py of land 5 has to say exactly what its table said before it became a script, with what docs/kampagne/heimkehr/v2/drehbuch.md changed. The side quests are new since then: tests/sim/homecoming5.test.js.
import { expect, it } from 'vitest';
import { LANDS } from '../../../src/sim/lands/index.js';
import { after, all, any, ask, deed, is, lasting, m, not, row, s } from '../conditions.js';
import { later, sameTable } from './helper.js';

const BEFORE = [
  { id: 'goal', if: ask('gone', 'silk'), do: [deed('gallery'), deed('win')], at: 'silk' },
  { id: 'both', if: all(ask('gone', 'tea'), ask('gone', 'cherry'), is(ask('owner', 'tea', 'ioshi'), '=', 0), is(ask('owner', 'cherry', 'ioshi'), '=', 0)), do: [deed('bronze', 15000)] },

  { id: 'e1', when: after(m(2)), do: [deed('look', 'silk')] },
  { id: 'e2', when: after(m(12)), do: [deed('beast', 'ioshi', 'Pedge', 8)] },
  { id: 'e3', if: any(is(ask('owner', 'tea', 'ioshi'), '=', 1), is(ask('owner', 'cherry', 'ioshi'), '=', 1)) },
  { id: 'e4', when: after(m(5)), if: is(ask('impress', 'town'), '>', ask('impress', 'silk')), do: [deed('bronze', 15000)] },
  { id: 'gaze', when: all(row('e4'), is(ask('since', 'e4'), '<=', s(40))), do: [deed('crowd', 'Pquay', 5)], again: s(8) },
  { id: 'e5', when: after(m(45)), if: all(not(ask('attacked')), is(ask('owner', 'silk', 'ioshi'), '=', 1)), do: [deed('look', 'Pgallery'), deed('say', 'l5.portrait'), deed('say', 'l5.portrait2'), deed('say', 'l5.portrait3')] },

  // ---------- Ioshi ----------
  // Her splendour grows by plan, as long as her people are there to polish it
  { id: 'bloom', when: after(s(5)), do: [deed('shine', 'silk', 150)] },
  { id: 'grow1', when: after(m(1)), if: all(is(ask('owner', 'silk', 'ioshi'), '=', 1), is(ask('people', 'silk'), '>=', 45)), until: after(m(30)), do: [deed('shine', 'silk', 45)], again: m(1) },
  { id: 'grow2', when: after(m(30)), if: all(is(ask('owner', 'silk', 'ioshi'), '=', 1), is(ask('people', 'silk'), '>=', 45)), until: after(m(60)), do: [deed('shine', 'silk', 50)], again: m(1) },
  { id: 'baths', when: after(m(10)), do: [deed('raise', 'ioshi', 'silk', 'baths', -34, 20, 1024)] },
  { id: 'arena', when: after(m(30)), do: [deed('raise', 'ioshi', 'silk', 'amphitheatre', -8, 48, 2048)] },
  { id: 'manors', when: after(m(22)), do: [deed('raise', 'ioshi', 'silk', 'manor', 26, -62), deed('raise', 'ioshi', 'silk', 'manor', 8, -62)] },
  { id: 'manors2', when: after(m(50)), do: [deed('raise', 'ioshi', 'silk', 'manor', -10, -62), deed('raise', 'ioshi', 'silk', 'manor', -28, -62)] },
  // "Critique": the lion shows himself at the border; without three beautiful things there the neighbours are ashamed
  { id: 'critic', when: after(m(12)), if: is(ask('owner', 'silk', 'ioshi'), '=', 1), do: [deed('critic', 'Pedge', 40, 10)], again: m(10) },
  { id: 'critic2', when: after(m(22)), if: is(ask('owner', 'silk', 'ioshi'), '=', 1), do: [deed('beast', 'ioshi', 'Pedge', 8)], again: m(10) },
  { id: 'bow', when: after(m(15)), do: [deed('beast', 'ioshi', 'Plion')], again: m(10) },
  { id: 'tea', when: after(m(25)), if: all(not(ask('gone', 'tea')), is(ask('impress', 'town'), '<', ask('impress', 'silk'))), until: after(m(26)), do: [deed('defect', 'tea', 'ioshi')] },
  { id: 'cherry', when: after(m(40)), if: all(not(ask('gone', 'cherry')), is(ask('impress', 'town'), '<', ask('impress', 'silk'))), until: after(m(41)), do: [deed('defect', 'cherry', 'ioshi')] },
  { id: 'archers', when: after(m(1)), until: row('invited'), do: [deed('wary', 'silk', 90, 'bow', 40, -44, 6, 'invited')], again: s(5) },
  later('invited'),
  // An easy god sends half of them, breaks one house and goes home: she is hurt, she does not want the town
  { id: 'march', when: after(m(45)), if: all(is(ask('owner', 'silk', 'ioshi'), '=', 1), is(ask('people', 'silk'), '>=', 45)), do: [deed('raid', 'silk', 'town', 30, 'bow')], again: m(14) },
  { id: 'march2', when: after(m(52)), if: all(is(ask('owner', 'silk', 'ioshi'), '=', 1), is(ask('people', 'silk'), '>=', 45)), do: [deed('raid', 'silk', 'town', 40, 'sword')], again: m(14) },
  // Nobody wants to be the last at the party
  { id: 'few', if: is(ask('people', 'silk'), '<=', 40), do: [deed('weary', 'silk', 50)] },
  { id: 'arms', if: all(is(ask('people', 'silk'), '<=', 60), is(ask('impress', 'town'), '>=', ask('threshold', 'silk'))), do: [deed('disarm', 'silk')] },

  { id: 'joke1', when: row('e2'), if: lasting(all(is(ask('near', 'creature', 'creature:ioshi', 12), '=', 1), not(ask('attacked'))), s(20)), do: [deed('rest', 'ioshi', '15s')] },
  { id: 'errand', when: all(after(m(30)), not(row('joke2'))), if: all(is(ask('people', 'silk'), '>=', 1), any(is(ask('open', 'q1'), '<', 0), is(ask('open', 'q1'), '>=', m(10))), not(ask('held', 'who:kio')), not(ask('held', 'who:oda'))), do: [deed('post', 'kio', 'Pstand'), deed('post', 'oda', 'Poven')], again: s(5) },
  { id: 'joke2', when: after(m(30)), if: all(is(ask('people', 'silk'), '>=', 1), is(ask('near', 'who:kio', 'Pstand', 5), '=', 1), is(ask('near', 'who:oda', 'Pstand', 8), '=', 1)), do: [deed('give', 'town', 'food', 200), deed('say', 'l5.bread')] },
  { id: 'sketch', when: is(ask('open', 'k1'), '>=', 0), if: lasting(all(ask('watching', 'Ppainter'), ask('there', 'relic:easel'), ask('there', 'tag:model')), s(2)), until: row('k1') },

  // Added with the hidden things: the bottle that somebody threw back in land 1
  { id: 'ashore', when: all(is(ask('flag', 'bottle'), '=', 1), is(ask('flag', 'letterSafe'), '=', 0)), do: [deed('spawn', 'relic:bottle', 'Pbottle')] },
  { id: 'bottle', when: row('ashore'), if: ask('held', 'relic:bottle'), do: [deed('flag', 'letterSafe')] },
  { id: 'bottle_away', when: row('bottle'), if: is(ask('since', 'bottle'), '>=', s(8)), do: [deed('remove', 'relic:bottle')] },
];

it('land 5 as a script says what its table said', () => { const t = LANDS.blossom.table, from = t.findIndex((r) => r.id === 'q1'), to = t.findIndex((r) => r.id === 'bloom'); sameTable([...t.slice(0, from), ...t.slice(to)], BEFORE); expect(LANDS.blossom.script.on).toBe(false); });
