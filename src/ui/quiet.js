// While one only watches, the interface steps back. Pure: the times come from outside (ms), App.vue asks twice a second and tells every input.

/** So long nothing is touched before the interface fades */
export const QUIET_MS = 8000;
/** So long somebody who speaks and news are seen alone before they fade as well */
export const NEWS_MS = 9000;

/** @param {number} now @param {number} [after] */
export function createQuiet(now, after = QUIET_MS) {
  let last = now, quiet = false, news = '', told = -Infinity;
  return {
    /** Hand, finger, key or wheel. @returns {boolean} the interface was away: this input only brings it back */
    input(t) { const was = quiet; last = t; quiet = false; return was; },
    /** hold: something is open, carried, waited for …: nothing fades, and the time starts anew afterwards. what: name of the newest thing to tell, '' without one.
     *  @param {number} t @param {{ on: boolean, hold: boolean, what?: string }} s @returns {{ quiet: boolean, telling: boolean }} telling: news come through alone */
    look(t, { on, hold, what = '' }) {
      if (what !== news) { news = what; if (what) told = t; }
      if (!on || hold) last = t;
      quiet = on && !hold && t - last >= after;
      return { quiet, telling: t - told < NEWS_MS };
    },
  };
}
