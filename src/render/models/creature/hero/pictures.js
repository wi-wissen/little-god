// Pictures of a creature that grows: one set for each age, two of them blended. An age that does not show yet is fetched a good while before it does,
// and should it still come late, the figure keeps its look and passes over softly once it is there. In the first seconds, while a phone still loads
// the land, an age that only shows as a trace has to wait.

/** Share of the way to the first visible trace of the next age at which its pictures are fetched */
export const EARLY = 0.4;
/** Seconds in the picture before traces are fetched, and what counts as a trace */
export const CALM = 6, TRACE = 0.15;
/** Seconds of the soft passage after a late arrival */
const SOFT = 1.6;

/** Which of the two ages are fetched? @param {number} mix 0 the younger … 1 the elder alone @param {number} share of the elder in the shape @param {number} from share at which the elder begins to show @param {number} [shown] seconds in the picture */
export const wanted = (mix, share, from, shown = CALM) => (shown < CALM ? [mix < 1 - TRACE, mix > TRACE] : [mix < 1, mix > 0 || share >= from * EARLY]);

/** @returns {(mix: number, younger: boolean, elder: boolean, dt?: number, only?: 0 | 1 | null) => number} the blend to be shown; younger, elder: are the pictures there? only: the one that was asked for */
export function passage() {
  let shown = -1;
  return (mix, younger, elder, dt = 0, only = null) => {
    const hold = only ?? (younger && !elder ? 0 : elder && !younger ? 1 : null);
    if (hold !== null) return (shown = hold);
    if (shown < 0 || (!younger && !elder)) return (shown = mix);
    const step = dt / SOFT, d = mix - shown; return (shown = Math.abs(d) <= Math.max(step, NEAR) ? mix : shown + Math.sign(d) * step);
  };
}
/** Steps of growing itself are smaller than this: they are followed at once */
const NEAR = 0.02;
