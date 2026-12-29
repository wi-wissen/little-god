// The table of land 6 as it was before it became a script, with what docs/kampagne/heimkehr/v2/drehbuch.md changed; the side quests and what follows a defence of Moonpier are new since then (tests/sim/homecoming6.test.js). mission.py has to say exactly the same.
import { after, all, any, around, ask, deed, event, is, lasting, m, not, row, s } from '../conditions.js';

export const LAKE = [
  { id: 'goal', if: all(ask('gone', 'mirror'), ask('gone', 'moon'), ask('gone', 'reed'), ask('gone', 'mist'), ask('gone', 'fly')), do: [deed('farewell'), deed('win')], at: 'moon' },

  { id: 'e1', when: after(m(3)), do: [deed('look', 'Plake'), deed('say', 'l6.command')] },
  { id: 'e2', when: after(m(24)), do: [deed('boats', 'tezca', 'town'), deed('look', 'Pash')] },
  { id: 'wave', when: is(ask('since', 'e2'), '>=', s(8)), do: [deed('swell')] },
  // The first wonder ever pays by itself (AIMS in data/tribute.js)
  { id: 'e3g', if: event('built', { building: 'siren' }) },
  { id: 'e3b', if: event('built', { building: 'earthquake' }) },
  { id: 'e4', if: any(ask('gone', 'mirror'), ask('gone', 'moon')) },

  // ---------- Ioshi: the same splendour, less joy ----------
  { id: 'grow1', when: after(m(1)), if: all(is(ask('owner', 'mirror', 'ioshi'), '=', 1), is(ask('people', 'mirror'), '>=', 30)), until: after(m(70)), do: [deed('shine', 'mirror', 25)], again: m(1) },
  { id: 'grow2', when: after(m(1)), if: all(is(ask('owner', 'moon', 'ioshi'), '=', 1), is(ask('people', 'moon'), '>=', 30)), until: after(m(70)), do: [deed('shine', 'moon', 25)], again: m(1) },
  { id: 'arena', when: after(m(40)), do: [deed('raise', 'ioshi', 'mirror', 'baths', -10, 34, 2048)] },
  { id: 'woo', when: after(m(15)), do: [deed('beast', 'ioshi', 'mist', 24)] },
  { id: 'mist', when: after(m(35)), if: all(not(ask('gone', 'mist')), is(ask('favour', 'mist'), '<', 10), is(ask('people', 'mist'), '>=', 14)), until: after(m(36)), do: [deed('defect', 'mist', 'ioshi')] },
  { id: 'lion', when: after(m(36)), do: [deed('beast', 'ioshi', 'Plion')] },
  { id: 'anger', when: row('mist'), if: ask('gone', 'mist'), do: [deed('plunder', 'moon', 'town', 25, 'bow')] },
  { id: 'anger2', if: all(ask('gone', 'mirror'), is(ask('owner', 'moon', 'ioshi'), '=', 1)), do: [deed('plunder', 'moon', 'town', 30, 'sword')] },
  // Nobody wants to be the last who puts out the lanterns
  { id: 'few1', if: any(is(ask('people', 'mirror'), '<=', 20), all(row('q2.b'), is(ask('people', 'mirror'), '<=', 40))), do: [deed('weary', 'mirror', 50)] },
  { id: 'flight', when: row('q2.b'), if: is(ask('people', 'mirror'), '<=', 34), do: [deed('plead', 'mirror', 14)] },
  { id: 'few2', if: is(ask('people', 'moon'), '<=', 30), do: [deed('weary', 'moon', 50)] },
  { id: 'arms', if: all(is(ask('people', 'moon'), '<=', 30), is(ask('impress', 'town'), '>=', ask('threshold', 'moon'))), do: [deed('disarm', 'moon')] },

  // ---------- the envoys ----------
  { id: 'boats2', when: after(m(32)), do: [deed('boats', 'tezca', 'moon')], again: m(16) },
  { id: 'boats3', when: after(m(40)), do: [deed('boats', 'tezca', 'town')], again: m(16) },
  { id: 'pause', when: after(m(49)), if: is(ask('owner', 'moon', 'ioshi'), '=', 1), do: [deed('truce', 'ioshi', '3m')], again: m(16) },

  { id: 'joke1', if: around(event('rest', { kind: 'rock', flew: '120', from: 'Plake/118' }), 'Plake', 118) },
  { id: 'muster', when: row('q2.g'), if: all(ask('night'), is(ask('near', 'creature', 'town', 45), '=', 1), is(ask('near', 'who:bo', 'town', 60), '=', 1), not(ask('attacked'))), do: [deed('look', 'town')] },
  { id: 'parade', when: all(row('muster'), is(ask('since', 'muster'), '<=', s(24))), do: [deed('parade')], again: s(3) },
  { id: 'halt', when: is(ask('since', 'muster'), '>=', s(25)), do: [deed('halt')] },
  { id: 'joke2', when: is(ask('since', 'halt'), '>=', s(3)) },
  { id: 'light', when: is(ask('open', 'k2'), '>=', 0), if: lasting(all(ask('watching', 'Pwaiter'), is(ask('near', 'relic:lantern2', 'Plight1', 4), '=', 1)), s(2)), until: row('k2') },
];
