// Names and signs of the gods in a game played together. Nobody has a name of a person here: a people in a colour is enough.

import { BANNERS } from '../../net/banners.js';
import { t } from '../../i18n/index.js';

export const colourOf = (s) => BANNERS[s?.colour] ?? BANNERS[0];
/** "Fjell in blue" @param {any} s seat of session.state */
export const nameOf = (s) => (s ? t('net.who', { people: t(`net.people.${s.people}`), colour: t(`net.colour.${s.colour}`) }) : t('net.who.none'));
/** The same in the middle of a sentence, "you" for oneself. */
export const nameOr = (s, me) => (s && s.god === me ? t('net.you') : nameOf(s));
/** Pattern of each people: Fjell, Seidin and Ash as on the sleeves of their gods (render/views/skyhand.js), Lindra upright bars like its shutters */
export const PATTERN = { lindra: 'bars', fjell: 'zigzag', seidin: 'dots', ash: 'steps', kambara: 'sun' };
/** Sign of a god without its colour: the pattern of the people, and under it a line for every god of the same people before this one.
 *  @param {any} s seat @param {any[]} [among] all seats, or all gods of the world in their order @returns {{ pattern: string, lines: number }|null} null: nobody's */
export const markOf = (s, among = []) => (PATTERN[s?.people] ? { pattern: PATTERN[s.people], lines: among.filter((o, god) => o.people === s.people && (o.god ?? god) < s.god).length } : null);
export const byGod = (state, god) => state.seats.find((s) => s.god === god);
export const bySeat = (state, seat) => state.seats.find((s) => s.seat === seat && s.seat >= 0);
/** Teams have signs: day and night. 0: for oneself */
export const TEAM_ICON = ['flag', 'sun', 'moon'];
/** 1:05, or "24 s" below one minute */
export const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return s < 60 ? `${s} s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/** ms there and back, turns of delay: from here on the line counts as slow */
export const SLOW = { ping: 220, delay: 6 };
/** Line of a god: 'good', 'slow', 'away' (somebody is waited for) or 'gone' (a computer plays); only the own one is measured. */
export function lineOf(state, s) {
  const { hold } = state;
  if (s.kind === 'computer') return 'good';
  if (!s.here) return 'gone';
  if (hold && ((hold.why === 'line' && s.god === state.god) || (['away', 'state'].includes(hold.why) && hold.seat === s.seat))) return 'away';
  return s.god === state.god && (state.ping > SLOW.ping || state.delay > SLOW.delay) ? 'slow' : 'good';
}
/** Wishes for another speed: [{ x, who: seats, mine }] */
export function wishesOf(state) {
  const by = new Map();
  for (const s of state.seats) { const x = state.votes[s.god]; if (x && x !== state.speed && s.here) by.set(x, [...(by.get(x) ?? []), s]); }
  return [...by].map(([x, who]) => ({ x, who, mine: who.some((s) => s.god === state.god) }));
}
